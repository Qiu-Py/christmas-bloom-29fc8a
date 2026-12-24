import { HandTracker } from './hands.js?v=pages-2';
import { createGiftExperience } from './gifts.js?v=fir6';
import { createGiftLock } from './gift-lock.js?v=fir6';
import { createSoundscape } from './sound.js?v=fir6';

const experience = document.querySelector('.experience');
const cover = document.querySelector('#gift-cover');
const coverCamera = document.querySelector('#cover-camera');
const coverDirect = document.querySelector('#cover-direct');
const coverStatus = document.querySelector('#cover-status');
const world = document.querySelector('#world');
const preview = document.querySelector('.world-preview');
function revealScene() {
  if (!preview.hidden) preview.hidden = true;
}
const target = document.querySelector('#gift-target');
const targetCaption = document.querySelector('#target-caption');
const reticle = document.querySelector('#hand-reticle');
const demoButton = document.querySelector('#blossom');
const fanButton = document.querySelector('#fan');
const cardDialog = document.querySelector('#postcard-dialog');
let floating=false;

const cameraSwitch = document.querySelector('#camera-switch');
const trackLabel = document.querySelector('#track-label');
const stageStatus = document.querySelector('#stage-status');
const tensionBar = document.querySelector('#tension-bar');
const tensionValue = document.querySelector('#tension-value');
const fullscreenButton = document.querySelector('#fullscreen');
const video = document.querySelector('#hand-video');
const guide = document.querySelector('#hand-guide');
const guideContext = guide.getContext('2d');
const landmarksToggle = document.querySelector('#landmarks-toggle');

const musicButtons = [...document.querySelectorAll('#cover-music, #music-toggle')];
const themeButton = document.querySelector('#theme-toggle');
const themeLabel = document.querySelector('#theme-label');
const wishDialog = document.querySelector('#wish-dialog');
const gestureDialog = document.querySelector('#gesture-dialog');
const wishField = document.querySelector('#wish-text');
const wishNote = document.querySelector('#wish-note');
const themes = [
  ['evergreen', '圣诞松绿'], ['champagne', '香槟暖金'],
  ['aurora', '极光冰蓝'], ['noel', '圣诞彩灯'],
];
const sound = createSoundscape();
const handLines = [
  [0, 1, 2, 3, 4], [0, 5, 6, 7, 8], [5, 9, 10, 11, 12],
  [9, 13, 14, 15, 16], [13, 17, 18, 19, 20], [17, 0]
];
const noHand = { detected: false, tension: 0, x: .5, y: .5, landmarks: null };
const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)');
const holdMs = 560;
let hand = noHand;
let graphics;
let graphicsModule;
let graphicsStarting = false;
let demo = false;
let showLandmarks = true;
let cameraState = 'idle';
let cameraMessage = '';
let lockStart = null;
let bloomSince = null;
let giftOpening = false;
let waitForClose = false;
let percent = -1;
let fallbackSpread = 0;
let fallback = false;
let fallbackFrame = 0;

let sceneEntered = false;
let worldWidth = 0;
let worldHeight = 0;
let pointerBounds = null;
let targetBounds = null;
let aimProgress = -1;
let guideWidth = 0;
let guideHeight = 0;
let guideDrawn = false;
let themeIndex = 0;
let soundBusy = false;
let notice = '';
let noticeUntil = 0;
let noticeTimer;
let gestureCandidate = '';
let gestureStarted = 0;
let firedGesture = '';
let gestureCooldown = 0;

const giftLock = createGiftLock();
const gifts = createGiftExperience({ onClose: finishGift });

