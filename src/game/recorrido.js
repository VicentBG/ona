import { DIFICULTAD as D, RECORRIDO as R, PATRONES } from './level.js';

// Los IDs pertenecen a plazas, no a una historia infinita de apariciones.
export function idsTramo(slot) {
  return ['c0', 'c1', 'c2', 'c3', 'j', 'g'].map(id => `${slot}:${id}`);
}

export function crearRecorrido() {
  return { tramos: Array.from({ length: R.tramos }, (_, slot) => ({ slot, x: R.entrada + slot * R.longitud, patron: slot % PATRONES.length })), siguiente: R.tramos % PATRONES.length, reciclajes: 0 };
}

// Solo lo llama el paso fijo de Arcade (no el reloj de pared o el tamaño del
// viewport). Integrar también el cruce del tope evita depender de la partición dt.
export function avanzar(partida, recorrido, milis) {
  if (partida.estado !== 'jugando' || !Number.isFinite(milis) || milis <= 0) return [];
  const dt = milis / 1000;
  const v = Math.min(D.maxima, D.inicial + D.aceleracion * partida.tiempoActivo / 1000);
  const crece = Math.min(dt, Math.max(0, (D.maxima - v) / D.aceleracion));
  const dx = v * crece + D.aceleracion * crece * crece / 2 + D.maxima * (dt - crece);
  partida.tiempoActivo += milis;
  partida.velocidad = Math.min(D.maxima, D.inicial + D.aceleracion * partida.tiempoActivo / 1000);
  partida.distancia += dx;
  for (const t of recorrido.tramos) t.x -= dx;
  const reciclados = new Set();
  let primero = recorrido.tramos.reduce((a, b) => a.x < b.x ? a : b);
  while (primero.x + R.longitud < -R.margen) {
    primero.x = Math.max(...recorrido.tramos.map(t => t.x)) + R.longitud;
    primero.patron = recorrido.siguiente;
    recorrido.siguiente = (recorrido.siguiente + 1) % PATRONES.length;
    recorrido.reciclajes++;
    for (const id of idsTramo(primero.slot)) {
      partida.capturas.delete(id); partida.abatidos.delete(id);
    }
    reciclados.add(primero.slot);
    primero = recorrido.tramos.reduce((a, b) => a.x < b.x ? a : b);
  }
  return [...reciclados];
}
