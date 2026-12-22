export default () => ({
  copied: '', copyTimer: 0,
  get supportOpen() {
    const tehran = new Intl.DateTimeFormat('en-GB', {
      timeZone: 'Asia/Tehran', weekday: 'short', hour: 'numeric', minute: 'numeric', hourCycle: 'h23',
    });
    const { weekday, hour, minute } = Object.fromEntries(tehran.formatToParts(new Date()).map(({ type, value }) => [type, value]));
    const minutes = Number(hour) * 60 + Number(minute);
    return weekday !== 'Fri' && minutes >= 510 && minutes <= (weekday === 'Thu' ? 810 : 1050);
  },
  get supportLabel() {
    return this.supportOpen ? 'تیم فروش و راهنمایی اکنون پاسخ‌گوست' : 'ثبت درخواست آنلاین برای پیگیری در اول وقت';
  },
  async copy(text, key, resetAfter = 0) {
    try {
      await navigator.clipboard.writeText(text);
      clearTimeout(this.copyTimer);
      this.copied = key;
      if (resetAfter) this.copyTimer = setTimeout(() => { this.copied = ''; }, resetAfter);
    } catch {
      this.copied = '';
    }
  },
});
