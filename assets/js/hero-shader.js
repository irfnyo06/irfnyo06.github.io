/* Hero: kain sutera yang mengalir (hitam, hijau sage, coklat keemasan) dengan bebola kaca yang membiaskannya.
   Lipatan sutera diadaptasi daripada komponen Silk (React Bits), ditulis semula dalam WebGL tulen tanpa React. */
(function () {
    const canvas = document.querySelector('.hero__canvas');
    if (!canvas) return;
    const gl = canvas.getContext('webgl', { antialias: false, alpha: false, powerPreference: 'high-performance' });
    if (!gl) { canvas.remove(); return; }

    const vert = 'attribute vec2 p; void main(){ gl_Position = vec4(p, 0.0, 1.0); }';
    const frag = `
        #ifdef GL_FRAGMENT_PRECISION_HIGH
        precision highp float;
        #else
        precision mediump float;
        #endif
        uniform vec2 uRes;
        uniform float uTime;      /* aliran sutera */
        uniform float uClock;     /* masa sebenar, untuk bebola dan bijian */
        uniform vec2 uMouse;
        uniform float uScroll;
        uniform vec4 uPointer;    /* xy dalam uv, z = sentuhan, w = jejari */
        uniform vec2 uDrag;
        uniform vec4 uWaves[4];   /* riak klik: xy, jejari, kekuatan */
        uniform float uFold;
        uniform float uPresence;
        uniform vec2 uLight;

        const float SCALE = 0.95;
        const float WAVE = 1.0;
        const float RIPPLE = 0.35;
        const float DEPTH = 0.42;
        const float SHEEN = 0.55;
        const float GLOW = 0.35;

        float hash(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
        float vnoise(vec2 p) {
            vec2 i = floor(p), f = fract(p);
            vec2 u = f * f * (3.0 - 2.0 * f);
            return mix(mix(hash(i), hash(i + vec2(1.0, 0.0)), u.x),
                       mix(hash(i + vec2(0.0, 1.0)), hash(i + vec2(1.0, 1.0)), u.x), u.y);
        }

        vec2 bend(vec2 uv) {
            vec2 aspect = vec2(uRes.x / uRes.y, 1.0);
            vec2 off = (uv - uPointer.xy) * aspect;
            float touch = uPointer.z * exp(-dot(off, off) / (uPointer.w * uPointer.w));
            uv -= uDrag * touch;
            for (int i = 0; i < 4; i++) {
                vec4 w = uWaves[i];
                if (w.w <= 0.0) continue;
                vec2 q = (uv - w.xy) * aspect;
                float dist = length(q);
                float front = dist - w.z;
                float ring = exp(-front * front * 60.0) * w.w;
                uv += q / max(dist, 0.0001) / aspect * ring * 0.034 * sin(front * 34.0);
            }
            return uv;
        }

        float silk(vec2 uv) {
            vec2 tex = uv * SCALE * SCALE;
            float t = uTime;
            tex.y += 0.03 * WAVE * sin(8.0 * tex.x - t);
            return 0.6 + 0.4 * uFold * sin(5.0 * (tex.x + tex.y + cos(3.0 * tex.x + 5.0 * tex.y) + 0.02 * t)
                   + RIPPLE * sin(20.0 * (tex.x + tex.y - 0.1 * t)));
        }

        /* Warna kain pada satu titik uv */
        vec3 cloth(vec2 coord) {
            float pattern = silk(coord);
            float n = clamp((pattern - 0.2) / 0.8, 0.0, 1.0);
            vec2 st = vec2(1.0 / uRes.y);
            float gx = silk(coord + vec2(st.x * 2.0, 0.0)) - pattern;
            float gy = silk(coord + vec2(0.0, st.y * 2.0)) - pattern;
            vec3 nrm = normalize(vec3(-gx * 13.0, -gy * 13.0, 1.0));
            vec3 L = normalize(vec3(uLight, 0.85));
            float relief = 1.0 + (dot(nrm, L) - L.z) * 1.8 * DEPTH;
            float gloss = pow(max(dot(nrm, normalize(L + vec3(0.0, 0.0, 1.0))), 0.0), 48.0) * smoothstep(0.25, 0.85, n);
            float shine = (gloss * 0.85 + pow(n, 5.0) * 0.4) * SHEEN;

            /* Palet monopo: lipatan bertukar antara hijau sage dan coklat keemasan */
            vec3 sage = vec3(0.40, 0.47, 0.35);
            vec3 tan  = vec3(0.80, 0.60, 0.37);
            vec3 moss = vec3(0.03, 0.04, 0.03);
            float pick = smoothstep(0.32, 0.68, vnoise(coord * vec2(2.4, 2.8) + vec2(uTime * 0.035, -uTime * 0.02)));
            vec3 crest = mix(sage, tan, pick);
            vec3 tone = mix(moss, crest, smoothstep(0.12, 0.75, n));

            float floorV = mix(0.2, 0.03, DEPTH);
            float shade = floorV + (1.0 - floorV) * pow(n, 1.0 + 1.4 * DEPTH);
            vec3 lit = tone * shade * relief;
            vec3 tint = mix(crest, vec3(1.0, 0.92, 0.8), 0.45);
            lit += tint * (shine + pow(n, 6.0) * GLOW * 0.55) * 0.55;
            return clamp(lit * 1.3, 0.0, 1.0);
        }

        vec2 toUv(vec2 p) { return vec2(p.x * uRes.y / uRes.x + 0.5, p.y + 0.5); }

        void main() {
            vec2 uv = gl_FragCoord.xy / uRes;
            vec2 p = (gl_FragCoord.xy - 0.5 * uRes) / uRes.y;
            vec3 col = cloth(bend(uv));

            /* Bebola kaca: besar, hanyut perlahan dan ikut tetikus */
            float asp = uRes.x / uRes.y;
            vec2 c = vec2(min(0.47, asp * 0.5 - 0.2), 0.28);
            c += vec2(sin(uClock * 0.13) * 0.07 + sin(uClock * 0.31) * 0.02, cos(uClock * 0.11) * 0.05 + sin(uClock * 0.23) * 0.015);
            c += uMouse * vec2(0.12, 0.09);
            c.y += uScroll * 0.45;
            float R = 0.70 + sin(uClock * 0.19) * 0.015;
            vec2 d = p - c;
            float r = length(d);
            if (r < R + 0.01) {
                vec2 n2 = d / R;
                float z = sqrt(max(0.0, 1.0 - dot(n2, n2)));
                float e = pow(1.0 - z, 3.0);
                /* Tengah: imej terbalik; tepi: imej dimampatkan jadi jalur, dengan pecahan warna */
                vec2 base = c - d * 0.55 + vec2(0.18, -0.08);
                vec2 off = n2 * e * 1.6;
                vec3 inner;
                inner.r = cloth(toUv(base + off * 1.05)).r;
                inner.g = cloth(toUv(base + off)).g;
                inner.b = cloth(toUv(base + off * 0.95)).b;
                inner *= 0.7 + 0.4 * e;
                float rl = length(n2);
                inner *= 1.0 - smoothstep(0.80, 0.93, rl) * (1.0 - smoothstep(0.93, 0.985, rl)) * 0.5;
                float spec = pow(max(dot(vec3(n2, z), normalize(vec3(-0.5, 0.6, 0.62))), 0.0), 80.0);
                inner += spec * 0.2;
                col = mix(col, inner, smoothstep(R + 0.004, R - 0.004, r));
            }
            col += smoothstep(0.006, 0.0, abs(r - R)) * vec3(0.45, 0.38, 0.28) * 0.45;

            /* Bawah memudar ke hitam, bijian filem, intro */
            col *= mix(0.2, 1.0, smoothstep(0.0, 0.4, uv.y));
            /* Bijian halus setiap piksel, juga menghilangkan jalur warna (banding) */
            vec2 gp = floor(gl_FragCoord.xy / 1.6);
            float g1 = hash(gp + fract(uClock * 7.0) * 91.0);
            float g2 = hash(gp * 1.37 + fract(uClock * 5.0) * 53.0);
            col += (g1 + g2 - 1.0) * 0.1;
            col *= uPresence;
            gl_FragColor = vec4(col, 1.0);
        }`;

    function compile(type, src) {
        const s = gl.createShader(type);
        gl.shaderSource(s, src);
        gl.compileShader(s);
        if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) { console.warn(gl.getShaderInfoLog(s)); return null; }
        return s;
    }
    const vs = compile(gl.VERTEX_SHADER, vert), fs = compile(gl.FRAGMENT_SHADER, frag);
    if (!vs || !fs) { canvas.remove(); return; }
    const prog = gl.createProgram();
    gl.attachShader(prog, vs); gl.attachShader(prog, fs); gl.linkProgram(prog);
    if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) { canvas.remove(); return; }
    gl.useProgram(prog);

    gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
    const loc = gl.getAttribLocation(prog, 'p');
    gl.enableVertexAttribArray(loc);
    gl.vertexAttribPointer(loc, 2, gl.FLOAT, false, 0, 0);

    const U = {};
    ['uRes', 'uTime', 'uClock', 'uMouse', 'uScroll', 'uPointer', 'uDrag', 'uWaves', 'uFold', 'uPresence', 'uLight']
        .forEach(n => { U[n] = gl.getUniformLocation(prog, n); });

    const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
    const SPEED = 4;
    const INTRO = 2.2, RUSH = 1.6, WAVE_LIFE = 1.6;
    const LIGHT = [-0.55, 0.7], TILT = Math.hypot(LIGHT[0], LIGHT[1]);
    const ease = t => t * t * t * (t * (t * 6 - 15) + 10);
    const clamp = (v, a, b) => Math.min(b, Math.max(a, v));

    const pointer = { x: 0, y: 0, inside: false };
    const st = { flow: 0, intro: reduce ? 1 : 0, touch: 0, x: 0, y: 0, dx: 0, dy: 0, lx: LIGHT[0], ly: LIGHT[1], mx: 0, my: 0 };
    const waves = [], waveData = new Float32Array(16);
    let visible = true, last = 0, clock = 30;
    const view = { w: 1, h: 1 };

    function resize() {
        const rect = canvas.getBoundingClientRect();
        view.w = Math.max(1, rect.width); view.h = Math.max(1, rect.height);
        const dpr = Math.min(window.devicePixelRatio || 1, 1.5);
        canvas.width = Math.max(1, Math.floor(view.w * dpr));
        canvas.height = Math.max(1, Math.floor(view.h * dpr));
        gl.viewport(0, 0, canvas.width, canvas.height);
        if (reduce) render();
    }

    function render() {
        const unfold = ease(st.intro);
        waveData.fill(0);
        waves.slice(-4).forEach((w, i) => waveData.set([w.x, w.y, w.age * 0.6, Math.exp(-w.age / (WAVE_LIFE * 0.45))], i * 4));
        gl.uniform2f(U.uRes, canvas.width, canvas.height);
        gl.uniform1f(U.uTime, st.flow - RUSH * (1 - unfold));
        gl.uniform1f(U.uClock, clock);
        gl.uniform2f(U.uMouse, st.mx, st.my);
        gl.uniform1f(U.uScroll, Math.min(1, window.scrollY / (view.h || 1)));
        gl.uniform4f(U.uPointer, st.x / view.w, 1 - st.y / view.h, st.touch, 0.32);
        gl.uniform2f(U.uDrag, st.dx, st.dy);
        gl.uniform4fv(U.uWaves, waveData);
        gl.uniform1f(U.uFold, 0.25 + 0.75 * unfold);
        gl.uniform1f(U.uPresence, 1 - Math.pow(1 - st.intro, 3));
        gl.uniform2f(U.uLight, st.lx, st.ly);
        gl.drawArrays(gl.TRIANGLES, 0, 3);
    }

    function frame(now) {
        requestAnimationFrame(frame);
        if (!visible || document.hidden) { last = 0; return; }
        const dt = last ? Math.min(0.05, (now - last) / 1000) : 1 / 60;
        last = now;
        clock += dt;
        st.flow += dt * 0.1 * SPEED;
        if (st.intro < 1) st.intro = Math.min(1, st.intro + dt / INTRO);

        const engaged = pointer.inside;
        if (engaged && st.touch < 0.01) { st.x = pointer.x; st.y = pointer.y; }
        const follow = 1 - Math.exp(-dt * 10);
        const px = st.x, py = st.y;
        st.x += (pointer.x - st.x) * follow;
        st.y += (pointer.y - st.y) * follow;
        const vx = (st.x - px) / Math.max(dt, 0.001) / view.h, vy = (st.y - py) / Math.max(dt, 0.001) / view.h;
        const db = 1 - Math.exp(-dt * 4);
        st.dx += (clamp(vx * 0.03, -0.06, 0.06) - st.dx) * db;
        st.dy += (clamp(-vy * 0.03, -0.06, 0.06) - st.dy) * db;
        st.touch += ((engaged ? 1 : 0) - st.touch) * (1 - Math.exp(-dt * (engaged ? 3.5 : 1.4)));

        /* Cahaya berpusing ikut kursor */
        let gx = LIGHT[0], gy = LIGHT[1];
        if (engaged) {
            const ax = (pointer.x / view.w - 0.5) * (view.w / view.h), ay = 0.5 - pointer.y / view.h;
            const reach = Math.hypot(ax, ay);
            if (reach > 0.04) { gx = ax / reach * TILT; gy = ay / reach * TILT; } else { gx = st.lx; gy = st.ly; }
        }
        const lf = 1 - Math.exp(-dt * 3);
        st.lx += (gx - st.lx) * lf; st.ly += (gy - st.ly) * lf;

        /* Bebola kaca ikut tetikus perlahan */
        const tmx = engaged ? pointer.x / view.w - 0.5 : 0, tmy = engaged ? 0.5 - pointer.y / view.h : 0;
        st.mx += (tmx - st.mx) * 0.035; st.my += (tmy - st.my) * 0.035;

        for (let i = waves.length - 1; i >= 0; i--) { waves[i].age += dt; if (waves[i].age > WAVE_LIFE * 2.5) waves.splice(i, 1); }
        render();
    }

    function locate(e) {
        const r = canvas.getBoundingClientRect();
        const x = e.clientX - r.left, y = e.clientY - r.top;
        return { x, y, inside: x >= 0 && y >= 0 && x <= r.width && y <= r.height };
    }
    addEventListener('pointermove', e => { const q = locate(e); pointer.x = q.x; pointer.y = q.y; pointer.inside = q.inside; }, { passive: true });
    addEventListener('pointerdown', e => {
        if (reduce) return;
        const q = locate(e);
        if (!q.inside) return;
        waves.push({ x: q.x / view.w, y: 1 - q.y / view.h, age: 0 });
        if (waves.length > 4) waves.shift();
    }, { passive: true });
    document.documentElement.addEventListener('pointerleave', () => { pointer.inside = false; });
    addEventListener('resize', resize);
    new IntersectionObserver(([e]) => { visible = e.isIntersecting; }).observe(canvas);

    resize();
    if (reduce) { st.flow = 3; render(); }
    else requestAnimationFrame(frame);
    requestAnimationFrame(() => canvas.classList.add('is-ready'));
})();
