export default function chapterCarousel(count, duration, resetOnResume = false, manualQuery) {
  let observer;
  let motion;
  let syncMotion;
  let pointer;
  let suppressClick = false;
  let touchStart;
  const manual = manualQuery ? matchMedia(manualQuery) : null;
  return {
    active: 0,
    cycle: 0,
    enhanced: false,
    visible: false,
    hidden: document.hidden,
    hovered: false,
    focused: false,
    reduced: false,
    manual: false,
    dragging: false,
    dragOffset: 0,
    duration,
    count,
    get paused() { return !this.visible || this.hidden || this.hovered || this.focused || this.reduced || this.dragging || this.manual; },
    init() {
      this.enhanced = true;
      motion = matchMedia('(prefers-reduced-motion: reduce)');
      syncMotion = () => {
        this.reduced = motion.matches;
        this.manual = Boolean(manual?.matches);
      };
      syncMotion();
      motion.addEventListener('change', syncMotion);
      manual?.addEventListener('change', syncMotion);
      if ('IntersectionObserver' in window) {
        observer = new IntersectionObserver(([entry]) => { this.visible = entry.isIntersecting; }, { threshold: 0.05 });
        observer.observe(this.$root);
      } else {
        this.visible = true;
      }
      if (resetOnResume) this.$watch('paused', () => { this.cycle++; });
    },
    destroy() {
      observer?.disconnect();
      motion?.removeEventListener('change', syncMotion);
      manual?.removeEventListener('change', syncMotion);
    },
    select(index) {
      this.active = (index + count) % count;
      this.cycle++;
    },
    step(delta) { this.select(this.active + delta); },
    startSwipe(event) {
      if (event.touches.length !== 1) {
        this.cancelSwipe();
        return;
      }
      const { clientX, clientY } = event.touches[0];
      touchStart = { x: clientX, y: clientY };
      this.dragging = true;
    },
    cancelSwipe() {
      touchStart = undefined;
      this.dragging = false;
    },
    endSwipe(event) {
      if (!touchStart) return;
      const { clientX, clientY } = event.changedTouches[0];
      const x = clientX - touchStart.x;
      const y = clientY - touchStart.y;
      this.cancelSwipe();
      if (Math.abs(x) > 36 && Math.abs(x) > Math.abs(y)) this.step(x > 0 ? 1 : -1);
    },
    advance() { if (!this.paused) this.step(1); },
    slot(index) {
      if (index === this.active) return 0;
      if (index === (this.active + count - 1) % count) return -1;
      if (index === (this.active + 1) % count) return 1;
      return 2;
    },
    startDrag(event, index) {
      if (pointer || !event.isPrimary || event.button !== 0) return;
      suppressClick = false;
      if (index !== this.active) return;
      pointer = { id: event.pointerId, x: event.clientX, y: event.clientY, time: event.timeStamp };
      this.dragging = true;
      event.currentTarget.setPointerCapture(event.pointerId);
    },
    moveDrag(event) {
      if (pointer?.id !== event.pointerId || this.reduced) return;
      this.dragOffset = Math.max(-82, Math.min(82, (event.clientY - pointer.y) * 0.32));
    },
    endDrag(event) {
      if (pointer?.id !== event.pointerId) return;
      const vertical = event.clientY - pointer.y;
      const horizontal = event.clientX - pointer.x;
      const speed = Math.abs(vertical) / Math.max(1, event.timeStamp - pointer.time);
      const moved = Math.abs(vertical) >= 34 || (Math.abs(vertical) >= 12 && speed >= 0.2);
      suppressClick = Math.abs(vertical) >= 8 || Math.abs(horizontal) >= 8 || event.type !== 'pointerup';
      pointer = null;
      this.dragging = false;
      this.dragOffset = 0;
      if (event.type === 'pointerup' && moved && Math.abs(vertical) >= Math.abs(horizontal)) {
        this.step(vertical < 0 ? 1 : -1);
      }
    },
    clickCard(index) {
      if (suppressClick) {
        suppressClick = false;
        return;
      }
      if (index !== this.active) this.select(index);
    },
  };
}
