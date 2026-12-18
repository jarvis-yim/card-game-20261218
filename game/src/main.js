// Emberfall Deck — a roguelike card battler. Canvas UI over the pure engine
// in cards.js; artwork from art.js; synth sounds from audio.js.
import { Battle, CARDS, ENEMIES, hashSeed, makeRng, rewardChoices, scoreFor, starterDeck } from './cards.js';
import { drawBackground, drawEnemy, drawHero, drawIcon, roundRect } from './art.js';
import { isMuted, setMuted, sfx, unlockAudio } from './audio.js';

const W = 1280, H = 720;
const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');

const params = new URLSearchParams(location.search);
const seedText = params.get('seed') || String(Math.floor(Math.random() * 1e9));
const shotMode = params.get('shot');

const TYPE_COLORS = { attack: '#c0392b', guard: '#2e5fa3', skill: '#6c3fa0' };
const RARITY_COLORS = { basic: '#9aa3b2', common: '#c8ccd8', uncommon: '#4fc3f7', rare: '#ffd166' };

const G = {
  screen: 'title', // title | battle | reward | end
  overlay: null,   // help | pause | null
  rng: makeRng(hashSeed(seedText)),
  seedText,
  hero: { hp: 72, maxHp: 72 },
  deck: starterDeck(),
  battleIndex: 0,
  battlesWon: 0,
  wonRun: false,
  battle: null,
  reward: [],
  hover: -1,
  selected: -1,
  floaters: [],
  particles: [],
  shake: 0,
  heroFlash: 0,
  enemyFlash: 0,
  busyUntil: 0,
  message: '',
  messageUntil: 0,
  cardsPlayed: 0,
  turnsTaken: 0,
  startedAt: 0,
  buttons: [],
  cardRects: [],
  rewardRects: [],
};

function score() {
  return scoreFor({ battlesWon: G.battlesWon, hero: G.hero, deck: G.deck, wonRun: G.wonRun });
}

function say(text, ms = 2200) {
  G.message = text;
  G.messageUntil = performance.now() + ms;
}

function floater(text, x, y, color, size = 34) {
  G.floaters.push({ text, x, y, color, size, born: performance.now() });
}

function burst(x, y, color, n = 16) {
  for (let i = 0; i < n; i++) {
    const a = Math.random() * Math.PI * 2;
    const sp = 60 + Math.random() * 220;
    G.particles.push({
      x, y, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp - 60,
      life: 0.55 + Math.random() * 0.4, born: performance.now(), color,
      r: 2 + Math.random() * 3.5,
    });
  }
}

function startRun() {
  G.rng = makeRng(hashSeed(G.seedText));
  G.hero = { hp: 72, maxHp: 72 };
  G.deck = starterDeck();
  G.battleIndex = 0;
  G.battlesWon = 0;
  G.wonRun = false;
  G.cardsPlayed = 0;
  G.turnsTaken = 0;
  G.startedAt = performance.now();
  startBattle(0);
}

function startBattle(index) {
  G.battleIndex = index;
  G.battle = new Battle(G.rng, ENEMIES[index], G.hero, G.deck);
  G.screen = 'battle';
  G.overlay = null;
  G.hover = -1;
  G.selected = -1;
  const e = ENEMIES[index];
  say(e.boss ? 'The Ember Tyrant rises!' : `Battle ${index + 1}: ${e.name}`, 2000);
  sfx.draw();
}

function drainEvents() {
  const b = G.battle;
  if (!b) return;
  const heroX = 310, enemyX = 950, midY = 330;
  for (const ev of b.events) {
    if (ev.kind === 'dmg' && ev.amount > 0) {
      if (ev.target === 'enemy') {
        floater(`-${ev.amount}`, enemyX + (Math.random() * 60 - 30), midY - 90, '#ffd166', 40);
        burst(enemyX, midY - 20, '#ffb347', 14);
        G.enemyFlash = performance.now() + 140;
        G.shake = Math.max(G.shake, 6);
        sfx.slash();
      } else {
        floater(`-${ev.amount}`, heroX + (Math.random() * 60 - 30), midY - 90, '#ff6b6b', 40);
        burst(heroX, midY - 20, '#ff6b6b', 14);
        G.heroFlash = performance.now() + 140;
        G.shake = Math.max(G.shake, 8);
        sfx.hurt();
      }
    } else if (ev.kind === 'blocked' && ev.amount > 0) {
      floater(`Blocked ${ev.amount}`, ev.target === 'enemy' ? enemyX : heroX, midY - 130, '#9fd0ff', 26);
      sfx.block();
    } else if (ev.kind === 'block') {
      floater(`+${ev.amount} Block`, ev.target === 'enemy' ? enemyX : heroX, midY - 130, '#9fd0ff', 28);
      sfx.block();
    } else if (ev.kind === 'heal' && ev.amount > 0) {
      floater(`+${ev.amount} HP`, heroX, midY - 130, '#7be495', 30);
      burst(heroX, midY, '#7be495', 12);
      sfx.heal();
    } else if (ev.kind === 'poison' || ev.kind === 'poisonTick') {
      const x = ev.target === 'enemy' ? enemyX : heroX;
      floater(ev.kind === 'poison' ? `Poison +${ev.amount}` : `Poison -${ev.amount}`, x, midY - 150, '#b8e356', 27);
      sfx.poison();
    } else if (ev.kind === 'weak' || ev.kind === 'vuln') {
      const x = ev.target === 'enemy' ? enemyX : heroX;
      floater(`${ev.kind === 'weak' ? 'Weak' : 'Vulnerable'} +${ev.amount}`, x, midY - 150, '#d8b4fe', 27);
      sfx.buff();
    } else if (ev.kind === 'str' || ev.kind === 'dex') {
      const x = ev.target === 'enemy' ? enemyX : heroX;
      floater(`+${ev.amount} ${ev.kind === 'str' ? 'Strength' : 'Dexterity'}`, x, midY - 150, '#ffd166', 27);
      sfx.buff();
    } else if (ev.kind === 'energy') {
      floater(`+${ev.amount} Energy`, heroX, midY - 60, '#ffe27a', 28);
      sfx.buff();
    } else if (ev.kind === 'enemyMove') {
      say(`${G.battle.enemy.name}: ${ev.target}`, 1500);
      sfx.enemyMove();
    } else if (ev.kind === 'shuffle') {
      say('Discard shuffled into draw pile', 1400);
      sfx.draw();
    }
  }
  b.events = [];
}

