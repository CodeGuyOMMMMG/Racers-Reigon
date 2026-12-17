/* ============================================================
   Turbo Tumble - racers: arcade physics, laps, items, bots
   ============================================================ */

const KART_RADIUS = 17;
const BASE_MAX_SPEED = 490;
const BASE_ACCEL = 640;
const BASE_TURN = 3.25;
const CHECKPOINTS = 8;

const ITEM_DEFS = {
  boost: { name: 'Turbo', color: '#ffd166' },
  rocket: { name: 'Rocket', color: '#ff4d6d' },
  banana: { name: 'Banana', color: '#ffe066' },
  shield: { name: 'Shield', color: '#4cc9f0' },
  oil: { name: 'Oil Slick', color: '#8d99ae' },
  mega: { name: 'Mega Size', color: '#ff9f1c' },
  mini: { name: 'Mini Size', color: '#80ed99' },
  blur: { name: 'Blur Bomb', color: '#b388ff' },
  mirror: { name: 'Mirror Madness', color: '#f15bb5' },
  freeze: { name: 'Freeze Ray', color: '#a9def9' },
  swap: { name: 'Teleport Swap', color: '#f9c74f' },
  rainbow: { name: 'Rainbow Rush', color: '#ff8fab' },
  mine: { name: 'Mine', color: '#ef233c' },
  rocketStorm: { name: 'Rocket Storm', color: '#ff6b35' },
  blackHole: { name: 'Black Hole', color: '#9b5de5' },
  confetti: { name: 'Confetti Chaos', color: '#ffb703' },
  ghost: { name: 'Ghost', color: '#cbd5e1' },
};
const ITEM_IDS = Object.keys(ITEM_DEFS);
const ITEM_KIND = {
  boost: 'self', shield: 'defense', mega: 'self', mini: 'self', rainbow: 'self', ghost: 'defense',
  rocket: 'attack', blur: 'attack', mirror: 'attack', freeze: 'attack', swap: 'attack',
  rocketStorm: 'attack', blackHole: 'attack', confetti: 'attack',
  banana: 'trap', oil: 'trap', mine: 'trap',
};

function rollItemFor(place, count) {
  const behind = (place - 1) / Math.max(1, count - 1);
  const weights = {
    boost: 2 + behind * 4,
    rocket: 1.4 + behind * 2,
    banana: 1.6,
    shield: 1.4 + behind * 0.8,
    oil: 1.5,
    mega: 1.0,
    mini: 1.0,
    blur: 0.9,
    mirror: 0.85,
    freeze: 0.7,
    swap: 0.55,
    rainbow: 0.6,
    mine: 1.1,
    rocketStorm: 0.55,
    blackHole: 0.45,
    confetti: 0.9,
    ghost: 0.8,
  };
  let total = 0;
  for (const id of ITEM_IDS) total += weights[id];
  let r = Math.random() * total;
  for (const id of ITEM_IDS) {
    r -= weights[id];
    if (r <= 0) return id;
  }
  return 'boost';
}

class Racer {
  constructor(opts) {
    this.id = opts.id;
    this.isHuman = !!opts.isHuman;
    this.playerIndex = opts.playerIndex == null ? -1 : opts.playerIndex;
    this.selection = opts.selection;
    this.cfg = buildKartConfig(opts.selection);
    this.track = opts.track;
    this.race = opts.race;

    this.x = opts.x;
    this.y = opts.y;
    this.angle = opts.angle;
    this.vx = 0;
    this.vy = 0;

    this.maxSpeed = BASE_MAX_SPEED * this.cfg.speedMul;
    this.accel = BASE_ACCEL * this.cfg.accelMul;
    this.turnRate = BASE_TURN * this.cfg.turnMul;
    this.speedScale = 1;

    this.lap = 0;
    this.nextCp = 1;
    this.lastCp = Math.floor(((opts.startT == null ? 0 : opts.startT) * CHECKPOINTS)) % CHECKPOINTS;
    this.progress = opts.startT == null ? 0 : opts.startT;
    this.prevT = this.progress;
    this.totalDist = 0;
    this.finished = false;
    this.finishTime = 0;
    this.finishPlace = 0;

    this.item = null;
    this.pendingItem = null;
    this.rollTimer = 0;
    this.rollItem = null;
    this.rouletteTick = 0;

    this.boostTimer = 0;
    this.spinTimer = 0;
    this.spinDir = 1;
    this.shieldTimer = 0;
    this.slickTimer = 0;
    this.padCooldown = 0;
    this.wallCooldown = 0;
    this.offroad = false;
    this.place = 1;
    this.time = 0;
    this.useFlash = 0;
    this.angVel = 0;
    this.steerSmooth = 0;
    this.slip = 0;
    this.sizeTimer = 0;
    this.sizeKind = 0;
    this.sizeScale = 1;
    this.radius = KART_RADIUS;
    this.blurTimer = 0;
    this.mirrorTimer = 0;
    this.freezeTimer = 0;
    this.ghostTimer = 0;
    this.rainbowTimer = 0;

    this.brain = null;
    if (!this.isHuman) {
      this.brain = new BotBrain(this, opts.skill == null ? 0.95 : opts.skill);
    }
  }

