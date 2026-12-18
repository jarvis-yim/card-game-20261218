// All artwork is drawn with Canvas paths at runtime — no image assets.

export function roundRect(ctx, x, y, w, h, r) {
  const rr = Math.min(r, w / 2, h / 2);
  ctx.beginPath();
  ctx.moveTo(x + rr, y);
  ctx.arcTo(x + w, y, x + w, y + h, rr);
  ctx.arcTo(x + w, y + h, x, y + h, rr);
  ctx.arcTo(x, y + h, x, y, rr);
  ctx.arcTo(x, y, x + w, y, rr);
  ctx.closePath();
}

export function drawBackground(ctx, W, H, t, battleIndex) {
  const palettes = [
    ['#1b1030', '#3a1c4d', '#120a24'],
    ['#0d1f1a', '#1d4034', '#08140f'],
    ['#22103a', '#46206b', '#150a26'],
    ['#101a33', '#24365e', '#0a1020'],
    ['#2b0d0d', '#571f16', '#180707'],
  ];
  const [top, mid, bot] = palettes[Math.min(battleIndex, palettes.length - 1)];
  const g = ctx.createLinearGradient(0, 0, 0, H);
  g.addColorStop(0, top);
  g.addColorStop(0.55, mid);
  g.addColorStop(1, bot);
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, W, H);

  // Moon with a soft halo.
  const mx = W * 0.82, my = H * 0.16;
  const halo = ctx.createRadialGradient(mx, my, 10, mx, my, 150);
  halo.addColorStop(0, 'rgba(255,236,190,0.35)');
  halo.addColorStop(1, 'rgba(255,236,190,0)');
  ctx.fillStyle = halo;
  ctx.fillRect(mx - 160, my - 160, 320, 320);
  ctx.fillStyle = '#f7e7bd';
  ctx.beginPath(); ctx.arc(mx, my, 38, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = 'rgba(210,185,140,0.5)';
  ctx.beginPath(); ctx.arc(mx - 12, my - 6, 7, 0, Math.PI * 2); ctx.fill();
  ctx.beginPath(); ctx.arc(mx + 14, my + 12, 5, 0, Math.PI * 2); ctx.fill();

  // Stars (deterministic pseudo-random positions).
  ctx.fillStyle = 'rgba(255,255,255,0.75)';
  for (let i = 0; i < 90; i++) {
    const sx = ((i * 173.3) % W);
    const sy = ((i * 97.7) % (H * 0.55));
    const tw = 0.4 + 0.6 * Math.abs(Math.sin(t * 0.001 + i * 1.7));
    ctx.globalAlpha = tw * 0.8;
    ctx.fillRect(sx, sy, 2, 2);
  }
  ctx.globalAlpha = 1;

  // Layered hills / ruined arches silhouette.
  ctx.fillStyle = 'rgba(0,0,0,0.28)';
  ctx.beginPath();
  ctx.moveTo(0, H * 0.66);
  for (let x = 0; x <= W; x += 40) {
    ctx.lineTo(x, H * 0.66 - Math.sin(x * 0.006 + 2) * 34 - Math.sin(x * 0.017) * 12);
  }
  ctx.lineTo(W, H); ctx.lineTo(0, H); ctx.closePath(); ctx.fill();

  ctx.strokeStyle = 'rgba(0,0,0,0.35)';
  ctx.lineWidth = 16;
  for (const ax of [W * 0.08, W * 0.5, W * 0.94]) {
    ctx.beginPath();
    ctx.moveTo(ax - 55, H * 0.72);
    ctx.lineTo(ax - 55, H * 0.44);
    ctx.quadraticCurveTo(ax, H * 0.34, ax + 55, H * 0.44);
    ctx.lineTo(ax + 55, H * 0.72);
    ctx.stroke();
  }

  // Ground arena ellipse.
  const ground = ctx.createRadialGradient(W / 2, H * 0.78, 60, W / 2, H * 0.78, W * 0.55);
  ground.addColorStop(0, 'rgba(255,180,90,0.16)');
  ground.addColorStop(1, 'rgba(0,0,0,0)');
  ctx.fillStyle = ground;
  ctx.beginPath();
  ctx.ellipse(W / 2, H * 0.78, W * 0.55, H * 0.2, 0, 0, Math.PI * 2);
  ctx.fill();

  // Drifting embers.
  for (let i = 0; i < 36; i++) {
    const speed = 12 + (i % 5) * 5;
    const ex = ((i * 211.7 + t * 0.012 * (1 + (i % 3))) % (W + 40)) - 20;
    const ey = H - ((i * 131.3 + t * 0.001 * speed * 10) % (H * 0.85));
    const r = 1.4 + (i % 3);
    ctx.fillStyle = i % 4 === 0 ? 'rgba(255,210,120,0.9)' : 'rgba(255,140,60,0.75)';
    ctx.beginPath(); ctx.arc(ex, ey, r, 0, Math.PI * 2); ctx.fill();
  }
}

