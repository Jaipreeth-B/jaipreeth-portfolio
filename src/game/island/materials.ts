import * as THREE from 'three'
import { uniforms } from './world'
import { LIGHT, WORLD } from './terrain'
import { landmarks } from '../../data/games'

/** On the opening screen, each world is only drawn on its own side of the slash. */
export const cutGLSL = /* glsl */ `
  uniform vec4 uCut; // edge at top or left, edge at bottom or right, on, portrait
  uniform vec2 uRes;
  void cutAway(float side) {
    if (uCut.z < .5) return;
    vec2 p = gl_FragCoord.xy / uRes;
    float d = uCut.w > .5 ? p.y - 1. + mix(uCut.x, uCut.y, p.x) : mix(uCut.y, uCut.x, p.y) - p.x;
    if (d * side < 0.) discard;
  }
`

/**
 * Every surface on the island is drawn twice in the same shader: once as a
 * black-and-white manga page (ink, white and halftone), once as cel-shaded
 * colour. A sound pulse decides which of the two you see at each point.
 */
const common = /* glsl */ `
  #define ZONES ${landmarks.length}
  uniform float uTime, uFull, uSky, uFlash, uDpr;
  uniform vec3 uFocus[2];
  uniform vec4 uPulses[6];
  uniform vec3 uZones[ZONES];
  uniform vec3 uPlayer;
  const vec3 LIGHT = vec3(${LIGHT.toArray().map((n) => n.toFixed(4)).join(',')});
  const vec3 INK = vec3(0.075, 0.06, 0.11);
  const vec3 PAPER = vec3(0.985, 0.985, 0.97);
  const vec3 HORIZON = vec3(1.0, 0.66, 0.47);

  float hash21(vec2 p) { p = fract(p * vec2(123.34, 456.21)); p += dot(p, p + 45.32); return fract(p.x * p.y); }
  float vnoise(vec2 p) {
    vec2 i = floor(p), f = fract(p); f = f * f * (3. - 2. * f);
    return mix(mix(hash21(i), hash21(i + vec2(1, 0)), f.x), mix(hash21(i + vec2(0, 1)), hash21(i + 1.), f.x), f.y);
  }

  // x: how much colour is revealed here. y: the bright edge of a pulse.
  vec2 reveal(vec2 p) {
    float wobble = (vnoise(p * 1.4) - .5) * 1.1 + (vnoise(p * 5.) - .5) * .35;
    float m = uFull, edge = 0.;
    for (int i = 0; i < 6; i++) {
      float age = uTime - uPulses[i].z;
      if (age < 0. || age > 9. || uPulses[i].w <= 0.) continue;
      float reach = uPulses[i].w;
      float r = reach * (1. - exp(-age * 2.1));
      float d = distance(p, uPulses[i].xy) + wobble;
      float hold = reach > 20. ? 5.6 : 3.4;
      // Colour drains from the outside in, like a sound dying away.
      float back = reach * smoothstep(hold + 2.6, hold, age);
      m = max(m, step(d, min(r, back)));
      edge = max(edge, smoothstep(.55, 0., abs(d - r)) * smoothstep(1.7, .2, age));
    }
    for (int i = 0; i < ZONES; i++)
      m = max(m, step(distance(p, uZones[i].xy) + wobble, uZones[i].z));
    for (int i = 0; i < 2; i++)
      m = max(m, step(distance(p, uFocus[i].xy) + wobble, uFocus[i].z));
    return vec2(m, edge);
  }

  // Halftone screen at 45 degrees. lum 1 is white paper, 0 is solid ink.
  float halftone(vec2 frag, float lum) {
    vec2 p = mat2(.7071, -.7071, .7071, .7071) * frag / (5.2 * uDpr);
    float r = sqrt(clamp(1. - lum, 0., 1.)) * .72;
    return step(lum, .975) * smoothstep(r + .16, r - .16, length(fract(p) - .5));
  }
`

export const srgb = (hex: string) => {
  const n = parseInt(hex.slice(1), 16)
  return new THREE.Vector3((n >> 16) / 255, ((n >> 8) & 255) / 255, (n & 255) / 255)
}

interface ToonOptions {
  color?: string
  /** Manga tone from 0 (ink) to 1 (white). Worked out from the colour if left out. */
  tone?: number
  terrain?: boolean
  /** Sway amount for leaves and grass. */
  wind?: number
  glow?: boolean
}