  get name() { return this.cfg.char.name; }
  get kartColor() { return this.cfg.paint.color; }
  get speed() { return Math.hypot(this.vx, this.vy); }

  setStart(x, y, angle, startT) {
    this.x = x; this.y = y; this.angle = angle;
    this.progress = startT;
    this.totalDist = startT;
  }

  giveItem(id) {
    this.pendingItem = id;
    this.rollTimer = 0.9;
    this.rouletteTick = 0;
    this.item = null;
  }

  update(dt, input, race) {
    this.time += dt;
    this.boostTimer = Math.max(0, this.boostTimer - dt);
    this.spinTimer = Math.max(0, this.spinTimer - dt);
    this.shieldTimer = Math.max(0, this.shieldTimer - dt);
    this.slickTimer = Math.max(0, this.slickTimer - dt);
    this.padCooldown = Math.max(0, this.padCooldown - dt);
    this.wallCooldown = Math.max(0, this.wallCooldown - dt);
    this.useFlash = Math.max(0, this.useFlash - dt);
    this.sizeTimer = Math.max(0, this.sizeTimer - dt);
    if (this.sizeTimer <= 0) this.sizeKind = 0;
    this.sizeScale = this.sizeKind > 0 ? 1.32 : this.sizeKind < 0 ? 0.72 : 1;
    this.radius = KART_RADIUS * this.sizeScale;
    this.blurTimer = Math.max(0, this.blurTimer - dt);
    this.mirrorTimer = Math.max(0, this.mirrorTimer - dt);
    this.freezeTimer = Math.max(0, this.freezeTimer - dt);
    this.ghostTimer = Math.max(0, this.ghostTimer - dt);
    this.rainbowTimer = Math.max(0, this.rainbowTimer - dt);

    // item roulette
    if (this.rollTimer > 0) {
      this.rollTimer -= dt;
      this.rouletteTick -= dt;
      if (this.rouletteTick <= 0) {
        this.rouletteTick = 0.07;
        this.rollItem = U.pick(ITEM_IDS);
        if (this.isHuman) SFX.roulette();
      }
      if (this.rollTimer <= 0) {
        this.item = this.pendingItem;
        this.pendingItem = null;
        this.rollItem = null;
        if (this.isHuman) SFX.itemGet();
      }
    }

    const canDrive = !this.finished && this.spinTimer <= 0 && this.freezeTimer <= 0;
    const throttle = canDrive ? input.throttle : 0;
    const brake = canDrive ? input.brake : 0;
    let steer = canDrive ? input.steer : 0;
    if (this.mirrorTimer > 0) steer = -steer;
    if (this.blurTimer > 0) steer = U.clamp(steer + Math.sin(this.time * 11) * 0.4, -1, 1);
    this.steerSmooth = U.approach(this.steerSmooth, steer, dt * 6.5);

    const offroad = this.offroad;
    const boostOn = this.boostTimer > 0;
    const surf = this.track.surface || { grip: 3.3, speed: 1, accel: 1 };
    const aiSkill = !this.isHuman && this.brain ? this.brain.skill : 1;
    const sizeSpeed = this.sizeKind > 0 ? 0.95 : this.sizeKind < 0 ? 1.04 : 1;
    const sizeAccel = this.sizeKind > 0 ? 0.9 : this.sizeKind < 0 ? 1.15 : 1;
    const rainbowSpeed = this.rainbowTimer > 0 ? 1.22 : 1;
    const maxSpeed = this.maxSpeed * this.speedScale
      * (boostOn ? 1.20 : 1)
      * (offroad ? 0.42 : surf.speed)
      * (this.slickTimer > 0 ? 0.8 : 1)
      * sizeSpeed * rainbowSpeed;
    const accel = this.accel * (boostOn ? 1.5 : 1) * (offroad ? 0.55 : surf.accel)
      * (this.isHuman ? 1 : U.clamp(aiSkill, 0.85, 1.12)) * sizeAccel;

    const cos = Math.cos(this.angle), sin = Math.sin(this.angle);
    let fSpeed = this.vx * cos + this.vy * sin;
    let lSpeed = -this.vx * sin + this.vy * cos;

    if (throttle) fSpeed += accel * dt;
    if (brake) {
      if (fSpeed > 15) fSpeed -= this.accel * 2.0 * dt;
      else fSpeed -= this.accel * 0.6 * dt;
    }
    if (!throttle && !brake) fSpeed *= Math.exp(-0.35 * dt);

    if (fSpeed > maxSpeed) fSpeed = U.approach(fSpeed, maxSpeed, 900 * dt);
    if (fSpeed < -maxSpeed * 0.4) fSpeed = -maxSpeed * 0.4;
    if (this.freezeTimer > 0) fSpeed *= Math.exp(-4 * dt);

    const speedAbs = Math.abs(fSpeed);
    const speedFactor = U.clamp(speedAbs / 170, 0, 1) * (1 - U.clamp(speedAbs / this.maxSpeed, 0, 1) * 0.16);
    if (this.spinTimer > 0) {
      this.angle += this.spinDir * 11 * dt;
      this.angVel = 0;
      fSpeed *= Math.exp(-2.2 * dt);
    } else {
      const turn = this.turnRate * (this.slickTimer > 0 ? 0.6 : 1)
        * (this.isHuman ? 1 : U.clamp(aiSkill, 0.85, 1.12));
      const dir = fSpeed < -6 ? -1 : 1;
      const targetAngVel = this.steerSmooth * turn * speedFactor * dir;
      this.angVel += (targetAngVel - this.angVel) * U.clamp(dt * 7, 0, 1);
      this.angle += this.angVel * dt;
      if (this.slickTimer > 0) this.angle += Math.sin(this.time * 22) * 1.2 * dt;
    }

    // low grip = drifty, heavy feeling
    this.slip = Math.abs(lSpeed);
    const grip = (offroad ? 1.9 : surf.grip)
      * (this.isHuman ? 1 : U.clamp(aiSkill, 0.85, 1.15));
    lSpeed *= Math.exp(-grip * dt);

    const c2 = Math.cos(this.angle), s2 = Math.sin(this.angle);
    this.vx = c2 * fSpeed - s2 * lSpeed;
    this.vy = s2 * fSpeed + c2 * lSpeed;
    this.x += this.vx * dt;
    this.y += this.vy * dt;

    // world border
    const bounds = this.track.bounds;
    if (bounds) {
      let wall = 0;
      if (this.x < bounds.minX) { this.x = bounds.minX; if (this.vx < 0) { wall = -this.vx; this.vx *= -0.35; } }
      if (this.x > bounds.maxX) { this.x = bounds.maxX; if (this.vx > 0) { wall = this.vx; this.vx *= -0.35; } }
      if (this.y < bounds.minY) { this.y = bounds.minY; if (this.vy < 0) { wall = Math.max(wall, -this.vy); this.vy *= -0.35; } }
      if (this.y > bounds.maxY) { this.y = bounds.maxY; if (this.vy > 0) { wall = Math.max(wall, this.vy); this.vy *= -0.35; } }
      if (wall > 90 && this.isHuman && this.wallCooldown <= 0) {
        this.wallCooldown = 0.35;
        SFX.bumper();
        race.addBurst(this.x, this.y, this.track.theme.curbA, 8, 130);
      }
    }

    // ---- track / lap bookkeeping ----
    const near = this.track.nearest(this.x, this.y);
    this.progress = near.t;
    this.offroad = near.dist > this.track.width / 2 + 2;

    // continuous travelled distance (used for ranking & AI awareness)
    let travel = near.t - this.prevT;
    if (travel > 0.5) travel -= 1;
    else if (travel < -0.5) travel += 1;
    this.prevT = near.t;
    if (!this.finished) this.totalDist += travel;

    if (!this.finished) {
      const cp = Math.floor(near.t * CHECKPOINTS) % CHECKPOINTS;
      const goingForward = this.vx * near.tx + this.vy * near.ty > -10;
      if (cp !== this.lastCp) {
        if (cp === 0 && this.nextCp !== 0 && this.nextCp !== 1 && goingForward && this.isHuman) {
          this.banner = { text: 'CHECKPOINT MISSED!', color: '#ff4d6d', timer: 1.5 };
        }
        this.lastCp = cp;
      }
      if (cp === this.nextCp && goingForward) {
        if (this.nextCp === 0) {
          this.lap++;
          if (this.lap >= this.track.laps) {
            this.finished = true;
            this.finishTime = race.time;
            this.finishPlace = race.finishCounter++;
            race.onRacerFinish(this);
          } else {
            if (this.isHuman) {
              if (this.lap === this.track.laps - 1) SFX.finalLap();
              else SFX.lap();
            }
            race.onLap(this, this.lap);
          }
        }
        this.nextCp = (this.nextCp + 1) % CHECKPOINTS;
      }
    }

    // guardrails keep you on the track through the sharp corners
    if (this.track.rails && this.track.rails.length) {
      const nx = -near.ty, ny = near.tx;
      const lateral = (this.x - near.x) * nx + (this.y - near.y) * ny;
      const limit = this.track.width / 2 - 8 - (this.radius - KART_RADIUS);
      for (const rail of this.track.rails) {
        const inRange = rail.from <= rail.to
          ? near.t >= rail.from && near.t <= rail.to
          : near.t >= rail.from || near.t <= rail.to;
        if (!inRange) continue;
        if (rail.side > 0 ? lateral > limit : lateral < -limit) {
          const push = lateral - rail.side * limit;
          this.x -= nx * push;
          this.y -= ny * push;
          const vn = this.vx * nx + this.vy * ny;
          if (vn * rail.side > 0) {
            this.vx -= nx * vn * 1.35;
            this.vy -= ny * vn * 1.35;
            if (this.isHuman && this.wallCooldown <= 0) {
              this.wallCooldown = 0.35;
              SFX.bumper();
              race.addBurst(this.x, this.y, '#e9ecef', 6, 110);
            }
          }
        }
        break;
      }
    }

    // ---- boost pads ----
    if (this.padCooldown <= 0 && !this.finished) {
      for (const pad of this.track.pads) {
        const dx = this.x - pad.x, dy = this.y - pad.y;
        const along = dx * pad.cos + dy * pad.sin;
        const lat = -dx * pad.sin + dy * pad.cos;
        if (Math.abs(along) < pad.hw && Math.abs(lat) < pad.hh) {
          this.boostTimer = Math.max(this.boostTimer, 0.7);
          this.padCooldown = 1.4;
          if (this.isHuman) SFX.boost();
          race.addBurst(this.x, this.y, '#ffd166', 8, 120);
          break;
        }
      }
    }
  }

