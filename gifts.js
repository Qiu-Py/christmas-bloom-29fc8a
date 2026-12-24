export function createGiftExperience({ onClose, onOpen } = {}) {
  const dialog = document.createElement('dialog');
  dialog.className = 'gift-overlay';
  dialog.setAttribute('aria-labelledby', 'gift-overlay-title');
  dialog.innerHTML = `
    <div class="gift-overlay__card">
      <div class="gift-overlay__flare" aria-hidden="true">
        <i></i><i></i><i></i><i></i><i></i><i></i>
      </div>
      <header class="gift-overlay__header">
        <span class="gift-overlay__parcel" aria-hidden="true"><i></i></span>
        <h2 id="gift-overlay-title">圣诞礼物</h2>
        <button class="gift-overlay__icon gift-overlay__close" type="button" aria-label="关闭礼物" autofocus>×</button>
      </header>
      <div class="gift-overlay__album" hidden>
        <div class="gift-overlay__photos" aria-label="礼物照片"></div>
        <p class="gift-overlay__note" aria-live="polite"></p>
        <nav class="gift-overlay__navigation" aria-label="礼物翻页">
          <button class="gift-overlay__button gift-overlay__prev" type="button">上一份</button>
          <output class="gift-overlay__count" aria-live="polite"></output>
          <button class="gift-overlay__button gift-overlay__next" type="button">下一份</button>
        </nav>
      </div>
      <div class="gift-overlay__zoom" hidden>
        <img alt="">
        <button class="gift-overlay__button gift-overlay__back" type="button">返回礼物</button>
      </div>
    </div>`;

  const closeButton = dialog.querySelector('.gift-overlay__close');
  const album = dialog.querySelector('.gift-overlay__album');
  const photos = dialog.querySelector('.gift-overlay__photos');
  const note = dialog.querySelector('.gift-overlay__note');
  const count = dialog.querySelector('.gift-overlay__count');
  const prev = dialog.querySelector('.gift-overlay__prev');
  const next = dialog.querySelector('.gift-overlay__next');
  const zoom = dialog.querySelector('.gift-overlay__zoom');
  const enlargedPhoto = zoom.querySelector('img');
  const back = dialog.querySelector('.gift-overlay__back');
  let collections;
  let collection = 0;
  let zoomTrigger;

  function showPhoto(source, label, button) {
    zoomTrigger = button;
    enlargedPhoto.src = source;
    enlargedPhoto.alt = label;
    album.hidden = true;
    zoom.hidden = false;
    back.focus({ preventScroll: true });
  }

  function resetZoom(restoreFocus = false) {
    zoom.hidden = true;
    enlargedPhoto.removeAttribute('src');
    if (restoreFocus) {
      album.hidden = false;
      zoomTrigger?.focus({ preventScroll: true });
    }
    zoomTrigger = undefined;
  }

  function renderGift() {
    const gift = collections[collection];
    photos.dataset.count = gift.photos.length;
    photos.replaceChildren();

    for (const [index, source] of gift.photos.entries()) {
      const label = `第 ${collection + 1} 份礼物的第 ${index + 1} 张照片`;
      const button = document.createElement('button');
      button.className = 'gift-overlay__photo';
      button.type = 'button';
      button.setAttribute('aria-label', `放大${label}`);
      button.style.setProperty('--photo-delay', `${index * 70}ms`);
      const image = new Image();
      image.src = source;
      image.alt = '';
      button.append(image);
      button.addEventListener('click', () => showPhoto(source, label, button));
      photos.append(button);
    }

    note.textContent = gift.note;
    count.value = `${String(collection + 1).padStart(2, '0')} / ${String(collections.length).padStart(2, '0')}`;
    album.hidden = false;
  }

  function cycle(amount) {
    if (!collections || album.hidden) return;
    collection = (collection + amount + collections.length) % collections.length;
    if (photos.contains(document.activeElement)) (amount < 0 ? prev : next).focus({ preventScroll: true });
    renderGift();
  }

  function open(groups) {
    if (dialog.open) return false;
    collections = groups;
    collection = 0;
    if (!Array.isArray(collections) || !collections.length) return false;
    resetZoom();
    (document.fullscreenElement || document.body).append(dialog);
    renderGift();
    dialog.showModal();
    onOpen?.();
    return true;
  }

  function close() {
    dialog.close();
  }

  closeButton.addEventListener('click', close);
  back.addEventListener('click', () => resetZoom(true));
  prev.addEventListener('click', () => cycle(-1));
  next.addEventListener('click', () => cycle(1));
  dialog.addEventListener('cancel', (event) => {
    if (zoom.hidden) return;
    event.preventDefault();
    resetZoom(true);
  });
  dialog.addEventListener('close', () => {
    if (dialog.open) return;
    collections = null;
    resetZoom();
    photos.replaceChildren();
    note.textContent = '';
    album.hidden = true;
    onClose?.();
  });
  dialog.addEventListener('click', (event) => {
    if (event.target === dialog) close();
  });
  dialog.addEventListener('keydown', (event) => {
    if (event.key === 'ArrowLeft' || event.key === 'ArrowRight') {
      event.preventDefault();
      cycle(event.key === 'ArrowLeft' ? -1 : 1);
    }
  });

  let touch;
  dialog.addEventListener('touchstart', (event) => {
    touch = event.touches.length === 1 ? event.touches[0] : null;
  }, {passive: true});
  dialog.addEventListener('touchend', (event) => {
    if (!touch || event.touches.length || !collections) return;
    const end = event.changedTouches[0];
    const dx = end.clientX - touch.clientX;
    const dy = end.clientY - touch.clientY;
    touch = null;
    if (Math.abs(dx) > 55 && Math.abs(dy) < Math.abs(dx) * .5) cycle(dx < 0 ? 1 : -1);
  }, {passive: true});
  return { open, close, isOpen: () => dialog.open };
}
