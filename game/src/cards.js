// Emberfall Deck — card catalogue, enemy roster and the pure battle engine.
// No DOM here: the same rules drive the canvas UI and the headless playtest.

export function hashSeed(str) {
  let h = 2166136261 >>> 0;
  for (let i = 0; i < str.length; i++) {
    h ^= str.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return h >>> 0;
}

export function makeRng(seed) {
  let s = (seed >>> 0) || 1;
  const next = () => {
    s ^= s << 13; s >>>= 0;
    s ^= s >> 17;
    s ^= s << 5; s >>>= 0;
    return s / 4294967296;
  };
  next.int = (n) => Math.floor(next() * n);
  next.range = (a, b) => a + Math.floor(next() * (b - a + 1));
  next.pick = (arr) => arr[Math.floor(next() * arr.length)];
  next.shuffle = (arr) => {
    for (let i = arr.length - 1; i > 0; i--) {
      const j = Math.floor(next() * (i + 1));
      [arr[i], arr[j]] = [arr[j], arr[i]];
    }
    return arr;
  };
  return next;
}

// type: attack | guard | skill.  fx is a list of effect tuples applied in order.
//   ['dmg', n]        damage to the enemy (strength / vulnerable / weak apply)
//   ['dmgAll', n]     same, reserved for flavour text parity
//   ['block', n]      block for the hero (dexterity applies)
//   ['draw', n]       draw cards
//   ['energy', n]     gain energy this turn
//   ['poison', n]     poison stacks on the enemy (ticks at its turn start)
//   ['weak', n]       enemy deals 25% less for n turns
//   ['vuln', n]       enemy takes 50% more for n turns
//   ['str', n]        permanent strength for this battle
//   ['dex', n]        permanent dexterity for this battle
//   ['heal', n]       heal the hero
//   ['self', n]       hero loses n HP (unblockable) — the price of dark bargains
//   ['hits', n, m]    n hits of m damage
export const CARDS = {
  strike:    { name: 'Ember Strike', type: 'attack', cost: 1, rarity: 'basic',  icon: 'sword',  text: 'Deal 6 damage.', fx: [['dmg', 6]] },
  guard:     { name: 'Ashen Guard',  type: 'guard',  cost: 1, rarity: 'basic',  icon: 'shield', text: 'Gain 5 Block.', fx: [['block', 5]] },
  jab:       { name: 'Quick Jab',    type: 'attack', cost: 0, rarity: 'common', icon: 'fist',   text: 'Deal 3 damage. Draw 1 card.', fx: [['dmg', 3], ['draw', 1]] },
  cleave:    { name: 'Cinder Cleave',type: 'attack', cost: 2, rarity: 'common', icon: 'axe',    text: 'Deal 11 damage.', fx: [['dmg', 11]] },
  brace:     { name: 'Stone Brace',  type: 'guard',  cost: 2, rarity: 'common', icon: 'wall',   text: 'Gain 12 Block.', fx: [['block', 12]] },
  venom:     { name: 'Venom Needle', type: 'skill',  cost: 1, rarity: 'common', icon: 'drop',   text: 'Apply 4 Poison.', fx: [['poison', 4]] },
  sapping:   { name: 'Sapping Hex',  type: 'skill',  cost: 1, rarity: 'common', icon: 'moon',   text: 'Apply 2 Weak. Draw 1 card.', fx: [['weak', 2], ['draw', 1]] },
  expose:    { name: 'Expose Flaw',  type: 'skill',  cost: 1, rarity: 'common', icon: 'eye',    text: 'Apply 2 Vulnerable.', fx: [['vuln', 2]] },
  focus:     { name: 'Battle Focus', type: 'skill',  cost: 1, rarity: 'common', icon: 'flame',  text: 'Gain 1 Strength.', fx: [['str', 1]] },
  footwork:  { name: 'Footwork',     type: 'skill',  cost: 1, rarity: 'common', icon: 'boot',   text: 'Gain 1 Dexterity.', fx: [['dex', 1]] },
  secondwind:{ name: 'Second Wind',  type: 'skill',  cost: 1, rarity: 'common', icon: 'leaf',   text: 'Heal 5 HP. Draw 1 card.', fx: [['heal', 5], ['draw', 1]] },
  twin:      { name: 'Twin Fangs',   type: 'attack', cost: 1, rarity: 'uncommon', icon: 'fang', text: 'Deal 4 damage twice.', fx: [['hits', 2, 4]] },
  riposte:   { name: 'Riposte',      type: 'attack', cost: 1, rarity: 'uncommon', icon: 'blade', text: 'Deal 5 damage. Gain 5 Block.', fx: [['dmg', 5], ['block', 5]] },
  surge:     { name: 'Mana Surge',   type: 'skill',  cost: 0, rarity: 'uncommon', icon: 'spark', text: 'Gain 2 Energy. Exhaust.', fx: [['energy', 2]], exhaust: true },
  bloodpact: { name: 'Blood Pact',   type: 'skill',  cost: 0, rarity: 'uncommon', icon: 'heart', text: 'Lose 3 HP. Draw 3 cards.', fx: [['self', 3], ['draw', 3]] },
  heavy:     { name: 'Mountain Blow',type: 'attack', cost: 3, rarity: 'uncommon', icon: 'hammer',text: 'Deal 20 damage.', fx: [['dmg', 20]] },
  aegis:     { name: 'Aegis Ward',   type: 'guard',  cost: 2, rarity: 'uncommon', icon: 'aegis', text: 'Gain 9 Block. Draw 1 card.', fx: [['block', 9], ['draw', 1]] },
  plague:    { name: 'Plague Bloom', type: 'skill',  cost: 2, rarity: 'uncommon', icon: 'bloom', text: 'Apply 7 Poison. Apply 1 Weak.', fx: [['poison', 7], ['weak', 1]] },
  whirl:     { name: 'Ember Whirl',  type: 'attack', cost: 2, rarity: 'rare',   icon: 'whirl',  text: 'Deal 5 damage 3 times.', fx: [['hits', 3, 5]] },
  execution: { name: 'Execution',    type: 'attack', cost: 2, rarity: 'rare',   icon: 'skull',  text: 'Deal 14 damage. +10 if the enemy is Vulnerable.', fx: [['dmg', 14], ['execBonus', 10]] },
  phoenix:   { name: 'Phoenix Heart',type: 'skill',  cost: 2, rarity: 'rare',   icon: 'phoenix',text: 'Heal 12 HP. Gain 8 Block. Exhaust.', fx: [['heal', 12], ['block', 8]], exhaust: true },
  warcry:    { name: 'War Cry',      type: 'skill',  cost: 1, rarity: 'rare',   icon: 'horn',   text: 'Gain 2 Strength. Draw 2 cards.', fx: [['str', 2], ['draw', 2]] },
  ironwall:  { name: 'Iron Bulwark', type: 'guard',  cost: 3, rarity: 'rare',   icon: 'fort',   text: 'Gain 22 Block.', fx: [['block', 22]] },
};

export const REWARD_POOL = Object.keys(CARDS).filter((id) => CARDS[id].rarity !== 'basic');

export function starterDeck() {
  return ['strike', 'strike', 'strike', 'strike', 'strike',
          'guard', 'guard', 'guard', 'guard',
          'jab', 'venom'];
}

// Enemy moves: {kind:'attack', dmg, hits} | {kind:'guard', block} |
// {kind:'buff', str} | {kind:'debuff', weak|vuln} | {kind:'venom', poison}
export const ENEMIES = [
  { name: 'Cinder Imp',      hp: 34,  hue: 18,  shape: 'imp',    moves: [
    { kind: 'attack', dmg: 6, hits: 1, label: 'Claw' },
    { kind: 'attack', dmg: 4, hits: 2, label: 'Double Scratch' },
    { kind: 'guard', block: 6, label: 'Curl Up' } ] },
  { name: 'Mire Brute',      hp: 52,  hue: 95,  shape: 'brute',  moves: [
    { kind: 'attack', dmg: 9, hits: 1, label: 'Club Smash' },
    { kind: 'buff', str: 2, label: 'Flex' },
    { kind: 'attack', dmg: 7, hits: 1, label: 'Shoulder Bash' } ] },
  { name: 'Hexweaver',       hp: 58,  hue: 275, shape: 'witch',  moves: [
    { kind: 'debuff', weak: 2, label: 'Withering Curse' },
    { kind: 'attack', dmg: 8, hits: 1, label: 'Hex Bolt' },
    { kind: 'venom', poison: 3, label: 'Venom Mist' },
    { kind: 'attack', dmg: 5, hits: 2, label: 'Twin Hexes' } ] },
  { name: 'Obsidian Knight', hp: 78,  hue: 220, shape: 'knight', moves: [
    { kind: 'attack', dmg: 11, hits: 1, label: 'Greatsword' },
    { kind: 'guard', block: 12, label: 'Shield Wall' },
    { kind: 'attack', dmg: 6, hits: 2, label: 'Twin Cuts' },
    { kind: 'buff', str: 2, label: 'Oath of Iron' } ] },
  { name: 'The Ember Tyrant', hp: 108, hue: 0,  shape: 'tyrant', boss: true, moves: [
    { kind: 'attack', dmg: 13, hits: 1, label: 'Tyrant Slam' },
    { kind: 'attack', dmg: 6, hits: 3, label: 'Ember Barrage' },
    { kind: 'buff', str: 3, label: 'Rage' },
    { kind: 'guard', block: 14, label: 'Molten Shell' },
    { kind: 'debuff', vuln: 2, label: 'Searing Gaze' } ] },
];

let uidCounter = 1;
export function makeCard(id) {
  return { uid: uidCounter++, id, def: CARDS[id] };
}

export class Battle {
  constructor(rng, enemyDef, hero, deckIds) {
    this.rng = rng;
    this.hero = hero; // {hp, maxHp} shared across the run
    this.enemy = {
      name: enemyDef.name, shape: enemyDef.shape, hue: enemyDef.hue,
      boss: !!enemyDef.boss, moves: enemyDef.moves,
      hp: enemyDef.hp, maxHp: enemyDef.hp, block: 0,
      poison: 0, weak: 0, vuln: 0, str: 0, intent: null,
    };
    this.drawPile = rng.shuffle(deckIds.map(makeCard));
    this.hand = [];
    this.discard = [];
    this.exhausted = [];
    this.energy = 3;
    this.maxEnergy = 3;
    this.block = 0;
    this.str = 0;
    this.dex = 0;
    this.heroWeak = 0;
    this.heroVuln = 0;
    this.heroPoison = 0;
    this.turn = 1;
    this.over = null; // 'won' | 'lost'
    this.log = [];
    this.events = []; // {kind, amount, target} for UI animation
    this.pickIntent();
    this.drawCards(5);
  }

  emit(kind, amount, target) {
    this.events.push({ kind, amount, target });
  }

  pickIntent() {
    const moves = this.enemy.moves;
    let move = this.rng.pick(moves);
    // Avoid the same non-attack move three times running; keeps fights readable.
    if (this.enemy.intent && move.kind === this.enemy.intent.kind && move.kind !== 'attack'
        && this.rng() < 0.7) {
      move = this.rng.pick(moves.filter((m) => m.kind === 'attack')) || move;
    }
    this.enemy.intent = move;
  }

  intentText() {
    const m = this.enemy.intent;
    if (!m) return '';
    const str = this.enemy.str;
    switch (m.kind) {
      case 'attack': {
        let d = m.dmg + str;
        if (this.enemy.weak > 0) d = Math.floor(d * 0.75);
        if (this.heroVuln > 0) d = Math.floor(d * 1.5);
        return m.hits > 1 ? `${d} x ${m.hits}` : `${d}`;
      }
      case 'guard': return `Block ${m.block}`;
      case 'buff': return `+${m.str} Str`;
      case 'debuff': return m.weak ? 'Weak' : 'Vuln';
      case 'venom': return `Poison ${m.poison}`;
      default: return '';
    }
  }

  drawCards(n) {
    for (let i = 0; i < n; i++) {
      if (this.hand.length >= 10) return;
      if (this.drawPile.length === 0) {
        if (this.discard.length === 0) return;
        this.drawPile = this.rng.shuffle(this.discard);
        this.discard = [];
        this.emit('shuffle', 0, 'hero');
      }
      this.hand.push(this.drawPile.pop());
    }
  }

  canPlay(card) {
    return !this.over && card.def.cost <= this.energy;
  }

  damageEnemy(base) {
    let d = base + this.str;
    if (this.heroWeak > 0) d = Math.floor(d * 0.75);
    if (this.enemy.vuln > 0) d = Math.floor(d * 1.5);
    d = Math.max(0, d);
    const blocked = Math.min(this.enemy.block, d);
    this.enemy.block -= blocked;
    const through = d - blocked;
    this.enemy.hp = Math.max(0, this.enemy.hp - through);
    this.emit('dmg', through, 'enemy');
    if (blocked > 0) this.emit('blocked', blocked, 'enemy');
    if (this.enemy.hp <= 0) this.over = 'won';
    return through;
  }

  damageHero(base) {
    let d = base + this.enemy.str;
    if (this.enemy.weak > 0) d = Math.floor(d * 0.75);
    if (this.heroVuln > 0) d = Math.floor(d * 1.5);
    d = Math.max(0, d);
    const blocked = Math.min(this.block, d);
    this.block -= blocked;
    const through = d - blocked;
    this.hero.hp = Math.max(0, this.hero.hp - through);
    this.emit('dmg', through, 'hero');
    if (blocked > 0) this.emit('blocked', blocked, 'hero');
    if (this.hero.hp <= 0) this.over = 'lost';
    return through;
  }

  playCard(card) {
    if (!this.canPlay(card)) return false;
    const idx = this.hand.indexOf(card);
    if (idx < 0) return false;
    this.hand.splice(idx, 1);
    this.energy -= card.def.cost;
    this.emit('play', card.def.cost, card.def.name);
    for (const fx of card.def.fx) {
      if (this.over) break;
      switch (fx[0]) {
        case 'dmg': this.damageEnemy(fx[1]); break;
        case 'hits': for (let i = 0; i < fx[1] && !this.over; i++) this.damageEnemy(fx[2]); break;
        case 'execBonus': if (this.enemy.vuln > 0) this.damageEnemy(fx[1]); break;
        case 'block': {
          const b = fx[1] + this.dex;
          this.block += b;
          this.emit('block', b, 'hero');
          break;
        }
        case 'draw': this.drawCards(fx[1]); break;
        case 'energy': this.energy += fx[1]; this.emit('energy', fx[1], 'hero'); break;
        case 'poison': this.enemy.poison += fx[1]; this.emit('poison', fx[1], 'enemy'); break;
        case 'weak': this.enemy.weak += fx[1]; this.emit('weak', fx[1], 'enemy'); break;
        case 'vuln': this.enemy.vuln += fx[1]; this.emit('vuln', fx[1], 'enemy'); break;
        case 'str': this.str += fx[1]; this.emit('str', fx[1], 'hero'); break;
        case 'dex': this.dex += fx[1]; this.emit('dex', fx[1], 'hero'); break;
        case 'heal': {
          const h = Math.min(fx[1], this.hero.maxHp - this.hero.hp);
          this.hero.hp += h;
          this.emit('heal', h, 'hero');
          break;
        }
        case 'self':
          this.hero.hp = Math.max(0, this.hero.hp - fx[1]);
          this.emit('dmg', fx[1], 'hero');
          if (this.hero.hp <= 0) this.over = 'lost';
          break;
        default: break;
      }
    }
    if (card.def.exhaust) this.exhausted.push(card);
    else this.discard.push(card);
    return true;
  }

  endTurn() {
    if (this.over) return;
    // Hand goes to discard, block fades at the start of the hero's next turn.
    this.discard.push(...this.hand);
    this.hand = [];
    const e = this.enemy;
    // Poison ticks before the enemy acts.
    if (e.poison > 0) {
      e.hp = Math.max(0, e.hp - e.poison);
      this.emit('poisonTick', e.poison, 'enemy');
      e.poison -= 1;
      if (e.hp <= 0) { this.over = 'won'; return; }
    }
    e.block = 0;
    const m = e.intent;
    if (m) {
      this.emit('enemyMove', 0, m.label);
      if (m.kind === 'attack') {
        for (let i = 0; i < m.hits && !this.over; i++) this.damageHero(m.dmg);
      } else if (m.kind === 'guard') {
        e.block += m.block;
        this.emit('block', m.block, 'enemy');
      } else if (m.kind === 'buff') {
        e.str += m.str;
        this.emit('str', m.str, 'enemy');
      } else if (m.kind === 'debuff') {
        if (m.weak) { this.heroWeak += m.weak; this.emit('weak', m.weak, 'hero'); }
        if (m.vuln) { this.heroVuln += m.vuln; this.emit('vuln', m.vuln, 'hero'); }
      } else if (m.kind === 'venom') {
        this.heroPoison += m.poison;
        this.emit('poison', m.poison, 'hero');
      }
    }
    if (this.over) return;
    // Status durations tick down at the end of the round.
    if (e.weak > 0) e.weak -= 1;
    if (e.vuln > 0) e.vuln -= 1;
    if (this.heroWeak > 0) this.heroWeak -= 1;
    if (this.heroVuln > 0) this.heroVuln -= 1;
    // Hero poison ticks as the new turn begins.
    if (this.heroPoison > 0) {
      this.hero.hp = Math.max(0, this.hero.hp - this.heroPoison);
      this.emit('poisonTick', this.heroPoison, 'hero');
      this.heroPoison -= 1;
      if (this.hero.hp <= 0) { this.over = 'lost'; return; }
    }
    this.turn += 1;
    this.block = 0;
    this.energy = this.maxEnergy;
    this.pickIntent();
    this.drawCards(5);
  }
}

export function rewardChoices(rng, count = 3) {
  const weighted = [];
  for (const id of REWARD_POOL) {
    const r = CARDS[id].rarity;
    const w = r === 'rare' ? 1 : r === 'uncommon' ? 3 : 5;
    for (let i = 0; i < w; i++) weighted.push(id);
  }
  const chosen = [];
  while (chosen.length < count) {
    const id = rng.pick(weighted);
    if (!chosen.includes(id)) chosen.push(id);
  }
  return chosen;
}

export function scoreFor(state) {
  const base = state.battlesWon * 400;
  const hpBonus = Math.max(0, state.hero.hp) * 10;
  const deckBonus = state.deck.length * 15;
  const winBonus = state.wonRun ? 1500 : 0;
  return base + hpBonus + deckBonus + winBonus;
}
