// Runs before the first paint so the page never flashes in the wrong theme.
try {
  var saved = localStorage.getItem('ma-theme');
  var theme = saved === 'light' || saved === 'dark' ? saved : matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light';
  document.documentElement.dataset.theme = theme;
  if (theme === 'dark') document.querySelector('meta[name="theme-color"]').setAttribute('content', '#14181a');
} catch (e) {}
