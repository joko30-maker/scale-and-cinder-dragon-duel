// render.js — paints the table: boss, intent, hero, hand, overlays, floaters.

import { BOSSES, ELEMENTS, cardById } from './cards.js';
import { resonanceArmed } from './state.js';

const $ = (id) => document.getElementById(id);

export function cardHtml(card, opts = {}) {
  const el = ELEMENTS[card.element];
  const classes = ['card', `el-${card.element}`];
  if (opts.playable === false) classes.push('unplayable');
  if (opts.resonance) classes.push('resonance');
  if (opts.small) classes.push('card-small');
  return `
  <article class="${classes.join(' ')}" ${opts.index !== undefined ? `data-index="${opts.index}"` : ''}
           style="--el:${el.color};--el-soft:${el.soft}" tabindex="0"
           aria-label="${card.name}, cost ${card.cost}, ${card.text}">
    <div class="card-top">
      <span class="cost" title="Energy cost">${card.cost}</span>
      <span class="card-name">${card.name}</span>
      <span class="el-glyph" title="${el.label}">${el.glyph}</span>
    </div>
    <div class="card-art"><span class="card-icon">${card.icon}</span><span class="card-el">${el.icon} ${el.label}</span></div>
    <div class="card-power">${powerLine(card)}</div>
    <p class="card-text">${card.text}</p>
    ${opts.key ? `<span class="card-key">${opts.key}</span>` : ''}
    ${opts.resonance ? '<span class="res-tag">RESONANCE +50%</span>' : ''}
  </article>`;
}

function powerLine(card) {
  if (card.kind === 'strike' || card.kind === 'surge' || card.kind === 'hex') return `⚔ ${card.power} DMG`;
  if (card.kind === 'guard') return `🛡 ${card.power} SHIELD`;
  if (card.kind === 'mend') return `✚ ${card.power} HEAL`;
  return '✦ TRICK';
}

function statusChips(pairs) {
  return pairs.filter(([, v]) => v > 0)
    .map(([label, v]) => `<span class="chip">${label} ${v}</span>`).join('');
}

export function renderAll(game, handlers) {
  renderCampaign(game);
  $('score-chip').textContent = `★ ${game.score}`;
  if (!game.duel) return;
  renderBoss(game);
  renderHero(game);
  renderHand(game, handlers);
  renderLog(game);
}

function renderCampaign(game) {
  $('campaign').innerHTML = BOSSES.map((b, i) => {
    const cls = i < game.wins ? 'done' : i === game.duelIndex && game.phase !== 'victory' ? 'now' : '';
    return `<span class="pip ${cls}" title="${b.name}">${i < game.wins ? '✓' : b.face}</span>`;
  }).join('<span class="pip-line"></span>');
}

function renderBoss(game) {
  const d = game.duel;
  const boss = d.boss;
  const el = ELEMENTS[boss.element];
  $('boss-art').innerHTML = `<span class="boss-face">${boss.face}</span><span class="boss-el" style="--el:${el.color}">${el.icon} ${el.label}</span>`;
  $('boss-art').style.background =
    `radial-gradient(circle at 50% 32%, hsl(${boss.hue} 85% 62% / .95), hsl(${boss.hue} 70% 30%) 62%, hsl(${boss.hue} 65% 16%))`;
  $('boss-name').textContent = boss.name;
  $('boss-title').textContent = boss.title;
  const pct = Math.max(0, (d.bossHp / boss.hp) * 100);
  $('boss-hp-fill').style.width = `${pct}%`;
  $('boss-hp-text').textContent = `❤ ${d.bossHp} / ${boss.hp}${d.bossShield ? ` · 🛡 ${d.bossShield}` : ''}`;
  $('boss-status').innerHTML = statusChips([
    ['🔥 Burn', d.burn], ['☠ Venom', d.venom], ['🪢 Weakened', d.weaken],
  ]) || '<span class="chip chip-dim">no status</span>';
  $('intent-icon').textContent = d.intent.icon;
  $('intent-text').textContent = d.intent.text;
  $('intent').className = d.intent.kind === 'breath' ? 'intent-danger' : '';
  $('boss-hand').innerHTML = Array.from({ length: 4 }, (_, i) =>
    `<div class="card-back" style="--tilt:${(i - 1.5) * 5}deg"><span>◆</span></div>`).join('')
    + '<div class="boss-hand-label">dragon\'s hand</div>';
}

