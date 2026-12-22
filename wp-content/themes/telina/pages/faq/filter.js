const faq = document.querySelector('[data-faq]');

if (faq) {
  const search = faq.querySelector('input[type="search"]');
  const topics = [...faq.querySelectorAll('[data-faq-topic]')];
  const count = faq.querySelector('.telina-faq-count');
  const empty = faq.querySelector('.telina-faq-empty');
  const formatCount = new Intl.NumberFormat('fa-IR');
  const normalize = (text) => text.normalize('NFKC').toLowerCase()
    .replace(/ي|ى/g, 'ی').replace(/ك/g, 'ک')
    .replace(/[۰-۹]/g, (digit) => digit.charCodeAt(0) - 0x06f0)
    .replace(/[٠-٩]/g, (digit) => digit.charCodeAt(0) - 0x0660)
    .replace(/[\u064b-\u065f\u0670]/g, '')
    .replace(/[\s\u200c\u200d]+/g, ' ').trim();

  const groups = [...faq.querySelectorAll('.telina-faq-group')].map((section) => ({
    section,
    items: [...section.querySelectorAll('details')].map((item) => ({
      item,
      text: normalize([section.querySelector('h2'), ...item.children]
        .map((element) => element.textContent).join(' ')),
    })),
  }));
  let activeTopic = '';

  function filter() {
    const words = normalize(search.value).split(' ').filter(Boolean);
    let total = 0;
    for (const { section, items } of groups) {
      const inTopic = !activeTopic || section.id === activeTopic;
      let matches = 0;
      for (const { item, text } of items) {
        item.hidden = !inTopic || !words.every((word) => text.includes(word));
        if (!item.hidden) matches++;
      }
      section.hidden = matches === 0;
      total += matches;
    }
    empty.hidden = total !== 0;
    count.textContent = `${formatCount.format(total)} سوال`;
    topics.forEach((topic) => {
      topic.setAttribute('aria-pressed', String(topic.dataset.faqTopic === activeTopic));
    });
  }

  topics.forEach((topic) => {
    topic.addEventListener('click', () => {
      activeTopic = topic.dataset.faqTopic;
      filter();
    });
  });
  search.addEventListener('input', filter);
  faq.querySelector('[data-faq-reset]').addEventListener('click', () => {
    search.value = '';
    activeTopic = '';
    search.focus();
    filter();
  });
  for (const selector of ['.telina-faq-search', '.telina-faq-topics', '.telina-faq-count']) {
    faq.querySelector(selector).hidden = false;
  }
  filter();
}
