import Phaser from 'phaser';
import { capturar, pisar, golpear, terminar } from './rules.js';
import { MOVIMIENTO, esPisoton, cajaOna, solapan, postura, aplicarPostura } from './mechanics.js';
import { NIVEL } from './level.js';
import { crearPersonajes, crearPaisaje } from './art.js';

// Este módulo y sus dibujos originales solo se descargan tras Jugar.
// Ni Astro SSR ni las demás páginas importan el motor.
export function crearJuego(parent, entrada, partida, informar) {
  return new Promise((resolve, reject) => {
    let game;
    let observador;
    const fallo = (error) => {
      clearTimeout(limite);
      observador?.disconnect();
      if (game) {
        game.destroy(true);
        game.canvas?.remove();
        if (game.isRunning) game.loop.wake();
      }
      reject(error);
    };
    const limite = setTimeout(() => fallo(new Error('El motor no pudo iniciar en 10 segundos')), 10_000);
    class Nivel extends Phaser.Scene {
      create() {
        try {
          crearPersonajes(this);
          crearPaisaje(this, NIVEL);
          this.reducirMovimiento = window.matchMedia('(prefers-reduced-motion: reduce)');
          if (!this.anims.exists('ona-camina')) {
            for (const [key, frames, frameRate] of [
              ['ona-camina', ['ona-paso-0', 'ona-paso-1'], 8],
              ['conejo-respira', ['conejo-0', 'conejo-1'], 2],
              ['jabali-camina', ['jabali-0', 'jabali-1'], 6],
            ]) this.anims.create({ key, frames: frames.map(key => ({ key })), frameRate, repeat: -1 });
          }
          this.physics.world.setBounds(0, 0, NIVEL.ancho, NIVEL.alto);
          this.cameras.main.setBounds(0, 0, NIVEL.ancho, NIVEL.alto);
          const suelo = this.physics.add.staticGroup();
          const terreno = this.add.rectangle(NIVEL.ancho / 2, 340, NIVEL.ancho, 40, 0, 0);
          suelo.add(terreno);
          for (const { x, y, ancho } of NIVEL.plataformas) {
            const bloque = this.add.rectangle(x, y, ancho, 20, 0x87503c).setStrokeStyle(2, 0x123a43);
            suelo.add(bloque);
            this.add.rectangle(x, y - 9, ancho, 6, 0x83b28a);
          }
          this.ona = this.add.sprite(70, 280, 'ona-quieta').setDepth(1);
          this.physics.add.existing(this.ona);
          this.ona.body.setSize(64, 56).setOffset(16, 24).setCollideWorldBounds(true);
          this.agachada = false;
          this.physics.add.collider(this.ona, suelo);
          this.cameras.main.startFollow(this.ona, true);
          const conejos = this.physics.add.staticGroup();
          for (const { id, x, y } of NIVEL.conejos) {
            const conejo = this.add.sprite(x, y, 'conejo-0');
            if (!this.reducirMovimiento.matches) conejo.play('conejo-respira');
            conejo.setData('id', id);
            conejos.add(conejo);
            conejo.body.setCircle(12, 4, 14);
          }
          this.physics.add.overlap(this.ona, conejos, (_, conejo) => {
            if (capturar(partida, conejo.getData('id'))) {
              conejos.remove(conejo, true, true);
              informar();
            }
          });
          this.jabalies = this.physics.add.group({ allowGravity: false });
          for (const { id, x } of NIVEL.jabalies) {
            const jabali = this.add.sprite(x, 292, 'jabali-0').setData('id', id).setData('origen', x);
            this.jabalies.add(jabali);
            jabali.body.setSize(64, 42).setOffset(8, 14).setVelocityX(35);
            if (!this.reducirMovimiento.matches) jabali.play('jabali-camina');
          }
          this.physics.add.overlap(this.ona, this.jabalies, (_, jabali) => {
            const b = this.ona.body;
            if (esPisoton({ left: b.left, right: b.right, bottom: b.bottom, previousBottom: b.prev.y + b.height, velocityY: b.velocity.y }, jabali.body)) {
              if (pisar(partida, jabali.getData('id'))) {
                this.jabalies.remove(jabali, true, true);
                b.setVelocityY(MOVIMIENTO.rebote);
                informar();
              }
            } else if (golpear(partida, this.time.now)) informar();
          });
          this.jirafas = this.physics.add.staticGroup();
          for (const { x } of NIVEL.jirafas) {
            const jirafa = this.add.sprite(x, 180, 'jirafa');
            this.jirafas.add(jirafa);
            // Las patas se dibujan detrás del paso: el obstáculo es vientre/cuello.
            jirafa.body.setSize(116, 166, false).setOffset(22, 80);
            this.add.text(x - 60, 18, 'Agáchate ↓', { fontFamily: 'sans-serif', fontSize: '16px', color: '#123a43' });
          }
          this.physics.add.overlap(this.ona, this.jirafas, () => {
            if (golpear(partida, this.time.now)) informar();
          });
          const meta = this.add.rectangle(NIVEL.meta, 260, 24, 120, 0, 0);
          this.physics.add.existing(meta, true);
          this.physics.add.overlap(this.ona, meta, () => { terminar(partida); informar(); });
          this.add.text(28, 24, 'Prueba de acciones · Ona avanza sola', { fontFamily: 'sans-serif', fontSize: '16px', color: '#123a43' });
          this.add.text(NIVEL.meta - 85, 182, 'Fin de la prueba', { fontFamily: 'sans-serif', fontSize: '16px', color: '#123a43' });
          game.canvas.setAttribute('role', 'img');
          game.canvas.setAttribute('aria-label', 'Escenario visual de plataformas de Ona. Controles e instrucciones fuera del canvas.');
          const nivel = this;
          if (!observador) {
            // La escala debe actualizarse también con el bucle dormido: rotar
            // no puede recortar el canvas ni despertar la simulación pausada.
            observador = new ResizeObserver(() => {
              game.scale.getParentBounds();
              game.scale.refresh();
            });
            observador.observe(parent);
          }
          clearTimeout(limite);
          resolve({
            pausar() { entrada.limpiar(); game.pause(); game.loop.sleep(); },
            continuar() { game.resume(); game.loop.wake(); },
            reiniciar() { entrada.limpiar(); nivel.scene.restart(); this.continuar(); },
            destruir() {
              entrada.limpiar();
              observador.disconnect();
              // destroy es asíncrono: despertar permite que ocurra el frame de
              // destrucción incluso si el juego estaba dormido. Esperar DESTROY
              // antes de crear otra instancia, también tras volver de bfcache.
              const destruido = new Promise((done) => game.events.once(Phaser.Core.Events.DESTROY, done));
              game.destroy(true);
              game.canvas.remove();
              game.loop.wake();
              return destruido;
            },
          });
        } catch (error) {
          fallo(error);
        }
      }
      update() {
        if (partida.estado !== 'jugando') return;
        const b = this.ona.body;
        b.setVelocityX(MOVIMIENTO.velocidad);
        const normal = cajaOna(b.center.x, b.bottom, false);
        const techo = this.jirafas.getChildren().some(j => solapan(normal, j.body));
        const agachada = postura(entrada.agacharse(), b.blocked.down, this.agachada, techo);
        if (agachada !== this.agachada) {
          this.agachada = agachada;
          aplicarPostura(b, agachada);
        }
        const salto = entrada.saltar(); // Consumir incluso si se agacha: sin salto diferido.
        if (salto && b.blocked.down && !agachada) b.setVelocityY(MOVIMIENTO.salto);
        if (agachada || !b.blocked.down || this.reducirMovimiento.matches) {
          this.ona.anims.stop();
          this.ona.setTexture(agachada ? 'ona-agachada' : b.blocked.down ? 'ona-quieta' : 'ona-aire');
        } else this.ona.play('ona-camina', true);
        for (const jabali of this.jabalies.getChildren()) {
          const origen = jabali.getData('origen');
          if (jabali.x < origen - 35) jabali.body.setVelocityX(35);
          if (jabali.x > origen + 35) jabali.body.setVelocityX(-35);
          jabali.setFlipX(jabali.body.velocity.x < 0);
          if (this.reducirMovimiento.matches) jabali.anims.stop();
        }
        // Protección visible y constante: sin parpadeos ni sacudidas de cámara.
        this.ona.setAlpha(this.time.now < partida.invulnerableHasta ? 0.65 : 1);
        if (this.reducirMovimiento.matches) {
          for (const conejo of this.children.list) if (conejo.getData('id')) conejo.anims.stop();
        }
      }
    }
    try {
      game = new Phaser.Game({
        type: Phaser.AUTO, parent, width: 640, height: 360,
        backgroundColor: '#e9f4f5',
        scale: { mode: Phaser.Scale.FIT, autoCenter: Phaser.Scale.CENTER_BOTH },
        physics: { default: 'arcade', arcade: { gravity: { y: 1000 }, debug: false } },
        input: { keyboard: false, mouse: false, touch: false, gamepad: false },
        audio: { noAudio: true }, banner: false, scene: Nivel,
      });
    } catch (error) { fallo(error); }
  });
}
