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
uniform float uMuestras, uFrame;
out vec4 salida;

float hash(vec2 p) {
  vec3 p3 = fract(vec3(p.xyx) * 0.1031);
  p3 += dot(p3, p3.yzx + 33.33);
  return fract((p3.x + p3.y) * p3.z);
}
vec3 aces(vec3 x) { return clamp((x * (2.51 * x + 0.03)) / (x * (2.43 * x + 0.59) + 0.14), 0.0, 1.0); }

void main() {
  vec2 uv = gl_FragCoord.xy / uRes;
  vec2 borde = (uv - 0.5) * 0.0022;
  vec3 c;
  c.r = texture(uImagen, uv + borde).r;
  c.g = texture(uImagen, uv).g;
  c.b = texture(uImagen, uv - borde).b;
  c /= uMuestras;
  c += texture(uHaloCorto, uv).rgb * 0.16 + texture(uHaloLargo, uv).rgb * 0.18;
  c *= 1.05;
  vec2 v = (uv - 0.5) * vec2(0.85, 1.0);
  c *= 1.0 - dot(v, v) * 0.75;
  c = pow(aces(c), vec3(1.0 / 2.2));
  float grano = hash(gl_FragCoord.xy + uFrame * 61.7) + hash(gl_FragCoord.xy * 1.7 + uFrame * 13.3) - 1.0;
  c += grano * 0.035 * (1.0 - 0.6 * dot(c, vec3(0.333)));
  salida = vec4(c, 1.0);
}`;
