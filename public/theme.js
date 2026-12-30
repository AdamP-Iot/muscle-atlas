// Runs before the first paint so the page never flashes in the wrong theme.
try {
  var saved = localStorage.getItem('ma-theme');
  var theme = saved === 'light' ? 'light' : 'dark';
  document.documentElement.dataset.theme = theme;
  if (theme === 'light') document.querySelector('meta[name="theme-color"]').setAttribute('content', '#eef1f1');
} catch (e) {}
