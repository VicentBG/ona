import { AMBIENTES, coloresTerreno, estadoAmbiente } from './ambientes.js';

// Caricaturas originales dibujadas con primitivas. Sin fotos, fuentes externas
// ni sprites de terceros. Las texturas pertenecen a la instancia de Phaser.
const C = { tinta: 0x123a43, blanco: 0xfffdf8, negro: 0x172a30, rosa: 0xf4adad, crema: 0xfff4dc, marron: 0x87503c };

function elipse(g, x, y, w, h, color) {
  g.fillStyle(color).fillEllipse(x, y, w, h);
  g.lineStyle(2, C.tinta).strokeEllipse(x, y, w, h);
}
function linea(g, x, y, x2, y2, grosor, color = C.tinta) {
  g.lineStyle(grosor, color).lineBetween(x, y, x2, y2);
}

export function crearPersonajes(scene) {
  if (scene.textures.exists('ona-quieta')) return;
  function textura(nombre, ancho, alto, dibujar) {
    const g = scene.make.graphics({ add: false });
    dibujar(g);
    g.generateTexture(nombre, ancho, alto);
    g.destroy();
  }
  for (const [nombre, paso] of [['quieta', 0], ['paso-0', -5], ['paso-1', 5], ['aire', 8]]) {
    textura(`ona-${nombre}`, 96, 80, g => {
      // Cola, patas largas, cuerpo claro con mancha negra y orejas caídas.
      linea(g, 20, 42, 8, 25 + paso / 2, 6, C.blanco);
      linea(g, 28, 49, 26 + paso, 76, 7, C.blanco);
      linea(g, 58, 48, 63 - paso, 76, 7, C.blanco);
      elipse(g, 26 + paso, 76, 15, 6, C.negro);
      elipse(g, 63 - paso, 76, 15, 6, C.negro);
      elipse(g, 43, 42, 58, 34, C.blanco);
      g.fillStyle(C.negro).fillEllipse(29, 40, 25, 29);
      elipse(g, 66, 31, 25, 29, C.blanco);
      elipse(g, 72, 21, 30, 30, C.negro);
      elipse(g, 81, 29, 25, 15, C.blanco);
      elipse(g, 61, 28, 14, 29, C.negro);
      g.fillStyle(C.blanco).fillEllipse(76, 18, 6, 22);
      g.fillStyle(C.tinta).fillCircle(79, 18, 2.4).fillEllipse(91, 28, 7, 6);
      g.fillStyle(C.blanco).fillCircle(79.8, 17.2, 0.8);
      g.fillStyle(C.rosa).fillRoundedRect(83, 34, 6, 7, 3);
      linea(g, 62, 39, 73, 41, 4, 0xe09a44);
    });
  }
  textura('ona-agachada', 96, 80, g => {
    linea(g, 20, 63, 7, 56, 5, C.blanco);
    elipse(g, 43, 62, 61, 23, C.blanco);
    g.fillStyle(C.negro).fillEllipse(30, 61, 25, 21);
    linea(g, 28, 70, 20, 76, 6, C.blanco); linea(g, 61, 70, 70, 76, 6, C.blanco);
    elipse(g, 20, 76, 16, 6, C.negro); elipse(g, 70, 76, 16, 6, C.negro);
    elipse(g, 72, 57, 28, 24, C.negro);
    elipse(g, 83, 62, 23, 14, C.blanco);
    elipse(g, 62, 61, 12, 24, C.negro);
    g.fillStyle(C.blanco).fillEllipse(75, 55, 5, 17);
    g.fillStyle(C.tinta).fillCircle(80, 54, 2).fillEllipse(92, 61, 6, 5);
  });
  textura('jirafa', 160, 280, g => {
    // Patas al fondo, a ambos lados del hueco. Vientre a y=246 (mundo 286).
    linea(g, 18, 225, 8, 278, 9, 0xc2a174); linea(g, 141, 225, 153, 278, 9, 0xc2a174);
    elipse(g, 79, 210, 132, 72, 0xffda76);
    g.fillStyle(0xffda76).fillRoundedRect(103, 41, 27, 162, 10);
    g.lineStyle(2, C.tinta).strokeRoundedRect(103, 41, 27, 162, 10);
    elipse(g, 121, 38, 51, 35, 0xffda76);
    linea(g, 107, 24, 104, 9, 5); linea(g, 125, 23, 128, 8, 5);
    elipse(g, 98, 28, 20, 10, 0xffda76);
    for (const [x, y] of [[40, 199], [74, 220], [107, 205], [119, 163], [112, 115], [119, 71]]) {
      g.fillStyle(0x87503c).fillEllipse(x, y, 16, 19);
    }
    g.fillStyle(C.tinta).fillCircle(133, 34, 3).fillEllipse(143, 43, 6, 4);
  });
  for (let frame = 0; frame < 2; frame++) {
    textura(`conejo-${frame}`, 32, 40, g => {
      elipse(g, 11, 11 - frame, 8, 21, C.crema);
      elipse(g, 21, 11 + frame, 8, 21, C.crema);
      g.fillStyle(C.rosa).fillEllipse(11, 10 - frame, 3, 13).fillEllipse(21, 10 + frame, 3, 13);
      elipse(g, 16, 28, 25, 22, C.crema);
      g.fillStyle(C.tinta).fillCircle(11, 25, 1.5).fillCircle(21, 25, 1.5);
      g.fillStyle(C.rosa).fillTriangle(14, 29, 18, 29, 16, 32);
      linea(g, 6, 34, 1, 33, 1); linea(g, 26, 34, 31, 33, 1);
    });
    textura(`jabali-${frame}`, 80, 56, g => {
      const paso = frame ? 3 : -3;
      linea(g, 18, 38, 17 + paso, 52, 7); linea(g, 53, 38, 54 - paso, 52, 7);
      elipse(g, 33, 28, 54, 35, C.marron);
      g.fillStyle(C.tinta).fillTriangle(15, 14, 22, 5, 25, 15).fillTriangle(29, 12, 35, 4, 39, 13);
      elipse(g, 58, 30, 28, 29, C.marron);
      elipse(g, 70, 36, 16, 13, 0xca9980);
      g.fillStyle(C.tinta).fillCircle(70, 35, 1.3).fillCircle(75, 35, 1.3).fillCircle(61, 24, 2);
      g.fillStyle(C.crema).fillTriangle(60, 40, 63, 46, 67, 38);
      linea(g, 8, 25, 2, 19, 3);
    });
  }
}