function afterBattleCheck() {
  const b = G.battle;
  if (!b || !b.over) return false;
  if (b.over === 'lost') {
    G.screen = 'end';
    G.wonRun = false;
    sfx.defeat();
    return true;
  }
  G.battlesWon += 1;
  if (G.battleIndex >= ENEMIES.length - 1) {
    G.wonRun = true;
    G.screen = 'end';
    sfx.victory();
    return true;
  }
  // Reward: heal a little, then offer 1 of 3 cards.
  const healed = Math.min(10, G.hero.maxHp - G.hero.hp);
  G.hero.hp += healed;
  G.reward = rewardChoices(G.rng, 3);
  G.screen = 'reward';
  say(healed > 0 ? `Victory! Healed ${healed} HP` : 'Victory!', 2400);
  sfx.reward();
  return true;
}

function playCardAt(index) {
  const b = G.battle;
  if (!b || G.screen !== 'battle' || G.overlay) return false;
  if (performance.now() < G.busyUntil) return false;
  const card = b.hand[index];
  if (!card) return false;
  if (!b.canPlay(card)) {
    say('Not enough energy', 1200);
    sfx.click();
    return false;
  }
  sfx.playCard();
  b.playCard(card);
  G.cardsPlayed += 1;
  G.hover = -1;
  G.selected = -1;
  drainEvents();
  afterBattleCheck();
  return true;
}

function endTurn() {
  const b = G.battle;
  if (!b || G.screen !== 'battle' || G.overlay) return;
  if (performance.now() < G.busyUntil) return;
  sfx.endTurn();
  G.busyUntil = performance.now() + 620;
  G.turnsTaken += 1;
  setTimeout(() => {
    b.endTurn();
    drainEvents();
    if (!afterBattleCheck()) sfx.draw();
  }, 480);
}

function chooseReward(index) {
  if (G.screen !== 'reward') return;
  if (index >= 0 && G.reward[index]) {
    G.deck.push(G.reward[index]);
    say(`Added ${CARDS[G.reward[index]].name} to your deck`, 2000);
    sfx.reward();
  } else {
    say('Skipped the reward', 1500);
    sfx.click();
  }
  startBattle(G.battleIndex + 1);
}

// ------------------------------------------------------------------ drawing

function text(str, x, y, size, color = '#fff', align = 'center', weight = 'bold', font = 'Georgia, serif') {
  ctx.fillStyle = color;
  ctx.font = `${weight} ${size}px ${font}`;
  ctx.textAlign = align;
  ctx.textBaseline = 'middle';
  ctx.fillText(str, x, y);
}

function shadowText(str, x, y, size, color = '#fff', align = 'center') {
  ctx.save();
  ctx.shadowColor = 'rgba(0,0,0,0.75)';
  ctx.shadowBlur = 6;
  ctx.shadowOffsetY = 2;
  text(str, x, y, size, color, align);
  ctx.restore();
}

function button(id, x, y, w, h, label, opts = {}) {
  const hovered = G.mouse && G.mouse.x >= x && G.mouse.x <= x + w && G.mouse.y >= y && G.mouse.y <= y + h;
  ctx.save();
  roundRect(ctx, x, y, w, h, 12);
  ctx.fillStyle = opts.disabled ? 'rgba(70,70,85,0.85)'
    : hovered ? (opts.hover || '#a8324f') : (opts.fill || '#7a2e4f');
  ctx.fill();
  ctx.strokeStyle = opts.border || '#ffd166';
  ctx.lineWidth = 2;
  ctx.stroke();
  text(label, x + w / 2, y + h / 2 + 1, opts.size || 22, opts.disabled ? '#9aa3b2' : '#fff');
  ctx.restore();
  G.buttons.push({ id, x, y, w, h, disabled: !!opts.disabled });
}

