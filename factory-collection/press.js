const art = `
  <div class="hub-press-frame" aria-hidden="true">
    <div class="hub-press-travel">
      <div class="hub-press-backplate"></div>
      <div class="hub-press-column hub-press-column-left"></div>
      <div class="hub-press-column hub-press-column-right"></div>
      <div class="hub-press-cylinder"><i></i></div>
      <div class="hub-press-head">
        <div class="hub-press-accent"></div>
        <div class="hub-press-brand"><small>WORKSHOP / 03</small><strong>GASHAN!</strong></div>
        <div class="hub-press-gauge"></div>
        <span class="hub-press-bolt"></span><span class="hub-press-bolt"></span>
        <span class="hub-press-bolt"></span><span class="hub-press-bolt"></span>
        <div class="hub-press-lip"></div>
      </div>
    </div>
    <div class="hub-press-struck"></div>
    <div class="hub-press-sparks"></div>
  </div>`;

export async function press({ lobby, layer, signal }) {
  if (signal?.aborted) return;
  const template = document.createElement('template');
  template.innerHTML = art.trim();
  const frame = template.content.firstElementChild;
  const travel = frame.querySelector('.hub-press-travel');
  const struck = frame.querySelector('.hub-press-struck');
  const sparks = frame.querySelector('.hub-press-sparks');
  const originalVisibility = lobby.style.visibility;
  const active = [];
  layer.append(frame);

  const reg = (element, frames, options) => {
    const animation = element.animate(frames, {fill:'both', ...options});
    active.push(animation);
    return animation.finished.catch(() => {});
  };
  const cancel = () => {
    for (const animation of active) animation.cancel();
  };
  signal?.addEventListener('abort', cancel, {once:true});
  const rest = 'translate3d(0,-104%,0)';
  const reached = 'translate3d(0,-1.1%,0)';
  const aboveFloor = Math.max(0, document.documentElement.clientHeight - lobby.getBoundingClientRect().top);
  const origin = 'center ' + aboveFloor + 'px';
  try {
    await Promise.all([
      reg(travel, [
        {offset:0, transform:rest, easing:'cubic-bezier(.48,.03,.91,.42)'},
        {offset:.53, transform:'translate3d(0,-48%,0)', easing:'cubic-bezier(.42,.01,.88,.32)'},
        {offset:.94, transform:'translate3d(0,0%,0)', easing:'ease-out'},
        {offset:1, transform:reached}
      ], {duration:1030}),
      reg(lobby, [
        {offset:0, transformOrigin:origin, transform:'scaleY(1)'},
        {offset:.50, transformOrigin:origin, transform:'scaleY(1)'},
        {offset:.70, transformOrigin:origin, transform:'scaleY(.66)'},
        {offset:.92, transformOrigin:origin, transform:'scaleY(.16)'},
        {offset:1, transformOrigin:origin, transform:'scaleY(.027)'}
      ], {duration:1030})
    ]);
    if (signal?.aborted) return;
    lobby.style.visibility = 'hidden';

    for (let i = 0; i < 10; i++) {
      const fleck = document.createElement('i');
      const x = i * 10 + 5;
      const dx = (i < 5 ? -1 : 1) * (13 + ((i * 29) % 82));
      const dy = -35 - ((i * 21) % 72);
      fleck.style.left = x + '%';
      sparks.append(fleck);
      reg(fleck, [
        {opacity:0, transform:'translate(0,0) scale(.6)'},
        {offset:.12, opacity:.9, transform:'translate(0,-2px) scale(1)'},
        {opacity:0, transform:`translate(${dx}px,${dy}px) rotate(${dx}deg) scale(.3)`}
      ], {duration:800, delay:(i % 4)*34, easing:'ease-out'});
    }
    reg(struck, [
      {opacity:0, transform:'scale(.5,1)'}, {offset:.18, opacity:.95, transform:'scale(1,3)'},
      {opacity:0, transform:'scaleX(1.07)'}
    ], {duration:800, easing:'ease-out'});
    await reg(travel, [
      {offset:0, transform:reached, easing:'ease-in-out'},
      {offset:.07, transform:'translate3d(0,-.3%,0)', easing:'ease-out'},
      {offset:.24, transform:reached, easing:'cubic-bezier(.62,.02,.86,.63)'},
      {offset:1, transform:rest}
    ], {duration:1260});
  } finally {
    signal?.removeEventListener('abort', cancel);
    cancel();
    frame.remove();
    lobby.style.visibility = originalVisibility;
  }
}
