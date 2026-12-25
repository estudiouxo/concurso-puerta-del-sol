"""Sintetiza toda la banda sonora: cuartos, campanadas, viento, gentío, barridos y fuegos.

python3 scripts/audio.py salida.wav
"""
import math
import random
import re
import sys
import wave
from array import array
from pathlib import Path

RAIZ = Path(__file__).resolve().parent.parent
guion = (RAIZ / 'src/guion.ts').read_text()


def constante(nombre):
    return int(re.search(rf'{nombre} = (\d+)', guion).group(1))


FPS, DURACION, PRIMERA, INTERVALO = (constante(n) for n in ('FPS', 'DURACION', 'PRIMERA', 'INTERVALO'))
FM = 44100
TOTAL = FM * DURACION // FPS
azar = random.Random(2027)
izq = array('d', bytes(8 * TOTAL))
der = array('d', bytes(8 * TOTAL))


def segundos_de(frame):
    return frame / FPS


# El sonido llega un frame después de su imagen.
def campanada(n):
    return segundos_de(PRIMERA + INTERVALO * (n - 1) + 1)


def suma(muestras, inicio, ganancia, paneo=0.0):
    i0 = int(inicio * FM)
    gi = ganancia * math.cos((paneo + 1) * math.pi / 4)
    gd = ganancia * math.sin((paneo + 1) * math.pi / 4)
    for k, v in enumerate(muestras):
        i = i0 + k
        if 0 <= i < TOTAL:
            izq[i] += v * gi
            der[i] += v * gd


def campana(nota, duracion, toma):
    """Parciales de una campana afinada; dos tomas alternas para que no suene a máquina."""
    parciales = [(0.5, 0.45, 1.0), (1.0, 1.0, 0.8), (1.183, 0.65, 0.65), (1.506, 0.4, 0.5),
                 (2.0, 0.7, 0.42), (2.514, 0.28, 0.3), (3.011, 0.2, 0.22), (4.166, 0.14, 0.14), (5.433, 0.08, 0.09)]
    n = int(duracion * FM)
    salida = array('d', bytes(8 * n))
    for razon, amplitud, vida in parciales:
        f = nota * razon * (1 + (0.0016 if toma else -0.0012) * razon)
        a = amplitud * (1 + azar.uniform(-0.12, 0.12))
        fase = azar.uniform(0, math.tau)
        caida = math.exp(-1 / (FM * vida * 2.4))
        w = math.tau * f / FM
        env = 1.0
        for k in range(n):
            salida[k] += a * env * math.sin(w * k + fase)
            env *= caida
    golpe = int(0.02 * FM)
    previo = 0.0
    for k in range(golpe):
        blanco = azar.uniform(-1, 1)
        salida[k] += (blanco - previo) * 0.9 * (1 - k / golpe) ** 3
        previo = blanco
    subida = int(0.003 * FM)
    for k in range(subida):
        salida[k] *= k / subida
    return salida


def ruido(duracion, envolvente, corte, resonancia=0.7):
    """Ruido por un filtro de paso banda cuyo centro puede cambiar con el tiempo."""
    n = int(duracion * FM)
    salida = array('d', bytes(8 * n))
    bajo = banda = 0.0
    for k in range(n):
        t = k / FM
        f = 2 * math.sin(math.pi * min(corte(t), FM / 6) / FM)
        alto = azar.uniform(-1, 1) - bajo - resonancia * banda
        banda += f * alto
        bajo += f * banda
        salida[k] = banda * envolvente(t)
    return salida


def rampa(t, a, b):
    return max(0.0, min(1.0, (t - a) / (b - a)))


def curva(puntos):
    def f(t):
        for (t0, v0), (t1, v1) in zip(puntos, puntos[1:]):
            if t <= t1:
                return v0 + (v1 - v0) * rampa(t, t0, t1)
        return puntos[-1][1]
    return f


fin = DURACION / FPS
corte_plaza = segundos_de(constante('CORTE'))
medianoche = campanada(12)

# Viento del espacio que se apaga al acercarse a la ciudad.
for paneo in (-0.7, 0.7):
    suma(ruido(11, curva([(0, 0), (1.5, 1), (7, 0.6), (11, 0)]), lambda t: 180 + 40 * math.sin(t * 0.8), 0.9), 0, 0.16, paneo)

# Murmullo del gentío: varias bandas de voz que suben y bajan cada una a su aire.
for voz in range(14):
    centro = azar.uniform(260, 1400)
    fase = azar.uniform(0, 9)
    ritmo = azar.uniform(2.2, 5.5)
    nivel = curva([(8, 0), (corte_plaza - 0.6, 0.25), (corte_plaza + 0.2, 1), (medianoche - 0.3, 0.8),
                   (medianoche + 0.6, 1.6), (fin - 1.2, 1.2), (fin, 0)])
    suma(ruido(fin - 8, lambda t, f=fase, r=ritmo: nivel(t + 8) * max(0.0, math.sin(r * t + f) * 0.6 + math.sin(r * 0.37 * t + f * 3) * 0.5),
               lambda t, c=centro, f=fase: c * (1 + 0.18 * math.sin(3.1 * t + f)), 0.16), 8, 0.035, azar.uniform(-0.9, 0.9))

