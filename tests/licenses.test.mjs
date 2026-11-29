import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import test from 'node:test';

const texto = path => readFile(new URL(`../${path}`, import.meta.url), 'utf8');
const normalizar = s => s.replace(/^\s*\* ?/gm, '').replace(/\s+/g, ' ').trim();

test('la distribución conserva los avisos de las dependencias y componentes incorporados', async () => {
  const avisos = normalizar(await texto('public/third-party-licenses.txt'));
  for (const [nombre, archivo] of [['phaser', 'LICENSE.md'], ['eventemitter3', 'LICENSE']]) {
    const paquete = JSON.parse(await texto(`node_modules/${nombre}/package.json`));
    assert.ok(avisos.includes(`${nombre} ${paquete.version}`), `Versión de ${nombre}`);
    assert.ok(avisos.includes(normalizar(await texto(`node_modules/${nombre}/${archivo}`))), `Aviso completo de ${nombre}`);
  }
  for (const archivo of ['geom/polygon/Earcut.js', 'geom/polygon/Simplify.js', 'physics/matter-js/lib/license.js']) {
    const fuente = await texto(`node_modules/phaser/src/${archivo}`);
    const bloque = [...fuente.matchAll(/\/\*([\s\S]*?)\*\//g)].map(m => m[1]).find(b => b.includes('Copyright (c)'));
    assert.ok(bloque, `Aviso original localizado: ${archivo}`);
    assert.ok(avisos.includes(normalizar(bloque)), `Aviso completo: ${archivo}`);
  }
  for (const autor of ['Stefan Gustavson and Ian McEwan', 'Minko Gechev', 'Gavin Kistner', 'Vladimir Agafonkin']) {
    assert.ok(avisos.includes(autor), `Atribución: ${autor}`);
  }
  assert.equal(await texto('dist/third-party-licenses.txt'), await texto('public/third-party-licenses.txt'), 'Astro copia los avisos íntegros al artefacto');
});