const tracker = new HandTracker({
  video,
  onFrame(observation) {
    hand = observation;
    if (!hand.detected || hand.tension < .4) waitForClose = false;
    drawHand();
    syncControl();
    updateGesture(observation);
  },
  onStatus({ state, message }) {
    cameraState = state;
    cameraMessage = message;
    experience.dataset.camera = state;
    const connected = state === 'active';
    const starting = state === 'requesting' || state === 'loading';
    const on = connected || starting;
    if (!sceneEntered) {
      cover.dataset.camera = state;
      coverCamera.disabled = on;
      coverCamera.querySelector('span').textContent = starting ? '正在开启…' : '打开摄像头玩手势';
      coverStatus.textContent = connected ? '摄像头已开启。' : state === 'idle' ? '逛圣诞树无需密码，拆礼物时再输入。' : message;
    }

    const action = starting ? '取消开启' : connected ? '关闭手势' : '开启手势';
    const title = starting ? '取消开启摄像头' : connected ? '关闭手势，关闭摄像头' : '开启手势，打开摄像头';
    cameraSwitch.querySelector('span').textContent = action;
    cameraSwitch.dataset.busy = String(starting);
    cameraSwitch.setAttribute('aria-label', title);
    cameraSwitch.setAttribute('aria-pressed', String(on));
    cameraSwitch.title = title;
    trackLabel.textContent = ({
      idle: '摄像头未开启', requesting: '等待授权', loading: '模型加载中', active: '摄像头已开启', error: '摄像头不可用'
    })[state];
    updateStatus();
  }
});

function setDemo(open) {
  demo = open;
  bloomSince = null;
  demoButton.querySelector('span').textContent = open ? '收拢' : '开花';
  demoButton.setAttribute('aria-pressed', String(open));
  syncControl();
}

function syncControl() {
  const rewardOpen = isSceneModalOpen();
  const looking = hand.detected && !rewardOpen;
  const { x, y } = hand;
  const tension = looking ? hand.tension : demo && !rewardOpen ? 1 : 0;
  graphics?.setControl({ tension, detected: looking, x, y });
  const amount = Math.round(tension * 100);
  const visibleAmount = looking || demo ? amount : null;
  if (amount !== percent) {
    percent = amount;
    tensionBar.style.setProperty('--tension', amount / 100);
    tensionBar.setAttribute('aria-valuenow', String(amount));
  }
  const text = visibleAmount === null ? '—' : visibleAmount + '%';
  if (tensionValue.value !== text) tensionValue.value = text;
  if (reticle.hidden === looking) reticle.hidden = !looking;
  if (looking && tension > .66 && floating) toggleFan();
  if (looking) {
    reticle.style.transform = `translate3d(${x * worldWidth}px, ${y * worldHeight}px, 0)`;
  }
}


function updateStatus() {
  const captured = isGiftModalOpen() || giftOpening;
  let message = '';
  if (captured) {
    message = '礼盒点亮了';
  } else if (!target.hidden) {
    message = demo ? '点击发光的礼盒。' : '保持手掌打开，用食指的光点对准礼盒。';
  } else if (waitForClose && hand.detected) {
    message = '握一下拳，可以再次打开礼物。';
  } else if (notice && performance.now() < noticeUntil) {
    message = notice;
  } else if (demo) {
    message = '花朵正在绽放…';
  } else if (cameraState === 'active') {
    message = hand.detected ? '握拳转动，张开手掌让圣诞树开花。' : '把一只手放进画面。';
  } else if (cameraState !== 'idle') {
    message = cameraMessage;
  } else {
    message = floating ? '选一张贺卡，读一份冬日祝福' : fallback ? '轻点圣诞树抽贺卡，点礼盒拆礼物' : '拖动旋转圣诞树，轻点挂饰抽贺卡';
  }
  if (stageStatus.textContent !== message) stageStatus.textContent = message;
}

function setLock(ratio) {
  if (aimProgress === ratio) return;
  aimProgress = ratio;
  target.style.setProperty('--aim', ratio);
  target.classList.toggle('locked', ratio > 0);
}

function isGiftModalOpen() {
  return giftLock.isOpen() || gifts.isOpen();
}

function isSceneModalOpen() {
  return isGiftModalOpen() || wishDialog.open || gestureDialog.open || cardDialog.open;
}

