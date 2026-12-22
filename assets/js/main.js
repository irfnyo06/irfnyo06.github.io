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

    /* ---------- Header: bar gelap selepas hero ---------- */
    const header = $('.header');
    const onScroll = () => { if (header) header.classList.toggle('is-solid', scrollY > 80); };
    addEventListener('scroll', onScroll, { passive: true }); onScroll();

    /* ---------- Animasi masuk ---------- */
    const io = new IntersectionObserver(es => es.forEach(e => {
        if (e.isIntersecting) { e.target.classList.add('in'); io.unobserve(e.target); }
    }), { threshold: 0.12, rootMargin: '0px 0px -8% 0px' });
    $$('.rv, .rv-mask, .rv-clip').forEach(el => io.observe(el));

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

    /* ---------- Karusel projek: seret / leret ke projek lain ---------- */
    const rail = $('[data-rail]');
    if (rail) {
        const cards = $$('.proj', rail);
        const countEl = $('.work__count b');
        const dots = $$('.work__dots [data-go]');
        const arrows = $$('.work__arrow');
        let cur = 0;

        const cardLeft = i => cards[i].offsetLeft - parseFloat(getComputedStyle(rail).paddingLeft);
        const goTo = i => {
            i = Math.max(0, Math.min(cards.length - 1, i));
            rail.scrollTo({ left: cardLeft(i), behavior: reduce ? 'auto' : 'smooth' });
        };
        function update() {
            // Kad paling dekat dengan tepi kiri ialah kad semasa
            let best = 0, bd = Infinity;
            cards.forEach((c, i) => { const d = Math.abs(cardLeft(i) - rail.scrollLeft); if (d < bd) { bd = d; best = i; } });
            if (best === cur && countEl.dataset.init) return;
            cur = best; countEl.dataset.init = '1';
            countEl.textContent = String(cur + 1).padStart(2, '0');
            cards.forEach((c, i) => c.classList.toggle('is-current', i === cur));
            dots.forEach((d, i) => d.setAttribute('aria-selected', String(i === cur)));
            arrows[0].disabled = cur === 0;
            arrows[1].disabled = cur === cards.length - 1;
        }
        let tick = 0;
        rail.addEventListener('scroll', () => { cancelAnimationFrame(tick); tick = requestAnimationFrame(update); }, { passive: true });
        addEventListener('resize', update);
        arrows.forEach(b => b.addEventListener('click', () => goTo(cur + +b.dataset.dir)));
        dots.forEach(d => d.addEventListener('click', () => goTo(+d.dataset.go)));
        rail.tabIndex = 0;
        rail.addEventListener('keydown', e => {
            if (e.key === 'ArrowRight') { e.preventDefault(); goTo(cur + 1); }
            else if (e.key === 'ArrowLeft') { e.preventDefault(); goTo(cur - 1); }
        });

        // Seret dengan tetikus (sentuh guna skrol asli)
        let down = false, sx = 0, sl = 0, moved = false;
        rail.addEventListener('pointerdown', e => {
            if (e.pointerType !== 'mouse' || e.button > 0) return;
            down = true; moved = false; sx = e.clientX; sl = rail.scrollLeft;
        });
        addEventListener('pointermove', e => {
            if (!down) return;
            const dx = e.clientX - sx;
            if (!moved && Math.abs(dx) > 6) { moved = true; rail.classList.add('is-drag'); }
            if (moved) rail.scrollLeft = sl - dx;
        });
        addEventListener('pointerup', e => {
            if (!down) return;
            down = false;
            if (!moved) return;
            rail.classList.remove('is-drag');
            const dx = e.clientX - sx;
            // Lepas: pergi ke kad seterusnya kalau seret cukup jauh
            const start = cards.findIndex((c, i) => Math.abs(cardLeft(i) - sl) < 4);
            const from = start < 0 ? cur : start;
            goTo(Math.abs(dx) > 80 ? from + (dx < 0 ? 1 : -1) : from);
        });
        // Elak klik pada link selepas seret
        rail.addEventListener('click', e => { if (moved) { e.preventDefault(); e.stopPropagation(); moved = false; } }, true);
        // Roda mendatar (trackpad) skrol karusel; roda menegak terus skrol laman
        rail.addEventListener('wheel', e => { if (Math.abs(e.deltaX) > Math.abs(e.deltaY)) e.stopPropagation(); }, { passive: true });

        update();
    }

})();
