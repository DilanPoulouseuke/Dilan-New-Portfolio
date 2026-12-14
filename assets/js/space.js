(function () {
	'use strict';
	var root = document.documentElement;
	var $ = function (s, c) { return (c || document).querySelector(s); };
	var $$ = function (s, c) { return Array.prototype.slice.call((c || document).querySelectorAll(s)); };
	var store = function (k, v) { try { if (v === undefined) return localStorage.getItem(k); localStorage.setItem(k, v); } catch (e) { return null; } };

	/* Theme */
	var tbtn = $('#theme');
	function setTheme(t) { root.setAttribute('data-theme', t); store('theme', t); tbtn.textContent = t === 'light' ? '☾' : '☀'; }
	setTheme(store('theme') || (matchMedia('(prefers-color-scheme: light)').matches ? 'light' : 'dark'));
	tbtn.addEventListener('click', function () { setTheme(root.getAttribute('data-theme') === 'light' ? 'dark' : 'light'); });

	/* Contact form */
	$('#contact-form').addEventListener('submit', function (e) {
		e.preventDefault();
		var d = new FormData(e.target);
		location.href = 'mailto:dilanpoulouseuke@gmail.com?subject=' + encodeURIComponent('Portfolio message from ' + d.get('name')) +
			'&body=' + encodeURIComponent(d.get('message') + '\n\n- ' + d.get('name') + ' (' + d.get('email') + ')');
	});

	/* Spatial mode */
	var world = $('#world'), panels = $$('.panel', world), N = panels.length;
	var space = $('#space');
	var hoverClass = 'spatial-hover', hoveredControl = null, hoveredCard = null;
	var controlSelector = '.panel.near a[href], .panel.near button:not([disabled]), .panel.near input:not([disabled]), .panel.near select:not([disabled]), .panel.near textarea:not([disabled]), .panel.near label, .panel.near [role="button"], .panel.near [tabindex]:not([tabindex="-1"])';
	function isSceneLayer(target) {
		return space.contains(target) || !!(target.closest && target.closest('.scroller'));
	}
	function findControlAt(x, y) {
		var controls = $$(controlSelector, world);
		for (var i = controls.length - 1; i >= 0; i--) {
			var rect = controls[i].getBoundingClientRect();
			var panelRect = controls[i].closest('.panel').getBoundingClientRect();
			if (x >= rect.left && x <= rect.right && y >= rect.top && y <= rect.bottom &&
				x >= panelRect.left && x <= panelRect.right && y >= panelRect.top && y <= panelRect.bottom) return controls[i];
		}
		return null;
	}
	function findPanelAt(x, y) {
		var activePanels = $$('.panel.near', world);
		for (var i = 0; i < activePanels.length; i++) {
			var rect = activePanels[i].getBoundingClientRect();
			if (x >= rect.left && x <= rect.right && y >= rect.top && y <= rect.bottom) return activePanels[i];
		}
		return null;
	}
	function updateHoveredControl(control) {
		if (hoveredControl === control) return;
		if (hoveredControl) hoveredControl.classList.remove(hoverClass);
		hoveredControl = control;
		if (hoveredControl) hoveredControl.classList.add(hoverClass);
		var handCursor = control && (/^(A|BUTTON|LABEL|SELECT)$/.test(control.tagName) ||
			control.getAttribute('role') === 'button' || control.hasAttribute('tabindex') ||
			(control.tagName === 'INPUT' && /^(button|submit|reset|checkbox|radio|file|color|range|image)$/i.test(control.type)));
		var textCursor = control && !handCursor && /^(INPUT|TEXTAREA)$/.test(control.tagName);
		root.classList.toggle('spatial-pointer', !!handCursor);
		root.classList.toggle('spatial-text', !!textCursor);
	}
	function updateHoveredCard(card) {
		if (hoveredCard === card) return;
		if (hoveredCard) hoveredCard.classList.remove(hoverClass);
		hoveredCard = card;
		if (hoveredCard) hoveredCard.classList.add(hoverClass);
	}

	// Pointer and wheel events can land on scene layers instead of their transformed controls.
	document.addEventListener('click', function (e) {
		if (e.button !== 0 || !isSceneLayer(e.target)) return;
		if (e.target.closest && e.target.closest(controlSelector)) return;
		var control = findControlAt(e.clientX, e.clientY);
		if (!control) return;
		if (control.tagName === 'A' && (e.ctrlKey || e.metaKey || e.shiftKey)) {
			window.open(control.href, '_blank', 'noopener');
			return;
		}
		if (/^(INPUT|SELECT|TEXTAREA)$/.test(control.tagName)) control.focus();
		control.click();
	});
	document.addEventListener('wheel', function (e) {
		if (!isSceneLayer(e.target)) return;
		var panel = findPanelAt(e.clientX, e.clientY);
		if (!panel || panel.scrollHeight <= panel.clientHeight || panel.contains(e.target)) return;
		panel.scrollTop += e.deltaY;
		e.preventDefault();
	}, false);
	document.addEventListener('pointermove', function (e) {
		var targetControl = e.target.closest && e.target.closest(controlSelector);
		updateHoveredControl(isSceneLayer(e.target) && !targetControl ? findControlAt(e.clientX, e.clientY) : null);
		var targetCard = e.target.closest && e.target.closest('.panel.near .card');
		if (isSceneLayer(e.target) && !targetCard) {
			var cards = $$('.panel.near .card', world);
			for (var i = cards.length - 1; i >= 0; i--) {
				var rect = cards[i].getBoundingClientRect();
				if (e.clientX >= rect.left && e.clientX <= rect.right && e.clientY >= rect.top && e.clientY <= rect.bottom) {
					targetCard = cards[i];
					break;
				}
			}
		}
		updateHoveredCard(isSceneLayer(e.target) ? targetCard : null);
	});
	window.addEventListener('blur', function () {
		updateHoveredControl(null);
		updateHoveredCard(null);
	});
	var GAP = 1100, reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
	root.classList.add('spatial');

	var W = innerWidth, H = innerHeight, narrow = W < 1000;
	var xs = [0, -.2, .2, -.18, .18, -.2, 0], ys = [0, -10, 20, -20, 10, 0, 0];
	function layout() {
		W = innerWidth; H = innerHeight; narrow = W < 1000;
		panels.forEach(function (p, i) {
			var x = narrow ? 0 : (xs[i] || 0) * W, y = narrow ? 0 : (ys[i] || 0);
			p.style.transform = 'translate3d(' + x + 'px,' + y + 'px,' + (-i * GAP) + 'px) translate(-50%,-50%)';
		});
		var travel = (N - 1) * GAP * 0.9; // scroll distance (px) mapped to camera distance
		document.documentElement.style.setProperty('--travel', travel + 'px');
	}

	/* Deterministic random so the starfield is stable */
	var seed = 7; function rnd() { seed = (seed * 16807) % 2147483647; return seed / 2147483647; }
	var span = N * GAP + 1200;
	for (var s = 0; s < 150; s++) {
		var st = document.createElement('i'); st.className = 'star';
		var sx = (rnd() - .5) * 3000, sy = (rnd() - .5) * 2000, sz = -rnd() * span + 400;
		st.style.transform = 'translate3d(' + sx + 'px,' + sy + 'px,' + sz + 'px)';
		var sz2 = 1 + rnd() * 2.5; st.style.width = st.style.height = sz2 + 'px'; st.style.opacity = (.25 + rnd() * .5).toFixed(2);
		world.appendChild(st);
	}
	function makeCube(size, x, y, z, dur) {
		var c = document.createElement('div'); c.className = 'cube';
		c.style.width = c.style.height = size + 'px';
		c.style.transform = 'translate3d(' + x + 'px,' + y + 'px,' + z + 'px)';
		c.style.animationDuration = dur + 's';
		[['rotateY(0deg)'], ['rotateY(90deg)'], ['rotateY(180deg)'], ['rotateY(270deg)'], ['rotateX(90deg)'], ['rotateX(-90deg)']].forEach(function (f) {
			var i = document.createElement('i'); i.style.width = i.style.height = size + 'px';
			i.style.left = '-' + size / 2 + 'px'; i.style.top = '-' + size / 2 + 'px';
			i.style.transform = f[0] + ' translateZ(' + size / 2 + 'px)'; c.appendChild(i);
		});
		world.appendChild(c);
	}
	makeCube(140, -620, -180, -GAP * 0.6, 28);
	makeCube(100, 640, 200, -GAP * 1.5, 22);
	makeCube(170, -700, 120, -GAP * 2.7, 34);
	makeCube(120, 660, -160, -GAP * 3.8, 26);
	makeCube(150, -640, -120, -GAP * 5.0, 30);
	makeCube(110, 620, 150, -GAP * 5.8, 24);

	/* Rail */
	var rail = $('#rail');
	panels.forEach(function (p, i) {
		var b = document.createElement('button'); b.type = 'button'; b.dataset.label = p.dataset.name; b.setAttribute('aria-label', 'Go to ' + p.dataset.name);
		b.addEventListener('click', function () { goTo(i); }); rail.appendChild(b);
	});
	var dots = $$('button', rail);

	/* Camera */
	var cur = 0, target = 0, px = 0, py = 0, tpx = 0, tpy = 0, active = -1;
	function maxScroll() { return Math.max(1, document.documentElement.scrollHeight - H); }
	function scrollToCam() { return Math.min(1, Math.max(0, scrollY / maxScroll())) * (N - 1) * GAP; }
	function goTo(i, instant) {
		i = Math.max(0, Math.min(N - 1, i));
		scrollTo({ top: i / (N - 1) * maxScroll(), behavior: instant || reduce ? 'auto' : 'smooth' });
	}
	var hint = $('#hint'), depth = $('#depth');
	function frame() {
		target = scrollToCam();
		cur += (target - cur) * (reduce ? 1 : 0.09);
		px += (tpx - px) * 0.06; py += (tpy - py) * 0.06;
		world.style.transform = 'rotateX(' + py.toFixed(2) + 'deg) rotateY(' + px.toFixed(2) + 'deg) translateZ(' + cur.toFixed(1) + 'px)';
		var a = Math.round(cur / GAP);
		panels.forEach(function (p, i) {
			var rel = i * GAP - cur, o;
			if (rel < 0) o = 1 + rel / 420; else o = Math.pow(Math.max(0, 1 - rel / (GAP * 0.95)), 1.4);
			o = Math.max(0, Math.min(1, o));
			p.style.opacity = o.toFixed(3);
			p.style.visibility = o < 0.01 ? 'hidden' : 'visible';
			p.classList.toggle('near', Math.abs(rel) < GAP * 0.4);
		});
		if (a !== active) {
			active = a; dots.forEach(function (d, i) { d.classList.toggle('on', i === a); });
		}
		depth.textContent = 'DEPTH ' + String(Math.round(cur / 10)).padStart(4, '0') + ' · ' + panels[Math.max(0, Math.min(N - 1, a))].dataset.name.toUpperCase();
		if (scrollY > 40) hint.style.opacity = 0;
		requestAnimationFrame(frame);
	}

	/* Input */
	addEventListener('pointermove', function (e) {
		if (e.pointerType === 'touch' || reduce) return;
		if (findPanelAt(e.clientX, e.clientY)) { tpx = px; tpy = py; return; }
		tpx = (e.clientX / W - .5) * 7; tpy = -(e.clientY / H - .5) * 5;
	});
	document.addEventListener('keydown', function (e) {
		if (/INPUT|TEXTAREA/.test(document.activeElement.tagName)) return;
		var cur_i = Math.round(cur / GAP);
		if (['ArrowDown', 'PageDown', ' ', 'ArrowRight'].indexOf(e.key) > -1) { e.preventDefault(); goTo(cur_i + 1); }
		else if (['ArrowUp', 'PageUp', 'ArrowLeft'].indexOf(e.key) > -1) { e.preventDefault(); goTo(cur_i - 1); }
		else if (e.key === 'Home') { e.preventDefault(); goTo(0); }
		else if (e.key === 'End') { e.preventDefault(); goTo(N - 1); }
	});
	panels.forEach(function (p, i) { p.addEventListener('focusin', function () { if (Math.round(cur / GAP) !== i) goTo(i); }); });
	$$('[data-go]').forEach(function (a) {
		a.addEventListener('click', function (e) {
			e.preventDefault();
			var i = panels.findIndex(function (p) { return p.id === a.dataset.go; }); if (i > -1) goTo(i);
		});
	});
	addEventListener('resize', function () { layout(); });

	layout();
	var q = new URLSearchParams(location.search).get('open');
	var qi = q ? panels.findIndex(function (p) { return p.id === q; }) : -1;
	if (qi > -1) { goTo(qi, true); cur = qi * GAP; }
	requestAnimationFrame(frame);
})();