  hit(race, kind = 'hit') {
    if (this.finished) return false;
    if (this.ghostTimer > 0 || this.rainbowTimer > 0) {
      race.addText(this.x, this.y, 'PHASED!', '#cbd5e1');
      return false;
    }
    if (this.shieldTimer > 0) {
      this.shieldTimer = 0;
      SFX.shieldPop();
      race.addBurst(this.x, this.y, '#4cc9f0', 16, 200);
      race.addText(this.x, this.y, 'BLOCKED!', '#4cc9f0');
      return false;
    }
    if (this.spinTimer > 0) return false;

    if (kind === 'oil') {
      this.slickTimer = 1.7;
      this.spinTimer = 0.45;
      this.spinDir = Math.random() > 0.5 ? 1 : -1;
      this.vx *= 0.7;
      this.vy *= 0.7;
      SFX.hit();
      race.addBurst(this.x, this.y, '#3a3f58', 10, 120);
      race.addText(this.x, this.y, 'SLIP!', '#8d99ae');
      return true;
    }

    this.spinTimer = 1.15;
    this.spinDir = Math.random() > 0.5 ? 1 : -1;
    this.boostTimer = 0;
    this.vx *= 0.35;
    this.vy *= 0.35;
    SFX.hit();
    race.addBurst(this.x, this.y, '#ffd166', 16, 200);
    race.addText(this.x, this.y, 'BONK!', '#ff4d6d');
    return true;
  }
}