function finishGift() {
  giftOpening = false;
  setDemo(false);
  if (!hand.detected) waitForClose = false;
  if (!graphics && !fallback) void setupGraphics();
  syncPlayback();
  updateStatus();
  (cameraState === 'active' ? cameraSwitch : demoButton).focus({ preventScroll: true });
}

async function showGift() {
  target.hidden = true;
  targetBounds = null;
  const unlocked = giftLock.open();
  syncControl();
  syncPlayback();
  const album = await unlocked;
  if (!album || !gifts.open(album)) {
    finishGift();
    return;
  }
  sound.cue('gift');
  syncControl();
  syncPlayback();
}

function openGift() {
  if (giftOpening || isGiftModalOpen() || target.hidden) return;
  giftOpening = true;
  waitForClose = hand.detected;
  lockStart = null;
  setLock(1);
  updateStatus();
  const delay = reducedMotion.matches ? 0 : 230;
  window.setTimeout(() => void showGift(), delay);
}

function renderInteraction({ spread }, now = performance.now()) {
  if (!fallback) revealScene();
  const rewardOpen = isSceneModalOpen();
  const openPose = demo || hand.detected && hand.tension > .66;
  const canAim = sceneEntered && openPose && spread > .83 && !giftOpening && !rewardOpen && !waitForClose;
  if (canAim) bloomSince ??= now;
  else bloomSince = null;

  const ready = bloomSince !== null && now - bloomSince > 235;
  const targetVisible = ready || giftOpening && !target.hidden && !rewardOpen;
  if (target.hidden === targetVisible) {
    target.hidden = !targetVisible;
    targetBounds = null;
  }
  const shape = spread > .45 ? 'bloom' : 'tree';
  if (world.dataset.state !== shape) world.dataset.state = shape;
  const hint = demo ? '点亮礼盒' : '移过去点亮';
  if (targetCaption.textContent !== hint) targetCaption.textContent = hint;


  if (ready && hand.detected && !demo) {
    targetBounds ??= { x: target.offsetLeft, y: target.offsetTop, radius: target.offsetWidth * .72 };
    const dx = hand.x * worldWidth - targetBounds.x;
    const dy = hand.y * worldHeight - targetBounds.y;
    const near = dx * dx + dy * dy <= targetBounds.radius ** 2;
    if (near) lockStart ??= now;
    else lockStart = null;
    const ratio = lockStart === null ? 0 : Math.min(1, (now - lockStart) / holdMs);
    setLock(ratio);
    if (ratio === 1) openGift();
  } else if (!giftOpening) {
    lockStart = null;
    setLock(0);
  }
  updateStatus();
}

function drawHand() {
  if (!guideContext || !guideWidth || !guideHeight) return;
  const visible = showLandmarks && hand.detected && video.videoWidth && !isSceneModalOpen();
  if (!visible && !guideDrawn) return;
  const width = guideWidth;
  const height = guideHeight;
  const ctx = guideContext;
  ctx.clearRect(0, 0, width, height);
  guideDrawn = Boolean(visible);
  if (!visible) return;
  const scale = Math.max(width / video.videoWidth, height / video.videoHeight);
  const imageWidth = video.videoWidth * scale;
  const imageHeight = video.videoHeight * scale;
  const coords = hand.landmarks.map(({ x, y }) => [
    (1 - x) * imageWidth + (width - imageWidth) / 2,
    y * imageHeight + (height - imageHeight) / 2
  ]);
  ctx.strokeStyle = '#9af4bfcf';
  ctx.lineWidth = 1.15;
  ctx.lineCap = 'round';
  ctx.beginPath();
  for (const chain of handLines) {
    ctx.moveTo(...coords[chain[0]]);
    for (let i = 1; i < chain.length; i++) ctx.lineTo(...coords[chain[i]]);
  }
  ctx.stroke();
  ctx.fillStyle = '#a9f2c6';
  ctx.beginPath();
  for (const [index, [x, y]] of coords.entries()) {
    if (index === 8) continue;
    ctx.moveTo(x + 1.55, y);
    ctx.arc(x, y, 1.55, 0, Math.PI * 2);
  }
  ctx.fill();
  ctx.fillStyle = '#ffe1a0';
  ctx.beginPath();
  ctx.arc(coords[8][0], coords[8][1], 3.1, 0, Math.PI * 2);
  ctx.fill();
}

