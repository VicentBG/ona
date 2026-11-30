import assert from 'node:assert/strict';
import test from 'node:test';

const cargar = async () => ({ ...await import('../src/game/recorrido.js'), ...await import('../src/game/level.js'), ...await import('../src/game/rules.js') });

test('aceleración por tiempo activo, integración exacta y tope independiente de pasos', async () => {
  const { nuevaPartida, crearRecorrido, avanzar, DIFICULTAD: d } = await cargar();
  const a = nuevaPartida(), b = nuevaPartida(), ra = crearRecorrido(), rb = crearRecorrido();
  avanzar(a, ra, 90_000);
  for (let i = 0; i < 5400; i++) avanzar(b, rb, 1000 / 60);
  assert.equal(a.velocidad, d.maxima); assert.equal(b.velocidad, d.maxima);
  assert.ok(Math.abs(a.distancia - b.distancia) < 1e-6);
  for (let i = 0; i < ra.tramos.length; i++) {
    assert.equal(ra.tramos[i].patron, rb.tramos[i].patron);
    assert.ok(Math.abs(ra.tramos[i].x - rb.tramos[i].x) < 1e-6);
  }
  const t = (d.maxima - d.inicial) / d.aceleracion;
  assert.equal(a.distancia, (d.inicial + d.maxima) * t / 2 + d.maxima * (90 - t));
  for (const estado of ['pausa', 'fin']) {
    a.estado = estado; const antes = structuredClone({ a, ra });
    assert.deepEqual(avanzar(a, ra, 60_000), []); assert.deepEqual({ a, ra }, antes);
  }
  assert.equal(a.vidas, 5); assert.equal(b.estado, 'jugando', 'Ni distancia ni número de tramos ganan la partida');
});

test('muchos tramos: identidades reutilizadas, conjuntos acotados y coordenadas locales', async () => {
  const { nuevaPartida, capturar, pisar, crearRecorrido, avanzar, idsTramo, RECORRIDO: r, PATRONES } = await cargar();
  const p = nuevaPartida(), camino = crearRecorrido(), ids = new Set(camino.tramos.flatMap(t => idsTramo(t.slot)));
  const patrones = new Set();
  for (let paso = 0; paso < 50_000; paso++) {
    for (const t of camino.tramos) {
      patrones.add(t.patron);
      for (const id of idsTramo(t.slot).slice(0, 4)) capturar(p, id);
      pisar(p, idsTramo(t.slot)[4]);
    }
    avanzar(p, camino, 1000);
    assert.equal(camino.tramos.length, r.tramos);
    assert.ok(p.capturas.size <= r.tramos * 4); assert.ok(p.abatidos.size <= r.tramos);
    const orden = [...camino.tramos].sort((a, b) => a.x - b.x);
    for (const [i, t] of orden.entries()) {
      assert.ok(t.x >= -r.longitud - r.margen && t.x <= r.entrada + (r.tramos - 1) * r.longitud);
      if (i) assert.ok(Math.abs(t.x - orden[i - 1].x - r.longitud) < 1e-6);
      for (const id of idsTramo(t.slot)) assert.ok(ids.has(id));
    }
  }
  assert.equal(ids.size, 18); assert.equal(patrones.size, PATRONES.length);
  assert.ok(camino.reciclajes > 10_000); assert.ok(p.conejos > 10_000);
  assert.equal(p.estado, 'jugando');
  const next = nuevaPartida(), inicio = crearRecorrido();
  assert.equal(next.distancia, 0); assert.equal(next.tiempoActivo, 0); assert.equal(next.velocidad, 220);
  assert.equal(next.puntos, 0); assert.equal(next.conejos, 0); assert.equal(next.vidas, 5);
  assert.equal(next.capturas.size + next.abatidos.size, 0); assert.equal(inicio.reciclajes, 0);
  assert.deepEqual(inicio.tramos.map(t => t.x), [640, 1840, 3040]);
});

test('cada identidad vuelve a puntuar solo tras reciclar su propio tramo', async () => {
  const { nuevaPartida, capturar, pisar, crearRecorrido, avanzar, idsTramo } = await cargar();
  const p = nuevaPartida(), r = crearRecorrido(); const [id, , , , jabali] = idsTramo(0);
  assert.equal(capturar(p, id), true); assert.equal(capturar(p, id), false);
  assert.equal(pisar(p, jabali), true); assert.equal(pisar(p, jabali), false);
  const viejo = r.tramos[0].patron;
  avanzar(p, r, 9000);
  assert.notEqual(r.tramos[0].patron, viejo);
  assert.equal(capturar(p, id), true); assert.equal(pisar(p, jabali), true);
  assert.equal(p.conejos, 2); assert.equal(p.puntos, 12);
});

test('patrones diseñados con anticipación, separación de acciones y cuatro capturas alcanzables', async () => {
  const { PATRONES, RECORRIDO: r, DIFICULTAD: d } = await cargar();
  const formas = new Set();
  for (const p of PATRONES) {
    assert.ok(p.conejos.length <= 4);
    assert.ok((p.jirafa.x - p.jabali.x) / d.maxima > 1.5, 'Tiempo para acabar el rebote y agacharse');
    assert.ok((r.longitud + p.jabali.x - p.jirafa.x - 90) / d.maxima > 1.5, 'Salir del techo antes de otro salto');
    for (const c of p.conejos) {
      formas.add(c.forma); assert.ok(c.x >= 100 && c.x < r.longitud);
      if (c.forma === 'suelo') assert.equal(c.y, 295);
      if (c.forma === 'salto') { assert.equal(c.x, p.jabali.x); assert.equal(c.y, 210); }
      if (c.forma === 'paso') { assert.equal(c.x, p.jirafa.x); assert.equal(c.y, 295); }
      if (c.forma === 'rebote') {
        for (const v of [d.inicial, d.maxima]) {
          const t = (c.x - p.jabali.x) / v;
          const pie = 278 - 350 * t + 500 * t * t;
          assert.ok(pie - 56 < c.y + 18 && pie > c.y - 6, 'Bonus dentro de la trayectoria del rebote');
        }
      }
    }
  }
  assert.deepEqual([...formas].sort(), ['paso', 'rebote', 'salto', 'suelo']);
  assert.ok((640 - r.onaX) / d.maxima - 0.84 > 0.5, 'Margen visible sobre el tiempo de salto al máximo');
});