function dibujarAmbiente(g, a, nivel) {
  g.clear().fillStyle(a.cielo).fillRect(0, 0, nivel.ancho, nivel.alto);
  if (a.noche) {
    // Luna y estrellas fijas: sin destellos, partículas o movimiento espacial.
    for (const [x, y] of [[250, 40], [330, 75], [440, 28], [605, 92]]) g.fillStyle(0xfff4dc).fillCircle(x, y, 2);
    g.fillStyle(0xfff4dc).fillCircle(550, 55, 18);
    g.fillStyle(a.cielo).fillCircle(558, 49, 16);
  } else {
    g.fillStyle(0xffda76).fillCircle(550, 55, 20);
    g.fillStyle(0xfffdf8).fillEllipse(300, 55, 100, 25).fillEllipse(330, 50, 60, 30);
  }
  g.fillStyle(a.relieve).fillEllipse(200, 190, 700, 180).fillEllipse(580, 180, 400, 180);
  if (a.bioma === 'tundra') for (const x of [90, 370, 610]) {
    g.fillStyle(a.relieve).fillTriangle(x - 120, 170, x, 60, x + 120, 170);
    g.fillStyle(0xf9fcfd).fillTriangle(x - 35, 90, x, 60, x + 35, 90);
  }
  // Lomas y vegetación llegan al mismo suelo que los actores: sin panel a y=155.
  // Toda esta capa es paisaje sin contornos ni cuerpos, de menor contraste que
  // los obstáculos; se compone opaca antes de fundir los dos ambientes.
  const c = coloresTerreno(a);
  g.fillStyle(c.base).fillEllipse(320, 355, 1400, 470);
  g.fillStyle(c.loma).fillEllipse(75, 410, 850, 490).fillEllipse(650, 435, 650, 470);
  if (a.bioma === 'bosque') {
    for (const [x, copa] of [[35, 160], [400, 140], [610, 190]]) {
      g.fillStyle(c.troncos).fillRect(x - 6, copa, 12, nivel.suelo - copa);
      g.fillStyle(c.vegetacion).fillCircle(x, copa, 48).fillCircle(x - 30, copa + 25, 38).fillCircle(x + 30, copa + 25, 38);
    }
  } else if (a.bioma === 'selva') {
    for (const [x, copa] of [[45, 115], [410, 150], [620, 125]]) {
      g.fillStyle(c.troncos).fillRect(x - 5, copa, 10, nivel.suelo - copa);
      g.fillStyle(c.vegetacion).fillTriangle(x, copa, x - 80, copa + 60, x - 25, copa - 5)
        .fillTriangle(x, copa, x + 80, copa + 60, x + 25, copa - 5).fillEllipse(x, copa - 5, 100, 25);
      g.fillEllipse(x - 30, 305, 65, 25).fillEllipse(x + 30, 305, 65, 25);
    }
    g.lineStyle(3, c.vegetacion).lineBetween(260, 0, 260, 235).lineBetween(470, 0, 470, 190);
  } else if (a.bioma === 'desierto') {
    for (const [x, alto] of [[35, 140], [400, 170], [610, 120]]) {
      const y = nivel.suelo - alto;
      g.fillStyle(c.vegetacion).fillRoundedRect(x, y, 16, alto, 8)
        .fillRoundedRect(x - 22, y + 25, 12, 55, 6).fillRect(x - 16, y + 68, 28, 12)
        .fillRoundedRect(x + 26, y + 12, 12, 55, 6).fillRect(x + 8, y + 55, 26, 12);
    }
  } else {
    for (const [x, copa] of [[40, 170], [420, 190], [620, 145]]) {
      g.fillStyle(c.troncos).fillRect(x - 5, copa + 50, 10, nivel.suelo - copa - 50);
      g.fillStyle(c.vegetacion).fillTriangle(x - 35, copa + 70, x, copa, x + 35, copa + 70)
        .fillTriangle(x - 48, 305, x, copa + 40, x + 48, 305);
    }
  }
  // Pequeños detalles enlazan el paisaje con la base, sin tapar ni teñir actores.
  g.lineStyle(2, c.detalles);
  for (const x of [75, 235, 350, 515, 585]) g.lineBetween(x, nivel.suelo, x - 4, nivel.suelo - 8).lineBetween(x, nivel.suelo, x + 5, nivel.suelo - 5);
  g.fillStyle(a.suelo).fillRect(0, nivel.suelo, nivel.ancho, nivel.alto - nivel.suelo);
  g.fillStyle(a.franja).fillRect(0, nivel.suelo + 10, nivel.ancho, 15);
}

