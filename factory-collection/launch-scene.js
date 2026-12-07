// Short, disposable launch scenes. The real game iframe is already loading behind them.
const limit = t => Math.min(1, Math.max(0, t));
const step = (t, a, b) => limit((t - a) / (b - a));
const ease = t => 1 - (1 - t) ** 3;
const smooth = t => t * t * (3 - 2 * t);
const mix = (a, b, x) => a + (b - a) * x;
const TAU = 2 * Math.PI;

function rounded(g, x, y, w, h, r) {
  g.beginPath();
  g.moveTo(x + r, y);
  g.arcTo(x + w, y, x + w, y + h, r);
  g.arcTo(x + w, y + h, x, y + h, r);
  g.arcTo(x, y + h, x, y, r);
  g.arcTo(x, y, x + w, y, r);
  g.closePath();
}

function line(g, a, b, color, width = 1) {
  g.beginPath(); g.moveTo(...a); g.lineTo(...b);
  g.lineWidth = width; g.strokeStyle = color; g.stroke();
}

function disk(g, x, y, r, color) {
  if (r <= 0) return;
  g.beginPath(); g.arc(x, y, r, 0, TAU); g.fillStyle = color; g.fill();
}

function playScene({ lobby, layer, signal, origin }, ms, draw) {
  if (signal.aborted) return Promise.resolve();
  const canvas = document.createElement('canvas');
  canvas.setAttribute('aria-hidden', 'true');
  canvas.style.cssText = 'display:block;width:100%;height:100%;pointer-events:none';
  const g = canvas.getContext('2d');
  if (!g) return Promise.resolve();
  layer.append(canvas);
  const opacity = lobby.style.opacity;
  const thumb = origin?.closest('.card')?.querySelector('img')?.getBoundingClientRect();
  return new Promise(resolve => {
    let request = 0;
    let start;
    let progress = 0;
    function restore() {
      cancelAnimationFrame(request);
      canvas.remove();
      lobby.style.opacity = opacity;
      resolve();
    }
    signal.addEventListener('abort', restore, { once:true });
    function frame(now) {
      if (signal.aborted) return;
      if (start === undefined) start = now;
      // The game iframe can monopolize a few frames while it starts on slower devices.
      // Don't skip straight from the first transparent frame to the end.
      const t = progress = Math.min(limit((now - start) / ms), progress + .26);
      const w = layer.clientWidth, h = layer.clientHeight;
      if (w && h) {
        const dpr = Math.min(window.devicePixelRatio || 1, 1.6);
        const pw = Math.round(w * dpr), ph = Math.round(h * dpr);
        if (canvas.width !== pw || canvas.height !== ph) {
          canvas.width = pw; canvas.height = ph;
        }
        g.setTransform(dpr, 0, 0, dpr, 0, 0);
        g.clearRect(0, 0, w, h);
        try {
          draw(g, { t, w, h, lobby, thumb });
        } catch {
          restore();
          return;
        }
      }
      if (t < 1) request = requestAnimationFrame(frame);
      else resolve(); // The hub hides the lobby before aborting and clearing this scene.
    }
    request = requestAnimationFrame(frame);
  });
}

const blocks = [
  [-8, 0, 142, '#527c99', -2], [12, 1, 136, '#2e8d9a', 3],
  [-4, 2, 128, '#c18a42', -3], [15, 3, 113, '#527c99', 4],
  [-4, 4, 118, '#408c8f', -4], [9, 5, 99, '#d28a4f', 5],
  [-9, 6, 93, '#6285a9', -4]
];

