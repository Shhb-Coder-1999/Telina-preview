import { scrollPageTo } from './smooth-scroll.js';

function findTarget(hash) {
  if (!hash || hash === '#') return null;
  try {
    return document.getElementById(decodeURIComponent(hash.slice(1)));
  } catch {
    return null;
  }
}

function anchorPosition(target) {
  if (target === document.body) return 0;
  const header = document.querySelector('.site-header');
  const sectionNav = document.querySelector('.landing-nav-shell .section-nav');
  const followsNav = sectionNav && (sectionNav.compareDocumentPosition(target) & Node.DOCUMENT_POSITION_FOLLOWING);
  const chrome = (header?.getBoundingClientRect().bottom ?? 0) + (followsNav ? sectionNav.offsetHeight : 0);
  const scrollPadding = parseFloat(getComputedStyle(document.documentElement).scrollPaddingBlockStart) || 0;
  const targetMargin = parseFloat(getComputedStyle(target).scrollMarginBlockStart) || 0;
  return Math.max(0, window.scrollY + target.getBoundingClientRect().top - Math.max(chrome, scrollPadding) - targetMargin);
}

function trackSectionHash() {
  const sections = [...document.querySelectorAll('main > section, main section[id]')]
    .filter(section => !section.closest('[data-hero]'));
  const hero = document.querySelector('main > [data-hero]');
  if (!sections.some(section => section.id)) return () => {};
  if (hero) sections.unshift(hero);

  const header = document.querySelector('.site-header');
  const nav = document.querySelector('.landing-nav-shell .section-nav');
  let active;
  let preserve = true;
  let timer;

  function update() {
    if (document.documentElement.dataset.telinaPhase === 'loading') return;
    const headerBottom = header?.getBoundingClientRect().bottom ?? 0;
    const navBounds = nav?.getBoundingClientRect();
    const chrome = navBounds && navBounds.top <= headerBottom + 2 ? Math.max(headerBottom, navBounds.bottom) : headerBottom;
    const line = (chrome + window.innerHeight) / 2;
    // The later match wins when an addressable section sits inside another.
    const section = sections.findLast((item) => {
      const { top, height } = item.getBoundingClientRect();
      return height > 0 && top <= line;
    });
    const next = section?.id ?? '';
    if (!preserve && next !== active) {
      const url = new URL(location.href);
      url.hash = next;
      if (url.hash !== location.hash) history.replaceState(history.state, '', url);
    }
    active = next;
    preserve = false;
  }

  const schedule = () => {
    clearTimeout(timer);
    timer = setTimeout(update, 160);
  };
  const preserveExplicitAnchor = () => {
    preserve = true;
    schedule();
  };

  window.addEventListener('scroll', schedule, { passive: true });
  window.addEventListener('hashchange', preserveExplicitAnchor);
  window.addEventListener('popstate', preserveExplicitAnchor);
  document.addEventListener('telina:before-reveal', preserveExplicitAnchor);
  update();
  return preserveExplicitAnchor;
}

export function enableHashNavigation(moveToSection) {
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  const preserveExplicitAnchor = trackSectionHash();

  document.addEventListener('click', (event) => {
    if (event.defaultPrevented || event.button !== 0 || event.ctrlKey || event.metaKey || event.altKey || event.shiftKey) return;
    const link = event.target.closest?.('a[href]');
    if (!link || link.hasAttribute('download') || (link.target && link.target !== '_self')
      || link.origin !== location.origin || link.pathname !== location.pathname || link.search !== location.search) return;
    const target = findTarget(link.hash);
    if (!target || !target.getClientRects().length) return;

    event.preventDefault();
    preserveExplicitAnchor();
    if (link.hash !== location.hash) history.pushState(history.state, '', link.hash);
    const requestedFocus = link.dataset.focusTarget ? document.getElementById(link.dataset.focusTarget) : null;
    const focus = requestedFocus && target.contains(requestedFocus) ? requestedFocus : target;
    if (focus.tabIndex < 0 && !focus.hasAttribute('tabindex')) focus.tabIndex = -1;
    focus.focus({ preventScroll: true });
    if (!moveToSection?.(target)) scrollPageTo(anchorPosition(target), !reduced.matches);
  });
}
