import {barrio} from './barrio.glsl';
import {SOL} from './mapas';

const rad = (g: number) => (g * Math.PI) / 180;
const la = rad(SOL.lat);
const lo = rad(SOL.lon);
const v3 = (...v: number[]) => `vec3(${v.map((n) => n.toFixed(8)).join(',')})`;

export const aerea = () => `#version 300 es
precision highp float;
precision highp int;

uniform vec2 uRes;
uniform float uMuestra, uFrame, uTiempo, uTan;
uniform vec4 uCam0, uCam1; // posición y subida del encuadre
uniform vec2 uGiro0, uGiro1; // inclinación y rumbo
uniform sampler2D uMundo, uEuropa;
out vec4 salida;

#define R 6371000.0
const vec3 ESTE = ${v3(-Math.sin(lo), Math.cos(lo), 0)};
const vec3 ARRIBA = ${v3(Math.cos(la) * Math.cos(lo), Math.cos(la) * Math.sin(lo), Math.sin(la))};
const vec3 NORTE = ${v3(-Math.sin(la) * Math.cos(lo), -Math.sin(la) * Math.sin(lo), Math.cos(la))};

uint semilla;
float azar() {
  semilla = semilla * 747796405u + 2891336453u;
  uint w = ((semilla >> ((semilla >> 28u) + 4u)) ^ semilla) * 277803737u;
  return float((w >> 22u) ^ w) / 4294967295.0;
}
float hash(vec2 p) {
  vec3 p3 = fract(vec3(p.xyx) * 0.1031);
  p3 += dot(p3, p3.yzx + 33.33);
  return fract((p3.x + p3.y) * p3.z);
}
float ruido(vec2 p) {
  vec2 i = floor(p), k = fract(p);
  k = k * k * (3.0 - 2.0 * k);
  return mix(mix(hash(i), hash(i + vec2(1, 0)), k.x), mix(hash(i + vec2(0, 1)), hash(i + vec2(1, 1)), k.x), k.y);
}
float fbm(vec2 p) {
  float s = 0.0, a = 0.5;
  for (int i = 0; i < 5; i++) { s += a * ruido(p); p = p * 2.03 + 17.1; a *= 0.5; }
  return s;
}

bool ocupado(vec2 p) { return false; }
#define TRAFICO
${barrio()}
vec3 estrellas(vec3 rd) {
  vec2 e = vec2(atan(rd.x, -rd.z), asin(clamp(rd.y, -1.0, 1.0))) * 190.0;
  float s = step(0.994, hash(floor(e))) * smoothstep(0.3, 0.0, length(fract(e) - 0.5)) * pow(hash(floor(e) + 3.0), 2.0);
  return vec3(0.7, 0.78, 1.0) * s * 1.6;
}

vec3 mundo(vec3 n, float huella) {
  vec3 e = n.x * ESTE + n.y * ARRIBA - n.z * NORTE;
  float lat = asin(clamp(e.z, -1.0, 1.0)), lon = atan(e.y, e.x);
  vec2 uv = vec2(lon / 6.2831853 + 0.5, lat / 3.1415927 + 0.5);
  vec3 c = textureLod(uMundo, uv, max(0.0, log2(huella / 4900.0))).rgb;
  vec2 g = vec2(degrees(lon), degrees(lat));
  vec2 ue = vec2((g.x + 15.0) / 30.0, (g.y - 30.0) / 25.0);
  float dentro = smoothstep(0.0, 0.05, min(min(ue.x, 1.0 - ue.x), min(ue.y, 1.0 - ue.y)));
  if (dentro > 0.0) c = mix(c, textureLod(uEuropa, ue, max(0.0, log2(huella / 3000.0))).rgb, dentro);
  c = pow(c, vec3(2.2));
  float brillo = max(c.r - c.b * 0.55, 0.0);
  vec3 suelo = vec3(c.b * 0.12, c.b * 0.2, c.b * 0.5) * mix(0.1, 1.0, smoothstep(0.08, 1.4, huella / 1000.0)) + vec3(0.0015, 0.0025, 0.007);
  // Por debajo de la resolución de la foto, el brillo se rompe en puntos para que no parezca una mancha.
  float km = huella / 1000.0;
  float fino = smoothstep(3.0, 0.3, km);
  vec2 q = g * 190.0;
  // Carreteras y pueblos: de cerca la luz de una ciudad son hilos y puntos, no una mancha.
  float hilos = smoothstep(0.022, 0.0, abs(fbm(g * 22.0) - 0.5)) + 0.7 * smoothstep(0.03, 0.0, abs(fbm(g * 55.0 + 9.0) - 0.5));
  float puntos = pow(ruido(q * 2.3) * ruido(q * 0.7 + 3.0) * 2.4, 4.0);
  float luces = brillo * mix(1.0, 0.12 + 1.9 * hilos + 1.6 * puntos, fino);
  float nubes = smoothstep(0.52, 0.8, fbm(g * 0.13 + 3.0)) * smoothstep(1.0, 8.0, km);
  return suelo * (1.0 - nubes * 0.4) + mix(SODIO, CALIDA, smoothstep(0.1, 0.8, brillo)) * luces * mix(1.1, 7.0, smoothstep(0.1, 2.5, km)) * (1.0 - nubes * 0.75)
    + vec3(0.006, 0.009, 0.018) * nubes;
}

void main() {
  semilla = uint(gl_FragCoord.x) * 1973u + uint(gl_FragCoord.y) * 9277u + uint(uMuestra) * 26699u + uint(uFrame) * 7919u;
  azar();
  float instante = fract(hash(gl_FragCoord.xy) + uMuestra * 0.6180339887);
  vec3 cam = mix(uCam0.xyz, uCam1.xyz, instante);
  float inc = mix(uGiro0.x, uGiro1.x, instante);
  float rumbo = mix(uGiro0.y, uGiro1.y, instante);
  float subida = mix(uCam0.w, uCam1.w, instante);

  // Distancia al suelo siguiendo la mirada.
  float d = cam.y / cos(inc);
  vec3 frente = -vec3(-sin(inc) * sin(rumbo), cos(inc), sin(inc) * cos(rumbo));
  vec3 der = vec3(cos(rumbo), 0.0, sin(rumbo));
  vec3 arr = cross(der, frente);
  vec2 uv = (gl_FragCoord.xy + vec2(azar(), azar()) - 0.5) / uRes * 2.0 - 1.0;
  vec3 rd = normalize(frente + der * uv.x * uTan * uRes.x / uRes.y + arr * (uv.y + subida * 2.0) * uTan);
  float angulo = 2.0 * uTan / uRes.y;

  vec3 col;
  if (cam.y > 30000.0) {
    vec3 o = cam + vec3(0.0, R, 0.0);
    float b = dot(o, rd);
    float c = dot(cam, cam) + 2.0 * R * cam.y;
    float k = b * b - c;
    if (k > 0.0 && b < 0.0) {
      float t = c / (-b + sqrt(k));
      vec3 p = cam + rd * t;
      vec3 n = (p + vec3(0.0, R, 0.0)) / R;
      float huella = t * angulo / max(dot(-rd, n), 0.15);
      col = mundo(n, huella);
      float cerca = smoothstep(600000.0, 110000.0, d);
      if (cerca > 0.0 && length(p.xz) < 70000.0) {
        vec3 ciudad = ciudadMapa(p.xz, huella);
        col = mix(col, ciudad + col * 0.1, cerca * smoothstep(65000.0, 18000.0, length(p.xz)));
        // A 30 km se pasa al mapa plano: aquí ya tiene que verse igual que él, o la foto del satélite desaparece de golpe.
        col = mix(col, ciudad, smoothstep(120000.0, 30000.0, cam.y));
      }
      float canto = pow(1.0 - max(dot(-rd, n), 0.0), 3.0);
      col += vec3(0.08, 0.2, 0.55) * canto * 0.9 * smoothstep(500000.0, 4000000.0, cam.y);
    } else {
      float minimo = sqrt(max(dot(o, o) - b * b, 0.0)) - R;
      float halo = b < 0.0 ? exp(-max(minimo, 0.0) / 120000.0) : 0.0;
      col = estrellas(rd) + vec3(0.07, 0.19, 0.6) * halo * 0.9 + vec3(0.35, 0.6, 1.0) * pow(halo, 8.0) * 0.5;
    }
  } else if (rd.y < -0.0005) {
    float t;
    if (d < 3200.0) col = vistaMapa(cam, rd, angulo, d, t);
    else {
      t = -cam.y / rd.y;
      vec3 p = cam + rd * t;
      float huella = t * angulo / max(-rd.y, 0.2);
      float cercano = smoothstep(9000.0, 3500.0, d) * smoothstep(MITC, MITC * 0.82, max(abs(p.x), abs(p.z)));
      col = ciudadMapa(p.xz, huella);
      if (cercano > 0.0) {
        float h = textureLod(uCentro, p.xz / (2.0 * MITC) + 0.5, max(0.0, log2(huella / 1.07))).g * 64.0;
        vec3 detalle = mix(calleMapa(p.xz, huella), vec3(0.008, 0.007, 0.012) + SODIO * textureLod(uCentro, p.xz / (2.0 * MITC) + 0.5, 4.0).r * 0.05, smoothstep(2.0, 8.0, h));
        col = mix(col, detalle, cercano);
      }
      float bruma = (1.0 - exp(-max(t - d * 0.8, 0.0) / 6000.0)) * smoothstep(30000.0, 9000.0, d);
      col = mix(col, vec3(0.012, 0.016, 0.036), bruma);
    }
  } else {
    float y = max(rd.y, 0.0);
    col = mix(vec3(0.028, 0.026, 0.044), vec3(0.003, 0.008, 0.03), smoothstep(0.0, 0.16, y));
    col += estrellas(rd) * smoothstep(0.08, 0.3, y) * 0.4;
  }
  salida = vec4(min(col, vec3(9.0)), 1.0);
}
`;
