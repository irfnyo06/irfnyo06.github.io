/* Hero: cecair kabur (hijau gelap, amber, hitam) dengan bebola kaca yang membiaskan latar. WebGL tulen. */
(function () {
    const canvas = document.querySelector('.hero__canvas');
    if (!canvas) return;
    const gl = canvas.getContext('webgl', { antialias: false, alpha: false, powerPreference: 'low-power' });
    if (!gl) { canvas.remove(); return; }

    const vert = 'attribute vec2 p; void main(){ gl_Position = vec4(p, 0.0, 1.0); }';
    const frag = `
        #ifdef GL_FRAGMENT_PRECISION_HIGH
        precision highp float;
        #else
        precision mediump float;
        #endif
        uniform vec2 uRes;
        uniform float uTime;
        uniform vec2 uMouse;
        uniform float uScroll;

        float hash(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
        float noise(vec2 p) {
            vec2 i = floor(p), f = fract(p);
            vec2 u = f * f * (3.0 - 2.0 * f);
            return mix(mix(hash(i), hash(i + vec2(1.0, 0.0)), u.x),
                       mix(hash(i + vec2(0.0, 1.0)), hash(i + vec2(1.0, 1.0)), u.x), u.y);
        }
        float soft(vec2 p) {
            float v = 0.0, a = 0.55;
            mat2 r = mat2(0.8, 0.6, -0.6, 0.8);
            for (int i = 0; i < 2; i++) { v += a * noise(p); p = r * p * 2.0; a *= 0.45; }
            return v / 0.8;
        }
        float fbm(vec2 p) {
            float v = 0.0, a = 0.5;
            mat2 r = mat2(0.8, 0.6, -0.6, 0.8);
            for (int i = 0; i < 4; i++) { v += a * noise(p); p = r * p * 2.0; a *= 0.5; }
            return v;
        }

        /* Latar: jalur cahaya bergelombang (hitam, hijau sage, coklat keemasan) */
        vec3 ramp(float v) {
            vec3 k0 = vec3(0.012, 0.013, 0.010);
            vec3 k1 = vec3(0.13, 0.16, 0.11);
            vec3 k2 = vec3(0.40, 0.46, 0.34);
            vec3 k3 = vec3(0.70, 0.55, 0.36);
            vec3 c = mix(k0, k1, smoothstep(0.28, 0.50, v));
            c = mix(c, k2, smoothstep(0.42, 0.66, v));
            c = mix(c, k3, smoothstep(0.62, 0.88, v));
            return c;
        }
        float field(vec2 p, float t) {
            vec2 q = vec2(soft(p * 0.7 + vec2(0.0, t)), soft(p * 0.7 + vec2(5.2, 1.3) - t * 0.7));
            vec2 w = vec2(soft(p * 0.75 + 2.0 * q + vec2(1.7, 9.2) + t * 0.5), soft(p * 0.75 + 2.0 * q + vec2(8.3, 2.8) - t * 0.4));
            float f = soft(p * 0.6 + 2.2 * w);
            return 0.5 + 0.5 * sin(f * 9.0 + p.x * 1.1 - p.y * 0.5 + t * 2.0);
        }
        vec3 liquid(vec2 p, float t) { return ramp(field(p, t)); }

        void main() {
            vec2 uv = gl_FragCoord.xy / uRes;
            vec2 p = (gl_FragCoord.xy - 0.5 * uRes) / uRes.y;
            float t = uTime * 0.045;
            vec2 pm = p + uMouse * 0.05;

            vec3 col = liquid(pm, t);

            /* Bola kaca: besar, hanyut perlahan dan ikut tetikus */
            float asp = uRes.x / uRes.y;
            vec2 c = vec2(min(0.47, asp * 0.5 - 0.2), 0.28);
            c += vec2(sin(uTime * 0.13) * 0.07 + sin(uTime * 0.31) * 0.02, cos(uTime * 0.11) * 0.05 + sin(uTime * 0.23) * 0.015);
            c += uMouse * vec2(0.12, 0.09);
            c.y += uScroll * 0.45;
            float R = 0.70 + sin(uTime * 0.19) * 0.015;
            vec2 d = p - c;
            float r = length(d);
            if (r < R + 0.01) {
                vec2 n2 = d / R;
                float z = sqrt(max(0.0, 1.0 - dot(n2, n2)));
                float e = pow(1.0 - z, 3.0);
                /* Tengah: imej terbalik dan diperbesar; tepi: imej dimampatkan jadi jalur */
                vec2 base = c - d * 0.55 + vec2(0.25, -0.1);
                vec2 off = n2 * e * 1.9;
                vec3 inner;
                inner.r = liquid(base + off * 1.06, t + 0.3).r;
                inner.g = liquid(base + off, t + 0.3).g;
                inner.b = liquid(base + off * 0.94, t + 0.3).b;
                inner *= 0.62 + 0.45 * e;
                /* Gelang gelap tipis di dalam tepi, kemudian kilauan */
                inner *= 1.0 - smoothstep(0.80, 0.93, length(n2)) * (1.0 - smoothstep(0.93, 0.985, length(n2))) * 0.55;
                float spec = pow(max(dot(vec3(n2, z), normalize(vec3(-0.5, 0.6, 0.62))), 0.0), 80.0);
                inner += spec * 0.22;
                col = mix(col, inner, smoothstep(R + 0.004, R - 0.004, r));
            }
            /* Garis tepi halus */
            col += smoothstep(0.006, 0.0, abs(r - R)) * vec3(0.45, 0.38, 0.28) * 0.5;

            /* Bawah memudar ke hitam, bijian filem */
            col *= mix(0.2, 1.0, smoothstep(0.0, 0.4, uv.y));
            col += (hash(gl_FragCoord.xy + fract(uTime) * 91.0) - 0.5) * 0.085;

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

    const U = {
        res: gl.getUniformLocation(prog, 'uRes'),
        time: gl.getUniformLocation(prog, 'uTime'),
        mouse: gl.getUniformLocation(prog, 'uMouse'),
        scroll: gl.getUniformLocation(prog, 'uScroll')
    };

    const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
    const SCALE = 0.5;
    const m = { x: 0, y: 0, tx: 0, ty: 0 };
    let visible = true;

    function resize() {
        const dpr = Math.min(window.devicePixelRatio || 1, 2) * SCALE;
        canvas.width = Math.max(1, Math.floor(canvas.clientWidth * dpr));
        canvas.height = Math.max(1, Math.floor(canvas.clientHeight * dpr));
        gl.viewport(0, 0, canvas.width, canvas.height);
        if (reduce) draw(30);
    }
    function draw(time) {
        m.x += (m.tx - m.x) * 0.035;
        m.y += (m.ty - m.y) * 0.035;
        const s = Math.min(1, window.scrollY / (canvas.clientHeight || 1));
        gl.uniform2f(U.res, canvas.width, canvas.height);
        gl.uniform1f(U.time, time);
        gl.uniform2f(U.mouse, m.x, m.y);
        gl.uniform1f(U.scroll, s);
        gl.drawArrays(gl.TRIANGLES, 0, 3);
    }

    addEventListener('pointermove', e => { m.tx = e.clientX / innerWidth - 0.5; m.ty = 0.5 - e.clientY / innerHeight; });
    addEventListener('resize', resize);
    new IntersectionObserver(([e]) => { visible = e.isIntersecting; }).observe(canvas);

    resize();
    const start = performance.now();
    if (reduce) draw(30);
    else (function loop(now) { if (visible) draw(30 + (now - start) / 1000); requestAnimationFrame(loop); })(start);
    requestAnimationFrame(() => canvas.classList.add('is-ready'));
})();
