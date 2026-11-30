// Solo presentación. La distancia viene del recorrido; nunca se escribe física.
export const TRAMO_AMBIENTE = 1800;
export const FUNDIDO = 360; // 1,09–1,64 s a las velocidades aprobadas de E2.
const biomas = [
  { bioma: 'bosque', nombre: 'Bosque', cielo: 0xdceff0, relieve: 0xabc69b, plantas: 0x709a72, accion: 0xe6efd6, suelo: 0xabca84, franja: 0xffedce },
  { bioma: 'selva', nombre: 'Selva', cielo: 0xcbe8df, relieve: 0x8db5a0, plantas: 0x4a8473, accion: 0xdcebdc, suelo: 0x96bc91, franja: 0xe6d6a8 },
  { bioma: 'desierto', nombre: 'Desierto', cielo: 0xffe6c6, relieve: 0xe6b37b, plantas: 0x889d72, accion: 0xffebce, suelo: 0xe7bd85, franja: 0xf6d8a2 },
  { bioma: 'tundra', nombre: 'Tundra', cielo: 0xe2eef5, relieve: 0xa2b9c9, plantas: 0x78979c, accion: 0xecf3f5, suelo: 0xc9dce2, franja: 0xf9fcfd },
];
export const AMBIENTES = biomas.flatMap(b => [
  { ...b, noche: false },
  { ...b, noche: true, cielo: 0x526581, relieve: 0x7d919e, plantas: 0x658583, accion: 0xd6e0df },
]);

// Vegetación de fondo sin contornos, aclarada con el propio terreno para
// mantener separados los obstáculos jugables incluso en los estados nocturnos.
export function coloresTerreno(a) {
  const matiz = (color, peso) => [16, 8, 0].reduce((hex, bits) => {
    const base = a.accion >> bits & 255, canal = color >> bits & 255;
    return hex | Math.round(base + (canal - base) * peso) << bits;
  }, 0);
  return { base: a.accion, loma: matiz(a.relieve, .12), vegetacion: matiz(a.plantas, .3), troncos: matiz(0x947552, .2), detalles: matiz(a.plantas, .15) };
}

export function estadoAmbiente(distancia) {
  const d = Math.max(0, Number.isFinite(distancia) ? distancia : 0);
  const actual = Math.floor(d / TRAMO_AMBIENTE) % AMBIENTES.length;
  const t = Math.max(0, (d % TRAMO_AMBIENTE - (TRAMO_AMBIENTE - FUNDIDO)) / FUNDIDO);
  return { actual, siguiente: (actual + 1) % AMBIENTES.length, mezcla: t * t * (3 - 2 * t) };
}