function toggleCamera() {
  setDemo(false);
  if (cameraState === 'active' || cameraState === 'requesting' || cameraState === 'loading') tracker.stop();
  else void tracker.start();
}

function enterScene(direct = false) {
  if (sceneEntered) return;
  sceneEntered = true;
  sound.cue('invitation');
  if (direct && cameraState !== 'idle') tracker.stop();
  if (direct) giftOpening = true;
  experience.inert = false;
  if (!graphics) void setupGraphics();
  cover.inert = true;
  cover.classList.add('leaving');
  experience.focus({ preventScroll: true });
  window.setTimeout(() => {
    cover.hidden = true;
    if (direct) {
      giftOpening = true;
      void showGift();
    }
  }, reducedMotion.matches ? 0 : 660);
}

coverCamera.addEventListener('click', async () => {
  void loadGraphics().catch(() => {});
  if (await tracker.start()) enterScene();
});
coverDirect.addEventListener('click', () => enterScene(true));
document.querySelector('#cover-browse').addEventListener('click', () => {
  if (cameraState === 'requesting' || cameraState === 'loading') tracker.stop();
  enterScene();
});


cameraSwitch.addEventListener('click', toggleCamera);
demoButton.addEventListener('click', () => {
  if (floating) toggleFan();
  if (cameraState === 'active' || cameraState === 'requesting' || cameraState === 'loading') tracker.stop();
  waitForClose = false;
  setDemo(!demo);
});
target.addEventListener('click', openGift);
landmarksToggle.addEventListener('click', () => {
  showLandmarks = !showLandmarks;
  landmarksToggle.setAttribute('aria-pressed', String(showLandmarks));
  drawHand();
});
const layoutObserver = new ResizeObserver((entries) => {
  for (const { target: element, contentRect: { width, height } } of entries) {
    if (element === world) {
      worldWidth = width;
      worldHeight = height;
      pointerBounds = null;
      targetBounds = null;
      syncControl();
    } else if (guideContext) {
      const ratio = Math.min(devicePixelRatio || 1, 1.5);
      guideWidth = width;
      guideHeight = height;
      guide.width = Math.round(width * ratio);
      guide.height = Math.round(height * ratio);
      guideContext.setTransform(ratio, 0, 0, ratio, 0, 0);
      drawHand();
    }
  }
});
layoutObserver.observe(world);
layoutObserver.observe(guide);

if (document.fullscreenEnabled && experience.requestFullscreen) {
  fullscreenButton.addEventListener('click', async () => {
    try {
      if (document.fullscreenElement) await document.exitFullscreen();
      else await experience.requestFullscreen();
    } catch {
      stageStatus.textContent = '当前浏览器无法切换全屏。';
    }
  });
  document.addEventListener('fullscreenchange', () => {
    const label = document.fullscreenElement ? '退出全屏' : '全屏';
    fullscreenButton.title = label;
    fullscreenButton.setAttribute('aria-label', label);
  });
} else {
  fullscreenButton.hidden = true;
}

world.addEventListener('pointermove', (event) => {
  if (hand.detected || !graphics) return;
  const box = pointerBounds ??= world.getBoundingClientRect();
  graphics.point({ x: (event.clientX - box.left) / box.width, y: (event.clientY - box.top) / box.height, active: true });
});
for (const event of ['pointerleave', 'pointercancel']) world.addEventListener(event, () => {
  pointerBounds = null;
  graphics?.point({ x: .5, y: .5, active: false });
});
window.addEventListener('scroll', () => { pointerBounds = null; }, { capture: true, passive: true });

function loadGraphics() {
  graphicsModule ??= import('./particles.js?v=fir6');
  return graphicsModule;
}

