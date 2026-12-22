// While a new version is spreading through the network, an old module can meet a
// new one and refuse to start. If that happens before the page is running, wait a
// moment and load it again; three times at most.
addEventListener('error', (e) => {
  const script = e.target && e.target.tagName === 'SCRIPT';
  if (window.kalends || !(script || e.message)) return;
  const n = +(sessionStorage.getItem('retry') || 0);
  if (n >= 3) return;
  sessionStorage.setItem('retry', n + 1);
  setTimeout(() => location.reload(), 1200 * (n + 1));
}, true);
