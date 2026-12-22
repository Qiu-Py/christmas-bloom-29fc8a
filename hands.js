const wrist = 0;
const indexTip = 8;
const fingerBases = [5, 9, 13, 17];
const workerInterval = 50;
const fallbackInterval = 105;
const detectionWidth = 480;
const lossGrace = 145;
const clamp = (value) => Math.max(0, Math.min(1, value));

function distance(a, b, yScale) {
  return Math.hypot(a.x - b.x, (a.y - b.y) * yScale, (a.z ?? 0) - (b.z ?? 0));
}

export function handTension(points, yScale = 1) {
  if (points?.length !== 21) return 0;
  let extension = 0;
  for (const base of fingerBases) {
    const mcp = points[base];
    const pip = points[base + 1];
    const dip = points[base + 2];
    const tip = points[base + 3];
    const reach = distance(points[wrist], tip, yScale) / Math.max(distance(points[wrist], mcp, yScale), 1e-6);
    const length = distance(mcp, pip, yScale) + distance(pip, dip, yScale) + distance(dip, tip, yScale);
    const straightness = distance(mcp, tip, yScale) / Math.max(length, 1e-6);
    // Both ratios cancel hand size and camera distance. A curled thumb does not change the other fingers' extension.
    const reachScore = clamp((reach - .98) / (1.68 - .98));
    const straightScore = clamp((straightness - .52) / (.91 - .52));
    extension += .65 * reachScore + .35 * straightScore;
  }
  return extension / fingerBases.length;
}

function cameraError(error) {
  switch (error?.name) {
    case 'NotAllowedError':
    case 'PermissionDeniedError':
    case 'SecurityError':
      return '请在浏览器的站点设置里允许摄像头，再试一次。';
    case 'NotFoundError':
    case 'DevicesNotFoundError':
      return '没有找到摄像头。连接摄像头后再试。';
    case 'NotReadableError':
    case 'TrackStartError':
      return '摄像头可能正被其他应用占用。关闭该应用后再试。';
    default:
      return '暂时无法开启摄像头。检查设备后再试。';
  }
}

export async function createHandRecognizer(canvas) {
  const vendor = new URL('./vendor/', import.meta.url);
  const { FilesetResolver, HandLandmarker } = await import(new URL('vision_bundle.mjs', vendor).href);
  const simd = await FilesetResolver.isSimdSupported().catch(() => false);
  const runtime = simd ? 'vision_wasm_internal' : 'vision_wasm_nosimd_internal';
  return HandLandmarker.createFromOptions({
    wasmLoaderPath: new URL(runtime + '.js', vendor).href,
    wasmBinaryPath: new URL(runtime + '.wasm', vendor).href
  }, {
    baseOptions: { modelAssetPath: new URL('hand_landmarker.task', vendor).href },
    ...(canvas && { canvas }),
    runningMode: 'VIDEO',
    numHands: 1,
    minHandDetectionConfidence: .53,
    minHandPresenceConfidence: .53,
    minTrackingConfidence: .50
  });
}

export class HandTracker {
  constructor({ video, onFrame = () => {}, onStatus = () => {} }) {
    this.video = video;
    video.muted = true;
    video.playsInline = true;
    this.onFrame = onFrame;
    this.onStatus = onStatus;
    this.state = 'idle';
    this.generation = 0;
    this.stream = null;
    this.recognizer = null;
    this.worker = null;
    this.cancelWorkerStart = null;
    this.pendingFrame = null;
    this.frameHandle = null;
    this.nextSample = 0;
    this.paused = false;
    this.resumeTime = 0;
    this.useVideoCallback = typeof video.requestVideoFrameCallback === 'function';
    this.videoTime = -1;
    this.lastHandSeen = 0;
    this.observation = null;
    this.tick = this.tick.bind(this);
    this.onPageHide = () => this.stop();
    window.addEventListener('pagehide', this.onPageHide);
  }

  status(state, message) {
    this.state = state;
    this.onStatus({ state, message });
  }

