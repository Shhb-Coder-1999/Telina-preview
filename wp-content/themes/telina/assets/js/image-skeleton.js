(() => {
  const STATE_ATTRIBUTE = 'data-img-skeleton';
  const LAZY_MARGIN = '320px 0px';
  const tracked = new WeakSet();
  const revealed = new WeakSet();

  const isEligible = (img) => {
    if (!(img instanceof HTMLImageElement) || tracked.has(img)) return false;
    if (img.hasAttribute('data-no-skeleton') || img.closest('[data-no-skeleton]')) return false;
    return Boolean(img.getAttribute('src') || img.getAttribute('srcset'));
  };

  const isReady = (img) => img.complete && img.naturalWidth > 0;

  const startLoading = (img) => {
    if (isReady(img)) {
      img.setAttribute(STATE_ATTRIBUTE, 'loaded');
    } else if (img.complete) {
      img.setAttribute(STATE_ATTRIBUTE, 'error');
    } else {
      img.setAttribute(STATE_ATTRIBUTE, 'loading');
    }
  };

  const observer = 'IntersectionObserver' in window
    ? new IntersectionObserver((entries) => {
        for (const entry of entries) {
          if (!entry.isIntersecting) continue;
          const img = entry.target;
          observer.unobserve(img);
          revealed.add(img);
          startLoading(img);
        }
      }, { rootMargin: LAZY_MARGIN })
    : null;

  const track = (img) => {
    if (!isEligible(img)) return;
    tracked.add(img);
    if (img.complete) startLoading(img);
    if (observer) {
      observer.observe(img);
    } else {
      revealed.add(img);
      startLoading(img);
    }
  };

  const refresh = (img) => {
    const wasRevealed = revealed.has(img);
    tracked.delete(img);
    observer?.unobserve(img);
    img.removeAttribute(STATE_ATTRIBUTE);
    track(img);
    if (wasRevealed) startLoading(img);
  };

  const scan = (root) => {
    if (!root) return;
    if (root instanceof HTMLImageElement) {
      track(root);
      return;
    }
    root.querySelectorAll?.('img').forEach(track);
  };

  document.addEventListener('load', (event) => {
    const img = event.target;
    if (img instanceof HTMLImageElement && tracked.has(img)) {
      img.setAttribute(STATE_ATTRIBUTE, 'loaded');
    }
  }, true);

  document.addEventListener('error', (event) => {
    const img = event.target;
    if (img instanceof HTMLImageElement && tracked.has(img)) {
      img.setAttribute(STATE_ATTRIBUTE, 'error');
    }
  }, true);

  const mutations = new MutationObserver((records) => {
    for (const record of records) {
      if (record.type === 'attributes') {
        const img = record.target;
        if (!(img instanceof HTMLImageElement)) continue;
        if (tracked.has(img)) refresh(img);
        else track(img);
        continue;
      }
      for (const node of record.addedNodes) {
        if (node.nodeType === 1) scan(node);
      }
    }
  });

  const start = () => {
    if (!document.documentElement) return;
    mutations.observe(document.documentElement, {
      childList: true,
      subtree: true,
      attributes: true,
      attributeFilter: ['src', 'srcset'],
    });
    scan(document);
  };

  if (document.documentElement) start();
  else document.addEventListener('DOMContentLoaded', start, { once: true });

  window.addEventListener('pageshow', (event) => {
    if (event.persisted) scan(document);
  });
})();
