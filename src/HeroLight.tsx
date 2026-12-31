import { useEffect, useRef } from 'react';

const vertexSource = `
attribute vec2 aPosition;
void main() { gl_Position = vec4(aPosition, 0., 1.); }
`;
const fragmentSource = `
precision mediump float;
uniform vec2 uResolution;
uniform vec2 uPointer;
uniform vec3 uAccent;
uniform float uReveal;
mat2 turn(float a) { float c = cos(a), s = sin(a); return mat2(c, -s, s, c); }
float glow(float x, float width) { return exp(-abs(x) / width); }
void main() {
  vec2 uv = (gl_FragCoord.xy - .5 * uResolution) / uResolution.y;
  vec2 shift = (uPointer - .5) * .14;
  vec2 p = turn(-.48) * (uv - shift);
  float r = length(p * vec2(.88, 1.22));
  float bend = p.y + .18 * sin(p.x * 3.7 + uReveal * .45);
  float ribbon = glow(bend - .13, .035) * exp(-abs(p.x) * 2.7);
  float rim = glow(r - .55, .016) * (.4 + .6 * smoothstep(-.3, .8, p.x));
  float rim2 = glow(r - .72, .011) * .32;
  float bloom = exp(-dot(p - vec2(.09, .02), p - vec2(.09, .02)) * 4.) * .35;
  float highlight = exp(-dot(p - vec2(.32, .22), p - vec2(.32, .22)) * 20.) * .42;
  float light = clamp(bloom + rim * .64 + rim2 + ribbon * .6 + highlight, 0., 1.);
  vec3 color = mix(uAccent, vec3(.97), clamp(ribbon * .25 + highlight * .55, 0., .65));
  float enter = smoothstep(0., .55, uReveal);
  vec2 ndc = gl_FragCoord.xy / uResolution;
  float edge = smoothstep(0., .24, ndc.x) * smoothstep(0., .12, ndc.y) * (1. - smoothstep(.87, 1., ndc.y));
  float alpha = light * enter * edge * .64;
  // Canvas compositing expects premultiplied colors; maintain the transparent
  // light field rather than filling the entire hero with a flat color.
  gl_FragColor = vec4(color * alpha, alpha);
}
`;

function compile(gl: WebGLRenderingContext, type: number, source: string) {
  const shader = gl.createShader(type);
  if (!shader) return null;
  gl.shaderSource(shader, source);
  gl.compileShader(shader);
  if (gl.getShaderParameter(shader, gl.COMPILE_STATUS)) return shader;
  gl.deleteShader(shader);
  return null;
}