export function collapseTower(options) {
  return playScene(options, 1270, (g, { t, w, h, lobby, thumb }) => {
    const s = Math.min(w / 350, h / 410, 2.05);
    const cx = mix(thumb ? Math.max(w * .25, Math.min(w * .75, thumb.x + thumb.width / 2)) : w * .5, w * .5, smooth(step(t, 0, .35)));
    const floor = h * .79;
    const born = ease(step(t, 0, .20));
    const gone = smooth(step(t, .69, 1));
    const impact = Math.sin(step(t, .43, .59) * Math.PI) * s;
    const fill = g.createLinearGradient(0, 0, 0, h);
    fill.addColorStop(0, '#0d202e');
    fill.addColorStop(1, '#305261');
    g.globalAlpha = born * (1 - gone);
    g.fillStyle = fill;
    g.fillRect(0, 0, w, h);
    g.save();
    g.translate(cx + Math.sin(t * 128) * impact * 2.1, floor);
    g.scale(s, s);
    for (let i = -6; i <= 6; i++) line(g, [i * 61, -280], [i * 61, 13], '#c2e0f317');
    for (let y = -272; y < 24; y += 32) line(g, [-390, y], [390, y], '#c2e0f317');
    line(g, [-310, 21], [310, 21], '#79a6b37e', 1.5);
    line(g, [-118, 22], [118, 22], '#e9ac5fad', 2);

    // Individual blocks buckle and break apart; no rotation of the user's actual game.
    for (const [x, i, width, color, tilt] of blocks) {
      const build = ease(step(t, i * .020, .24 + i * .018));
      const topple = step(t, .58 - i * .012, .99);
      const wobble = Math.sin(step(t, .42, .65) * Math.PI * 3) * (1 + i * .7);
      const travel = (i % 2 ? 1 : -1) * topple * (55 + i * 19);
      g.save();
      g.globalAlpha = build * (1 - smooth(step(t, .81, 1)));
      g.translate(x + wobble + travel, 4 - i * 27 - (1 - build) * (27 + i * 3) + 390 * (topple ** 2));
      g.rotate((tilt * build + topple * (i % 2 ? 72 : -84) + wobble * .6) * Math.PI / 180);
      drawBlock(g, width, color);
      g.restore();
    }

    if (t >= .21) {
      const fall = step(t, .24, .46);
      const flight = step(t, .54, .94);
      g.save();
      g.globalAlpha = ease(step(t, .21, .25)) * (1 - smooth(step(t, .76, .98)));
      g.translate(12 + (1 - fall) * 39 + flight * 189, -188 - (1 - fall ** 2) * 260 + 350 * (flight ** 2));
      g.rotate((mix(12, -3, fall) + 119 * flight) * Math.PI / 180);
      drawBlock(g, 107, '#e6a65b');
      g.restore();
    }

    const burst = step(t, .46, .84);
    if (burst > 0 && burst < 1) {
      for (let i = 0; i < 18; i++) {
        const angle = (i * 2.399963) % TAU;
        const reach = 29 + (i * 19) % 95;
        const x = 11 + Math.cos(angle) * reach * ease(burst);
        const y = -184 + Math.sin(angle) * reach * .42 * burst + 48 * burst ** 2;
        disk(g, x, y, (1 - burst) * (2 + i % 4), i % 3 ? '#f4bf758e' : '#ebd7a7b5');
      }
    }
    g.restore();
    lobby.style.opacity = String(1 - smooth(step(t, .63, .84)));
    g.globalAlpha = 1;
  });
}

function drawBlock(g, width, color) {
  const h = 26;
  rounded(g, -width / 2 + 2, -h / 2 + 5, width, h, 5);
  g.fillStyle = '#08141d8c'; g.fill();
  rounded(g, -width / 2, -h / 2, width, h, 4);
  g.fillStyle = color; g.fill();
  const finish = g.createLinearGradient(0, -h / 2, 0, h / 2);
  finish.addColorStop(0, '#fff6d068'); finish.addColorStop(.22, '#ffffff08'); finish.addColorStop(1, '#10222b65');
  g.fillStyle = finish; g.fill();
  g.strokeStyle = '#edf8ff42'; g.lineWidth = 1; g.stroke();
  line(g, [-width / 2 + 8, -7], [width / 2 - 8, -7], '#f5f3de55');
}

