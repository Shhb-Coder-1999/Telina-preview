(() => {
	const root = document.documentElement;
	const desktopOnly = document.currentScript.dataset.desktopOnly === 'true';
	if (document.getElementById('telina-updated-root')?.hidden === false) return;
	if (desktopOnly && !matchMedia('(min-width: 1024px)').matches) return;

	root.dataset.telinaBoot = 'pending';
	const finish = () => {
		clearTimeout(timer);
		delete root.dataset.telinaBoot;
	};
	const useFallback = () => {
		const mount = document.getElementById('telina-updated-root');
		finish();
		if (mount && !mount.hidden) return;
		root.dataset.telinaBoot = 'fallback';
		for (const link of document.querySelectorAll('link[data-telina-fallback-style]')) {
			link.media = 'all';
		}
		const nativeScript = mount?.dataset.nativeScript;
		if (nativeScript) import(nativeScript).catch(() => {});
	};
	const timer = setTimeout(useFallback, 8000);
	document.addEventListener('telina:ready', finish, { once: true });
	window.addEventListener('error', (event) => {
		if (root.dataset.telinaBoot === 'pending' && event.target?.id === 'telina-updated-js-module') {
			useFallback();
		}
	}, true);
})();
