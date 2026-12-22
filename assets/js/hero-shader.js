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
        float fbm(vec2 p) {
            float v = 0.0, a = 0.5;
            mat2 r = mat2(0.8, 0.6, -0.6, 0.8);
            for (int i = 0; i < 4; i++) { v += a * noise(p); p = r * p * 2.0; a *= 0.5; }
            return v;
        }

        /* Latar cecair: frekuensi rendah supaya nampak kabur dan lembut */
        vec3 liquid(vec2 p, float t) {
            vec2 q = vec2(fbm(p * 0.8 + vec2(0.0, t)), fbm(p * 0.8 + vec2(4.3, 1.7) - t * 0.8));
            vec2 w = vec2(fbm(p * 0.9 + 2.4 * q + vec2(1.7, 9.2) + t * 0.6), fbm(p * 0.9 + 2.4 * q + vec2(8.3, 2.8) - t * 0.5));
            float f = fbm(p * 0.7 + 2.6 * w);

            vec3 black = vec3(0.012, 0.013, 0.011);
            vec3 moss  = vec3(0.24, 0.29, 0.21);
            vec3 sage  = vec3(0.47, 0.55, 0.40);
            vec3 amber = vec3(0.80, 0.58, 0.30);

            vec3 c = mix(black, moss, smoothstep(0.25, 0.55, f));
            c = mix(c, sage, smoothstep(0.5, 0.72, f) * 0.8);
            c = mix(c, amber, smoothstep(0.52, 0.8, w.x * 0.9 + f * 0.35) * 0.95);
            c = mix(c, black, smoothstep(0.55, 0.85, q.y) * 0.9);
            return c;
        }

        void main() {
            vec2 uv = gl_FragCoord.xy / uRes;
            vec2 p = (gl_FragCoord.xy - 0.5 * uRes) / uRes.y;
            float t = uTime * 0.035;
            vec2 pm = p + uMouse * 0.06;

            vec3 col = liquid(pm, t);

            /* Bebola kaca */
            vec2 c = vec2(0.42 * uRes.x / uRes.y - 0.1, 0.22) + uMouse * 0.04 + vec2(sin(uTime * 0.21), cos(uTime * 0.17)) * 0.02;
            c.y += uScroll * 0.35;
            float R = 0.72;
            vec2 d = p - c;
            float r = length(d);
            if (r < R) {
                vec2 n2 = d / R;
                float z = sqrt(max(0.0, 1.0 - dot(n2, n2)));
                vec3 n = vec3(n2, z);
                vec2 refr = pm - n2 * (1.0 - z) * 0.55 + vec2(0.15, -0.05);
                vec3 inner = liquid(refr * 1.15, t + 0.4) * 1.12;
                float fres = pow(1.0 - z, 3.0);
                inner = mix(inner, vec3(0.95, 0.78, 0.48), fres * 0.55);
                float spec = pow(max(dot(n, normalize(vec3(-0.45, 0.55, 0.75))), 0.0), 60.0);
                inner += spec * 0.35;
                inner *= 0.92 + 0.08 * z;
                col = mix(col, inner, smoothstep(R, R - 0.006, r));
            }
            col += smoothstep(0.012, 0.0, abs(r - R)) * vec3(0.55, 0.45, 0.3) * 0.35;

            /* Bawah memudar ke hitam, bijian filem */
            col *= mix(0.25, 1.0, smoothstep(0.0, 0.45, uv.y));
            col *= 0.9;
            col += (hash(gl_FragCoord.xy + fract(uTime) * 91.0) - 0.5) * 0.075;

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