/* ============================================================
   Bot driver
   ============================================================ */
class BotBrain {
  constructor(racer, skill) {
    this.racer = racer;
    this.skill = skill;
    this.wobble = U.rand(0, 100);
    this.itemTimer = U.rand(0.6, 2.4);
    this.itemAggro = 1;
    this.stuckTimer = 0;
    this.reverseTimer = 0;
  }

  think(dt, race) {
    const r = this.racer;
    const track = r.track;
    const speed = r.speed;

    this.itemTimer = Math.max(0, this.itemTimer - dt);
    this.reverseTimer = Math.max(0, this.reverseTimer - dt);

    const lookahead = 140 + speed * 0.55;
    const targetT = r.progress + lookahead / track.length;
    const p = track.pointAt(targetT);
    const wobbleAmp = r.offroad ? 0 : track.width * 0.10 * (1.15 - this.skill);
    const lineOff = Math.sin(r.progress * 9 + this.wobble) * wobbleAmp;
    const tx = p.x + p.nx * lineOff;
    const ty = p.y + p.ny * lineOff;

    const desired = Math.atan2(ty - r.y, tx - r.x);
    const diff = U.angleDiff(desired, r.angle);
    let steer = U.clamp(diff * (2.6 + this.skill), -1, 1);

    const ahead1 = track.pointAt(r.progress + 0.02);
    const ahead2 = track.pointAt(r.progress + 0.05);
    const curvature = Math.abs(U.angleDiff(ahead2.angle, ahead1.angle));

    let throttle = 1;
    let brake = 0;
    if (curvature > 0.45 && speed > r.maxSpeed * 0.55) throttle = 0.4;
    if (curvature > 0.8 && speed > r.maxSpeed * 0.68) { throttle = 0; brake = 1; }
    if (Math.abs(diff) > 1.1) throttle = Math.min(throttle, 0.45);
    if (r.slip > 150) throttle = Math.min(throttle, 0.7);
    if (r.offroad) throttle = Math.max(throttle, 0.8);

    // stuck recovery (e.g. after a spin or off-road)
    if (speed < 26 && this.reverseTimer <= 0) {
      this.stuckTimer += dt;
      if (this.stuckTimer > 1.1) {
        this.reverseTimer = 0.8;
        this.stuckTimer = 0;
      }
    } else {
      this.stuckTimer = Math.max(0, this.stuckTimer - dt);
    }
    if (this.reverseTimer > 0) {
      return { throttle: 0, brake: 1, steer: -steer, item: false };
    }

    // ---- item decisions ----
    let useItem = false;
    if (r.item && this.itemTimer <= 0) {
      const racers = race.racers;
      const ahead = racers
        .filter((o) => o !== r && !o.finished)
        .map((o) => ({ o, d: (o.totalDist - r.totalDist + 2) % 1 }))
        .filter((e) => e.d < 0.35)
        .sort((a, b) => a.d - b.d)[0];
      const behind = racers
        .filter((o) => o !== r && !o.finished)
        .map((o) => ({ o, d: (r.totalDist - o.totalDist + 2) % 1 }))
        .filter((e) => e.d < 0.18 && e.d > 0)
        .sort((a, b) => a.d - b.d)[0];

      const kind = ITEM_KIND[r.item] || 'self';
      if (kind === 'attack') {
        useItem = !!ahead || Math.random() < 0.01 * this.itemAggro;
      } else if (kind === 'trap') {
        useItem = !!behind || Math.random() < 0.003 * this.itemAggro;
      } else if (kind === 'defense') {
        useItem = !!behind || Math.random() < 0.002 * this.itemAggro;
      } else {
        useItem = curvature < 0.5 || Math.random() < 0.012 * this.itemAggro;
      }
      if (useItem) this.itemTimer = U.rand(0.8, 2.2) / this.itemAggro;
    }

    return { throttle, brake, steer, item: useItem };
  }
}
