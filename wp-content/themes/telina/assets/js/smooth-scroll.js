const desktopMotion = matchMedia('(min-width: 1024px) and (pointer: fine) and (prefers-reduced-motion: no-preference)');
let controller;

export function enableSmoothScroll() {
  const sectionNavigation = document.querySelector('[data-section-scroll]');
  const continuous = sectionNavigation?.dataset.sectionScroll === 'continuous';
  const smoothWheel = !sectionNavigation || continuous;
  const motion = continuous ? matchMedia('(prefers-reduced-motion: no-preference)') : desktopMotion;
  const stop = () => {
    if (controller?.isScrolling === 'smooth') controller.reset();
  };

  async function sync() {
    if (!motion.matches) {
      controller?.destroy();
      controller = undefined;
      return;
    }

    const { default: Lenis } = await import('lenis');
    if (!motion.matches || controller) return;
    controller = new Lenis({
      autoRaf: true,
      smoothWheel,
      syncTouch: continuous,
      stopInertiaOnNavigate: true,
      virtualScroll: ({ event, deltaX, deltaY }) => smoothWheel && !event.defaultPrevented && !event.ctrlKey && !event.metaKey
        && !event.altKey && !event.shiftKey && (event.type === 'touchstart' || Math.abs(deltaY) > Math.abs(deltaX))
        && !document.querySelector('dialog[open], .site-nav[data-open="true"], .site-splash:not([hidden])'),
      prevent: (node) => node.matches(
        'dialog, input, textarea, select, [contenteditable], [role="slider"], .site-header, .comparison-scroll, .mobile-swipe-track, .section-nav-inner, .home-blog-viewport',
      ),
    });
  }

  const load = () => { sync().catch(() => { /* Keep native scrolling if the optional chunk fails to load. */ }); };
  motion.addEventListener('change', load);
  window.addEventListener('hashchange', stop);
  window.addEventListener('pointerdown', stop, { passive: true });
  window.addEventListener('keydown', (event) => {
    if (['Tab', 'ArrowUp', 'ArrowDown', 'PageUp', 'PageDown', 'Home', 'End', ' '].includes(event.key)) stop();
  });
  load();
}

export function scrollPageTo(top, animate) {
  if (controller && animate) {
    controller.scrollTo(top, { duration: .68, easing: (time) => 1 - (1 - time) ** 4 });
    return;
  }
  controller?.reset();
  window.scrollTo({ top, behavior: animate ? 'smooth' : 'instant' });
}
