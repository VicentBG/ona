import Phaser from 'phaser';
import { capturar, pisar, golpear } from './rules.js';
import { MOVIMIENTO, esPisoton, cajaOna, solapan, postura, aplicarPostura } from './mechanics.js';
import { NIVEL, RECORRIDO, PATRONES } from './level.js';
import { crearRecorrido, avanzar, idsTramo } from './recorrido.js';
import { crearPersonajes, crearPaisaje } from './art.js';

// Este módulo y sus dibujos originales solo se descargan tras Jugar.
// Ni Astro SSR ni las demás páginas importan el motor.
export function crearJuego(parent, entrada, partida, informar, progreso = () => {}) {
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
          const suelo = this.physics.add.staticGroup();
          suelo.add(this.add.rectangle(320, 340, 640, 40, 0, 0));
          this.ona = this.add.sprite(RECORRIDO.onaX, 280, 'ona-quieta').setDepth(1);
          this.physics.add.existing(this.ona);
          this.ona.body.setSize(64, 56).setOffset(16, 24).setCollideWorldBounds(true);
          this.agachada = false;
          this.physics.add.collider(this.ona, suelo);
          this.conejos = this.physics.add.staticGroup();
          this.jabalies = this.physics.add.staticGroup();
          this.jirafas = this.physics.add.staticGroup();
          this.recorrido = crearRecorrido();
          // Seis plazas por tramo: 4 conejos, 1 jabalí, 1 jirafa. No crear o
          // destruir sprites por aparición/captura; todos se reutilizan.
          this.pools = this.recorrido.tramos.map(t => idsTramo(t.slot).map((id, i) => {
            const grupo = i < 4 ? this.conejos : i === 4 ? this.jabalies : this.jirafas;
            const sprite = this.add.sprite(0, 0, i < 4 ? 'conejo-0' : i === 4 ? 'jabali-0' : 'jirafa').setData('id', id);
            grupo.add(sprite);
            if (i < 4) sprite.body.setCircle(12, 4, 14);
            else if (i === 4) sprite.body.setSize(64, 42, false).setOffset(8, 14);
            else sprite.body.setSize(116, 166, false).setOffset(22, 80);
            return { sprite, local: null };
          }));
          for (const t of this.recorrido.tramos) this.configurar(t);
          this.ultimoProgreso = 0;
          // Mover estáticos y comprobar overlaps explícitos DESPUÉS del paso:
          // b.prev sigue siendo el pie anterior del mismo paso, incluso si
          // Arcade hace varios subpasos en un frame de render lento.
          const mundo = this.physics.world;
          const paso = dt => this.avanzar(dt * 1000);
          mundo.on(Phaser.Physics.Arcade.Events.WORLD_STEP, paso);
          this.events.once(Phaser.Scenes.Events.SHUTDOWN, () => mundo.off(Phaser.Physics.Arcade.Events.WORLD_STEP, paso));
          this.add.text(28, 24, 'Ona avanza sola · Salta o agáchate', { fontFamily: 'sans-serif', fontSize: '16px', color: '#123a43' });
          game.canvas.setAttribute('role', 'img');
          game.canvas.setAttribute('aria-label', 'Recorrido infinito visual de Ona. Controles e instrucciones fuera del canvas.');
          const nivel = this;
          if (!observador) {
            // Rotar no puede recortar el canvas ni despertar la partida pausada.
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
              const destruido = new Promise((done) => game.events.once(Phaser.Core.Events.DESTROY, done));
              game.destroy(true);
              game.canvas.remove();
              game.loop.wake();
              return destruido;
            },
          });
        } catch (error) { fallo(error); }
      }
      configurar(tramo) {
        const p = PATRONES[tramo.patron];
        for (const [i, actor] of this.pools[tramo.slot].entries()) {
          actor.local = i < 4 ? p.conejos[i] : i === 4 ? p.jabali : p.jirafa;
          actor.sprite.body.enable = Boolean(actor.local);
          actor.sprite.setActive(Boolean(actor.local)).setVisible(Boolean(actor.local));
          if (actor.local) actor.sprite.body.reset(tramo.x + actor.local.x, actor.local.y);
        }
      }
      retirar(sprite) {
        sprite.body.enable = false;
        sprite.setActive(false).setVisible(false);
      }
      avanzar(milis) {
        if (partida.estado !== 'jugando') return;
        for (const slot of avanzar(partida, this.recorrido, milis)) this.configurar(this.recorrido.tramos[slot]);
        for (const tramo of this.recorrido.tramos) {
          for (const a of this.pools[tramo.slot]) {
            if (a.sprite.active) a.sprite.body.reset(tramo.x + a.local.x, a.local.y);
          }
        }
        this.physics.overlap(this.ona, this.conejos, (_, conejo) => {
          if (capturar(partida, conejo.getData('id'))) { this.retirar(conejo); informar(); }
        });
        this.physics.overlap(this.ona, this.jabalies, (_, jabali) => {
          const b = this.ona.body;
          if (esPisoton({ left: b.left, right: b.right, bottom: b.bottom, previousBottom: b.prev.y + b.height, velocityY: b.velocity.y }, jabali.body)) {
            if (pisar(partida, jabali.getData('id'))) {
              this.retirar(jabali); b.setVelocityY(MOVIMIENTO.rebote); informar();
            }
          } else if (golpear(partida, partida.tiempoActivo)) informar();
        });
        this.physics.overlap(this.ona, this.jirafas, () => {
          if (golpear(partida, partida.tiempoActivo)) informar();
        });
        if (partida.tiempoActivo - this.ultimoProgreso >= 250) {
          this.ultimoProgreso = partida.tiempoActivo;
          progreso(); // Texto ordinario, no anuncios live por cada frame.
        }
      }
      update() {
        if (partida.estado !== 'jugando') return;
        const b = this.ona.body;
        const normal = cajaOna(b.center.x, b.bottom, false);
        const techo = this.jirafas.getChildren().some(j => j.active && solapan(normal, j.body));
        const agachada = postura(entrada.agacharse(), b.blocked.down, this.agachada, techo);
        if (agachada !== this.agachada) {
          this.agachada = agachada;
          aplicarPostura(b, agachada);
        }
        const salto = entrada.saltar();
        if (salto && b.blocked.down && !agachada) b.setVelocityY(MOVIMIENTO.salto);
        if (agachada || !b.blocked.down || this.reducirMovimiento.matches) {
          this.ona.anims.stop();
          this.ona.setTexture(agachada ? 'ona-agachada' : b.blocked.down ? 'ona-quieta' : 'ona-aire');
        } else this.ona.play('ona-camina', true);
        for (const [grupo, anim, textura] of [[this.jabalies, 'jabali-camina', 'jabali-0'], [this.conejos, 'conejo-respira', 'conejo-0']]) {
          for (const s of grupo.getChildren()) {
            if (!s.active) continue;
            if (this.reducirMovimiento.matches) { s.anims.stop(); s.setTexture(textura); }
            else s.play(anim, true);
          }
        }
        this.ona.setAlpha(partida.tiempoActivo < partida.invulnerableHasta ? 0.65 : 1);
      }
    }
    try {
      game = new Phaser.Game({
        type: Phaser.AUTO, parent, width: 640, height: 360,
        backgroundColor: '#e9f4f5',
        scale: { mode: Phaser.Scale.FIT, autoCenter: Phaser.Scale.CENTER_BOTH },
        physics: { default: 'arcade', arcade: { gravity: { y: 1000 }, fps: 60, fixedStep: true, debug: false } },
        input: { keyboard: false, mouse: false, touch: false, gamepad: false },
        audio: { noAudio: true }, banner: false, scene: Nivel,
      });
    } catch (error) { fallo(error); }
  });
}
