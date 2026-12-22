	(() => {
		const screen = document.querySelector('[data-awaiting-first-screen]');
		const reveal = () => screen.removeAttribute('data-awaiting-first-screen');
		if (!document.fonts) {
			reveal();
			return;
		}
		const deadline = setTimeout(reveal, 2500);
		Promise.allSettled([
			document.fonts.load('900 25px Vazirmatn', 'نرم‌افزار'),
			document.fonts.load('900 25px Vazirmatn', 'CRM'),
		]).then(() => {
			clearTimeout(deadline);
			reveal();
		});
	})();