// A little workshop that assembles itself: wooden ramp, spring, cup, and a split door.
export function pitagoraMarble(options) {
  const t0 = 0.16, landing = .43, caught = .74;
  const marble = t => {
    if (t < t0) return [49, 67];
    if (t < .37) {
      const u = step(t, t0, .37) ** 1.45;
      return [mix(49, 154, u), mix(67, 130, u)];
    }
    if (t < landing) {
      const u = smooth(step(t, .37, landing));
      return [mix(154, 181, u), mix(130, 157, u)];
    }
    if (t < .65) {
      const u = step(t, landing, .65);
      return [mix(181, 317, u), mix(157, 108, u) - 66 * 4 * u * (1 - u)];
    }
    const u = step(t, .65, caught);
    return [mix(317, 354, u), mix(108, 183, u ** 1.25)];
  };
  function metal(g, x, y, w, h, colors, r = 4) {
    const grad = g.createLinearGradient(0, y, 0, y + h);
    colors.forEach((color, i) => grad.addColorStop(i / Math.max(1, colors.length - 1), color));
    rounded(g, x, y, w, h, r);
    g.fillStyle = grad; g.fill();
    g.lineWidth = .75; g.strokeStyle = '#ffffff40'; g.stroke();
  }
  function mechanism(g, t) {
    // A thick maple ramp, with a steel foot and seam between two boards.
    const ramp = ease(step(t, .02, .18));
    g.save();
    g.globalAlpha = ramp;
    g.translate(0, -19 * (1 - ramp));
    metal(g, 56, 89, 17, 86, ['#837e67','#2c4749'], 3);
    metal(g, 128, 126, 14, 49, ['#656f62','#243d40'], 3);
    metal(g, 44, 174, 111, 9, ['#778481','#2a474d'], 3);
    g.save();
    g.translate(47, 76); g.rotate(.54);
    metal(g, 0, 0, 128, 14, ['#fbd294','#bd8450','#67442d']);
    line(g, [3, 2], [124, 2], '#fff2ce', 2);
    line(g, [9, 8], [119, 8], '#503d2d9c');
    for (const x of [8, 119]) disk(g, x, 9, 2, '#393331');
    g.restore(); g.restore();

    // The cap genuinely travels downward, compressing the coil as the ball lands.
    const spring = ease(step(t, .06, .24));
    const compression = step(t, .366, landing) * (1 - ease(step(t, landing, .484)));
    const capY = 151 + 17 * compression;
    g.save(); g.globalAlpha = spring; g.translate(0, 13 * (1 - spring));
    metal(g, 151, 197, 64, 12, ['#84928e','#314548'], 3);
    g.beginPath(); g.moveTo(173, capY + 8);
    for (let i = 1; i <= 10; i++) g.lineTo(i % 2 ? 192 : 170, mix(capY + 8, 199, i / 10));
    g.strokeStyle = '#11302e'; g.lineWidth = 7; g.lineJoin = 'round'; g.stroke();
    g.strokeStyle = '#8de0ac'; g.lineWidth = 3.2; g.stroke();
    metal(g, 157, capY, 49, 10, ['#ecffb8','#99c87a','#528765'], 3);
    g.restore();

    // Beveled collector (as in the game), mounted over a latch and a door seam.
    const cup = ease(step(t, .16, .40));
    const hit = ease(step(t, .68, .77));
    g.save(); g.globalAlpha = cup; g.translate(23 * (1 - cup), 0);
    metal(g, 347, 161, 16, 45, ['#757e77','#2c4548'], 3);
    metal(g, 326, 203, 58, 11, ['#827b65','#31474f'], 3);
    g.beginPath(); g.moveTo(304, 120); g.lineTo(403, 120); g.lineTo(367, 172);
    g.lineTo(341, 172); g.closePath();
    const cupFill = g.createLinearGradient(304, 0, 402, 0);
    cupFill.addColorStop(0, '#896c42'); cupFill.addColorStop(.5, '#f4c981'); cupFill.addColorStop(1, '#967042');
    g.fillStyle = cupFill; g.fill(); g.strokeStyle = '#e5b577'; g.lineWidth = 1; g.stroke();
    g.beginPath(); g.ellipse(353.5, 120, 49.5, 12, 0, 0, TAU);
    g.fillStyle = '#252f30'; g.fill();
    g.lineWidth = 4; g.strokeStyle = hit > .1 ? '#f9df9c' : '#dcab6d'; g.stroke();
    metal(g, 337, 171, 35, 11, ['#d4bd86','#736047'], 3);
    const led = hit > .1 ? '#dfff98' : '#495d51';
    if (hit > 0) {
      const glow = g.createRadialGradient(354, 192, 2, 354, 192, 34);
      glow.addColorStop(0, '#b7ffa881'); glow.addColorStop(1, '#b7ffa800');
      disk(g, 354, 192, 34, glow);
    }
    disk(g, 354, 192, 5, led);
    g.restore();

    const [bx, by] = marble(t);
    const caughtAlpha = 1 - step(t, .691, .735);
    if (t >= .08 && caughtAlpha > 0) {
      g.save(); g.globalAlpha = ease(step(t, .08, .18)) * caughtAlpha;
      if (t > .443 && t < .668) {
        for (let i = 4; i >= 1; i--) {
          const [x,y] = marble(Math.max(.432, t - i * .013));
          disk(g, x, y, 8 - i, ['#b3ffe359','#a3f4de35','#81dcce29','#78cfbf1a'][i - 1]);
        }
      }
      const glass = g.createRadialGradient(bx - 4, by - 5, 1, bx, by, 10);
      glass.addColorStop(0, '#f9fff4'); glass.addColorStop(.35, '#b2ffda'); glass.addColorStop(.69, '#4ed2c3'); glass.addColorStop(1, '#23515d');
      disk(g, bx, by, 10, glass);
      g.translate(bx, by); g.rotate(t * 39);
      g.beginPath(); g.ellipse(0, 0, 7.5, 4, 0, -.7, 2.8);
      g.lineWidth = 1.9; g.strokeStyle = '#fff3b9b9'; g.stroke();
      g.restore();
    }
    const spark = step(t, .716, .886);
    if (spark > 0 && spark < 1) {
      g.save(); g.globalAlpha = (1 - spark) ** 1.4;
      for (let i = 0; i < 8; i++) {
        const x = 353 + (i - 3.5) * 20 * spark;
        const y = 137 - 29 * Math.sin(spark * Math.PI) - (i % 3) * 10 * spark;
        disk(g, x, y, 1.7 + (i % 2), i % 2 ? '#daffac' : '#fff1b8');
      }
      g.restore();
    }
  }

  return playScene(options, 1450, (g, { t, w, h, lobby }) => {
    const intro = ease(step(t, 0, .18));
    const door = smooth(step(t, .755, 1));
    const s = Math.min(w / 446, h / 285, 2.18);
    const x0 = (w - 446 * s) / 2, y0 = (h - 233 * s) / 2;
    const center = y0 + 188 * s;
    function drawBoard(shift, clipY, clipHeight) {
      if (clipHeight <= 0) return;
      g.save();
      g.beginPath(); g.rect(0, clipY, w, clipHeight); g.clip();
      g.translate(0, shift);
      const bg = g.createLinearGradient(0, 0, w * .37, h);
      bg.addColorStop(0, '#2e4b49'); bg.addColorStop(.54, '#1e383a'); bg.addColorStop(1, '#14292e');
      g.save();
      g.globalAlpha = intro;
      g.fillStyle = bg; g.fillRect(0, 0, w, h);
      // Broad workbench grid, technical corner marks, and subtle fasteners.
      const spacing = 34 * s;
      for (let x = w / 2 % spacing; x < w; x += spacing) line(g, [x, 0], [x, h], '#cee5c918');
      for (let y = h / 2 % spacing; y < h; y += spacing) line(g, [0, y], [w, y], '#cee5c918');
      g.translate(x0, y0); g.scale(s, s);
      g.globalAlpha = intro * .4;
      rounded(g, 25, 30, 396, 200, 12); g.lineWidth = 1.1; g.strokeStyle = '#b0dacf'; g.stroke();
      for (const x of [35, 410]) for (const y of [40, 220]) {
        disk(g, x, y, 3.5, '#0d2428'); line(g, [x - 2, y + 1], [x + 2, y - 1], '#d4dcc5c0');
      }
      g.globalAlpha = intro;
      g.fillStyle = '#d3e5d3'; g.font = '600 9px system-ui,sans-serif';
      g.fillText('PITAGORA  /  WORKSHOP 03', 43, 52);
      // A circuit illuminates from the cup to the door bars.
      const power = ease(step(t, .69, .77));
      if (power > 0) {
        g.globalAlpha = intro * power;
        line(g, [354, 194], [354, 188], '#ceffa4', 2);
        line(g, [354 - 330 * power, 188], [354 + 330 * power, 188], '#9ef1aa60', 1.7);
      }
      mechanism(g, t);
      g.restore();
      g.restore();
    }
    // Hide the lobby under the solid board so the mechanical shutters reveal only the game.
    lobby.style.opacity = String(1 - smooth(step(t, .20, .39)));
    if (door <= 0) {
      drawBoard(0, 0, h);
    } else {
      const topShift = -(center + 2) * door;
      const bottomShift = (h - center + 2) * door;
      const top = center + topShift, bottom = center + bottomShift;
      drawBoard(topShift, 0, top);
      drawBoard(bottomShift, bottom, h - bottom);
      g.globalAlpha = (1 - door) * .72;
      if (top > 0) line(g, [0, top - 1], [w, top - 1], '#c8f1ba', 2 * s);
      if (bottom < h) line(g, [0, bottom + 1], [w, bottom + 1], '#c8f1ba', 2 * s);
      g.globalAlpha = 1;
    }
  });
}
