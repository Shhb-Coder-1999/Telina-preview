export default function siteNavigation() {
  const drawerViewport = matchMedia('(max-width: 1023px)');
  let onResize;
  return {
    open: false,
    enhanced: false,
    panel: '',
    hoverAt: 0,
    scrolled: false,
    init() {
      this.enhanced = true;
      this.scrolled = window.scrollY > 8;
      this.$watch('open', (open) => {
        document.documentElement.classList.toggle('telina-drawer-open', open && drawerViewport.matches);
        if (open) this.$nextTick(() => this.focusDrawer());
      });
      onResize = () => { if (!drawerViewport.matches) this.closeDrawer(); };
      drawerViewport.addEventListener('change', onResize);
    },
    destroy() {
      drawerViewport.removeEventListener('change', onResize);
      document.documentElement.classList.remove('telina-drawer-open');
    },
    keepDrawerFocus(event) {
      if (this.open && !this.$refs.drawer.contains(event.target)) this.focusDrawer();
    },
    focusDrawer(framesLeft = 8) {
      if (!this.open) return;
      const close = this.$refs.close;
      if (getComputedStyle(close).visibility === 'visible') close.focus({ preventScroll: true });
      else if (framesLeft) requestAnimationFrame(() => this.focusDrawer(framesLeft - 1));
    },
    trapDrawer(event) {
      if (!this.open) return;
      const controls = [...this.$refs.drawer.querySelectorAll('a[href], button, summary')].filter(el => el.getClientRects().length);
      const first = controls[0];
      const last = controls.at(-1);
      if (event.shiftKey ? document.activeElement === first : document.activeElement === last) {
        event.preventDefault();
        (event.shiftKey ? last : first).focus();
      }
    },
    closeDrawer(restoreFocus = false) {
      this.open = false;
      if (restoreFocus) this.$refs.toggle.focus({ preventScroll: true });
    },
    hoverPanel(name) {
      if (!matchMedia('(min-width: 1024px) and (hover: hover)').matches) return;
      if (this.panel !== name) this.hoverAt = performance.now();
      this.panel = name;
    },
    togglePanel(name, event) {
      if (this.panel === name && (!event.detail || performance.now() - this.hoverAt > 650)) {
        this.panel = '';
      } else {
        this.panel = name;
      }
    },
    focusPanel(name) {
      this.panel = name;
      this.$nextTick(() => {
        const firstLink = this.$root.querySelector('#telina-menu-' + name + ' a');
        const focusWhenVisible = (framesLeft) => {
          if (!firstLink || this.panel !== name) return;
          if (firstLink.getClientRects().length) firstLink.focus({ preventScroll: true });
          else if (framesLeft) requestAnimationFrame(() => focusWhenVisible(framesLeft - 1));
        };
        focusWhenVisible(10);
      });
    },
    escapeMenu() {
      if (this.open) {
        this.closeDrawer(true);
      } else if (this.panel) {
        const panel = this.panel;
        this.panel = '';
        this.$root.querySelector('[aria-controls="telina-menu-' + panel + '"]')?.focus();
      }
    },
  };
}
