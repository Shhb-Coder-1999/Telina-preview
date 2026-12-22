import { animate } from 'motion';

export default function landingNav() {
  let frame = 0;
  let update;
  let playback;
  return {
    enhanced: false,
    visible: false,
    active: '',
    canScroll: false,
    canScrollLeft: false,
    canScrollRight: false,
    scrollLinks(direction) {
      if (direction < 0 ? !this.canScrollLeft : !this.canScrollRight) return;
      const rail = this.$refs.links;
      rail.scrollBy({ left: direction * rail.clientWidth * .75,
        behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'instant' : 'smooth' });
    },
    init() {
      const links = [...this.$root.querySelectorAll('a[href^="#"]:not([data-section-nav-cta])')];
      const sections = links.map(link => document.getElementById(link.hash.slice(1))).filter(Boolean);
      const header = document.querySelector('.site-header');
      const marker = this.$refs.indicator;
      const nav = marker.parentElement;
      const localUnderline = Boolean(this.$refs.links);
      const reduce = matchMedia('(prefers-reduced-motion: reduce)');
      const mobile = matchMedia('(max-width: 767px)');
      const desktopOffset = Number(this.$root.dataset.desktopOffset);
      this.enhanced = true;
      const measure = () => {
        frame = 0;
        const line = header?.getBoundingClientRect().bottom ?? 72;
        this.visible = this.$refs.marker.getBoundingClientRect().top <= line;
        const activeLine = desktopOffset || (mobile.matches ? (line + nav.offsetHeight + innerHeight) / 2 : line + 58);
        const count = sections.filter(section => section.getBoundingClientRect().top <= activeLine).length;
        const next = sections[Math.max(0, count - 1)]?.id ?? '';
        const anchor = links.find(link => link.hash === '#' + next);
        const change = this.active && this.active !== next;
        this.active = next;
        if (!anchor) return;
        if (mobile.matches || localUnderline) {
          if (localUnderline) {
            const rail = nav.getBoundingClientRect();
            this.canScroll = nav.scrollWidth > nav.clientWidth + 1;
            this.canScrollLeft = links.at(-1).getBoundingClientRect().left < rail.left - 1;
            this.canScrollRight = links[0].getBoundingClientRect().right > rail.right + 1;
          }
          if (change && this.visible) {
            const bounds = anchor.getBoundingClientRect();
            const rail = nav.getBoundingClientRect();
            if (bounds.left < rail.left + 8 || bounds.right > rail.right - 8) {
              nav.scrollTo({ left: nav.scrollLeft + bounds.left + bounds.width / 2 - rail.left - rail.width / 2,
                behavior: reduce.matches ? 'instant' : 'smooth' });
            }
          }
          return;
        }
        const x = anchor.offsetLeft;
        const w = anchor.offsetWidth;
        if (marker.style.left === x + 'px' && marker.style.width === w + 'px') return;
        const from = marker.getBoundingClientRect();
        const oldWidth = from.width;
        playback?.stop();
        marker.style.left = x + 'px';
        marker.style.width = w + 'px';
        marker.style.transform = 'none';
        marker.style.opacity = '1';
        if (change && this.visible && !reduce.matches && oldWidth > 0) {
          const to = marker.getBoundingClientRect();
          playback = animate(marker, { x: [from.left - to.left, 0], scaleX: [oldWidth / to.width, 1] }, {
            type: 'spring', stiffness: 460, damping: 36,
          });
        }
      };
      update = () => { if (!frame) frame = requestAnimationFrame(measure); };
      window.addEventListener('scroll', update, { passive: true });
      window.addEventListener('resize', update, { passive: true });
      nav.addEventListener('scroll', update, { passive: true });
      document.fonts.ready.then(update);
      measure();
    },
    destroy() {
      cancelAnimationFrame(frame);
      window.removeEventListener('scroll', update);
      window.removeEventListener('resize', update);
      this.$refs.indicator?.parentElement.removeEventListener('scroll', update);
      playback?.stop();
    },
  };
}
