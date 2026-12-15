// Apply the saved theme before first paint to avoid a flash.
(function () {
  var t = localStorage.getItem('theme') || 'system';
  if (t === 'system') t = matchMedia('(prefers-color-scheme: light)').matches ? 'light' : 'dark';
  document.documentElement.dataset.theme = t;
})();