function animateFallback(now) {
  fallbackFrame = 0;
  const tension = demo ? 1 : hand.tension;
  const range = Math.min(1, Math.max(0, (tension - .32) / .34));
  fallbackSpread += (range * range * (3 - 2 * range) - fallbackSpread) * .1;
  renderInteraction({ spread: fallbackSpread }, now);
  if (!document.hidden && !isSceneModalOpen()) fallbackFrame = requestAnimationFrame(animateFallback);
}

function syncPlayback() {
  const paused = document.hidden || isSceneModalOpen();
  graphics?.setPaused?.(paused);
  tracker.setPaused?.(paused);
  if (!fallback) return;
  if (paused && fallbackFrame) {
    cancelAnimationFrame(fallbackFrame);
    fallbackFrame = 0;
  } else if (!paused && !fallbackFrame) {
    fallbackFrame = requestAnimationFrame(animateFallback);
  }
}
document.addEventListener('visibilitychange', syncPlayback);

async function setupGraphics() {
  if (graphicsStarting) return;
  graphicsStarting = true;
  const canvas = document.querySelector('#particle-canvas');
  const requestedCount = Number(new URLSearchParams(location.search).get('particles'));
  const defaultCount = matchMedia('(max-width: 730px)').matches ? 10000 : 15000;
  const count = requestedCount ? Math.min(20000, Math.max(5000, Math.round(requestedCount))) : defaultCount;
  try {
    const { ChristmasParticles } = await loadGraphics();
    graphics = new ChristmasParticles({ canvas, stage: world, count, onFrame: renderInteraction });
    graphics.setTheme(themes[themeIndex][0]);
    graphics.unwrapped = floating;
  } catch {
    canvas.hidden = true;
    world.classList.add('flat');
    const poster = new Image();
    poster.onload = revealScene;
    poster.src = './assets/winter-fir.png';
    document.querySelector('.fallback-tree').hidden = false;
    fallback = true;
  }
  syncPlayback();
  syncControl();
}

function announce(message) {
  notice = message;
  noticeUntil = performance.now() + 2600;
  clearTimeout(noticeTimer);
  noticeTimer = window.setTimeout(updateStatus, 2600);
  updateStatus();
}

function cycleTheme() {
  themeIndex = (themeIndex + 1) % themes.length;
  const [theme, label] = themes[themeIndex];
  experience.dataset.theme = theme;
  graphics?.setTheme(theme);
  themeLabel.textContent = label;
  themeButton.setAttribute('aria-label', `切换配色，当前${label}`);
  announce(`已切换为${label}。`);
}

function playEffect(effect, message) {
  graphics?.playEffect(effect);
  sound.cue(effect);
  if (!graphics) {
    world.dataset.effect = effect;
    window.setTimeout(() => { delete world.dataset.effect; }, 1200);
  }
  announce(message);
}

const actions = {
  fireworks: () => playEffect('fireworks', '圣诞烟花点亮了。'),
  meteor: () => playEffect('meteor', '流星正在划过夜空。'),
  theme: cycleTheme,
};

function handGesture(observation) {
  const points = observation.landmarks;
  if (!observation.detected || !points || observation.tension > .7) return '';
  const ratio = video.videoHeight / video.videoWidth || 1;
  const distance = (a, b) => Math.hypot(a.x - b.x, (a.y - b.y) * ratio, a.z - b.z);
  const palm = Math.max(.001, distance(points[0], points[9]));
  const [index, middle, ring, pinky] = [5, 9, 13, 17].map((base) => {
    const root = points[base];
    const joint = points[base + 1];
    const second = points[base + 2];
    const tip = points[base + 3];
    const length = distance(root, joint) + distance(joint, second) + distance(second, tip);
    return distance(root, tip) > length * .82 && distance(points[0], tip) > distance(points[0], root) * 1.26;
  });
  if (ring || pinky) return '';
  if (index && middle && distance(points[8], points[12]) > palm * .29) return 'fireworks';
  if (index && !middle && (points[5].y - points[8].y) * ratio > palm * .36) return 'meteor';
  const thumbUp = (points[2].y - points[4].y) * ratio > palm * .26 && points[4].y < points[9].y;
  return !index && !middle && thumbUp ? 'theme' : '';
}

