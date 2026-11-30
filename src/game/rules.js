import { DIFICULTAD } from './level.js';

export function nuevaPartida() {
  return { estado: 'jugando', vidas: 5, puntos: 0, conejos: 0, distancia: 0, tiempoActivo: 0, velocidad: DIFICULTAD.inicial, capturas: new Set(), abatidos: new Set(), invulnerableHasta: -1 };
}

export function capturar(partida, id) {
  if (partida.estado !== 'jugando' || partida.capturas.has(id)) return false;
  partida.capturas.add(id);
  partida.conejos += 1;
  partida.puntos += 1;
  return true;
}

export function pisar(partida, id) {
  if (partida.estado !== 'jugando' || partida.abatidos.has(id)) return false;
  partida.abatidos.add(id);
  partida.puntos += 5;
  return true;
}

// El tiempo procede del reloj de la escena: la pausa no consume protección.
export function golpear(partida, tiempo) {
  if (partida.estado !== 'jugando' || tiempo < partida.invulnerableHasta) return false;
  partida.vidas -= 1;
  partida.invulnerableHasta = tiempo + 1200;
  if (partida.vidas === 0) partida.estado = 'fin';
  return true;
}
