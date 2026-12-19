const viewer = document.querySelector('.screenshot-viewer');
const preview = viewer.querySelector('img');
const title = viewer.querySelector('#screenshot-title');
const original = viewer.querySelector('.screenshot-original');

document.querySelectorAll('.screenshot-open').forEach(link => {
  link.addEventListener('click', event => {
    if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey || !viewer.showModal) return;

    const thumbnail = link.querySelector('img');
    title.textContent = link.closest('figure').querySelector('figcaption strong').textContent;
    preview.alt = thumbnail.alt;
    preview.src = link.href;
    original.href = link.href;
    event.preventDefault();
    link.focus({ preventScroll: true });
    viewer.showModal();
  });
});

const gallery = document.querySelector('.tw-gallery');
if (gallery) {
  const picker = gallery.querySelector('[role=group]');
  const controls = picker ? picker.querySelectorAll('button') : [];
  if (picker) picker.hidden = false;
  controls.forEach((button, index) => {
    button.addEventListener('click', () => {
      const tablet = index === 1;
      gallery.classList.toggle('ipad', tablet);
      controls.forEach(control => control.setAttribute('aria-pressed', String(control === button)));
      gallery.querySelectorAll('.screenshot-open').forEach(link => {
        const img = link.querySelector('img');
        const changeDevice = url => url.replace(/(iphone|ipad)-/, tablet ? 'ipad-' : 'iphone-');
        link.href = changeDevice(link.href);
        img.src = changeDevice(img.src);
        img.width = tablet ? 620 : 420;
        img.height = tablet ? 827 : 913;
      });
    });
  });
}

const video = document.querySelector('.tw-player video');
const play = document.querySelector('.tw-player button');
if (video && play) {
  play.hidden = !video.paused;
  play.addEventListener('click', async () => {
    try {
      await video.play();
      video.focus({ preventScroll: true });
    } catch {
      play.hidden = true; // Keep native controls accessible if playback is blocked.
    }
  });
  video.addEventListener('play', () => { play.hidden = true; });
  video.addEventListener('ended', () => { play.hidden = false; });
}