function hpBar(x, y, w, hp, maxHp, color) {
  roundRect(ctx, x, y, w, 26, 8);
  ctx.fillStyle = 'rgba(0,0,0,0.55)';
  ctx.fill();
  const frac = Math.max(0, hp / maxHp);
  if (frac > 0) {
    roundRect(ctx, x + 2, y + 2, (w - 4) * frac, 22, 6);
    ctx.fillStyle = color;
    ctx.fill();
  }
  ctx.strokeStyle = 'rgba(255,255,255,0.5)';
  ctx.lineWidth = 1.5;
  roundRect(ctx, x, y, w, 26, 8);
  ctx.stroke();
  shadowText(`${hp} / ${maxHp}`, x + w / 2, y + 14, 19);
}

function statusChips(x, y, chips) {
  let cx = x;
  for (const [label, color] of chips) {
    ctx.font = 'bold 16px Georgia, serif';
    const w = ctx.measureText(label).width + 20;
    roundRect(ctx, cx, y, w, 26, 13);
    ctx.fillStyle = 'rgba(0,0,0,0.6)';
    ctx.fill();
    ctx.strokeStyle = color;
    ctx.lineWidth = 1.5;
    ctx.stroke();
    text(label, cx + w / 2, y + 14, 16, color);
    cx += w + 8;
  }
}

function drawCard(card, x, y, w, h, opts = {}) {
  const def = card.def || card;
  const playable = opts.playable !== false;
  ctx.save();
  ctx.translate(x + w / 2, y + h / 2);
  if (opts.angle) ctx.rotate(opts.angle);
  ctx.translate(-w / 2, -h / 2);
  // Body
  const grad = ctx.createLinearGradient(0, 0, 0, h);
  grad.addColorStop(0, '#fdf6e3');
  grad.addColorStop(1, '#e8dcc0');
  roundRect(ctx, 0, 0, w, h, 14);
  ctx.fillStyle = grad;
  ctx.shadowColor = 'rgba(0,0,0,0.55)';
  ctx.shadowBlur = opts.lifted ? 22 : 10;
  ctx.shadowOffsetY = opts.lifted ? 12 : 5;
  ctx.fill();
  ctx.shadowBlur = 0;
  ctx.shadowOffsetY = 0;
  ctx.strokeStyle = RARITY_COLORS[def.rarity];
  ctx.lineWidth = def.rarity === 'rare' ? 4 : 2.5;
  ctx.stroke();
  // Header band by type
  ctx.save();
  roundRect(ctx, 0, 0, w, h, 14);
  ctx.clip();
  ctx.fillStyle = TYPE_COLORS[def.type];
  ctx.fillRect(0, 0, w, h * 0.17);
  // Art window
  const artGrad = ctx.createLinearGradient(0, h * 0.17, 0, h * 0.58);
  artGrad.addColorStop(0, '#2a1a3e');
  artGrad.addColorStop(1, '#4a2450');
  ctx.fillStyle = artGrad;
  ctx.fillRect(8, h * 0.19, w - 16, h * 0.37);
  ctx.restore();
  drawIcon(ctx, def.icon, w / 2, h * 0.375, h * 0.14, '#ffd166');
  // Cost orb
  ctx.beginPath(); ctx.arc(20, 20, 17, 0, Math.PI * 2);
  ctx.fillStyle = playable ? '#f5a623' : '#8a8f9c';
  ctx.fill();
  ctx.strokeStyle = '#fff2cc'; ctx.lineWidth = 2.5; ctx.stroke();
  text(String(def.cost), 20, 21, 21, '#3a2405');
  // Name + type
  text(def.name, w / 2 + 8, h * 0.088, Math.min(19, w * 0.125), '#fff');
  text(`${def.type.toUpperCase()} · ${def.rarity.toUpperCase()}`, w / 2, h * 0.625, 12.5, TYPE_COLORS[def.type]);
  // Rules text (wrapped)
  ctx.fillStyle = '#33291c';
  ctx.font = `${Math.max(14, w * 0.1)}px Georgia, serif`;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  const words = def.text.split(' ');
  const lines = [];
  let line = '';
  for (const word of words) {
    const trial = line ? `${line} ${word}` : word;
    if (ctx.measureText(trial).width > w - 24 && line) { lines.push(line); line = word; }
    else line = trial;
  }
  if (line) lines.push(line);
  lines.forEach((l, i) => ctx.fillText(l, w / 2, h * 0.72 + i * (w * 0.115)));
  if (opts.hotkey) {
    ctx.beginPath(); ctx.arc(w - 16, h - 16, 12, 0, Math.PI * 2);
    ctx.fillStyle = 'rgba(40,30,60,0.85)';
    ctx.fill();
    text(opts.hotkey, w - 16, h - 15, 14, '#ffd166');
  }
  if (!playable) {
    roundRect(ctx, 0, 0, w, h, 14);
    ctx.fillStyle = 'rgba(30,30,45,0.45)';
    ctx.fill();
  }
  ctx.restore();
}

