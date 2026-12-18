// main.js — wiring: screens (title / draft / victory / defeat), input, embers.
// Screenshot poses via ?shot=title|duel|victory|defeat&seed=N render real states.

import { BOSSES, cardById } from './cards.js';
import { newCampaign, startDuel, playCard, endTurn, winDuel, takeDraftCard, loseDuel } from './state.js';
import {
  renderAll, cardHtml, showBanner, floatText, shake, showPlayedCard,
  showOverlay, hideOverlay, elementWheelHtml,
} from './render.js';
import { sfx, setMuted, isMuted } from './audio.js';

const params = new URLSearchParams(location.search);
const seed = Number(params.get('seed')) || (Date.now() % 100000);
const game = newCampaign(seed);

const handlers = { onPlay: (index) => playFromHand(index) };

function refresh() { renderAll(game, handlers); }

function applyEvents(events) {
  for (const ev of events || []) {
    if (ev.type === 'boss-hit') {
      floatText(ev.blocked ? `-${ev.amount} (${ev.blocked} blocked)` : `-${ev.amount}`, 'boss', ev.mult > 1 ? 'float-big' : '');
      shake('boss'); sfx.strike();
      if (ev.resonance) { showBanner('RESONANCE! +50%', 'banner-gold'); sfx.resonance(); }
      if (ev.mult > 1) showBanner('Element advantage +50%!', 'banner-gold');
    }
    if (ev.type === 'hero-hit') { floatText(`-${ev.amount}`, 'hero', 'float-hurt'); shake('hero'); sfx.hurt(); }
    if (ev.type === 'hero-shield') { floatText(`🛡 +${ev.amount}`, 'hero', 'float-guard'); sfx.guard(); }
    if (ev.type === 'hero-heal') { floatText(`✚ +${ev.amount}`, 'hero', 'float-heal'); sfx.mend(); }
    if (ev.type === 'boss-shield') floatText(`🛡 +${ev.amount}`, 'boss', 'float-guard');
    if (ev.type === 'status') floatText(ev.text, 'boss', 'float-status');
    if (ev.type === 'draw') sfx.draw();
    if (ev.type === 'new-turn') { showBanner(`Turn ${ev.turn} — your move`, ''); sfx.turn(); }
  }
}

function playFromHand(index) {
  if (game.phase !== 'duel' || game.duel.busy) return;
  const result = playCard(game, index);
  if (!result) return;
  if (result.error === 'energy') {
    showBanner(`Not enough energy for ${result.card.name} (cost ${result.card.cost})`, 'banner-warn');
    sfx.denied();
    return;
  }
  sfx.play();
  showPlayedCard(result.card);
  applyEvents(result.events);
  refresh();
  if (result.events.some((e) => e.type === 'boss-down')) finishDuel(true);
}

function finishDuel(won) {
  game.duel.busy = true;
  refresh();
  if (won) {
    sfx.win();
    showBanner(`${game.duel.boss.name} is defeated!`, 'banner-gold');
    setTimeout(() => {
      const next = winDuel(game);
      refresh();
      if (next === 'victory') showVictory();
      else showDraft();
    }, 900);
  } else {
    sfx.lose();
    setTimeout(() => { loseDuel(game); refresh(); showDefeat(); }, 900);
  }
}

function endPlayerTurn() {
  if (game.phase !== 'duel' || game.duel.busy) return;
  const events = endTurn(game);
  applyEvents(events);
  refresh();
  if (events.some((e) => e.type === 'boss-down')) finishDuel(true);
  else if (events.some((e) => e.type === 'hero-down')) finishDuel(false);
}

function rulesHtml() {
  return `
    <div class="rules-grid">
      <div><h3>🃏 Your turn</h3><p>Play cards with <b>energy</b> (◆). Costs are top-left. Click a card or press 1–5, then <b>End Turn</b>.</p></div>
      <div><h3>👁 Read the dragon</h3><p>Its <b>NEXT MOVE</b> is always shown. Shield up before a breath, strike before it guards.</p></div>
      <div><h3>✦ Resonance</h3><p>Two cards of one element in a turn: the second is <b>50% stronger</b>.</p></div>
      <div><h3>🐉 Five duels</h3><p>Beat each dragon, <b>draft</b> a new card, mend, and climb to Searmother Ignivar.</p></div>
    </div>
    ${elementWheelHtml()}`;
}

