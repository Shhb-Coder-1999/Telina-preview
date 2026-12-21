(() => {
  let stopPinning;

  document.addEventListener('click', (event) => {
    const question = event.target.closest('button[aria-expanded], summary');
    const faq = question?.closest('[data-faq-group], #pbx-faq, .faq-list');
    if (!faq) return;
    if ((faq.dataset.faqGroup === 'split' || faq.id === 'pbx-faq') &&
        matchMedia('(min-width: 1024px)').matches) return;

    stopPinning?.();
    const details = question.closest('details[name]');
    const previous = details
      ? Array.from(faq.querySelectorAll('details[name][open]')).find((item) => item.name === details.name)
      : faq.querySelector('button[aria-expanded="true"]');
    if (!previous || previous === details ||
        !(previous.compareDocumentPosition(question) & Node.DOCUMENT_POSITION_FOLLOWING)) return;

    const top = question.getBoundingClientRect().top;
    const deadline = performance.now() + 420;
    const cancellation = new AbortController();
    let frame;
    faq.setAttribute('data-preserve-question', '');

    const keepQuestionInPlace = () => {
      const delta = question.getBoundingClientRect().top - top;
      if (Math.abs(delta) >= 1) window.scrollBy({ top: delta, behavior: 'instant' });
    };

    // ResizeObserver runs after layout, while the answer is still in the same paint frame.
    const resize = new ResizeObserver(keepQuestionInPlace);
    const closingPanel = details ? previous : previous.nextElementSibling;
    if (closingPanel) resize.observe(closingPanel);

    stopPinning = () => {
      cancelAnimationFrame(frame);
      cancellation.abort();
      resize.disconnect();
      faq.removeAttribute('data-preserve-question');
      stopPinning = undefined;
    };

    for (const type of ['wheel', 'touchstart', 'pointerdown', 'keydown', 'resize']) {
      window.addEventListener(type, stopPinning, { passive: true, signal: cancellation.signal });
    }

    const pin = (now) => {
      if (!question.isConnected) {
        stopPinning();
        return;
      }

      keepQuestionInPlace();
      if (now < deadline) frame = requestAnimationFrame(pin);
      else stopPinning();
    };

    frame = requestAnimationFrame(pin);
  }, { capture: true });
})();
