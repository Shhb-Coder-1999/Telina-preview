import { animate } from 'motion';

export default (labels) => {
  const reduce = matchMedia('(prefers-reduced-motion: reduce)');
  const states = new WeakMap();
  const ids = Object.keys(labels);
  const spring = { type: 'spring', stiffness: 360, damping: 28 };
  let timer;
  let previous;

  return {
    goals: ['automation'],
    hovered: null,
    automatic: null,
    interacted: false,

    get allSelected() { return this.goals.length === ids.length; },
    get spotlight() { return this.hovered ?? this.automatic; },
    get actionText() {
      if (!this.goals.length) return 'شروع کار با CRM تلینا';
      if (this.allSelected) return 'شروع کار با بسته کامل CRM تلینا';
      if (this.goals.length === 1) return 'شروع با «' + labels[this.goals[0]] + '»';
      return 'شروع کار با ' + this.goals.length.toLocaleString('fa-IR') + ' قابلیت انتخاب‌شده';
    },
    init() { this.startShowcase(); },
    startShowcase(delay = 900) {
      this.stopShowcase();
      if (this.interacted || this.hovered || reduce.matches || document.hidden) return;
      timer = setTimeout(() => {
        const available = ids.filter(id => id !== previous && !this.goals.includes(id));
        if (!available.length) return;
        this.automatic = available[Math.floor(Math.random() * available.length)];
        previous = this.automatic;
        timer = setTimeout(() => this.startShowcase(650), 2400);
      }, delay);
    },
    stopShowcase() {
      clearTimeout(timer);
      this.automatic = null;
    },
    setPreview(id) {
      this.hovered = id;
      this.startShowcase();
    },
    toggle(id) {
      this.interacted = true;
      this.stopShowcase();
      this.goals = this.goals.includes(id) ? this.goals.filter(goal => goal !== id) : [...this.goals, id];
    },
    toggleAll() {
      this.interacted = true;
      this.stopShowcase();
      this.goals = this.allSelected ? ['automation'] : ids;
    },
    syncWidgets(goals, spotlight) {
      for (const card of this.$refs.constellation.children) {
        const id = card.dataset.crmWidget;
        const highlighted = id === spotlight;
        const selected = goals.includes(id);
        const visible = selected || highlighted;
        const opacity = selected ? 1 : .94;
        const previousState = states.get(card);
        if (previousState?.visible === visible && previousState.highlighted === highlighted && previousState.opacity === opacity) continue;
        previousState?.playback?.stop();
        card.toggleAttribute('data-spotlight', highlighted);
        const state = { visible, highlighted, opacity };
        states.set(card, state);
        if (reduce.matches || card.parentElement.offsetWidth === 0) {
          card.hidden = !visible;
          card.style.removeProperty('opacity');
          card.style.removeProperty('transform');
          continue;
        }
        if (visible) {
          const appearing = card.hidden;
          card.hidden = false;
          state.playback = animate(card, appearing ? {
            opacity: [0, opacity], scale: [.78, highlighted ? 1.04 : 1], y: [14, 0],
          } : { opacity, scale: highlighted ? 1.04 : 1, y: 0 }, spring);
        } else if (!card.hidden) {
          state.playback = animate(card, { opacity: 0, scale: .8, y: 10 }, spring);
          state.playback.then(() => {
            if (states.get(card) === state) card.hidden = true;
          });
        }
      }
    },
    destroy() {
      clearTimeout(timer);
      for (const card of this.$refs.constellation?.children ?? []) states.get(card)?.playback?.stop();
    },
  };
};
