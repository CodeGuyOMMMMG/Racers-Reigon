/* ============================================================
   Turbo Tumble - game orchestration, race logic, rendering & UI
   ============================================================ */
(() => {
  'use strict';

  const canvas = document.getElementById('game');
  const ctx = canvas.getContext('2d');

  let W = 0, H = 0, DPR = 1;

  const BOT_DIFFICULTIES = [
    { id: 'easy', name: 'Easy', emoji: '🐣', speed: 0.82, skill: 0.84, band: 0.10, item: 1.25 },
    { id: 'normal', name: 'Normal', emoji: '🤖', speed: 0.92, skill: 0.96, band: 0.09, item: 1.0 },
    { id: 'hard', name: 'Hard', emoji: '🔥', speed: 1.0, skill: 1.05, band: 0.06, item: 0.85 },
    { id: 'insane', name: 'Insane', emoji: '💀', speed: 1.08, skill: 1.13, band: 0.04, item: 0.7 },
  ];

  const App = {
    mode: 'menu',            // 'menu' | 'race' | 'results'
    players: 1,
    selections: [defaultSelection(0), defaultSelection(1)],
    trackIndex: 0,
    botDifficulty: 1,
    race: null,
    paused: false,
    keys: new Set(),
    justPressed: new Set(),
  };

  /* ============================================================
     Input
     ============================================================ */
  const BLOCK_KEYS = new Set(['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Space']);

  window.addEventListener('keydown', (e) => {
    if (BLOCK_KEYS.has(e.code) && App.mode === 'race') e.preventDefault();
    if (!App.keys.has(e.code) && !e.repeat) App.justPressed.add(e.code);
    App.keys.add(e.code);

    if (e.code === 'Escape' || e.code === 'KeyP') {
      if (App.mode === 'race') togglePause();
    }
    if (e.code === 'KeyM') SFX.toggleMute();
  });

  window.addEventListener('keyup', (e) => {
    App.keys.delete(e.code);
  });

  window.addEventListener('blur', () => {
    App.keys.clear();
    App.justPressed.clear();
  });

  function humanInput(index) {
    const k = App.keys;
    const jp = App.justPressed;
    if (index === 0) {
      const single = App.players === 1;
      const throttle = k.has('KeyW') || (single && k.has('ArrowUp'));
      const brake = k.has('KeyS') || (single && k.has('ArrowDown'));
      let steer = 0;
      if (k.has('KeyA') || (single && k.has('ArrowLeft'))) steer -= 1;
      if (k.has('KeyD') || (single && k.has('ArrowRight'))) steer += 1;
      const item = jp.has('KeyE') || (single && (jp.has('ShiftLeft') || jp.has('ShiftRight')));
      const throttlePressed = jp.has('KeyW') || (single && jp.has('ArrowUp'));
      return { throttle: throttle ? 1 : 0, brake: brake ? 1 : 0, steer, item, throttlePressed };
    }
    const throttle = k.has('ArrowUp');
    const brake = k.has('ArrowDown');
    let steer = 0;
    if (k.has('ArrowLeft')) steer -= 1;
    if (k.has('ArrowRight')) steer += 1;
    const item = jp.has('ShiftLeft') || jp.has('ShiftRight');
    const throttlePressed = jp.has('ArrowUp');
    return { throttle: throttle ? 1 : 0, brake: brake ? 1 : 0, steer, item, throttlePressed };
  }

  /* ============================================================
     Race
     ============================================================ */
  class Race {
    constructor(track, playerCount, selections, botDifficulty = 1) {
      this.track = track;
      this.playerCount = playerCount;
      this.difficulty = BOT_DIFFICULTIES[botDifficulty] || BOT_DIFFICULTIES[1];
      this.racers = [];
      this.boxes = [];
      this.hazards = [];
      this.projectiles = [];
      this.particles = [];
      this.texts = [];
      this.cameras = [];
      this.clock = 0;
      this.time = 0;
      this.countdown = 3.0;
      this.lastCount = 4;
      this.started = false;
      this.goTimer = 0;
      this.finishCounter = 1;
      this.endTimer = null;
      this.bumpCooldown = 0;
      this.zoom = playerCount === 1 ? 1.03 : 0.94;
      this.resultShown = false;

      const slots = [];
      for (let i = 0; i < 6; i++) {
        const row = Math.floor(i / 2);
        const col = i % 2;
        const off = (col === 0 ? -1 : 1) * Math.min(84, track.width * 0.24);
        let back = 30 + row * 78;
        let spot = null;
        for (let attempt = 0; attempt < 60; attempt++) {
          const tt = ((1 - back / track.length) % 1 + 1) % 1;
          const p = track.pointAt(tt);
          const x = p.x + p.nx * off;
          const y = p.y + p.ny * off;
          if (slots.every((q) => U.dist2(q.x, q.y, x, y) > 78 * 78)) {
            spot = { x, y, angle: p.angle, t: tt };
            break;
          }
          back += 18;
        }
        if (!spot) {
          const p = track.pointAt(0.955);
          spot = { x: p.x, y: p.y, angle: p.angle, t: 0.955 };
        }
        slots.push(spot);
      }
      const humanSlots = playerCount === 1 ? [2] : [2, 3];
      const takenChars = new Set(selections.slice(0, playerCount).map((s) => s.char));

      for (let i = 0; i < 6; i++) {
        const humanIndex = humanSlots.indexOf(i);
        const isHuman = humanIndex >= 0;
        const sel = isHuman ? selections[humanIndex] : (() => {
          const available = [];
          for (let c = 0; c < CHARACTERS.length; c++) if (!takenChars.has(c)) available.push(c);
          const ci = available.length ? U.pick(available) : U.randInt(0, CHARACTERS.length - 1);
          takenChars.add(ci);
          return { ...randomSelection(), char: ci };
        })();
        const racer = new Racer({
          id: i,
          isHuman,
          playerIndex: isHuman ? humanIndex : -1,
          selection: sel,
          track,
          race: this,
          x: slots[i].x,
          y: slots[i].y,
          angle: slots[i].angle,
          startT: slots[i].t,
          skill: U.rand(0.94, 1.02) * this.difficulty.skill,
        });
        if (racer.brain) racer.brain.itemAggro = this.difficulty.item;
        racer.startBoostReady = false;
        this.racers.push(racer);
        if (isHuman) this.cameras.push({ x: racer.x, y: racer.y });
      }

      for (const spot of track.boxSpots) {
        this.boxes.push({ x: spot.x, y: spot.y, active: true, timer: 0, phase: Math.random() * 10 });
      }
    }

    humans() { return this.racers.filter((r) => r.isHuman); }

    update(dt) {
      this.clock += dt;
      if (this.countdown > 0) {
        this.countdown -= dt;
        const n = Math.ceil(this.countdown);
        if (n !== this.lastCount && n > 0) {
          this.lastCount = n;
          SFX.countdown();
        }
        for (const r of this.humans()) {
          const inp = humanInput(r.playerIndex);
          if (inp.throttlePressed && this.countdown < 0.5) r.startBoostReady = true;
        }
        if (this.countdown <= 0) {
          this.started = true;
          this.goTimer = 0.9;
          SFX.go();
          for (const r of this.racers) {
            const wants = r.isHuman ? r.startBoostReady : Math.random() < 0.38;
            if (wants) {
              r.boostTimer = Math.max(r.boostTimer, 0.7);
              if (r.isHuman) SFX.boost();
            }
          }
        }
        this.updateCameras(dt);
        return;
      }

      this.time += dt;
      this.goTimer = Math.max(0, this.goTimer - dt);
      this.bumpCooldown = Math.max(0, this.bumpCooldown - dt);

      // racers
      for (const r of this.racers) {
        let input = { throttle: 0, brake: 0, steer: 0, item: false };
        if (r.isHuman && !r.finished) input = humanInput(r.playerIndex);
        else if (!r.isHuman && !r.finished && r.brain) input = r.brain.think(dt, this);
        r.update(dt, input, this);
        if (input.item && !r.finished) this.useItem(r);
        if (r.banner) {
          r.banner.timer -= dt;
          if (r.banner.timer <= 0) r.banner = null;
        }
      }

      this.updateBoxes(dt);
      this.updateHazards(dt);
      this.updateProjectiles(dt);
      this.updateKartCollisions(dt);
      this.updateParticles(dt);
      this.updateTexts(dt);
      this.updatePlaces();
      this.updateCameras(dt);
      this.emitEffects(dt);
      this.applyRubberBand();

      const humans = this.humans();
      if (humans.length && humans.every((r) => r.finished)) {
        if (this.endTimer === null) this.endTimer = 1.6;
        this.endTimer -= dt;
        if (this.endTimer <= 0 && !this.resultShown) {
          this.resultShown = true;
          finishRace(this);
        }
      }
    }

    applyRubberBand() {
      const humans = this.humans();
      if (!humans.length) return;
      const best = Math.max(...humans.map((h) => h.totalDist));
      for (const r of this.racers) {
        if (r.isHuman || !r.brain) continue;
        const gap = best - r.totalDist;
        const base = this.difficulty.speed;
        const band = this.difficulty.band;
        r.speedScale = U.clamp(base + gap * band, base - band * 0.8, base + band);
      }
    }

    updateCameras(dt) {
      const humans = this.humans();
      humans.forEach((r, i) => {
        const cam = this.cameras[i];
        if (!cam) return;
        const tx = r.x + r.vx * 0.38;
        const ty = r.y + r.vy * 0.38;
        const k = 1 - Math.exp(-6.5 * dt);
        cam.x += (tx - cam.x) * k;
        cam.y += (ty - cam.y) * k;
      });
    }

    updatePlaces() {
      const finished = this.racers.filter((r) => r.finished).sort((a, b) => a.finishPlace - b.finishPlace);
      const active = this.racers.filter((r) => !r.finished).sort((a, b) => b.totalDist - a.totalDist);
      [...finished, ...active].forEach((r, i) => { r.place = i + 1; });
    }

    updateBoxes(dt) {
      for (const box of this.boxes) {
        if (!box.active) {
          box.timer -= dt;
          if (box.timer <= 0) {
            box.active = true;
            box.phase = Math.random() * 10;
          }
          continue;
        }
        for (const r of this.racers) {
          if (r.finished || r.item || r.rollTimer > 0) continue;
          const grabR = 20 + r.radius;
          if (U.dist2(box.x, box.y, r.x, r.y) < grabR * grabR) {
            box.active = false;
            box.timer = 4;
            r.giveItem(rollItemFor(r.place, this.racers.length));
            this.addBurst(box.x, box.y, '#ffd166', 12, 170);
            if (r.isHuman) SFX.pickup();
            break;
          }
        }
      }
    }

    updateHazards(dt) {
      for (let i = this.hazards.length - 1; i >= 0; i--) {
        const h = this.hazards[i];
        h.life -= dt;
        h.arm -= dt;
        h.spin = (h.spin || 0) + dt * (h.type === 'blackhole' ? 3 : 1.6);
        if (h.life <= 0) { this.hazards.splice(i, 1); continue; }

        if (h.type === 'blackhole') {
          for (const r of this.racers) {
            if (r.finished) continue;
            const dx = h.x - r.x, dy = h.y - r.y;
            const d = Math.hypot(dx, dy);
            if (d < h.r * 1.5 && d > 1) {
              const pull = 950 * (1 - d / (h.r * 1.5));
              r.vx += (dx / d) * pull * dt;
              r.vy += (dy / d) * pull * dt;
            }
          }
        }

        let hit = false;
        for (const r of this.racers) {
          if (r.finished) continue;
          if (r === h.owner && h.arm > 0) continue;
          const hitR = h.type === 'blackhole' ? 30 : h.r;
          const rr = hitR + r.radius - 4;
          if (U.dist2(h.x, h.y, r.x, r.y) < rr * rr) {
            r.hit(this, h.type === 'blackhole' ? 'hit' : h.type);
            hit = true;
            break;
          }
        }
        if (hit) this.hazards.splice(i, 1);
      }
    }

    updateProjectiles(dt) {
      for (let i = this.projectiles.length - 1; i >= 0; i--) {
        const pr = this.projectiles[i];
        pr.life -= dt;
        if (pr.target && !pr.target.finished) {
          const desired = Math.atan2(pr.target.y - pr.y, pr.target.x - pr.x);
          const turn = U.clamp(U.angleDiff(desired, pr.angle), -4.2 * dt, 4.2 * dt);
          pr.angle += turn;
        }
        pr.x += Math.cos(pr.angle) * pr.speed * dt;
        pr.y += Math.sin(pr.angle) * pr.speed * dt;
        if (Math.random() < dt * 40) {
          this.addParticle(pr.x - Math.cos(pr.angle) * 14, pr.y - Math.sin(pr.angle) * 14,
            U.rand(-20, 20), U.rand(-20, 20), 0.35, Math.random() > 0.5 ? '#ff9f1c' : '#ffd166', U.rand(2, 5));
        }
        let hit = false;
        for (const r of this.racers) {
          if (r === pr.owner || r.finished) continue;
          const rr = 12 + r.radius;
          if (U.dist2(pr.x, pr.y, r.x, r.y) < rr * rr) {
            r.hit(this, 'rocket');
            hit = true;
            break;
          }
        }
        if (hit || pr.life <= 0) {
          this.addBurst(pr.x, pr.y, '#ff9f1c', 14, 220);
          this.projectiles.splice(i, 1);
        }
      }
    }

    updateKartCollisions() {
      if (this.time < 1.2) return; // brief grace period after the start
      const rs = this.racers.filter((r) => !r.finished);
      for (let i = 0; i < rs.length; i++) {
        for (let j = i + 1; j < rs.length; j++) {
          const a = rs[i], b = rs[j];
          const dx = b.x - a.x, dy = b.y - a.y;
          const d = Math.hypot(dx, dy);
          const minD = a.radius + b.radius;
          if (d > 0 && d < minD) {
            const nx = dx / d, ny = dy / d;
            const overlap = (minD - d) / 2;
            a.x -= nx * overlap; a.y -= ny * overlap;
            b.x += nx * overlap; b.y += ny * overlap;
            const rvx = b.vx - a.vx, rvy = b.vy - a.vy;
            const rel = rvx * nx + rvy * ny;
            if (rel < 0) {
              const imp = rel * 0.85;
              a.vx += nx * imp; a.vy += ny * imp;
              b.vx -= nx * imp; b.vy -= ny * imp;
            }
            if ((a.isHuman || b.isHuman) && this.bumpCooldown <= 0) {
              this.bumpCooldown = 0.25;
              SFX.bumper();
              this.addBurst((a.x + b.x) / 2, (a.y + b.y) / 2, '#fff8e7', 5, 90);
            }
          }
        }
      }
    }

    emitEffects(dt) {
      for (const r of this.racers) {
        if (r.boostTimer > 0 && !r.finished) {
          const cos = Math.cos(r.angle), sin = Math.sin(r.angle);
          if (Math.random() < dt * 55) {
            this.addParticle(
              r.x - cos * 26 + U.rand(-5, 5), r.y - sin * 26 + U.rand(-5, 5),
              -cos * U.rand(40, 120) + U.rand(-30, 30), -sin * U.rand(40, 120) + U.rand(-30, 30),
              U.rand(0.2, 0.5), Math.random() > 0.4 ? '#ff9f1c' : '#ffd166', U.rand(2, 5.5),
            );
          }
        }
        if (!r.offroad && r.slip > 90 && r.speed > 150 && Math.random() < dt * 40) {
          const cos = Math.cos(r.angle), sin = Math.sin(r.angle);
          this.addParticle(
            r.x - cos * 16 + U.rand(-9, 9), r.y - sin * 16 + U.rand(-9, 9),
            U.rand(-24, 24), U.rand(-24, 24), U.rand(0.3, 0.7),
            Math.random() > 0.5 ? 'rgba(255,255,255,0.75)' : 'rgba(207,214,255,0.6)', U.rand(2.5, 5),
          );
        }
        if (r.offroad && r.speed > 70 && Math.random() < dt * 22) {
          this.addParticle(
            r.x + U.rand(-10, 10), r.y + U.rand(-10, 10),
            U.rand(-30, 30), U.rand(-30, 30), U.rand(0.3, 0.7),
            this.track.theme.dust, U.rand(2, 5),
          );
        }
        if (r.spinTimer > 0 && Math.random() < dt * 25) {
          this.addParticle(r.x + U.rand(-14, 14), r.y + U.rand(-14, 14), U.rand(-40, 40), U.rand(-60, -10),
            U.rand(0.3, 0.6), '#ffd166', U.rand(2, 4));
        }
      }
    }

    addParticle(x, y, vx, vy, life, color, size) {
      if (this.particles.length > 620) this.particles.shift();
      this.particles.push({ x, y, vx, vy, life, max: life, color, size });
    }

    addBurst(x, y, color, count, speed) {
      for (let i = 0; i < count; i++) {
        const a = Math.random() * U.TAU;
        const s = U.rand(speed * 0.3, speed);
        this.addParticle(x, y, Math.cos(a) * s, Math.sin(a) * s, U.rand(0.3, 0.8), color, U.rand(2, 5));
      }
    }

    addText(x, y, text, color) {
      this.texts.push({ x, y, text, color, life: 1.0, max: 1.0 });
    }

    updateParticles(dt) {
      for (let i = this.particles.length - 1; i >= 0; i--) {
        const p = this.particles[i];
        p.life -= dt;
        if (p.life <= 0) { this.particles.splice(i, 1); continue; }
        p.x += p.vx * dt;
        p.y += p.vy * dt;
        p.vx *= Math.exp(-3 * dt);
        p.vy *= Math.exp(-3 * dt);
      }
    }

    updateTexts(dt) {
      for (let i = this.texts.length - 1; i >= 0; i--) {
        const t = this.texts[i];
        t.life -= dt;
        t.y -= 40 * dt;
        if (t.life <= 0) this.texts.splice(i, 1);
      }
    }

    useItem(r) {
      if (!r.item || r.rollTimer > 0 || r.finished) return;
      const id = r.item;
      r.item = null;
      r.useFlash = 0.3;
      const cos = Math.cos(r.angle), sin = Math.sin(r.angle);

      if (id === 'boost') {
        r.boostTimer = Math.max(r.boostTimer, 1.1);
        if (r.isHuman) SFX.boost();
        this.addBurst(r.x - cos * 20, r.y - sin * 20, '#ffd166', 10, 160);
      } else if (id === 'shield') {
        r.shieldTimer = 6;
        if (r.isHuman) SFX.shield();
        this.addBurst(r.x, r.y, '#4cc9f0', 14, 150);
      } else if (id === 'rocket') {
        const ahead = this.racers
          .filter((o) => o !== r && !o.finished)
          .map((o) => ({ o, d: (o.totalDist - r.totalDist + 2) % 1 }))
          .filter((e) => e.d < 0.5)
          .sort((a, b) => a.d - b.d)[0];
        this.projectiles.push({
          x: r.x + cos * 34, y: r.y + sin * 34, angle: r.angle,
          owner: r, target: ahead ? ahead.o : null, life: 5, speed: 700,
        });
        if (r.isHuman) SFX.boost();
      } else if (id === 'banana' || id === 'oil' || id === 'mine') {
        const rad = id === 'banana' ? 13 : id === 'mine' ? 15 : 25;
        this.hazards.push({
          type: id,
          x: r.x - cos * 44, y: r.y - sin * 44,
          owner: r, arm: 0.7, life: id === 'mine' ? 60 : 45,
          r: rad, spin: Math.random() * Math.PI,
        });
        if (r.isHuman) SFX.drop();
      } else if (id === 'mega' || id === 'mini') {
        r.sizeTimer = 8;
        r.sizeKind = id === 'mega' ? 1 : -1;
        this.addBurst(r.x, r.y, id === 'mega' ? '#ff9f1c' : '#80ed99', 14, 170);
        if (r.isHuman) SFX.shield();
      } else if (id === 'blur') {
        this.applyToOpponents(r, (o) => {
          o.blurTimer = Math.max(o.blurTimer, 2.2);
          this.addText(o.x, o.y, 'BLUR!', '#b388ff');
          this.addBurst(o.x, o.y, '#b388ff', 10, 150);
        });
        if (r.isHuman) SFX.hit();
      } else if (id === 'mirror') {
        this.applyToOpponents(r, (o) => {
          o.mirrorTimer = Math.max(o.mirrorTimer, 3.2);
          this.addText(o.x, o.y, 'MIRRORED!', '#f15bb5');
        });
        if (r.isHuman) SFX.shield();
      } else if (id === 'freeze') {
        this.applyToOpponents(r, (o) => {
          o.freezeTimer = Math.max(o.freezeTimer, 1.5);
          o.angVel = 0;
          this.addBurst(o.x, o.y, '#a9def9', 12, 130);
          this.addText(o.x, o.y, 'FROZEN!', '#a9def9');
        });
        if (r.isHuman) SFX.shield();
      } else if (id === 'confetti') {
        this.applyToOpponents(r, (o) => {
          if (o.spinTimer <= 0) {
            o.spinTimer = 0.9;
            o.spinDir = Math.random() > 0.5 ? 1 : -1;
          }
          for (let i = 0; i < 14; i++) {
            this.addParticle(o.x, o.y, U.rand(-160, 160), U.rand(-160, 160), U.rand(0.5, 1.1),
              U.pick(['#ff4d6d', '#ffd166', '#4cc9f0', '#2ec4b6', '#9b5de5', '#80ed99']), U.rand(2, 5));
          }
          this.addText(o.x, o.y, 'CONFETTI!', '#ffb703');
        });
        if (r.isHuman) SFX.itemGet();
      } else if (id === 'swap') {
        const ahead = this.racers
          .filter((o) => o !== r && !o.finished && o.totalDist > r.totalDist)
          .sort((a, b) => a.totalDist - b.totalDist)[0];
        if (ahead) {
          const keys = ['x', 'y', 'angle', 'vx', 'vy', 'lap', 'nextCp', 'lastCp', 'progress', 'prevT', 'totalDist'];
          for (const k of keys) { const tmp = r[k]; r[k] = ahead[k]; ahead[k] = tmp; }
          this.addBurst(r.x, r.y, '#f9c74f', 16, 200);
          this.addBurst(ahead.x, ahead.y, '#f9c74f', 16, 200);
          this.addText(r.x, r.y, 'SWAP!', '#f9c74f');
          this.addText(ahead.x, ahead.y, 'SWAP!', '#f9c74f');
          if (r.isHuman || ahead.isHuman) SFX.shield();
        } else if (r.isHuman) {
          SFX.bumper();
        }
      } else if (id === 'rainbow') {
        r.rainbowTimer = 3.2;
        r.boostTimer = Math.max(r.boostTimer, 2.4);
        this.addBurst(r.x, r.y, '#ff8fab', 18, 220);
        if (r.isHuman) SFX.boost();
      } else if (id === 'ghost') {
        r.ghostTimer = 5;
        this.addBurst(r.x, r.y, '#cbd5e1', 12, 140);
        if (r.isHuman) SFX.shield();
      } else if (id === 'rocketStorm') {
        const targets = this.racers
          .filter((o) => o !== r && !o.finished)
          .map((o) => ({ o, d: (o.totalDist - r.totalDist + 2) % 1 }))
          .sort((a, b) => a.d - b.d)
          .slice(0, 3)
          .map((e) => e.o);
        for (let i = 0; i < 3; i++) {
          this.projectiles.push({
            x: r.x + cos * 30, y: r.y + sin * 30,
            angle: r.angle + (i - 1) * 0.22,
            owner: r, target: targets[i] || targets[targets.length - 1] || null,
            life: 6, speed: 700,
          });
        }
        if (r.isHuman) SFX.boost();
      } else if (id === 'blackHole') {
        this.hazards.push({
          type: 'blackhole', x: r.x - cos * 160, y: r.y - sin * 160,
          owner: r, arm: 0.4, life: 4.5, r: 230, spin: 0,
        });
        if (r.isHuman) SFX.boost();
      }
    }

    applyToOpponents(owner, fn) {
      for (const o of this.racers) {
        if (o === owner || o.finished) continue;
        fn(o);
      }
    }

    onLap(r, lap) {
      if (!r.isHuman) return;
      const final = lap === this.track.laps - 1;
      r.banner = {
        text: final ? 'FINAL LAP!' : `LAP ${lap + 1}`,
        color: final ? '#ff4d6d' : '#ffd166',
        timer: 1.7,
      };
    }

    onRacerFinish(r) {
      if (r.isHuman) {
        SFX.finish();
        r.banner = { text: `FINISHED ${U.ordinal(r.finishPlace).toUpperCase()}!`, color: '#ffd166', timer: 3.2 };
      }
    }

    standings() {
      const finished = this.racers.filter((r) => r.finished).sort((a, b) => a.finishPlace - b.finishPlace);
      const active = this.racers.filter((r) => !r.finished).sort((a, b) => b.totalDist - a.totalDist);
      return [...finished, ...active];
    }

    /* ------------------------ rendering ------------------------ */
    render(ctx, W, H) {
      this.renderViewports(ctx, W, H);
    }

    renderViewports(ctx, W, H) {
      const vps = [];
      if (this.playerCount === 1) {
        vps.push({ x: 0, y: 0, w: W, h: H, humanIndex: 0 });
      } else {
        const half = Math.floor(H / 2);
        vps.push({ x: 0, y: 0, w: W, h: half, humanIndex: 0 });
        vps.push({ x: 0, y: half, w: W, h: H - half, humanIndex: 1 });
      }
      const humans = this.humans();
      for (const vp of vps) {
        const racer = humans[vp.humanIndex] || humans[0];
        if (!racer) continue;
        const cam = this.cameras[vp.humanIndex] || { x: racer.x, y: racer.y };
        this.renderViewport(ctx, vp, cam, racer);
      }
      if (vps.length > 1) {
        ctx.fillStyle = 'rgba(8,10,20,0.9)';
        ctx.fillRect(0, vps[0].h - 2, W, 4);
      }
    }

    renderViewport(ctx, vp, cam, racer) {
      const speedK = U.clamp(racer.speed / (racer.maxSpeed * 1.6), 0, 1);
      const zoom = this.zoom * (1 - speedK * 0.05);
      ctx.save();
      ctx.beginPath();
      ctx.rect(vp.x, vp.y, vp.w, vp.h);
      ctx.clip();

      // sky / ground fallback
      ctx.fillStyle = this.track.theme.bg;
      ctx.fillRect(vp.x, vp.y, vp.w, vp.h);

      if (racer.blurTimer > 0) ctx.filter = 'blur(3px)';
      const wobbleX = racer.blurTimer > 0 ? Math.sin(this.clock * 9) * 10 : 0;
      const wobbleY = racer.blurTimer > 0 ? Math.cos(this.clock * 7) * 6 : 0;
      ctx.translate(vp.x + vp.w / 2 + wobbleX, vp.y + vp.h / 2 + wobbleY);
      ctx.scale(zoom, zoom);
      ctx.translate(-cam.x, -cam.y);

      const viewLeft = cam.x - vp.w / 2 / zoom;
      const viewTop = cam.y - vp.h / 2 / zoom;
      const viewW = vp.w / zoom;
      const viewH = vp.h / zoom;

      this.blitWorld(ctx, viewLeft, viewTop, viewW, viewH);

      const inView = (x, y, pad = 80) =>
        x > viewLeft - pad && x < viewLeft + viewW + pad && y > viewTop - pad && y < viewTop + viewH + pad;

      // item boxes
      for (const box of this.boxes) {
        if (!box.active) continue;
        if (!inView(box.x, box.y)) continue;
        this.drawBox(ctx, box);
      }

      // hazards
      for (const h of this.hazards) {
        if (!inView(h.x, h.y)) continue;
        this.drawHazard(ctx, h);
      }

      // projectiles
      for (const pr of this.projectiles) {
        if (!inView(pr.x, pr.y)) continue;
        this.drawRocket(ctx, pr);
      }

      // racers (sorted by y for a nice overlap)
      const sorted = [...this.racers].sort((a, b) => a.y - b.y);
      for (const r of sorted) {
        if (!inView(r.x, r.y, 120)) continue;
        const tag = this.playerCount === 2 && r.isHuman ? `P${r.playerIndex + 1}` : null;
        R.drawKart(ctx, r.x, r.y, r.angle, r.cfg, {
          boosting: r.boostTimer > 0,
          shield: r.shieldTimer > 0,
          spinning: r.spinTimer > 0,
          alpha: r.finished ? 0.55 : r.ghostTimer > 0 ? 0.4 : 1,
          time: r.time,
          scale: r.sizeScale,
          tag,
          tagColor: r.playerIndex === 0 ? '#ff8fa3' : '#7bdff2',
        });
        if (r.freezeTimer > 0) {
          ctx.fillStyle = 'rgba(169,222,249,0.38)';
          ctx.beginPath(); ctx.arc(r.x, r.y, 26 * r.sizeScale, 0, U.TAU); ctx.fill();
          ctx.strokeStyle = 'rgba(255,255,255,0.7)';
          ctx.lineWidth = 2;
          ctx.stroke();
        }
        if (r.rainbowTimer > 0) {
          const hue = (this.clock * 240) % 360;
          ctx.strokeStyle = `hsl(${hue}, 90%, 65%)`;
          ctx.lineWidth = 3;
          ctx.beginPath(); ctx.arc(r.x, r.y, 27 * r.sizeScale, 0, U.TAU); ctx.stroke();
        }
      }

      // particles
      for (const p of this.particles) {
        if (!inView(p.x, p.y)) continue;
        const a = U.clamp(p.life / p.max, 0, 1);
        ctx.globalAlpha = a;
        ctx.fillStyle = p.color;
        ctx.beginPath();
        ctx.arc(p.x, p.y, p.size * (0.5 + a * 0.5), 0, U.TAU);
        ctx.fill();
      }
      ctx.globalAlpha = 1;

      // floating texts
      for (const t of this.texts) {
        const a = U.clamp(t.life / t.max, 0, 1);
        ctx.globalAlpha = a;
        R.drawText(ctx, t.text, t.x, t.y, { size: 17, align: 'center', color: t.color });
        ctx.globalAlpha = 1;
      }

      ctx.restore();

      // ---- screen-space HUD ----
      this.drawHUD(ctx, vp, racer);
    }

    blitWorld(ctx, left, top, vw, vh) {
      const world = this.track.world;
      const rs = world.rs || 1;
      const sx = Math.max(0, (left + world.offX) * rs);
      const sy = Math.max(0, (top + world.offY) * rs);
      const ex = Math.min(world.canvas.width, (left + world.offX + vw) * rs);
      const ey = Math.min(world.canvas.height, (top + world.offY + vh) * rs);
      if (ex > sx && ey > sy) {
        ctx.drawImage(
          world.canvas,
          sx, sy, ex - sx, ey - sy,
          sx / rs - world.offX, sy / rs - world.offY, (ex - sx) / rs, (ey - sy) / rs,
        );
      }
    }

    drawBox(ctx, box) {
      const bob = Math.sin(this.clock * 2.6 + box.phase) * 4;
      const sway = Math.sin(this.clock * 1.7 + box.phase) * 0.16;
      ctx.save();
      ctx.translate(box.x, box.y + bob);

      ctx.fillStyle = 'rgba(0,0,0,0.18)';
      ctx.beginPath();
      ctx.ellipse(2, 20 - bob, 18, 7, 0, 0, U.TAU);
      ctx.fill();

      const g = ctx.createRadialGradient(0, 0, 4, 0, 0, 38);
      g.addColorStop(0, 'rgba(255,209,102,0.55)');
      g.addColorStop(1, 'rgba(255,209,102,0)');
      ctx.fillStyle = g;
      ctx.beginPath(); ctx.arc(0, 0, 38, 0, U.TAU); ctx.fill();

      ctx.rotate(sway);
      const grad = ctx.createLinearGradient(-17, -17, 17, 17);
      grad.addColorStop(0, '#ff4d6d');
      grad.addColorStop(0.5, '#ffd166');
      grad.addColorStop(1, '#4cc9f0');
      U.roundRect(ctx, -17, -17, 34, 34, 8);
      ctx.fillStyle = grad;
      ctx.globalAlpha = 0.92;
      ctx.fill();
      ctx.globalAlpha = 1;
      ctx.lineWidth = 3;
      ctx.strokeStyle = '#fff8e7';
      ctx.stroke();

      R.drawText(ctx, '?', 0, 1, { size: 22, align: 'center', color: '#fff', stroke: 'rgba(16,19,31,0.55)', lineWidth: 4 });
      ctx.restore();
    }

    drawHazard(ctx, h) {
      ctx.save();
      ctx.translate(h.x, h.y);
      if (h.type === 'banana') {
        ctx.rotate(h.spin);
        ctx.fillStyle = 'rgba(0,0,0,0.18)';
        ctx.beginPath(); ctx.ellipse(2, 5, 14, 5, 0, 0, U.TAU); ctx.fill();
        ctx.beginPath();
        ctx.moveTo(-12, -4);
        ctx.quadraticCurveTo(-12, 10, 12, 8);
        ctx.quadraticCurveTo(1, 3, 1, -8);
        ctx.closePath();
        ctx.fillStyle = '#ffd166';
        ctx.fill();
        ctx.strokeStyle = '#c77700';
        ctx.lineWidth = 2;
        ctx.stroke();
        ctx.fillStyle = '#6a4c00';
        ctx.beginPath(); ctx.arc(-1, -9, 3, 0, U.TAU); ctx.fill();
      } else if (h.type === 'mine') {
        const blink = Math.sin(this.clock * 14) > 0;
        ctx.fillStyle = 'rgba(0,0,0,0.2)';
        ctx.beginPath(); ctx.ellipse(2, 4, 16, 7, 0, 0, U.TAU); ctx.fill();
        ctx.save();
        ctx.rotate(h.spin * 0.4);
        ctx.fillStyle = '#2b2f45';
        for (let i = 0; i < 8; i++) {
          const a = (i / 8) * U.TAU;
          ctx.beginPath();
          ctx.moveTo(Math.cos(a) * 8, Math.sin(a) * 8);
          ctx.lineTo(Math.cos(a) * 17, Math.sin(a) * 17);
          ctx.lineTo(Math.cos(a + 0.35) * 9, Math.sin(a + 0.35) * 9);
          ctx.closePath();
          ctx.fill();
        }
        ctx.beginPath(); ctx.arc(0, 0, 11, 0, U.TAU); ctx.fill();
        ctx.strokeStyle = blink ? '#ff4d6d' : '#7a1220';
        ctx.lineWidth = 3;
        ctx.stroke();
        ctx.beginPath(); ctx.arc(0, 0, 5, 0, U.TAU);
        ctx.fillStyle = blink ? '#ff4d6d' : '#7a1220';
        ctx.fill();
        ctx.restore();
      } else if (h.type === 'blackhole') {
        const g = ctx.createRadialGradient(0, 0, 4, 0, 0, h.r);
        g.addColorStop(0, 'rgba(155,93,229,0.55)');
        g.addColorStop(0.5, 'rgba(76,30,120,0.35)');
        g.addColorStop(1, 'rgba(20,8,40,0)');
        ctx.fillStyle = g;
        ctx.beginPath(); ctx.arc(0, 0, h.r, 0, U.TAU); ctx.fill();
        for (let i = 0; i < 4; i++) {
          ctx.strokeStyle = `rgba(155,93,229,${0.55 - i * 0.1})`;
          ctx.lineWidth = 3;
          ctx.beginPath();
          ctx.ellipse(0, 0, 26 + i * 16, 10 + i * 7, h.spin + i * 0.5, 0, U.TAU);
          ctx.stroke();
        }
        ctx.fillStyle = '#0b0d16';
        ctx.beginPath(); ctx.arc(0, 0, 18, 0, U.TAU); ctx.fill();
        ctx.strokeStyle = 'rgba(255,255,255,0.6)';
        ctx.lineWidth = 2;
        ctx.beginPath(); ctx.arc(0, 0, 22, 0.4, 2.2); ctx.stroke();
      } else {
        ctx.fillStyle = 'rgba(0,0,0,0.16)';
        ctx.beginPath(); ctx.ellipse(2, 4, 26, 12, 0, 0, U.TAU); ctx.fill();
        ctx.beginPath();
        ctx.ellipse(0, 0, 25, 15, h.spin * 0.15, 0, U.TAU);
        ctx.fillStyle = '#2b2f45';
        ctx.fill();
        ctx.strokeStyle = '#12141f';
        ctx.lineWidth = 2;
        ctx.stroke();
        ctx.fillStyle = 'rgba(155,93,229,0.5)';
        ctx.beginPath(); ctx.ellipse(-5, -4, 9, 4, -0.4, 0, U.TAU); ctx.fill();
        ctx.fillStyle = 'rgba(255,255,255,0.35)';
        ctx.beginPath(); ctx.ellipse(-7, -5, 4, 2, -0.4, 0, U.TAU); ctx.fill();
      }
      ctx.restore();
    }

    drawRocket(ctx, pr) {
      ctx.save();
      ctx.translate(pr.x, pr.y);
      ctx.rotate(pr.angle);
      ctx.fillStyle = 'rgba(0,0,0,0.2)';
      ctx.beginPath(); ctx.ellipse(3, 4, 18, 8, 0, 0, U.TAU); ctx.fill();
      // flame
      const flick = 0.7 + Math.sin(this.clock * 40) * 0.3;
      ctx.fillStyle = 'rgba(255,159,28,0.9)';
      ctx.beginPath();
      ctx.moveTo(-12, -5);
      ctx.lineTo(-12 - 14 * flick, 0);
      ctx.lineTo(-12, 5);
      ctx.closePath();
      ctx.fill();
      // body
      ctx.beginPath();
      ctx.moveTo(17, 0);
      ctx.quadraticCurveTo(4, -9, -10, -6);
      ctx.lineTo(-10, 6);
      ctx.quadraticCurveTo(4, 9, 17, 0);
      ctx.closePath();
      ctx.fillStyle = '#f1faee';
      ctx.fill();
      ctx.strokeStyle = '#9aa3d6';
      ctx.lineWidth = 1.5;
      ctx.stroke();
      ctx.fillStyle = '#ff4d6d';
      ctx.beginPath(); ctx.arc(2, 0, 4, 0, U.TAU); ctx.fill();
      ctx.fillStyle = '#ff4d6d';
      ctx.beginPath(); ctx.moveTo(-8, -5); ctx.lineTo(-15, -11); ctx.lineTo(-10, -1); ctx.closePath(); ctx.fill();
      ctx.beginPath(); ctx.moveTo(-8, 5); ctx.lineTo(-15, 11); ctx.lineTo(-10, 1); ctx.closePath(); ctx.fill();
      ctx.restore();
    }

    drawHUD(ctx, vp, racer) {
      if (!racer) return;
      // soft vignette
      const vg = ctx.createRadialGradient(
        vp.x + vp.w / 2, vp.y + vp.h / 2, Math.min(vp.w, vp.h) * 0.32,
        vp.x + vp.w / 2, vp.y + vp.h / 2, Math.max(vp.w, vp.h) * 0.72,
      );
      vg.addColorStop(0, 'rgba(0,0,0,0)');
      vg.addColorStop(1, 'rgba(8,10,20,0.38)');
      ctx.fillStyle = vg;
      ctx.fillRect(vp.x, vp.y, vp.w, vp.h);

      const pad = 14;
      const s = Math.min(96, vp.h * 0.26);
      const ix = vp.x + pad;
      const iy = vp.y + pad;
      const laps = this.track.laps;
      const itemColor = racer.item ? ITEM_DEFS[racer.item].color : null;

      // item slot
      U.roundRect(ctx, ix, iy, s, s, 16);
      const slotBg = ctx.createLinearGradient(0, iy, 0, iy + s);
      slotBg.addColorStop(0, 'rgba(52,58,98,0.92)');
      slotBg.addColorStop(1, 'rgba(14,16,28,0.92)');
      ctx.fillStyle = slotBg;
      ctx.fill();
      ctx.save();
      ctx.lineWidth = 3;
      ctx.strokeStyle = itemColor || 'rgba(255,255,255,0.22)';
      if (itemColor) { ctx.shadowColor = itemColor; ctx.shadowBlur = 16; }
      ctx.stroke();
      ctx.restore();
      U.roundRect(ctx, ix + 5, iy + 5, s - 10, s * 0.36, 10);
      ctx.fillStyle = 'rgba(255,255,255,0.07)';
      ctx.fill();

      if (racer.rollTimer > 0) {
        const id = racer.rollItem || 'boost';
        R.drawItemIcon(ctx, id, ix + s / 2 + U.rand(-3, 3), iy + s / 2 + U.rand(-3, 3), s * 0.62);
      } else if (racer.item) {
        const glow = ctx.createRadialGradient(ix + s / 2, iy + s / 2, 2, ix + s / 2, iy + s / 2, s * 0.48);
        glow.addColorStop(0, U.rgba(itemColor, 0.4));
        glow.addColorStop(1, U.rgba(itemColor, 0));
        ctx.fillStyle = glow;
        ctx.beginPath(); ctx.arc(ix + s / 2, iy + s / 2, s * 0.48, 0, U.TAU); ctx.fill();
        R.drawItemIcon(ctx, racer.item, ix + s / 2, iy + s / 2, s * 0.64);
      } else {
        R.drawText(ctx, '?', ix + s / 2, iy + s / 2, {
          size: s * 0.38, align: 'center', color: 'rgba(255,255,255,0.2)', stroke: '',
        });
      }

      // key cap
      const hint = racer.playerIndex === 1 ? 'SHIFT' : 'E';
      ctx.font = '900 10px "Trebuchet MS", sans-serif';
      const kw = ctx.measureText(hint).width + 14;
      U.roundRect(ctx, ix + s / 2 - kw / 2, iy + s + 6, kw, 17, 6);
      ctx.fillStyle = 'rgba(16,19,31,0.62)';
      ctx.fill();
      ctx.strokeStyle = 'rgba(255,255,255,0.16)';
      ctx.lineWidth = 1;
      ctx.stroke();
      R.drawText(ctx, hint, ix + s / 2, iy + s + 15, {
        size: 10, weight: 900, align: 'center', color: 'rgba(255,255,255,0.85)', stroke: '',
      });
      if (racer.item) {
        R.drawText(ctx, ITEM_DEFS[racer.item].name.toUpperCase(), ix + s / 2, iy + s + 34, {
          size: 10, weight: 900, align: 'center', color: itemColor, stroke: 'rgba(16,19,31,0.8)', lineWidth: 3,
        });
      }

      // stat pills
      const pillH = Math.min(30, Math.max(22, vp.h * 0.07));
      const pill = (text, x, y, color, bg) => {
        ctx.font = `900 ${Math.round(pillH * 0.58)}px "Trebuchet MS", sans-serif`;
        const w = ctx.measureText(text).width + 20;
        U.roundRect(ctx, x, y, w, pillH, pillH / 2);
        ctx.fillStyle = bg;
        ctx.fill();
        R.drawText(ctx, text, x + 10, y + pillH / 2 + 1, {
          size: Math.round(pillH * 0.58), color, stroke: '', weight: 900,
        });
        return w;
      };
      const px = ix + s + 10;
      pill(`LAP ${Math.min(racer.lap + 1, laps)}/${laps}`, px, iy + 1, '#fff', 'rgba(16,19,31,0.58)');
      const placeColor = racer.place === 1 ? '#ffd166' : racer.place === 2 ? '#e9ecef' : racer.place === 3 ? '#f4a261' : '#cfd6ff';
      pill(U.ordinal(racer.place).toUpperCase(), px, iy + pillH + 7, placeColor, 'rgba(16,19,31,0.58)');

      // speed
      const bw = Math.min(150, vp.w * 0.21);
      const bx = px;
      const by = iy + pillH * 2 + 20;
      U.roundRect(ctx, bx, by, bw, 9, 4.5);
      ctx.fillStyle = 'rgba(16,19,31,0.58)';
      ctx.fill();
      const spd = U.clamp(racer.speed / (racer.maxSpeed * 1.45), 0, 1);
      if (spd > 0.01) {
        U.roundRect(ctx, bx + 1.5, by + 1.5, Math.max(5, (bw - 3) * spd), 6, 3);
        const grad = ctx.createLinearGradient(bx, 0, bx + bw, 0);
        grad.addColorStop(0, '#2ec4b6');
        grad.addColorStop(0.6, '#ffd166');
        grad.addColorStop(1, '#ff4d6d');
        ctx.fillStyle = grad;
        ctx.fill();
      }
      R.drawText(ctx, `${Math.round(racer.speed * 0.45)} KM/H`, bx + bw + 8, by + 4.5, {
        size: 11, color: 'rgba(255,255,255,0.8)', stroke: 'rgba(16,19,31,0.7)', lineWidth: 3,
      });

      // checkpoint pips (anti-cheat progress)
      const passed = (racer.nextCp + CHECKPOINTS - 1) % CHECKPOINTS;
      for (let i = 0; i < CHECKPOINTS; i++) {
        const dotX = bx + 5 + i * 12;
        const dotY = by + 19;
        ctx.beginPath();
        ctx.arc(dotX, dotY, 3.6, 0, U.TAU);
        ctx.fillStyle = i < passed ? '#ffd166' : 'rgba(255,255,255,0.18)';
        ctx.fill();
        if (i === passed) {
          ctx.strokeStyle = 'rgba(255,255,255,0.55)';
          ctx.lineWidth = 1.4;
          ctx.stroke();
        }
      }

      // active status effects
      const statuses = [];
      if (racer.freezeTimer > 0) statuses.push(['FROZEN', '#a9def9']);
      if (racer.mirrorTimer > 0) statuses.push(['MIRRORED', '#f15bb5']);
      if (racer.blurTimer > 0) statuses.push(['BLURRED', '#b388ff']);
      if (racer.ghostTimer > 0) statuses.push(['GHOST', '#cbd5e1']);
      if (racer.rainbowTimer > 0) statuses.push(['RAINBOW', '#ff8fab']);
      if (racer.sizeKind > 0) statuses.push(['MEGA', '#ff9f1c']);
      if (racer.sizeKind < 0) statuses.push(['MINI', '#80ed99']);
      let stx = vp.x + pad;
      const sty = vp.y + vp.h - pillH - 10;
      for (const [label, col] of statuses) {
        stx += pill(label, stx, sty, col, 'rgba(16,19,31,0.66)') + 6;
      }

      // minimap
      const mm = this.track.minimap;
      const mmW = Math.min(150, vp.w * 0.27);
      const mmH = mmW * (mm.h / mm.w);
      const mx = vp.x + vp.w - mmW - pad;
      const my = vp.y + pad;
      ctx.save();
      U.roundRect(ctx, mx - 6, my - 6, mmW + 12, mmH + 12, 14);
      ctx.fillStyle = 'rgba(16,19,31,0.55)';
      ctx.fill();
      ctx.strokeStyle = 'rgba(255,255,255,0.16)';
      ctx.lineWidth = 2;
      ctx.stroke();
      ctx.drawImage(mm.canvas, mx, my, mmW, mmH);
      const ds = mmW / mm.w;
      for (const r of this.racers) {
        const px = mx + (r.x * mm.scale + mm.ox) * ds;
        const py = my + (r.y * mm.scale + mm.oy) * ds;
        ctx.beginPath();
        ctx.arc(px, py, r === racer ? 5.5 : 3.2, 0, U.TAU);
        ctx.fillStyle = r === racer ? '#ffffff' : r.kartColor;
        ctx.fill();
        if (r === racer) {
          ctx.lineWidth = 2.5;
          ctx.strokeStyle = r.kartColor;
          ctx.stroke();
        }
      }
      ctx.restore();

      // player strip (2P)
      if (this.playerCount === 2) {
        ctx.fillStyle = racer.playerIndex === 0 ? '#ff4d6d' : '#4cc9f0';
        ctx.fillRect(vp.x, vp.y, vp.w, 4);
      }

      // countdown / GO / banners
      const cx = vp.x + vp.w / 2;
      const cy = vp.y + vp.h * 0.4;
      if (!this.started) {
        const n = Math.max(1, Math.ceil(this.countdown));
        const size = Math.min(vp.w, vp.h) * 0.24;
        R.drawText(ctx, String(n), cx, cy, {
          size, align: 'center', color: '#ffd166', stroke: 'rgba(16,19,31,0.9)', lineWidth: size / 7,
        });
        R.drawText(ctx, 'GET READY', cx, cy - size * 0.75, {
          size: Math.min(26, vp.h * 0.06), align: 'center', color: '#fff', letterSpacing: 3,
        });
      } else if (this.goTimer > 0) {
        const k = 1 + (1 - this.goTimer / 0.9) * 0.5;
        const size = Math.min(vp.w, vp.h) * 0.22 * k;
        ctx.globalAlpha = U.clamp(this.goTimer / 0.4, 0, 1);
        R.drawText(ctx, 'GO!', cx, cy, {
          size, align: 'center', color: '#2ec4b6', stroke: 'rgba(16,19,31,0.9)', lineWidth: size / 7,
        });
        ctx.globalAlpha = 1;
      }

      if (racer.banner) {
        const b = racer.banner;
        const a = U.clamp(b.timer / 0.35, 0, 1);
        ctx.globalAlpha = a;
        const size = Math.min(44, vp.h * 0.11);
        R.drawText(ctx, b.text, cx, vp.y + vp.h * 0.25, {
          size, align: 'center', color: b.color, stroke: 'rgba(16,19,31,0.9)', lineWidth: size / 6,
        });
        ctx.globalAlpha = 1;
      }

      // finished overlay
      if (racer.finished) {
        ctx.fillStyle = 'rgba(8,10,20,0.32)';
        ctx.fillRect(vp.x, vp.y, vp.w, vp.h);
        const size = Math.min(54, vp.w * 0.06);
        R.drawText(ctx, 'FINISH!', cx, vp.y + vp.h * 0.42, {
          size, align: 'center', color: '#ffd166', stroke: 'rgba(16,19,31,0.9)', lineWidth: size / 6,
        });
        R.drawText(ctx, `${U.ordinal(racer.finishPlace).toUpperCase()} PLACE`, cx, vp.y + vp.h * 0.42 + size * 0.9, {
          size: size * 0.55, align: 'center', color: '#fff', stroke: 'rgba(16,19,31,0.9)', lineWidth: 5,
        });
        const others = this.humans().filter((h) => !h.finished);
        if (others.length) {
          R.drawText(ctx, `Waiting for Player ${others[0].playerIndex + 1}…`, cx, vp.y + vp.h * 0.72, {
            size: 15, align: 'center', color: '#cfd6ff', stroke: 'rgba(16,19,31,0.85)', lineWidth: 3,
          });
        }
      }
    }
  }

  /* ============================================================
     UI
     ============================================================ */
  function showScreen(name) {
    document.querySelectorAll('.screen').forEach((s) => s.classList.remove('active'));
    if (name) {
      const el = document.getElementById('screen-' + name);
      if (el) el.classList.add('active');
    }
  }

  function openGarage(players) {
    App.players = players;
    buildGarage();
    showScreen('garage');
  }

  function buildGarage() {
    const wrap = document.getElementById('garage-players');
    wrap.innerHTML = '';
    for (let pi = 0; pi < App.players; pi++) {
      const sel = App.selections[pi];
      const card = document.createElement('div');
      card.className = 'garage-card ' + (pi === 0 ? 'p1' : 'p2');

      const h3 = document.createElement('h3');
      h3.innerHTML = `<span>Player ${pi + 1}</span><span>${CHARACTERS[sel.char].name}</span>`;
      card.appendChild(h3);

      const top = document.createElement('div');
      top.className = 'garage-top';

      const preview = document.createElement('canvas');
      preview.className = 'garage-preview';
      top.appendChild(preview);

      const side = document.createElement('div');
      side.className = 'garage-side';

      const grid = document.createElement('div');
      grid.className = 'char-grid';
      CHARACTERS.forEach((c, ci) => {
        const b = document.createElement('button');
        b.className = 'char-btn' + (sel.char === ci ? ' selected' : '');
        b.innerHTML = `<span class="dot" style="background:${c.color}"></span>${c.name}`;
        b.onclick = () => { sel.char = ci; SFX.click(); buildGarage(); };
        grid.appendChild(b);
      });
      side.appendChild(grid);

      const partRow = (label, list, key, onChange) => {
        const row = document.createElement('div');
        row.className = 'part-row';
        const lab = document.createElement('span');
        lab.className = 'part-label';
        lab.textContent = label;
        const prev = document.createElement('button');
        prev.className = 'part-arrow';
        prev.textContent = '‹';
        const name = document.createElement('span');
        name.className = 'part-name';
        name.textContent = list[sel[key] % list.length].name;
        const next = document.createElement('button');
        next.className = 'part-arrow';
        next.textContent = '›';
        const step = (d) => {
          sel[key] = (sel[key] + d + list.length) % list.length;
          SFX.click();
          buildGarage();
        };
        prev.onclick = () => step(-1);
        next.onclick = () => step(1);
        row.append(lab, prev, name, next);
        return row;
      };

      side.appendChild(partRow('Body', BODIES, 'body'));
      side.appendChild(partRow('Wheels', WHEELS, 'wheels'));
      side.appendChild(partRow('Paint', PAINTS, 'paint'));

      const cfg = buildKartConfig(sel);
      const bars = document.createElement('div');
      bars.className = 'stat-bars';
      const statRow = (label, cls, val) => `
        <div class="stat ${cls}">
          <span>${label}</span>
          <span class="bar"><i style="width:${Math.round((val / 15) * 100)}%"></i></span>
          <span class="val">${val}</span>
        </div>`;
      bars.innerHTML =
        statRow('Speed', 'speed', cfg.totals.speed) +
        statRow('Accel', 'accel', cfg.totals.accel) +
        statRow('Grip', 'handle', cfg.totals.handling);
      side.appendChild(bars);

      top.appendChild(side);
      card.appendChild(top);
      wrap.appendChild(card);

      R.drawKartPreview(preview, cfg);
    }
  }

  const PREVIEW_GEO = {};
  function drawTrackPreview(canvas, def, geo) {
    const theme = TRACK_THEMES[def.theme];
    const ctx = canvas.getContext('2d');
    const W = canvas.width, H = canvas.height;
    ctx.clearRect(0, 0, W, H);

    ctx.fillStyle = '#10131f';
    ctx.fillRect(0, 0, W, H);
    const g = ctx.createLinearGradient(0, 0, W, H);
    g.addColorStop(0, U.rgba(theme.ground, 0.28));
    g.addColorStop(1, U.rgba(theme.track, 0.4));
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, W, H);

    let minX = Infinity, minY = Infinity, maxX = -Infinity, maxY = -Infinity;
    for (const p of geo.pts) {
      minX = Math.min(minX, p.x); maxX = Math.max(maxX, p.x);
      minY = Math.min(minY, p.y); maxY = Math.max(maxY, p.y);
    }
    const pad = 30;
    const scale = Math.min((W - pad * 2) / (maxX - minX), (H - pad * 2) / (maxY - minY));
    const ox = (W - (maxX - minX) * scale) / 2 - minX * scale;
    const oy = (H - (maxY - minY) * scale) / 2 - minY * scale;

    ctx.lineJoin = 'round';
    ctx.lineCap = 'round';
    const path = () => {
      ctx.beginPath();
      ctx.moveTo(geo.pts[0].x * scale + ox, geo.pts[0].y * scale + oy);
      for (const p of geo.pts) ctx.lineTo(p.x * scale + ox, p.y * scale + oy);
    };
    path(); ctx.lineWidth = 26; ctx.strokeStyle = 'rgba(0,0,0,0.4)'; ctx.stroke();
    path(); ctx.lineWidth = 20; ctx.strokeStyle = theme.curbB; ctx.stroke();
    path(); ctx.lineWidth = 13; ctx.strokeStyle = theme.track; ctx.stroke();
    ctx.setLineDash([7, 9]);
    path(); ctx.lineWidth = 3; ctx.strokeStyle = U.rgba(theme.line, 0.7); ctx.stroke();
    ctx.setLineDash([]);

    const p0 = geo.pointAt(0);
    ctx.beginPath();
    ctx.arc(p0.x * scale + ox, p0.y * scale + oy, 8, 0, U.TAU);
    ctx.fillStyle = '#ffd166';
    ctx.fill();
    ctx.lineWidth = 2.5;
    ctx.strokeStyle = '#10131f';
    ctx.stroke();
  }

  function buildDifficulty() {
    const wrap = document.getElementById('bot-difficulty');
    if (!wrap) return;
    wrap.innerHTML = '';
    const label = document.createElement('span');
    label.className = 'diff-label';
    label.textContent = 'BOT SKILL';
    wrap.appendChild(label);
    BOT_DIFFICULTIES.forEach((d, i) => {
      const b = document.createElement('button');
      b.className = 'diff-btn' + (App.botDifficulty === i ? ' selected' : '');
      b.innerHTML = `<span>${d.emoji}</span>${d.name}`;
      b.onclick = () => {
        App.botDifficulty = i;
        SFX.click();
        buildDifficulty();
      };
      wrap.appendChild(b);
    });
  }

  function buildTrackCards() {
    buildDifficulty();
    const wrap = document.getElementById('track-cards');
    wrap.innerHTML = '';
    TRACK_DEFS.forEach((def, i) => {
      const card = document.createElement('div');
      card.className = 'track-card' + (App.trackIndex === i ? ' selected' : '');
      card.setAttribute('role', 'button');
      card.tabIndex = 0;
      const real = typeof CIRCUIT_DATA !== 'undefined' ? CIRCUIT_DATA[def.id] : null;
      const previewDef = real ? { ...def, points: real.points } : def;
      const geo = buildTrackGeometry(previewDef);
      const laps = trackLaps(def, geo.length);
      const surf = SURFACES[def.surface];
      card.innerHTML = `
        <canvas width="440" height="260"></canvas>
        <h3>${def.name}</h3>
        <p>${def.blurb}${real ? ` <em class="inspired">Inspired by ${real.name}.</em>` : ''}</p>
        <div class="track-meta">
          <span class="stars">${'★'.repeat(def.difficulty)}${'☆'.repeat(3 - def.difficulty)}</span>
          <span class="laps">${laps} laps · ${surf.label}</span>
        </div>`;
      card.onclick = () => {
        App.trackIndex = i;
        SFX.click();
        buildTrackCards();
      };
      wrap.appendChild(card);
      drawTrackPreview(card.querySelector('canvas'), def, geo);
    });
  }

  function startRace() {
    SFX.unlock();
    App.race = null;
    const track = getTrack(App.trackIndex);
    App.race = new Race(track, App.players, App.selections, App.botDifficulty);
    App.mode = 'race';
    App.paused = false;
    showScreen(null);
  }

  function finishRace(race) {
    App.mode = 'results';
    const standings = race.standings();
    const body = document.getElementById('results-body');
    body.innerHTML = standings.map((r, i) => {
      const place = i + 1;
      const medal = place === 1 ? '🥇' : place === 2 ? '🥈' : place === 3 ? '🥉' : String(place);
      const time = r.finished ? U.formatTime(r.finishTime) : 'DNF';
      return `
        <div class="result-row ${r.isHuman ? 'human' : ''}">
          <span class="place">${medal}</span>
          <span class="chip" style="background:${r.kartColor}"></span>
          <span class="who">${r.name}${r.isHuman ? ` <span class="you-tag">P${r.playerIndex + 1}</span>` : ''}
            <small>${r.cfg.body.name} · ${r.cfg.wheels.name}</small></span>
          <span class="time">${time}</span>
        </div>`;
    }).join('');
    showScreen('results');
  }

  function togglePause() {
    if (App.mode !== 'race' || !App.race) return;
    App.paused = !App.paused;
    if (App.paused) {
      showScreen('pause');
      App.keys.clear();
      App.justPressed.clear();
    } else {
      showScreen(null);
    }
  }

  function quitToMenu() {
    App.race = null;
    App.mode = 'menu';
    App.paused = false;
    showScreen('title');
  }

  /* ============================================================
     Buttons
     ============================================================ */
  function bindUI() {
    const on = (id, fn) => {
      const el = document.getElementById(id);
      if (el) el.addEventListener('click', fn);
    };

    on('btn-1p', () => { SFX.unlock(); SFX.click(); openGarage(1); });
    on('btn-2p', () => { SFX.unlock(); SFX.click(); openGarage(2); });
    on('btn-help', () => { SFX.click(); showScreen('help'); });

    document.querySelectorAll('[data-back]').forEach((btn) => {
      btn.addEventListener('click', () => {
        SFX.click();
        const target = btn.getAttribute('data-back');
        if (target === 'garage') buildGarage();
        showScreen(target);
      });
    });

    on('btn-garage-next', () => {
      SFX.click();
      buildTrackCards();
      showScreen('tracks');
    });

    on('btn-start-race', () => { SFX.click(); startRace(); });

    on('btn-resume', () => { SFX.click(); togglePause(); });
    on('btn-restart', () => { SFX.click(); App.paused = false; startRace(); });
    on('btn-quit', () => { SFX.click(); quitToMenu(); });

    on('btn-race-again', () => { SFX.click(); startRace(); });
    on('btn-results-tracks', () => {
      SFX.click();
      App.mode = 'menu';
      App.race = null;
      buildTrackCards();
      showScreen('tracks');
    });
    on('btn-results-menu', () => { SFX.click(); quitToMenu(); });
  }

  /* ============================================================
     Main loop
     ============================================================ */
  function resize() {
    DPR = Math.min(2, window.devicePixelRatio || 1);
    W = window.innerWidth;
    H = window.innerHeight;
    canvas.width = Math.round(W * DPR);
    canvas.height = Math.round(H * DPR);
    canvas.style.width = W + 'px';
    canvas.style.height = H + 'px';
  }

  let last = performance.now();
  function frame(now) {
    const dt = Math.min(0.05, Math.max(0, (now - last) / 1000));
    last = now;

    if (App.mode === 'race' && App.race && !App.paused) {
      App.race.update(dt);
    }

    ctx.setTransform(DPR, 0, 0, DPR, 0, 0);
    ctx.clearRect(0, 0, W, H);
    if (App.race && (App.mode === 'race' || (App.mode === 'results' && false))) {
      App.race.render(ctx, W, H);
    }

    App.justPressed.clear();
    requestAnimationFrame(frame);
  }

  window.addEventListener('resize', resize);
  resize();
  bindUI();
  showScreen('title');
  requestAnimationFrame(frame);

  // dev/testing hook
  window.__TT = { App, startRace, getTrack };
})();
