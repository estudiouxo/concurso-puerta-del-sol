// Pasos que convierten la luz calculada en una imagen de cámara: resplandor, curva de color, viñeta y grano.
export const VERTICE = `#version 300 es
void main() {
  gl_Position = vec4(vec2((gl_VertexID << 1) & 2, gl_VertexID & 2) * 2.0 - 1.0, 0.0, 1.0);
}`;

export const DIFUMINADO = `#version 300 es
precision highp float;
uniform sampler2D uImagen;
uniform vec2 uPaso, uRes;
uniform float uDivide, uUmbral;
out vec4 salida;
void main() {
  vec2 uv = gl_FragCoord.xy / uRes;
  vec3 suma = vec3(0);
  float total = 0.0;
  for (int i = -8; i <= 8; i++) {
    float w = exp(-float(i * i) / 22.0);
    vec3 c = texture(uImagen, uv + uPaso * float(i)).rgb / uDivide;
    suma += max(c - uUmbral, 0.0) * w;
    total += w;
  }
  salida = vec4(suma / total, 1.0);
}`;

export const REVELADO = `#version 300 es
precision highp float;
uniform sampler2D uImagen, uHaloCorto, uHaloLargo;
uniform vec2 uRes;
uniform float uMuestras, uFrame, uExposicion;
out vec4 salida;

float hash(vec2 p) {
  vec3 p3 = fract(vec3(p.xyx) * 0.1031);
  p3 += dot(p3, p3.yzx + 33.33);
  return fract((p3.x + p3.y) * p3.z);
}
vec3 aces(vec3 x) { return clamp((x * (2.51 * x + 0.03)) / (x * (2.43 * x + 0.59) + 0.14), 0.0, 1.0); }

vec3 luz(vec2 uv) { return texture(uImagen, uv).rgb / uMuestras; }

void main() {
  vec2 uv = gl_FragCoord.xy / uRes;
  vec2 px = 1.0 / uRes;
  vec2 borde = (uv - 0.5) * 0.0016;
  vec3 centro = luz(uv);
  vec3 a = luz(uv + vec2(px.x, 0.0)), b = luz(uv - vec2(px.x, 0.0)), d = luz(uv + vec2(0.0, px.y)), e = luz(uv - vec2(0.0, px.y));
  vec3 techo = max(max(a, b), max(d, e));
  // Un píxel mucho más claro que sus vecinos es ruido del cálculo, no un detalle.
  centro = min(centro, techo * 1.25 + 0.02);
  vec3 c = centro + (centro - (a + b + d + e) * 0.25) * 0.16;
  c.r *= luz(uv + borde).r / max(luz(uv).r, 1e-4);
  c.b *= luz(uv - borde).b / max(luz(uv).b, 1e-4);
  vec3 cerca = texture(uHaloCorto, uv).rgb;
  c = max(c, 0.0) + cerca * vec3(0.2, 0.1, 0.06) + texture(uHaloLargo, uv).rgb * 0.13;
  c *= 1.14 * uExposicion;
  vec2 v = (uv - 0.5) * vec2(0.8, 1.0);
  c *= pow(1.0 / (1.0 + dot(v, v) * 0.55), 2.0);
  c = pow(aces(c), vec3(1.0 / 2.2));

  c = mix(c, c * c * (3.0 - 2.0 * c), 0.16);
  float gris = dot(c, vec3(0.2126, 0.7152, 0.0722));
  c = mix(vec3(gris), c, 0.93);
  c += vec3(-0.006, 0.002, 0.014) * (1.0 - smoothstep(0.0, 0.5, gris)) + vec3(0.014, 0.004, -0.012) * smoothstep(0.45, 1.0, gris);

  vec2 g = floor(gl_FragCoord.xy / 1.4) + uFrame * 61.7;
  float grano = hash(g) + hash(g * 1.7 + 13.3) - 1.0;
  c += grano * 0.032 * (0.35 + 0.65 * (1.0 - abs(gris * 2.0 - 0.8)));
  salida = vec4(c, 1.0);
}`;
