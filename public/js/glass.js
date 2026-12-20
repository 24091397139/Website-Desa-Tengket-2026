/* ==== INTERACTIVE GLASSMORPHISM ENHANCER — SID TENGKET ==== */
(function () {
  const THEME_KEY = 'sid-theme';
  const savedTheme = localStorage.getItem(THEME_KEY);
  if (savedTheme === 'dark' || savedTheme === 'light') {
    document.documentElement.setAttribute('data-theme', savedTheme);
  }

  const reducedMotion = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  const ICONS = {
    home: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M3 10.5 12 3l9 7.5"/><path d="M5 9.5V20a1 1 0 0 0 1 1h4v-6h4v6h4a1 1 0 0 0 1-1V9.5"/></svg>',
    userPlus: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2"/><circle cx="9" cy="7" r="4"/><line x1="19" y1="8" x2="19" y2="14"/><line x1="22" y1="11" x2="16" y2="11"/></svg>',
    users: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2"/><circle cx="9" cy="7" r="4"/><path d="M22 21v-2a4 4 0 0 0-3-3.87"/><path d="M16 3.13a4 4 0 0 1 0 7.75"/></svg>',
    clipboard: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="8" y="2" width="8" height="4" rx="1"/><path d="M16 4h2a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2V6a2 2 0 0 1 2-2h2"/><path d="m9 14 2 2 4-4"/></svg>',
    move: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4"/><polyline points="16 17 21 12 16 7"/><line x1="21" y1="12" x2="9" y2="12"/></svg>',
    heart: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M12 21s-7-4.5-9.5-8.5C.5 9 2.5 5 6.5 5c2.2 0 4 1.2 5.5 3 1.5-1.8 3.3-3 5.5-3 4 0 6 4 4 7.5C19 16.5 12 21 12 21z"/></svg>',
    archive: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="2" y="4" width="20" height="5" rx="1"/><path d="M4 9v9a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V9"/><line x1="10" y1="13" x2="14" y2="13"/></svg>',
    chart: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M3 3v18h18"/><rect x="7" y="10" width="3" height="7" rx="1"/><rect x="12" y="6" width="3" height="11" rx="1"/><rect x="17" y="12" width="3" height="5" rx="1"/></svg>',
    book: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M4 19.5A2.5 2.5 0 0 1 6.5 17H20"/><path d="M6.5 2H20v20H6.5A2.5 2.5 0 0 1 4 19.5v-15A2.5 2.5 0 0 1 6.5 2z"/></svg>',
    leaf: '<svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M11 20A7 7 0 0 1 9.8 6.1C15.5 5 17 4.48 19 2c1 2 2 4.18 2 8 0 5.5-4.78 10-10 10Z"/><path d="M2 21c0-3 1.85-5.36 5.08-6C9.5 14.52 12 13 13 12"/></svg>',
    sun: '<svg viewBox="0 0 24 24" width="15" height="15" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="4"/><path d="M12 2v2m0 16v2M4.93 4.93l1.41 1.41m11.32 11.32 1.41 1.41M2 12h2m16 0h2M4.93 19.07l1.41-1.41M17.66 6.34l1.41-1.41"/></svg>',
    moon: '<svg viewBox="0 0 24 24" width="15" height="15" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M21 12.79A9 9 0 1 1 11.21 3 7 7 0 0 0 21 12.79z"/></svg>',
    logout: '<svg viewBox="0 0 24 24" width="15" height="15" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4"/><polyline points="16 17 21 12 16 7"/><line x1="21" y1="12" x2="9" y2="12"/></svg>',
    menu: '<svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><line x1="3" y1="6" x2="21" y2="6"/><line x1="3" y1="12" x2="21" y2="12"/><line x1="3" y1="18" x2="21" y2="18"/></svg>'
  };

  const NAV_ICON_MAP = {
    'index.html': ICONS.home,
    'tambah-warga.html': ICONS.userPlus,
    'data-warga.html': ICONS.users,
    'pendataan.html': ICONS.clipboard,
    'pindah-keluar.html': ICONS.move,
    'warga-meninggal.html': ICONS.heart,
    'peristiwa.html': ICONS.archive,
    'rekap.html': ICONS.chart,
    'panduan.html': ICONS.book
  };

  // Toast notification helper
  window.glassToast = function (pesan, jenis = 'ok') {
    let wrap = document.querySelector('.glass-toast-wrap');
    if (!wrap) {
      wrap = document.createElement('div');
      wrap.className = 'glass-toast-wrap';
      document.body.appendChild(wrap);
    }
    const el = document.createElement('div');
    el.className = 'glass-toast ' + jenis;
    el.textContent = pesan;
    wrap.appendChild(el);
    setTimeout(() => {
      el.classList.add('out');
      setTimeout(() => el.remove(), 300);
    }, 3200);
  };

  // Animated number counter
  window.glassCountUp = function (el, target) {
    if (!el) return;
    const end = Number(target) || 0;
    if (reducedMotion || end === 0) {
      el.textContent = end.toLocaleString('id-ID');
      return;
    }
    const duration = 680;
    const startTime = performance.now();
    const tick = (now) => {
      const p = Math.min((now - startTime) / duration, 1);
      const eased = 1 - Math.pow(1 - p, 3);
      el.textContent = Math.round(end * eased).toLocaleString('id-ID');
      if (p < 1) requestAnimationFrame(tick);
      else el.textContent = end.toLocaleString('id-ID');
    };
    requestAnimationFrame(tick);
  };

  function toggleTheme() {
    const isDark = document.documentElement.getAttribute('data-theme') === 'dark';
    const next = isDark ? 'light' : 'dark';
    document.documentElement.setAttribute('data-theme', next);
    localStorage.setItem(THEME_KEY, next);
    updateThemeButtons();
  }

  function updateThemeButtons() {
    const isDark = document.documentElement.getAttribute('data-theme') === 'dark';
    document.querySelectorAll('[data-glass-theme-btn]').forEach(btn => {
      btn.innerHTML = isDark
        ? `${ICONS.sun}<span>Terang</span>`
        : `${ICONS.moon}<span>Gelap</span>`;
      btn.setAttribute('aria-label', isDark ? 'Aktifkan mode terang' : 'Aktifkan mode gelap');
    });
  }

  function injectOrbs() {
    if (document.querySelector('.glass-bg')) return;
    const bg = document.createElement('div');
    bg.className = 'glass-bg';
    bg.setAttribute('aria-hidden', 'true');
    bg.innerHTML =
      '<div class="glass-orb orb-1"></div>' +
      '<div class="glass-orb orb-2"></div>' +
      '<div class="glass-orb orb-3"></div>' +
      '<div class="glass-orb orb-4"></div>';
    document.body.prepend(bg);
  }

  function enhanceSidebar() {
    const sidebar = document.querySelector('.sidebar');
    if (!sidebar) return;

    // Enhance brand icon
    const brand = sidebar.querySelector('.brand');
    if (brand && !brand.querySelector('.brand-icon')) {
      const small = brand.querySelector('small');
      const titleText = brand.childNodes[0] ? brand.childNodes[0].textContent.trim() : 'SID Tengket';
      const subText = small ? small.textContent.trim() : 'Kecamatan Arosbaya';
      brand.innerHTML =
        `<div class="brand-icon">${ICONS.leaf}</div>` +
        `<div class="brand-text"><span>${titleText}</span><small>${subText}</small></div>`;
    }

    // Add SVG icons to nav links
    sidebar.querySelectorAll('nav a').forEach(a => {
      if (a.querySelector('svg')) return;
      const href = (a.getAttribute('href') || '').split('?')[0];
      const icon = NAV_ICON_MAP[href];
      if (icon) {
        a.insertAdjacentHTML('afterbegin', icon);
      }
    });

    // Ensure Arsip Peristiwa is reachable everywhere if not present
    const nav = sidebar.querySelector('nav');
    if (nav && !nav.querySelector('a[href="peristiwa.html"]')) {
      const rekapLink = nav.querySelector('a[href="rekap.html"]');
      const link = document.createElement('a');
      link.href = 'peristiwa.html';
      link.innerHTML = `${ICONS.archive}Arsip Peristiwa`;
      if (rekapLink) nav.insertBefore(link, rekapLink);
      else nav.appendChild(link);
    }

    // Build footer with theme toggle & logout
    if (!sidebar.querySelector('.sidebar-footer')) {
      const versi = sidebar.querySelector('.versi');
      const footer = document.createElement('div');
      footer.className = 'sidebar-footer';
      footer.innerHTML =
        `<div class="sidebar-tools">` +
        `  <button type="button" class="theme-toggle" data-glass-theme-btn></button>` +
        `  <button type="button" class="logout-btn" data-glass-logout title="Keluar">${ICONS.logout}</button>` +
        `</div>`;
      if (versi) footer.appendChild(versi);
      sidebar.appendChild(footer);

      footer.querySelector('[data-glass-theme-btn]').addEventListener('click', toggleTheme);
      footer.querySelector('[data-glass-logout]').addEventListener('click', async () => {
        if (!confirm('Keluar dari sistem desa?')) return;
        try {
          await fetch('/api/auth/logout', { method: 'POST' });
        } catch (e) { /* abaikan */ }
        window.location.href = '/login.html';
      });
    }

    // Mobile drawer toggle
    const topbar = document.querySelector('.topbar');
    if (topbar && !topbar.querySelector('.menu-toggle')) {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'menu-toggle';
      btn.setAttribute('aria-label', 'Buka menu');
      btn.innerHTML = ICONS.menu;
      topbar.prepend(btn);

      const backdrop = document.createElement('div');
      backdrop.className = 'sidebar-backdrop';
      document.body.appendChild(backdrop);

      const close = () => {
        sidebar.classList.remove('buka');
        backdrop.classList.remove('tampil');
      };
      btn.addEventListener('click', () => {
        const open = sidebar.classList.toggle('buka');
        backdrop.classList.toggle('tampil', open);
      });
      backdrop.addEventListener('click', close);
      sidebar.querySelectorAll('nav a').forEach(a => a.addEventListener('click', close));
    }

    updateThemeButtons();
  }

  function enhanceLoginThemeBtn() {
    const btn = document.querySelector('[data-glass-theme-btn]');
    if (btn && !btn.closest('.sidebar')) {
      btn.addEventListener('click', toggleTheme);
      updateThemeButtons();
    }
  }

  function setupSpotlightAndTilt() {
    if (reducedMotion) return;
    const spotSelector = '.kartu, .pd-hero, .pd-kartu, .pd-angka > div, .pd-panel, .pd-stat, .rk-stat, .rk-jenis button, .pn-list details, .kotak';
    const tiltSelector = '.pd-kartu, .pd-angka > div, .pratinjau .id-card';

    document.addEventListener('pointermove', (e) => {
      const spot = e.target.closest(spotSelector);
      if (spot) {
        if (!spot.classList.contains('glass-spot')) spot.classList.add('glass-spot');
        const r = spot.getBoundingClientRect();
        spot.style.setProperty('--mx', (e.clientX - r.left) + 'px');
        spot.style.setProperty('--my', (e.clientY - r.top) + 'px');
      }

      const tilt = e.target.closest(tiltSelector);
      if (tilt) {
        const r = tilt.getBoundingClientRect();
        const px = (e.clientX - r.left) / r.width - 0.5;
        const py = (e.clientY - r.top) / r.height - 0.5;
        const maxDeg = tilt.classList.contains('id-card') ? 8 : 4;
        tilt.style.transform = `perspective(700px) rotateX(${(-py * maxDeg).toFixed(2)}deg) rotateY(${(px * maxDeg).toFixed(2)}deg) translateY(-4px)`;
      }
    }, { passive: true });

    document.addEventListener('pointerout', (e) => {
      const tilt = e.target.closest(tiltSelector);
      if (tilt && !tilt.contains(e.relatedTarget)) {
        tilt.style.transform = '';
      }
    });
  }

  function setupRipple() {
    const sel = '.btn, .pd-tombol, .rk-jenis button, .rk-format button, .masuk';
    document.addEventListener('pointerdown', (e) => {
      const btn = e.target.closest(sel);
      if (!btn || btn.disabled) return;
      const r = btn.getBoundingClientRect();
      const size = Math.max(r.width, r.height);
      const rip = document.createElement('span');
      rip.className = 'glass-ripple';
      rip.style.width = rip.style.height = size + 'px';
      rip.style.left = (e.clientX - r.left - size / 2) + 'px';
      rip.style.top = (e.clientY - r.top - size / 2) + 'px';
      btn.appendChild(rip);
      setTimeout(() => rip.remove(), 600);
    });
  }

  function setupReveal() {
    if (reducedMotion) return;
    const targets = document.querySelectorAll(
      '.utama > .pd-hero, .utama > .pd-aksi > *, .utama > .pd-angka > *, .utama > .pd-bawah > *, .utama > .kartu, .utama > .pd-stats > *, .utama > .pd-grid > *, .utama > .rk-stats > *, .utama > .pn-list > *, .utama > .form-wrap > *, .utama > form > .kartu, .kotak'
    );
    targets.forEach((el, i) => {
      el.classList.add('reveal-ready');
      el.style.setProperty('--reveal-delay', Math.min(i * 45, 360) + 'ms');
    });
  }

  // Smooth observe for async-loaded stats on pendataan & rekap
  function observeAsyncStats() {
    document.querySelectorAll('#stats').forEach(container => {
      const mo = new MutationObserver(() => {
        container.querySelectorAll('.pd-stat, .rk-stat').forEach((el, i) => {
          el.classList.add('reveal-ready');
          el.style.setProperty('--reveal-delay', (i * 55) + 'ms');
        });
      });
      mo.observe(container, { childList: true });
    });
  }

  function init() {
    injectOrbs();
    enhanceSidebar();
    enhanceLoginThemeBtn();
    setupSpotlightAndTilt();
    setupRipple();
    setupReveal();
    observeAsyncStats();
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }
})();
