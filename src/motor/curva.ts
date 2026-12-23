/**
 * Curva suave por los puntos dados: la velocidad no se corta en ninguno y nunca se pasa de largo
 * (Hermite monótona de Fritsch-Carlson). `salida` multiplica la velocidad inicial.
 */
export const curva = (frames: number[], valores: number[], salida = 1) => {
  const n = frames.length;
  const secante = frames.slice(1).map((f, i) => (valores[i + 1] - valores[i]) / (f - frames[i]));
  const pendiente = frames.map((_, i) => {
    if (i === 0) return secante[0] * salida;
    if (i === n - 1) return secante[n - 2] * 0.6;
    const a = secante[i - 1];
    const b = secante[i];
    if (a * b <= 0) return 0;
    const h0 = frames[i] - frames[i - 1];
    const h1 = frames[i + 1] - frames[i];
    const w0 = 2 * h1 + h0;
    const w1 = h1 + 2 * h0;
    return (w0 + w1) / (w0 / a + w1 / b);
  });

  return (frame: number) => {
    if (frame <= frames[0]) return valores[0] + pendiente[0] * (frame - frames[0]);
    if (frame >= frames[n - 1]) return valores[n - 1] + pendiente[n - 1] * (frame - frames[n - 1]);
    let i = 0;
    while (frame > frames[i + 1]) i++;
    const h = frames[i + 1] - frames[i];
    const t = (frame - frames[i]) / h;
    const t2 = t * t;
    const t3 = t2 * t;
    return (
      (2 * t3 - 3 * t2 + 1) * valores[i] + (t3 - 2 * t2 + t) * h * pendiente[i] +
      (-2 * t3 + 3 * t2) * valores[i + 1] + (t3 - t2) * h * pendiente[i + 1]
    );
  };
};