function drawTopBar() {
  ctx.fillStyle = 'rgba(10,6,20,0.72)';
  ctx.fillRect(0, 0, W, 54);
  ctx.strokeStyle = 'rgba(255,209,102,0.35)';
  ctx.lineWidth = 1;
  ctx.beginPath(); ctx.moveTo(0, 54); ctx.lineTo(W, 54); ctx.stroke();
  text('EMBERFALL DECK', 24, 28, 22, '#ffd166', 'left');
  const battleLabel = G.screen === 'title' ? 'Roguelike card battler'
    : `Battle ${Math.min(G.battleIndex + 1, ENEMIES.length)} / ${ENEMIES.length}`;
  text(battleLabel, 452, 28, 23, '#fff');
  if (G.screen !== 'title') {
    text(`Deck ${G.deck.length}`, 712, 28, 20, '#c8ccd8', 'right');
    text(`HP ${Math.max(0, G.hero.hp)}/${G.hero.maxHp}`, 838, 28, 22, '#ff9a9a', 'right');
    text(`Score ${score()}`, 962, 28, 22, '#ffe27a', 'right');
  }
  button('help', W - 300, 10, 84, 34, '? Help', { size: 17, fill: '#33304d', hover: '#4a4570' });
  button('pause', W - 206, 10, 84, 34, 'Pause', { size: 17, fill: '#33304d', hover: '#4a4570' });
  button('mute', W - 112, 10, 88, 34, isMuted() ? 'Unmute' : 'Mute', { size: 17, fill: '#33304d', hover: '#4a4570' });
}

function drawBattle(now) {
  const b = G.battle;
  drawBackground(ctx, W, H, now, G.battleIndex);
  // Hero
  drawHero(ctx, 310, 350, 1.05, now, now < G.heroFlash);
  shadowText('Ember Knight', 310, 466, 24);
  hpBar(200, 480, 220, Math.max(0, G.hero.hp), G.hero.maxHp, '#e04f5f');
  const heroChips = [];
  if (b.block > 0) heroChips.push([`Block ${b.block}`, '#9fd0ff']);
  if (b.str > 0) heroChips.push([`Str ${b.str}`, '#ffd166']);
  if (b.dex > 0) heroChips.push([`Dex ${b.dex}`, '#a7f3d0']);
  if (b.heroWeak > 0) heroChips.push([`Weak ${b.heroWeak}`, '#d8b4fe']);
  if (b.heroVuln > 0) heroChips.push([`Vuln ${b.heroVuln}`, '#fda4af']);
  if (b.heroPoison > 0) heroChips.push([`Poison ${b.heroPoison}`, '#b8e356']);
  statusChips(200, 514, heroChips);

  // Enemy
  const e = b.enemy;
  drawEnemy(ctx, e.shape, e.hue, 950, 340, e.boss ? 1.25 : 1.08, now, now < G.enemyFlash, e.hp <= 0);
  shadowText(e.boss ? `★ ${e.name} ★` : e.name, 950, 466, 26, e.boss ? '#ffd166' : '#fff');
  hpBar(830, 480, 240, e.hp, e.maxHp, '#b83a48');
  const eChips = [];
  if (e.block > 0) eChips.push([`Block ${e.block}`, '#9fd0ff']);
  if (e.str > 0) eChips.push([`Str ${e.str}`, '#ffd166']);
  if (e.poison > 0) eChips.push([`Poison ${e.poison}`, '#b8e356']);
  if (e.weak > 0) eChips.push([`Weak ${e.weak}`, '#d8b4fe']);
  if (e.vuln > 0) eChips.push([`Vuln ${e.vuln}`, '#fda4af']);
  statusChips(830, 514, eChips);

  // Intent bubble
  if (!b.over) {
    const m = e.intent;
    const label = `${m.label}: ${b.intentText()}`;
    ctx.font = 'bold 20px Georgia, serif';
    const w = ctx.measureText(label).width + 56;
    const x = 950 - w / 2, y = 118;
    roundRect(ctx, x, y, w, 44, 22);
    ctx.fillStyle = m.kind === 'attack' ? 'rgba(140,30,40,0.92)' : 'rgba(50,45,90,0.92)';
    ctx.fill();
    ctx.strokeStyle = '#ffd166';
    ctx.lineWidth = 2;
    ctx.stroke();
    drawIcon(ctx, m.kind === 'attack' ? 'sword' : m.kind === 'guard' ? 'shield' : m.kind === 'venom' ? 'drop' : 'spark', x + 26, y + 22, 15, '#ffd166');
    text(label, x + w / 2 + 14, y + 23, 20);
    text('intent', 950, y - 14, 14, 'rgba(255,255,255,0.75)');
  }

  shadowText(`Turn ${b.turn}`, W / 2, 92, 24, '#ffe27a');

  // Energy orb
  const ex = 92, ey = 612;
  const eg = ctx.createRadialGradient(ex - 12, ey - 14, 6, ex, ey, 52);
  eg.addColorStop(0, '#fff3c4');
  eg.addColorStop(0.55, '#f5a623');
  eg.addColorStop(1, '#b96a00');
  ctx.beginPath(); ctx.arc(ex, ey, 48, 0, Math.PI * 2);
  ctx.fillStyle = eg; ctx.fill();
  ctx.strokeStyle = '#fff2cc'; ctx.lineWidth = 3; ctx.stroke();
  text(`${b.energy}/${b.maxEnergy}`, ex, ey - 4, 30, '#3a2405');
  text('ENERGY', ex, ey + 24, 13, '#5a3a05');

  // Piles
  drawPile(176, 566, b.drawPile.length, 'Draw', '#4a5a86');
  drawPile(1108, 566, b.discard.length, 'Discard', '#5d4a6e');

  // Hand (fan)
  G.cardRects = [];
  const n = b.hand.length;
  const cw = 152, ch = 214;
  const spread = Math.min(116, n > 1 ? 740 / (n - 1) : 0);
  const startX = W / 2 - ((n - 1) * spread) / 2 - cw / 2;
  b.hand.forEach((card, i) => {
    const lifted = i === G.hover || i === G.selected;
    const x = startX + i * spread;
    const y = H - ch - 4 - (lifted ? 40 : 0) + Math.abs(i - (n - 1) / 2) * 4;
    const angle = (i - (n - 1) / 2) * 0.035;
    G.cardRects.push({ x, y, w: cw, h: ch, index: i });
    drawCard(card, x, y, cw, ch, {
      playable: b.canPlay(card), lifted, angle,
      hotkey: String((i + 1) % 10),
    });
  });

  const busy = now < G.busyUntil;
  button('endTurn', 1064, 424, 176, 58, busy ? 'Enemy…' : 'End Turn ▸', {
    size: 24, disabled: busy, fill: '#a8324f', hover: '#c94a68',
  });
  text('Space / E', 1152, 500, 15, 'rgba(255,255,255,0.7)');
}