function updateGesture(observation) {
  if (!sceneEntered || isSceneModalOpen() || giftOpening) return;
  const next = handGesture(observation);
  const now = performance.now();
  if (next !== gestureCandidate) {
    gestureCandidate = next;
    gestureStarted = now;
  }
  if (now - gestureStarted < 260) return;
  if (!next) {
    firedGesture = '';
    return;
  }
  if (next !== firedGesture && now >= gestureCooldown) {
    firedGesture = next;
    gestureCooldown = now + 1050;
    actions[next]();
  }
}

function showPanel(dialog) {
  if (isSceneModalOpen() || giftOpening) return;
  dialog.showModal();
  syncControl();
  syncPlayback();
}

function readWish() {
  try { return (localStorage.getItem('christmas-bloom:wish') || '').slice(0, 120); } catch { return ''; }
}

function hangWish(wish) {
  wishNote.textContent = wish;
  wishNote.hidden = !wish;
}
hangWish(readWish());

for (const button of musicButtons) button.addEventListener('click', async () => {
  if (soundBusy) return;
  soundBusy = true;
  try {
    const enabled = await sound.toggleMusic();
    for (const control of musicButtons) {
      control.setAttribute('aria-pressed', String(enabled));
      control.setAttribute('aria-label', enabled ? '关闭音乐' : '播放音乐');
      control.title = enabled ? '关闭《平安夜》' : '播放《平安夜》';
    }
  } finally {
    soundBusy = false;
  }
});

themeButton.addEventListener('click', cycleTheme);
document.querySelector('#fireworks-button').addEventListener('click', actions.fireworks);
document.querySelector('#meteor-button').addEventListener('click', actions.meteor);
document.querySelector('#open-wish').addEventListener('click', () => {
  wishField.value = readWish();
  showPanel(wishDialog);
  wishField.focus();
});
document.querySelector('#gesture-help').addEventListener('click', () => showPanel(gestureDialog));
wishField.addEventListener('input', () => wishField.setCustomValidity(''));
document.querySelector('#wish-form').addEventListener('submit', (event) => {
  event.preventDefault();
  const wish = wishField.value.trim();
  if (!wish) {
    wishField.setCustomValidity('先写下一句话，再点亮愿望。');
    wishField.reportValidity();
    return;
  }
  try { localStorage.setItem('christmas-bloom:wish', wish); } catch {}
  hangWish(wish);
  wishDialog.close();
  playEffect('wish', '愿望挂上树了。');
  window.setTimeout(() => graphics?.playEffect('fireworks'), 390);
});
for (const [dialog, closeSelector] of [[wishDialog, '.wish-close'], [gestureDialog, '.gesture-close'], [cardDialog, '.card-close']]) {
  dialog.querySelector(closeSelector).addEventListener('click', () => dialog.close());
  dialog.addEventListener('close', () => { syncControl(); syncPlayback(); });
}


