import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import test from 'node:test';

const read = (path) => readFile(new URL(`../${path}`, import.meta.url), 'utf8');

test('la partida captura una vez, limita daño y separa pausa y fin', async () => {
  const { nuevaPartida, capturar, golpear } = await import('../src/game/rules.js');
  const s = nuevaPartida();
  assert.equal(s.vidas, 5);
  assert.equal(capturar(s, 'a'), true);
  assert.equal(capturar(s, 'a'), false);
  assert.equal(s.capturas.size, 1);
  assert.equal(golpear(s, 0), true);
  assert.equal(golpear(s, 100), false);
  s.estado = 'pausa';
  assert.equal(capturar(s, 'b'), false);
  assert.equal(golpear(s, 2000), false);
  s.estado = 'jugando';
  assert.equal(golpear(s, 2000), true);
  assert.equal(golpear(s, 4000), true);
  assert.equal(golpear(s, 6000), true);
  assert.equal(golpear(s, 8000), true);
  assert.equal(s.estado, 'fin');
  assert.equal(capturar(s, 'c'), false);
  const next = nuevaPartida();
  assert.equal(next.estado, 'jugando');
  assert.equal(next.capturas.size, 0);
});

test('entradas simultáneas se liberan por fuente y salto solo tiene un flanco', async () => {
  const { crearEntrada } = await import('../src/game/input.js');
  const i = crearEntrada();
  i.pulsar('p1', 'agachar'); i.pulsar('p2', 'salto');
  assert.equal(i.agacharse(), true);
  assert.equal(i.saltar(), true);
  assert.equal(i.saltar(), false);
  i.pulsar('p2', 'salto');
  assert.equal(i.saltar(), false, 'No repetir por mantener el botón');
  i.soltar('p2');
  assert.equal(i.agacharse(), true);
  i.pulsar('k1', 'agachar'); i.soltar('p1');
  assert.equal(i.agacharse(), true, 'Otra fuente todavía mantiene la postura');
  i.limpiar(); assert.equal(i.agacharse(), false); assert.equal(i.saltar(), false);
});

test('la ruta ofrece controles HTML y carga el motor solo mediante import dinámico', async () => {
  const page = await read('dist/juego/index.html');
  assert.match(page, /<h1[^>]*>Juega con Ona<\/h1>/);
  assert.match(page, /<noscript>/);
  assert.match(page, /data-start/);
  assert.match(page, /data-action="agachar"/);
  assert.doesNotMatch(page, /data-action="(?:izquierda|derecha)"/);
  assert.match(page, /data-score/);
  assert.match(page, /data-distance/);
  assert.match(page, /data-speed/);
  assert.doesNotMatch(page, /data-count>0<\/span>\/3/);
  assert.match(page, /Supervivencia infinita/);
  assert.doesNotMatch(page.match(/<p[^>]*data-status[^>]*>[\s\S]*?<\/p>/)[0], /data-distance|data-speed/, 'No anunciar progreso a cada tick');
  assert.match(page, /data-action="salto"/);
  assert.doesNotMatch(page, /<canvas|modulepreload/);
  const source = await read('src/game/controller.js');
  assert.match(source, /await import\('\.\/phaser-game.js'\)/);
  assert.doesNotMatch(source, /import .* from ['"]phaser/);
  assert.match(source, /pointercancel/);
  assert.match(source, /lostpointercapture/);
  assert.match(source, /visibilitychange/);
});
