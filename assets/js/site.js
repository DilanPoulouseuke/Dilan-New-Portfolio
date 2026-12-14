(function () {
	var root = document.documentElement;

	// Theme: saved choice, else system preference
	var saved = null;
	try { saved = localStorage.getItem('theme'); } catch (e) {}
	var prefersLight = window.matchMedia && window.matchMedia('(prefers-color-scheme: light)').matches;
	root.setAttribute('data-theme', saved || (prefersLight ? 'light' : 'dark'));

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

		// Reveal on scroll
		var items = document.querySelectorAll('.reveal');
		if ('IntersectionObserver' in window) {
			var io = new IntersectionObserver(function (entries) {
				entries.forEach(function (en) {
					if (en.isIntersecting) { en.target.classList.add('in'); io.unobserve(en.target); }
				});
			}, { threshold: 0.12 });
			items.forEach(function (el) { io.observe(el); });
		} else {
			items.forEach(function (el) { el.classList.add('in'); });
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