export function toonMaterial({ color = '#ffffff', tone, terrain, wind = 0, glow }: ToonOptions) {
  const c = srgb(color)
  const lum = tone ?? Math.min(1, c.x * 0.3 + c.y * 0.59 + c.z * 0.11 + 0.18)
  return new THREE.ShaderMaterial({
    defines: { ...(terrain && { TERRAIN: '' }), ...(glow && { GLOW: '' }) },
    uniforms: { ...uniforms, uColor: { value: c }, uTone: { value: lum }, uWind: { value: wind } },
    vertexShader: /* glsl */ `
      ${common}
      uniform float uWind;
      varying vec3 vWorld, vNormal, vTint;
      varying float vShade;
      #ifdef TERRAIN
        attribute float aShade;
      #endif
      void main() {
        vec4 p = vec4(position, 1.);
        vec3 n = normal;
        vTint = vec3(1.);
        vShade = 0.;
        #ifdef TERRAIN
          vShade = aShade;
        #endif
        #ifdef USE_INSTANCING
          p = instanceMatrix * p;
          n = mat3(instanceMatrix) * n;
        #endif
        #ifdef USE_INSTANCING_COLOR
          vTint = instanceColor;
        #endif
        vec4 w = modelMatrix * p;
        float sway = sin(uTime * 1.7 + w.x * .6 + w.z * .4) + .4 * sin(uTime * 4.1 + w.x * 2.);
        w.x += sway * uWind * max(position.y, 0.);
        vWorld = w.xyz;
        vNormal = normalize(mat3(modelMatrix) * n);
        gl_Position = projectionMatrix * viewMatrix * w;
      }`,
    fragmentShader: /* glsl */ `
      ${cutGLSL}
      ${common}
      uniform vec3 uColor;
      uniform float uTone;
      varying vec3 vWorld, vNormal, vTint;
      varying float vShade;
      void main() {
        cutAway(1.);
        vec3 n = normalize(vNormal);
        vec3 base = uColor * vTint;
        float tone = uTone;
        float lit = dot(n, LIGHT);
        float ink = 0.;

        #ifdef TERRAIN
          float h = vWorld.y + (vnoise(vWorld.xz * 1.3) - .5) * .35;
          float slope = 1. - n.y;
          base = vec3(1., .86, .62); tone = 1.;                              // sand
          if (vWorld.y < .12) base = vec3(.9, .7, .52);                      // wet sand
          if (h > .78) {
            float patchy = vnoise(vWorld.xz * .55 + 4.);
            base = patchy > .52 ? vec3(.46, .74, .42) : vec3(.36, .66, .43); // grass
            tone = patchy > .52 ? 1. : .93;
            ink = smoothstep(2.2, .8, abs(h - .8) / fwidth(h)) * step(slope, .25);
          }
          if (slope > .3 + .08 * vnoise(vWorld.xz * 3.)) {                   // rock
            float strata = step(.5, fract(vWorld.y * 1.3 + vnoise(vWorld.xz) * .7));
            base = mix(vec3(.62, .5, .56), vec3(.71, .58, .6), strata);
            tone = mix(.72, .86, strata);
          }
          lit -= step(.12, vShade) * .9;
          lit -= step(distance(vWorld.xz, uPlayer.xz + vec2(.12, -.06)), .34) * .9;
        #endif

        float band = lit > .32 ? 1. : lit > -.12 ? .55 : .15;

        vec3 shadow = base * vec3(.46, .42, .72);
        vec3 anime = mix(shadow, base, smoothstep(.0, 1., band));
        anime = mix(anime, anime * vec3(1.1, 1.02, .9), step(.9, band));
        #ifdef GLOW
          anime = base;
          band = 1.;
        #endif

        float lum = tone * mix(.3, 1., band);
        lum = lum > .9 ? 1. : lum;
        vec3 manga = mix(PAPER, INK, halftone(gl_FragCoord.xy, lum));
        manga = mix(manga, INK, ink);

        float dist = length(cameraPosition - vWorld);
        float haze = smoothstep(30., 90., dist);
        anime = mix(anime, HORIZON, haze * .55);
        manga = mix(manga, PAPER, haze * .6);

        vec2 m = reveal(vWorld.xz);
        vec3 col = mix(manga, anime, m.x);
        col = mix(col, vec3(1., .95, .72), m.y * .9);
        col = mix(col, vec3(1.), uFlash * .7);
        gl_FragColor = vec4(col, 1.);
      }`,
  })
}

