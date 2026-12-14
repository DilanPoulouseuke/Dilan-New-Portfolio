(function () {
	'use strict';
	var root = document.documentElement;
	var $ = function (s, c) { return (c || document).querySelector(s); };
	var $$ = function (s, c) { return Array.prototype.slice.call((c || document).querySelectorAll(s)); };
	var store = {
		get: function (k, s) { try { return (s ? sessionStorage : localStorage).getItem(k); } catch (e) { return null; } },
		set: function (k, v, s) { try { (s ? sessionStorage : localStorage).setItem(k, v); } catch (e) {} }
	};

	/* ---------- Theme ---------- */
	var themeBtn = $('#theme');
	function setTheme(t) {
		root.setAttribute('data-theme', t); store.set('theme', t);
		if (themeBtn) themeBtn.textContent = t === 'light' ? '☾' : '☀';
	}
	var light = window.matchMedia && matchMedia('(prefers-color-scheme: light)').matches;
	setTheme(store.get('theme') || (light ? 'light' : 'dark'));
	themeBtn.addEventListener('click', function () { setTheme(root.getAttribute('data-theme') === 'light' ? 'dark' : 'light'); });

	/* ---------- Clock ---------- */
	var clock = $('#clock');
	function tick() { clock.textContent = new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }); }
	tick(); setInterval(tick, 20000);

	/* ---------- Windows ---------- */
	var wins = $$('.win'), dock = $('#dock'), icons = $('#icons'), zTop = 10, count = 0;
	var byApp = {};
	wins.forEach(function (w) {
		var app = w.dataset.app; byApp[app] = w;
		// titlebar
		var bar = document.createElement('div'); bar.className = 'titlebar';
		bar.innerHTML = '<div class="lights"><button class="c" type="button" aria-label="Close"></button>' +
			'<button class="m" type="button" aria-label="Minimize"></button><button class="x" type="button" aria-label="Maximize"></button></div>' +
			'<span class="title"></span><span style="width:46px"></span>';
		$('.title', bar).textContent = w.dataset.title;
		w.insertBefore(bar, w.firstChild);
		w.setAttribute('role', 'dialog');
		bar.querySelector('.c').addEventListener('click', function () { closeWin(app); });
		bar.querySelector('.m').addEventListener('click', function () { closeWin(app); });
		bar.querySelector('.x').addEventListener('click', function () { w.classList.toggle('max'); });
		bar.addEventListener('dblclick', function () { w.classList.toggle('max'); });
		w.addEventListener('pointerdown', function () { focusWin(w); });
		drag(w, bar);

		// dock + desktop icon
		var d = document.createElement('button');
		d.type = 'button'; d.dataset.app = app; d.dataset.tip = w.dataset.label; d.setAttribute('aria-label', 'Open ' + w.dataset.label);
		d.textContent = w.dataset.icon; d.addEventListener('click', function () { toggleWin(app); });
		dock.appendChild(d);
		if (app !== 'terminal') {
			var i = document.createElement('button');
			i.type = 'button'; i.className = 'icon-btn';
			i.innerHTML = '<span class="glyph" aria-hidden="true"></span><span></span>';
			i.firstChild.textContent = w.dataset.icon; i.lastChild.textContent = w.dataset.label;
			i.addEventListener('dblclick', function () { openWin(app); });
			i.addEventListener('click', function (e) { if (e.detail === 0) openWin(app); });
			icons.appendChild(i);
		}
	});

	function focusWin(w) {
		wins.forEach(function (x) { x.classList.remove('top'); });
		w.style.zIndex = ++zTop; w.classList.add('top');
	}
	function openWin(app) {
		var w = byApp[app]; if (!w) return false;
		if (!w.classList.contains('show')) {
			if (!w.dataset.placed) {
				var n = count++ % 6, small = innerWidth < 760;
				w.style.left = small ? '8px' : Math.min(innerWidth - 640, 150 + n * 34) + 'px';
				w.style.top = small ? '8px' : (40 + n * 30) + 'px';
				w.dataset.placed = '1';
			}
			w.classList.add('show');
		}
		focusWin(w); syncDock();
		if (app === 'terminal') setTimeout(function () { termInput && termInput.focus(); }, 30);
		return true;
	}
	function closeWin(app) { byApp[app].classList.remove('show', 'max'); syncDock(); }
	function toggleWin(app) {
		var w = byApp[app];
		if (w.classList.contains('show') && w.classList.contains('top')) closeWin(app); else openWin(app);
	}
	function syncDock() {
		$$('#dock button').forEach(function (b) { b.classList.toggle('open', byApp[b.dataset.app].classList.contains('show')); });
	}
	function drag(w, bar) {
		var sx, sy, ox, oy, on = false;
		bar.addEventListener('pointerdown', function (e) {
			if (e.target.closest('button') || w.classList.contains('max') || innerWidth < 760) return;
			on = true; sx = e.clientX; sy = e.clientY; ox = w.offsetLeft; oy = w.offsetTop;
			bar.setPointerCapture(e.pointerId);
		});
		bar.addEventListener('pointermove', function (e) {
			if (!on) return;
			w.style.left = Math.max(-w.offsetWidth + 80, Math.min(innerWidth - 80, ox + e.clientX - sx)) + 'px';
			w.style.top = Math.max(0, Math.min(innerHeight - 110, oy + e.clientY - sy)) + 'px';
		});
		function end() { on = false; }
		bar.addEventListener('pointerup', end); bar.addEventListener('pointercancel', end);
	}
	document.addEventListener('keydown', function (e) {
		if (e.key === 'Escape') {
			var top = $$('.win.show').sort(function (a, b) { return b.style.zIndex - a.style.zIndex; })[0];
			if (top) closeWin(top.dataset.app);
		}
		if (e.key === '`' && !/INPUT|TEXTAREA/.test(document.activeElement.tagName)) { e.preventDefault(); toggleWin('terminal'); }
	});

	/* ---------- Contact form (opens mail app) ---------- */
	$('#contact-form').addEventListener('submit', function (e) {
		e.preventDefault();
		var d = new FormData(e.target);
		location.href = 'mailto:dilanpoulouseuke@gmail.com?subject=' + encodeURIComponent('Portfolio message from ' + d.get('name')) +
			'&body=' + encodeURIComponent(d.get('message') + '\n\n- ' + d.get('name') + ' (' + d.get('email') + ')');
	});

	/* ---------- Terminal ---------- */
	var term = $('#term'), termInput, hist = [], hi = 0;
	var files = { about: 'about', field: 'field', skills: 'skills', projects: 'projects', writing: 'writing', contact: 'contact' };
	function out(text, cls) { var d = document.createElement('div'); d.className = 'out ' + (cls || ''); d.textContent = text; term.insertBefore(d, $('.line', term)); return d; }
	function outLink(label, href) { var d = document.createElement('div'); d.className = 'out'; var a = document.createElement('a'); a.href = href; a.textContent = label; d.appendChild(a); term.insertBefore(d, $('.line', term)); }
	function prompt() {
		var l = document.createElement('div'); l.className = 'line';
		l.innerHTML = '<span class="p">dilan@portfolio</span><span>:~$</span>';
		termInput = document.createElement('input'); termInput.type = 'text'; termInput.autocomplete = 'off'; termInput.spellcheck = false;
		termInput.setAttribute('aria-label', 'Terminal command');
		l.appendChild(termInput); term.appendChild(l);
		termInput.addEventListener('keydown', onKey);
	}
	var cmds = {
		help: function () { out('commands: help  ls  whoami  neofetch  skills  projects  contact  open <app>  theme  resume  blog  clear'); },
		ls: function () { out(Object.keys(files).join('   ') + '   resume.pdf'); },
		whoami: function () { out('Dilan P - learner, maker, tasteful average guy.'); },
		neofetch: function () {
			out('       ___        dilan@portfolio\n  ____/   \\___    ---------------\n /  _   ___    \\   OS: DilanOS 2026\n|  | | |   |   |   Kernel: curiosity 6.x\n|  |_| |___|   |   Shell: html5-sh\n \\_____________/    Uptime: since 2017\n                    Fields: AI, Web, Cloud, OS, Data', 'a');
		},
		skills: function () { out('Next.js · TypeScript · Figma · Sass · Netlify · Astro · C#'); },
		projects: function () { out('1. Real-time censoring\n2. Emotion tweet detector\n3. Personal VPN (AWS + OpenVPN)\n4. Project Kaizen (open-source smartwatch OS)\n5. This desktop'); openWin('projects'); },
		contact: function () { out('dilanpoulouseuke@gmail.com'); openWin('contact'); },
		theme: function () { setTheme(root.getAttribute('data-theme') === 'light' ? 'dark' : 'light'); out('theme switched'); },
		resume: function () { outLink('Open DILAN P RESUME.pdf', 'DILAN P RESUME.pdf'); },
		blog: function () { outLink('hunterblog.netlify.app', 'https://hunterblog.netlify.app/'); },
		clear: function () { $$('.out', term).forEach(function (n) { n.remove(); }); },
		open: function (a) {
			var app = (a[0] || '').replace(/\/$/, '').replace(/\.(md|sh)$/, '');
			if (app && app !== 'terminal' && openWin(app)) out('opening ' + app + '...'); else out('open: unknown app. try ls');
		},
		sudo: function () { out('nice try. this portfolio runs with least privilege.'); }
	};
	function onKey(e) {
		if (e.key === 'Enter') {
			var v = termInput.value.trim(); termInput.value = '';
			out('dilan@portfolio:~$ ' + v, 'p');
			if (v) {
				hist.push(v); hi = hist.length;
				var p = v.split(/\s+/), c = p.shift().toLowerCase();
				if (cmds[c]) cmds[c](p); else if (files[c]) openWin(c); else out(c + ': command not found. type help');
			}
			term.scrollTop = term.scrollHeight;
		} else if (e.key === 'ArrowUp') { if (hi > 0) termInput.value = hist[--hi]; e.preventDefault(); }
		else if (e.key === 'ArrowDown') { termInput.value = hi < hist.length - 1 ? hist[++hi] : (hi = hist.length, ''); e.preventDefault(); }
		else if (e.key === 'Tab') { e.preventDefault(); var m = Object.keys(cmds).concat(Object.keys(files)).filter(function (k) { return k.indexOf(termInput.value) === 0; }); if (m.length === 1) termInput.value = m[0]; }
	}
	term.addEventListener('click', function () { termInput && termInput.focus(); });
	prompt();
	out('DilanOS terminal. type "help" to begin.', 'a');

	/* ---------- Boot sequence ---------- */
	var boot = $('#boot');
	var seen = store.get('booted', true);
	var reduce = window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches;
	function finish() {
		if (boot.classList.contains('done')) return;
		boot.classList.add('done'); store.set('booted', '1', true);
		setTimeout(function () { boot.remove(); }, 600);
		var q = new URLSearchParams(location.search).get('open');
		if (q && byApp[q]) openWin(q); else openWin('about');
	}
	if (seen || reduce) { boot.remove(); var q0 = new URLSearchParams(location.search).get('open'); store.set('booted', '1', true); openWin(q0 && byApp[q0] ? q0 : 'about'); }
	else {
		var lines = [
			'DilanOS bootloader v2026.1',
			'[  ok  ] mounting /home/dilan',
			'[  ok  ] loading modules: ai web cloud os data',
			'[  ok  ] starting window manager',
			'[  ok  ] starting dock',
			'welcome.'
		], i = 0;
		boot.setAttribute('aria-hidden', 'true');
		(function next() {
			if (i >= lines.length) return setTimeout(finish, 350);
			var d = document.createElement('div');
			d.innerHTML = lines[i].replace('[  ok  ]', '<span class="ok">[  ok  ]</span>');
			boot.appendChild(d); i++; setTimeout(next, 230);
		})();
		var h = document.createElement('div'); h.className = 'hint'; h.textContent = 'press any key to skip'; boot.appendChild(h);
		['keydown', 'pointerdown'].forEach(function (ev) { boot.addEventListener(ev, finish); document.addEventListener(ev, finish, { once: true }); });
	}
})();
