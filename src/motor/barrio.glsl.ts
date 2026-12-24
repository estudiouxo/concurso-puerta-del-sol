import {MITAD_CENTRO, MITAD_REGION} from './mapas';

/** Madrid desde OpenStreetMap. Quien lo incluya define antes hash, ruido, fbm, uTiempo y `ocupado`, que vacía el mapa donde ya hay geometría propia. */
export const barrio = () => `
uniform sampler2D uRegion, uCentro;
#define MITR ${MITAD_REGION.toFixed(1)}
#define MITC ${MITAD_CENTRO.toFixed(1)}
const vec3 SODIO = vec3(1.0, 0.55, 0.2);
const vec3 CALIDA = vec3(1.0, 0.74, 0.44);

// Trama de calles inventada donde no llega el mapa real, para que la ciudad no acabe en un borde.
float tramaCalles(vec2 p, float huella) {
  vec2 barrio = floor(p / 700.0);
  float a = hash(barrio) * 1.57;
  vec2 q = mat2(cos(a), -sin(a), sin(a), cos(a)) * p;
  vec2 calle = abs(fract(q / vec2(64.0, 92.0)) - 0.5) * vec2(64.0, 92.0);
  float ancho = max(4.0, huella * 0.7);
  float lineas = max(smoothstep(ancho, 0.0, 32.0 - calle.x), smoothstep(ancho, 0.0, 46.0 - calle.y));
  float farolas = 0.35 + 1.3 * pow(ruido(q / 14.0), 3.0);
  return mix(lineas * farolas, 0.14, smoothstep(12.0, 50.0, huella));
}

vec3 ciudadMapa(vec2 p, float huella) {
  vec2 ur = p / (2.0 * MITR) + 0.5;
  float borde = smoothstep(0.5, 0.36, max(abs(ur.x - 0.5), abs(ur.y - 0.5)));
  vec4 reg = textureLod(uRegion, ur, clamp(log2(huella / 6.8), 0.0, 3.4));
  float densidad = textureLod(uRegion, ur, 6.0).r;
  densidad = clamp(densidad * 3.2, 0.0, 1.0) * smoothstep(12500.0, 2500.0, length(p * vec2(1.0, 0.85))) + 0.75 * smoothstep(5200.0, 1200.0, length(p));
  densidad *= 0.45 + 1.1 * fbm(p / 900.0);
  vec3 c = vec3(0.003, 0.0045, 0.012) + vec3(0.016, 0.017, 0.034) * densidad;
  c += SODIO * tramaCalles(p, huella) * densidad * 1.5;
  c += mix(SODIO, CALIDA, 0.4) * reg.r * (1.5 + 2.5 * smoothstep(20.0, 150.0, huella)) * borde;
  float punto = pow(hash(floor(p / max(18.0, huella))), 24.0);
  c += CALIDA * punto * densidad * 7.0;
  return c;
}

float alturaMapa(vec2 p) {
  if (ocupado(p)) return 0.0;
  vec2 uc = p / (2.0 * MITC) + 0.5;
  return texelFetch(uCentro, clamp(ivec2(uc * 4096.0), ivec2(0), ivec2(4095)), 0).g * 64.0;
}

vec3 calleMapa(vec2 p, float huella) {
  vec2 uc = p / (2.0 * MITC) + 0.5;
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
  float e = 4.0 / (2.0 * MITC);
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

vec3 paredMapa(vec3 p, vec3 n, float tope, float huella) {
  float u = abs(n.x) > abs(n.z) ? p.z : p.x;
  vec2 celda = floor(vec2(u / 2.7, p.y / 3.2));
  vec2 f = fract(vec2(u / 2.7, p.y / 3.2));
  float hueco = step(0.26, f.x) * step(f.x, 0.74) * step(0.2, f.y) * step(f.y, 0.78);
  float casa = hash(floor(p.xz / 22.0));
  vec3 tono = casa < 0.4 ? vec3(0.3, 0.2, 0.11) : casa < 0.7 ? vec3(0.22, 0.09, 0.05) : vec3(0.36, 0.31, 0.23);
  float chorreo = smoothstep(0.35, 0.8, fbm(vec2(u * 1.9, p.y * 0.23)));
  float mancha = fbm(vec2(u, p.y) * 0.45 + casa * 30.0);
  float alumbrado = textureLod(uCentro, (p.xz + n.xz * 5.0) / (2.0 * MITC) + 0.5, 3.0).r;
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
vec3 barriosMapa(vec3 ro, vec3 rd, float tSuelo, float angulo, out float tFinal) {
  float t = rd.y < 0.0 ? max((48.0 - ro.y) / rd.y, 0.0) : 0.0;
  float antes = t;
  tFinal = tSuelo;
  for (int i = 0; i < 260; i++) {
    vec3 p = ro + rd * t;
    if (t >= tSuelo) break;
    if (max(abs(p.x), abs(p.z)) < MITC && p.y < alturaMapa(p.xz)) {
      float a = antes, b = t;
      for (int k = 0; k < 6; k++) {
        float m = 0.5 * (a + b);
        vec3 q = ro + rd * m;
        if (q.y < alturaMapa(q.xz)) b = m; else a = m;
      }
      tFinal = b;
      vec3 q = ro + rd * b;
      float h = alturaMapa(q.xz), huella = b * angulo;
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
        c += SODIO * textureLod(uCentro, q.xz / (2.0 * MITC) + 0.5, 3.0).r * 0.07 * teja * 6.0;
        c += CALIDA * pow(hash(floor(q.xz / 2.2)), 60.0) * 3.0;
        return c;
      }
      vec3 previo = ro + rd * a;
      vec2 e = vec2(2.2, 0.0);
      vec2 g = vec2(alturaMapa(previo.xz + e.xy) - alturaMapa(previo.xz - e.xy), alturaMapa(previo.xz + e.yx) - alturaMapa(previo.xz - e.yx));
      vec3 n = length(g) > 0.1 ? normalize(vec3(-g.x, 0.0, -g.y)) : vec3(0, 0, 1);
      return paredMapa(q, n, h, huella);
    }
    antes = t;
    t += clamp(t * 0.0016, 0.8, 4.0);
  }
  return calleMapa((ro + rd * tSuelo).xz, tSuelo * angulo);
}

// El mapa visto desde poca altura: lo usan igual el viaje y la calle, para que el paso no tenga costura.
vec3 vistaMapa(vec3 cam, vec3 rd, float angulo, float d, out float t) {
  float tSuelo = -cam.y / rd.y;
  vec3 p = cam + rd * tSuelo;
  float huella = tSuelo * angulo / max(-rd.y, 0.2);
  float dentro = smoothstep(MITC, MITC * 0.82, max(abs(p.x), abs(p.z)));
  vec3 col = ciudadMapa(p.xz, huella);
  t = tSuelo;
  if (dentro > 0.0) col = mix(col, barriosMapa(cam, rd, tSuelo, angulo, t), dentro);
  float bruma = 1.0 - exp(-max(t - d * 0.8, 0.0) / 6000.0);
  return mix(col, vec3(0.012, 0.016, 0.036), bruma);
}
`;
