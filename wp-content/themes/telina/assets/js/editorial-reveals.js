const revealTargets = '[data-scroll-reveal], [data-scroll-reveal-group] > *';
const independentMotion = '[data-aos], dialog, .hero-scene, .marketing-hero, .voip-hero, .blog-archive-hero, .blog-article-hero, .company-hero';
const directions = ['right', 'left', 'below'];

function prepareReveals() {
  for (const element of document.querySelectorAll(revealTargets)) {
    if (element.closest(independentMotion)) continue;
    const group = element.parentElement;
    const groupDirection = group?.getAttribute('data-scroll-reveal-group');
    const reveal = element.dataset.scrollReveal;

    if (reveal === 'fade') {
      element.dataset.aos = 'telina-fade';
      continue;
    }

    if (groupDirection != null) {
      const step = [...group.children].indexOf(element) % directions.length;
      element.dataset.aosDirection ??= directions.includes(groupDirection) ? groupDirection : directions[step];
      element.dataset.aosDelay ??= String(100 * step);
    }
    if (group?.matches('.mobile-swipe-track[data-scroll-reveal-group][id]')) {
      // Start all cards from the track's vertical position, regardless of horizontal scroll.
      element.dataset.aosAnchor = `#${CSS.escape(group.id)}`;
      element.dataset.aosAnchorPlacement = 'top-center';
      element.dataset.aosOffset = '-96';
    }

    if (directions.includes(reveal)) element.dataset.aosDirection = reveal;
    if (element.hasAttribute('data-aos-direction')) {
      element.dataset.aos = 'telina-card';
      element.dataset.aosOnce ??= 'false';
      continue;
    }

    element.dataset.aos = element.matches('.comparison-scroll, .panel-stack, .mobile-swipe-track') ? 'telina-fade' : 'telina-rise';
  }

  for (const section of document.querySelectorAll('main section, main.content-view')) {
    if (!section.closest(independentMotion) && !section.querySelector('[data-aos]')) {
      section.dataset.aos = 'telina-fade';
    }
  }
}

function showFocusedTarget({ target }) {
  if (!target.matches?.(':focus-visible')) return;
  for (let element = target.closest('[data-aos]'); element; element = element.parentElement?.closest('[data-aos]')) {
    element.dataset.aosFocused = '';
  }
}

export function enableEditorialReveals() {
  const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)');
  let started = false;

  async function sync() {
    if (started || reducedMotion.matches) return;
    prepareReveals();
    if (!document.querySelector('[data-aos]')) return;
    const { default: AOS } = await import('aos');
    if (started || reducedMotion.matches) return;
    started = true;
    AOS.init({ once: true, offset: 112, throttleDelay: 48, disableMutationObserver: true });
    document.addEventListener('focusin', showFocusedTarget);
    showFocusedTarget({ target: document.activeElement });
    document.fonts.ready.then(() => AOS.refresh());
    document.addEventListener('telina:before-reveal', () => AOS.refresh(), { once: true });
    window.addEventListener('pageshow', () => AOS.refresh());
    if ('ResizeObserver' in window) {
      let refreshTimer;
      const layout = new ResizeObserver(() => {
        clearTimeout(refreshTimer);
        refreshTimer = setTimeout(() => AOS.refresh(), 120);
      });
      const main = document.querySelector('main');
      if (main) layout.observe(main);
    }
  }

  const load = () => { sync().catch(() => { /* Leave content visible if the optional chunk fails to load. */ }); };
  reducedMotion.addEventListener('change', load);
  load();
}
