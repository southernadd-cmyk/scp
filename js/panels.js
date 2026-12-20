// Story pictures, drawn in code as SVG: layered silhouettes in a cold palette, lamplight the only
// warm colour, with grain and a vignette. In high contrast they become white lines on black.
// Panels.svg(name, hc) returns markup for a 400 x 300 scene.
(function (root, factory) {
  if (typeof module === 'object' && module.exports) module.exports = factory();
  else root.Panels = factory();
})(typeof self !== 'undefined' ? self : this, function () {
  'use strict';

  const W = 400, H = 300;
  // A small repeatable random, so each picture is the same every time.
  function rng(seed) { let a = seed >>> 0; return () => { a = (a + 0x6d2b79f5) >>> 0; let t = a; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }
  const f = n => Math.round(n * 10) / 10;

  function kit(hc) {
    const out = [];
    // Roles: how each kind of shape is painted, in colour and in high contrast.
    const P = hc ? {
      far: 'fill="#000" stroke="#fff" stroke-width="1.5"', mid: 'fill="#000" stroke="#fff" stroke-width="2"',
      near: 'fill="#000" stroke="#fff" stroke-width="2.5"', snow: 'fill="#000" stroke="#fff" stroke-width="2"',
      dark: 'fill="#000" stroke="#fff" stroke-width="2"', warm: 'fill="#fff"', glow: 'fill="none"',
      line: 'fill="none" stroke="#fff" stroke-width="2"', fog: 'fill="none" stroke="#fff" stroke-width="1.5" stroke-dasharray="6 8"',
      bronze: 'fill="#000" stroke="#fff" stroke-width="3"', paper: 'fill="#000" stroke="#fff" stroke-width="1.5"',
    } : {
      far: 'fill="#3b4658"', mid: 'fill="#262f3d"', near: 'fill="#0b0f15"', snow: 'fill="#9aa6b6"',
      dark: 'fill="#06090d"', warm: 'fill="#ffb54d"', glow: 'fill="url(#glow)"',
      line: 'fill="none" stroke="#8a97a8" stroke-width="2"', fog: 'fill="#c8d0da" fill-opacity=".22" filter="url(#soft)"',
      bronze: 'fill="#8a6234" stroke="#c8934e" stroke-width="2"', paper: 'fill="#d8d2c2"',
    };
    const k = {
      hc, P, out,
      add(s) { out.push(s); return k; },
      path(role, d) { return k.add('<path ' + P[role] + ' d="' + d + '"/>'); },
      rect(role, x, y, w, h, extra = '') { return k.add('<rect ' + P[role] + ' x="' + f(x) + '" y="' + f(y) + '" width="' + f(w) + '" height="' + f(h) + '" ' + extra + '/>'); },
      circle(role, x, y, r) { return k.add('<circle ' + P[role] + ' cx="' + f(x) + '" cy="' + f(y) + '" r="' + f(r) + '"/>'); },
      sky(top, bottom) {
        if (hc) return k.rect('dark', -2, -2, W + 4, H + 4, 'stroke="none"');
        k.add('<defs><linearGradient id="sky" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="' + top + '"/><stop offset="1" stop-color="' + bottom + '"/></linearGradient></defs>');
        return k.add('<rect x="0" y="0" width="' + W + '" height="' + H + '" fill="url(#sky)"/>');
      },
      // A ragged ridge across the picture, filled down to the bottom.
      ridge(role, y, amp, seed, rough = 14) {
        const r = rng(seed); let d = 'M-5 ' + H + ' L-5 ' + f(y);
        let h = y;
        for (let x = 0; x <= W + 10; x += rough) { h = y - amp * (0.35 + 0.65 * Math.abs(Math.sin(x / 61 + seed) + 0.6 * Math.sin(x / 23 + seed * 2))) / 1.6 + (r() - 0.5) * amp * 0.3; d += ' L' + f(x) + ' ' + f(h); }
        return k.path(role, d + ' L' + (W + 10) + ' ' + H + ' Z');
      },
      // Gently rolling snow in the foreground.
      ground(role, y, seed) {
        let d = 'M-5 ' + H + ' L-5 ' + f(y);
        for (let x = 0; x <= W + 10; x += 20) d += ' L' + x + ' ' + f(y + 6 * Math.sin(x / 70 + seed));
        return k.path(role, d + ' L' + (W + 10) + ' ' + H + ' Z');
      },
      pine(role, x, base, h) {
        const w = h * 0.42; let d = '';
        for (let i = 0; i < 3; i++) { const top = base - h + i * h * 0.22, bot = base - h * 0.12 - (2 - i) * h * 0.2; d += 'M' + f(x) + ' ' + f(top) + ' L' + f(x - w * (0.5 + i * 0.25)) + ' ' + f(bot) + ' L' + f(x + w * (0.5 + i * 0.25)) + ' ' + f(bot) + ' Z '; }
        return k.path(role, d + 'M' + f(x - h * 0.03) + ' ' + f(base - h * 0.15) + ' h' + f(h * 0.06) + ' v' + f(h * 0.15) + ' h' + f(-h * 0.06) + ' Z');
      },
      forest(role, from, to, base, h, seed) { const r = rng(seed); for (let x = from; x < to; x += h * 0.32 + r() * h * 0.25) k.pine(role, x, base + r() * 4, h * (0.7 + r() * 0.5)); return k; },
      // A person, standing or walking: no face, only a shape. dir: 1 faces right, -1 left.
      figure(role, x, base, h, { stride = 0, stoop = 0, dir = 1 } = {}) {
        const hr = h * 0.075, sh = h * 0.2, top = base - h + hr * 2;
        const lean = stoop * h * 0.12 * dir;
        k.circle(role, x + lean * 1.4, base - h + hr + stoop * h * 0.04, hr);
        const coat = 'M' + f(x - sh / 2 + lean) + ' ' + f(top + h * 0.06) + ' Q' + f(x + lean) + ' ' + f(top) + ' ' + f(x + sh / 2 + lean) + ' ' + f(top + h * 0.06) +
          ' L' + f(x + sh * 0.62) + ' ' + f(base - h * 0.3) + ' L' + f(x - sh * 0.62) + ' ' + f(base - h * 0.3) + ' Z';
        k.path(role, coat);
        const s = stride * h * 0.14, lw = h * 0.05;
        k.path(role, 'M' + f(x - sh * 0.3) + ' ' + f(base - h * 0.31) + ' L' + f(x - sh * 0.3 - s - lw / 2) + ' ' + f(base) + ' l' + f(lw * 1.6) + ' 0 L' + f(x - sh * 0.05) + ' ' + f(base - h * 0.31) + ' Z');
        return k.path(role, 'M' + f(x + sh * 0.05) + ' ' + f(base - h * 0.31) + ' L' + f(x + sh * 0.3 + s - lw / 2) + ' ' + f(base) + ' l' + f(lw * 1.6) + ' 0 L' + f(x + sh * 0.3) + ' ' + f(base - h * 0.31) + ' Z');
      },
      glow(x, y, r) {
        if (hc) return k;
        k.add('<defs><radialGradient id="glow"><stop offset="0" stop-color="#ffb54d" stop-opacity=".55"/><stop offset="1" stop-color="#ffb54d" stop-opacity="0"/></radialGradient></defs>');
        return k.circle('glow', x, y, r);
      },
      fog(y, h, seed) {
        const r = rng(seed);
        for (let i = 0; i < 4; i++) {
          const yy = y + i * h / 4 + r() * 8;
          if (hc) k.path('fog', 'M-5 ' + f(yy) + ' Q100 ' + f(yy - 8) + ' 200 ' + f(yy) + ' T405 ' + f(yy));
          else k.add('<ellipse ' + P.fog + ' cx="' + f(60 + r() * 280) + '" cy="' + f(yy) + '" rx="' + f(180 + r() * 120) + '" ry="' + f(h / 4 + 6) + '"/>');
        }
        return k;
      },
      done() {
        if (!hc) {
          // Grain and a vignette over everything.
          out.unshift('<defs><filter id="soft"><feGaussianBlur stdDeviation="6"/></filter><filter id="grain"><feTurbulence type="fractalNoise" baseFrequency=".9" numOctaves="2" seed="3"/><feColorMatrix values="0 0 0 0 .5  0 0 0 0 .5  0 0 0 0 .5  0 0 0 .18 0"/></filter>' +
            '<radialGradient id="vig" cx=".5" cy=".5" r=".72"><stop offset=".55" stop-color="#000" stop-opacity="0"/><stop offset="1" stop-color="#000" stop-opacity=".7"/></radialGradient></defs>');
          out.push('<rect width="' + W + '" height="' + H + '" filter="url(#grain)"/><rect width="' + W + '" height="' + H + '" fill="url(#vig)"/>');
        }
        return '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ' + W + ' ' + H + '" preserveAspectRatio="xMidYMid slice" aria-hidden="true" focusable="false">' + out.join('') + '</svg>';
      },
    };
    return k;
  }

  // A building with a pitched roof; lit lists which windows glow.
  function building(k, x, base, w, h, { roof = 0.25, rows = 2, cols = 4, lit = [] } = {}) {
    k.rect('near', x, base - h, w, h);
    k.path('near', 'M' + f(x - 4) + ' ' + f(base - h) + ' L' + f(x + w / 2) + ' ' + f(base - h - h * roof) + ' L' + f(x + w + 4) + ' ' + f(base - h) + ' Z');
    const ww = w / (cols * 2 + 1), wh = h / (rows * 2.4 + 1);
    for (let r = 0; r < rows; r++) for (let c = 0; c < cols; c++) {
      const on = lit.includes(r * cols + c);
      const wx = x + ww * (1 + c * 2), wy = base - h + wh * (1 + r * 2.4);
      if (on) k.glow(wx + ww / 2, wy + wh / 2, ww * 5);
      k.rect(on ? 'warm' : (k.hc ? 'dark' : 'mid'), wx, wy, ww, wh);
    }
  }

  const SCENES = {
    dusk(k) {
      k.sky('#1b2433', '#6b5a63');
      k.ridge('far', 120, 70, 3).ridge('mid', 170, 45, 9);
      k.ground('snow', 222, 1);
      k.forest('near', -10, 120, 232, 60, 4);
      building(k, 170, 226, 120, 58, { cols: 5, lit: [7] });
      k.rect('near', 250, 128, 18, 70);   // the tower
      k.path('near', 'M246 128 L259 108 L272 128 Z');
      k.forest('near', 310, 410, 236, 70, 8);
      k.ground('snow', 262, 3);
    },
    signal(k) {
      k.sky('#10151d', '#141b25');
      // A window onto the snowy night.
      k.rect(k.hc ? 'line' : 'mid', 40, 40, 130, 110);
      if (!k.hc) k.rect('far', 44, 44, 122, 102);
      k.path('snow', 'M44 120 L70 104 L96 116 L124 98 L166 114 L166 146 L44 146 Z');
      k.path('line', 'M105 40 V150 M40 95 H170');
      k.rect('dark', 0, 210, W, 90);                 // the desk
      k.rect(k.hc ? 'line' : 'mid', 230, 120, 120, 80);  // the screen
      if (!k.hc) k.glow(290, 160, 70);
      k.path(k.hc ? 'line' : 'line', 'M240 160 H340');
      if (!k.hc) k.add('<path d="M240 160 H340" stroke="#ffb54d" stroke-width="2.5" fill="none"/>');
      k.rect('warm', 334, 186, 8, 6);
      k.figure('near', 165, 300, 160, { stoop: 0.5, dir: 1 });
      k.path('dark', 'M190 205 q6 -16 22 -12 l8 14 Z');   // the handset
    },
    archive(k) {
      k.sky('#0d1117', '#151b24');
      const r = rng(5);
      for (const [x, w, top] of [[10, 70, 30], [300, 90, 30], [95, 50, 70], [245, 50, 70], [155, 30, 100], [215, 30, 100]]) {
        k.rect('mid', x, top, w, H - top);
        for (let y = top + 12; y < H; y += 26) for (let i = x + 4; i < x + w - 6; i += 6 + r() * 6) k.rect(k.hc ? 'line' : 'far', i, y, 4, 18 + r() * 4);
      }
      k.path('line', 'M200 0 V60');
      k.glow(200, 70, 90);
      k.path('warm', 'M188 70 L212 70 L204 60 L196 60 Z');
      k.figure('near', 200, 280, 120, {});
      k.rect('paper', 214, 200, 18, 24);
    },
    bell(k) {
      k.sky('#07090c', '#141a22');
      k.path('mid', 'M0 0 H400 V300 H330 V120 Q200 20 70 120 V300 H0 Z');   // the vault
      k.rect('dark', 120, 40, 160, 10);                                    // the beam
      k.path('line', 'M200 50 V72');
      for (let i = 1; i <= 3; i++) k.add('<ellipse cx="200" cy="140" rx="' + (90 + i * 34) + '" ry="' + (60 + i * 26) + '" fill="none" stroke="' + (k.hc ? '#fff' : '#8a97a8') + '" stroke-opacity="' + (k.hc ? 1 : 0.35 - i * 0.08) + '" stroke-width="1.5" stroke-dasharray="' + (k.hc ? '3 7' : '0') + '"/>');
      k.path('bronze', 'M184 72 Q200 64 216 72 Q222 118 236 160 Q248 186 262 196 L138 196 Q152 186 164 160 Q178 118 184 72 Z');
      k.add('<ellipse cx="200" cy="196" rx="62" ry="10" ' + (k.hc ? 'fill="#000" stroke="#fff" stroke-width="2"' : 'fill="#06090d"') + '/>');
      k.rect('near', 0, 270, W, 30);
    },
    quiet(k) {
      k.sky('#2a3240', '#59626f');
      k.ridge('far', 80, 50, 12, 10).fog(60, 60, 2);
      k.ridge('mid', 130, 60, 15).fog(115, 70, 4);
      k.path('near', 'M-5 300 L-5 160 L40 170 L90 210 L140 250 L170 300 Z');
      k.path('near', 'M405 300 L405 150 L360 165 L310 205 L260 250 L230 300 Z');
      k.forest('near', -10, 110, 270, 40, 3).forest('near', 290, 410, 262, 40, 6);
      k.glow(200, 286, 26);
      k.circle('warm', 200, 286, 3);
    },
    hushed(k) {
      k.sky('#3a4250', '#7b848f');
      k.ridge('far', 130, 30, 21).fog(100, 90, 9);
      k.ground('snow', 200, 2);
      const people = [[350, 290, 120], [290, 270, 96], [240, 254, 78], [198, 241, 62], [165, 231, 50], [138, 224, 40], [116, 218, 32], [98, 213, 26]];
      people.forEach(([x, b, h], i) => k.figure(i < 3 ? 'near' : i < 6 ? 'mid' : 'far', x, b, h, { stride: i % 2 ? 1 : -1, stoop: 1, dir: -1 }));
      k.fog(190, 40, 11);
    },
    clapper(k) {
      k.sky('#0c1016', '#141a22');
      k.path('line', 'M200 0 V40');
      k.glow(200, 130, 150);
      k.path('warm', 'M176 50 L224 50 L212 38 L188 38 Z');
      k.rect('dark', 0, 190, W, 110);                // the table
      k.path('mid', 'M110 190 L130 160 L290 160 L310 190 Z');   // the open box
      k.rect('mid', 110, 190, 200, 34);
      k.path('bronze', 'M140 172 Q150 166 160 170 L262 174 Q280 170 290 176 Q280 184 262 180 L160 178 Q150 182 140 176 Z');
      k.circle('bronze', 284, 176, 9);
    },
    command(k) {
      k.sky('#10151d', '#18202b');
      k.rect(k.hc ? 'line' : 'mid', 260, 30, 110, 90);
      if (!k.hc) k.rect('far', 264, 34, 102, 82);
      k.path('snow', 'M264 100 L290 88 L320 98 L366 84 L366 116 L264 116 Z');
      k.path('line', 'M200 0 V30');
      k.glow(200, 160, 130);
      k.path('warm', 'M184 40 L216 40 L208 30 L192 30 Z');
      k.path('paper', 'M60 200 L340 200 L380 270 L20 270 Z');   // the map on the table
      k.path('line', 'M90 230 Q150 210 190 236 T320 226 M120 262 Q200 250 260 258');
      k.add('<path d="M210 264 Q190 240 214 222 T236 204" fill="none" stroke="' + (k.hc ? '#fff' : '#b5531f') + '" stroke-width="3" stroke-dasharray="6 5"/>');
      k.rect('dark', 20, 270, 360, 30);
      k.figure('near', 110, 300, 190, { stoop: 0.4, dir: 1 });
    },
    route(k) {
      k.sky('#141a22', '#141a22');
      k.path('paper', 'M70 20 L330 20 L330 280 L70 280 Z');
      const ink = k.hc ? '#fff' : '#3d4652';
      k.add('<path d="M100 40 Q130 120 110 200 T130 270 M300 40 Q270 120 290 200 T280 270" fill="none" stroke="' + ink + '" stroke-width="2"/>');
      for (const [x, y] of [[150, 90], [240, 120], [170, 180], [250, 210]]) k.add('<path d="M' + (x - 10) + ' ' + (y + 6) + ' l10 -14 l10 14 Z" fill="none" stroke="' + ink + '" stroke-width="1.5"/>');
      k.add('<path d="M200 252 Q170 200 210 160 T200 58" fill="none" stroke="' + (k.hc ? '#fff' : '#b5531f') + '" stroke-width="3" stroke-dasharray="7 6"/>');
      k.path('bronze', 'M193 56 Q200 40 207 56 L211 66 L189 66 Z');   // the bell: the Undercroft
      k.circle('warm', 200, 258, 7);                                  // Lanternhold
    },
    day(k) {
      k.sky('#1b2433', '#3b4658');
      k.ground('snow', 230, 4);
      k.add('<path d="M60 230 A140 140 0 0 1 340 230" fill="none" stroke="' + (k.hc ? '#fff' : '#8a97a8') + '" stroke-width="2" stroke-dasharray="4 6"/>');
      k.circle('warm', 112, 136, 14);
      const cx = 200, cy = 200;
      for (let i = 0; i < 8; i++) {
        const a = i * Math.PI / 4, long = i % 2 === 0 ? 62 : 38;
        k.path(i === 0 ? 'warm' : 'dark', 'M' + f(cx + Math.sin(a) * long) + ' ' + f(cy - Math.cos(a) * long * 0.55) + ' L' + f(cx + Math.sin(a + 0.25) * 12) + ' ' + f(cy - Math.cos(a + 0.25) * 7) + ' L' + f(cx + Math.sin(a - 0.25) * 12) + ' ' + f(cy - Math.cos(a - 0.25) * 7) + ' Z');
      }
      k.figure('near', 200, 214, 46, {});
    },
  };

  function svg(name, hc) {
    const scene = SCENES[name];
    if (!scene) throw new Error('No panel called ' + name);
    const k = kit(!!hc);
    scene(k);
    return k.done();
  }

  return { svg, names: Object.keys(SCENES) };
});