function showTitle() {
  game.phase = 'title';
  showOverlay(`
    <div class="title-art" aria-hidden="true"><span>🐲</span><span class="title-vs">⚔</span><span>🐉</span></div>
    <h1 class="game-title">SCALE <span>&amp;</span> CINDER</h1>
    <p class="subtitle">A dragon card duel in five bouts — read the intent, chain your elements, draft your hoard.</p>
    ${rulesHtml()}
    <button class="big-btn" id="start-btn" type="button">▶ Start the first duel</button>
    <p class="fineprint">Keyboard + mouse · sound synthesized live · no two hoards alike</p>`);
  document.getElementById('start-btn').addEventListener('click', () => {
    hideOverlay();
    startDuel(game);
    refresh();
    showBanner(`Duel 1 — ${game.duel.boss.name}`, 'banner-gold');
    sfx.turn();
  });
}

function showDraft() {
  showOverlay(`
    <h2 class="overlay-title">🏆 ${game.message}</h2>
    <p class="subtitle">Score ★ ${game.score} · You mend +14 HP. Draft <b>one</b> card into your deck:</p>
    <div class="draft-row">
      ${game.draftChoices.map((id) => `<div class="draft-pick" data-id="${id}">${cardHtml(cardById(id))}</div>`).join('')}
    </div>
    <button class="ghost-btn" id="skip-draft" type="button">Skip — keep the deck lean</button>`);
  document.querySelectorAll('.draft-pick').forEach((node) => {
    node.addEventListener('click', () => {
      hideOverlay();
      takeDraftCard(game, node.dataset.id);
      refresh();
      showBanner(`Duel ${game.duelIndex + 1} — ${game.duel.boss.name}`, 'banner-gold');
      sfx.resonance();
    });
  });
  document.getElementById('skip-draft').addEventListener('click', () => {
    hideOverlay();
    takeDraftCard(game, null);
    refresh();
  });
}

function showVictory() {
  showOverlay(`
    <div class="title-art" aria-hidden="true"><span>👑</span><span>🐉</span><span>💎</span></div>
    <h2 class="overlay-title win-title">VICTORY — Keeper of the Hoard!</h2>
    <p class="subtitle">All five dragons bow to your hand. Final score <b>★ ${game.score}</b> · HP left ${game.heroHp}/${game.heroMaxHp} · deck of ${game.deckIds.length} cards.</p>
    <div class="draft-row">${game.deckIds.slice(-3).map((id) => cardHtml(cardById(id), { small: true })).join('')}</div>
    <button class="big-btn" id="again-btn" type="button">↻ Duel again (new shuffle)</button>`);
  document.getElementById('again-btn').addEventListener('click', () => location.reload());
}

function showDefeat() {
  showOverlay(`
    <div class="title-art" aria-hidden="true"><span>🌑</span><span>${game.duel.boss.face}</span><span>🃏</span></div>
    <h2 class="overlay-title lose-title">DEFEAT — the hoard stays shut</h2>
    <p class="subtitle">${game.message} You felled <b>${game.wins} of ${BOSSES.length}</b> dragons · score ★ ${game.score}.</p>
    <p class="tip">Tip: shield before the telegraphed breath, save Resonance pairs, and hit the element the dragon fears.</p>
    <button class="big-btn" id="retry-btn" type="button">↻ Try the campaign again</button>`);
  document.getElementById('retry-btn').addEventListener('click', () => location.reload());
}

function showHelp() {
  const wasPhase = game.phase;
  showOverlay(`
    <h2 class="overlay-title">How to duel</h2>
    ${rulesHtml()}
    <button class="big-btn" id="close-help" type="button">Back to the table</button>`);
  document.getElementById('close-help').addEventListener('click', () => {
    if (wasPhase === 'title') showTitle();
    else hideOverlay();
  });
}