export function crearPaisaje(scene, nivel) {
  // Componer cada fondo opaco ANTES de aplicar alpha: en Graphics la alpha
  // se aplica a cada primitiva y sobremezcla el relieve durante el fade.
  // generateTexture actualiza/refresca el mismo CanvasTexture si la clave existe.
  const pincel = scene.make.graphics({ add: false });
  scene.events.once('shutdown', () => pincel.destroy());
  const keys = ['paisaje-0', 'paisaje-1'];
  const indices = [-1, -1];
  function pintar(i, indice) {
    dibujarAmbiente(pincel, AMBIENTES[indice], nivel);
    pincel.generateTexture(keys[i], nivel.ancho, nivel.alto);
    indices[i] = indice;
  }
  pintar(0, 0); pintar(1, 1);
  const capas = keys.map((key, i) => scene.add.image(0, 0, key).setOrigin(0, 0).setDepth(-2 + i));
  const etiqueta = scene.add.text(16, 16, '', { fontFamily: 'sans-serif', fontSize: '16px', color: '#123a43', backgroundColor: '#fffdf8', fixedWidth: 200, fixedHeight: 30, padding: { left: 6, top: 4 } }).setDepth(3);
  const paisaje = { capas, etiqueta, etiquetaActual: -1,
    actualizar(distancia) {
      const s = estadoAmbiente(distancia);
      for (const [i, indice] of [s.actual, s.siguiente].entries()) {
        if (indices[i] !== indice) pintar(i, indice);
      }
      capas[1].setAlpha(s.mezcla);
      const dominante = s.mezcla >= 0.5 ? s.siguiente : s.actual;
      if (this.etiquetaActual !== dominante) {
        const a = AMBIENTES[dominante];
        etiqueta.setText(`${a.nombre} · ${a.noche ? 'noche' : 'día'}`);
        this.etiquetaActual = dominante;
      }
      this.estado = s;
    },
  };
  paisaje.actualizar(0);
  return paisaje;
}
