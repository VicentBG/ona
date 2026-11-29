import assert from 'node:assert/strict';
import test from 'node:test';

test('pisotón solo al atravesar el lomo descendiendo, no por el lado o al subir', async () => {
  const { esPisoton } = await import('../src/game/mechanics.js');
  const enemigo = { left: 100, right: 164, top: 278, bottom: 320 };
  const ona = { left: 110, right: 174, bottom: 282, previousBottom: 276, velocityY: 300 };
  assert.equal(esPisoton(ona, enemigo), true);
  assert.equal(esPisoton({ ...ona, velocityY: -300 }, enemigo), false);
  assert.equal(esPisoton({ ...ona, previousBottom: 300 }, enemigo), false);
  assert.equal(esPisoton({ ...ona, left: 170, right: 234 }, enemigo), false);
  assert.equal(esPisoton({ ...ona, bottom: 270 }, enemigo), false);
});

test('agacharse mantiene pies y no permite levantarse dentro de un obstáculo', async () => {
  const { cajaOna, solapan, postura } = await import('../src/game/mechanics.js');
  const pie = 320, normal = cajaOna(100, pie, false), baja = cajaOna(100, pie, true);
  assert.equal(normal.bottom, baja.bottom);
  assert.equal(normal.bottom - normal.top, 56);
  assert.equal(baja.bottom - baja.top, 28);
  const techo = { left: 80, right: 180, top: 140, bottom: 286 };
  assert.equal(solapan(normal, techo), true);
  assert.equal(solapan(baja, techo), false);
  assert.equal(postura(true, true, false, false), true);
  assert.equal(postura(true, false, false, false), false, 'No encogerse en vuelo');
  assert.equal(postura(false, true, true, true), true, 'Liberar no atraviesa el techo');
  assert.equal(postura(false, true, true, false), false);
});

test('redimensionar el cuerpo no desplaza el dibujo ni descarta el avance del frame', async () => {
  const { aplicarPostura } = await import('../src/game/mechanics.js');
  const b = { height: 56, position: { x: 110, y: 264 }, prev: { y: 264 }, prevFrame: { y: 264 },
    setSize(w, h) { this.height = h; return this; }, setOffset() { return this; }, updateCenter() {} };
  b.position.x += 3.6; b.position.y += 0.2;
  const x = b.position.x, dy = b.position.y - b.prevFrame.y, pie = b.position.y + b.height;
  aplicarPostura(b, true);
  assert.equal(b.position.x, x); assert.equal(b.position.y + b.height, pie);
  assert.ok(Math.abs(b.position.y - b.prevFrame.y - dy) < 0.001);
  aplicarPostura(b, false);
  assert.equal(b.position.y + b.height, pie); assert.equal(b.position.x, x);
});

test('cinco vidas, conejo uno, jabalí cinco una sola vez y sin daño por pisar', async () => {
  const { nuevaPartida, capturar, pisar, golpear } = await import('../src/game/rules.js');
  const p = nuevaPartida();
  assert.equal(p.vidas, 5); assert.equal(p.puntos, 0);
  assert.equal(capturar(p, 'a'), true); assert.equal(capturar(p, 'a'), false);
  assert.equal(p.puntos, 1);
  assert.equal(pisar(p, 'a'), true); assert.equal(pisar(p, 'a'), false);
  assert.equal(p.puntos, 6); assert.equal(p.vidas, 5);
  p.estado = 'pausa'; assert.equal(pisar(p, 'b'), false);
  p.estado = 'jugando';
  for (let i = 0; i < 5; i++) { assert.equal(golpear(p, i * 1200), true); assert.equal(golpear(p, i * 1200 + 1), false); }
  assert.equal(p.estado, 'fin'); assert.equal(pisar(p, 'c'), false);
  const siguiente = nuevaPartida();assert.equal(siguiente.puntos, 0);assert.equal(siguiente.abatidos.size, 0);assert.equal(siguiente.capturas.size, 0);
});
