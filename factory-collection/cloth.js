// Three/four physical wiping strokes reveal the real game under the live lobby.
export async function cloth({lobby, layer, signal}) {
  if (signal?.aborted) return;
  const property = CSS.supports('clip-path', 'polygon(0 0,100% 0,100% 100%)') ? 'clip-path' : '-webkit-clip-path';
  const formerClip = lobby.style.getPropertyValue(property);
  const formerPriority = lobby.style.getPropertyPriority(property);
  const effect = document.createElement('div');
  effect.className = 'hub-cloth-fx';
  effect.setAttribute('aria-hidden', 'true');
  effect.innerHTML = `
    <div class="hub-cloth-suds"><i></i><i></i><i></i><i></i><i></i><i></i><i></i></div>
    <div class="hub-cloth-rag">
      <svg viewBox="0 0 240 170" preserveAspectRatio="none" focusable="false">
        <defs>
          <linearGradient id="workshop-rag-face" x2=".82" y2="1">
            <stop stop-color="#fff5c8"/><stop offset=".58" stop-color="#eddd98"/><stop offset="1" stop-color="#b69856"/>
          </linearGradient>
          <linearGradient id="workshop-rag-edge" x2=".8" y2="1">
            <stop stop-color="#a88a4d"/><stop offset="1" stop-color="#6c5532"/>
          </linearGradient>
          <pattern id="workshop-rag-fiber" width="5" height="5" patternUnits="userSpaceOnUse">
            <path d="M0 2.5h5M2.5 0v5" stroke="#62451f" stroke-opacity=".22" stroke-width=".48"/>
          </pattern>
        </defs>
        <path d="M15 35C27 32 53 19 69 17l124 6c16 4 24 22 28 38l9 61c3 16-3 26-18 28l-172 8c-14 0-22-7-24-18L7 62c-2-15 1-23 8-27z" fill="#745938" stroke="#422f20" stroke-width="2"/>
        <path d="M17 124l19 13 177-7 12-16 5 14c1 13-7 20-18 22l-172 8c-16 1-23-7-24-18z" fill="url(#workshop-rag-edge)"/>
        <path d="M15 30c14-2 38-18 56-17l121 6c16 2 24 18 28 37l9 64c1 11-7 18-18 18l-174 8c-13 1-22-5-24-16L5 59C4 44 7 34 15 30z" fill="url(#workshop-rag-face)" stroke="#f6e6a0" stroke-width="2.5"/>
        <path d="M15 30c14-2 38-18 56-17l121 6c16 2 24 18 28 37l9 64c1 11-7 18-18 18l-174 8c-13 1-22-5-24-16L5 59C4 44 7 34 15 30z" fill="url(#workshop-rag-fiber)"/>
        <path d="M17 112c50 4 63-55 112-56 31-1 36 14 75 9M32 128c40 0 59-34 94-42 24-5 45 6 63 3" fill="none" stroke="#75552e" stroke-opacity=".25" stroke-width="4" stroke-linecap="round"/>
        <path d="M20 106c46 3 61-47 105-50 24-2 39 13 75 7M39 127c37-3 59-31 86-38" fill="none" stroke="#fff9d9" stroke-opacity=".56" stroke-width="3" stroke-linecap="round"/>
        <path d="M21 36c24-6 31-17 50-17l119 7c14 3 20 16 23 32l9 60c1 10-8 14-19 14l-166 7c-9 0-15-4-17-13l-8-68c-1-11 2-19 9-22z" fill="none" stroke="#90703e" stroke-opacity=".55" stroke-width="1.8" stroke-dasharray="3 2"/>
        <path d="M181 32l10 1c8 1 12 8 13 20l11 67-11 3-11-71c-1-5-3-8-7-8l-5 1z" fill="#4dafa9" fill-opacity=".55"/>
      </svg>
    </div>`;
  layer.append(effect);
  const rag = effect.querySelector('.hub-cloth-rag');
  const suds = effect.querySelector('.hub-cloth-suds');

  await new Promise(resolve => {
    const duration = 1340;
    const started = performance.now();
    let handle = 0, ended = false;
    function finish() {
      if (ended) return;
      ended = true;
      cancelAnimationFrame(handle);
      signal?.removeEventListener('abort', finish);
      if (formerClip) lobby.style.setProperty(property, formerClip, formerPriority);
      else lobby.style.removeProperty(property);
      effect.remove();
      resolve();
    }
    function draw(now) {
      if (signal?.aborted) return finish();
      const screen = effect.getBoundingClientRect();
      const w = screen.width, h = screen.height;
      const rect = lobby.getBoundingClientRect();
      if (!w || !h || !rect.width || !rect.height || now - started >= duration) return finish();
      const portrait = w < h * .95;
      const stripes = portrait ? 4 : 3;
      const stripeH = h / stripes;
      const phase = (now - started < 0 ? 0 : now - started) / duration * stripes;
      const stripe = Math.floor(phase);
      const t = phase - stripe;
      const forward = stripe % 2 === 0;
      const ragH = stripeH * 1.2;
      const ragW = Math.min(ragH * 1.57, w * .86);
      // Start and finish off-screen so the rag naturally moves down a row.
      const margin = ragW * .62;
      const ease = t * t * (3 - 2 * t);
      const position = (w + 2 * margin) * ease - margin;
      const x = forward ? position : w - position;
      const shift = t < .10 && stripe > 0 ? -(1 - t / .10) * stripeH * .34
        : t > .9 && stripe < stripes - 1 ? (t - .9) * stripeH * 6.6 : 0;
      const y = (stripe + .5) * stripeH + shift;
      const edge = Math.min(w, Math.max(0, x - (forward ? 1 : -1) * ragW * .09));
      const top = stripe * stripeH, bottom = top + stripeH;
      const points = forward
        ? [[edge,top],[w,top],[w,h],[0,h],[0,bottom],[edge,bottom]]
        : [[0,top],[edge,top],[edge,bottom],[w,bottom],[w,h],[0,h]];
      const poly = points.map(([px,py]) =>
        `${(px + screen.left - rect.left).toFixed(2)}px ${(py + screen.top - rect.top).toFixed(2)}px`).join(',');
      lobby.style.setProperty(property, 'polygon(' + poly + ')');
      rag.style.width = ragW + 'px';
      rag.style.height = ragH + 'px';
      rag.style.transform = `translate3d(${x - ragW / 2}px,${y - ragH / 2}px,0) rotate(${forward ? -7 : 7}deg) scaleX(${forward ? 1 : -1})`;
      const sprayW = Math.min(180, ragW * .57);
      suds.style.width = sprayW + 'px';
      suds.style.height = stripeH * .89 + 'px';
      suds.style.opacity = String(Math.min(1, t * 9, (1 - t) * 9) * .9);
      suds.style.transform = `translate3d(${x - sprayW / 2 - (forward ? 1 : -1) * ragW * .40}px,${y - stripeH * .44}px,0) scaleX(${forward ? 1 : -1})`;
      handle = requestAnimationFrame(draw);
    }
    signal?.addEventListener('abort', finish, {once:true});
    handle = requestAnimationFrame(draw);
  });
}
