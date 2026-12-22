const albumUrl = new URL('./assets/gift-album.bin', import.meta.url);
const keyNamespace = `${location.pathname}:christmas-gift:v1`;
const invitationPattern = /^[A-Za-z0-9_-]{43}$/;
const saltLength = 16;
const ivLength = 12;
const iterations = 310000;

function readInvitation() {
  const fragment = new URLSearchParams(location.hash.slice(1));
  const secret = fragment.get('gift') ?? '';
  if (invitationPattern.test(secret)) {
    try { sessionStorage.setItem(keyNamespace, secret); } catch {}
    history.replaceState(history.state, '', location.pathname + location.search);
    return secret;
  }
  try {
    const stored = sessionStorage.getItem(keyNamespace) ?? '';
    if (invitationPattern.test(stored)) return stored;
  } catch {}
  return '';
}

async function decryptAlbum(envelope, invitation, pin) {
  const salt = envelope.subarray(0, saltLength);
  const iv = envelope.subarray(saltLength, saltLength + ivLength);
  const encrypted = envelope.subarray(saltLength + ivLength);
  const secret = new TextEncoder().encode(`${invitation}:${pin}`);
  const material = await crypto.subtle.importKey('raw', secret, 'PBKDF2', false, ['deriveKey']);
  const key = await crypto.subtle.deriveKey(
    { name: 'PBKDF2', salt, iterations, hash: 'SHA-256' },
    material,
    { name: 'AES-GCM', length: 256 },
    false,
    ['decrypt']
  );
  const plaintext = await crypto.subtle.decrypt({ name: 'AES-GCM', iv }, key, encrypted);
  return JSON.parse(new TextDecoder().decode(plaintext));
}

export function createGiftLock() {
  const invitation = readInvitation();
  const dialog = document.createElement('dialog');
  dialog.className = 'gift-lock';
  dialog.setAttribute('aria-labelledby', 'gift-lock-title');
  dialog.innerHTML = `
    <button class="gift-lock-close" type="button" aria-label="关闭">×</button>
    <div class="gift-lock-emblem" aria-hidden="true"><i></i></div>
    <h2 id="gift-lock-title">圣诞礼物</h2>
    <p class="gift-lock-instructions">输入 6 位密码，拆开你的圣诞礼物。</p>
    <form class="gift-lock-form" autocomplete="off">
      <label for="gift-pin">礼物密码</label>
      <input id="gift-pin" name="gift-pin" type="password" inputmode="numeric" autocomplete="off" maxlength="6" pattern="[0-9]{6}" required>
      <button class="primary" type="submit">解锁礼物</button>
    </form>
    <p class="gift-lock-feedback" role="status" aria-live="polite"></p>`;

  const close = dialog.querySelector('.gift-lock-close');
  const form = dialog.querySelector('form');
  const field = dialog.querySelector('#gift-pin');
  const submit = form.querySelector('button');
  const instructions = dialog.querySelector('.gift-lock-instructions');
  const feedback = dialog.querySelector('.gift-lock-feedback');
  let envelopeRequest;
  let album;
  let resolvePrompt;
  let generation = 0;

  function getEnvelope() {
    envelopeRequest ??= fetch(albumUrl).then(async (response) => {
      if (!response.ok) throw new Error('Album unavailable');
      const envelope = new Uint8Array(await response.arrayBuffer());
      if (envelope.byteLength <= saltLength + ivLength + 16) throw new Error('Incomplete album');
      return envelope;
    }).catch((error) => {
      envelopeRequest = undefined;
      throw error;
    });
    return envelopeRequest;
  }

  function open() {
    if (album) return Promise.resolve(true);
    if (dialog.open) return Promise.resolve(false);
    const canUnlock = Boolean(invitation && globalThis.crypto?.subtle);
    form.hidden = !canUnlock;
    if (!invitation) instructions.textContent = '圣诞树可以一起玩。照片礼物请用收到的专属链接打开。';
    else if (!canUnlock) instructions.textContent = '请用支持加密功能的新版浏览器，通过 HTTPS 打开。';
    (document.fullscreenElement || document.body).append(dialog);
    dialog.showModal();
    if (canUnlock) field.focus();
    else close.focus();
    return new Promise((resolve) => { resolvePrompt = resolve; });
  }

  function finish() {
    generation++;
    form.reset();
    field.removeAttribute('aria-invalid');
    feedback.textContent = '';
    submit.disabled = false;
    resolvePrompt?.(Boolean(album));
    resolvePrompt = undefined;
  }

  close.addEventListener('click', () => dialog.close());
  dialog.addEventListener('close', finish);
  dialog.addEventListener('click', (event) => {
    const bounds = dialog.getBoundingClientRect();
    if (event.target === dialog && (event.clientX < bounds.left || event.clientX > bounds.right || event.clientY < bounds.top || event.clientY > bounds.bottom)) dialog.close();
  });
  field.addEventListener('input', () => {
    field.removeAttribute('aria-invalid');
    if (!submit.disabled) feedback.textContent = '';
  });
  form.addEventListener('submit', async (event) => {
    event.preventDefault();
    if (submit.disabled || !invitation) return;
    const attempt = ++generation;
    const pin = field.value;
    submit.disabled = true;
    feedback.textContent = '正在解锁礼物…';
    try {
      const envelope = await getEnvelope();
      const result = await decryptAlbum(envelope, invitation, pin);
      if (attempt !== generation || !dialog.open) return;
      album = result;
      dialog.close();
    } catch (error) {
      if (attempt !== generation || !dialog.open) return;
      if (error.name === 'OperationError') {
        field.setAttribute('aria-invalid', 'true');
        feedback.textContent = '密码不对，再试一次。';
        field.focus();
        field.select();
      } else {
        feedback.textContent = '礼物暂时没加载出来，请重试。';
      }
      submit.disabled = false;
    }
  });

  return {
    open,
    isOpen: () => dialog.open,
    getAlbum: () => album,
  };
}
