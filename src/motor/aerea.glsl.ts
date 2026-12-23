import {MITAD_CENTRO, MITAD_REGION, SOL} from './mapas';

const rad = (g: number) => (g * Math.PI) / 180;
const la = rad(SOL.lat);
const lo = rad(SOL.lon);
const v3 = (...v: number[]) => `vec3(${v.map((n) => n.toFixed(8)).join(',')})`;

export const aerea = () => `#version 300 es
precision highp float;
precision highp int;

uniform vec2 uRes;
uniform float uMuestra, uFrame, uTiempo, uTan;
uniform vec4 uCam0, uCam1; // distancia al objetivo, inclinación, rumbo, subida del encuadre
uniform sampler2D uMundo, uEuropa, uRegion, uCentro;
out vec4 salida;

#define R 6371000.0
#define MR ${MITAD_REGION.toFixed(1)}
#define MC ${MITAD_CENTRO.toFixed(1)}
const vec3 ESTE = ${v3(-Math.sin(lo), Math.cos(lo), 0)};
const vec3 ARRIBA = ${v3(Math.cos(la) * Math.cos(lo), Math.cos(la) * Math.sin(lo), Math.sin(la))};
const vec3 NORTE = ${v3(-Math.sin(la) * Math.cos(lo), -Math.sin(la) * Math.sin(lo), Math.cos(la))};
const vec3 SODIO = vec3(1.0, 0.55, 0.2);
const vec3 CALIDA = vec3(1.0, 0.74, 0.44);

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

// Trama de calles inventada donde no llega el mapa real, para que la ciudad no acabe en un borde.
float trama(vec2 p, float huella) {
  vec2 barrio = floor(p / 700.0);
  float a = hash(barrio) * 1.57;
  vec2 q = mat2(cos(a), -sin(a), sin(a), cos(a)) * p;
  vec2 calle = abs(fract(q / vec2(64.0, 92.0)) - 0.5) * vec2(64.0, 92.0);
  float ancho = max(4.0, huella * 0.7);
  float lineas = max(smoothstep(ancho, 0.0, 32.0 - calle.x), smoothstep(ancho, 0.0, 46.0 - calle.y));
  float farolas = 0.35 + 1.3 * pow(ruido(q / 14.0), 3.0);
  return mix(lineas * farolas, 0.14, smoothstep(12.0, 50.0, huella));
}

vec3 ciudad(vec2 p, float huella) {
  vec2 ur = p / (2.0 * MR) + 0.5;
  float borde = smoothstep(0.5, 0.36, max(abs(ur.x - 0.5), abs(ur.y - 0.5)));
  vec4 reg = textureLod(uRegion, ur, clamp(log2(huella / 6.8), 0.0, 3.4));
  float densidad = textureLod(uRegion, ur, 6.0).r;
  densidad = clamp(densidad * 3.2, 0.0, 1.0) * smoothstep(12500.0, 2500.0, length(p * vec2(1.0, 0.85))) + 0.75 * smoothstep(5200.0, 1200.0, length(p));
  densidad *= 0.45 + 1.1 * fbm(p / 900.0);
  vec3 c = vec3(0.003, 0.0045, 0.012) + vec3(0.016, 0.017, 0.034) * densidad;
  c += SODIO * trama(p, huella) * densidad * 1.5;
  c += mix(SODIO, CALIDA, 0.4) * reg.r * (1.5 + 2.5 * smoothstep(20.0, 150.0, huella)) * borde;
  float punto = pow(hash(floor(p / max(18.0, huella))), 24.0);
  c += CALIDA * punto * densidad * 7.0;
  return c;
}

float altura(vec2 p) {
  vec2 uc = p / (2.0 * MC) + 0.5;
  return texelFetch(uCentro, clamp(ivec2(uc * 4096.0), ivec2(0), ivec2(4095)), 0).g * 64.0;
}

vec3 calle(vec2 p, float huella) {
  vec2 uc = p / (2.0 * MC) + 0.5;
  float lod = max(0.0, log2(huella / 1.07));
  float via = textureLod(uCentro, uc, lod).r;
  float cerca = textureLod(uCentro, uc, max(lod, 4.0)).r;
  float mugre = fbm(p / 2.3) * (0.5 + ruido(p * 2.1));
  vec3 c = vec3(0.008, 0.01, 0.016) * (0.4 + 1.3 * mugre) + SODIO * cerca * 0.09 * (0.5 + mugre);
  c += SODIO * via * 0.16 * (0.55 + 0.9 * fbm(p / 7.0));
  vec2 celda = floor(p / 17.0);
  vec2 centro = (celda + 0.3 + 0.4 * vec2(hash(celda), hash(celda + 5.0))) * 17.0;
  float farola = smoothstep(max(1.3, huella), 0.0, length(p - centro));
  c += CALIDA * farola * step(0.2, via) * 6.0;
  c += SODIO * step(0.2, via) * exp(-length(p - centro) / 5.0) * 0.35;
  float e = 4.0 / (2.0 * MC);
  vec2 g = vec2(textureLod(uCentro, uc + vec2(e, 0), 2.0).r - textureLod(uCentro, uc - vec2(e, 0), 2.0).r,
                textureLod(uCentro, uc + vec2(0, e), 2.0).r - textureLod(uCentro, uc - vec2(0, e), 2.0).r);
  if (via > 0.45 && length(g) > 0.02 && huella < 6.0) {
    float rumboVia = floor(atan(g.y, g.x) / 0.26 + 0.5) * 0.26;
    vec2 lado = vec2(cos(rumboVia), sin(rumboVia));
    vec2 largo = vec2(-lado.y, lado.x);
    float sentido = sign(dot(lado, vec2(0.7, 0.71)));
    float s = dot(p, largo) - uTiempo * 9.0 * sentido;
    float coche = step(0.72, hash(vec2(floor(s / 9.0), sentido))) * smoothstep(2.2, 0.6, abs(fract(s / 9.0) - 0.5) * 9.0);
    c += (sentido > 0.0 ? vec3(1.0, 0.05, 0.02) : vec3(1.0, 0.92, 0.75)) * coche * 2.6;
  }
  return c;
}

vec3 pared(vec3 p, vec3 n, float tope, float huella) {
  float u = abs(n.x) > abs(n.z) ? p.z : p.x;
  vec2 celda = floor(vec2(u / 2.7, p.y / 3.2));
  vec2 f = fract(vec2(u / 2.7, p.y / 3.2));
  float hueco = step(0.26, f.x) * step(f.x, 0.74) * step(0.2, f.y) * step(f.y, 0.78);
  float casa = hash(floor(p.xz / 22.0));
  vec3 tono = casa < 0.4 ? vec3(0.3, 0.2, 0.11) : casa < 0.7 ? vec3(0.22, 0.09, 0.05) : vec3(0.36, 0.31, 0.23);
  float chorreo = smoothstep(0.35, 0.8, fbm(vec2(u * 1.9, p.y * 0.23)));
  float mancha = fbm(vec2(u, p.y) * 0.45 + casa * 30.0);
  float alumbrado = textureLod(uCentro, (p.xz + n.xz * 5.0) / (2.0 * MC) + 0.5, 3.0).r;
  tono *= (0.6 + 0.8 * mancha) * (1.0 - 0.35 * chorreo);
  vec3 c = tono * (SODIO * (alumbrado * 2.6 * exp(-p.y / 13.0) + 0.09) + vec3(0.012, 0.018, 0.04));
  float enc = step(0.8, hash(celda + casa * 40.0));
  vec3 luz = mix(SODIO, vec3(1.0, 0.85, 0.62), hash(celda + 2.0)) * (0.3 + 1.6 * hash(celda + 9.0));
  vec3 ventana = enc * luz + vec3(0.004, 0.006, 0.012);
  float lejos = smoothstep(0.8, 2.5, huella);
  c = mix(mix(c, ventana, hueco), c + luz * 0.055, lejos);
  if (p.y < 3.6) c += mix(CALIDA, vec3(0.7, 0.85, 1.0), hash(celda + 11.0)) * step(0.55, hash(vec2(celda.x, 1.0))) * step(0.1, f.x) * 0.9;
  return c;
}

// Edificios levantados desde sus alturas: se avanza por el rayo hasta quedar por debajo de un tejado.
vec3 barrios(vec3 ro, vec3 rd, float tSuelo, float angulo, out float tFinal) {
  float t = rd.y < 0.0 ? max((48.0 - ro.y) / rd.y, 0.0) : 0.0;
  float antes = t;
  tFinal = tSuelo;
  for (int i = 0; i < 260; i++) {
    vec3 p = ro + rd * t;
    if (t >= tSuelo) break;
    if (max(abs(p.x), abs(p.z)) < MC && p.y < altura(p.xz)) {
      float a = antes, b = t;
      for (int k = 0; k < 6; k++) {
        float m = 0.5 * (a + b);
        vec3 q = ro + rd * m;
        if (q.y < altura(q.xz)) b = m; else a = m;
      }
      tFinal = b;
      vec3 q = ro + rd * b;
      float h = altura(q.xz), huella = b * angulo;
      if (h - q.y < 0.5) {
        vec2 casa = floor(q.xz / 14.0);
        float tipo = hash(casa);
        vec3 teja = tipo < 0.62 ? vec3(0.22, 0.075, 0.04) : tipo < 0.82 ? vec3(0.11, 0.105, 0.1) : vec3(0.2, 0.15, 0.1);
        float a0 = hash(casa + 3.0) * 1.57;
        vec2 g2 = mat2(cos(a0), -sin(a0), sin(a0), cos(a0)) * q.xz;
        float canal = tipo < 0.62 ? 0.72 + 0.4 * abs(sin(g2.x * 7.0)) : 1.0;
        float manchas = 0.45 + 1.1 * fbm(q.xz / 3.5) * (0.6 + 0.8 * ruido(q.xz * 1.7));
        vec2 caj = floor(g2 / 3.4);
        float trasto = step(0.8, hash(caj + 8.0)) * step(abs(fract(g2.x / 3.4) - 0.5), 0.22) * step(abs(fract(g2.y / 3.4) - 0.5), 0.2);
        vec3 c = mix(teja * canal, vec3(0.2), trasto) * manchas * vec3(0.11, 0.115, 0.17);
        c += SODIO * textureLod(uCentro, q.xz / (2.0 * MC) + 0.5, 3.0).r * 0.07 * teja * 6.0;
        c += CALIDA * pow(hash(floor(q.xz / 2.2)), 60.0) * 3.0;
        return c;
      }
      vec3 previo = ro + rd * a;
      vec2 e = vec2(2.2, 0.0);
      vec2 g = vec2(altura(previo.xz + e.xy) - altura(previo.xz - e.xy), altura(previo.xz + e.yx) - altura(previo.xz - e.yx));
      vec3 n = length(g) > 0.1 ? normalize(vec3(-g.x, 0.0, -g.y)) : vec3(0, 0, 1);
      return pared(q, n, h, huella);
    }
    antes = t;
    t += clamp(t * 0.0016, 0.8, 4.0);
  }
  return calle((ro + rd * tSuelo).xz, tSuelo * angulo);
}

void main() {
  semilla = uint(gl_FragCoord.x) * 1973u + uint(gl_FragCoord.y) * 9277u + uint(uMuestra) * 26699u + uint(uFrame) * 7919u;
  azar();
  float instante = fract(hash(gl_FragCoord.xy) + uMuestra * 0.6180339887);
  float d = exp(mix(log(uCam0.x), log(uCam1.x), instante));
  float inc = mix(uCam0.y, uCam1.y, instante);
  float rumbo = mix(uCam0.z, uCam1.z, instante);
  float subida = mix(uCam0.w, uCam1.w, instante);

  vec3 cam = d * (sin(inc) * vec3(-sin(rumbo), 0.0, cos(rumbo)) + vec3(0.0, cos(inc), 0.0));
  vec3 frente = -normalize(cam);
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
      if (cerca > 0.0 && length(p.xz) < 70000.0) col = mix(col, ciudad(p.xz, huella) + col * 0.1, cerca * smoothstep(65000.0, 18000.0, length(p.xz)));
      float canto = pow(1.0 - max(dot(-rd, n), 0.0), 3.0);
      col += vec3(0.08, 0.2, 0.55) * canto * 0.9 * smoothstep(500000.0, 4000000.0, cam.y);
    } else {
      float minimo = sqrt(max(dot(o, o) - b * b, 0.0)) - R;
      float halo = b < 0.0 ? exp(-max(minimo, 0.0) / 120000.0) : 0.0;
      col = estrellas(rd) + vec3(0.07, 0.19, 0.6) * halo * 0.9 + vec3(0.35, 0.6, 1.0) * pow(halo, 8.0) * 0.5;
    }
  } else if (rd.y < -0.0005) {
    float t = -cam.y / rd.y;
    vec3 p = cam + rd * t;
    float huella = t * angulo / max(-rd.y, 0.2);
    float dentro = smoothstep(MC, MC * 0.82, max(abs(p.x), abs(p.z)));
    float cercano = smoothstep(9000.0, 3500.0, d) * dentro;
    col = ciudad(p.xz, huella);
    if (d < 3200.0 && dentro > 0.0) {
      float tF;
      col = mix(col, barrios(cam, rd, t, angulo, tF), dentro);
      t = tF;
    } else if (cercano > 0.0) {
      float h = textureLod(uCentro, p.xz / (2.0 * MC) + 0.5, max(0.0, log2(huella / 1.07))).g * 64.0;
      vec3 detalle = mix(calle(p.xz, huella), vec3(0.008, 0.007, 0.012) + SODIO * textureLod(uCentro, p.xz / (2.0 * MC) + 0.5, 4.0).r * 0.05, smoothstep(2.0, 8.0, h));
      col = mix(col, detalle, cercano);
    }
    float bruma = 1.0 - exp(-max(t - d * 0.8, 0.0) / 6000.0);
    col = mix(col, vec3(0.012, 0.016, 0.036), bruma);
  } else {
    float y = max(rd.y, 0.0);
    col = mix(vec3(0.028, 0.026, 0.044), vec3(0.003, 0.008, 0.03), smoothstep(0.0, 0.16, y));
    col += estrellas(rd) * smoothstep(0.08, 0.3, y) * 0.4;
  }
  salida = vec4(min(col, vec3(9.0)), 1.0);
}
`;
