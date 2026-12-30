// Loaded before the game. Kept out of index.html so the page needs no inline script.
// If an image fails, try its data-fallback once (art ships as .jpg or .png).
document.addEventListener('error', (event) => {
  const img = event.target;
  if (img instanceof HTMLImageElement && img.dataset.fallback) {
    const next = img.dataset.fallback;
    delete img.dataset.fallback;
    img.src = next;
  }
}, true);

if ('serviceWorker' in navigator) {
  navigator.serviceWorker.register('sw.js').catch(() => {});
}
