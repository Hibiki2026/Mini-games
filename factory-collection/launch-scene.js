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

const marbleRoute = [
  [0, -45, 54], [.08, 69, 67], [.17, 147, 96], [.28, 233, 181],
  [.34, 273, 207], [.38, 294, 214], [.52, 324, 214], [.63, 388, 208],
  [.74, 463, 205], [.79, 500, 204]
];

function marblePoint(t) {
  for (let i = 1; i < marbleRoute.length; i++) {
    const [end, x, y] = marbleRoute[i];
    const [start, px, py] = marbleRoute[i - 1];
    if (t <= end) {
      const u = step(t, start, end);
      return [mix(px, x, u), mix(py, y, u)];
    }
  }
  return marbleRoute.at(-1).slice(1);
}

export function pitagoraMarble(options) {
  return playScene(options, 1480, (g, { t, w, h, lobby }) => {
    const s = Math.min(w / 584, h / 337, 2.15);
    const x0 = (w - s * 567) / 2, y0 = (h - s * 320) / 2;
    const intro = ease(step(t, 0, .15));
    const open = ease(step(t, .76, 1));
    const bg = g.createLinearGradient(0, 0, w * .4, h);
    bg.addColorStop(0, '#28433e');
    bg.addColorStop(1, '#172c2d');
    g.globalAlpha = intro;
    g.fillStyle = bg; g.fillRect(0, 0, w, h);
    g.save(); g.translate(x0, y0); g.scale(s, s);
    for (let y = -250; y <= 680; y += 42) line(g, [-530, y], [1050, y], '#e8e4b00f');
    for (let x = -530; x <= 1050; x += 42) line(g, [x, -250], [x, 680], '#e8e4b00f');

    const track = [[-280, 70], [50, 79], [112, 92], [159, 118], [244, 200], [281, 226], [332, 226], [400, 221], [462, 220], [502, 220]];
    for (const y of [90, 236]) {
      const x = y === 90 ? 83 : 307;
      rounded(g, x - 8, y, 16, 55, 4); g.fillStyle = '#54675a'; g.fill();
      line(g, [x - 13, y + 54], [x + 13, y + 54], '#e6b97577', 3);
    }
    for (const [width, color, offset] of [[19, '#111f21', 8], [14, '#985f3b', 3], [6, '#e0a767', -3], [1.5, '#f8dca2', -6]]) {
      g.beginPath(); g.moveTo(track[0][0], track[0][1] + offset);
      for (const [x, y] of track.slice(1)) g.lineTo(x, y + offset);
      g.lineWidth = width; g.strokeStyle = color; g.lineJoin = 'round'; g.lineCap = 'round'; g.stroke();
    }

    const gate = step(t, .61, .79);
    const gateGlow = g.createRadialGradient(503, 204, 3, 503, 204, 51);
    gateGlow.addColorStop(0, '#97e3cfaa'); gateGlow.addColorStop(1, '#97e3cf00');
    g.globalAlpha = intro * (.22 + .78 * gate);
    disk(g, 503, 204, 51, gateGlow);
    g.globalAlpha = intro;
    g.beginPath(); g.ellipse(503, 204, 10 + gate * 7, 27 + gate * 4, 0, 0, TAU);
    g.fillStyle = gate > .3 ? '#163e3f' : '#293130'; g.fill();
    g.lineWidth = 4; g.strokeStyle = gate > .3 ? '#98dbc9' : '#926748'; g.stroke();
    line(g, [478, 224], [498, 224], '#efce8ea9', 3);

    for (let i = 0; i < 5; i++) {
      const trip = step(t, .375 + i * .043, .468 + i * .043);
      g.save();
      g.translate(307 + i * 27, 224 - i * 1.4);
      g.rotate(ease(trip) * 1.26);
      rounded(g, -5, -29, 10, 29, 2);
      g.fillStyle = trip > .25 ? '#f4ba6d' : ['#dfbb8c','#c48764','#a6c5ad'][i % 3]; g.fill();
      g.strokeStyle = '#172822'; g.lineWidth = 1; g.stroke();
      line(g, [-2, -22], [2, -22], '#735349', 2);
      line(g, [-2, -6], [2, -6], '#735349', 2);
      g.restore();
    }

    const [x, y] = marblePoint(t);
    const ballA = 1 - step(t, .744, .788);
    if (ballA > 0) {
      g.globalAlpha = ballA * intro;
      const glass = g.createRadialGradient(x - 5, y - 5, 1, x, y, 13);
      glass.addColorStop(0, '#e8fff5'); glass.addColorStop(.36, '#6cd4c4'); glass.addColorStop(1, '#265058');
      disk(g, x, y, 12, glass);
      g.save(); g.translate(x, y); g.rotate(x / 11); g.beginPath();
      g.ellipse(0, 0, 8, 3, 0, -.6, 3.0);
      g.strokeStyle = '#f7e49a9c'; g.lineWidth = 2.1; g.stroke();
      g.restore();
    }
    g.restore();
    lobby.style.opacity = String(1 - smooth(step(t, .72, .85)));
    if (open > 0) {
      const px = x0 + 503 * s, py = y0 + 204 * s;
      const r = mix(9 * s, Math.hypot(Math.max(px, w-px), Math.max(py, h-py)) + 35, open);
      g.globalAlpha = 1;
      g.globalCompositeOperation = 'destination-out';
      disk(g, px, py, r, '#000');
      g.globalCompositeOperation = 'source-over';
      g.globalAlpha = (1 - open) * .68;
      g.beginPath(); g.arc(px, py, r, 0, TAU); g.strokeStyle = '#adf2d7'; g.lineWidth = 2 * s; g.stroke();
    }
    g.globalAlpha = 1;
  });
}