/** Ink line: the same mesh drawn inside out and pushed along its normals. */
export function outlineMaterial(width: number, wind = 0) {
  return new THREE.ShaderMaterial({
    side: THREE.BackSide,
    uniforms: { ...uniforms, uWidth: { value: width }, uWind: { value: wind } },
    vertexShader: /* glsl */ `
      uniform float uWidth, uTime, uWind;
      void main() {
        vec4 p = vec4(position, 1.);
        vec3 n = normal;
        #ifdef USE_INSTANCING
          p = instanceMatrix * p;
          n = mat3(instanceMatrix) * n;
        #endif
        vec4 w = modelMatrix * p;
        float sway = sin(uTime * 1.7 + w.x * .6 + w.z * .4) + .4 * sin(uTime * 4.1 + w.x * 2.);
        w.x += sway * uWind * max(position.y, 0.);
        vec4 v = viewMatrix * w;
        float width = uWidth * clamp(-v.z / 16., .55, 2.4);
        v.xyz += normalize(mat3(viewMatrix) * mat3(modelMatrix) * n) * width;
        gl_Position = projectionMatrix * v;
      }`,
    fragmentShader: `${cutGLSL} void main() { cutAway(1.); gl_FragColor = vec4(.075, .06, .11, 1.); }`,
  })
}

export function seaMaterial(heights: THREE.Texture) {
  return new THREE.ShaderMaterial({
    uniforms: { ...uniforms, uHeights: { value: heights } },
    vertexShader: /* glsl */ `
      varying vec3 vWorld;
      void main() {
        vec4 w = modelMatrix * vec4(position, 1.);
        vWorld = w.xyz;
        gl_Position = projectionMatrix * viewMatrix * w;
      }`,
    fragmentShader: /* glsl */ `
      ${cutGLSL}
      ${common}
      uniform sampler2D uHeights;
      varying vec3 vWorld;
      void main() {
        cutAway(1.);
        vec2 p = vWorld.xz;
        vec2 uv = p / ${WORLD.toFixed(1)} + .5;
        float h = (uv.x > 0. && uv.x < 1. && uv.y > 0. && uv.y < 1.) ? texture2D(uHeights, uv).r : -1.8;
        float dist = length(cameraPosition - vWorld);
        float n = vnoise(p * .5 + uTime * .12);

        // Foam: one line at the shore, two more rolling in.
        float wave = h + (n - .5) * .34;
        float t = fract(uTime * .11);
        float roll = -1.1 + t * 1.0;
        float foam = step(-.13, wave) + step(abs(wave - roll), .045 * (1. - t * .4)) + step(abs(wave - roll + .34), .025);
        foam = min(foam, 1.);

        vec3 deep = vec3(.10, .33, .50), mid = vec3(.10, .52, .60), shallow = vec3(.34, .77, .72);
        vec3 anime = wave > -.75 ? shallow : wave > -1.45 ? mid : deep;

        // Long flat ripples, and the sun laid across the water in strokes.
        vec2 rp = vec2(p.x * .22, p.y * 1.1);
        float ripple = vnoise(rp + vec2(uTime * .25, 0.)) * .6 + vnoise(rp * 2.3 - vec2(uTime * .2, 0.)) * .4;
        float far = smoothstep(150., 20., dist);
        anime = mix(anime, anime * 1.22 + .03, step(.62, ripple) * far);
        vec2 toSun = normalize(vec2(-.42, -1.));
        vec2 rel = p - cameraPosition.xz;
        float across = abs(rel.x * toSun.y - rel.y * toSun.x) / (3. + .13 * dot(rel, toSun));
        float glint = step(.42 + across * .28, ripple) * step(across, 1.5) * step(0., dot(rel, toSun));
        anime = mix(anime, vec3(1., .82, .55), glint * smoothstep(12., 60., dist));
        anime = mix(anime, vec3(1.), foam);
        anime = mix(anime, HORIZON, smoothstep(60., 230., dist) * .8);

        float line = step(.69, ripple) * step(ripple, .73) + step(.83, ripple);
        float lum = wave > -.75 ? 1. : wave > -1.45 ? .93 : .84;
        vec3 manga = mix(PAPER, INK, halftone(gl_FragCoord.xy, lum) * smoothstep(120., 40., dist));
        manga = mix(manga, INK, line * far * .9);
        manga = mix(manga, PAPER, foam);
        float shoreInk = step(abs(wave + .16), .035);
        manga = mix(manga, INK, shoreInk);

        vec2 m = reveal(p);
        m.x = max(m.x, step(1. - uSky * 3.2, smoothstep(240., 14., dist) * .7));
        vec3 col = mix(manga, anime, m.x);
        col = mix(col, vec3(1., .95, .72), m.y * .85);
        col = mix(col, vec3(1.), uFlash * .7);
        gl_FragColor = vec4(col, 1.);
      }`,
  })
}

