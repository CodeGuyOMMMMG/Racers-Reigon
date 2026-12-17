/* ============================================================
   Turbo Tumble - kart, item & text drawing
   ============================================================ */

const R = (() => {

  function drawKart(ctx, x, y, angle, cfg, o = {}) {
    const scale = o.scale || 1;
    const alpha = o.alpha == null ? 1 : o.alpha;
    const body = cfg.body.shape;
    const paint = cfg.paint.color;
    const wheelColor = cfg.wheels.color;
    const ch = cfg.char;
    const t = o.time || 0;

    ctx.save();
    ctx.globalAlpha = alpha;
    ctx.translate(x, y);

    // soft ground shadow
    ctx.fillStyle = 'rgba(0,0,0,0.20)';
    ctx.beginPath();
    ctx.ellipse(4 * scale, 6 * scale, 27 * scale, 16 * scale, 0, 0, U.TAU);
    ctx.fill();
    ctx.fillStyle = 'rgba(0,0,0,0.14)';
    ctx.beginPath();
    ctx.ellipse(2 * scale, 4 * scale, 20 * scale, 11 * scale, 0, 0, U.TAU);
    ctx.fill();

    ctx.rotate(angle);
    ctx.scale(scale, scale);

    if (o.shield) {
      ctx.save();
      ctx.strokeStyle = 'rgba(76,201,240,0.9)';
      ctx.fillStyle = 'rgba(76,201,240,0.13)';
      ctx.lineWidth = 3;
      ctx.beginPath(); ctx.arc(0, 0, 33, 0, U.TAU);
      ctx.fill(); ctx.stroke();
      ctx.strokeStyle = 'rgba(255,255,255,0.5)';
      ctx.lineWidth = 1.5;
      ctx.beginPath(); ctx.arc(-6, -6, 26, -2.4, -0.9); ctx.stroke();
      ctx.restore();
    }

    const wheel = (wx, wy, ww, hh) => {
      U.roundRect(ctx, wx - ww / 2, wy - hh / 2, ww, hh, Math.min(ww, hh) / 2.4);
      ctx.fillStyle = '#15161f';
      ctx.fill();
      ctx.strokeStyle = 'rgba(0,0,0,0.55)';
      ctx.lineWidth = 1.2;
      ctx.stroke();
      ctx.strokeStyle = 'rgba(255,255,255,0.10)';
      ctx.lineWidth = 1;
      for (let i = -1; i <= 1; i++) {
        ctx.beginPath();
        ctx.moveTo(wx - ww / 2 + 2, wy + i * hh * 0.24);
        ctx.lineTo(wx + ww / 2 - 2, wy + i * hh * 0.24);
        ctx.stroke();
      }
      U.roundRect(ctx, wx - ww / 4, wy - hh / 4, ww / 2, hh / 2, 2);
      ctx.fillStyle = wheelColor;
      ctx.fill();
      ctx.fillStyle = 'rgba(255,255,255,0.55)';
      ctx.beginPath(); ctx.arc(wx, wy, 1.4, 0, U.TAU); ctx.fill();
    };

    // wheels
    if (body === 'bug') {
      wheel(-15, -15, 16, 10);
      wheel(-15, 15, 16, 10);
      wheel(17, -13, 13, 8);
      wheel(17, 13, 13, 8);
    } else if (body === 'arrow') {
      wheel(-17, -13, 14, 8);
      wheel(-17, 13, 14, 8);
      wheel(19, -11.5, 11, 7);
      wheel(19, 11.5, 11, 7);
    } else {
      wheel(-16, -14, 15, 9);
      wheel(-16, 14, 15, 9);
      wheel(18, -12.5, 12, 7.5);
      wheel(18, 12.5, 12, 7.5);
    }

    const bodyPath = () => {
      ctx.beginPath();
      if (body === 'bug') {
        ctx.moveTo(26, 0);
        ctx.quadraticCurveTo(25, -10, 10, -13);
        ctx.quadraticCurveTo(-14, -15, -23, -9);
        ctx.quadraticCurveTo(-27, 0, -23, 9);
        ctx.quadraticCurveTo(-14, 15, 10, 13);
        ctx.quadraticCurveTo(25, 10, 26, 0);
      } else if (body === 'arrow') {
        ctx.moveTo(33, 0);
        ctx.quadraticCurveTo(18, -7, 2, -9);
        ctx.quadraticCurveTo(-20, -10, -25, -7);
        ctx.quadraticCurveTo(-28, 0, -25, 7);
        ctx.quadraticCurveTo(-20, 10, 2, 9);
        ctx.quadraticCurveTo(18, 7, 33, 0);
      } else {
        ctx.moveTo(30, 0);
        ctx.quadraticCurveTo(23, -9, 6, -11);
        ctx.quadraticCurveTo(-18, -12, -25, -8);
        ctx.quadraticCurveTo(-28, 0, -25, 8);
        ctx.quadraticCurveTo(-18, 12, 6, 11);
        ctx.quadraticCurveTo(23, 9, 30, 0);
      }
      ctx.closePath();
    };

    // body
    bodyPath();
    ctx.lineJoin = 'round';
    ctx.strokeStyle = U.shade(paint, -0.42);
    ctx.lineWidth = 6;
    ctx.stroke();

    const bg = ctx.createLinearGradient(-26, -14, 28, 14);
    bg.addColorStop(0, U.shade(paint, -0.10));
    bg.addColorStop(0.45, paint);
    bg.addColorStop(1, U.shade(paint, 0.28));
    ctx.fillStyle = bg;
    ctx.fill();

    // top highlight
    bodyPath();
    ctx.strokeStyle = 'rgba(255,255,255,0.28)';
    ctx.lineWidth = 1.4;
    ctx.stroke();

    // side pods
    for (const sy of [-1, 1]) {
      U.roundRect(ctx, -11, sy * 11 - 3.2, 21, 6.4, 3.2);
      ctx.fillStyle = U.shade(paint, -0.18);
      ctx.fill();
      ctx.strokeStyle = 'rgba(0,0,0,0.28)';
      ctx.lineWidth = 1;
      ctx.stroke();
      ctx.fillStyle = ch.accent;
      ctx.fillRect(-8, sy * 11 - 1, 9, 2);
    }

    // nose splitter
    const noseX = body === 'arrow' ? 33 : body === 'bug' ? 26 : 30;
    U.roundRect(ctx, noseX - 5, -9, 5, 18, 2.5);
    ctx.fillStyle = U.shade(paint, -0.5);
    ctx.fill();

    // racing stripe
    ctx.fillStyle = 'rgba(255,255,255,0.22)';
    U.roundRect(ctx, -20, -2.6, 44, 5.2, 2.6);
    ctx.fill();

    // cockpit
    ctx.beginPath();
    ctx.ellipse(1, 0, 11, 8, 0, 0, U.TAU);
    ctx.fillStyle = '#141726';
    ctx.fill();
    ctx.strokeStyle = 'rgba(0,0,0,0.4)';
    ctx.lineWidth = 1.5;
    ctx.stroke();
    ctx.beginPath();
    ctx.ellipse(5, -2.6, 5, 3.4, 0.35, 0, U.TAU);
    ctx.fillStyle = 'rgba(140,210,255,0.28)';
    ctx.fill();

    // driver
    ctx.fillStyle = ch.skin;
    ctx.beginPath(); ctx.arc(-5, 0, 6.8, 0, U.TAU); ctx.fill();
    ctx.beginPath(); ctx.arc(-5, 0, 6.4, 0, U.TAU);
    ctx.fillStyle = ch.color; ctx.fill();
    ctx.beginPath(); ctx.arc(-5, 0, 6.4, -0.55, 0.55);
    ctx.strokeStyle = ch.accent;
    ctx.lineWidth = 2.4;
    ctx.stroke();
    ctx.beginPath(); ctx.ellipse(-0.8, 0, 3.4, 4.6, 0, 0, U.TAU);
    ctx.fillStyle = '#10131f'; ctx.fill();
    ctx.beginPath(); ctx.ellipse(0, -1.5, 1.4, 2.2, 0.2, 0, U.TAU);
    ctx.fillStyle = 'rgba(255,255,255,0.6)'; ctx.fill();
    ctx.fillStyle = ch.skin;
    for (const hy of [-5.5, 5.5]) {
      ctx.beginPath(); ctx.arc(7, hy, 2.2, 0, U.TAU); ctx.fill();
    }

    // engine + exhausts
    U.roundRect(ctx, -22, -5.5, 9, 11, 3);
    ctx.fillStyle = '#2b2f45';
    ctx.fill();
    ctx.strokeStyle = 'rgba(255,255,255,0.12)';
    ctx.lineWidth = 1;
    ctx.stroke();
    for (const ey of [-4, 4]) {
      ctx.beginPath(); ctx.arc(-24, ey, 2.7, 0, U.TAU);
      ctx.fillStyle = '#9aa3b5'; ctx.fill();
      ctx.beginPath(); ctx.arc(-24, ey, 1.3, 0, U.TAU);
      ctx.fillStyle = '#1b1d2b'; ctx.fill();
    }

    // rear wing
    if (body !== 'bug') {
      ctx.strokeStyle = '#2b2f45';
      ctx.lineWidth = 2;
      for (const wy of [-6, 6]) {
        ctx.beginPath(); ctx.moveTo(-21, wy); ctx.lineTo(-28, wy); ctx.stroke();
      }
      U.roundRect(ctx, -31.5, -12, 4.5, 24, 2);
      ctx.fillStyle = U.shade(paint, -0.35);
      ctx.fill();
      ctx.fillStyle = ch.accent;
      ctx.fillRect(-31.5, -12, 4.5, 3);
      ctx.fillRect(-31.5, 9, 4.5, 3);
    }

    // lights
    ctx.fillStyle = '#ffe9a8';
    for (const ly of [-6, 6]) {
      U.roundRect(ctx, noseX - 8, ly - 2, 4, 4, 1.5);
      ctx.fill();
    }
    ctx.fillStyle = '#ff4d6d';
    for (const ly of [-7, 7]) {
      U.roundRect(ctx, -26, ly - 2, 3, 4, 1.5);
      ctx.fill();
    }

    // number decal
    ctx.beginPath(); ctx.arc(13, 0, 3.6, 0, U.TAU);
    ctx.fillStyle = 'rgba(255,255,255,0.85)'; ctx.fill();
    ctx.fillStyle = U.shade(paint, -0.5);
    ctx.font = '900 5px "Trebuchet MS", sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(ch.name[0], 13, 0.6);

    // boost flames from both exhausts
    if (o.boosting) {
      const flick = 0.7 + Math.sin(t * 40) * 0.3;
      for (const fy of [-4, 4]) {
        ctx.fillStyle = 'rgba(255,159,28,0.9)';
        ctx.beginPath();
        ctx.moveTo(-25, fy - 2.6);
        ctx.lineTo(-25 - 17 * flick, fy);
        ctx.lineTo(-25, fy + 2.6);
        ctx.closePath();
        ctx.fill();
        ctx.fillStyle = 'rgba(255,209,102,0.95)';
        ctx.beginPath();
        ctx.moveTo(-25, fy - 1.4);
        ctx.lineTo(-25 - 9 * flick, fy);
        ctx.lineTo(-25, fy + 1.4);
        ctx.closePath();
        ctx.fill();
      }
    }

    // spin stars
    if (o.spinning) {
      for (let i = 0; i < 4; i++) {
        const a = t * 9 + (i / 4) * U.TAU;
        const sx = Math.cos(a) * 23;
        const sy = Math.sin(a) * 17;
        ctx.fillStyle = '#ffd166';
        ctx.beginPath();
        ctx.arc(sx, sy, 2.6, 0, U.TAU);
        ctx.fill();
      }
    }

    ctx.restore();

    if (o.tag) {
      ctx.save();
      ctx.font = '900 12px "Trebuchet MS", sans-serif';
      const tw = ctx.measureText(o.tag).width + 12;
      const ty = y - 36 * scale;
      ctx.fillStyle = o.tagColor || '#ffd166';
      U.roundRect(ctx, x - tw / 2, ty - 9, tw, 17, 8);
      ctx.fill();
      ctx.fillStyle = '#10131f';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(o.tag, x, ty);
      ctx.restore();
    }
  }

  /* ---------- item icons (32x32 design box) ---------- */
  function drawItemIcon(ctx, id, x, y, size) {
    ctx.save();
    ctx.translate(x, y);
    ctx.scale(size / 32, size / 32);

    if (id === 'boost') {
      ctx.beginPath();
      ctx.moveTo(2, -16); ctx.lineTo(-9, 2); ctx.lineTo(-1, 2);
      ctx.lineTo(-4, 16); ctx.lineTo(9, -3); ctx.lineTo(1, -3);
      ctx.closePath();
      ctx.fillStyle = '#ffd166';
      ctx.fill();
      ctx.strokeStyle = '#c77700';
      ctx.lineWidth = 2;
      ctx.stroke();
    } else if (id === 'rocket') {
      ctx.save();
      ctx.rotate(-Math.PI / 4);
      ctx.beginPath();
      ctx.moveTo(0, -16);
      ctx.quadraticCurveTo(8, -6, 7, 6);
      ctx.lineTo(-7, 6);
      ctx.quadraticCurveTo(-8, -6, 0, -16);
      ctx.closePath();
      ctx.fillStyle = '#f1faee';
      ctx.fill();
      ctx.strokeStyle = '#9aa3d6';
      ctx.lineWidth = 2;
      ctx.stroke();
      ctx.fillStyle = '#ff4d6d';
      ctx.beginPath(); ctx.arc(0, -5, 4, 0, U.TAU); ctx.fill();
      ctx.beginPath(); ctx.moveTo(-7, 2); ctx.lineTo(-12, 10); ctx.lineTo(-4, 7); ctx.closePath(); ctx.fill();
      ctx.beginPath(); ctx.moveTo(7, 2); ctx.lineTo(12, 10); ctx.lineTo(4, 7); ctx.closePath(); ctx.fill();
      ctx.fillStyle = '#ff9f1c';
      ctx.beginPath(); ctx.moveTo(-4, 8); ctx.lineTo(0, 17); ctx.lineTo(4, 8); ctx.closePath(); ctx.fill();
      ctx.restore();
    } else if (id === 'banana') {
      ctx.beginPath();
      ctx.moveTo(-13, -9);
      ctx.quadraticCurveTo(-14, 10, 12, 11);
      ctx.quadraticCurveTo(2, 3, 2, -11);
      ctx.closePath();
      ctx.fillStyle = '#ffd166';
      ctx.fill();
      ctx.strokeStyle = '#c77700';
      ctx.lineWidth = 2;
      ctx.stroke();
      ctx.fillStyle = '#6a4c00';
      ctx.beginPath(); ctx.arc(-2, -12, 3, 0, U.TAU); ctx.fill();
    } else if (id === 'shield') {
      ctx.beginPath();
      ctx.moveTo(0, -15);
      ctx.quadraticCurveTo(12, -12, 13, -4);
      ctx.quadraticCurveTo(13, 8, 0, 15);
      ctx.quadraticCurveTo(-13, 8, -13, -4);
      ctx.quadraticCurveTo(-12, -12, 0, -15);
      ctx.closePath();
      ctx.fillStyle = 'rgba(76,201,240,0.9)';
      ctx.fill();
      ctx.strokeStyle = '#1f7fa0';
      ctx.lineWidth = 2.5;
      ctx.stroke();
      ctx.strokeStyle = 'rgba(255,255,255,0.8)';
      ctx.lineWidth = 2;
      ctx.beginPath(); ctx.moveTo(-7, 3); ctx.lineTo(-1, 9); ctx.lineTo(8, -5); ctx.stroke();
    } else if (id === 'oil') {
      ctx.beginPath();
      ctx.moveTo(0, -15);
      ctx.bezierCurveTo(9, -4, 15, 3, 13, 9);
      ctx.bezierCurveTo(10, 17, -10, 17, -13, 9);
      ctx.bezierCurveTo(-15, 3, -9, -4, 0, -15);
      ctx.closePath();
      ctx.fillStyle = '#3a3f58';
      ctx.fill();
      ctx.strokeStyle = '#12141f';
      ctx.lineWidth = 2;
      ctx.stroke();
      ctx.fillStyle = 'rgba(255,255,255,0.45)';
      ctx.beginPath(); ctx.ellipse(-4, 3, 3, 5, -0.5, 0, U.TAU); ctx.fill();
    } else if (id === 'mega') {
      ctx.fillStyle = '#ff9f1c';
      ctx.beginPath(); ctx.arc(0, 0, 14, 0, U.TAU); ctx.fill();
      ctx.fillStyle = '#fff';
      ctx.beginPath();
      ctx.moveTo(0, -9); ctx.lineTo(8, 1); ctx.lineTo(3, 1); ctx.lineTo(3, 9);
      ctx.lineTo(-3, 9); ctx.lineTo(-3, 1); ctx.lineTo(-8, 1);
      ctx.closePath(); ctx.fill();
    } else if (id === 'mini') {
      ctx.fillStyle = '#80ed99';
      ctx.beginPath(); ctx.arc(0, 0, 14, 0, U.TAU); ctx.fill();
      ctx.fillStyle = '#0b3d1f';
      ctx.beginPath();
      ctx.moveTo(0, 10); ctx.lineTo(8, 0); ctx.lineTo(3, 0); ctx.lineTo(3, -8);
      ctx.lineTo(-3, -8); ctx.lineTo(-3, 0); ctx.lineTo(-8, 0);
      ctx.closePath(); ctx.fill();
    } else if (id === 'blur') {
      ctx.strokeStyle = '#b388ff';
      ctx.lineWidth = 3;
      ctx.lineCap = 'round';
      ctx.beginPath(); ctx.ellipse(0, 0, 13, 8, 0, 0, U.TAU); ctx.stroke();
      ctx.fillStyle = '#b388ff';
      ctx.beginPath(); ctx.arc(0, 0, 4.5, 0, U.TAU); ctx.fill();
      for (const yy of [-10, 10]) {
        ctx.beginPath(); ctx.moveTo(-12, yy); ctx.quadraticCurveTo(0, yy + (yy > 0 ? 4 : -4), 12, yy); ctx.stroke();
      }
    } else if (id === 'mirror') {
      ctx.strokeStyle = '#f15bb5';
      ctx.lineWidth = 3;
      ctx.lineCap = 'round';
      ctx.beginPath(); ctx.moveTo(0, -14); ctx.lineTo(0, 14); ctx.stroke();
      for (const s of [-1, 1]) {
        ctx.beginPath(); ctx.moveTo(s * 13, -9); ctx.lineTo(s * 5, -2); ctx.lineTo(s * 13, 5); ctx.stroke();
      }
      ctx.fillStyle = '#f15bb5';
      ctx.beginPath(); ctx.arc(0, 0, 2.5, 0, U.TAU); ctx.fill();
    } else if (id === 'freeze') {
      ctx.strokeStyle = '#a9def9';
      ctx.lineWidth = 3;
      ctx.lineCap = 'round';
      for (let i = 0; i < 3; i++) {
        const a = (i * Math.PI) / 3;
        ctx.beginPath(); ctx.moveTo(-Math.cos(a) * 13, -Math.sin(a) * 13); ctx.lineTo(Math.cos(a) * 13, Math.sin(a) * 13); ctx.stroke();
      }
      for (let i = 0; i < 6; i++) {
        const a = (i * Math.PI) / 3;
        ctx.beginPath(); ctx.moveTo(Math.cos(a) * 7, Math.sin(a) * 7); ctx.lineTo(Math.cos(a + 0.5) * 11, Math.sin(a + 0.5) * 11); ctx.stroke();
      }
      ctx.fillStyle = 'rgba(169,222,249,0.5)';
      ctx.beginPath(); ctx.arc(0, 0, 4, 0, U.TAU); ctx.fill();
    } else if (id === 'swap') {
      ctx.strokeStyle = '#f9c74f';
      ctx.lineWidth = 3.2;
      ctx.lineCap = 'round';
      ctx.beginPath(); ctx.arc(0, 0, 10, -2.4, 0.8); ctx.stroke();
      ctx.beginPath(); ctx.arc(0, 0, 10, 0.75, 3.95); ctx.stroke();
      ctx.fillStyle = '#f9c74f';
      ctx.beginPath(); ctx.moveTo(10, -9); ctx.lineTo(14, -1); ctx.lineTo(5, -3); ctx.closePath(); ctx.fill();
      ctx.beginPath(); ctx.moveTo(-10, 9); ctx.lineTo(-14, 1); ctx.lineTo(-5, 3); ctx.closePath(); ctx.fill();
    } else if (id === 'rainbow') {
      const cols = ['#ff4d6d', '#ff9f1c', '#ffd166', '#2ec4b6', '#4cc9f0', '#9b5de5'];
      ctx.lineWidth = 4;
      ctx.lineCap = 'round';
      cols.forEach((col, i) => {
        ctx.strokeStyle = col;
        ctx.beginPath(); ctx.arc(0, 6, 13 - i * 2.1, Math.PI, 0); ctx.stroke();
      });
      ctx.fillStyle = '#fff';
      ctx.beginPath(); ctx.arc(-12, 8, 3, 0, U.TAU); ctx.fill();
      ctx.beginPath(); ctx.arc(12, 8, 3, 0, U.TAU); ctx.fill();
    } else if (id === 'mine') {
      ctx.fillStyle = '#ef233c';
      for (let i = 0; i < 8; i++) {
        const a = (i / 8) * U.TAU;
        ctx.beginPath();
        ctx.moveTo(Math.cos(a) * 8, Math.sin(a) * 8);
        ctx.lineTo(Math.cos(a) * 15, Math.sin(a) * 15);
        ctx.lineTo(Math.cos(a + 0.3) * 9, Math.sin(a + 0.3) * 9);
        ctx.closePath(); ctx.fill();
      }
      ctx.beginPath(); ctx.arc(0, 0, 10, 0, U.TAU);
      ctx.fillStyle = '#2b2f45'; ctx.fill();
      ctx.beginPath(); ctx.arc(0, 0, 5, 0, U.TAU);
      ctx.fillStyle = '#ef233c'; ctx.fill();
      ctx.beginPath(); ctx.arc(-1.5, -1.5, 1.8, 0, U.TAU);
      ctx.fillStyle = 'rgba(255,255,255,0.7)'; ctx.fill();
    } else if (id === 'rocketStorm') {
      for (const [dx, dy, sc] of [[-7, 4, 0.8], [7, 4, 0.8], [0, -6, 1]]) {
        ctx.save();
        ctx.translate(dx, dy);
        ctx.rotate(-Math.PI / 4);
        ctx.scale(sc, sc);
        ctx.beginPath();
        ctx.moveTo(0, -9);
        ctx.quadraticCurveTo(5, -3, 4, 4);
        ctx.lineTo(-4, 4);
        ctx.quadraticCurveTo(-5, -3, 0, -9);
        ctx.closePath();
        ctx.fillStyle = '#fff'; ctx.fill();
        ctx.strokeStyle = '#ff6b35'; ctx.lineWidth = 1.6; ctx.stroke();
        ctx.fillStyle = '#ff6b35';
        ctx.beginPath(); ctx.moveTo(-3, 4); ctx.lineTo(0, 9); ctx.lineTo(3, 4); ctx.closePath(); ctx.fill();
        ctx.restore();
      }
    } else if (id === 'blackHole') {
      ctx.fillStyle = '#0b0d16';
      ctx.beginPath(); ctx.arc(0, 0, 9, 0, U.TAU); ctx.fill();
      ctx.strokeStyle = '#9b5de5';
      ctx.lineWidth = 3;
      ctx.beginPath(); ctx.ellipse(0, 0, 14, 6, 0.5, 0, U.TAU); ctx.stroke();
      ctx.strokeStyle = 'rgba(155,93,229,0.6)';
      ctx.lineWidth = 1.5;
      ctx.beginPath(); ctx.ellipse(0, 0, 11, 4, -0.4, 0, U.TAU); ctx.stroke();
      ctx.fillStyle = 'rgba(255,255,255,0.7)';
      ctx.beginPath(); ctx.arc(10, -4, 1.6, 0, U.TAU); ctx.fill();
    } else if (id === 'confetti') {
      ctx.fillStyle = '#ffb703';
      ctx.beginPath(); ctx.moveTo(-13, 13); ctx.lineTo(-3, 2); ctx.lineTo(6, 9); ctx.closePath(); ctx.fill();
      const cols = ['#ff4d6d', '#4cc9f0', '#2ec4b6', '#9b5de5', '#ffd166', '#80ed99'];
      for (let i = 0; i < 10; i++) {
        ctx.fillStyle = cols[i % cols.length];
        ctx.save();
        ctx.translate(Math.cos(i * 1.9) * 10 + 3, Math.sin(i * 2.3) * 10 - 3);
        ctx.rotate(i);
        ctx.fillRect(-2, -1, 4, 2);
        ctx.restore();
      }
    } else if (id === 'ghost') {
      ctx.fillStyle = 'rgba(203,213,225,0.9)';
      ctx.beginPath();
      ctx.arc(0, -3, 11, Math.PI, 0);
      ctx.lineTo(11, 9); ctx.lineTo(6, 5); ctx.lineTo(2, 10); ctx.lineTo(-3, 5); ctx.lineTo(-8, 9);
      ctx.closePath(); ctx.fill();
      ctx.fillStyle = '#10131f';
      ctx.beginPath(); ctx.arc(-4, -4, 2.2, 0, U.TAU); ctx.fill();
      ctx.beginPath(); ctx.arc(4, -4, 2.2, 0, U.TAU); ctx.fill();
    }
    ctx.restore();
  }

  /* ---------- outlined arcade text ---------- */
  function drawText(ctx, text, x, y, opt = {}) {
    const size = opt.size || 20;
    const weight = opt.weight || 900;
    const color = opt.color || '#fff';
    const stroke = opt.stroke || 'rgba(16,19,31,0.9)';
    const align = opt.align || 'left';
    const baseline = opt.baseline || 'middle';
    const family = opt.family || '"Trebuchet MS", "Segoe UI", sans-serif';
    ctx.save();
    ctx.font = `${weight} ${size}px ${family}`;
    ctx.textAlign = align;
    ctx.textBaseline = baseline;
    if (opt.letterSpacing) {
      const chars = [...text];
      const widths = chars.map((c) => ctx.measureText(c).width + opt.letterSpacing);
      const total = widths.reduce((a, b) => a + b, 0) - opt.letterSpacing;
      let cx = align === 'center' ? x - total / 2 : align === 'right' ? x - total : x;
      for (let i = 0; i < chars.length; i++) {
        if (stroke) {
          ctx.lineWidth = opt.lineWidth || Math.max(3, size / 6);
          ctx.strokeStyle = stroke;
          ctx.lineJoin = 'round';
          ctx.strokeText(chars[i], cx, y);
        }
        ctx.fillStyle = color;
        ctx.fillText(chars[i], cx, y);
        cx += widths[i];
      }
      ctx.restore();
      return;
    }
    if (stroke) {
      ctx.lineWidth = opt.lineWidth || Math.max(3, size / 6);
      ctx.strokeStyle = stroke;
      ctx.lineJoin = 'round';
      ctx.strokeText(text, x, y);
    }
    ctx.fillStyle = color;
    ctx.fillText(text, x, y);
    ctx.restore();
  }

  function drawKartPreview(canvas, cfg) {
    const dpr = Math.min(2, window.devicePixelRatio || 1);
    const w = canvas.clientWidth || 190;
    const h = canvas.clientHeight || 130;
    if (canvas.width !== Math.round(w * dpr) || canvas.height !== Math.round(h * dpr)) {
      canvas.width = Math.round(w * dpr);
      canvas.height = Math.round(h * dpr);
    }
    const ctx = canvas.getContext('2d');
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.clearRect(0, 0, w, h);

    const g = ctx.createRadialGradient(w / 2, h / 2, 10, w / 2, h / 2, Math.max(w, h) * 0.6);
    g.addColorStop(0, 'rgba(255,255,255,0.10)');
    g.addColorStop(1, 'rgba(255,255,255,0)');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, w, h);

    drawKart(ctx, w / 2, h / 2 + 4, -Math.PI / 2 + 0.25, cfg, { scale: Math.min(w, h) / 92 });
  }

  return { drawKart, drawItemIcon, drawText, drawKartPreview };
})();