function eyes(ctx, x, y, gap, r, color) {
  ctx.fillStyle = color;
  ctx.beginPath(); ctx.arc(x - gap, y, r, 0, Math.PI * 2); ctx.fill();
  ctx.beginPath(); ctx.arc(x + gap, y, r, 0, Math.PI * 2); ctx.fill();
}

export function drawHero(ctx, x, y, scale, t, flash) {
  const bob = Math.sin(t * 0.003) * 4;
  ctx.save();
  ctx.translate(x, y + bob);
  ctx.scale(scale, scale);
  // Shadow
  ctx.fillStyle = 'rgba(0,0,0,0.35)';
  ctx.beginPath(); ctx.ellipse(0, 108 - bob, 62, 14, 0, 0, Math.PI * 2); ctx.fill();
  // Cloak
  const cloak = ctx.createLinearGradient(0, -70, 0, 110);
  cloak.addColorStop(0, flash ? '#ffffff' : '#7a2e4f');
  cloak.addColorStop(1, flash ? '#ffd9d9' : '#43182e');
  ctx.fillStyle = cloak;
  ctx.beginPath();
  ctx.moveTo(-16, -58);
  ctx.quadraticCurveTo(-58, 10, -48, 104);
  ctx.quadraticCurveTo(0, 88, 48, 104);
  ctx.quadraticCurveTo(58, 10, 16, -58);
  ctx.quadraticCurveTo(0, -70, -16, -58);
  ctx.closePath(); ctx.fill();
  // Torso armour
  ctx.fillStyle = flash ? '#fff' : '#c8ccd8';
  roundRect(ctx, -24, -34, 48, 58, 12); ctx.fill();
  ctx.fillStyle = flash ? '#ffe' : '#8f96ab';
  roundRect(ctx, -24, -6, 48, 10, 5); ctx.fill();
  // Ember core
  const pulse = 0.75 + 0.25 * Math.sin(t * 0.006);
  ctx.fillStyle = `rgba(255,${Math.floor(140 + 60 * pulse)},60,1)`;
  ctx.beginPath(); ctx.arc(0, -14, 8 * pulse + 3, 0, Math.PI * 2); ctx.fill();
  // Head + hood
  ctx.fillStyle = flash ? '#fff' : '#5d2340';
  ctx.beginPath(); ctx.arc(0, -62, 30, Math.PI * 0.95, Math.PI * 2.05); ctx.fill();
  ctx.fillStyle = flash ? '#fff' : '#f2c9a4';
  ctx.beginPath(); ctx.arc(0, -58, 21, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#3a2430';
  ctx.beginPath(); ctx.arc(0, -72, 21, Math.PI, Math.PI * 2); ctx.fill();
  eyes(ctx, 0, -56, 8, 2.6, '#2a1a20');
  ctx.strokeStyle = '#8a5a44'; ctx.lineWidth = 2;
  ctx.beginPath(); ctx.arc(0, -46, 6, 0.15 * Math.PI, 0.85 * Math.PI); ctx.stroke();
  // Sword arm (right)
  ctx.strokeStyle = flash ? '#fff' : '#a8324f';
  ctx.lineWidth = 13; ctx.lineCap = 'round';
  ctx.beginPath(); ctx.moveTo(22, -26); ctx.lineTo(52, 2); ctx.stroke();
  ctx.save();
  ctx.translate(52, 2); ctx.rotate(0.38 + Math.sin(t * 0.003) * 0.06);
  ctx.fillStyle = '#e8ecf4';
  ctx.beginPath();
  ctx.moveTo(-4, 0); ctx.lineTo(4, 0); ctx.lineTo(2, -74); ctx.lineTo(0, -86); ctx.lineTo(-2, -74);
  ctx.closePath(); ctx.fill();
  ctx.fillStyle = '#d9a441';
  ctx.fillRect(-13, -2, 26, 6);
  ctx.fillStyle = '#5a3a22';
  ctx.fillRect(-3, 4, 6, 16);
  ctx.restore();
  // Shield arm (left)
  ctx.strokeStyle = flash ? '#fff' : '#a8324f';
  ctx.beginPath(); ctx.moveTo(-22, -26); ctx.lineTo(-46, 6); ctx.stroke();
  ctx.fillStyle = flash ? '#fff' : '#4a5a86';
  ctx.beginPath();
  ctx.moveTo(-66, -18); ctx.lineTo(-30, -18); ctx.lineTo(-30, 16);
  ctx.quadraticCurveTo(-48, 38, -66, 16);
  ctx.closePath(); ctx.fill();
  ctx.strokeStyle = '#d9a441'; ctx.lineWidth = 3; ctx.stroke();
  ctx.fillStyle = '#ff9a3c';
  ctx.beginPath(); ctx.arc(-48, 2, 7, 0, Math.PI * 2); ctx.fill();
  ctx.restore();
}

export function drawEnemy(ctx, shape, hue, x, y, scale, t, flash, dead) {
  const bob = Math.sin(t * 0.0026 + 1.3) * 5;
  ctx.save();
  ctx.translate(x, y + bob);
  ctx.scale(scale, scale);
  if (dead) ctx.globalAlpha = 0.35;
  ctx.fillStyle = 'rgba(0,0,0,0.35)';
  ctx.beginPath(); ctx.ellipse(0, 110 - bob, 66, 15, 0, 0, Math.PI * 2); ctx.fill();
  const body = flash ? '#ffffff' : `hsl(${hue} 55% 42%)`;
  const dark = flash ? '#ffe2e2' : `hsl(${hue} 60% 26%)`;
  const light = flash ? '#ffffff' : `hsl(${hue} 70% 62%)`;
  const eyeColor = flash ? '#c00' : '#ffe27a';

  if (shape === 'imp') {
    ctx.fillStyle = body;
    ctx.beginPath(); ctx.ellipse(0, 30, 46, 58, 0, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = light;
    ctx.beginPath(); ctx.ellipse(0, 48, 28, 36, 0, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = body;
    ctx.beginPath(); ctx.arc(0, -42, 36, 0, Math.PI * 2); ctx.fill();
    // Horns + ears
    ctx.fillStyle = dark;
    for (const s of [-1, 1]) {
      ctx.beginPath();
      ctx.moveTo(s * 18, -68); ctx.quadraticCurveTo(s * 44, -96, s * 52, -70);
      ctx.quadraticCurveTo(s * 34, -76, s * 26, -58); ctx.closePath(); ctx.fill();
      ctx.beginPath();
      ctx.moveTo(s * 32, -46); ctx.lineTo(s * 62, -58); ctx.lineTo(s * 38, -26);
      ctx.closePath(); ctx.fill();
    }
    eyes(ctx, 0, -46, 13, 5, eyeColor);
    ctx.fillStyle = '#fff';
    for (const tx of [-12, 0, 12]) {
      ctx.beginPath(); ctx.moveTo(tx - 4, -26); ctx.lineTo(tx + 4, -26); ctx.lineTo(tx, -14); ctx.closePath(); ctx.fill();
    }
    // Tail with ember tip
    ctx.strokeStyle = dark; ctx.lineWidth = 8; ctx.lineCap = 'round';
    ctx.beginPath(); ctx.moveTo(38, 70); ctx.quadraticCurveTo(86, 66, 84, 16); ctx.stroke();
    ctx.fillStyle = '#ffb347';
    ctx.beginPath(); ctx.arc(84, 10, 9 + Math.sin(t * 0.01) * 2, 0, Math.PI * 2); ctx.fill();
    // Arms / claws
    ctx.strokeStyle = body; ctx.lineWidth = 13;
    ctx.beginPath(); ctx.moveTo(-40, 6); ctx.lineTo(-70, 44); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(40, 6); ctx.lineTo(68, 40); ctx.stroke();
  } else if (shape === 'brute') {
    ctx.fillStyle = body;
    roundRect(ctx, -58, -30, 116, 128, 34); ctx.fill();
    ctx.fillStyle = light;
    ctx.beginPath(); ctx.ellipse(0, 44, 38, 44, 0, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = body;
    ctx.beginPath(); ctx.arc(0, -56, 34, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = dark;
    ctx.fillRect(-34, -78, 68, 14); // heavy brow
    eyes(ctx, 0, -54, 13, 4.5, eyeColor);
    ctx.fillStyle = '#fff';
    for (const tx of [-14, 14]) {
      ctx.beginPath(); ctx.moveTo(tx - 5, -34); ctx.lineTo(tx + 5, -34); ctx.lineTo(tx, -48); ctx.closePath(); ctx.fill();
    }
    // Shoulder pads + huge arms
    ctx.fillStyle = dark;
    ctx.beginPath(); ctx.arc(-58, -22, 26, 0, Math.PI * 2); ctx.fill();
    ctx.beginPath(); ctx.arc(58, -22, 26, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = body; ctx.lineWidth = 24; ctx.lineCap = 'round';
    ctx.beginPath(); ctx.moveTo(-58, -10); ctx.lineTo(-78, 62); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(58, -10); ctx.lineTo(80, 40); ctx.stroke();
    // Club
    ctx.save(); ctx.translate(82, 38); ctx.rotate(0.5);
    ctx.fillStyle = '#6b4a2a';
    roundRect(ctx, -9, -96, 20, 104, 9); ctx.fill();
    ctx.fillStyle = '#8a6238';
    ctx.beginPath(); ctx.arc(1, -92, 17, 0, Math.PI * 2); ctx.fill();
    ctx.restore();
    // Moss spots
    ctx.fillStyle = 'rgba(140,220,120,0.5)';
    for (const [mx, my, mr] of [[-40, -40, 10], [30, -64, 8], [-52, 30, 7]]) {
      ctx.beginPath(); ctx.arc(mx, my, mr, 0, Math.PI * 2); ctx.fill();
    }
  } else if (shape === 'witch') {
    const robe = ctx.createLinearGradient(0, -60, 0, 110);
    robe.addColorStop(0, body); robe.addColorStop(1, dark);
    ctx.fillStyle = robe;
    ctx.beginPath();
    ctx.moveTo(-14, -52);
    ctx.quadraticCurveTo(-62, 30, -54, 106);
    ctx.quadraticCurveTo(0, 90, 54, 106);
    ctx.quadraticCurveTo(62, 30, 14, -52);
    ctx.quadraticCurveTo(0, -62, -14, -52);
    ctx.closePath(); ctx.fill();
    ctx.fillStyle = flash ? '#fff' : '#e6d3f2';
    ctx.beginPath(); ctx.arc(0, -62, 24, 0, Math.PI * 2); ctx.fill();
    eyes(ctx, 0, -62, 9, 3.4, flash ? '#c00' : '#7a2ea0');
    ctx.strokeStyle = '#9a6ab0'; ctx.lineWidth = 2.5;
    ctx.beginPath(); ctx.arc(0, -48, 7, 1.15 * Math.PI, 1.85 * Math.PI); ctx.stroke();
    // Pointed hat
    ctx.fillStyle = dark;
    ctx.beginPath(); ctx.ellipse(0, -82, 46, 11, 0, 0, Math.PI * 2); ctx.fill();
    ctx.beginPath();
    ctx.moveTo(-26, -84);
    ctx.quadraticCurveTo(-6, -150, 30, -158);
    ctx.quadraticCurveTo(14, -118, 26, -84);
    ctx.closePath(); ctx.fill();
    ctx.fillStyle = '#ffd166';
    ctx.fillRect(-24, -92, 48, 8);
    // Staff with orb
    ctx.strokeStyle = '#5a3a22'; ctx.lineWidth = 7; ctx.lineCap = 'round';
    ctx.beginPath(); ctx.moveTo(56, 96); ctx.lineTo(66, -70); ctx.stroke();
    const glow = ctx.createRadialGradient(68, -84, 2, 68, -84, 34);
    glow.addColorStop(0, 'rgba(200,140,255,0.95)');
    glow.addColorStop(1, 'rgba(150,80,255,0)');
    ctx.fillStyle = glow;
    ctx.beginPath(); ctx.arc(68, -84, 34, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#c99aff';
    ctx.beginPath(); ctx.arc(68, -84, 11, 0, Math.PI * 2); ctx.fill();
    // Floating runes
    ctx.fillStyle = 'rgba(220,180,255,0.9)';
    ctx.font = 'bold 17px Georgia, serif';
    ctx.textAlign = 'center';
    const runes = ['✦', '☾', '✧'];
    runes.forEach((r, i) => {
      const a = t * 0.0016 + i * 2.1;
      ctx.fillText(r, Math.cos(a) * 78, -10 + Math.sin(a) * 44);
    });
  } else if (shape === 'knight') {
    ctx.fillStyle = dark;
    ctx.beginPath();
    ctx.moveTo(-44, -20); ctx.lineTo(44, -20); ctx.lineTo(38, 104); ctx.lineTo(-38, 104);
    ctx.closePath(); ctx.fill();
    ctx.fillStyle = body;
    roundRect(ctx, -40, -34, 80, 84, 16); ctx.fill();
    ctx.fillStyle = light;
    roundRect(ctx, -40, 2, 80, 9, 4); ctx.fill();
    ctx.fillStyle = '#7fd4ff';
    ctx.beginPath(); ctx.arc(0, -14, 8, 0, Math.PI * 2); ctx.fill();
    // Helmet + plume
    ctx.fillStyle = body;
    ctx.beginPath(); ctx.arc(0, -64, 30, Math.PI, Math.PI * 2); ctx.fill();
    ctx.fillRect(-30, -64, 60, 26);
    ctx.fillStyle = '#141a26';
    ctx.fillRect(-20, -62, 40, 7);
    eyes(ctx, 0, -58, 10, 3.2, '#7fd4ff');
    ctx.fillStyle = flash ? '#fff' : '#3f7fbf';
    ctx.beginPath();
    ctx.moveTo(-4, -92);
    ctx.quadraticCurveTo(-46, -112, -58, -78);
    ctx.quadraticCurveTo(-30, -86, -4, -80);
    ctx.closePath(); ctx.fill();
    // Tower shield
    ctx.fillStyle = dark;
    roundRect(ctx, -88, -34, 48, 112, 12); ctx.fill();
    ctx.strokeStyle = light; ctx.lineWidth = 3;
    roundRect(ctx, -88, -34, 48, 112, 12); ctx.stroke();
    ctx.fillStyle = '#7fd4ff';
    ctx.beginPath();
    ctx.moveTo(-64, -18); ctx.lineTo(-52, 8); ctx.lineTo(-64, 34); ctx.lineTo(-76, 8);
    ctx.closePath(); ctx.fill();
    // Greatsword
    ctx.save(); ctx.translate(56, 6); ctx.rotate(0.55);
    ctx.fillStyle = '#dfe6f2';
    ctx.beginPath();
    ctx.moveTo(-6, 0); ctx.lineTo(6, 0); ctx.lineTo(3, -104); ctx.lineTo(0, -120); ctx.lineTo(-3, -104);
    ctx.closePath(); ctx.fill();
    ctx.fillStyle = '#8a93a8'; ctx.fillRect(-18, -3, 36, 7);
    ctx.fillStyle = '#3a2c1c'; ctx.fillRect(-4, 4, 8, 22);
    ctx.restore();
  } else { // tyrant
    const robe = ctx.createLinearGradient(0, -80, 0, 115);
    robe.addColorStop(0, body); robe.addColorStop(1, '#2a0805');
    ctx.fillStyle = robe;
    ctx.beginPath();
    ctx.moveTo(-30, -60);
    ctx.quadraticCurveTo(-84, 20, -70, 108);
    ctx.quadraticCurveTo(0, 90, 70, 108);
    ctx.quadraticCurveTo(84, 20, 30, -60);
    ctx.quadraticCurveTo(0, -76, -30, -60);
    ctx.closePath(); ctx.fill();
    // Molten cracks
    ctx.strokeStyle = 'rgba(255,150,50,0.85)';
    ctx.lineWidth = 3;
    for (const pts of [[[-30, -10], [-14, 26], [-28, 62]], [[26, -24], [12, 14], [30, 54]], [[0, 30], [-6, 66], [4, 96]]]) {
      ctx.beginPath();
      ctx.moveTo(pts[0][0], pts[0][1]);
      ctx.lineTo(pts[1][0], pts[1][1]);
      ctx.lineTo(pts[2][0], pts[2][1]);
      ctx.stroke();
    }
    ctx.fillStyle = flash ? '#fff' : '#8a3a28';
    ctx.beginPath(); ctx.arc(0, -78, 34, 0, Math.PI * 2); ctx.fill();
    // Crown horns
    ctx.fillStyle = '#2a1408';
    for (const s of [-1, 1]) {
      ctx.beginPath();
      ctx.moveTo(s * 22, -100);
      ctx.quadraticCurveTo(s * 66, -138, s * 84, -96);
      ctx.quadraticCurveTo(s * 52, -108, s * 34, -84);
      ctx.closePath(); ctx.fill();
    }
    ctx.fillStyle = '#ffd166';
    for (let i = -2; i <= 2; i++) {
      ctx.beginPath();
      ctx.moveTo(i * 13 - 6, -104); ctx.lineTo(i * 13, -128 - (2 - Math.abs(i)) * 6); ctx.lineTo(i * 13 + 6, -104);
      ctx.closePath(); ctx.fill();
    }
    eyes(ctx, 0, -80, 14, 5.5, '#ffb347');
    ctx.fillStyle = '#fff';
    for (const tx of [-16, -5, 6, 17]) {
      ctx.beginPath(); ctx.moveTo(tx - 4, -58); ctx.lineTo(tx + 4, -58); ctx.lineTo(tx, -44); ctx.closePath(); ctx.fill();
    }
    // Burning arms
    ctx.strokeStyle = body; ctx.lineWidth = 19; ctx.lineCap = 'round';
    ctx.beginPath(); ctx.moveTo(-52, -28); ctx.lineTo(-92, 30); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(52, -28); ctx.lineTo(94, 22); ctx.stroke();
    for (const hx of [-94, 96]) {
      const hy = hx < 0 ? 34 : 26;
      const fg = ctx.createRadialGradient(hx, hy, 2, hx, hy, 30);
      fg.addColorStop(0, 'rgba(255,220,140,0.95)');
      fg.addColorStop(0.5, 'rgba(255,130,40,0.7)');
      fg.addColorStop(1, 'rgba(255,80,20,0)');
      ctx.fillStyle = fg;
      ctx.beginPath(); ctx.arc(hx, hy, 30 + Math.sin(t * 0.012 + hx) * 4, 0, Math.PI * 2); ctx.fill();
    }
  }
  ctx.restore();
}

// Simple geometric card icons, drawn centred at (x, y) within radius r.
export function drawIcon(ctx, icon, x, y, r, color) {
  ctx.save();
  ctx.translate(x, y);
  ctx.strokeStyle = color;
  ctx.fillStyle = color;
  ctx.lineWidth = Math.max(2, r * 0.14);
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  const u = r / 20;
  switch (icon) {
    case 'sword': case 'blade':
      ctx.beginPath(); ctx.moveTo(-12 * u, 14 * u); ctx.lineTo(10 * u, -12 * u); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(4 * u, -16 * u); ctx.lineTo(14 * u, -14 * u); ctx.lineTo(12 * u, -4 * u); ctx.closePath(); ctx.fill();
      ctx.beginPath(); ctx.moveTo(-14 * u, 6 * u); ctx.lineTo(-6 * u, 14 * u); ctx.stroke();
      break;
    case 'shield': case 'aegis': case 'fort': case 'wall':
      ctx.beginPath();
      ctx.moveTo(0, -16 * u); ctx.lineTo(13 * u, -10 * u); ctx.lineTo(13 * u, 2 * u);
      ctx.quadraticCurveTo(13 * u, 12 * u, 0, 17 * u);
      ctx.quadraticCurveTo(-13 * u, 12 * u, -13 * u, 2 * u);
      ctx.lineTo(-13 * u, -10 * u); ctx.closePath();
      ctx.globalAlpha = 0.25; ctx.fill(); ctx.globalAlpha = 1; ctx.stroke();
      ctx.beginPath(); ctx.arc(0, 0, 4.5 * u, 0, Math.PI * 2); ctx.fill();
      break;
    case 'fist':
      roundRect(ctx, -11 * u, -6 * u, 22 * u, 16 * u, 6 * u); ctx.fill();
      for (let i = 0; i < 4; i++) { ctx.beginPath(); ctx.arc((-8 + i * 5.4) * u, -9 * u, 3.4 * u, 0, Math.PI * 2); ctx.fill(); }
      break;
    case 'axe': case 'hammer':
      ctx.beginPath(); ctx.moveTo(-10 * u, 16 * u); ctx.lineTo(6 * u, -10 * u); ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(0, -16 * u); ctx.quadraticCurveTo(18 * u, -14 * u, 16 * u, 2 * u);
      ctx.quadraticCurveTo(8 * u, -4 * u, 2 * u, -4 * u); ctx.closePath(); ctx.fill();
      break;
    case 'drop': case 'bloom':
      ctx.beginPath();
      ctx.moveTo(0, -17 * u);
      ctx.quadraticCurveTo(12 * u, 0, 11 * u, 7 * u);
      ctx.quadraticCurveTo(10 * u, 16 * u, 0, 16 * u);
      ctx.quadraticCurveTo(-10 * u, 16 * u, -11 * u, 7 * u);
      ctx.quadraticCurveTo(-12 * u, 0, 0, -17 * u);
      ctx.fill();
      break;
    case 'moon':
      ctx.beginPath(); ctx.arc(2 * u, 0, 14 * u, Math.PI * 0.35, Math.PI * 1.65); ctx.stroke();
      ctx.beginPath(); ctx.arc(8 * u, 0, 11 * u, Math.PI * 1.5, Math.PI * 0.5, true); ctx.stroke();
      break;
    case 'eye':
      ctx.beginPath();
      ctx.moveTo(-16 * u, 0); ctx.quadraticCurveTo(0, -14 * u, 16 * u, 0);
      ctx.quadraticCurveTo(0, 14 * u, -16 * u, 0); ctx.stroke();
      ctx.beginPath(); ctx.arc(0, 0, 5.5 * u, 0, Math.PI * 2); ctx.fill();
      break;
    case 'flame': case 'phoenix': case 'whirl':
      ctx.beginPath();
      ctx.moveTo(0, -18 * u);
      ctx.quadraticCurveTo(12 * u, -4 * u, 10 * u, 6 * u);
      ctx.quadraticCurveTo(8 * u, 16 * u, 0, 16 * u);
      ctx.quadraticCurveTo(-9 * u, 16 * u, -10 * u, 5 * u);
      ctx.quadraticCurveTo(-11 * u, -4 * u, -4 * u, -10 * u);
      ctx.quadraticCurveTo(-3 * u, -3 * u, 1 * u, -1 * u);
      ctx.quadraticCurveTo(2 * u, -10 * u, 0, -18 * u);
      ctx.fill();
      break;
    case 'boot':
      ctx.beginPath();
      ctx.moveTo(-8 * u, -16 * u); ctx.lineTo(4 * u, -16 * u); ctx.lineTo(4 * u, 4 * u);
      ctx.lineTo(15 * u, 10 * u); ctx.lineTo(15 * u, 16 * u); ctx.lineTo(-8 * u, 16 * u);
      ctx.closePath(); ctx.fill();
      break;
    case 'leaf':
      ctx.beginPath();
      ctx.moveTo(-13 * u, 13 * u);
      ctx.quadraticCurveTo(-13 * u, -13 * u, 14 * u, -14 * u);
      ctx.quadraticCurveTo(13 * u, 13 * u, -13 * u, 13 * u);
      ctx.fill();
      ctx.strokeStyle = 'rgba(0,0,0,0.35)';
      ctx.beginPath(); ctx.moveTo(-11 * u, 11 * u); ctx.lineTo(11 * u, -11 * u); ctx.stroke();
      break;
    case 'fang':
      for (const s of [-1, 1]) {
        ctx.beginPath();
        ctx.moveTo(s * 4 * u, -15 * u); ctx.lineTo(s * 14 * u, -15 * u);
        ctx.quadraticCurveTo(s * 12 * u, 4 * u, s * 5 * u, 16 * u);
        ctx.quadraticCurveTo(s * 4 * u, 0, s * 4 * u, -15 * u);
        ctx.fill();
      }
      break;
    case 'spark':
      ctx.beginPath();
      ctx.moveTo(4 * u, -18 * u); ctx.lineTo(-9 * u, 3 * u); ctx.lineTo(-1 * u, 3 * u);
      ctx.lineTo(-4 * u, 18 * u); ctx.lineTo(10 * u, -3 * u); ctx.lineTo(2 * u, -3 * u);
      ctx.closePath(); ctx.fill();
      break;
    case 'heart':
      ctx.beginPath();
      ctx.moveTo(0, 15 * u);
      ctx.quadraticCurveTo(-18 * u, 2 * u, -13 * u, -9 * u);
      ctx.quadraticCurveTo(-8 * u, -17 * u, 0, -9 * u);
      ctx.quadraticCurveTo(8 * u, -17 * u, 13 * u, -9 * u);
      ctx.quadraticCurveTo(18 * u, 2 * u, 0, 15 * u);
      ctx.fill();
      break;
    case 'skull':
      ctx.beginPath(); ctx.arc(0, -3 * u, 13 * u, 0, Math.PI * 2); ctx.fill();
      ctx.fillRect(-7 * u, 6 * u, 14 * u, 9 * u);
      ctx.fillStyle = 'rgba(0,0,0,0.55)';
      ctx.beginPath(); ctx.arc(-5.5 * u, -3 * u, 3.6 * u, 0, Math.PI * 2); ctx.fill();
      ctx.beginPath(); ctx.arc(5.5 * u, -3 * u, 3.6 * u, 0, Math.PI * 2); ctx.fill();
      break;
    case 'horn':
      ctx.beginPath();
      ctx.moveTo(-15 * u, 8 * u);
      ctx.quadraticCurveTo(2 * u, 12 * u, 14 * u, -12 * u);
      ctx.quadraticCurveTo(4 * u, 2 * u, -12 * u, -2 * u);
      ctx.closePath(); ctx.fill();
      break;
    default:
      ctx.beginPath(); ctx.arc(0, 0, 10 * u, 0, Math.PI * 2); ctx.fill();
  }
  ctx.restore();
}
