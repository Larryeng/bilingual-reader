/* 液態玻璃：用位移貼圖讓元素邊緣折射背後的內容（Chromium），其他瀏覽器退回霧面玻璃。
   指標的位置就是光源，邊緣高光與內部反光會跟著走。 */
(function () {
  const NS = 'http://www.w3.org/2000/svg';
  const defs = document.getElementById('lenses');
  const refracts = /Chrome\/\d/.test(navigator.userAgent) && CSS.supports('backdrop-filter', 'url(#x)');
  const calm = matchMedia('(prefers-reduced-motion: reduce)');
  let uid = 0;
  const all = new Set();

  function lensMap(w, h, r, bezel, mag) {
    const k = w * h > 160000 ? 0.4 : w * h > 40000 ? 0.6 : 1;
    const W = Math.max(2, Math.round(w * k)), H = Math.max(2, Math.round(h * k));
    const c = document.createElement('canvas'); c.width = W; c.height = H;
    const g = c.getContext('2d'), im = g.createImageData(W, H), D = im.data;
    const cx = w / 2, cy = h / 2, ax = cx - r, ay = cy - r;
    for (let y = 0, i = 0; y < H; y++) for (let x = 0; x < W; x++, i += 4) {
      const px = (x + 0.5) / k - cx, py = (y + 0.5) / k - cy;
      const qx = Math.abs(px) - ax, qy = Math.abs(py) - ay, sx = px < 0 ? -1 : 1, sy = py < 0 ? -1 : 1;
      const o = Math.hypot(Math.max(qx, 0), Math.max(qy, 0)), d = r - (o + Math.min(Math.max(qx, qy), 0));
      let nx = 0, ny = 0;
      if (qx > 0 && qy > 0) { nx = qx / o * sx; ny = qy / o * sy; } else if (qx > qy) nx = sx; else ny = sy;
      let dx = 0, dy = 0;
      if (d > 0) {
        const t = Math.max(0, 1 - d / bezel), e = 1 - Math.sqrt(1 - t * t);
        dx = -nx * e - mag * px / cx; dy = -ny * e - mag * py / cy;
      }
      D[i] = 128 + 127 * Math.max(-1, Math.min(1, dx));
      D[i + 1] = 128 + 127 * Math.max(-1, Math.min(1, dy));
      D[i + 2] = 128; D[i + 3] = 255;
    }
    g.putImageData(im, 0, 0);
    return c.toDataURL();
  }

  function lens(el, { bezel = 18, power = 46, mag = 0, prism = 0 } = {}) {
    if (!refracts) return;
    let filter = null, last = '', timer = 0;
    const make = () => {
      const w = el.offsetWidth, h = el.offsetHeight;
      if (w < 8 || h < 8) return;
      const r = Math.min(parseFloat(getComputedStyle(el).borderTopLeftRadius) || 0, w / 2, h / 2), key = w + 'x' + h + 'r' + r;
      if (key === last) return;
      last = key;
      const id = 'lens' + ++uid, f = document.createElementNS(NS, 'filter');
      const set = (n, a) => { for (const k in a) n.setAttribute(k, a[k]); return n; };
      set(f, { id, x: 0, y: 0, width: w, height: h, filterUnits: 'userSpaceOnUse', primitiveUnits: 'userSpaceOnUse', 'color-interpolation-filters': 'sRGB' });
      const fe = (n, a) => set(document.createElementNS(NS, n), a);
      const bend = (scale, result) => fe('feDisplacementMap', { in: 'SourceGraphic', in2: 'm', scale, xChannelSelector: 'R', yChannelSelector: 'G', result });
      f.append(fe('feImage', { href: lensMap(w, h, r, Math.min(bezel, h / 2), mag), x: 0, y: 0, width: w, height: h, preserveAspectRatio: 'none', result: 'm' }));
      if (prism) { // 紅綠藍折射率略有不同，邊緣就有色散
        const only = (inn, ch, result) => fe('feColorMatrix', { in: inn, values: [0, 1, 2].map(k => k === ch ? [0, 1, 2, 3, 4].map(j => +(j === k)).join(' ') : '0 0 0 0 0').join(' ') + ' 0 0 0 1 0', result });
        f.append(bend(power * (1 + prism), 'a'), only('a', 0, 'R'), bend(power, 'b'), only('b', 1, 'G'), bend(power * (1 - prism), 'c'), only('c', 2, 'B'),
          fe('feBlend', { in: 'R', in2: 'G', mode: 'screen', result: 'rg' }), fe('feBlend', { in: 'rg', in2: 'B', mode: 'screen' }));
      } else f.append(bend(power));
      defs.append(f);
      el.style.setProperty('--lens', `url(#${id})`);
      el.classList.add('lensed');
      const old = filter; filter = f;
      if (old) setTimeout(() => old.remove(), 60);
    };
    const ro = new ResizeObserver(() => { clearTimeout(timer); timer = setTimeout(make, last ? 110 : 0); });
    ro.observe(el);
  }

  /* 光源跟著指標 */
  let mx = innerWidth * 0.3, my = 0, queued = false;
  function shine() {
    queued = false;
    for (const el of all) {
      if (el.hidden || !el.isConnected) continue;
      const b = el.getBoundingClientRect();
      if (!b.width) continue;
      const dx = Math.max(b.left - mx, 0, mx - b.right), dy = Math.max(b.top - my, 0, my - b.bottom);
      if (dx * dx + dy * dy > 40000) { // 光照不到的玻璃不必重畫
        if (el._lit !== false) { el._lit = false; el.style.setProperty('--mx', '-999px'); el.style.setProperty('--my', '-999px'); }
        continue;
      }
      el._lit = true;
      el.style.setProperty('--mx', (mx - b.left).toFixed(0) + 'px');
      el.style.setProperty('--my', (my - b.top).toFixed(0) + 'px');
    }
  }
  const ask = () => { if (!queued) { queued = true; requestAnimationFrame(shine); } };
  addEventListener('pointermove', e => { mx = e.clientX; my = e.clientY; ask(); }, { passive: true });
  addEventListener('resize', ask);

  function glass(el, opt) { all.add(el); if (opt !== false) lens(el, opt); ask(); return el; }

  /* 分段切換：一滴玻璃在選項之間滑動，速度越快拉得越長 */
  function drop(group, thumb) {
    let x = 0, v = 0, to = 0, raf = 0, ready = false;
    const paint = () => {
      const s = Math.min(Math.abs(v) / 2600, 0.34);
      thumb.style.transform = `translate3d(${x.toFixed(2)}px,0,0) scale(${(1 + s).toFixed(4)},${(1 - s * 0.55).toFixed(4)})`;
    };
    let t0 = 0;
    const step = t => {
      const dt = Math.min((t - t0) / 1000 || 0.016, 0.032); t0 = t;
      for (let i = 0; i < 4; i++) { v += ((to - x) * 340 - v * 25) * dt / 4; x += v * dt / 4; }
      if (Math.abs(to - x) < 0.2 && Math.abs(v) < 4) { x = to; v = 0; raf = 0; paint(); return; }
      paint(); raf = requestAnimationFrame(step);
    };
    const move = () => {
      const on = group.querySelector('[aria-checked=true],[aria-selected=true]');
      if (!on || !on.offsetWidth) return;
      thumb.style.width = on.offsetWidth + 'px';
      to = on.offsetLeft;
      if (!ready || calm.matches) { ready = true; x = to; v = 0; paint(); return; }
      if (!raf) { t0 = performance.now(); raf = requestAnimationFrame(step); }
    };
    new ResizeObserver(() => { ready = false; move(); }).observe(group);
    move();
    return move;
  }

  window.Glass = { glass, drop, ask, refracts };
})();
