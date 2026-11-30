// Coordenadas lógicas fijas: el mundo pasa ante Ona, sin coordenadas crecientes.
export const NIVEL = { ancho: 640, alto: 360, suelo: 320 };
export const DIFICULTAD = { inicial: 220, aceleracion: 2, maxima: 330 }; // unidades/s, unidades/s²
export const RECORRIDO = { longitud: 1200, tramos: 3, margen: 160, entrada: 640, onaX: 160 };

// Cada patrón admite una solución sin bonus: salto al jabalí, suelo, agacharse.
// Separación mínima 550; entre jirafa y siguiente jabalí, 650. Sin patrullas
// que reduzcan ese margen. No se exige ninguna captura para seguir jugando.
const suelo = { x: 160, y: 295, forma: 'suelo' };
const salto = { x: 350, y: 210, forma: 'salto' };
const paso = { x: 900, y: 295, forma: 'paso' };
const rebote = { x: 440, y: 200, forma: 'rebote' };
export const PATRONES = [
  { nombre: 'prado', conejos: [suelo, salto, paso] },
  { nombre: 'rebote', conejos: [suelo, salto, rebote, paso] },
  { nombre: 'saltos', conejos: [suelo, salto, { x: 600, y: 295, forma: 'suelo' }, paso] },
  { nombre: 'paso', conejos: [suelo, rebote, paso] },
].map(p => ({ ...p, jabali: { x: 350, y: 292 }, jirafa: { x: 900, y: 180 } }));
