import assert from 'node:assert/strict';
import test from 'node:test';

test('el escenario lógico es fijo, sin meta ni físicas según viewport', async () => {
  const { NIVEL } = await import('../src/game/level.js');
  assert.deepEqual(NIVEL, { ancho: 640, alto: 360, suelo: 320 });
  assert.equal('meta' in NIVEL, false);
});

test('el arte original genera diez texturas una vez y libera cada Graphics temporal', async () => {
  const { crearPersonajes } = await import('../src/game/art.js');
  const keys = new Set(); let destruidos = 0;
  const scene = {
    textures: { exists: key => keys.has(key) },
    make: { graphics: () => {
      const graphics = new Proxy({}, { get: (_, key) => {
        if (key === 'generateTexture') return name => { assert.ok(!keys.has(name)); keys.add(name); return graphics; };
        if (key === 'destroy') return () => { destruidos++; };
        return () => graphics;
      } });
      return graphics;
    } },
  };
  crearPersonajes(scene);
  assert.deepEqual([...keys].sort(), ['conejo-0','conejo-1','jabali-0','jabali-1','jirafa','ona-agachada','ona-aire','ona-paso-0','ona-paso-1','ona-quieta']);
  assert.equal(destruidos, 10);
  crearPersonajes(scene);
  assert.equal(destruidos, 10, 'Reiniciar no regenera texturas');
});
