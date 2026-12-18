// state.js — duel rules: turns, energy, resonance, statuses, dragon intent AI.
// The renderer reads this state; main.js wires clicks and keys into it.

import { BOSSES, STARTER_DECK, cardById, elementAdvantage } from './cards.js';

export function makeRng(seed) {
  let s = (seed >>> 0) || 1;
  return () => {
    s = (s * 1664525 + 1013904223) >>> 0;
    return s / 4294967296;
  };
}

function shuffled(list, rng) {
  const a = [...list];
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

export function newCampaign(seed = Date.now() % 100000) {
  return {
    seed,
    rng: makeRng(seed),
    duelIndex: 0,
    score: 0,
    wins: 0,
    deckIds: [...STARTER_DECK],
    heroMaxHp: 60,
    heroHp: 60,
    phase: 'title', // title | duel | draft | victory | defeat
    duel: null,
    draftChoices: [],
    message: '',
  };
}

export function startDuel(game) {
  const boss = BOSSES[game.duelIndex];
  game.phase = 'duel';
  game.duel = {
    boss,
    bossHp: boss.hp,
    bossShield: 0,
    heroShield: 0,
    burn: 0,
    venom: 0,
    weaken: 0,
    turn: 1,
    energy: 3,
    maxEnergy: 3,
    hand: [],
    drawPile: shuffled(game.deckIds, game.rng),
    discardPile: [],
    playedThisTurn: [],
    combo: 0,
    intent: null,
    busy: false,
    log: [`${boss.name} ${boss.taunt}`],
  };
  drawCards(game, 5);
  chooseIntent(game);
  return game.duel;
}

export function drawCards(game, count) {
  const d = game.duel;
  let drawn = 0;
  for (let i = 0; i < count; i++) {
    if (d.hand.length >= 7) break;
    if (d.drawPile.length === 0) {
      if (d.discardPile.length === 0) break;
      d.drawPile = shuffled(d.discardPile, game.rng);
      d.discardPile = [];
      pushLog(game, 'Discard shuffled back into the deck.');
    }
    d.hand.push(d.drawPile.pop());
    drawn++;
  }
  return drawn;
}

export function pushLog(game, line) {
  game.duel.log.unshift(line);
  game.duel.log = game.duel.log.slice(0, 4);
}

// The dragon telegraphs its next move so the player can counter it:
// it guards when hurt, charges a heavy breath every third turn,
// and otherwise strikes — harder as the campaign climbs.
export function chooseIntent(game) {
  const d = game.duel;
  const boss = d.boss;
  const hpFrac = d.bossHp / boss.hp;
  if (d.turn % 3 === 0) {
    d.intent = { kind: 'breath', icon: '🌋', amount: boss.attack + 7, text: `Breath ${boss.attack + 7}` };
  } else if (hpFrac < 0.4 && game.rng() < 0.55) {
    d.intent = { kind: 'guard', icon: '🛡', amount: 10 + game.duelIndex * 3, text: `Guard +${10 + game.duelIndex * 3}` };
  } else if (game.rng() < 0.22) {
    d.intent = { kind: 'hex', icon: '☠', amount: 3 + game.duelIndex, text: `Hex ${3 + game.duelIndex}/turn` };
  } else {
    const amount = boss.attack + Math.floor(game.rng() * 4);
    d.intent = { kind: 'strike', icon: '⚔', amount, text: `Strike ${amount}` };
  }
  return d.intent;
}

function damageBoss(game, raw, element) {
  const d = game.duel;
  const mult = elementAdvantage(element, d.boss.element);
  let amount = Math.round(raw * mult);
  const blocked = Math.min(d.bossShield, amount);
  d.bossShield -= blocked;
  amount -= blocked;
  d.bossHp = Math.max(0, d.bossHp - amount);
  return { amount, blocked, mult };
}

function damageHero(game, raw) {
  const d = game.duel;
  let amount = Math.max(0, raw);
  const blocked = Math.min(d.heroShield, amount);
  d.heroShield -= blocked;
  amount -= blocked;
  game.heroHp = Math.max(0, game.heroHp - amount);
  return { amount, blocked };
}

// Playing two cards of one element in a turn triggers Resonance:
// the second card hits 50% harder (or shields/heals 50% more).
export function resonanceArmed(game, card) {
  return game.duel.playedThisTurn.some((id) => cardById(id)?.element === card.element);
}

export function playCard(game, handIndex) {
  const d = game.duel;
  const id = d.hand[handIndex];
  const card = cardById(id);
  if (!card || d.busy || game.phase !== 'duel') return null;
  if (card.cost > d.energy) return { error: 'energy', card };

  const resonance = resonanceArmed(game, card);
  const boost = resonance ? 1.5 : 1;
  d.energy -= card.cost;
  d.hand.splice(handIndex, 1);
  d.discardPile.push(id);
  d.playedThisTurn.push(id);
  d.combo += 1;

  const events = [];
  if (card.kind === 'strike' || card.kind === 'surge' || card.kind === 'hex') {
    const hit = damageBoss(game, Math.round(card.power * boost), card.element);
    events.push({ type: 'boss-hit', amount: hit.amount, blocked: hit.blocked, mult: hit.mult, resonance });
    pushLog(game, `${card.name} hits for ${hit.amount}${hit.mult > 1 ? ' — element advantage!' : ''}${resonance ? ' Resonance!' : ''}`);
  }
  if (card.kind === 'guard') {
    const gained = Math.round(card.power * boost);
    d.heroShield += gained;
    events.push({ type: 'hero-shield', amount: gained, resonance });
    pushLog(game, `${card.name}: +${gained} Shield${resonance ? ' (Resonance)' : ''}.`);
  }
  if (card.kind === 'mend') {
    const healed = Math.min(game.heroMaxHp - game.heroHp, Math.round(card.power * boost));
    game.heroHp += healed;
    events.push({ type: 'hero-heal', amount: healed, resonance });
    pushLog(game, `${card.name}: healed ${healed} HP.`);
  }
  if (card.burn) { d.burn += card.burn; events.push({ type: 'status', text: `Burn ${d.burn}` }); }
  if (card.venom) { d.venom += card.venom; events.push({ type: 'status', text: `Venom ${d.venom}` }); }
  if (card.weaken) { d.weaken += card.weaken; events.push({ type: 'status', text: `Weakened −${d.weaken}` }); }
  if (card.shield) { d.heroShield += card.shield; events.push({ type: 'hero-shield', amount: card.shield }); }
  if (card.heal) {
    const healed = Math.min(game.heroMaxHp - game.heroHp, card.heal);
    game.heroHp += healed;
    events.push({ type: 'hero-heal', amount: healed });
  }
  if (card.energy) { d.energy += card.energy; events.push({ type: 'energy', amount: card.energy }); }
  if (card.draw) {
    const n = drawCards(game, card.draw);
    events.push({ type: 'draw', amount: n });
    pushLog(game, `${card.name}: drew ${n}.`);
  }
  game.score += card.cost * 10 + (resonance ? 25 : 0);
  if (d.bossHp <= 0) events.push({ type: 'boss-down' });
  return { card, resonance, events };
}

export function endTurn(game) {
  const d = game.duel;
  if (d.busy || game.phase !== 'duel') return [];
  const events = [];

  // Statuses tick on the dragon first: burn and venom reward patience.
  const tick = d.burn + d.venom;
  if (tick > 0 && d.bossHp > 0) {
    d.bossHp = Math.max(0, d.bossHp - tick);
    events.push({ type: 'boss-hit', amount: tick, status: true });
    pushLog(game, `Burn & venom sear ${d.boss.name} for ${tick}.`);
    d.burn = Math.max(0, d.burn - 1);
  }
  if (d.bossHp <= 0) { events.push({ type: 'boss-down' }); return events; }

  // Then the telegraphed intent lands — unless Root Snare weakened it.
  const intent = d.intent;
  if (intent.kind === 'guard') {
    d.bossShield += intent.amount;
    events.push({ type: 'boss-shield', amount: intent.amount });
    pushLog(game, `${d.boss.name} coils behind +${intent.amount} Shield.`);
  } else if (intent.kind === 'hex') {
    d.heroHex = (d.heroHex || 0) + intent.amount;
    events.push({ type: 'status', text: `You are hexed ${d.heroHex}/turn` });
    pushLog(game, `${d.boss.name} hexes you for ${intent.amount} a turn.`);
  } else {
    const raw = Math.max(0, intent.amount - d.weaken);
    const hit = damageHero(game, raw);
    events.push({ type: 'hero-hit', amount: hit.amount, blocked: hit.blocked, breath: intent.kind === 'breath' });
    pushLog(game, intent.kind === 'breath'
      ? `${d.boss.name} breathes ruin: ${hit.amount} through your shield!`
      : `${d.boss.name} strikes for ${hit.amount}${hit.blocked ? ` (${hit.blocked} blocked)` : ''}.`);
  }
  d.weaken = 0;
  if (d.heroHex) {
    game.heroHp = Math.max(0, game.heroHp - d.heroHex);
    events.push({ type: 'hero-hit', amount: d.heroHex, status: true });
  }
  if (game.heroHp <= 0) { events.push({ type: 'hero-down' }); return events; }

  // Fresh turn: shield fades, energy grows a little every two duels.
  d.discardPile.push(...d.hand);
  d.hand = [];
  d.playedThisTurn = [];
  d.combo = 0;
  d.heroShield = Math.floor(d.heroShield / 2);
  d.turn += 1;
  d.maxEnergy = Math.min(5, 3 + Math.floor(game.duelIndex / 2) + (d.turn > 6 ? 1 : 0));
  d.energy = d.maxEnergy;
  drawCards(game, 5);
  chooseIntent(game);
  events.push({ type: 'new-turn', turn: d.turn });
  return events;
}

export function winDuel(game) {
  const boss = game.duel.boss;
  game.wins += 1;
  game.score += 300 + game.duelIndex * 150 + game.heroHp * 5;
  if (game.duelIndex >= BOSSES.length - 1) {
    game.phase = 'victory';
    return 'victory';
  }
  // Draft: pick 1 of 3 new cards, and mend a little between duels.
  const pool = ['wildfire', 'thunder-maw', 'abyss-jaw', 'quake-stomp', 'venom-fang',
    'deep-current', 'granite-hide', 'heart-of-coals', 'root-snare', 'gem-hoard',
    'mist-shroud', 'ember-breath'];
  const picks = shuffled(pool, game.rng).slice(0, 3);
  game.draftChoices = picks;
  game.heroHp = Math.min(game.heroMaxHp, game.heroHp + 14);
  game.phase = 'draft';
  game.message = `${boss.name} bows to your hand!`;
  return 'draft';
}

export function takeDraftCard(game, cardId) {
  if (cardId) game.deckIds.push(cardId);
  game.duelIndex += 1;
  startDuel(game);
}

export function loseDuel(game) {
  game.phase = 'defeat';
  game.message = `${game.duel.boss.name} keeps the hoard… this time.`;
}
