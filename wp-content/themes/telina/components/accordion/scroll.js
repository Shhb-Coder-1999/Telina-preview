(() => {
  let stopPinning;

  document.addEventListener('click', (event) => {
    const question = event.target.closest('button[aria-expanded], summary');
    const faq = question?.closest('[data-faq-group], #pbx-faq, .faq-list');
    if (!faq) return;
    if ((faq.dataset.faqGroup === 'split' || faq.id === 'pbx-faq') &&
        matchMedia('(min-width: 1024px)').matches) return;

    stopPinning?.();
    const isPageLoading = () => document.readyState !== 'complete' || document.fonts.status === 'loading';
    const earlyPbxTap = faq.id === 'pbx-faq' && isPageLoading();
    const details = question.closest('details[name]');
    const previous = details
      ? Array.from(faq.querySelectorAll('details[name][open]')).find((item) => item.name === details.name)
      : faq.querySelector('button[aria-expanded="true"]');
    const closesAnswerAbove = previous && previous !== details &&
      (previous.compareDocumentPosition(question) & Node.DOCUMENT_POSITION_FOLLOWING);
    if (!closesAnswerAbove && !earlyPbxTap) return;

    const top = question.getBoundingClientRect().top;
    const start = performance.now();
    const deadline = start + 420;
    let lastLoadingFrame = start;
    const cancellation = new AbortController();
    let frame;
    faq.setAttribute('data-preserve-question', '');

    const keepQuestionInPlace = () => {
      const delta = question.getBoundingClientRect().top - top;
      if (Math.abs(delta) >= 1) window.scrollBy({ top: delta, behavior: 'instant' });
    };

    // ResizeObserver runs after layout, while the answer is still in the same paint frame.
    const resize = new ResizeObserver(keepQuestionInPlace);
    const closingPanel = details ? previous : previous?.nextElementSibling;
    if (closingPanel) resize.observe(closingPanel);
    if (earlyPbxTap) {
      // Late fonts can change the height of sections above the selected question.
      const main = faq.closest('main');
      if (main) resize.observe(main);
      document.fonts.addEventListener('loadingdone', keepQuestionInPlace, { signal: cancellation.signal });
    }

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
      if (earlyPbxTap && isPageLoading()) lastLoadingFrame = now;
      const waitingForLayout = earlyPbxTap && now < start + 3000 && now - lastLoadingFrame < 120;
      if (now < deadline || waitingForLayout) frame = requestAnimationFrame(pin);
      else stopPinning();
    };

    frame = requestAnimationFrame(pin);
  }, { capture: true });
})();
