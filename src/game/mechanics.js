// Geometría y acciones del prototipo; coordenadas lógicas, no del viewport.
export const MOVIMIENTO = { velocidad: 220, salto: -470, rebote: -350 };

export function solapan(a, b) {
  return a.left < b.right && a.right > b.left && a.top < b.bottom && a.bottom > b.top;
}

export function cajaOna(centroX, pie, agachada) {
  return { left: centroX - 32, right: centroX + 32, top: pie - (agachada ? 28 : 56), bottom: pie };
}

export function aplicarPostura(body, agachada) {
  const altura = body.height;
  body.setSize(64, agachada ? 28 : 56, false).setOffset(16, agachada ? 52 : 24);
  const dy = altura - body.height;
  // Arcade sincroniza el dibujo en postUpdate. Trasladar también los orígenes
  // previos evita convertir el cambio de altura en movimiento o perder el avance.
  for (const p of [body.position, body.prev, body.prevFrame]) p.y += dy;
  body.updateCenter();
}

export function esPisoton(ona, enemigo) {
  return ona.velocityY > 0 && ona.previousBottom <= enemigo.top + 1 && ona.bottom >= enemigo.top &&
    ona.left < enemigo.right && ona.right > enemigo.left;
}

export function postura(sostenida, enSuelo, agachada, techo) {
  // Agacharse tiene prioridad en tierra. No encoger en vuelo ni añadir picado.
  return (sostenida && enSuelo) || (agachada && techo);
}