function drawPile(x, y, count, label, color) {
  roundRect(ctx, x, y, 64, 88, 9);
  ctx.fillStyle = color;
  ctx.fill();
  ctx.strokeStyle = 'rgba(255,255,255,0.65)';
  ctx.lineWidth = 2;
  ctx.stroke();
  drawIcon(ctx, 'flame', x + 32, y + 34, 17, '#ffd166');
  text(String(count), x + 32, y + 66, 22);
  text(label, x + 32, y + 104, 15, 'rgba(255,255,255,0.85)');
}

function drawTitle(now) {
  drawBackground(ctx, W, H, now, 4);
  drawHero(ctx, 300, 392, 1.25, now, false);
  drawEnemy(ctx, 'tyrant', 0, 985, 372, 1.3, now, false, false);
  ctx.save();
  ctx.shadowColor = 'rgba(0,0,0,0.8)';
  ctx.shadowBlur = 18;
  text('EMBERFALL', W / 2, 168, 92, '#ffd166');
  text('D E C K', W / 2, 252, 64, '#ff9a3c');
  ctx.restore();
  shadowText('Five battles. One deck. No mercy from the Tyrant.', W / 2, 312, 25, '#f2e6cf');
  // Sample fanned cards
  const samples = ['whirl', 'aegis', 'plague'];
  samples.forEach((id, i) => {
    drawCard({ def: CARDS[id] }, W / 2 - 252 + i * 172, 352, 158, 222, {
      angle: (i - 1) * 0.09, lifted: i === 1,
    });
  });
  button('start', W / 2 - 150, 606, 300, 62, '▶  Start Run', { size: 28 });
  text(`Seed: ${G.seedText}   ·   Enter to start   ·   H for help`, W / 2, 692, 17, 'rgba(255,255,255,0.8)');
}

function drawReward(now) {
  drawBackground(ctx, W, H, now, G.battleIndex);
  ctx.fillStyle = 'rgba(8,4,18,0.55)';
  ctx.fillRect(0, 0, W, H);
  shadowText('VICTORY!', W / 2, 128, 64, '#ffd166');
  shadowText(`Battle ${G.battleIndex + 1} cleared · HP ${G.hero.hp}/${G.hero.maxHp} · Score ${score()}`, W / 2, 182, 25);
  shadowText('Choose a card to add to your deck', W / 2, 228, 26, '#f2e6cf');
  G.rewardRects = [];
  G.reward.forEach((id, i) => {
    const x = W / 2 - 330 + i * 240;
    const y = 268;
    const hovered = G.mouse && G.mouse.x >= x && G.mouse.x <= x + 200 && G.mouse.y >= y && G.mouse.y <= y + 282;
    G.rewardRects.push({ x, y, w: 200, h: 282, index: i });
    drawCard({ def: CARDS[id] }, x, y - (hovered ? 14 : 0), 200, 282, { lifted: hovered, hotkey: String(i + 1) });
  });
  button('skipReward', W / 2 - 110, 592, 220, 50, 'Skip reward', { size: 21, fill: '#33304d', hover: '#4a4570' });
}

