/* Smooth scroll, reveals, manifesto, parallax, gallery and cursor */
(function () {
    const root = document.documentElement;
    const body = document.body;
    const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
    const fine = matchMedia('(pointer: fine)').matches;
    const $ = (s, c = document) => c.querySelector(s);
    const $$ = (s, c = document) => [...c.querySelectorAll(s)];

    const year = $('#year');
    if (year) year.textContent = new Date().getFullYear();

    /* ---------- Pecah teks kepada huruf (kekalkan <em>) ---------- */
    function splitChars(el) {
        let i = 0;
        (function walk(node) {
            [...node.childNodes].forEach(n => {
                if (n.nodeType === 3) {
                    const frag = document.createDocumentFragment();
                    [...n.textContent].forEach(ch => {
                        const s = document.createElement('span');
                        s.className = 'ch';
                        s.style.setProperty('--i', i++);
                        s.textContent = ch;
                        frag.appendChild(s);
                    });
                    n.replaceWith(frag);
                } else if (n.nodeType === 1) walk(n);
            });
        })(el);
        el.setAttribute('aria-label', el.textContent);
    }
    $$('[data-split]').forEach(splitChars);

    // Mulakan intro hero bila fon siap
    const start = () => requestAnimationFrame(() => body.classList.add('is-loaded'));
    if (document.fonts && document.fonts.ready) Promise.race([document.fonts.ready, new Promise(r => setTimeout(r, 1500))]).then(start);
    else start();

    /* ---------- Skrol licin (Lenis, jika ada) ---------- */
    let lenis = null;
    if (!reduce && window.Lenis) {
        lenis = new Lenis({ duration: 1.25, easing: t => 1 - Math.pow(1 - t, 4), smoothWheel: true });
    }
    $$('a[href^="#"]').forEach(a => a.addEventListener('click', e => {
        const id = a.getAttribute('href');
        const target = id === '#top' ? 0 : $(id);
        if (target === null) return;
        e.preventDefault();
        if (lenis) lenis.scrollTo(target, { duration: 1.6 });
        else if (target === 0) window.scrollTo({ top: 0, behavior: reduce ? 'auto' : 'smooth' });
        else target.scrollIntoView({ behavior: reduce ? 'auto' : 'smooth' });
    }));

    /* ---------- Animasi masuk ---------- */
    const io = new IntersectionObserver(es => es.forEach(e => {
        if (e.isIntersecting) { e.target.classList.add('in'); io.unobserve(e.target); }
    }), { threshold: 0.12, rootMargin: '0px 0px -8% 0px' });
    $$('.rv, .rv-mask').forEach(el => io.observe(el));

    /* ---------- Manifesto: huruf menyala ikut skrol ---------- */
    let mChars = [], mLit = -1;
    const mEl = $('[data-scrub]');
    function prepManifesto() {
        if (!mEl) return;
        const words = mEl.textContent.trim().split(/\s+/);
        mEl.innerHTML = words.map(w => `<span class="w">${[...w].map(c => `<span class="c">${c}</span>`).join('')}</span>`).join(' ');
        mChars = $$('.c', mEl);
        mLit = -1;
        if (reduce) mChars.forEach(c => c.classList.add('lit'));
        else mEl.setAttribute('data-ready', '');
    }
    prepManifesto();

    function updateManifesto(vh) {
        if (!mChars.length || reduce) return;
        const r = mEl.getBoundingClientRect();
        const p = Math.min(1, Math.max(0, (vh * 0.85 - r.top) / (r.height + vh * 0.35)));
        const idx = Math.round(p * mChars.length);
        if (idx === mLit) return;
        const lo = Math.min(idx, mLit < 0 ? 0 : mLit), hi = Math.max(idx, mLit < 0 ? 0 : mLit);
        for (let i = lo; i < hi; i++) mChars[i] && mChars[i].classList.toggle('lit', i < idx);
        if (mLit >= 0 && mChars[mLit]) mChars[mLit].classList.remove('cur');
        if (mChars[idx]) mChars[idx].classList.add('cur');
        mLit = idx;
    }

    /* ---------- Parallax dan galeri jubin ---------- */
    const parallax = $$('.work__media, [data-parallax]');
    const rows = $$('.tiles__row');
    const tiles = $('.tiles');

    function frame() {
        const vh = innerHeight;
        updateManifesto(vh);
        if (!reduce) {
            parallax.forEach(el => {
                const r = el.getBoundingClientRect();
                if (r.bottom < -50 || r.top > vh + 50) return;
                const p = (r.top + r.height / 2 - vh / 2) / (vh / 2 + r.height / 2); // -1..1
                const amt = el.hasAttribute('data-parallax') ? 10 : 6;
                el.style.setProperty('--py', (-amt + p * amt * -0.9).toFixed(2) + '%');
            });
            if (tiles) {
                const r = tiles.getBoundingClientRect();
                if (r.bottom > 0 && r.top < vh) {
                    const p = (vh - r.top) / (vh + r.height); // 0..1
                    rows.forEach(row => {
                        const sp = parseFloat(row.dataset.speed) || 1;
                        row.style.setProperty('--tx', ((p - 0.5) * 22 * sp).toFixed(2) + 'vw');
                    });
                }
            }
        }
    }

    function raf(t) {
        if (lenis) lenis.raf(t);
        frame();
        requestAnimationFrame(raf);
    }
    requestAnimationFrame(raf);

    /* ---------- Kursor ---------- */
    const cursor = $('.cursor');
    if (cursor && fine && !reduce) {
        const label = $('.cursor__label', cursor);
        let x = innerWidth / 2, y = innerHeight / 2, cx = x, cy = y;
        addEventListener('pointermove', e => { x = e.clientX; y = e.clientY; cursor.classList.add('is-on'); });
        document.addEventListener('pointerleave', () => cursor.classList.remove('is-on'));
        (function loop() {
            cx += (x - cx) * 0.18; cy += (y - cy) * 0.18;
            cursor.style.transform = `translate(${cx}px, ${cy}px)`;
            requestAnimationFrame(loop);
        })();
        document.addEventListener('pointerover', e => {
            const t = e.target.closest('[data-cursor]');
            if (t) { label.textContent = t.dataset.cursorText || t.dataset.cursor; cursor.classList.add('is-big'); }
        });
        document.addEventListener('pointerout', e => {
            const t = e.target.closest('[data-cursor]');
            if (t && !t.contains(e.relatedTarget)) cursor.classList.remove('is-big');
        });
    }

    /* ---------- Butiran profil (+) ---------- */
    const toggle = $('.profile__toggle');
    const more = $('#profile-more');
    if (toggle && more) toggle.addEventListener('click', () => {
        const open = toggle.getAttribute('aria-expanded') !== 'true';
        toggle.setAttribute('aria-expanded', String(open));
        more.classList.toggle('is-open', open);
        if (lenis) setTimeout(() => lenis.resize(), 1300);
    });

    /* ---------- Galeri projek: seret dengan tetikus ---------- */
    $$('.case__gallery').forEach(g => {
        let down = false, sx = 0, sl = 0, v = 0, lastX = 0, raf = 0;
        g.addEventListener('pointerdown', e => {
            if (e.pointerType !== 'mouse') return; // sentuh guna skrol asli
            down = true; sx = lastX = e.clientX; sl = g.scrollLeft; v = 0; g.dataset.moved = '';
            cancelAnimationFrame(raf); g.classList.add('is-drag');
        });
        addEventListener('pointermove', e => {
            if (!down) return;
            if (Math.abs(e.clientX - sx) > 6) g.dataset.moved = '1';
            g.scrollLeft = sl - (e.clientX - sx);
            v = e.clientX - lastX; lastX = e.clientX;
        });
        addEventListener('pointerup', () => {
            if (!down) return;
            down = false; g.classList.remove('is-drag');
            (function glide() { // sambung dengan momentum
                if (Math.abs(v) < 0.5) return;
                g.scrollLeft -= v; v *= 0.92; raf = requestAnimationFrame(glide);
            })();
        });
        // Roda mendatar (trackpad) sahaja; roda menegak terus skrol laman
        g.addEventListener('wheel', e => { if (Math.abs(e.deltaX) > Math.abs(e.deltaY)) e.stopPropagation(); }, { passive: true });
    });

    /* ---------- Lightbox: tekan gambar projek untuk lihat besar ---------- */
    const lb = document.createElement('div');
    lb.className = 'lightbox';
    lb.setAttribute('role', 'dialog'); lb.setAttribute('aria-modal', 'true'); lb.setAttribute('aria-label', 'Image viewer');
    lb.innerHTML = '<button class="lightbox__close" aria-label="Close">×</button>' +
        '<button class="lightbox__nav lightbox__prev" aria-label="Previous image">←</button>' +
        '<figure class="lightbox__fig"><img alt=""><figcaption></figcaption></figure>' +
        '<button class="lightbox__nav lightbox__next" aria-label="Next image">→</button>' +
        '<p class="lightbox__count"></p>';
    document.body.appendChild(lb);
    const lbImg = $('img', lb), lbCap = $('figcaption', lb), lbCount = $('.lightbox__count', lb);
    let lbList = [], lbIdx = 0, lbReturn = null;

    function lbShow(i) {
        lbIdx = (i + lbList.length) % lbList.length;
        const it = lbList[lbIdx];
        lbImg.src = it.src; lbImg.alt = it.cap || '';
        lbCap.textContent = it.cap || '';
        lbCount.textContent = `${lbIdx + 1} / ${lbList.length}`;
        lb.classList.toggle('is-single', lbList.length < 2);
    }
    function lbOpen(list, i) {
        lbList = list; lbReturn = document.activeElement;
        lbShow(i); lb.classList.add('is-open');
        document.documentElement.classList.add('lb-lock');
        if (lenis) lenis.stop();
        $('.lightbox__close', lb).focus();
    }
    function lbClose() {
        lb.classList.remove('is-open');
        document.documentElement.classList.remove('lb-lock');
        if (lenis) lenis.start();
        if (lbReturn) lbReturn.focus();
    }
    $('.lightbox__close', lb).addEventListener('click', lbClose);
    $('.lightbox__prev', lb).addEventListener('click', () => lbShow(lbIdx - 1));
    $('.lightbox__next', lb).addEventListener('click', () => lbShow(lbIdx + 1));
    lb.addEventListener('click', e => { if (e.target === lb) lbClose(); });
    addEventListener('keydown', e => {
        if (!lb.classList.contains('is-open')) return;
        if (e.key === 'Escape') lbClose();
        else if (e.key === 'ArrowRight') lbShow(lbIdx + 1);
        else if (e.key === 'ArrowLeft') lbShow(lbIdx - 1);
    });
    // Leret di telefon
    let tx = null;
    lb.addEventListener('touchstart', e => { tx = e.touches[0].clientX; }, { passive: true });
    lb.addEventListener('touchend', e => {
        if (tx === null) return;
        const dx = e.changedTouches[0].clientX - tx; tx = null;
        if (Math.abs(dx) > 50) lbShow(lbIdx + (dx < 0 ? 1 : -1));
    });

    $$('.case').forEach(c => {
        const g = $('.case__gallery', c);
        const figs = g ? $$('figure', g) : [];
        const list = figs.map(f => ({ src: $('img', f).getAttribute('src'), cap: ($('figcaption', f) || {}).textContent }));
        figs.forEach((f, i) => {
            f.dataset.cursor = 'View';
            f.addEventListener('click', () => { if (g.dataset.moved) return; lbOpen(list, i); });
        });
        // Gambar utama tanpa link: buka gambar utama diikuti galeri
        const hero = $('.case__hero[data-lightbox]', c);
        if (hero) {
            const img = $('img', hero);
            const all = [{ src: img.getAttribute('src'), cap: img.alt }].concat(list);
            const open = () => lbOpen(all, 0);
            hero.addEventListener('click', open);
            hero.addEventListener('keydown', e => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); open(); } });
        }
    });

    // Gambar lain: foto diri dan galeri jubin
    const makeViewable = (el, list, i) => {
        el.dataset.cursor = 'View';
        el.setAttribute('role', 'button'); el.tabIndex = 0;
        el.style.cursor = 'pointer';
        el.addEventListener('click', () => lbOpen(list, i));
        el.addEventListener('keydown', e => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); lbOpen(list, i); } });
    };
    const photos = $$('.beyond__media, .profile__photo, .contact__photo').filter(el => $('img', el));
    const photoList = photos.map(el => ({ src: $('img', el).getAttribute('src'), cap: $('img', el).alt }));
    photos.forEach((el, i) => makeViewable(el, photoList, i));

    const tileEls = $$('.tile').filter(t => $('img', t));
    const tileSrcs = [...new Set(tileEls.map(t => $('img', t).getAttribute('src')))];
    const tileList = tileSrcs.map(src => ({ src, cap: '' }));
    tileEls.forEach(t => makeViewable(t, tileList, tileSrcs.indexOf($('img', t).getAttribute('src'))));

})();