  async start() {
    if (this.state === 'active') return true;
    if (this.state === 'requesting' || this.state === 'loading') return false;
    if (!window.isSecureContext || !navigator.mediaDevices?.getUserMedia) {
      this.status('error', '请通过 localhost 或 HTTPS 在浏览器中打开，以使用摄像头。');
      return false;
    }

    const generation = ++this.generation;
    this.status('requesting', '等待摄像头权限');
    let stream;
    try {
      stream = await navigator.mediaDevices.getUserMedia({
        audio: false,
        video: { facingMode: 'user', width: { ideal: 640 }, height: { ideal: 480 }, frameRate: { ideal: 24 } }
      });
    } catch (error) {
      if (generation === this.generation) this.status('error', cameraError(error));
      return false;
    }
    if (generation !== this.generation) {
      for (const track of stream.getTracks()) track.stop();
      return false;
    }

    this.stream = stream;
    for (const track of stream.getVideoTracks()) {
      track.addEventListener('ended', () => {
        if (generation === this.generation) this.fail('摄像头连接已断开。重新连接后再试。');
      }, { once: true });
    }
    this.video.srcObject = stream;
    this.status('loading', '正在加载手势模型，首次可能需要几十秒。');
    try {
      await this.video.play();
    } catch {
      if (generation === this.generation) this.fail('无法显示摄像头画面。重新开启后再试。');
      return false;
    }
    if (generation !== this.generation) return false;

    const workerReady = await this.startWorker(generation);
    if (generation !== this.generation) return false;
    if (!workerReady && !await this.startFallback(generation)) return false;
    if (generation !== this.generation) return false;

    this.status('active', '把一只手放进画面');
    this.scheduleFrame();
    return true;
  }

  startWorker(generation) {
    if (typeof Worker !== 'function' || typeof createImageBitmap !== 'function') return Promise.resolve(false);
    let worker;
    try {
      worker = new Worker(new URL('./hand-worker.js', import.meta.url), { name: 'christmas-hand-tracking' });
    } catch {
      return Promise.resolve(false);
    }
    this.worker = worker;

    return new Promise((resolve) => {
      let ready = false;
      const finish = (success) => {
        clearTimeout(timeout);
        this.cancelWorkerStart = null;
        if (!success) this.closeWorker();
        resolve(success);
      };
      const timeout = setTimeout(() => finish(false), 45000);
      this.cancelWorkerStart = () => finish(false);
      const recover = () => {
        if (this.worker !== worker) return;
        if (ready) this.useFallback(generation);
        else finish(false);
      };
      worker.addEventListener('error', (event) => {
        event.preventDefault();
        recover();
      });
      worker.addEventListener('messageerror', recover);
      worker.addEventListener('message', ({ data }) => {
        if (this.worker !== worker) return;
        if (data.type === 'ready') {
          ready = true;
          finish(true);
        } else if (data.type === 'frame') {
          this.pendingFrame = null;
          if (!this.paused && data.time >= this.resumeTime) this.updateObservation(data, data.time);
        } else if (data.type === 'error') {
          recover();
        }
      });
    });
  }

  closeWorker() {
    this.worker?.terminate();
    this.worker = null;
    this.pendingFrame = null;
  }

  async startFallback(generation) {
    try {
      const recognizer = await createHandRecognizer();
      if (generation !== this.generation) {
        recognizer.close();
        return false;
      }
      this.recognizer = recognizer;
      return true;
    } catch {
      if (generation === this.generation) this.fail('手势模型加载失败。请使用新版浏览器，并确认本地服务正常运行。');
      return false;
    }
  }

  async useFallback(generation) {
    this.closeWorker();
    if (await this.startFallback(generation)) this.scheduleFrame();
  }

  scheduleFrame() {
    if (this.frameHandle !== null || this.paused || this.state !== 'active' || (!this.worker && !this.recognizer)) return;
    this.frameHandle = this.useVideoCallback
      ? this.video.requestVideoFrameCallback(this.tick)
      : requestAnimationFrame(this.tick);
  }

  cancelScheduledFrame() {
    if (this.frameHandle === null) return;
    if (this.useVideoCallback) this.video.cancelVideoFrameCallback(this.frameHandle);
    else cancelAnimationFrame(this.frameHandle);
    this.frameHandle = null;
  }