const greetings = [
  ['平安夜','愿今晚的风轻一点，回家的路亮一点。'],
  ['第一场雪','愿你等的雪，刚好落在有空散步的那天。'],
  ['小确幸','祝你每次买到的草莓，最甜那颗都在最后。'],
  ['新年愿望','愿新一年，有说走就走的小旅行，也有睡到自然醒的周末。'],
  ['暖冬','愿你有热乎的晚饭、晒过太阳的被子，和聊不完的开心事。'],
  ['圣诞快乐','祝今天的你，拆到喜欢的礼物，见到想见的人。']
];
let currentCard = 0;
function showCard(page) {
  currentCard = (page + greetings.length) % greetings.length;
  const [title, message] = greetings[currentCard];
  cardDialog.querySelector('h2').textContent = title;
  cardDialog.querySelector('p').textContent = message;
  cardDialog.querySelector('output').textContent = (currentCard + 1) + ' / ' + greetings.length;
  cardDialog.dataset.paper = String(currentCard % 3);
  if (!cardDialog.open) showPanel(cardDialog);
}
cardDialog.querySelector('.earlier').onclick = () => showCard(currentCard - 1);
cardDialog.querySelector('.later').onclick = () => showCard(currentCard + 1);
cardDialog.addEventListener('keydown', event => {
  if (event.key === 'ArrowRight') showCard(currentCard + 1);
  if (event.key === 'ArrowLeft') showCard(currentCard - 1);
});
greetings.forEach(([title], index) => {
  const card = document.createElement('button');
  card.type = 'button';
  card.className = 'postcard card-' + index;
  card.textContent = title;
  card.onclick = () => showCard(index);
  card.tabIndex = -1;
  world.append(card);
});
function toggleFan() {
  if (demo) setDemo(false);
  floating = !floating;
  world.classList.toggle('fanned', floating);
  fanButton.setAttribute('aria-pressed', String(floating));
  fanButton.querySelector('span').textContent = floating ? '收回挂饰' : '散开挂饰';
  for (const card of world.querySelectorAll('.postcard')) card.tabIndex = floating ? 0 : -1;
  if (graphics) graphics.unwrapped = floating;
  updateStatus();
}
function openParcel() {
  if (giftOpening || isSceneModalOpen() || !sceneEntered) return;
  giftOpening = true;
  waitForClose = hand.detected;
  void showGift();
}
fanButton.addEventListener('click', toggleFan);
document.querySelector('#parcel').addEventListener('click', openParcel);
document.querySelector('#greet').addEventListener('click', () => showCard(Math.floor(Math.random() * greetings.length)));
let drag;
world.addEventListener('pointerdown', event => {
  if (event.target.closest('button') || event.button !== 0) return;
  drag = { id:event.pointerId, x:event.clientX, y:event.clientY, angle:graphics?.rotation || 0 };
  world.setPointerCapture(event.pointerId);
});
world.addEventListener('pointermove', event => {
  if (drag?.id !== event.pointerId || !graphics) return;
  graphics.rotation = drag.angle + (event.clientX - drag.x) * .012;
  graphics.dirty = true;
});
world.addEventListener('pointerup', event => {
  if (drag?.id !== event.pointerId) return;
  const moved = Math.hypot(event.clientX - drag.x, event.clientY - drag.y);
  drag = null;
  if (moved > 7) return;
  const box = world.getBoundingClientRect();
  const x = event.clientX - box.left - box.width / 2;
  const y = event.clientY - box.top;
  const unit = Math.min(box.height / 5.34,box.width / 3.78);
  const px=x/unit, py=(box.height/2-y)/unit;
  const parcel = graphics?.fir.hitGift(px,py) || (!floating && py<=-1.7 && py>=-2.48 && Math.abs(px)<1.62);
  if (!demo && parcel) openParcel();
  else if (!demo && (floating || Math.abs(px)<1.57 && Math.abs(py)<2.5)) showCard(currentCard + 1);
  else actions.meteor();
});
world.addEventListener('lostpointercapture', () => { drag = null; });
window.addEventListener('pagehide', () => { giftLock.close(); gifts.close(); });
const snow = document.querySelector('.skyfall');
for (let i = 0; i < (innerWidth > 760 ? 118 : 58); i++) {
  const flake = document.createElement('i');
  const speed = 13 + Math.random() * 19;
  flake.textContent = i % 5 === 0 ? '❄' : i % 3 === 0 ? '✧' : '•';
  flake.style.setProperty('--x', (Math.random() * 102 - 5) + '%');
  flake.style.setProperty('--y', (reducedMotion.matches ? Math.random() * 99 : 0) + '%');
  flake.style.setProperty('--size', (i % 5 === 0 ? 12 + Math.random() * (innerWidth > 760 ? 35 : 18) : 5 + Math.random() * 10) + 'px');
  flake.style.setProperty('--opacity', Math.random() * .5 + .18);
  flake.style.setProperty('--speed', speed + 's');
  flake.style.setProperty('--delay', -speed * Math.random() + 's');
  snow.append(flake);
}
void setupGraphics();
