// A classic worker lets the pinned MediaPipe WASM loader use importScripts.
const recognizer = import('./hands.js')
  .then(({ createHandRecognizer }) => createHandRecognizer(new OffscreenCanvas(1, 1)));

recognizer.then(() => self.postMessage({ type: 'ready' }), () => self.postMessage({ type: 'error' }));

self.addEventListener('message', async ({ data }) => {
  const { bitmap, time } = data;
  try {
    const model = await recognizer;
    const { landmarks, worldLandmarks } = model.detectForVideo(bitmap, time);
    self.postMessage({ type: 'frame', time, landmarks, worldLandmarks });
  } catch {
    self.postMessage({ type: 'error' });
  } finally {
    bitmap.close();
  }
});
