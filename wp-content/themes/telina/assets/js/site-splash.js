(() => {
const splash = document.querySelector('.site-splash');
const root = document.documentElement;
const motion = matchMedia('(prefers-reduced-motion: no-preference)');
const nextFrame = () => new Promise(resolve => requestAnimationFrame(resolve));
const parsed = document.readyState === 'loading' ?
	new Promise(resolve => document.addEventListener('DOMContentLoaded', resolve, { once: true })) :
	Promise.resolve();
let sequence = 0;
let deadline;
let exitTimer;

function show() {
	clearTimeout(exitTimer);
	delete splash.dataset.exiting;
	delete splash.dataset.leaving;
	splash.hidden = false;
}

function hide() {
	splash.hidden = true;
	delete splash.dataset.exiting;
	delete splash.dataset.leaving;
}

async function waitForFirstView() {
	await parsed;
	await document.fonts?.ready;
	const images = [...document.images].filter((img) => {
		const bounds = img.getBoundingClientRect();
		return bounds.width && bounds.height && bounds.top < innerHeight && bounds.bottom > 0
			&& bounds.left < innerWidth && bounds.right > 0;
	});
	await Promise.allSettled(images.map((img) => {
		if (img.loading === 'lazy') img.loading = 'eager';
		return img.decode?.();
	}));
}

async function play() {
	const current = ++sequence;
	clearTimeout(deadline);
	show();
	root.dataset.telinaPhase = 'loading';
	await Promise.race([
		waitForFirstView(),
		new Promise(resolve => { deadline = setTimeout(resolve, 6000); }),
	]).catch(() => {});
	if (current !== sequence) return;
	clearTimeout(deadline);
	document.dispatchEvent(new Event('telina:before-reveal'));
	await nextFrame();
	await nextFrame();
	if (current !== sequence) return;
	root.dataset.telinaPhase = 'ready';

	if (!motion.matches) {
		hide();
		return;
	}
	splash.dataset.exiting = '';
	exitTimer = setTimeout(hide, 280);
}

document.addEventListener('click', (event) => {
	if (event.defaultPrevented || event.button !== 0 || event.ctrlKey || event.metaKey || event.altKey || event.shiftKey) return;
	const link = event.target.closest?.('a[href]');
	if (!link || link.hasAttribute('download') || (link.target && link.target !== '_self')
		|| link.origin !== location.origin || (link.pathname === location.pathname && link.search === location.search)) return;
	show();
	splash.dataset.leaving = '';
	exitTimer = setTimeout(hide, 6000);
});

window.addEventListener('pagehide', () => {
	sequence++;
	clearTimeout(deadline);
	clearTimeout(exitTimer);
	delete root.dataset.telinaPhase;
	hide();
});
window.addEventListener('pageshow', (event) => {
	if (event.persisted) play();
});
play();
})();