// A low-cost, on-demand WebGL light field. CSS glass plates are the permanent
// fallback; no asset downloads, 3D framework, continuous loop or native GPU requirement.
export function HeroLight({ enabled, accent }: { enabled: boolean; accent: string }) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas || !enabled) return;
    const media = window.matchMedia('(prefers-reduced-motion: reduce)');
    if (media.matches) return;
    let gl: WebGLRenderingContext | null = null;
    try { gl = canvas.getContext('webgl', { alpha: true, antialias: false, depth: false, stencil: false, powerPreference: 'low-power', preserveDrawingBuffer: false }); } catch { return; }
    if (!gl) return;
    const context = gl;
    const vs = compile(context, context.VERTEX_SHADER, vertexSource);
    const fs = compile(context, context.FRAGMENT_SHADER, fragmentSource);
    const program = context.createProgram();
    const buffer = context.createBuffer();
    if (!vs || !fs || !program || !buffer) {
      if (vs) context.deleteShader(vs); if (fs) context.deleteShader(fs);
      if (program) context.deleteProgram(program); if (buffer) context.deleteBuffer(buffer);
      return;
    }
    context.attachShader(program, vs);
    context.attachShader(program, fs);
    context.linkProgram(program);
    if (!context.getProgramParameter(program, context.LINK_STATUS)) {
      context.deleteProgram(program); context.deleteBuffer(buffer); context.deleteShader(vs); context.deleteShader(fs); return;
    }
    context.useProgram(program);
    context.bindBuffer(context.ARRAY_BUFFER, buffer);
    context.bufferData(context.ARRAY_BUFFER, new Float32Array([-1,-1, 1,-1, -1,1, -1,1, 1,-1, 1,1]), context.STATIC_DRAW);
    const position = context.getAttribLocation(program, 'aPosition');
    context.enableVertexAttribArray(position);
    context.vertexAttribPointer(position, 2, context.FLOAT, false, 0, 0);
    const resolution = context.getUniformLocation(program, 'uResolution');
    const pointer = context.getUniformLocation(program, 'uPointer');
    const reveal = context.getUniformLocation(program, 'uReveal');
    const tint = context.getUniformLocation(program, 'uAccent');
    const hex = /^#[0-9a-f]{6}$/i.test(accent) ? accent : '#b69cff';
    context.uniform3f(tint, parseInt(hex.slice(1,3),16)/255, parseInt(hex.slice(3,5),16)/255, parseInt(hex.slice(5,7),16)/255);
    let visible = true, stopped = false, frame = 0, lastFrame = -100;
    const start = performance.now();
    let targetX = .5, targetY = .5, currentX = .5, currentY = .5;
    const hero = canvas.closest('.studio-hero');
    const request = () => { if (!frame && !stopped && visible && !document.hidden && !media.matches) frame = requestAnimationFrame(draw); };
    const resize = () => {
      const rect = canvas.getBoundingClientRect();
      // At most 640 x ~400 pixels, independent of Retina scaling.
      const scale = Math.min(1, 640 / Math.max(rect.width, 1), 400 / Math.max(rect.height, 1));
      canvas.width = Math.max(1, Math.round(rect.width * scale));
      canvas.height = Math.max(1, Math.round(rect.height * scale));
      context.viewport(0, 0, canvas.width, canvas.height);
      context.uniform2f(resolution, canvas.width, canvas.height);
      request();
    };
    function draw(time: number) {
      frame = 0;
      if (stopped || !visible || document.hidden || media.matches) return;
      if (time - lastFrame < 42) { request(); return; }
      lastFrame = time;
      currentX += (targetX - currentX) * .2; currentY += (targetY - currentY) * .2;
      const elapsed = Math.min(1, (time - start) / 850);
      context.uniform2f(pointer, currentX, currentY);
      context.uniform1f(reveal, Math.max(0, elapsed));
      context.drawArrays(context.TRIANGLES, 0, 6);
      canvas!.dataset.webgl = 'ready';
      if (elapsed < 1 || Math.abs(targetX-currentX)+Math.abs(targetY-currentY) > .008) request();
    }
    const move = (event: Event) => {
      const e = event as PointerEvent, rect = hero?.getBoundingClientRect();
      if (!rect || e.pointerType === 'touch') return;
      targetX = Math.max(0, Math.min(1, (e.clientX-rect.left)/rect.width));
      targetY = 1-Math.max(0, Math.min(1, (e.clientY-rect.top)/rect.height));
      request();
    };
    const leave = () => { targetX = .5; targetY = .5; request(); };
    const suspend = () => { if (document.hidden || media.matches) { cancelAnimationFrame(frame); frame = 0; if (media.matches) delete canvas.dataset.webgl; } else request(); };
    const lost = (event: Event) => { event.preventDefault(); stopped = true; cancelAnimationFrame(frame); frame = 0; delete canvas.dataset.webgl; };
    const io = typeof IntersectionObserver !== 'undefined' ? new IntersectionObserver(([entry]) => {
      visible = entry.isIntersecting;
      if (visible) request(); else { cancelAnimationFrame(frame); frame = 0; }
    }, { threshold: 0.05 }) : null;
    io?.observe(canvas);
    const ro = typeof ResizeObserver !== 'undefined' ? new ResizeObserver(resize) : null;
    ro?.observe(canvas);
    hero?.addEventListener('pointermove', move, { passive: true });
    hero?.addEventListener('pointerleave', leave);
    document.addEventListener('visibilitychange', suspend);
    media.addEventListener('change', suspend);
    canvas.addEventListener('webglcontextlost', lost);
    resize();
    return () => {
      stopped = true; cancelAnimationFrame(frame);
      io?.disconnect(); ro?.disconnect();
      hero?.removeEventListener('pointermove', move); hero?.removeEventListener('pointerleave', leave);
      document.removeEventListener('visibilitychange', suspend); media.removeEventListener('change', suspend);
      canvas.removeEventListener('webglcontextlost', lost);
      delete canvas.dataset.webgl;
      context.deleteBuffer(buffer); context.deleteProgram(program); context.deleteShader(vs); context.deleteShader(fs);
    };
  }, [enabled, accent]);
  return enabled ? <canvas ref={canvasRef} className="studio-webgl" aria-hidden="true" data-renderer="webgl" /> : null;
}
