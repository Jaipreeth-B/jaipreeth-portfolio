import * as THREE from 'three'
import { softwareSkills } from '../data/software'
import { cutGLSL } from '../game/island/materials'
import { uniforms as shared } from '../game/island/world'
import { bays, bell, calendar, COUNT, envelope, field, hourglass, matrix, orbs, rack, stairs } from './formations'

/** Requests per second at the peak of the CalenAI load test. */
export const RATE = 179.6

const builders = [field, calendar, hourglass, matrix, bays, bell, rack, stairs, () => orbs(softwareSkills.map((s) => s.items.length)), envelope]
export const LAST = builders.length - 1

const pick = builders.map((_, i) => (i === LAST ? `return a${i};` : `if (k == ${i}) return a${i};`)).join('\n    ')

const vertexShader = /* glsl */ `
  attribute vec4 ${builders.map((_, i) => `a${i}`).join(', ')};
  attribute vec2 aSeed; // order, random
  uniform float uStage, uTime, uServed, uRadius, uPx, uCalm, uShadow, uFloor;
  uniform vec2 uPointer;
  varying float vAccent, vDepth;

  vec4 formation(int k) {
    ${pick}
  }

  // Resolves motion. Returns position, and accent in w.
  vec4 pose(vec4 f) {
    float motion = floor(f.w);
    float accent = fract(f.w) / .99;
    vec3 p = f.xyz;
    if (motion == 1.) {
      float t = fract(aSeed.y + uTime * .55);
      p.y = .15 - t * t * 1.9;
      p.xz *= 1. + t;
    } else if (motion == 2.) {
      // One beat every 1.65 units, travelling left to right.
      float x = fract((p.x - uTime * 1.5) / 1.65) - .5;
      p.y += .62 * exp(-pow(x * 26., 2.)) - .24 * exp(-pow((x - .07) * 30., 2.)) + .1 * exp(-pow((x + .2) * 14., 2.));
    } else if (motion == 3.) {
      float wave = sin(p.x * .9 + uTime * .5) * .27 + sin(p.z * 1.3 - uTime * .38 + p.x * .4) * .2;
      float served = step(aSeed.x, uServed);
      float fresh = served * exp(-(uServed - aSeed.x) * 90.);
      float near = exp(-dot(p.xz - uPointer, p.xz - uPointer) * 1.1);
      p.y += wave + fresh * .9 + near * .5;
      accent = max(served, near);
    } else if (motion == 4.) {
      float a = uTime * .22;
      p.xz = mat2(cos(a), sin(a), -sin(a), cos(a)) * p.xz;
      p.y += sin(a * 2. + atan(p.z, p.x)) * .22;
    }
    return vec4(p, accent);
  }

  void main() {
    int k = int(floor(uStage));
    float t = fract(uStage);
    // Beads leave at different times, so shapes pour into each other.
    float lag = aSeed.y * .45;
    float e = smoothstep(lag, lag + .55, t);
    vec4 p = pose(formation(k));
    if (t > 0.) p = mix(p, pose(formation(min(k + 1, ${LAST}))), e);
    float mid = e * (1. - e) * 4. * (1. - uCalm);
    float ang = aSeed.y * 40.;
    p.xyz += vec3(cos(ang), sin(ang * 1.7), sin(ang)) * mid * (.35 + aSeed.y * .7);

    if (uShadow > .5) {
      float h = max(p.y - uFloor, 0.);
      p.xyz = vec3(p.x + h * .32, uFloor, p.z - h * .22);
    }
    vec4 mv = modelViewMatrix * vec4(p.xyz, 1.);
    vAccent = p.w;
    vDepth = -mv.z;
    float r = uRadius * (uShadow > .5 ? 1.5 : 1. + .18 * step(.9, vAccent)) * length(modelMatrix[0].xyz);
    gl_PointSize = max(1.5, 2. * r * uPx / -mv.z);
    gl_Position = projectionMatrix * mv;
  }`

const fragmentShader = /* glsl */ `
  ${cutGLSL}
  uniform float uShadow;
  uniform vec2 uFog;
  varying float vAccent, vDepth;
  void main() {
    cutAway(-1.);
    vec2 p = gl_PointCoord * 2. - 1.;
    float r2 = dot(p, p);
    float alpha = 1. - smoothstep(.72, 1., r2);
    if (alpha < .04) discard;
    float fog = smoothstep(uFog.x, uFog.y, vDepth);
    if (uShadow > .5) {
      gl_FragColor = vec4(mix(vec3(.895, .905, .95), vec3(1.), fog), alpha);
      return;
    }
    // Each point is shaded as a small sphere, lit from the upper left.
    vec3 n = vec3(p.x, -p.y, sqrt(max(0., 1. - r2)));
    vec3 l = normalize(vec3(-.5, .75, .6));
    float diffuse = max(0., dot(n, l));
    float shine = pow(max(0., dot(reflect(-l, n), vec3(0., 0., 1.))), 22.);
    vec3 base = mix(vec3(.80, .825, .90), vec3(.125, .215, .93), vAccent);
    vec3 dark = mix(vec3(.47, .50, .64), vec3(.03, .06, .42), vAccent);
    vec3 col = mix(dark, base * 1.06, smoothstep(.0, .75, diffuse)) + shine * .55;
    gl_FragColor = vec4(mix(col, vec3(1.), fog * .8), alpha);
  }`

export function buildBeads() {
  const g = new THREE.BufferGeometry()
  builders.forEach((f, i) => g.setAttribute(`a${i}`, new THREE.BufferAttribute(f(), 4)))
  const seed = new Float32Array(COUNT * 2)
  for (let i = 0; i < COUNT; i++) {
    seed[i * 2] = i / COUNT
    seed[i * 2 + 1] = Math.abs(Math.sin(i * 12.9898) * 43758.5453) % 1
  }
  g.setAttribute('aSeed', new THREE.BufferAttribute(seed, 2))
  // three needs a position attribute to know how many points to draw.
  g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(COUNT * 3), 3))

  const uniforms = {
    uCut: shared.uCut,
    uRes: shared.uRes,
    uStage: { value: 0 },
    uTime: { value: 0 },
    uServed: { value: 0 },
    uRadius: { value: 0.034 },
    uPx: { value: 1000 },
    uCalm: { value: 0 },
    uFloor: { value: -2.7 },
    uPointer: { value: new THREE.Vector2(99, 99) },
    uFog: { value: new THREE.Vector2(13, 21) },
  }
  const material = (shadow: number) =>
    new THREE.ShaderMaterial({
      vertexShader,
      fragmentShader,
      alphaToCoverage: true,
      uniforms: { ...uniforms, uShadow: { value: shadow } },
    })
  return { geometry: g, beads: material(0), shadow: material(1), uniforms }
}
