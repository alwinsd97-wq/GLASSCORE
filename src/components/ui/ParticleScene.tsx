import { Canvas, useFrame, useThree } from '@react-three/fiber';
import { AdditiveBlending, Vector2, Vector3, InterleavedBuffer, InterleavedBufferAttribute } from 'three';
import { useEffect, useMemo, useRef } from 'react';
import { geometry } from './field';

const vertexShader = `
uniform float pixelRatio;
attribute vec2 dotStyle;
uniform vec2 resolution, center, pointer, destination;
uniform float radius, clock, gather, pull;
varying float intensity;

void main(){
  vec3 p = position;
  float phase = clock * .45 + p.x * 3. + p.y * 5.;
  p.xy += vec2(sin(phase), cos(phase * .72)) * .018;
  p.y += .052 * sin(p.x * 2. + clock * .4) * abs(p.z);
  float spin = .19 * sin(clock * .24);
  if (abs(p.z) < 1.1) p.x = cos(spin)*p.x + sin(spin)*p.z;
  vec2 pos = center + vec2(p.x, -p.y) * radius;
  vec2 diff = pointer - pos;
  float influence = exp(-dot(diff,diff) / (radius * radius * .55)) * pull;
  pos += diff * influence * .61;
  float t = smoothstep(0.,1., clamp(gather*1.35 - .35 * fract(position.x*33.2), 0.,1.));
  pos = mix(pos, destination, t);
  float twinkle = .86 + .14 * sin(clock * 1.5 + p.x * 47. + p.y * 73.);
  intensity = dotStyle.y * (twinkle + influence*.45) * (1. - .98*t);
  float diameter = dotStyle.x * clamp(radius / 119., .72, 1.45);
  gl_PointSize = diameter * pixelRatio;
  gl_Position = vec4(pos / resolution * vec2(2.,-2.) + vec2(-1.,1.),0.,1.);

}`;
const fragmentShader = `
uniform vec3 tint;
varying float intensity;

void main(){
  float falloff = 1. - smoothstep(.05,.5,length(gl_PointCoord - .5));
  gl_FragColor = vec4(tint, intensity * falloff * 1.45);
}`;

type Props = {
  points: Float32Array; accent: string; gathering: boolean;
  host: HTMLElement; active: boolean; onFailure: () => void;
};

function attribute(buffer: InterleavedBuffer, size: number, offset: number) {
  return new InterleavedBufferAttribute(buffer, size, offset);
}

function Stream({ points, accent, gathering, host, active, onFailure }: Props) {
  const { gl, size, invalidate } = useThree();
  // Resume the demand-driven loop after leaving search or scrolling back into view.
  useEffect(() => { if (active) invalidate(); }, [gathering, active, invalidate]);
  const target = useRef(new Vector2());
  const hovering = useRef(false);
  const attributes = useMemo(() => {
    const data = new InterleavedBuffer(points, 5);
    return { origin: attribute(data, 3, 0), dotStyle: attribute(data, 2, 3) };
  }, [points]);
  const uniforms = useMemo(() => ({
    pixelRatio: { value: gl.getPixelRatio() }, resolution: { value: new Vector2() }, center: { value: new Vector2() },
    radius: { value: 0 }, pointer: { value: new Vector2() }, pull: { value: 0 },
    tint: { value: new Vector3() }, clock: { value: 0 }, gather: { value: 0 },
    destination: { value: new Vector2() },
  }), []);
  useEffect(() => {
    const { width, height } = size;
    const { x, y, radius } = geometry(width, height);
    uniforms.pixelRatio.value = gl.getPixelRatio();
    uniforms.resolution.value.set(width, height);
    uniforms.center.value.set(x, y);
    uniforms.radius.value = radius;
    const rgb = parseInt(accent.slice(1), 16);
    uniforms.tint.value.set((rgb >> 16) / 255 + .075, ((rgb >> 8) & 255) / 255, (rgb & 255) / 255);
    const field = document.querySelector('.studio-palette-header')?.getBoundingClientRect();
    const bounds = host.getBoundingClientRect();
    uniforms.destination.value.set(field ? field.left + field.width/2 - bounds.left : width/2,
      field ? field.top + field.height/2 - bounds.top : 0);
  }, [gl, size, accent, uniforms, host, gathering]);

  useEffect(() => {
    const hero = host.parentElement;
    const move = (event: PointerEvent) => {
      const bounds = host.getBoundingClientRect();
      target.current.set(event.clientX - bounds.left, event.clientY - bounds.top);
      hovering.current = event.pointerType === 'mouse';
    };
    const leave = () => { hovering.current = false; };
    const canvas = gl.domElement;
    hero?.addEventListener('pointermove', move);
    hero?.addEventListener('pointerleave', leave);
    canvas.addEventListener('webglcontextlost', onFailure);
    return () => {
      hero?.removeEventListener('pointermove', move);
      hero?.removeEventListener('pointerleave', leave);
      canvas.removeEventListener('webglcontextlost', onFailure);
    };
  }, [host, gl, onFailure]);

  useFrame((state, dt) => {
    const step = Math.min(dt, .12);
    uniforms.clock.value += step * (gathering ? 6 : 1);
    uniforms.pointer.value.lerp(target.current, 1 - Math.exp(-step * 13));
    uniforms.pull.value += (Number(hovering.current) - uniforms.pull.value) * (1 - Math.exp(-step * 7));
    uniforms.gather.value = Math.max(0, Math.min(1, uniforms.gather.value + step * (gathering ? 1.85 : -2.2)));
    if (!gl.domElement.dataset.webgl) gl.domElement.dataset.webgl = "ready";
    if (active && uniforms.gather.value < 1) state.invalidate();
  });
  // Native point sprites keep each dot to one vertex, including on software WebGL.
  return <points frustumCulled={false}>
    <bufferGeometry attributes-position={attributes.origin} attributes-dotStyle={attributes.dotStyle}/>
    <shaderMaterial uniforms={uniforms} vertexShader={vertexShader} fragmentShader={fragmentShader}
      transparent depthWrite={false} depthTest={false} blending={AdditiveBlending}/>
  </points>;
}

export default function ParticleScene(props: Props) {
  return <Canvas frameloop="demand" dpr={[1, 1.5]} gl={{ alpha: true, antialias: false, powerPreference: 'low-power' }}
    fallback={null}>
    <Stream {...props}/>
  </Canvas>;
}