# Cuartos: cuatro parejas de toques agudos antes de las doce.
for i, t in enumerate((0.35, 1.05, 1.75, 2.45)):
    suma(campana(659.25, 1.6, i % 2), t, 0.075, -0.25)
    suma(campana(523.25, 1.8, (i + 1) % 2), t + 0.3, 0.075, 0.25)

for n in range(1, 13):
    cola = 4.6 if n == 12 else 2.6
    suma(campana(233.08, cola, n % 2), campanada(n), 0.2 if n < 12 else 0.27, 0.06 if n % 2 else -0.06)

# Aire de la caída: crece sin cortes desde el espacio y culmina al llegar a la plaza.
inicio_caida = segundos_de(PRIMERA)
largo_caida = corte_plaza - inicio_caida
for paneo in (-0.6, 0.6):
    suma(ruido(largo_caida + 0.7,
               lambda t: rampa(t, 0, largo_caida) ** 1.6 * (1 - rampa(t, largo_caida, largo_caida + 0.7)) ** 2,
               lambda t: 160 + 1900 * rampa(t, 0, largo_caida) ** 2, 0.8), inicio_caida, 0.085, paneo)
suma(ruido(1.25, lambda t: rampa(t, 0, 0.9) ** 2.5 * (1 - rampa(t, 0.9, 1.25)) ** 2,
           lambda t: 250 + 2600 * rampa(t, 0, 0.9) ** 2, 0.5), corte_plaza - 0.9, 0.2)

# Gritos al dar las doce.
for i in range(46):
    inicio = medianoche + 0.15 + azar.uniform(0, 2.6) ** 1.0
    tono = azar.uniform(520, 1250)
    largo = azar.uniform(0.35, 0.9)
    suma(ruido(largo, lambda t, d=largo: math.sin(math.pi * min(1, t / d)) ** 1.5,
               lambda t, f=tono, d=largo: f * (1 + 0.3 * math.sin(math.pi * t / d)), 0.07), inicio, 0.018, azar.uniform(-1, 1))

# Fuegos: el estampido y el chisporroteo, con los mismos tiempos que en pantalla.
for n in range(16):
    t = medianoche + 0.05 + n * 0.27
    if t > fin - 0.4:
        break
    paneo = azar.uniform(-0.8, 0.8)
    suma(ruido(0.7, lambda u: math.exp(-u * 7), lambda u: 110 - 60 * min(u, 0.6), 0.35), t + 0.06, 0.45, paneo)
    # El altavoz de un móvil no reproduce el grave del estampido: sin este golpe medio no se oye.
    suma(ruido(0.3, lambda u: math.exp(-u * 18) * min(1.0, u / 0.004), lambda u: 1100 - 1800 * u, 0.6), t + 0.06, 0.22, paneo)
    chasquidos = array('d', bytes(8 * int(0.9 * FM)))
    for _ in range(170):
        k = int(azar.random() ** 1.6 * (len(chasquidos) - 60))
        a = azar.uniform(0.2, 1) * (1 - k / len(chasquidos))
        for j in range(40):
            chasquidos[k + j] += a * azar.uniform(-1, 1) * (1 - j / 40) ** 2
    suma(chasquidos, t + 0.28, 0.2, paneo)

# Sala: ecos cortos y largos que dan aire de plaza.
for canal, retardos in ((izq, (1687, 2251, 3119)), (der, (1801, 2423, 2969))):
    cola = array('d', bytes(8 * TOTAL))
    for retardo in retardos:
        linea = array('d', bytes(8 * TOTAL))
        suave = 0.0
        for i in range(retardo, TOTAL):
            suave += 0.45 * (linea[i - retardo] - suave)
            linea[i] = canal[i - retardo] + suave * 0.72
            cola[i] += linea[i]
    for i in range(TOTAL):
        canal[i] += cola[i] * 0.075

pico = max(max(map(abs, izq)), max(map(abs, der)))
salida = array('h', bytes(4 * TOTAL))
apagado = int(0.6 * FM)
for i in range(TOTAL):
    f = min(1.0, (TOTAL - i) / apagado) * 0.7 / pico
    salida[2 * i] = int(izq[i] * f * 32767)
    salida[2 * i + 1] = int(der[i] * f * 32767)
with wave.open(sys.argv[1], 'wb') as w:
    w.setnchannels(2)
    w.setsampwidth(2)
    w.setframerate(FM)
    w.writeframes(salida.tobytes())
