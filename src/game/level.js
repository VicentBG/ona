// E1: tramo acotado para probar acciones. Infinito/aceleración pertenecen a E2.
export const NIVEL = {
  ancho: 3600,
  alto: 360,
  suelo: 320,
  plataformas: [],
  conejos: [
    { id: 'prado', x: 200, y: 295 },
    { id: 'salto', x: 500, y: 210 },
    { id: 'paso', x: 1000, y: 295 },
  ],
  jabalies: [
    { id: 'entrada', x: 500 },
    { id: 'medio', x: 1450 },
    { id: 'salida', x: 2350 },
  ],
  jirafas: [{ x: 1000 }, { x: 1900 }, { x: 2800 }],
  meta: 3400,
};
