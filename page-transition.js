(() => {
  if (location.protocol === 'file:') {
    document.documentElement.classList.add('file-preview');
    const demoLink = document.querySelector('[data-umt-demo]');
    if (demoLink) demoLink.href = 'http://127.0.0.1:4173/demo/umt-rate/';
    return;
  }

  // Profile links in the Next.js demo use full document navigation so they
  // participate in the same crossfade as the portfolio pages.
  if (!location.pathname.startsWith('/demo/umt-rate/')) return;
  document.addEventListener('click', event => {
    const link = event.target.closest?.('a[href]');
    if (!link || event.defaultPrevented || event.button !== 0 ||
      event.metaKey || event.ctrlKey || event.shiftKey || event.altKey ||
      link.hasAttribute('download') || (link.target && link.target !== '_self')) return;

    const target = new URL(link.href);
    if (target.origin !== location.origin || !target.pathname.startsWith('/demo/umt-rate/') ||
      target.pathname === location.pathname) return;

    event.preventDefault();
    location.assign(target.href);
  }, true);
})();
