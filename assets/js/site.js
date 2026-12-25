(function () {
	var root = document.documentElement;

	// Default to dark midnight-navy theme to match the space-horizon footer seamlessly.
	var saved = null;
	try { saved = localStorage.getItem('theme'); } catch (e) {}
	root.setAttribute('data-theme', saved || 'dark');

	document.addEventListener('DOMContentLoaded', function () {
		var btn = document.querySelector('.theme-toggle');
		function sync() {
			var light = root.getAttribute('data-theme') === 'light';
			if (btn) {
				btn.textContent = light ? '☾' : '☀';
				btn.setAttribute('aria-label', light ? 'Switch to dark theme' : 'Switch to light theme');
			}
		}
		sync();
		if (btn) btn.addEventListener('click', function () {
			var next = root.getAttribute('data-theme') === 'light' ? 'dark' : 'light';
			root.setAttribute('data-theme', next);
			try { localStorage.setItem('theme', next); } catch (e) {}
			sync();
		});

		// Scroll progress bar at very top of viewport.
		var bar = document.createElement('div');
		bar.id = 'scroll-progress';
		bar.setAttribute('aria-hidden', 'true');
		document.body.appendChild(bar);

		var reduced = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
		var footerArt = document.querySelector('.footer-art');
		var ticking = false;

		function onScroll() {
			if (ticking) return;
			ticking = true;
			window.requestAnimationFrame(function () {
				var docH = document.documentElement.scrollHeight - window.innerHeight;
				var pct = docH > 0 ? Math.min(100, Math.max(0, (window.scrollY / docH) * 100)) : 0;
				bar.style.width = pct.toFixed(2) + '%';

				if (footerArt && !reduced) {
					var rect = footerArt.getBoundingClientRect();
					if (rect.top < window.innerHeight + 120) {
						var progress = Math.max(0, Math.min(1, (window.innerHeight - rect.top) / (window.innerHeight + rect.height)));
						footerArt.style.transform = 'translateY(' + ((1 - progress) * 18).toFixed(1) + 'px)';
					}
				}
				ticking = false;
			});
		}
		window.addEventListener('scroll', onScroll, { passive: true });
		onScroll();

		// Reveal on scroll with staggered class support.
		var items = document.querySelectorAll('.reveal');
		if ('IntersectionObserver' in window && !reduced) {
			var io = new IntersectionObserver(function (entries) {
				entries.forEach(function (en) {
					if (en.isIntersecting) { en.target.classList.add('in'); io.unobserve(en.target); }
				});
			}, { threshold: 0.08, rootMargin: '0px 0px -30px 0px' });
			items.forEach(function (el) { io.observe(el); });
		} else {
			items.forEach(function (el) { el.classList.add('in'); });
		}

		// Highlight active jump-pill while scrolling through page anchors.
		var pills = Array.prototype.slice.call(document.querySelectorAll('.jump-pills a[href^="#"]'));
		if (pills.length && 'IntersectionObserver' in window) {
			var map = {};
			pills.forEach(function (a) {
				var id = a.getAttribute('href').slice(1);
				var target = document.getElementById(id);
				if (target) map[id] = { el: target, link: a };
			});
			var spy = new IntersectionObserver(function (entries) {
				entries.forEach(function (en) {
					if (en.isIntersecting && map[en.target.id]) {
						pills.forEach(function (p) { p.classList.remove('active'); });
						map[en.target.id].link.classList.add('active');
					}
				});
			}, { rootMargin: '-25% 0px -60% 0px' });
			Object.keys(map).forEach(function (k) { spy.observe(map[k].el); });
		}

		// Contact form: opens the visitor's mail app (no backend needed)
		var form = document.getElementById('contact-form');
		if (form) form.addEventListener('submit', function (e) {
			e.preventDefault();
			var d = new FormData(form);
			var body = d.get('message') + '\n\n- ' + d.get('name') + ' (' + d.get('email') + ')';
			window.location.href = 'mailto:dilanpoulouseuke@gmail.com?subject=' +
				encodeURIComponent('Portfolio message from ' + d.get('name')) +
				'&body=' + encodeURIComponent(body);
		});
	});
})();
