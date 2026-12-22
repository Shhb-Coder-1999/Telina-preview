function wavePath(phase, center, energy, baseline, amplitude, frequency) {
  const points = [];
  for (let x = 40; x <= 1160; x += 35) {
    const resonance = Math.exp(-((x - center) ** 2) / (2 * 145 ** 2)) * energy;
    const height = amplitude * (0.45 + 0.55 * energy) + 18 * resonance;
    const harmonic = 0.72 * Math.sin(x * frequency + phase) + 0.28 * Math.cos(x * frequency * 1.9 - phase * 1.3);
    points.push(`${x} ${(baseline + harmonic * height).toFixed(1)}`);
  }
  return 'M' + points.join(' L');
}

export function enableFooterWordmark() {
  const wordmark = document.querySelector('[data-footer-wordmark]');
  if (!wordmark || !('IntersectionObserver' in window)) return;

  const footer = wordmark.closest('footer');
  const svg = wordmark.querySelector('svg');
  const gradients = svg.querySelectorAll('radialGradient');
  const mainWaves = svg.querySelectorAll('[data-wordmark-main-wave]');
  const secondaryWave = svg.querySelector('[data-wordmark-secondary-wave]');
  const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)');
  const clamp = (value, min, max) => Math.min(max, Math.max(min, value));
  let visible = false;
  let timer = 0;
  let phase = 0;
  let pointer = null;
  let x = 600;
  let y = 90;
  let radius = 245;
  let energy = 0.45;

  function draw() {
    phase += pointer ? 0.095 : 0.055;
    x += ((pointer?.x ?? 600 + Math.sin(phase * 0.42) * 280) - x) * 0.2;
    y += ((pointer?.y ?? 88 + Math.cos(phase * 0.55) * 12) - y) * 0.2;
    radius += ((pointer ? 315 : 235) - radius) * 0.16;
    energy += ((pointer ? 0.95 : 0.42) - energy) * 0.16;
    for (const gradient of gradients) {
      gradient.setAttribute('cx', x.toFixed(1));
      gradient.setAttribute('cy', y.toFixed(1));
      gradient.setAttribute('r', radius.toFixed(1));
    }

    const primary = wavePath(phase, x, energy, 90, 12, 0.014);
    for (const path of mainWaves) path.setAttribute('d', primary);
    secondaryWave.setAttribute('d', wavePath(-phase * 0.85 + 1.4, x, energy * 0.8, 94, 8.5, 0.02));
  }

  function syncMotion() {
    if (!visible || document.hidden || reducedMotion.matches) {
      clearInterval(timer);
      timer = 0;
      pointer = null;
    } else if (!timer) {
      draw();
      timer = setInterval(draw, 40);
    }
  }

  new IntersectionObserver(([entry]) => {
    visible = entry.isIntersecting;
    syncMotion();
  }).observe(wordmark);

  footer.addEventListener('pointermove', (event) => {
    if (!timer || event.pointerType === 'touch') return;
    const bounds = svg.getBoundingClientRect();
    if (!bounds.width || !bounds.height) return;
    pointer = {
      x: clamp((event.clientX - bounds.left) / bounds.width * 1200, 20, 1180),
      y: clamp(20 + (event.clientY - bounds.top) / bounds.height * 156, 36, 160),
    };
  }, { passive: true });
  footer.addEventListener('pointerleave', () => { pointer = null; });
  document.addEventListener('visibilitychange', syncMotion);
  reducedMotion.addEventListener('change', syncMotion);
}