function drawEnd(now) {
  drawBackground(ctx, W, H, now, G.wonRun ? 0 : 4);
  if (G.wonRun) {
    drawHero(ctx, W / 2, 330, 1.35, now, false);
    burst(W / 2 + (Math.random() * 500 - 250), 200 + Math.random() * 160,
      ['#ffd166', '#ff9a3c', '#7be495', '#9fd0ff'][Math.floor(Math.random() * 4)], 3);
  } else {
    drawEnemy(ctx, ENEMIES[G.battleIndex].shape, ENEMIES[G.battleIndex].hue, W / 2, 320, 1.3, now, false, false);
  }
  ctx.save();
  ctx.shadowColor = 'rgba(0,0,0,0.85)';
  ctx.shadowBlur = 16;
  text(G.wonRun ? 'THE TYRANT FALLS!' : 'YOUR EMBER FADES…', W / 2, 118, 58, G.wonRun ? '#ffd166' : '#ff8a8a');
  ctx.restore();
  shadowText(G.wonRun ? 'You conquered all five battles.' : `Fell in battle ${G.battleIndex + 1} of ${ENEMIES.length} against ${ENEMIES[G.battleIndex].name}.`,
    W / 2, 168, 25, '#f2e6cf');
  // Stats panel
  const px = W / 2 - 260, py = 452;
  roundRect(ctx, px, py, 520, 150, 16);
  ctx.fillStyle = 'rgba(10,6,20,0.78)';
  ctx.fill();
  ctx.strokeStyle = 'rgba(255,209,102,0.6)';
  ctx.lineWidth = 2;
  ctx.stroke();
  shadowText(`FINAL SCORE  ${score()}`, W / 2, py + 40, 40, '#ffe27a');
  text(`Battles won ${G.battlesWon}/${ENEMIES.length}   ·   Cards played ${G.cardsPlayed}   ·   Turns ${G.turnsTaken}`, W / 2, py + 86, 20, '#e8e2d4');
  text(`Deck size ${G.deck.length}   ·   HP left ${Math.max(0, G.hero.hp)}/${G.hero.maxHp}   ·   Seed ${G.seedText}`, W / 2, py + 118, 19, '#c8ccd8');
  button('again', W / 2 - 150, 624, 300, 56, '↻  Play Again', { size: 26 });
}

function drawHelp() {
  ctx.fillStyle = 'rgba(5,3,14,0.82)';
  ctx.fillRect(0, 0, W, H);
  const x = W / 2 - 430, y = 84;
  roundRect(ctx, x, y, 860, 552, 18);
  ctx.fillStyle = '#1d1633';
  ctx.fill();
  ctx.strokeStyle = '#ffd166';
  ctx.lineWidth = 2.5;
  ctx.stroke();
  text('How to play Emberfall Deck', W / 2, y + 44, 34, '#ffd166');
  const lines = [
    'Climb five battles and slay the Ember Tyrant. Your HP and deck carry over;',
    'after each victory you heal 10 HP and add 1 of 3 offered cards to your deck.',
    '',
    'Each turn you have 3 Energy and draw 5 cards. Click a card (or press 1–9)',
    'to play it. The bubble above the enemy shows its next move — plan around it!',
    'Block absorbs damage but fades at the start of your next turn.',
    '',
    'Poison ticks at the start of the victim’s turn and then fades by 1.',
    'Weak: deal 25% less damage.   Vulnerable: take 50% more damage.',
    'Strength adds damage to every hit; Dexterity adds Block to every guard card.',
    'Multi-hit cards love Strength — and fear enemy Block only once per hit.',
    '',
    'Keys: 1–9 play card · Space/E end turn · H help · P pause · M mute · Esc close',
    'Add ?seed=anything to the address for a repeatable run.',
  ];
  lines.forEach((l, i) => text(l, W / 2, y + 104 + i * 31, 20.5, '#f2e6cf', 'center', 'normal'));
  button('closeOverlay', W / 2 - 110, y + 478, 220, 50, 'Close (Esc)', { size: 21 });
}

function drawPause() {
  ctx.fillStyle = 'rgba(5,3,14,0.72)';
  ctx.fillRect(0, 0, W, H);
  shadowText('PAUSED', W / 2, 268, 62, '#ffd166');
  shadowText(`Battle ${G.battleIndex + 1} of ${ENEMIES.length} · Score ${score()} · HP ${Math.max(0, G.hero.hp)}/${G.hero.maxHp}`, W / 2, 330, 24);
  button('resume', W / 2 - 140, 380, 280, 56, 'Resume (P)', { size: 24 });
  button('restart', W / 2 - 140, 452, 280, 56, 'Restart run', { size: 24, fill: '#33304d', hover: '#4a4570' });
  button('quitTitle', W / 2 - 140, 524, 280, 56, 'Quit to title', { size: 24, fill: '#33304d', hover: '#4a4570' });
}

