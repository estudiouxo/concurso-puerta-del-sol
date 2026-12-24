import {CALLE, GRAN_VIA} from './escena';
import {MITAD_CENTRO, MITAD_REGION} from './mapas';

/**
 * Madrid desde OpenStreetMap. Quien lo incluya define antes hash, ruido, fbm, uTiempo y `ocupado`, que vacía el mapa donde
 * ya hay geometría propia. La Gran Vía con su tráfico solo entra si define TRAFICO: en la escena de cerca queda a la espalda
 * y con ella el programa no cabe en la pila de la gráfica.
 */
export const barrio = () => `
uniform sampler2D uRegion, uCentro;
#define MITR ${MITAD_REGION.toFixed(1)}
#define MITC ${MITAD_CENTRO.toFixed(1)}
const vec3 SODIO = vec3(1.0, 0.55, 0.2);
const vec3 CALIDA = vec3(1.0, 0.74, 0.44);
// En el mapa el sur es +z: la Gran Vía y Montera quedan en z negativa.
#define GVZ ${(-GRAN_VIA.z).toFixed(1)}
#define GVM ${GRAN_VIA.mitad.toFixed(1)}
#define MX ${(-CALLE.x).toFixed(1)}
#ifdef TRAFICO
#define PASOS 420
#else
#define PASOS 260
#endif

#ifdef TRAFICO
struct Rodante { float s; float lado; float largo; float alto; float tipo; float carril; };

// Cuatro carriles, dos por sentido. \`s\` mide desde el centro del vehículo hacia su morro.
Rodante trafico(vec2 p) {
  float dz = p.y - GVZ;
  float carril = clamp(floor((dz + 11.5) / 5.75), 0.0, 3.0);
  float sentido = carril < 2.0 ? -1.0 : 1.0;
  float x = p.x * sentido - uTiempo * (8.0 + carril * 1.3);
  float n = floor(x / 16.0);
  float tipo = hash(vec2(n, carril));
  float largo = tipo < 0.17 ? 12.0 : 4.6;
  float s = x - (n + 0.5) * 16.0 - (hash(vec2(n, carril + 5.0)) - 0.5) * (14.0 - largo);
  float alto = tipo < 0.17 ? 3.2 : 1.55;
  if (hash(vec2(n, carril + 13.0)) > 0.72) { largo = 0.0; alto = 0.0; }
  return Rodante(s, dz + 11.5 - (carril + 0.5) * 5.75, largo, alto, tipo, carril);
}

bool dentro(Rodante v) {
  return abs(v.s) < v.largo * 0.5 && abs(v.lado) < (v.largo > 8.0 ? 1.35 : 0.98);
}

// Gente en las aceras de la Gran Vía y bajando por Montera. Devuelve la distancia a la persona y su número.
vec2 peaton(vec2 p) {
  bool acera = abs(abs(p.y - GVZ) - 13.0) < 1.8;
  bool montera = abs(p.x - MX) < ${(CALLE.mitad - 0.9).toFixed(2)} && p.y > GVZ + GVM && p.y < -${CALLE.z0.toFixed(1)};
  if (!acera && !montera) return vec2(9.0, 0.0);
  float paso = (hash(floor(vec2(p.x * 0.6, p.y * 0.1))) < 0.5 ? -1.0 : 1.0);
  vec2 q = montera ? p - vec2(0.0, uTiempo * 1.2) : p - vec2(uTiempo * 1.1 * sign(p.y - GVZ), 0.0);
  vec2 celda = floor(q / 1.25);
  float k = hash(celda + 71.0);
  if (k > (montera ? 0.55 : 0.4)) return vec2(9.0, 0.0);
  vec2 centro = (celda + 0.5 + (vec2(hash(celda + 3.0), hash(celda + 9.0)) - 0.5) * 0.5) * 1.25;
  return vec2(length(q - centro), fract(k * 17.0) + paso * 0.0);
}


#endif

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
  float h = texelFetch(uCentro, clamp(ivec2(uc * 4096.0), ivec2(0), ivec2(4095)), 0).g * 64.0;
#ifdef TRAFICO
  if (h > 4.0) return h;
  if (abs(p.y - GVZ) < 11.5) {
    Rodante v = trafico(p);
    if (dentro(v)) return v.alto;
  }
  if (peaton(p).x < 0.3) return 1.74;
#endif
  return h;
}

#ifdef TRAFICO
// Carriles, paso de cebra, faros que alumbran por delante y estela roja por detrás.
vec3 asfalto(vec3 c, vec2 p, float huella) {
  float dz = p.y - GVZ;
  float linea = smoothstep(max(0.12, huella * 0.6), 0.0, abs(mod(dz + 11.5, 5.75) - 2.875) - 2.79);
  c += vec3(0.16, 0.14, 0.11) * linea * step(0.5, fract(p.x / 5.0)) * step(abs(dz), 6.0);
  c += vec3(0.3, 0.2, 0.04) * step(abs(abs(dz) - 0.18), max(0.07, huella * 0.5));
  c += vec3(0.17, 0.15, 0.12) * step(abs(p.x - MX), 5.0) * step(abs(dz), 11.5) * step(0.5, fract(dz / 1.5)) * step(0.55, abs(fract(p.x / 1.2) - 0.5) * 2.0 + 0.3);
  if (abs(dz) < 11.5) {
    Rodante v = trafico(p);
    if (v.largo > 0.0) {
      float ancho = smoothstep(1.8, 0.4, abs(v.lado));
      float delante = v.s - v.largo * 0.5, detras = -v.s - v.largo * 0.5;
      c += vec3(1.0, 0.9, 0.68) * step(0.0, delante) * exp(-delante / 3.5) * ancho * 1.3;
      c += vec3(1.0, 0.04, 0.02) * step(0.0, detras) * exp(-detras / 4.5) * smoothstep(0.45, 0.1, abs(abs(v.lado) - 0.6)) * 2.2;
      c *= dentro(v) ? 0.35 : 1.0;
    }
  }
  return c;
}

vec3 vehiculo(vec3 q, float huella) {
  Rodante v = trafico(q.xz);
  bool bus = v.largo > 8.0, taxi = !bus && v.tipo < 0.45;
  float k = hash(vec2(v.tipo * 91.0, v.carril));
  vec3 pintura = bus ? vec3(0.015, 0.09, 0.36) : taxi ? vec3(0.62) : k < 0.3 ? vec3(0.02) : k < 0.55 ? vec3(0.22) : k < 0.75 ? vec3(0.25, 0.015, 0.01) : vec3(0.02, 0.05, 0.14);
  vec3 luz = SODIO * 0.75 + vec3(0.2, 0.22, 0.3);
  bool techo = v.alto - q.y < 0.12;
  vec3 c = pintura * luz;
  if (techo) {
    float cabina = step(abs(v.s + 0.2), v.largo * 0.22) * step(abs(v.lado), 0.75);
    if (bus) c = vec3(0.45, 0.47, 0.5) * luz * (0.8 + 0.2 * step(0.5, fract(v.s / 2.2)));
    else c = mix(c, vec3(0.012, 0.016, 0.025), step(v.largo * 0.08, abs(v.s + 0.2)) * cabina);
    if (taxi && abs(v.s + 0.2) < 0.18 && abs(v.lado) < 0.3) c = vec3(0.1, 1.6, 0.3);
  } else if (bus) {
    if (q.y > 1.25 && q.y < 2.55) c = vec3(1.0, 0.82, 0.52) * (0.9 + 0.5 * hash(vec2(floor(v.s / 0.9), v.carril))) * step(0.09, fract(v.s / 1.3));
    if (q.y > 2.75 && v.s > v.largo * 0.5 - 0.3) c = vec3(1.6, 0.8, 0.1);
  } else {
    if (q.y > 0.95 && q.y < 1.4) c = vec3(0.015, 0.02, 0.03) + vec3(0.12, 0.09, 0.06) * hash(vec2(floor(v.s * 1.5), k));
    if (taxi && abs(q.y - 0.7 - (v.s + 0.3) * 0.5) < 0.09 && abs(v.s + 0.3) < 0.7) c = vec3(0.5, 0.01, 0.01);
    if (q.y < 0.35) c *= 0.25;
  }
  if (q.y > 0.45 && q.y < 0.95) {
    if (v.s > v.largo * 0.5 - 0.3 && abs(abs(v.lado) - 0.6) < 0.25) c = vec3(9.0, 8.2, 6.4);
    if (v.s < -v.largo * 0.5 + 0.3 && abs(abs(v.lado) - 0.65) < 0.25) c = vec3(5.0, 0.15, 0.08);
  }
  return c;
}

#endif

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
#ifdef TRAFICO
  if (abs(p.y - GVZ) < GVM && abs(p.x) < ${GRAN_VIA.hasta.toFixed(1)}) c = asfalto(c, p, huella);
#endif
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
  if (abs(abs(p.z - GVZ) - GVM) < 1.5 && abs(n.z) > 0.5) {
    // Las fincas de la Gran Vía son de piedra clara, con cornisas, balcones y luz desde la acera.
    float finca = hash(vec2(floor(p.x / 22.0), sign(p.z - GVZ)));
    vec3 piedra = finca < 0.4 ? vec3(0.5, 0.42, 0.29) : finca < 0.7 ? vec3(0.44, 0.4, 0.34) : finca < 0.87 ? vec3(0.36, 0.17, 0.1) : vec3(0.52, 0.47, 0.38);
    float planta = fract(p.y / 3.2), vano = fract(u / 2.7);
    float cornisa = step(0.9, planta) + step(tope - 1.1, p.y);
    float balcon = step(planta, 0.1) * step(0.15, vano) * step(vano, 0.85);
    vec3 muro = piedra * (0.75 + 0.4 * mancha) * (1.0 - 0.3 * chorreo) * (SODIO * (0.35 + 1.5 * exp(-p.y / 9.0)) + vec3(0.05, 0.06, 0.1));
    muro *= (1.0 + 0.9 * min(cornisa, 1.0)) * (1.0 - 0.75 * balcon) * (0.7 + 0.3 * smoothstep(0.02, 0.12, abs(fract(u / 11.0) - 0.5)));
    c = mix(mix(muro, ventana * 0.8, hueco), mix(muro, ventana, 0.3), lejos);
    vec2 panel = vec2(floor(u / 11.0), floor(p.y / 6.0));
    float suerte = hash(panel + 31.0);
    vec2 en = fract(vec2(u / 11.0, p.y / 6.0));
    if (suerte > 0.72 && p.y > 5.0 && abs(en.x - 0.5) < 0.34 && abs(en.y - 0.5) < 0.36) {
      vec3 tinta = suerte < 0.8 ? vec3(1.0, 0.08, 0.05) : suerte < 0.87 ? vec3(0.1, 0.55, 1.0) : suerte < 0.94 ? vec3(1.0, 0.62, 0.1) : vec3(0.9, 0.92, 1.0);
      c = tinta * (0.5 + 2.2 * step(0.55, hash(floor(vec2(u * 1.4, p.y * 1.8)))));
    }
    if (p.y < 4.2) c += mix(CALIDA, vec3(0.8, 0.9, 1.0), hash(vec2(floor(u / 4.0), 3.0))) * step(0.12, fract(u / 4.0)) * 1.3;
  }
  if (p.y < 3.6) c += mix(CALIDA, vec3(0.7, 0.85, 1.0), hash(celda + 11.0)) * step(0.55, hash(vec2(celda.x, 1.0))) * step(0.1, f.x) * 0.9;
  // Cada cara con su luz y la cornisa marcando el contorno: sin esto, en movimiento los bloques se quedan planos.
  c *= abs(n.x) > abs(n.z) ? 1.3 : 0.6;
  if (tope - p.y < 0.8) c = vec3(0.55, 0.42, 0.26) * (SODIO * 0.55 + vec3(0.1, 0.11, 0.17));
  return c;
}

// Edificios levantados desde sus alturas: se avanza por el rayo hasta quedar por debajo de un tejado.
vec3 barriosMapa(vec3 ro, vec3 rd, float tSuelo, float angulo, out float tFinal) {
  float t = rd.y < 0.0 ? max((48.0 - ro.y) / rd.y, 0.0) : 0.0;
  float antes = t;
  tFinal = tSuelo;
  for (int i = 0; i < PASOS; i++) {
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
#ifdef TRAFICO
      if (h < 4.0 && h > 1.0 && textureLod(uCentro, q.xz / (2.0 * MITC) + 0.5, 0.0).g * 64.0 < 4.0) {
        if (abs(q.z - GVZ) < 11.5 && dentro(trafico(q.xz))) return vehiculo(q, huella);
        float k = peaton(q.xz).y;
        if (q.y > 1.48) return vec3(0.22, 0.12, 0.08) * (0.3 + SODIO * 0.5);
        vec3 ropa = k < 0.45 ? vec3(0.02, 0.022, 0.035) : k < 0.65 ? vec3(0.04, 0.07, 0.14) : k < 0.8 ? vec3(0.2, 0.025, 0.02) : vec3(0.26, 0.2, 0.13);
        return ropa * (SODIO * 1.5 + vec3(0.18, 0.2, 0.3));
      }
#endif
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
        // Pretil claro en el borde de cada tejado.
        vec2 uc = q.xz / (2.0 * MITC) + 0.5;
        float e = 1.1 / (2.0 * MITC);
        float alrededor = min(min(textureLod(uCentro, uc + vec2(e, 0), 0.0).g, textureLod(uCentro, uc - vec2(e, 0), 0.0).g),
                              min(textureLod(uCentro, uc + vec2(0, e), 0.0).g, textureLod(uCentro, uc - vec2(0, e), 0.0).g)) * 64.0;
        if (h - alrededor > 2.5) c = vec3(0.5, 0.36, 0.22) * (SODIO * 0.3 + vec3(0.07, 0.08, 0.13));
        return c;
      }
      vec3 previo = ro + rd * a;
      vec2 e = vec2(2.2, 0.0);
      vec2 g = vec2(alturaMapa(previo.xz + e.xy) - alturaMapa(previo.xz - e.xy), alturaMapa(previo.xz + e.yx) - alturaMapa(previo.xz - e.yx));
      vec3 n = length(g) > 0.1 ? normalize(vec3(-g.x, 0.0, -g.y)) : vec3(0, 0, 1);
      return paredMapa(q, n, h, huella);
    }
    antes = t;
#ifdef TRAFICO
    // A ras de calle los pasos se acortan para no saltarse a la gente.
    vec3 sigue = ro + rd * t;
    t += sigue.y < 4.0 && sigue.z < -40.0 && sigue.z > GVZ - 16.0 && t < 260.0 ? 0.3 : clamp(t * 0.0016, 0.8, 4.0);
#else
    t += clamp(t * 0.0016, 0.8, 4.0);
#endif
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
