import { animate } from 'motion';

const transitions = {
  pbx: { duration: 280, entry: 12, exit: -8, easing: 'ease-out' },
  crm: { duration: 220, entry: 8, exit: -6, easing: 'cubic-bezier(.22,1,.36,1)' },
  competitor: { duration: 180, entry: 5, exit: -4, easing: 'ease-out' },
};

export default (initial, kind) => ({
  selected: initial,
  panel: initial,
  animation: null,
  indicator: null,

  async select(index) {
    if (this.selected === index) return;
    this.selected = index;
    const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
    const tabs = this.$refs.tabs;
    const pill = this.$refs.pill;
    if (pill) {
      const current = pill.getBoundingClientRect();
      const button = tabs.children[index + 1];
      const next = button.getBoundingClientRect();
      this.indicator?.stop();
      this.positionPill(button);
      if (!reduced) {
        this.indicator = animate(pill, {
          x: [current.left - next.left, 0],
          y: [current.top - next.top, 0],
          scaleX: [current.width / next.width, 1],
        }, { type: 'spring', stiffness: 420, damping: 34 });
      }
    }

    const cards = this.$refs.panels.children;
    const outgoing = cards[this.panel];
    const currentStyle = getComputedStyle(outgoing);
    const from = { opacity: currentStyle.opacity, transform: currentStyle.transform };
    this.animation?.cancel();
    if (reduced) {
      this.panel = index;
      return;
    }
    const { duration, entry, exit, easing } = transitions[kind];
    const playback = outgoing.animate([
      from,
      { opacity: 0, transform: `translateY(${exit}px)` },
    ], { duration, easing, fill: 'forwards' });
    this.animation = playback;
    try { await playback.finished; } catch { return; }
    this.panel = index;
    await this.$nextTick();
    if (this.animation !== playback) return;
    playback.cancel();
    this.animation = cards[index].animate([
      { opacity: 0, transform: `translateY(${entry}px)` },
      { opacity: 1, transform: 'translateY(0)' },
    ], { duration, easing });
  },

  positionPill(button = this.$refs.tabs.children[this.selected + 1]) {
    const pill = this.$refs.pill;
    if (!pill) return;
    const tabs = this.$refs.tabs;
    const rect = button.getBoundingClientRect();
    const bounds = tabs.getBoundingClientRect();
    Object.assign(pill.style, {
      left: `${rect.left - bounds.left - tabs.clientLeft}px`,
      top: `${rect.top - bounds.top - tabs.clientTop}px`,
      width: `${rect.width}px`,
      height: `${rect.height}px`,
    });
  },
  destroy() {
    this.animation?.cancel();
    this.indicator?.stop();
  },
});
