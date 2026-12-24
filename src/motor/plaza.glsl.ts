import {barrio} from './barrio.glsl';
import {ALTOS, ARBOL, BANDAS, CALLE, FAROLAS, FRENTE_CENTRAL, GRUPOS, LUCES, MAT, SOLARES} from './escena';

const f = (n: number) => (Number.isInteger(n) ? `${n}.0` : n.toFixed(5));
const v3 = (v: number[]) => `vec3(${v.map(f).join(',')})`;

const grupo = ({cajas, cilindros, elipsoides}: (typeof GRUPOS)[number], i: number) => {
  const puntos = [
    ...cajas.flatMap((c) => [c.min, c.max]),
    ...cilindros.flatMap((c) => [
      [c.x - c.r, c.y0, c.z - c.r],
      [c.x + c.r, c.y1, c.z + c.r],
    ]),
    ...elipsoides.flatMap((e) => [e.c.map((v, k) => v - e.r[k]), e.c.map((v, k) => v + e.r[k])]),
  ];
  const min = [0, 1, 2].map((k) => Math.min(...puntos.map((p) => p[k])));
  const max = [0, 1, 2].map((k) => Math.max(...puntos.map((p) => p[k])));

  return `
void grupo${i}(vec3 ro, vec3 rd, vec3 ird, inout Hit h) {
  if (!tocaCaja(ro, ird, ${v3(min)}, ${v3(max)}, h.t)) return;
${cajas.map((c) => `  iCaja(ro, rd, ird, ${v3(c.min)}, ${v3(c.max)}, ${c.mat}, h);`).join('\n')}
${cilindros.map((c) => `  iCilindro(ro, rd, vec2(${f(c.x)},${f(c.z)}), ${f(c.r)}, ${f(c.y0)}, ${f(c.y1)}, ${c.mat}, h);`).join('\n')}
${elipsoides.map((e) => `  iElipsoide(ro, rd, ${v3(e.c)}, ${v3(e.r)}, ${e.mat}, h);`).join('\n')}
}`;
};

