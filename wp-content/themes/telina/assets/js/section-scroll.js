import { scrollPageTo } from './smooth-scroll.js';

const gestureGap = 160;
const tolerance = 10;
const readingOverlap = 72;

export function enableSectionScroll() {
  const main = document.querySelector('[data-section-scroll]');
  if (!main) return;
  const continuousWheel = main.dataset.sectionScroll === 'continuous';

  const sections = [...main.querySelectorAll(':scope > section')];
  if (sections.length < 2) return;

  const header = document.querySelector('.site-header');
  const hero = main.querySelector(':scope > [data-hero]');
  const landingNav = main.querySelector('.landing-nav-shell');
  const sectionNav = landingNav?.querySelector('.section-nav');
  const footer = document.querySelector('.site-footer');
  if (footer) sections.push(footer);

  const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)');
  let lastWheel = -Infinity;
  let consumed = false;
  let scrollingHero = false;
  let travel = 0;
  let destination = null;
  let destinationTime = 0;
  let stopHashTracking = () => {};

  function heroFinish(top, bottom) {
    const start = top - (header?.getBoundingClientRect().bottom ?? 0);
    const end = bottom - window.innerHeight;
    return start + (end - start) * Number(hero.dataset.heroScrollFinish ?? 1);
  }

  function sectionLayout(section) {
    const headerBottom = header?.getBoundingClientRect().bottom ?? 0;
    const hasSectionNav = sectionNav && (landingNav.compareDocumentPosition(section) & Node.DOCUMENT_POSITION_FOLLOWING);
    const offset = headerBottom + (hasSectionNav ? sectionNav.offsetHeight : 0);
    const { top, bottom, height } = section.getBoundingClientRect();
    const padding = getComputedStyle(section);
    const contentTop = top + parseFloat(padding.paddingBlockStart);
    const contentBottom = bottom - parseFloat(padding.paddingBlockEnd);
    const focus = section.querySelector(':scope > [data-section-focus]')?.getBoundingClientRect();
    const focusTop = focus?.top ?? contentTop;
    const focusHeight = focus?.height ?? contentBottom - contentTop;
    const screen = Math.max(120, window.innerHeight - offset);
    const gap = screen > focusHeight ? (screen - focusHeight) / 2 : 16;
    const start = window.scrollY + focusTop - offset - gap;
    return { top: window.scrollY + top, height, start, screen, contentEnd: window.scrollY + contentBottom };
  }

  function stops() {
    const max = Math.max(0, document.documentElement.scrollHeight - window.innerHeight);
    const points = [0];
    for (const section of sections) {
      const { top, height, start, screen, contentEnd } = sectionLayout(section);
      if (!height) continue;

      if (section.classList.contains('hero-motion-enabled')) {
        // Returning from the next section resumes the diagram at the end of its timeline.
        const end = Math.min(max, heroFinish(top, top + height));
        if (end > 0) points.push(end);
        continue;
      }

      const first = Math.max(0, Math.min(max, start));
      points.push(first);
      // Keep every part of long sections reachable, with some overlap for reading.
      const end = Math.min(max, contentEnd - window.innerHeight + 16);
      for (let point = first + screen - readingOverlap; point < end - tolerance; point += screen - readingOverlap) {
        points.push(point);
      }
      if (end > first + 24) points.push(end);
    }
    return [...new Set([...points, max])].sort((a, b) => a - b);
  }

  function moveTo(top, animate = true) {
    const max = Math.max(0, document.documentElement.scrollHeight - window.innerHeight);
    destination = Math.max(0, Math.min(max, top));
    destinationTime = performance.now();
    scrollPageTo(destination, animate && !reducedMotion.matches);
  }

  const hashTarget = (hash) => sections.find(section => section.id && hash === '#' + section.id);
  function alignHash() {
    stopHashTracking();
    const section = hashTarget(location.hash);
    if (!section) return;

    const align = () => {
      const { start } = sectionLayout(section);
      if (Math.abs(start - window.scrollY) > 2) moveTo(start, false);
    };
    align();
    // Lazy media and opening panels can change a deep link's height after the first paint.
    let settleTimer;
    const layout = new ResizeObserver(() => {
      clearTimeout(settleTimer);
      settleTimer = setTimeout(align, 100);
    });
    layout.observe(section);
    layout.observe(main);
    const expiry = setTimeout(() => stopHashTracking(), 1200);
    stopHashTracking = () => {
      layout.disconnect();
      clearTimeout(settleTimer);
      clearTimeout(expiry);
      stopHashTracking = () => {};
    };
  }

  function clearDestination() { destination = null; }
  window.addEventListener('scrollend', clearDestination);
  window.addEventListener('pointerdown', () => {
    stopHashTracking();
    clearDestination();
    lastWheel = -Infinity;
  }, { passive: true });
  window.addEventListener('keydown', () => {
    stopHashTracking();
    clearDestination();
  });
  window.addEventListener('hashchange', () => {
    clearDestination();
    requestAnimationFrame(alignHash);
  });
  if (hashTarget(location.hash)) {
    const initialHash = location.hash;
    document.addEventListener('telina:before-reveal', () => {
      if (location.hash === initialHash) alignHash();
    }, { once: true });
    const alignInitialHash = () => document.fonts.ready.then(() => {
      if (location.hash === initialHash) requestAnimationFrame(alignHash);
    });
    if (document.readyState === 'complete') alignInitialHash();
    else window.addEventListener('load', alignInitialHash, { once: true });
  }

  window.addEventListener('wheel', (event) => {
    stopHashTracking();
    if (continuousWheel) return;
    if (event.defaultPrevented || !event.cancelable || event.ctrlKey || event.metaKey || event.altKey || event.shiftKey
      || Math.abs(event.deltaY) <= Math.abs(event.deltaX) || !(event.target instanceof Element)
      || event.target.closest('input, textarea, select, [contenteditable], [role="slider"], .site-header')
      || document.querySelector('dialog[open], .site-nav[data-open="true"], .site-splash:not([hidden])')) return;

    for (let node = event.target; node && node !== document.body; node = node.parentElement) {
      if (node.scrollHeight > node.clientHeight + 1 && /^(auto|scroll|overlay)$/.test(getComputedStyle(node).overflowY)) return;
    }

    const now = performance.now();
    if (now - lastWheel > gestureGap) {
      consumed = false;
      scrollingHero = false;
      travel = 0;
    }
    lastWheel = now;
    if (!consumed && hero?.classList.contains('hero-motion-enabled')) {
      // Keep native scrolling until the receipt finishes. The next gesture moves to Products.
      const { top, bottom } = hero.getBoundingClientRect();
      const remaining = heroFinish(top, bottom);
      scrollingHero ||= event.deltaY > 0 ? remaining > 1 : remaining >= -tolerance;
    }
    if (scrollingHero) return;

    event.preventDefault();
    if (consumed) return;

    travel += event.deltaY * (event.deltaMode === 1 ? 16 : event.deltaMode === 2 ? window.innerHeight : 1);
    if (Math.abs(travel) < 12) return;
    consumed = true;

    const points = stops();
    const origin = destination !== null && now - destinationTime < 800 ? destination : window.scrollY;
    const next = travel > 0
      ? points.find(point => point > origin + tolerance)
      : points.findLast(point => point < origin - tolerance);
    if (next === undefined) return;

    moveTo(next);
  }, { passive: continuousWheel });

  return (target) => {
    stopHashTracking();
    if (!sections.includes(target)) return false;
    moveTo(sectionLayout(target).start);
    return true;
  };
}
