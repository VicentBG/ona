import assert from 'node:assert/strict';
import test from 'node:test';

const modulo = () => import('../src/game/ambientes.js');

test('ocho ambientes por distancia, ciclo repetible y reinicio en bosque de día', async () => {
  const { AMBIENTES, TRAMO_AMBIENTE: tramo, estadoAmbiente } = await modulo();
  assert.deepEqual(AMBIENTES.map(a => `${a.bioma}:${a.noche}`), ['bosque:false','bosque:true','selva:false','selva:true','desierto:false','desierto:true','tundra:false','tundra:true']);
  for (let vuelta = 0; vuelta < 1000; vuelta++) for (let i = 0; i < 8; i++) {
    const s = estadoAmbiente((vuelta * 8 + i) * tramo + tramo / 2);
    assert.equal(s.actual, i); assert.equal(s.siguiente, (i + 1) % 8); assert.equal(s.mezcla, 0);
  }
  assert.equal(estadoAmbiente(0).actual, 0);
  assert.deepEqual(estadoAmbiente(-1), estadoAmbiente(0));
});

test('fundido continuo y monótono, sin reloj de pared ni saltos en la vuelta', async () => {
  const { estadoAmbiente, TRAMO_AMBIENTE: tramo, FUNDIDO } = await modulo();
  for (let i = 0; i < 8; i++) {
    let previa = 0;
    for (let d = tramo - FUNDIDO; d < tramo; d++) {
      const s = estadoAmbiente(i * tramo + d);
      assert.equal(s.actual, i); assert.ok(s.mezcla >= previa && s.mezcla <= 1);
      assert.ok(s.mezcla - previa <= 1.5 / FUNDIDO + 1e-10); previa = s.mezcla;
    }
    const antes = estadoAmbiente((i + 1) * tramo - 0.0001), despues = estadoAmbiente((i + 1) * tramo);
    assert.ok(antes.mezcla > 0.999999); assert.equal(antes.siguiente, despues.actual); assert.equal(despues.mezcla, 0);
  }
  assert.deepEqual(estadoAmbiente(1620), estadoAmbiente(1620), 'Misma distancia durante pausa = misma imagen');
});

test('el fundido usa dos imágenes ya compuestas y texturas fijas, sin sobremezclar primitivas', async () => {
  const { crearPaisaje } = await import('../src/game/art.js');
  const { TRAMO_AMBIENTE: tramo } = await modulo();
  let creados = 0, etiquetas = 0, dibujos = 0, imagenes = 0, destruidos = 0, shutdown; const textos = [], keys = new Set();
  const scene = {
    make: { graphics() { creados++; const g = new Proxy({}, { get: (_, k) => {
      if (k === 'clear') return () => { dibujos++; return g; };
      if (k === 'fillRect') return (x, y, w, h) => {
        assert.ok(!(x === 0 && w === 640 && y > 0 && y < 320 && h > 20), 'Sin panel horizontal intermedio que corte el paisaje');
        return g;
      };
      if (k === 'generateTexture') return key => { keys.add(key); return g; };
      if (k === 'destroy') return () => destruidos++;
      return () => g;
    } }); return g; } },
    events: { once(event, fn) { assert.equal(event, 'shutdown'); shutdown = fn; } },
    add: {
      image(x, y, key) { assert.ok(keys.has(key)); imagenes++; const s = new Proxy({}, { get: () => () => s }); return s; },
      text() { etiquetas++; const t = { setDepth: () => t, setText: s => { textos.push(s); return t; } }; return t; },
    },
  };
  const p = crearPaisaje(scene, { ancho: 640, alto: 360, suelo: 320 });
  for (let i = 0; i < 1000; i++) {
    p.actualizar(i * tramo + 1600); const antes = dibujos;
    p.actualizar(i * tramo + 1700); assert.equal(dibujos, antes, 'Mezclar no redibuja comandos');
  }
  assert.equal(creados, 1); assert.equal(imagenes, 2); assert.equal(etiquetas, 1); assert.equal(p.capas.length, 2);
  assert.deepEqual([...keys], ['paisaje-0', 'paisaje-1']);
  assert.ok(textos.includes('Desierto · noche')); assert.ok(textos.includes('Tundra · día'));
  p.actualizar(0); assert.equal(p.etiquetaActual, 0);
  shutdown(); assert.equal(destruidos, 1, 'Liberar pincel auxiliar al reiniciar/salir');
});

test('terreno, vegetación y rótulo contrastados sin una franja lisa de acción', async () => {
  const { AMBIENTES, coloresTerreno } = await modulo();
  const luz = hex => { const c = [hex >> 16 & 255, hex >> 8 & 255, hex & 255].map(n => { n /= 255; return n <= 0.04045 ? n / 12.92 : ((n + 0.055) / 1.055) ** 2.4; }); return c[0] * .2126 + c[1] * .7152 + c[2] * .0722; };
  const contraste = (a, b) => (Math.max(luz(a), luz(b)) + .05) / (Math.min(luz(a), luz(b)) + .05);
  for (const a of AMBIENTES) for (const fondo of Object.values(coloresTerreno(a))) {
    assert.ok(contraste(0x123a43, fondo) > 4.5, 'Contorno oscuro sobre terreno y vegetación');
    assert.ok(contraste(0x87503c, fondo) > 3, 'Silueta marrón sobre terreno y vegetación');
  }
  assert.ok(contraste(0x123a43, 0xfffdf8) > 7, 'Etiqueta estable en todos los ambientes');
});