  setPaused(paused) {
    if (this.paused === paused) return;
    this.paused = paused;
    if (paused) this.cancelScheduledFrame();
    else {
      this.resumeTime = performance.now();
      if (this.observation) this.lastHandSeen = this.resumeTime;
      this.nextSample = 0;
      this.scheduleFrame();
    }
  }

  async sendFrame(time) {
    const worker = this.worker;
    const generation = this.generation;
    this.pendingFrame = time;
    const width = Math.min(detectionWidth, this.video.videoWidth);
    const height = Math.max(1, Math.round(width * this.video.videoHeight / this.video.videoWidth));
    let bitmap;
    try {
      bitmap = await createImageBitmap(this.video, { resizeWidth: width, resizeHeight: height, resizeQuality: 'low' });
      if (worker !== this.worker || this.paused || time < this.resumeTime) {
        bitmap.close();
        if (worker === this.worker) this.pendingFrame = null;
        return;
      }
      worker.postMessage({ bitmap, time }, [bitmap]);
    } catch {
      bitmap?.close();
      if (worker === this.worker) void this.useFallback(generation);
    }
  }

  tick(now, metadata) {
    this.frameHandle = null;
    if (this.paused || this.state !== 'active') return;
    const time = metadata?.mediaTime ?? this.video.currentTime;
    if (this.pendingFrame !== null && now - Math.max(this.pendingFrame, this.resumeTime) > 1800) void this.useFallback(this.generation);
    if (this.pendingFrame === null && now + 8 >= this.nextSample && this.video.readyState >= 2 && time !== this.videoTime) {
      const interval = this.worker ? workerInterval : fallbackInterval;
      this.nextSample = Math.max(this.nextSample + interval, now + interval - 8);
      this.videoTime = time;
      if (this.worker) {
        void this.sendFrame(now);
      } else if (this.recognizer) {
        try {
          const result = this.recognizer.detectForVideo(this.video, now);
          this.updateObservation(result, now);
        } catch {
          this.fail('手势识别已中断。关闭摄像头后可以重新开启。');
          return;
        }
      }
    }
    this.scheduleFrame();
  }

  updateObservation(result, now) {
    const landmarks = result.landmarks?.[0];
    if (landmarks?.length !== 21) {
      if (this.observation && now - this.lastHandSeen >= lossGrace) this.clearObservation();
      return;
    }

    const world = result.worldLandmarks?.[0];
    const tension = world?.length === 21
      ? handTension(world)
      : handTension(landmarks, this.video.videoHeight / this.video.videoWidth);
    const x = clamp(1 - landmarks[indexTip].x);
    const y = clamp(landmarks[indexTip].y);
    const previous = this.observation;
    const dt = Math.min(180, now - this.lastHandSeen);
    this.lastHandSeen = now;
    // Time-based EMA gives consistent smoothing at different camera frame rates.
    const poseAlpha = 1 - Math.exp(-dt / 95);
    const tipAlpha = 1 - Math.exp(-dt / 57);
    this.observation = {
      landmarks,
      detected: true,
      tension: previous ? previous.tension + poseAlpha * (tension - previous.tension) : tension,
      x: previous ? previous.x + tipAlpha * (x - previous.x) : x,
      y: previous ? previous.y + tipAlpha * (y - previous.y) : y
    };
    this.onFrame(this.observation);
  }

  clearObservation() {
    this.observation = null;
    this.lastHandSeen = 0;
    this.onFrame({ landmarks: null, tension: 0, x: .5, y: .5, detected: false });
  }

  release() {
    this.generation += 1;
    this.cancelScheduledFrame();
    this.cancelWorkerStart?.();
    this.closeWorker();
    this.nextSample = 0;
    this.videoTime = -1;
    if (this.stream) {
      for (const track of this.stream.getTracks()) track.stop();
      this.stream = null;
    }
    this.video.pause();
    this.video.srcObject = null;
    if (this.recognizer) {
      this.recognizer.close();
      this.recognizer = null;
    }
    this.clearObservation();
  }

  fail(message) {
    this.release();
    this.status('error', message);
  }

  stop() {
    this.release();
    this.status('idle', '摄像头已关闭');
  }

  dispose() {
    window.removeEventListener('pagehide', this.onPageHide);
    this.stop();
  }
}