export function skyMaterial() {
  return new THREE.ShaderMaterial({
    side: THREE.BackSide,
    depthWrite: false,
    uniforms,
    vertexShader: /* glsl */ `
      varying vec3 vDir;
      void main() {
        vDir = position;
        gl_Position = projectionMatrix * viewMatrix * vec4(cameraPosition + position, 1.);
      }`,
    fragmentShader: /* glsl */ `
      ${cutGLSL}
      ${common}
      varying vec3 vDir;

      // Cumulus built the way they are painted: a pile of overlapping circles.
      // Returns the distance inside the pile, negative outside it.
      float cloud(vec2 p, float seed, float base, float size, float cover, float sunX) {
        float best = -1.;
        float cell = floor(p.x / size);
        for (int k = -2; k <= 2; k++) {
          float id = cell + float(k);
          float bank = smoothstep(1. - cover, 1. - cover * .3, vnoise(vec2(id * .19 + seed * 7., seed)));
          bank *= smoothstep(.13, .34, abs(id * size - sunX)); // leave the sun in the open
          for (int j = 0; j < 3; j++) {
            float fj = float(j);
            float r1 = hash21(vec2(id + seed * 31., fj + 1.7)), r2 = hash21(vec2(id - seed * 17., fj + 5.1));
            float rad = size * (.5 + .7 * r1) * (.3 + bank);
            vec2 c = vec2((id + r2) * size, base + bank * size * (fj * 1.05 + r1 * .7) - (1. - bank) * size * 1.4);
            best = max(best, rad - length(p - c));
          }
        }
        return best;
      }

      void main() {
        cutAway(1.);
        vec3 dir = normalize(vDir);
        float el = dir.y;
        float az = atan(dir.x, -dir.z);

        vec3 anime = mix(HORIZON, vec3(.98, .50, .50), smoothstep(.02, .16, el));
        anime = mix(anime, vec3(.56, .33, .62), smoothstep(.12, .34, el));
        anime = mix(anime, vec3(.20, .20, .47), smoothstep(.28, .62, el));
        anime = mix(anime, vec3(.10, .10, .29), smoothstep(.55, 1., el));
        float lum = mix(1., .52, smoothstep(.12, .75, el));

        vec2 sunP = vec2(az + .40, el - .085);
        float sun = length(sunP);
        anime = mix(anime, vec3(1., .80, .52), smoothstep(.5, .12, sun) * .55);
        anime = mix(anime, vec3(1., .95, .78), step(sun, .115));
        float outline = step(abs(sun - .115), .0022);
        lum = sun < .115 ? 1. : lum;

        vec2 star = vec2(az, el) * 46.;
        float st = step(.985, hash21(floor(star))) * step(length(fract(star) - .5), .09) * smoothstep(.4, .7, el);
        anime = mix(anime, vec3(1., .95, .85), st);

        float drift = uTime * .0035;
        for (int i = 0; i < 2; i++) {
          float fi = float(i);
          float size = .058 - .022 * fi;
          float seed = 1.3 + fi * 2.1, base = .035 - fi * .03, cover = .6 + fi * .04;
          float sunX = -.40 + drift * (1. + fi);
          vec2 q = vec2(az + drift * (1. + fi), el);
          float c = cloud(q, seed, base, size, cover, sunX);
          if (c > 0. && el > -.02) {
            // Shift the whole pile away from the light: what is still covered is in shade.
            float inner = cloud(q + vec2(-.42, .5) * size, seed, base, size, cover, sunX);
            float core = cloud(q + vec2(-.8, 1.05) * size, seed, base, size, cover, sunX);
            vec3 hi = mix(vec3(1., .94, .86), vec3(1., .86, .70), fi);
            vec3 lo = mix(vec3(.80, .50, .64), vec3(.97, .62, .54), fi);
            anime = inner < 0. ? hi : core < 0. ? mix(hi, lo, .5) : lo;
            lum = inner < 0. ? 1. : core < 0. ? .93 : .84;
            outline = step(c, .0026);
          }
        }

        vec3 manga = mix(PAPER, INK, halftone(gl_FragCoord.xy, lum));
        manga = mix(manga, INK, outline);

        float wipe = step(el + (vnoise(vec2(az * 9., el * 14.)) - .5) * .12, uSky * 1.25 - .13);
        vec3 col = mix(manga, anime, wipe);
        col = mix(col, vec3(1.), uFlash * .8);
        gl_FragColor = vec4(col, 1.);
      }`,
  })
}