export const plaza = () => `#version 300 es
precision highp float;
precision highp int;

uniform vec2 uRes;
uniform float uMuestra;
uniform float uFrame;
uniform float uTiempo;
uniform float uFiesta;
uniform float uFuegos, uMinutos, uCierre;
uniform vec3 uPos2;
uniform vec3 uPos, uDer, uArr, uFrente;
uniform float uTan, uSubida, uFoco, uApertura;
uniform float uVuelo, uDist;
uniform sampler2D uEsfera;
out vec4 salida;

#define NL ${LUCES.length}
const vec3 LP[NL] = vec3[NL](${LUCES.map((l) => v3(l.p)).join(',')});
const vec3 LC[NL] = vec3[NL](${LUCES.map((l) => v3(l.color)).join(',')});
const vec3 LD[NL] = vec3[NL](${LUCES.map((l) => v3(l.dir)).join(',')});
const float LK[NL] = float[NL](${LUCES.map((l) => f(l.cono)).join(',')});
const float LR[NL] = float[NL](${LUCES.map((l) => f(l.radio)).join(',')});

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

// La cámara vuela y alrededor de la calle manda el mapa, no las manzanas de relleno.
bool mapa = false;
bool ocupado(vec2 m) {
  vec2 p = -m;
  return ${SOLARES.map(([x0, x1, z0, z1]) => `(p.x > ${f(x0)} && p.x < ${f(x1)} && p.y > ${f(z0)} && p.y < ${f(z1)})`).join('\n    || ')};
}
${barrio()}
struct Hit { float t; vec3 n; int mat; float id; };

bool tocaCaja(vec3 ro, vec3 ird, vec3 lo, vec3 hi, float tMax) {
  vec3 a = (lo - ro) * ird, b = (hi - ro) * ird;
  vec3 n = min(a, b), m = max(a, b);
  float tn = max(max(n.x, n.y), n.z), tf = min(min(m.x, m.y), m.z);
  return tf >= max(tn, 0.0) && tn < tMax;
}
void iCaja(vec3 ro, vec3 rd, vec3 ird, vec3 lo, vec3 hi, int mat, inout Hit h) {
  vec3 a = (lo - ro) * ird, b = (hi - ro) * ird;
  vec3 n = min(a, b), m = max(a, b);
  float tn = max(max(n.x, n.y), n.z), tf = min(min(m.x, m.y), m.z);
  if (tn > tf || tn < 0.001 || tn >= h.t) return;
  h.t = tn;
  h.n = -sign(rd) * step(n.yzx, n) * step(n.zxy, n);
  h.mat = mat;
}
void iCilindro(vec3 ro, vec3 rd, vec2 c, float r, float y0, float y1, int mat, inout Hit h) {
  vec2 o = ro.xz - c, d = rd.xz;
  float a = dot(d, d), b = dot(o, d), k = b * b - a * (dot(o, o) - r * r);
  if (k < 0.0) return;
  float t = (-b - sqrt(k)) / a;
  float y = ro.y + rd.y * t;
  if (t < 0.001 || t >= h.t || y < y0 || y > y1) return;
  h.t = t;
  vec2 n = (o + d * t) / r;
  h.n = vec3(n.x, 0.0, n.y);
  h.mat = mat;
}
void iElipsoide(vec3 ro, vec3 rd, vec3 c, vec3 r, int mat, inout Hit h) {
  vec3 o = (ro - c) / r, d = rd / r;
  float a = dot(d, d), b = dot(o, d), k = b * b - a * (dot(o, o) - 1.0);
  if (k < 0.0) return;
  float t = (-b - sqrt(k)) / a;
  if (t < 0.001 || t >= h.t) return;
  h.t = t;
  h.n = normalize((o + d * t) / r);
  h.mat = mat;
}
${GRUPOS.map(grupo).join('\n')}

float tCapsula(vec3 ro, vec3 rd, vec3 pa, vec3 pb, float r) {
  vec3 ba = pb - pa, oa = ro - pa;
  float baba = dot(ba, ba), bard = dot(ba, rd), baoa = dot(ba, oa), rdoa = dot(rd, oa);
  float a = baba - bard * bard, b = baba * rdoa - baoa * bard;
  float c = baba * dot(oa, oa) - baoa * baoa - r * r * baba;
  float k = b * b - a * c;
  if (k < 0.0) return -1.0;
  float t = (-b - sqrt(k)) / a;
  float y = baoa + t * bard;
  if (y > 0.0 && y < baba) return t;
  vec3 oc = y <= 0.0 ? oa : ro - pb;
  b = dot(rd, oc);
  k = b * b - dot(oc, oc) + r * r;
  return k > 0.0 ? -b - sqrt(k) : -1.0;
}
void capsula(vec3 ro, vec3 rd, vec3 pa, vec3 pb, float r, int mat, inout Hit h) {
  float t = tCapsula(ro, rd, pa, pb, r);
  if (t < 0.001 || t >= h.t) return;
  h.t = t;
  vec3 q = ro + rd * t - pa, ba = pb - pa;
  h.n = (q - ba * clamp(dot(q, ba) / dot(ba, ba), 0.0, 1.0)) / r;
  h.mat = mat;
}

// Rejas, balaustres y arcos: planos con huecos por los que el rayo pasa.
void iPlanos(vec3 ro, vec3 rd, inout Hit h) {
  if (abs(rd.z) < 1e-4) return;
  for (int k = 0; k < 8; k++) {
    if (k == 4) continue;
    float z = k == 7 ? 2.6 : k == 0 ? 0.93 : k == 1 ? 1.43 : k == 2 ? 0.35 : k == 3 ? 0.3 : k == 5 ? 0.82 : 0.84;
    float t = (z - ro.z) / rd.z;
    if (t < 0.001 || t >= h.t) continue;
    vec2 p = ro.xy + rd.xy * t;
    bool solido = false;
    int mat = ${MAT.hierro};
    if (k < 2) {
      float x = p.x + 18.28, i = floor(x / 3.046 + 0.5);
      float dx = x - i * 3.046;
      bool central = abs(i * 3.046 - 18.28) < ${f(FRENTE_CENTRAL)};
      if (i >= 0.0 && i <= 12.0 && central == (k == 1) && abs(dx) < 1.1 && p.y > 5.6 && p.y < 6.62)
        solido = abs(fract(dx * 7.0) - 0.5) > 0.36 || p.y > 6.54 || abs(p.y - 5.74) < 0.035 || abs(dx) > 1.05;
    } else if (k == 2) {
      if (abs(p.x) < 20.0 && abs(p.x) > 5.4 && p.y > 14.6 && p.y < 15.5) {
        float u = abs(fract(p.x * 1.7) - 0.5) / 1.7, v = (p.y - 14.6) / 0.9;
        solido = u < 0.06 + 0.09 * pow(max(0.0, sin(v * 3.14159)), 2.0) * (1.0 - v * 0.6);
        mat = ${MAT.piedra};
      }
    } else if (k == 5) {
      solido = abs(p.x) < 20.2 && p.y > 13.68 && p.y < 13.9 && fract(p.x * 2.8) < 0.55;
      mat = ${MAT.piedra};
    } else if (k == 6) {
      solido = abs(p.x) < 3.4 && p.y > 21.5 && p.y < 21.7 && fract(p.x * 3.4) < 0.55;
      mat = ${MAT.piedra};
    } else if (k == 7) {
      float tramo = fract(p.x / 2.3);
      if (abs(p.x) < 19.0 && p.y < 1.12 && tramo > 0.03)
        solido = abs(p.y - 1.08) < 0.035 || abs(p.y - 0.22) < 0.03 || (p.y > 0.2 && abs(fract(p.x * 6.0) - 0.5) > 0.4) || tramo < 0.06;
    } else if (abs(p.x) < 2.45 && p.y > 23.9 && p.y < 25.25) {
      float c = p.x < -0.95 ? -1.6 : p.x > 0.95 ? 1.6 : 0.0;
      float r = c == 0.0 ? 0.8 : 0.55;
      solido = length(vec2(p.x - c, max(p.y - 24.1, 0.0))) > r;
      mat = ${MAT.piedra};
    }
    if (solido) { h.t = t; h.n = vec3(0, 0, -sign(rd.z)); h.mat = mat; }
  }
}

float onda(vec2 d, float lado, float t) {
  float caida = clamp(d.y / 2.3, 0.0, 1.0);
  return caida * (0.24 * sin(3.4 * d.x + 2.2 * d.y - 4.6 * t + lado * 2.0)
                + 0.11 * sin(8.1 * d.x - 1.7 * d.y - 7.9 * t + lado)
                + 0.05 * sin(14.0 * d.x + 6.0 * d.y - 11.0 * t));
}
// Punto de la tela en sus propias coordenadas: x de lado a lado, y desde el mástil hacia abajo.
vec2 enTela(vec2 p, float lado, float t) {
  float d = 8.75 - p.y;
  float viento = (0.32 + 0.2 * sin(t * 1.3 + lado) + 0.1 * sin(t * 3.1 + d * 2.0)) * d * d / 5.3;
  return vec2(p.x - lado * 1.05 - viento, d + 0.06 * sin((p.x - viento) * 5.0 - t * 6.0) * d);
}
void iBanderas(vec3 ro, vec3 rd, inout Hit h) {
  if (abs(rd.z) < 0.05) return;
  for (int i = -1; i <= 1; i += 2) {
    float lado = float(i), base = 1.95;
    float t = (base - ro.z) / rd.z;
    if (t < 0.12 || t >= h.t + 0.5) continue;
    for (int k = 0; k < 4; k++) {
      vec2 p = ro.xy + rd.xy * t;
      float z = base + onda(enTela(p, lado, uTiempo), lado, uTiempo);
      t += (z - (ro.z + rd.z * t)) / rd.z * 0.75;
    }
    vec2 p = ro.xy + rd.xy * t;
    vec2 d = enTela(p, lado, uTiempo);
    if (t < 0.12 || t >= h.t || abs(d.x) > 0.62 || d.y < 0.0 || d.y > 2.2 - 0.07 * sin(d.x * 9.0 - uTiempo * 8.0)) continue;
    const float e = 0.03;
    float dx = onda(d + vec2(e, 0.0), lado, uTiempo) - onda(d - vec2(e, 0.0), lado, uTiempo);
    float dy = onda(d + vec2(0.0, e), lado, uTiempo) - onda(d - vec2(0.0, e), lado, uTiempo);
    h.t = t;
    h.n = normalize(vec3(-dx / (2.0 * e), dy / (2.0 * e), 1.0)) * -sign(rd.z);
    h.mat = 16;
    h.id = lado;
  }
}

#define CX ${f(CALLE.x)}
#define CM ${f(CALLE.mitad)}
#define CZ0 ${f(CALLE.z0)}
#define CLOTE ${f(CALLE.lote)}
#define CZ1 ${f(CALLE.z0 + CALLE.lote * CALLE.lotes)}
const float ALTOS[${ALTOS.length}] = float[${ALTOS.length}](${ALTOS.map(f).join(',')});

// La calle entera son dos planos de fachada y los tejados de cada lote; como cajas sueltas la gráfica no aguanta.
void iCalle(vec3 ro, vec3 rd, inout Hit h) {
  if (abs(rd.x) > 1e-5) {
    for (int lado = 0; lado < 2; lado++) {
      float t = (CX + (lado == 0 ? -CM : CM) - ro.x) / rd.x;
      if (t < 0.001 || t >= h.t) continue;
      vec3 p = ro + rd * t;
      if (p.z < CZ0 || p.z >= CZ1 || p.y > ALTOS[int((p.z - CZ0) / CLOTE) * 2 + lado]) continue;
      h.t = t;
      h.n = vec3(lado == 0 ? 1.0 : -1.0, 0.0, 0.0);
      h.mat = ${MAT.calle};
    }
  }
  if (rd.y < -1e-5 && ro.y > 15.0) {
    for (int i = 0; i < ${ALTOS.length}; i++) {
      float t = (ALTOS[i] - ro.y) / rd.y;
      if (t < 0.001 || t >= h.t) continue;
      vec3 p = ro + rd * t;
      float z0 = CZ0 + float(i / 2) * CLOTE, fuera = (p.x - CX) * (i % 2 == 0 ? -1.0 : 1.0);
      if (p.z < z0 || p.z > z0 + CLOTE - 0.3 || fuera < CM - 0.4 || fuera > CM + 14.0) continue;
      h.t = t;
      h.n = vec3(0, 1, 0);
      h.mat = ${MAT.teja};
    }
  }
}

void iManzanas(vec3 ro, vec3 rd, vec3 ird, inout Hit h) {
  const vec2 BANDAS[${BANDAS.length}] = vec2[${BANDAS.length}](${BANDAS.map(([a, b]) => `vec2(${f(a)},${f(b)})`).join(',')});
  for (int k = 0; k < ${BANDAS.length}; k++) {
    vec2 b = BANDAS[k];
    if (!tocaCaja(ro, ird, vec3(b.x, 0.0, 66.0), vec3(b.y, 20.0, 400.0), h.t)) continue;
    for (int i = 0; i < 11; i++) {
      float z = 66.0 + float(i) * 31.0;
      float alto = 11.0 + mod(float(i) * 5.0 + abs(b.x), 9.0);
      iCaja(ro, rd, ird, vec3(b.x, 0.0, z), vec3(b.y, alto, z + 23.0), ${MAT.lateral}, h);
    }
  }
}

// Balcones de forja: un plano por delante de cada fachada, con barrotes por los que se ve detrás.
void iBalcones(vec3 ro, vec3 rd, inout Hit h) {
  if (abs(rd.x) < 1e-4) return;
  for (int lado = 0; lado < 2; lado++) {
    float x = lado == 0 ? CX - CM + 0.75 : CX + CM - 0.75;
    float t = (x - ro.x) / rd.x;
    if (t < 0.001 || t >= h.t) continue;
    vec3 p = ro + rd * t;
    if (p.z < CZ0 || p.z >= CZ1) continue;
    float alto = ALTOS[int((p.z - CZ0) / CLOTE) * 2 + lado];
    if (p.y < 4.3 || p.y > alto - 1.2) continue;
    float yy = mod(p.y - 4.4, 3.2), fu = mod(p.z, 2.6) - 1.3;
    if (abs(fu) > 0.95) continue;
    bool losa = yy < 0.17 || yy > 3.08;
    bool reja = yy < 1.08 && (yy > 0.97 || abs(fract(fu * 6.0) - 0.5) > 0.32 || abs(fu) > 0.87);
    if (losa || reja) {
      h.t = t;
      h.n = vec3(-sign(rd.x), 0, 0);
      h.mat = losa ? ${MAT.piedra} : ${MAT.hierro};
    }
  }
}

// Las luces de Navidad de la calle: anillos de bombillas colgados de fachada a fachada.
vec3 adornos(vec3 ro, vec3 rd, float tMax) {
  vec3 suma = vec3(0);
  if (abs(rd.z) < 1e-4) return suma;
  for (int k = 0; k < 9; k++) {
    float z = CZ0 + 14.0 + float(k) * 23.0;
    float t = (z - ro.z) / rd.z;
    if (t < 0.0 || t > tMax) continue;
    vec3 p = ro + rd * t;
    float u = (p.x - CX) / CM;
    if (abs(u) > 1.0) continue;
    // Cuelgan altas: a pie de calle no deben cruzar el reloj.
    float cable = 15.4 - 1.1 * (1.0 - u * u);
    if (abs(p.y - cable) < 0.015) suma += vec3(0.015);
    float paso = 0.4;
    float n = floor(p.x / paso);
    float bx = (n + 0.5) * paso;
    float ub = (bx - CX) / CM;
    float by = 15.4 - 1.1 * (1.0 - ub * ub);
    // Cada pocas bombillas cae un hilo corto, más largo hacia el centro.
    float largo = mod(n, 3.0) == 0.0 ? 0.35 + 0.9 * (1.0 - ub * ub) * hash(vec2(n, float(k))) : 0.0;
    float cae = clamp(floor((by - p.y) / 0.3 + 0.5) * 0.3, 0.0, largo);
    float punto = smoothstep(0.11, 0.03, length(p.xy - vec2(bx, by - cae)));
    vec3 col = hash(vec2(n, float(k) + 7.0)) < 0.6 ? vec3(1.0, 0.8, 0.5) : vec3(1.0, 0.6, 0.17);
    suma += col * punto * 1.5 * mix(0.2, 1.0, smoothstep(6.0, 34.0, t)) * (0.8 + 0.2 * sin(uTiempo * 4.0 + n * 1.7 + float(k)));
  }
  return suma;
}

void iFronton(vec3 ro, vec3 rd, inout Hit h) {
  float t = (0.95 - ro.z) / rd.z;
  if (t < 0.001 || t >= h.t) return;
  vec2 p = ro.xy + rd.xy * t;
  if (p.y < 14.6 || p.y > 17.05 - abs(p.x) * 0.462) return;
  h.t = t; h.n = vec3(0, 0, 1); h.mat = 8;
}

void iEsfera(vec3 ro, vec3 rd, inout Hit h) {
  float t = (0.72 - ro.z) / rd.z;
  if (t < 0.001 || t >= h.t) return;
  vec2 p = ro.xy + rd.xy * t - vec2(0.0, 19.15);
  if (length(p) > 2.48) return;
  h.t = t; h.n = vec3(0, 0, 1); h.mat = 9;
}

// Metros por segundo de quien se está dibujando: en Montera se camina hacia Sol.
float marcha = 0.0;

void persona(vec3 ro, vec3 rd, vec2 c, vec2 celda, inout Hit h) {
  vec2 o = ro.xz - c, d = rd.xz;
  float A = dot(d, d), B = dot(o, d), k = B * B - A * (dot(o, o) - 0.42);
  if (k < 0.0) return;
  float tn = (-B - sqrt(k)) / A, tf = (-B + sqrt(k)) / A;
  if (tf < 0.0 || tn > h.t || min(ro.y + rd.y * max(tn, 0.0), ro.y + rd.y * tf) > 3.0) return;

  bool nino = hash(celda + 40.0) < 0.07;
  float T = nino ? 0.62 + 0.14 * hash(celda + 5.1) : 0.88 + 0.22 * hash(celda + 5.1);
  float ancho = 0.8 + 0.45 * hash(celda + 6.3);
  // Casi todos miran al reloj; unos pocos se giran a hablar entre ellos.
  float giro = (hash(celda + 2.2) - 0.5) * (hash(celda + 41.0) < 0.18 ? 6.0 : 1.2) + 0.12 * sin(uTiempo * 0.9 + hash(celda + 4.0) * 9.0);
  vec3 L = vec3(cos(giro), 0.0, sin(giro)), F = vec3(sin(giro), 0.0, -cos(giro));
  float fase = hash(celda + 8.0) * 6.28;
  float salto = uFiesta * step(0.55, hash(celda + 42.0)) * abs(sin(uTiempo * 7.0 + fase)) * 0.14;
  vec3 b = vec3(c.x, salto, c.y), Y = vec3(0.0, T, 0.0);
  float ladeo = 0.035 * sin(uTiempo * 1.7 + fase);
  vec3 pecho = b + L * ladeo + Y * 1.27;
  float antes = h.t;

  float zancada = 0.05 + 0.08 * hash(celda + 43.0);
  vec3 tranco = F * marcha * 0.27 * sin(uTiempo * 6.5 + fase);
  capsula(ro, rd, b + L * zancada * T + tranco + Y * 0.07, b + L * 0.08 * T + Y * 0.86, 0.07 * T * ancho, 17, h);
  capsula(ro, rd, b - L * zancada * T + F * 0.09 * (1.0 - marcha) - tranco + Y * 0.07, b - L * 0.08 * T + Y * 0.86, 0.07 * T * ancho, 17, h);
  if (hash(celda + 44.0) < 0.35) capsula(ro, rd, b + Y * 0.62, pecho, 0.165 * T * ancho, 10, h);
  else capsula(ro, rd, b + Y * 0.93, pecho + F * 0.02, 0.165 * T * ancho, 10, h);
  vec3 hd = L * 0.15 * T * ancho;
  capsula(ro, rd, pecho + hd + Y * 0.12, pecho - hd + Y * 0.12, 0.105 * T * ancho, 10, h);
  if (hash(celda + 45.0) < 0.16) capsula(ro, rd, pecho - F * 0.19 + Y * 0.02, pecho - F * 0.19 - Y * 0.22, 0.12 * T, 18, h);

  float mira = 0.1 * sin(uTiempo * 1.1 + fase * 3.0);
  vec3 cabeza = pecho + Y * 0.41 + L * mira * 0.2;
  capsula(ro, rd, pecho + Y * 0.22, cabeza - Y * 0.08, 0.048 * T, 11, h);
  iElipsoide(ro, rd, cabeza, vec3(0.094, 0.122, 0.104) * T, 11, h);
  float tocado = hash(celda + 12.0);
  if (tocado < 0.05) iElipsoide(ro, rd, cabeza + Y * 0.035 - F * 0.02, vec3(0.16, 0.15, 0.16) * T, 20, h);
  else {
    iElipsoide(ro, rd, cabeza - F * 0.018 + Y * 0.022, vec3(0.108, 0.116, 0.112) * T, 14, h);
    if (tocado < 0.14) {
      iElipsoide(ro, rd, cabeza + Y * 0.1, vec3(0.112, 0.062, 0.115) * T, 21, h);
      capsula(ro, rd, cabeza + Y * 0.13, cabeza + L * 0.1 + Y * 0.24, 0.028 * T, 21, h);
      iElipsoide(ro, rd, cabeza + L * 0.11 + Y * 0.25, vec3(0.035) * T, 22, h);
    } else if (tocado < 0.4) iElipsoide(ro, rd, cabeza - F * 0.01 + Y * 0.092, vec3(0.115, 0.075, 0.12) * T, 19, h);
    else if (tocado > 0.82) iElipsoide(ro, rd, cabeza - F * 0.045 - Y * 0.04, vec3(0.115, 0.15, 0.1) * T, 14, h);
  }
  if (hash(celda + 13.0) < 0.45) capsula(ro, rd, pecho + L * 0.055 + Y * 0.25, pecho - L * 0.055 + Y * 0.25, 0.07 * T, 18, h);

  if (!nino && hash(celda + 46.0) < 0.035) {
    vec3 asiento = pecho + Y * 0.45 - F * 0.04;
    capsula(ro, rd, asiento, asiento + vec3(0.0, 0.32, 0.0), 0.11, 18, h);
    iElipsoide(ro, rd, asiento + vec3(0.0, 0.53, 0.0), vec3(0.08, 0.1, 0.085), 11, h);
    iElipsoide(ro, rd, asiento + vec3(0.0, 0.57, 0.015), vec3(0.09, 0.09, 0.092), 19, h);
    capsula(ro, rd, asiento + L * 0.09 + vec3(0.0, 0.05, 0.0), asiento + L * 0.14 + F * 0.16 - vec3(0.0, 0.2, 0.0), 0.045, 17, h);
    capsula(ro, rd, asiento - L * 0.09 + vec3(0.0, 0.05, 0.0), asiento - L * 0.14 + F * 0.16 - vec3(0.0, 0.2, 0.0), 0.045, 17, h);
  }

  float gesto = hash(celda + 7.7);
  bool celebra = uFiesta > 0.5 && gesto > 0.45;
  for (int i = -1; i <= 1; i += 2) {
    vec3 lado = L * float(i);
    vec3 hombro = pecho + lado * 0.22 * T * ancho + Y * 0.14;
    if (celebra) {
      vec3 codo = hombro + lado * 0.13 + vec3(0.0, 0.2, 0.0) * T;
      vec3 mano = codo + lado * (0.03 + 0.08 * sin(uTiempo * 8.0 + fase)) + vec3(0.0, 0.3, 0.0) * T;
      capsula(ro, rd, hombro, codo, 0.056 * T * ancho, 10, h);
      capsula(ro, rd, codo, mano, 0.04 * T, 10, h);
      iElipsoide(ro, rd, mano, vec3(0.038), 11, h);
    } else if (i == 1 && gesto < 0.17) {
      float tiembla = 0.015 * sin(uTiempo * 3.0 + fase);
      vec3 codo = hombro + F * 0.16 + lado * 0.07 + vec3(0.0, 0.04, 0.0);
      vec3 mano = codo + F * 0.1 - lado * 0.08 + vec3(tiembla, 0.31, 0.0);
      capsula(ro, rd, hombro, codo, 0.058 * T * ancho, 10, h);
      capsula(ro, rd, codo, mano, 0.042 * T, 10, h);
      iElipsoide(ro, rd, mano, vec3(0.036), 11, h);
      iCaja(ro, rd, 1.0 / rd, mano + vec3(-0.042, 0.02, -0.008), mano + vec3(0.042, 0.19, 0.008), 15, h);
    } else {
      vec3 codo = hombro + lado * 0.05 - Y * 0.29 + F * 0.02 * sin(fase * 5.0 + float(i));
      vec3 mano = gesto > 0.8 ? pecho + F * 0.2 + lado * 0.05 : codo + F * 0.04 - Y * 0.27;
      capsula(ro, rd, hombro, codo, 0.056 * T * ancho, 10, h);
      capsula(ro, rd, codo, mano, 0.042 * T, 10, h);
      iElipsoide(ro, rd, mano, vec3(0.034), 11, h);
    }
  }
  if (h.t < antes) h.id = hash(celda + 1.9);
}

#define CELDA 0.92
void iGente(vec3 origen, vec3 rd, inout Hit h, float instante, bool enCalle) {
  // Quien camina está quieto en unas coordenadas que avanzan: basta con desplazar el origen del rayo.
  float andado = enCalle ? 1.15 * (uTiempo + instante / 60.0) : 0.0;
  marcha = enCalle ? 1.0 : 0.0;
  vec3 ro = origen + vec3(0.0, 0.0, andado);
  vec3 lo = vec3(-24.0, 0.0, enCalle ? CZ0 - 3.0 + andado : 1.8), hi = vec3(19.0, 2.35, enCalle ? CZ1 + andado : CZ0 - 3.0);
  vec3 ird = 1.0 / rd;
  vec3 a = (lo - ro) * ird, b = (hi - ro) * ird;
  vec3 n = min(a, b), m = max(a, b);
  float t0 = max(max(max(n.x, n.y), n.z), 0.001), t1 = min(min(min(m.x, m.y), m.z), h.t);
  if (t0 >= t1) return;
  vec2 p = ro.xz + rd.xz * (t0 + 0.0005);
  vec2 celda = floor(p / CELDA);
  vec2 paso = sign(rd.xz);
  vec2 delta = abs(CELDA / rd.xz);
  vec2 sig = t0 + ((celda + max(paso, 0.0)) * CELDA - p) / rd.xz;
  for (int i = 0; i < 190; i++) {
    vec2 centro = (celda + 0.5 + (vec2(hash(celda), hash(celda + 11.3)) - 0.5) * 0.7) * CELDA;
    float densidad = (0.2 + 0.9 * ruido(centro * 0.23 + 5.0)) * (0.75 + 0.35 * smoothstep(22.0, 7.0, centro.y)) * step(3.1, centro.y);
    if (enCalle) densidad = abs(centro.x - CX) < CM - 0.8 ? 0.3 + 0.55 * ruido(centro * 0.17) : 0.0;
    else if (centro.y > 34.0) densidad *= 0.7;
    if (hash(celda + 3.7) < densidad && distance(centro, vec2(-17.0, 37.0)) > 6.5 && distance(centro, vec2(-12.5, 29.0)) > 3.0
        && distance(centro, vec2(${f(ARBOL.x)},${f(ARBOL.z)})) > 2.7) {
      float fase = hash(celda + 8.0) * 6.28;
      float t = uTiempo + instante / 60.0;
      centro += vec2(sin(t * 2.1 + fase), sin(t * 1.4 + fase * 2.0)) * vec2(0.07, 0.04);
      persona(ro, rd, centro, celda, h);
    }
    float tSale = min(sig.x, sig.y);
    if (h.t <= tSale || tSale >= t1) return;
    if (sig.x < sig.y) { sig.x += delta.x; celda.x += paso.x; }
    else { sig.y += delta.y; celda.y += paso.y; }
  }
}

Hit traza(vec3 ro, vec3 rd, float tMax, float instante, bool conGente) {
  Hit h = Hit(tMax, vec3(0), 0, 0.0);
  vec3 ird = 1.0 / rd;
  if (rd.y < -1e-5) {
    float t = -ro.y / rd.y;
    if (t > 0.001 && t < h.t) { h.t = t; h.n = vec3(0, 1, 0); h.mat = 12; }
  }
  grupo0(ro, rd, ird, h);
  grupo1(ro, rd, ird, h);
  grupo2(ro, rd, ird, h);
${GRUPOS.slice(3).map((_, i) => `  ${i + 4 < GRUPOS.length ? 'if (!mapa) ' : ''}grupo${i + 3}(ro, rd, ird, h);`).join('\n')}
  iPlanos(ro, rd, h);
  if (tocaCaja(ro, ird, vec3(-2.1, 6.2, 1.3), vec3(2.1, 8.9, 2.7), h.t)) iBanderas(ro, rd, h);
  iBalcones(ro, rd, h);
  iCalle(ro, rd, h);
  if (!mapa) iManzanas(ro, rd, ird, h);
  if (tocaCaja(ro, ird, vec3(CX - CM, 4.5, CZ0), vec3(CX + CM, 5.3, CZ1), h.t)) {
    for (int l = 0; l < ${CALLE.lotes}; l++) {
      vec3 c = vec3(CX + (l % 2 == 1 ? CM - 0.55 : 0.55 - CM), 4.9, CZ0 + (float(l) + 0.5) * CLOTE);
      iElipsoide(ro, rd, c, vec3(0.2, 0.3, 0.2), 13, h);
    }
  }
  capsula(ro, rd, vec3(-1.75, 8.77, 1.95), vec3(-0.35, 8.77, 1.95), 0.03, ${MAT.hierro}, h);
  capsula(ro, rd, vec3(0.35, 8.77, 1.95), vec3(1.75, 8.77, 1.95), 0.03, ${MAT.hierro}, h);
  capsula(ro, rd, vec3(-1.05, 8.77, 1.95), vec3(-1.05, 8.3, 0.5), 0.025, ${MAT.hierro}, h);
  capsula(ro, rd, vec3(1.05, 8.77, 1.95), vec3(1.05, 8.3, 0.5), 0.025, ${MAT.hierro}, h);
  iFronton(ro, rd, h);
  iEsfera(ro, rd, h);
${FAROLAS.map(
  ([x, z]) => `  if (tocaCaja(ro, ird, vec3(${f(x - 0.8)},0.0,${f(z - 0.3)}), vec3(${f(x + 0.8)},5.4,${f(z + 0.3)}), h.t)) {
    iCilindro(ro, rd, vec2(${f(x)},${f(z)}), 0.22, 0.0, 0.9, ${MAT.hierro}, h);
    iCilindro(ro, rd, vec2(${f(x)},${f(z)}), 0.07, 0.9, 4.5, ${MAT.hierro}, h);
    iCaja(ro, rd, ird, vec3(${f(x - 0.55)},4.2,${f(z - 0.03)}), vec3(${f(x + 0.55)},4.27,${f(z + 0.03)}), ${MAT.hierro}, h);
    iElipsoide(ro, rd, vec3(${f(x - 0.55)},4.55,${f(z)}), vec3(0.17,0.23,0.17), 13, h);
    iElipsoide(ro, rd, vec3(${f(x + 0.55)},4.55,${f(z)}), vec3(0.17,0.23,0.17), 13, h);
    iElipsoide(ro, rd, vec3(${f(x)},4.95,${f(z)}), vec3(0.17,0.23,0.17), 13, h);
  }`,
).join('\n')}
  if (conGente) {
    // Una sola llamada en bucle: escrita dos veces, el programa se duplica y la gráfica se cae.
    for (int pasada = 0; pasada < 2; pasada++) iGente(ro, rd, h, instante, pasada == 1);
  }
  return h;
}

// Luces del árbol: puntos sueltos sobre dos conos, por delante y por detrás.
vec3 arbol(vec3 ro, vec3 rd, float tMax) {
  vec2 o = ro.xz - vec2(${f(ARBOL.x)},${f(ARBOL.z)}), d = rd.xz;
  float k = ${f(ARBOL.radio / ARBOL.alto)};
  float cima = ${f(ARBOL.alto)} + 0.6;
  float yo = cima - ro.y, yd = -rd.y;
  float a = dot(d, d) - k * k * yd * yd;
  float b = dot(o, d) - k * k * yo * yd;
  float c = dot(o, o) - k * k * yo * yo;
  float q = b * b - a * c;
  if (q < 0.0) return vec3(0);
  vec3 suma = vec3(0);
  for (int i = 0; i < 2; i++) {
    float t = (-b + (i == 0 ? -1.0 : 1.0) * sqrt(q)) / a;
    if (t < 0.0 || t > tMax) continue;
    vec3 p = ro + rd * t;
    if (p.y < 0.7 || p.y > cima) continue;
    float ang = atan(p.z - ${f(ARBOL.z)}, p.x - ${f(ARBOL.x)});
    float radio = max((cima - p.y) * k, 0.1);
    vec2 uv = vec2(ang * radio / 0.3, p.y / 0.3 + ang * 1.3);
    vec2 celda = floor(uv);
    vec2 dentro = fract(uv) - 0.5 - (vec2(hash(celda), hash(celda + 9.0)) - 0.5) * 0.5;
    float punto = smoothstep(0.2, 0.08, length(dentro));
    float tono = hash(celda + 4.0);
    vec3 col = tono < 0.7 ? vec3(1.0, 0.62, 0.22) : tono < 0.9 ? vec3(1.0, 0.9, 0.72) : vec3(1.0, 0.2, 0.08);
    float titila = 0.75 + 0.25 * sin(uTiempo * 5.0 + tono * 40.0 + celda.x);
    suma += col * punto * titila * 1.7 + vec3(0.006, 0.016, 0.008) * (1.0 - punto);
  }
  float te = dot(vec3(${f(ARBOL.x)}, cima + 0.2, ${f(ARBOL.z)}) - ro, rd);
  if (te > 0.0 && te < tMax) {
    float dist = length(ro + rd * te - vec3(${f(ARBOL.x)}, cima + 0.2, ${f(ARBOL.z)}));
    suma += vec3(1.0, 0.72, 0.3) * (smoothstep(0.3, 0.0, dist) * 2.5);
  }
  return suma;
}

vec3 tinteFuego(float i) {
  float k = hash(vec2(i, 12.0));
  return k < 0.5 ? vec3(1.0, 0.6, 0.16) : k < 0.78 ? vec3(1.0, 0.86, 0.6) : vec3(0.85, 0.12, 0.07);
}
vec3 fuegos(vec3 ro, vec3 rd) {
  if (uFuegos < 0.0 || rd.z > -0.05) return vec3(0);
  float t = (-30.0 - ro.z) / rd.z;
  vec2 p = ro.xy + rd.xy * t;
  vec3 suma = vec3(0);
  for (int i = 0; i < 16; i++) {
    float n = float(i);
    float edad = uFuegos - n * 0.27 - 0.05;
    if (edad < 0.0 || edad > 2.6) continue;
    vec2 c = vec2(-22.0 + 44.0 * hash(vec2(n, 1.0)), 24.0 + 22.0 * hash(vec2(n, 2.0)));
    vec2 d = p - c + vec2(0.0, edad * edad * 1.1);
    float r = length(d), radio = (6.0 + 5.0 * hash(vec2(n, 3.0))) * (1.0 - exp(-edad * 2.6));
    if (r > radio + 1.0) continue;
    float sectores = 46.0;
    float a = atan(d.y, d.x) / 6.28318 * sectores;
    float sector = floor(a);
    float largo = radio * (0.72 + 0.28 * hash(vec2(sector, n)));
    float lado = abs(fract(a) - 0.5) * r * 6.28318 / sectores;
    float chispa = exp(-(pow(r - largo, 2.0) + lado * lado) * 22.0);
    float estela = exp(-lado * lado * 60.0) * smoothstep(largo * 0.45, largo, r) * step(r, largo) * 0.22;
    float apaga = exp(-edad * 1.3) * (0.75 + 0.25 * sin(uTiempo * 30.0 + sector));
    suma += tinteFuego(n) * (chispa * 9.0 + estela * 2.0) * apaga + tinteFuego(n) * exp(-r * r / 40.0) * 0.12 * exp(-edad * 3.0);
  }
  return suma;
}
vec3 resplandorFuegos() {
  if (uFuegos < 0.0) return vec3(0);
  vec3 suma = vec3(0);
  for (int i = 0; i < 16; i++) {
    float edad = uFuegos - float(i) * 0.27 - 0.05;
    if (edad > 0.0) suma += tinteFuego(float(i)) * exp(-edad * 2.8);
  }
  return suma * 0.09;
}

vec3 cielo(vec3 rd) {
  float y = max(rd.y, 0.0);
  vec3 c = mix(vec3(0.05, 0.036, 0.034), vec3(0.006, 0.016, 0.05), smoothstep(0.0, 0.2, y));
  c = mix(c, vec3(0.001, 0.004, 0.018), smoothstep(0.2, 0.75, y));
  vec2 p = rd.xz / (y + 0.16);
  float nube = smoothstep(0.45, 0.82, fbm(p * 1.7 + vec2(3.0, 8.0)));
  c = mix(c, mix(vec3(0.04, 0.032, 0.036), vec3(0.008, 0.015, 0.036), smoothstep(0.1, 0.5, y)), nube * 0.85);
  vec2 e = vec2(atan(rd.x, -rd.z), rd.y) * 160.0;
  float estrella = step(0.996, hash(floor(e))) * smoothstep(0.2, 0.0, length(fract(e) - 0.5)) * hash(floor(e) + 2.0);
  return c + estrella * (1.0 - nube) * smoothstep(0.15, 0.4, y) * 0.35;
}

struct Superficie { vec3 color; vec3 n; float rugosidad; float metal; vec3 emision; float espejo; vec3 p; };

float junta(float x, float ancho) { return smoothstep(0.0, ancho, min(fract(x), 1.0 - fract(x))); }

vec3 relieve(vec2 q, vec3 n, float fuerza, float escala) {
  const float e = 0.015;
  float a = fbm(q * escala);
  float b = fbm((q + vec2(e, 0.0)) * escala);
  float c = fbm((q + vec2(0.0, e)) * escala);
  vec3 t = abs(n.x) > 0.5 ? vec3(0, 0, 1) : vec3(1, 0, 0);
  vec3 u = abs(n.y) > 0.5 ? vec3(0, 0, 1) : vec3(0, 1, 0);
  return normalize(n - (t * (b - a) + u * (c - a)) / e * fuerza);
}

float mugre(vec3 p) {
  float m = 0.0;
  float cornisas[5] = float[5](4.42, 8.68, 13.9, 16.1, 21.7);
  for (int i = 0; i < 5; i++) {
    float bajo = cornisas[i] - p.y;
    if (bajo > 0.0) m += exp(-bajo * 1.7) * smoothstep(0.3, 0.85, fbm(vec2(p.x * 5.0 + float(i) * 7.0, p.y * 0.5)));
  }
  float zocalo = exp(-p.y * 2.2) * fbm(p.xy * 4.0);
  return 1.0 - clamp(m * 0.5 + zocalo * 0.6, 0.0, 0.6);
}

vec3 envejece(vec3 c, vec3 p, vec2 q) {
  float humedad = smoothstep(0.52, 0.74, fbm(q * vec2(0.55, 0.3) + 11.0));
  c *= 1.0 - 0.38 * humedad;
  float hollin = smoothstep(0.55, 0.85, fbm(vec2(q.x * 1.3, q.y * 0.16) + 29.0));
  c = mix(c, vec3(0.05, 0.042, 0.035), hollin * 0.42);
  float sal = smoothstep(0.68, 0.86, fbm(q * 1.7 + 47.0));
  c = mix(c, vec3(0.45, 0.42, 0.37), sal * 0.28);
  vec2 pieza = floor(q / vec2(1.25, 0.48));
  if (hash(pieza + 90.0) > 0.93) c *= 1.28;
  c *= 1.0 - 0.45 * smoothstep(1.1, 0.0, p.y) * fbm(q * 3.0 + 63.0);
  return c * (0.9 + 0.2 * ruido(q * 31.0));
}

vec3 silleria(vec2 p, vec3 base) {
  float fila = floor(p.y / 0.48);
  float u = p.x / 1.25 + mod(fila, 2.0) * 0.5;
  float bloque = hash(vec2(floor(u), fila));
  float j = junta(u, 0.015) * junta(p.y / 0.48, 0.04);
  float grano = fbm(p * 9.0);
  float chorreo = fbm(vec2(p.x * 2.3, p.y * 0.22));
  return base * (0.82 + 0.3 * bloque) * (0.72 + 0.56 * grano) * (0.82 + 0.34 * chorreo) * mix(0.55, 1.0, j);
}

vec3 ladrillo(vec2 p) {
  float fila = floor(p.y / 0.11);
  float u = p.x / 0.3 + mod(fila, 2.0) * 0.5;
  float uno = hash(vec2(floor(u), fila));
  float j = junta(u, 0.05) * junta(p.y / 0.11, 0.12);
  vec3 c = mix(vec3(0.22, 0.045, 0.026), vec3(0.38, 0.11, 0.055), uno);
  c *= (0.75 + 0.5 * fbm(p * 2.1)) * (0.85 + 0.3 * fbm(vec2(p.x * 1.7, p.y * 0.2)));
  return mix(vec3(0.2, 0.15, 0.11), c, j);
}

// Huecos de la fachada: centro y media medida del que contiene a p, con margen para el marco.
bool hueco(vec2 p, float z, out vec2 c, out vec2 m, out float id) {
  bool central = abs(p.x) < ${f(FRENTE_CENTRAL)};
  float x0 = central ? -3.046 : -18.28, n = central ? 2.0 : 12.0;
  if (!central && p.y > 4.4 && z > 0.3) return false;
  float i = clamp(floor((p.x - x0) / 3.046 + 0.5), 0.0, n);
  float cx = x0 + i * 3.046;
  float piso;
  if (p.y < 4.4) { piso = 0.0; c = vec2(cx, 1.95); m = vec2(0.7, 1.75); }
  else if (p.y < 9.4) { piso = 1.0; c = vec2(cx, 7.05); m = vec2(0.66, 1.42); }
  else { piso = 2.0; c = vec2(cx, 11.45); m = vec2(0.6, 1.14); }
  id = hash(vec2(cx, piso));
  if (!central && abs(cx) < ${f(FRENTE_CENTRAL)} + 0.9) return false;
  vec2 d = abs(p - c) - m;
  return d.x < 0.24 && d.y < 0.24;
}

float fueraDelHueco(vec2 p, vec2 c, vec2 m, bool arco) {
  vec2 d = p - c;
  if (arco && d.y > m.y - m.x) return length(vec2(d.x, d.y - (m.y - m.x))) - m.x;
  vec2 q = abs(d) - m;
  return max(q.x, q.y);
}

void ventana(vec3 rd, vec2 c, vec2 m, float id, bool arco, inout Superficie s) {
  vec3 p = s.p;
  float hondo = 0.32;
  vec3 q = p + rd * (hondo / max(-rd.z, 0.05));
  if (fueraDelHueco(q.xy, c, m, arco) > 0.0) {
    s.color = vec3(0.4, 0.33, 0.24) * (0.7 + 0.5 * fbm(q.xy * 8.0));
    vec2 d = (q.xy - c) / m;
    s.n = abs(d.x) > abs(d.y) ? vec3(-sign(d.x), 0, 0) : vec3(0, -sign(d.y), 0);
    s.p = mix(p, q, 0.5);
    return;
  }
  s.p = vec3(q.xy, p.z + 0.02);
  vec2 u = (q.xy - c) / m;
  float marco = max(step(0.9, abs(u.x)), step(0.93, abs(u.y)));
  marco = max(marco, step(abs(u.x), 0.045));
  marco = max(marco, step(abs(fract(u.y * 1.5 + 0.5) - 0.5), 0.028));
  if (marco > 0.5) { s.color = vec3(0.13, 0.09, 0.055); s.rugosidad = 0.5; return; }
  s.color = vec3(0.004);
  s.rugosidad = 0.05;
  s.espejo = 0.06;
  if (id < 0.56) {
    vec3 sala = q + rd * 0.9 / max(-rd.z, 0.1);
    vec2 v = (sala.xy - c) / m;
    float cortina = smoothstep(0.35, 0.75, abs(v.x) + 0.12 * sin(v.x * 26.0 + id * 40.0));
    float techo = 0.45 + 0.75 * smoothstep(-0.8, 0.9, v.y);
    vec3 tono = id < 0.2 ? vec3(1.0, 0.5, 0.17) : id < 0.42 ? vec3(1.0, 0.66, 0.34) : vec3(0.82, 0.78, 0.66);
    float lampara = smoothstep(0.35, 0.0, length((v - vec2(0.2 - id, 0.35)) * vec2(1.0, 1.4)));
    s.emision = tono * (techo * mix(1.0, 0.45, cortina) * (0.6 + 0.6 * fbm(v * 2.3 + id * 20.0)) + lampara * 1.6)
      * (0.35 + 1.7 * hash(vec2(id, 7.0)));
  }
}

void ventanaLateral(vec3 p, inout Superficie s) {
  vec2 q = vec2(abs(s.n.x) > 0.5 ? p.z : p.x, p.y);
  vec2 celda = floor(vec2(q.x / 2.4, q.y / 3.3));
  vec2 u = vec2(fract(q.x / 2.4) - 0.5, fract(q.y / 3.3) - 0.5) * vec2(2.4, 3.3);
  float tono = hash(celda + 31.0);
  bool bajo = q.y < 3.6;
  vec2 m = bajo ? vec2(1.0, 1.25) : vec2(0.52, 0.98);
  vec2 d = abs(u) - m;
  if (max(d.x, d.y) > 0.16) return;
  if (max(d.x, d.y) > 0.0) { s.color = vec3(0.42, 0.35, 0.27); return; }
  if (abs(u.x) < 0.04 || abs(u.y - 0.25) < 0.04) { s.color = vec3(0.05, 0.035, 0.025); return; }
  s.color = vec3(0.004); s.rugosidad = 0.05; s.espejo = 0.06;
  if (bajo) s.emision = mix(vec3(1.0, 0.75, 0.45), vec3(0.8, 0.9, 1.0), tono) * (1.4 + 2.0 * fbm(q * 3.0));
  else if (tono < 0.3) s.emision = vec3(1.0, 0.6, 0.28) * (0.4 + 2.4 * hash(celda)) * (0.6 + 0.6 * fbm(q * 2.0));
  if (q.y > 3.4 && q.y < 4.1 && s.n.x < -0.5) {
    float letra = step(0.55, hash(floor(q * vec2(4.0, 2.0))));
    s.emision += (tono < 0.5 ? vec3(1.0, 0.07, 0.04) : vec3(0.15, 0.9, 0.55)) * letra * 4.0;
  }
}

void fachadaCalle(inout Superficie s) {
  vec3 p = s.p;
  float u = abs(s.n.x) > 0.5 ? p.z : p.x;
  int lado = p.x < CX ? 0 : 1;
  float fila = clamp(floor((p.z - CZ0) / CLOTE), 0.0, ${f(CALLE.lotes - 1)});
  float lote = fila + float(lado) * 37.0;
  float alto = p.z < CZ0 + 14.0 && abs(p.x - CX) > CM + 12.0 ? 18.0 : ALTOS[int(fila) * 2 + lado];
  float tono = hash(vec2(lote, 5.0));
  vec3 base = tono < 0.3 ? vec3(0.55, 0.45, 0.3) : tono < 0.52 ? vec3(0.55, 0.52, 0.46) : tono < 0.7 ? vec3(0.45, 0.25, 0.09)
    : tono < 0.84 ? vec3(0.36, 0.11, 0.07) : vec3(0.3, 0.28, 0.25);
  s.color = envejece(base * (0.75 + 0.45 * fbm(vec2(u, p.y) * 1.7)) * mugre(p), p, vec2(u, p.y));

  if (p.y >= 4.05 && p.y < 4.32) { s.color *= 1.5; return; }
  if (p.y < 4.05) {
    float vano = floor(u / 3.5), fu = mod(u, 3.5), k = hash(vec2(vano, lote));
    if (p.y > 3.1 && p.y < 3.95 && fu > 0.15 && fu < 3.35) {
      vec3 fondo = k < 0.3 ? vec3(0.015) : k < 0.5 ? vec3(0.22, 0.015, 0.012) : k < 0.7 ? vec3(0.012, 0.04, 0.16) : vec3(0.3, 0.24, 0.14);
      s.color = fondo;
      float letra = step(0.5, hash(floor(vec2(u * 6.0, p.y * 8.0)))) * step(abs(p.y - 3.52), 0.19) * step(0.5, fu) * step(fu, 3.0);
      s.emision = letra * (k < 0.5 ? vec3(1.0, 0.8, 0.42) : vec3(0.85, 0.92, 1.0)) * 1.4 + fondo * step(0.55, hash(vec2(vano, 9.0)));
    } else if (p.y < 2.95 && fu > 0.3 && fu < 3.2) {
      if (k < 0.8) {
        vec3 tinte = k < 0.45 ? vec3(1.0, 0.72, 0.4) : k < 0.65 ? vec3(0.82, 0.9, 1.0) : vec3(1.0, 0.55, 0.62);
        float genero = 0.3 + 0.7 * step(0.16, fract(p.y * 1.5)) * ruido(vec2(u * 5.0, p.y * 4.0));
        bool marco = abs(fract(fu * 1.05) - 0.5) > 0.47 || p.y < 0.35;
        s.color = vec3(0.012);
        float columna = mod(u, 0.72) - 0.36;
        float maniqui = step(length(vec2(columna * 2.6, max(abs(p.y - 1.25) - 0.45, 0.0))), 0.42) * step(0.45, hash(vec2(floor(u / 0.72), vano)));
        marco = marco || abs(mod(fu, 0.97) - 0.48) > 0.455;
        float foco = 0.35 + 0.65 * smoothstep(0.4, 2.8, p.y);
        s.emision = marco ? vec3(0) : tinte * genero * foco * (0.2 + 0.55 * ruido(vec2(u * 0.9, p.y * 0.8))) * (1.0 - 0.85 * maniqui);
        s.rugosidad = 0.1;
      } else {
        s.color = vec3(0.1, 0.095, 0.1) * (0.55 + 0.45 * step(0.5, fract(p.y * 9.0))) * (0.6 + 0.7 * fbm(vec2(u, p.y) * 3.0));
      }
    }
    return;
  }
  float piso = floor((p.y - 4.4) / 3.2), yy = mod(p.y - 4.4, 3.2), fu = mod(u, 2.6) - 1.3;
  if (p.y > alto - 0.9) { s.color *= 1.25; return; }
  if (yy > 0.1 && yy < 2.45 && abs(fu) < 0.62) {
    float k = hash(vec2(floor(u / 2.6) * 7.0 + piso, lote));
    if (abs(fu) > 0.52 || yy > 2.34 || yy < 0.2) s.color = vec3(0.6, 0.57, 0.5);
    else if (abs(fu) < 0.035 || abs(yy - 1.55) < 0.03) s.color = vec3(0.35, 0.33, 0.28);
    else {
      s.color = vec3(0.006);
      s.rugosidad = 0.05;
      s.espejo = 0.06;
      if (k < 0.3) {
        s.emision = (k < 0.18 ? vec3(1.0, 0.58, 0.24) : vec3(0.85, 0.82, 0.7)) * (0.35 + 1.6 * hash(vec2(k, 3.0)))
          * (0.55 + 0.7 * fbm(vec2(fu * 3.0 + floor(u / 2.6), yy * 1.6)));
      } else if (k > 0.72 && yy > 1.1) {
        s.color = vec3(0.13, 0.1, 0.07) * (0.55 + 0.45 * step(0.5, fract(p.y * 13.0)));
        s.espejo = 0.0;
      }
    }
  } else if (yy >= 2.45 && yy < 2.68 && abs(fu) < 0.82) s.color *= 1.35;
  if (abs(fu) > 1.22) s.color *= 0.72;
}

// Cada finca tiene su tejado: teja, pizarra o azotea, con sus hileras, chimeneas y claraboyas.
void tejado(inout Superficie s) {
  vec3 p = s.p;
  vec2 finca = floor(p.xz / vec2(7.5, 9.0));
  float k = hash(finca + 3.0);
  vec3 base = k < 0.6 ? vec3(0.22, 0.085, 0.045) : k < 0.8 ? vec3(0.1, 0.095, 0.1) : vec3(0.26, 0.19, 0.12);
  float hileras = k < 0.6 ? 0.7 + 0.45 * abs(sin(p.x * 8.0 + k * 9.0)) : 1.0;
  float junta = 1.0 - 0.6 * step(0.94, max(fract(p.x / 7.5), fract(p.z / 9.0)));
  s.color = base * hileras * junta * (0.45 + 1.1 * fbm(p.xz * 0.45));
  vec2 caja = floor(p.xz / 2.4);
  float chimenea = step(0.86, hash(caja + 41.0)) * step(max(abs(fract(p.x / 2.4) - 0.5), abs(fract(p.z / 2.4) - 0.5)), 0.2);
  s.color = mix(s.color, vec3(0.3, 0.27, 0.22), chimenea);
  float claraboya = step(0.95, hash(caja)) * step(length(fract(p.xz / 2.4) - 0.5), 0.17);
  s.emision = vec3(1.0, 0.72, 0.4) * claraboya * 2.2 + s.color * vec3(0.5, 0.4, 0.36);
}

Superficie material(Hit h, vec3 ro, vec3 rd) {
  vec3 p = ro + rd * h.t;
  Superficie s = Superficie(vec3(0.3), h.n, 0.8, 0.0, vec3(0), 0.0, p);
  vec2 q = abs(h.n.x) > 0.5 ? p.zy : abs(h.n.y) > 0.5 ? p.xz : p.xy;
  vec3 piedra = vec3(0.55, 0.45, 0.31);

  if (h.mat == ${MAT.muro} || h.mat == ${MAT.zocalo} || (h.mat == ${MAT.piedra} && p.z > 0.49 && p.z < 0.51 && h.n.z > 0.5)) {
    if (h.mat == ${MAT.muro}) s.color = ladrillo(q);
    else if (h.mat == ${MAT.zocalo}) {
      s.color = silleria(q, vec3(0.34, 0.29, 0.23)) * mix(0.35, 1.0, junta(q.y / 0.55, 0.09));
    } else s.color = silleria(q, piedra);
    if (h.n.z > 0.5 && abs(p.x) < 19.4) {
      vec2 c, m; float id;
      if (hueco(p.xy, p.z, c, m, id)) {
        bool arco = p.y < 4.4;
        float d = fueraDelHueco(p.xy, c, m, arco);
        if (d <= 0.0) ventana(rd, c, m, id, arco, s);
        else if (d < 0.2) {
          s.color = silleria(q, piedra * 1.08) * mix(0.6, 1.0, smoothstep(0.0, 0.05, d) * smoothstep(0.2, 0.15, d));
          s.n = normalize(vec3((p.xy - c) * (d < 0.05 ? -0.6 : d > 0.15 ? 0.6 : 0.0), 1.0));
        }
      }
    }
  } else if (h.mat == ${MAT.piedra}) {
    s.color = silleria(q, piedra);
  } else if (h.mat == ${MAT.hierro}) {
    s.color = vec3(0.02, 0.022, 0.028); s.rugosidad = 0.35; s.metal = 0.7; s.espejo = 0.05;
  } else if (h.mat == ${MAT.oro}) {
    s.color = vec3(0.8, 0.52, 0.16); s.rugosidad = 0.28; s.metal = 1.0; s.espejo = 0.4;
  } else if (h.mat == ${MAT.teja}) {
    tejado(s);
  } else if (h.mat == ${MAT.calle}) {
    fachadaCalle(s);
  } else if (h.mat == ${MAT.lateral}) {
    float edificio = hash(floor(p.xz / 13.0));
    vec3 tono = edificio < 0.4 ? vec3(0.36, 0.24, 0.13) : edificio < 0.7 ? vec3(0.3, 0.14, 0.08) : vec3(0.44, 0.38, 0.28);
    s.color = tono * (0.75 + 0.5 * fbm(q * 3.0));
    if (s.n.y > 0.5) {
      tejado(s);
    } else {
      ventanaLateral(p, s);
      // Resplandor de la calle que sube por las fachadas.
      s.emision += s.color * vec3(1.0, 0.55, 0.2) * 2.4 * exp(-p.y / 7.0);
    }
  } else if (h.mat == 14) {
    float t = fract(h.id * 7.3);
    s.color = t < 0.5 ? vec3(0.012, 0.008, 0.006) : t < 0.8 ? vec3(0.05, 0.028, 0.012) : t < 0.92 ? vec3(0.22, 0.15, 0.07) : vec3(0.18);
    s.color *= 0.6 + 0.8 * ruido(p.xy * 90.0);
    s.rugosidad = 0.5;
  } else if (h.mat == 15) {
    float imagen = smoothstep(0.02, 0.0, abs(fract(p.x * 11.0) - 0.5) - 0.12);
    s.color = vec3(0.01);
    s.emision = mix(vec3(0.16, 0.26, 0.55), vec3(1.0, 0.72, 0.38), imagen) * 1.15;
  } else if (h.mat == 16) {
    vec2 d = enTela(p.xy, h.id, uTiempo);
    float trama = 0.82 + 0.36 * ruido(d * 55.0);
    if (h.id > 0.0) s.color = d.y > 0.55 && d.y < 1.65 ? vec3(0.42, 0.24, 0.015) : vec3(0.2, 0.01, 0.008);
    else {
      vec2 estrella = fract(d * vec2(2.9, 2.4)) - 0.5;
      s.color = mix(vec3(0.17, 0.008, 0.016), vec3(0.42), step(length(estrella), 0.12) * step(abs(d.y - 1.0), 0.45));
    }
    s.color *= trama;
    s.rugosidad = 0.45;
  } else if (h.mat == 17 || h.mat == 18 || h.mat == 19) {
    float t = fract(h.id * (h.mat == 17 ? 3.1 : h.mat == 18 ? 5.7 : 9.9));
    vec3 prenda = t < 0.45 ? vec3(0.012, 0.013, 0.02) : t < 0.65 ? vec3(0.025, 0.045, 0.085) : t < 0.8 ? vec3(0.11, 0.02, 0.018)
      : t < 0.9 ? vec3(0.19, 0.14, 0.09) : vec3(0.3, 0.29, 0.27);
    s.color = (h.mat == 17 ? prenda * 0.6 : prenda) * (0.7 + 0.6 * ruido(p.xy * 60.0));
    s.rugosidad = 0.9;
  } else if (h.mat >= 20 && h.mat <= 22) {
    float t = fract(h.id * 13.7);
    if (h.mat == 22) s.color = vec3(0.75);
    else if (h.mat == 21) s.color = vec3(0.5, 0.012, 0.01);
    else s.color = (t < 0.25 ? vec3(0.55, 0.04, 0.25) : t < 0.5 ? vec3(0.04, 0.3, 0.55) : t < 0.75 ? vec3(0.6, 0.4, 0.02) : vec3(0.1, 0.45, 0.08))
      * (0.2 + 0.55 * ruido(p.xy * 60.0));
    s.rugosidad = 0.7;
  } else if (h.mat == 8) {
    float borde = min(p.y - 14.6, (17.05 - abs(p.x) * 0.462 - p.y) * 0.9);
    s.color = silleria(q, borde < 0.32 ? piedra * 1.15 : piedra * 0.82);
    if (borde < 0.32) s.n = normalize(vec3(sign(p.x) * 0.3, borde > 0.16 ? -0.5 : 0.6, 1.0));
    else s.color *= 1.0 - 0.3 * step(0.62, fbm(p.xy * 3.5)) * step(length((p.xy - vec2(0.0, 15.55)) * vec2(0.6, 1.0)), 0.8);
  } else if (h.mat == 9) {
    vec2 u = p.xy - vec2(0.0, 19.15);
    float r = length(u);
    if (r < 1.95) {
      vec2 uv = u / 1.95 * 0.485 + 0.5;
      vec3 t = pow(textureLod(uEsfera, vec2(uv.x, uv.y), 0.0).rgb, vec3(2.2));
      float a = atan(u.x, u.y);
      float al = uMinutos * 0.10472, ac = uMinutos * 0.008727;
      vec2 ul = vec2(cos(al) * u.x - sin(al) * u.y, sin(al) * u.x + cos(al) * u.y);
      vec2 uc = vec2(cos(ac) * u.x - sin(ac) * u.y, sin(ac) * u.x + cos(ac) * u.y);
      float larga = step(abs(ul.x), 0.055 * (1.0 - ul.y / 1.85)) * step(-0.3, ul.y) * step(ul.y, 1.66);
      float corta = step(abs(uc.x), 0.1 * (1.0 - uc.y / 1.7)) * step(-0.24, uc.y) * step(uc.y, 1.1);
      float eje = step(r, 0.13);
      t *= 1.0 - max(larga, corta);
      s.color = vec3(0.02);
      s.emision = mix(t * t * 0.95, vec3(0.2, 0.12, 0.03), eje) * (0.92 + 0.16 * fbm(u * 3.0 + a));
      s.espejo = 0.04;
    } else {
      float anillo = (r - 1.95) / 0.53;
      bool dorado = anillo < 0.3;
      s.color = dorado ? vec3(0.8, 0.52, 0.16) : silleria(q, piedra * 1.1);
      s.metal = dorado ? 1.0 : 0.0; s.rugosidad = dorado ? 0.3 : 0.8; s.espejo = dorado ? 0.2 : 0.0;
      float perfil = dorado ? cos(anillo / 0.3 * 3.14159) : cos((anillo - 0.3) / 0.7 * 3.14159);
      s.n = normalize(vec3(-normalize(u) * perfil * 0.8, 0.7));
    }
  } else if (h.mat == 10) {
    float t = h.id;
    s.color = t < 0.45 ? vec3(0.012, 0.012, 0.017) : t < 0.65 ? vec3(0.03, 0.045, 0.1) : t < 0.75 ? vec3(0.2, 0.018, 0.012)
      : t < 0.88 ? vec3(0.09, 0.06, 0.04) : vec3(0.28, 0.25, 0.22);
    float pliegue = fbm(vec2(p.x * 16.0 + h.id * 30.0, p.y * 7.0));
    s.color *= (0.6 + 0.8 * pliegue) * (0.85 + 0.3 * ruido(p.xy * 70.0));
    s.n = relieve(p.xy, s.n, 0.012, 14.0);
    s.rugosidad = 0.85;
  } else if (h.mat == 11) {
    s.color = h.id < 0.5 ? vec3(0.32, 0.16, 0.09) : vec3(0.05, 0.03, 0.02);
    if (h.id > 0.88) s.color = vec3(0.14, 0.028, 0.022);
  } else if (h.mat == 12) {
    vec2 g = p.xz;
    float fila = floor(g.y / 0.6);
    vec2 losa = vec2(floor(g.x / 1.2 + mod(fila, 2.0) * 0.5), fila);
    float j = junta(g.x / 1.2 + mod(fila, 2.0) * 0.5, 0.012) * junta(g.y / 0.6, 0.024);
    float charco = smoothstep(0.42, 0.6, fbm(g * 0.19 + 4.0));
    s.color = vec3(0.075, 0.065, 0.055) * (0.6 + 0.8 * hash(losa)) * (0.6 + 0.8 * fbm(g * 11.0)) * mix(0.35, 1.0, j);
    s.color *= mix(0.45, 1.0, 1.0 - charco);
    s.rugosidad = mix(mix(0.3, 0.16, ruido(g * 2.0)), 0.015, charco);
    s.espejo = mix(0.22, 0.85, charco) * mix(0.5, 1.0, j);
    if (p.z < -9.0 || abs(p.x) > 30.0 || p.z > CZ1) {
      vec2 gt = g + (vec2(fbm(g * 0.021), fbm(g * 0.021 + 17.0)) - 0.5) * 26.0;
      vec2 manzana = abs(fract((gt + vec2(9.0, 4.0)) / vec2(34.0, 31.0)) - 0.5) * vec2(34.0, 31.0);
      float via = smoothstep(5.5, 2.5, min(17.0 - manzana.x, 15.5 - manzana.y));
      vec2 farol = fract(g / 7.0) - 0.5;
      s.emision = vec3(1.0, 0.58, 0.22) * (via * (smoothstep(0.14, 0.04, length(farol)) * 7.0 + 0.55 + 0.4 * fbm(g * 0.3)) + 0.02);
    }
    float cerco = smoothstep(0.55, 0.75, fbm(g * 0.7 + 21.0));
    s.color *= 1.0 - 0.4 * cerco * (1.0 - charco);
    float chicle = step(0.9, hash(floor(g / 0.16) + 5.0)) * smoothstep(0.05, 0.03, length(fract(g / 0.16) - 0.5) * 0.16);
    s.color = mix(s.color, vec3(0.018), chicle);
    float grieta = smoothstep(0.012, 0.0, abs(fbm(g * 0.9 + 33.0) - 0.5));
    s.color *= 1.0 - 0.6 * grieta;
    vec2 celdaPapel = floor(g / 0.3);
    float suerte = hash(celdaPapel + 77.0);
    float giro = suerte * 40.0;
    vec2 dentro = mat2(cos(giro), -sin(giro), sin(giro), cos(giro)) * ((fract(g / 0.3) - 0.5) * 0.3);
    if (suerte > 0.93 - 0.3 * uFiesta && max(abs(dentro.x), abs(dentro.y) * 1.8) < 0.04 + 0.04 * hash(celdaPapel)) {
      float tono = hash(celdaPapel + 3.0);
      s.color = uFiesta > 0.5 && tono < 0.6 ? (tono < 0.2 ? vec3(0.6, 0.05, 0.05) : tono < 0.4 ? vec3(0.7, 0.5, 0.08) : vec3(0.1, 0.2, 0.55))
        : vec3(0.3, 0.28, 0.24) * (0.4 + tono);
      s.espejo = 0.02;
      s.rugosidad = 0.8;
    }
    s.n = normalize(vec3((fbm(g * 5.0) - 0.47) * 0.06 * (1.0 - charco), 1.0, (fbm(g * 5.0 + 30.0) - 0.47) * 0.06 * (1.0 - charco)));
  } else if (h.mat == 13) {
    s.emision = vec3(1.0, 0.56, 0.2) * 3.2;
  }
  if ((h.mat == ${MAT.muro} || h.mat == ${MAT.zocalo} || h.mat == ${MAT.piedra} || h.mat == 8) && s.espejo == 0.0) {
    s.color = envejece(s.color * mugre(p), p, q) * mix(1.0, 0.55, uCierre);
    // El cuerpo del edificio queda un escalón por debajo de la torre para que mande el reloj.
    s.color *= mix(0.64, 1.0, smoothstep(14.4, 16.2, p.y));
    s.n = relieve(q, s.n, h.mat == ${MAT.muro} ? 0.004 : 0.007, h.mat == ${MAT.muro} ? 9.0 : 6.0);
  }
  // Vista desde lo alto, a la calle le falta el resplandor que sí tiene el mapa: sin esto se apaga al bajar.
  if (p.z > CZ0 && abs(p.x - CX) < CM + 0.5) s.emision += s.color * vec3(1.0, 0.55, 0.2) * 0.8 * uVuelo * exp(-p.y / 8.0);
  return s;
}

// De todas las luces se elige una por muestra, según lo que aportaría sin sombra.
vec3 luzDirecta(Superficie s, vec3 rd, float instante) {
  float suma = 0.0, pesoElegido = 0.0;
  vec3 elegida = vec3(0);
  int cual = -1;
  for (int i = 0; i < NL; i++) {
    vec3 l = LP[i] - s.p;
    float d2 = dot(l, l);
    // Una luz lejana y débil no cambia nada y cuesta lo mismo que una cercana.
    if (d2 > 3600.0 && LC[i].r < 120.0) continue;
    l /= sqrt(d2);
    float ndl = dot(s.n, l);
    if (ndl <= 0.0) continue;
    float cono = LK[i] < 0.0 ? 1.0 : smoothstep(LK[i], LK[i] + 0.35, dot(-l, LD[i]));
    if (cono <= 0.0) continue;
    vec3 hv = normalize(l - rd);
    float brillo = pow(max(dot(s.n, hv), 0.0), 2.0 / max(s.rugosidad * s.rugosidad, 0.01)) * (0.04 + s.metal);
    vec3 aporte = LC[i] * cono * ndl / (d2 + 1.0) * (s.color * (1.0 - s.metal) + s.color * brillo * s.metal * 6.0 + brillo * (1.0 - s.metal));
    float peso = dot(aporte, vec3(0.3, 0.6, 0.1));
    suma += peso;
    if (peso > 0.0 && azar() * suma < peso) { cual = i; elegida = aporte; pesoElegido = peso; }
  }
  if (cual < 0) return vec3(0);
  vec3 punto = LP[cual] + (vec3(azar(), azar(), azar()) - 0.5) * LR[cual] * 2.0;
  vec3 l = punto - s.p;
  float d = length(l);
  vec3 origen = s.p + s.n * 0.012;
  if (traza(origen, l / d, d - 0.35, instante, s.p.y < 2.6).mat != 0) return vec3(0);
  return elegida * suma / pesoElegido;
}

vec3 sombrea(Superficie s, vec3 rd, float instante) {
  float arriba = 0.5 + 0.5 * s.n.y;
  vec3 ambiente = mix(vec3(0.05, 0.028, 0.016), vec3(0.022, 0.032, 0.07), arriba);
  float oclusion = 1.0;
  if (s.p.z < 1.0 && abs(s.p.x) < 20.0) {
    float bajoCornisa = min(min(abs(s.p.y - 4.3), abs(s.p.y - 13.8)), abs(s.p.y - 21.6));
    oclusion = 0.45 + 0.55 * smoothstep(0.0, 0.9, bajoCornisa);
  }
  if (s.p.y < 0.5) oclusion *= 0.5 + s.p.y;
  return s.emision + s.color * (ambiente * oclusion * 0.4 + resplandorFuegos()) + luzDirecta(s, rd, instante);
}

vec3 haciaElHemisferio(vec3 n) {
  float a = azar() * 6.28318, r2 = azar();
  vec3 t = normalize(cross(abs(n.y) > 0.9 ? vec3(1, 0, 0) : vec3(0, 1, 0), n));
  vec3 u = cross(n, t);
  return normalize((t * cos(a) + u * sin(a)) * sqrt(r2) + n * sqrt(1.0 - r2));
}

vec3 bruma(vec3 ro, vec3 rd, float tMax) {
  vec3 suma = vec3(0);
  for (int i = 0; i < NL - 4; i++) {
    if (LK[i] >= 0.0 || LR[i] > 0.9) continue;
    vec3 o = ro - LP[i];
    float b = dot(o, rd);
    float h = sqrt(max(dot(o, o) - b * b, 0.02));
    float v = (atan((tMax + b) / h) - atan(b / h)) / h;
    suma += LC[i] * v;
  }
  return suma * 0.00042;
}

void main() {
  semilla = uint(gl_FragCoord.x) * 1973u + uint(gl_FragCoord.y) * 9277u + uint(uMuestra) * 26699u + uint(uFrame) * 7919u;
  azar();
  vec2 reparto = vec2(hash(gl_FragCoord.xy), hash(gl_FragCoord.xy + 71.0));
  vec2 salto = fract(reparto + uMuestra * vec2(0.7548777, 0.5698403));
  vec2 uv = (gl_FragCoord.xy + salto - 0.5) / uRes * 2.0 - 1.0;
  vec3 dir = uFrente + uDer * uv.x * uTan * uRes.x / uRes.y + uArr * (uv.y + uSubida * 2.0) * uTan;
  vec2 lente = fract(reparto.yx + uMuestra * vec2(0.5698403, 0.7548777) + vec2(azar(), azar()) * 0.05);
  float a = lente.x * 6.28318, r = sqrt(lente.y) * uApertura;
  vec3 pos = mix(uPos, uPos2, azar());
  vec3 ro = pos + uDer * cos(a) * r + uArr * sin(a) * r;
  vec3 rd = normalize(pos + dir * uFoco - ro);
  float instante = azar() - 0.5;

  mapa = uVuelo >= 1.0 || (uVuelo > 0.0 && azar() < uVuelo);
  Hit h = traza(ro, rd, 400.0, instante, true);
  vec3 col;
  float tAire = -1.0;
  if (mapa && rd.y < -0.0005) {
    float t;
    vec3 aire = vistaMapa(vec3(-ro.x, ro.y, -ro.z), vec3(-rd.x, rd.y, -rd.z), 2.0 * uTan / uRes.y, uDist, t);
    vec3 toca = ro + rd * t;
    // Gana el mapa si su edificio queda por delante, o si donde toca el suelo ya no hay obra propia.
    if (t < h.t - 0.05 || ((h.mat == 12 || h.mat == 0) && !ocupado(-toca.xz))) { tAire = t; col = aire; }
  }
  if (tAire < 0.0 && h.mat == 0) {
    col = cielo(rd) + fuegos(ro, rd);
  } else if (tAire < 0.0) {
    Superficie s = material(h, ro, rd);
    col = sombrea(s, rd, instante);
    if (s.metal < 0.5 && h.mat != 9 && h.mat != 13 && h.mat != 15 && azar() < 0.5) {
      vec3 origen = s.p + h.n * 0.015;
      vec3 d = haciaElHemisferio(s.n);
      Hit hr = traza(origen, d, 45.0, instante, false);
      vec3 llega = cielo(d);
      if (hr.mat != 0) {
        Superficie otra = material(hr, origen, d);
        llega = otra.emision * 0.6 + luzDirecta(otra, d, instante);
      }
      col += s.color * min(llega, vec3(3.0)) * 2.2;
    }
    if (s.espejo > 0.0) {
      vec3 dr = reflect(rd, s.n);
      dr = normalize(dr + (vec3(azar(), azar(), azar()) - 0.5) * s.rugosidad * vec3(0.5, 1.6, 0.5));
      if (dot(dr, h.n) > 0.0 || h.mat == 9) {
        vec3 origen = s.p + h.n * 0.015;
        Hit h2 = traza(origen, dr, 300.0, instante, h.mat == 12);
        vec3 reflejo = h2.mat == 0 ? cielo(dr) : sombrea(material(h2, origen, dr), dr, instante);
        reflejo += arbol(origen, dr, h2.t) + adornos(origen, dr, h2.t);
        float fresnel = s.espejo * mix(0.35, 1.0, pow(1.0 - max(dot(-rd, s.n), 0.0), 4.0));
        col += reflejo * mix(vec3(1.0), s.color * 1.4, s.metal) * fresnel;
      }
    }
  }
  float tMax = tAire >= 0.0 ? tAire : h.mat == 0 ? 120.0 : h.t;
  col += arbol(ro, rd, tMax) + adornos(ro, rd, tMax);
  // El mapa ya trae su propia bruma.
  if (tAire < 0.0) {
    col += bruma(ro, rd, tMax);
    col = mix(col, vec3(0.02, 0.022, 0.035), 1.0 - exp(-max(tMax - 40.0, 0.0) * 0.0018));
  }
  salida = vec4(min(col, vec3(9.0)), 1.0);
}
`;