// Ambient embers drifting up behind the table.
function startEmbers() {
  const canvas = document.getElementById('embers');
  const ctx = canvas.getContext('2d');
  let w; let h;
  const resize = () => { w = canvas.width = innerWidth; h = canvas.height = innerHeight; };
  resize();
  addEventListener('resize', resize);
  const motes = Array.from({ length: 70 }, () => ({
    x: Math.random(), y: Math.random(), r: 0.8 + Math.random() * 2.2,
    v: 0.0004 + Math.random() * 0.0012, sway: Math.random() * Math.PI * 2,
  }));
  (function frame(t) {
    ctx.clearRect(0, 0, w, h);
    for (const m of motes) {
      m.y -= m.v;
      if (m.y < -0.02) { m.y = 1.02; m.x = Math.random(); }
      const x = (m.x + Math.sin(t / 1600 + m.sway) * 0.008) * w;
      ctx.beginPath();
      ctx.arc(x, m.y * h, m.r, 0, Math.PI * 2);
      ctx.fillStyle = 'rgba(255,166,88,0.55)';
      ctx.fill();
    }
    requestAnimationFrame(frame);
  })(0);
}

document.getElementById('end-turn').addEventListener('click', endPlayerTurn);
document.getElementById('help-btn').addEventListener('click', showHelp);
document.getElementById('sound-btn').addEventListener('click', (e) => {
  setMuted(!isMuted());
  e.currentTarget.textContent = isMuted() ? '♪ Sound off' : '♪ Sound on';
});
addEventListener('keydown', (e) => {
  if (e.key >= '1' && e.key <= '7') playFromHand(Number(e.key) - 1);
  else if (e.key === ' ' || e.key === 'Enter') {
    if (game.phase === 'duel' && document.getElementById('overlay').hidden) { e.preventDefault(); endPlayerTurn(); }
  } else if (e.key.toLowerCase() === 'h') showHelp();
  else if (e.key.toLowerCase() === 'm') document.getElementById('sound-btn').click();
});

// Boot: a posed screenshot state, or the title over a live first duel.
startEmbers();
const shot = params.get('shot');
startDuel(game);
if (shot === 'duel') {
  // Mid-duel cover: some damage dealt, a status ticking, a resonance armed.
  game.duelIndex = 2;
  game.wins = 2;
  game.score = 1240;
  game.heroHp = 44;
  game.deckIds.push('wildfire', 'mist-shroud');
  startDuel(game);
  game.duel.bossHp = 47;
  game.duel.burn = 2;
  game.duel.heroShield = 9;
  game.duel.turn = 4;
  game.duel.energy = 3;
  game.duel.hand = ['ember-breath', 'cinder-claw', 'mist-shroud', 'spark-bite', 'sap-mend'];
  game.duel.playedThisTurn = ['cinder-claw'];
  game.duel.intent = { kind: 'breath', icon: '🌋', amount: 18, text: 'Breath 18' };
  game.duel.log = ['Cinder Claw hits for 9 — element advantage!', 'Vexalune Stormcoil: “Count the seconds after lightning.”'];
  game.duel.discardPile = ['pebble-toss', 'gale-step', 'ashen-ward', 'cinder-claw'];
  game.duel.drawPile = game.duel.drawPile.slice(0, 5);
  refresh();
  showPlayedCard(cardById('cinder-claw'));
  floatText('-9', 'boss', 'float-big');
  showBanner('RESONANCE armed — play Flame for +50%!', 'banner-gold');
} else if (shot === 'victory') {
  game.duelIndex = 4; game.wins = 5; game.score = 3890; game.heroHp = 31;
  game.deckIds.push('wildfire', 'thunder-maw', 'abyss-jaw');
  startDuel(game);
  game.duel.bossHp = 0;
  game.phase = 'victory';
  refresh();
  showVictory();
} else if (shot === 'defeat') {
  game.duelIndex = 3; game.wins = 3; game.score = 2110; game.heroHp = 0;
  startDuel(game);
  game.duel.bossHp = 38;
  refresh();
  loseDuel(game);
  showDefeat();
} else {
  refresh();
  showTitle();
}