function drawFx(now) {
  G.floaters = G.floaters.filter((f) => now - f.born < 1150);
  for (const f of G.floaters) {
    const age = (now - f.born) / 1150;
    ctx.save();
    ctx.globalAlpha = 1 - age * age;
    ctx.shadowColor = 'rgba(0,0,0,0.85)';
    ctx.shadowBlur = 5;
    text(f.text, f.x, f.y - age * 74, f.size, f.color);
    ctx.restore();
  }
  G.particles = G.particles.filter((p) => (now - p.born) / 1000 < p.life);
  for (const p of G.particles) {
    const dt = (now - p.born) / 1000;
    ctx.save();
    ctx.globalAlpha = Math.max(0, 1 - dt / p.life);
    ctx.fillStyle = p.color;
    ctx.beginPath();
    ctx.arc(p.x + p.vx * dt, p.y + p.vy * dt + 260 * dt * dt, p.r, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }
  if (G.message && now < G.messageUntil) {
    ctx.font = 'bold 24px Georgia, serif';
    const w = ctx.measureText(G.message).width + 48;
    roundRect(ctx, W / 2 - w / 2, 196, w, 46, 23);
    ctx.fillStyle = 'rgba(10,6,20,0.82)';
    ctx.fill();
    ctx.strokeStyle = 'rgba(255,209,102,0.7)';
    ctx.lineWidth = 1.5;
    ctx.stroke();
    text(G.message, W / 2, 220, 24, '#ffe9b8');
  }
}

function frame(now) {
  G.buttons = [];
  ctx.save();
  if (G.shake > 0.2) {
    ctx.translate((Math.random() - 0.5) * G.shake, (Math.random() - 0.5) * G.shake);
    G.shake *= 0.86;
  } else G.shake = 0;
  if (G.screen === 'title') drawTitle(now);
  else if (G.screen === 'battle') drawBattle(now);
  else if (G.screen === 'reward') drawReward(now);
  else if (G.screen === 'end') drawEnd(now);
  ctx.restore();
  drawTopBar();
  drawFx(now);
  if (G.overlay === 'help') drawHelp();
  else if (G.overlay === 'pause') drawPause();
  requestAnimationFrame(frame);
}

// ------------------------------------------------------------------- input

function toGameCoords(ev) {
  const rect = canvas.getBoundingClientRect();
  const src = ev.touches ? ev.touches[0] : ev;
  return {
    x: (src.clientX - rect.left) * (W / rect.width),
    y: (src.clientY - rect.top) * (H / rect.height),
  };
}

canvas.addEventListener('mousemove', (ev) => {
  G.mouse = toGameCoords(ev);
  G.hover = -1;
  if (G.screen === 'battle' && !G.overlay) {
    // Topmost (rightmost) card wins where the fan overlaps.
    for (let i = G.cardRects.length - 1; i >= 0; i--) {
      const r = G.cardRects[i];
      if (G.mouse.x >= r.x && G.mouse.x <= r.x + r.w && G.mouse.y >= r.y && G.mouse.y <= r.y + 190) {
        G.hover = r.index;
        break;
      }
    }
  }
  canvas.style.cursor = G.hover >= 0 ? 'pointer' : 'default';
});

function handlePress(p) {
  unlockAudio();
  for (let i = G.buttons.length - 1; i >= 0; i--) {
    const btn = G.buttons[i];
    if (p.x >= btn.x && p.x <= btn.x + btn.w && p.y >= btn.y && p.y <= btn.y + btn.h) {
      if (!btn.disabled) pressButton(btn.id);
      return;
    }
  }
  if (G.overlay) return;
  if (G.screen === 'battle') {
    for (let i = G.cardRects.length - 1; i >= 0; i--) {
      const r = G.cardRects[i];
      if (p.x >= r.x && p.x <= r.x + r.w && p.y >= r.y && p.y <= r.y + r.h) {
        playCardAt(r.index);
        return;
      }
    }
  } else if (G.screen === 'reward') {
    for (const r of G.rewardRects) {
      if (p.x >= r.x && p.x <= r.x + r.w && p.y >= r.y - 14 && p.y <= r.y + r.h) {
        chooseReward(r.index);
        return;
      }
    }
  }
}

function pressButton(id) {
  sfx.click();
  if (id === 'start' || id === 'again' || id === 'restart') { G.overlay = null; startRun(); }
  else if (id === 'endTurn') endTurn();
  else if (id === 'skipReward') chooseReward(-1);
  else if (id === 'help') G.overlay = G.overlay === 'help' ? null : 'help';
  else if (id === 'pause') { if (G.screen !== 'title') G.overlay = G.overlay === 'pause' ? null : 'pause'; }
  else if (id === 'resume' || id === 'closeOverlay') G.overlay = null;
  else if (id === 'quitTitle') { G.overlay = null; G.screen = 'title'; }
  else if (id === 'mute') setMuted(!isMuted());
}

canvas.addEventListener('mousedown', (ev) => handlePress(toGameCoords(ev)));
canvas.addEventListener('touchstart', (ev) => { ev.preventDefault(); handlePress(toGameCoords(ev)); }, { passive: false });

window.addEventListener('keydown', (ev) => {
  const k = ev.key.toLowerCase();
  if (k === 'm') { setMuted(!isMuted()); return; }
  if (k === 'h' || k === '?') { G.overlay = G.overlay === 'help' ? null : 'help'; return; }
  if (k === 'escape') { G.overlay = null; return; }
  if (k === 'p') { if (G.screen !== 'title') G.overlay = G.overlay === 'pause' ? null : 'pause'; return; }
  if (G.overlay) return;
  unlockAudio();
  if (G.screen === 'title' && (k === 'enter' || k === ' ')) { ev.preventDefault(); startRun(); return; }
  if (G.screen === 'end' && (k === 'enter' || k === 'r')) { startRun(); return; }
  if (G.screen === 'reward') {
    const n = parseInt(k, 10);
    if (n >= 1 && n <= 3) chooseReward(n - 1);
    else if (k === 's') chooseReward(-1);
    return;
  }
  if (G.screen === 'battle') {
    if (k === ' ' || k === 'e') { ev.preventDefault(); endTurn(); return; }
    const n = parseInt(k, 10);
    if (!Number.isNaN(n)) playCardAt(n === 0 ? 9 : n - 1);
  }
});

// ------------------------------------------------------- screenshot staging
// ?shot=title|battle|boss|reward|victory stages a deterministic scene so the
// bundled screenshots show real gameplay states.
function stageShot() {
  if (!shotMode || shotMode === 'title') return;
  startRun();
  if (shotMode === 'battle') {
    // Play a couple of cards so the frame shows a fight in progress.
    const b = G.battle;
    b.hand = ['strike', 'guard', 'venom', 'twin', 'focus'].map((id, i) => ({ uid: 9000 + i, id, def: CARDS[id] }));
    b.enemy.hp = 24;
    b.enemy.poison = 3;
    b.enemy.vuln = 2;
    b.block = 8;
    b.str = 1;
    G.hero.hp = 58;
    G.battlesWon = 0;
    floater('-9', 950, 240, '#ffd166', 44);
    burst(950, 320, '#ffb347', 18);
    G.message = '';
  } else if (shotMode === 'boss') {
    G.battlesWon = 4;
    G.deck = [...starterDeck(), 'whirl', 'execution', 'aegis', 'warcry'];
    G.hero.hp = 47;
    startBattle(4);
    const b = G.battle;
    b.hand = ['whirl', 'execution', 'ironwall', 'plague', 'jab'].map((id, i) => ({ uid: 9100 + i, id, def: CARDS[id] }));
    b.enemy.hp = 86;
    b.enemy.str = 3;
    b.enemy.poison = 5;
    b.block = 12;
    b.str = 2;
    floater('-15', 950, 230, '#ffd166', 46);
    burst(950, 310, '#ff9a3c', 22);
    G.message = '';
  } else if (shotMode === 'reward') {
    G.battlesWon = 1;
    G.hero.hp = 61;
    G.reward = ['whirl', 'phoenix', 'twin'];
    G.screen = 'reward';
    G.message = '';
  } else if (shotMode === 'victory') {
    G.battlesWon = 5;
    G.wonRun = true;
    G.battleIndex = 4;
    G.hero.hp = 38;
    G.deck = [...starterDeck(), 'whirl', 'aegis', 'twin', 'warcry'];
    G.cardsPlayed = 47;
    G.turnsTaken = 21;
    G.screen = 'end';
    G.message = '';
  }
}

stageShot();
requestAnimationFrame(frame);

// Debug / playtest hooks (also handy for curious players in the console).
window.__game = {
  state: () => ({
    screen: G.screen, overlay: G.overlay, battleIndex: G.battleIndex,
    battlesWon: G.battlesWon, wonRun: G.wonRun, score: score(),
    heroHp: G.hero.hp, deckSize: G.deck.length,
    hand: G.battle ? G.battle.hand.map((c) => c.id) : [],
    energy: G.battle ? G.battle.energy : null,
    enemyHp: G.battle ? G.battle.enemy.hp : null,
    enemyName: G.battle ? G.battle.enemy.name : null,
    intent: G.battle ? G.battle.enemy.intent.label : null,
    turn: G.battle ? G.battle.turn : null,
    reward: [...G.reward],
  }),
  start: () => startRun(),
  play: (i) => playCardAt(i),
  endTurn: () => endTurn(),
  choose: (i) => chooseReward(i),
};