function renderHero(game) {
  const d = game.duel;
  const pct = Math.max(0, (game.heroHp / game.heroMaxHp) * 100);
  $('hero-hp-fill').style.width = `${pct}%`;
  $('hero-hp-text').textContent = `❤ ${game.heroHp} / ${game.heroMaxHp}${d.heroShield ? ` · 🛡 ${d.heroShield}` : ''}`;
  $('hero-status').innerHTML = statusChips([['☠ Hexed', d.heroHex || 0], ['✦ Combo', d.combo]])
    || '<span class="chip chip-dim">turn ' + d.turn + '</span>';
  $('energy').innerHTML = Array.from({ length: Math.max(d.maxEnergy, d.energy) }, (_, i) =>
    `<span class="orb ${i < d.energy ? 'orb-full' : 'orb-empty'}">${i < d.energy ? '◆' : '◇'}</span>`).join('')
    + `<span class="energy-label">${d.energy} energy</span>`;
  $('deck-count').textContent = d.drawPile.length;
  $('discard-count').textContent = d.discardPile.length;
  $('end-turn').disabled = d.busy || game.phase !== 'duel';
}

function renderHand(game, handlers) {
  const d = game.duel;
  $('hand').innerHTML = d.hand.map((id, i) => {
    const card = cardById(id);
    return cardHtml(card, {
      index: i,
      key: i + 1,
      playable: card.cost <= d.energy && !d.busy,
      resonance: resonanceArmed(game, card) && card.cost <= d.energy,
    });
  }).join('') || '<div class="empty-hand">No cards — end your turn to draw a fresh hand.</div>';
  $('hand').querySelectorAll('.card').forEach((node) => {
    node.addEventListener('click', () => handlers.onPlay(Number(node.dataset.index), node));
    node.addEventListener('keydown', (e) => {
      if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); handlers.onPlay(Number(node.dataset.index), node); }
    });
  });
}

function renderLog(game) {
  $('log').innerHTML = game.duel.log.map((line, i) =>
    `<div class="log-line ${i === 0 ? 'log-new' : ''}">${line}</div>`).join('');
}

export function showBanner(text, tone = '') {
  const banner = $('banner');
  banner.textContent = text;
  banner.className = `show ${tone}`;
  clearTimeout(showBanner.timer);
  showBanner.timer = setTimeout(() => { banner.className = ''; }, 1600);
}

export function floatText(text, zone, tone = '') {
  const host = $('floaters');
  const node = document.createElement('div');
  node.className = `floater ${tone}`;
  node.textContent = text;
  node.style.left = zone === 'boss' ? `${38 + Math.random() * 24}%` : `${30 + Math.random() * 30}%`;
  node.style.top = zone === 'boss' ? '6%' : '62%';
  host.appendChild(node);
  setTimeout(() => node.remove(), 1400);
}

export function shake(zone) {
  const node = zone === 'boss' ? $('boss-card') : $('hero-panel');
  node.classList.remove('shake');
  void node.offsetWidth;
  node.classList.add('shake');
}

export function showPlayedCard(card) {
  const slot = $('played-slot');
  slot.innerHTML = cardHtml(card, { small: true });
  slot.firstElementChild.classList.add('played-pop');
  clearTimeout(showPlayedCard.timer);
  showPlayedCard.timer = setTimeout(() => { slot.innerHTML = ''; }, 2600);
}

export function showOverlay(html) {
  $('overlay-box').innerHTML = html;
  $('overlay').hidden = false;
}

export function hideOverlay() {
  $('overlay').hidden = true;
  $('overlay-box').innerHTML = '';
}

export function elementWheelHtml() {
  const order = ['flame', 'thorn', 'storm', 'tide'];
  return `<div class="wheel">${order.map((key) => {
    const el = ELEMENTS[key];
    return `<span class="wheel-el" style="--el:${el.color}">${el.icon} ${el.label}</span><span class="wheel-arrow">beats ${ELEMENTS[el.beats].icon} →</span>`;
  }).join('')}</div>
  <p class="wheel-note">⬣ Stone beats ⚡ Storm. Advantage = <b>+50% damage</b>, disadvantage = −25%.</p>`;
}
