function normalize(value) {
  return value.trim().replace(/[۰-۹٠-٩]/g, digit => String(digit.charCodeAt(0) & 15)).replace(/[\s-]/g, '');
}

export default (cities) => ({
  city: '021',
  query: '',
  selected: null,
  ready: false,

  init() { this.ready = true; },
  get results() {
    const raw = this.query.trim();
    const current = cities[this.city];
    if (!raw) return current;
    const query = normalize(raw);
    if (!query) return current;
    const matchNumber = (item) => normalize(item.number).includes(query) || normalize(item.operator).includes(query);
    const local = current.filter(item => matchNumber(item) || normalize(item.areaCode + item.number).includes(query) || normalize(item.tier).includes(query));
    if (local.length) return local;
    return Object.values(cities).flat().filter(item =>
      normalize(item.city).includes(query) || normalize(item.areaCode).includes(query) || matchNumber(item),
    ).slice(0, 4);
  },
  changeCity() { this.selected = null; },
  clear() {
    this.query = '';
    this.selected = null;
    this.$refs.sampleQuery.focus();
  },
  choose(item) { this.selected = item; },
});
