// Pip and the Moon Door — an original point-and-click game.
// One scene, one goal: find the Brass Key and the Moonstone, open the Moon Door
// before midnight. All art is drawn with the Canvas 2D API (no external assets),
// all sound is synthesized with WebAudio. Plays offline from static files.
//
// Controls: mouse click / Tab + Enter to use hotspots, 1/2 to select an
// inventory item, R to restart, M to mute. Screenshots: ?shot=start|key|stone|win
'use strict';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
const W = 960, H = 600;

// ---------- game state ----------
const state = {
  hasKey: false,
  hasStone: false,
  doorUnlocked: false,
  stonePlaced: false,
  won: false,
  selected: null,          // 'key' | 'stone' | null
  dialogue: 'Pip: The Moon Door only opens once a year — tonight! I need the brass key and the moonstone.',
  hover: null,             // hotspot id under the mouse
  focus: 0,                // keyboard focus index into HOTSPOTS
  muted: false,
  t: 0,                    // animation clock (frozen in shot mode)
  shot: null,
};

const params = new URLSearchParams(location.search);
const shot = params.get('shot');
if (shot) {
  state.shot = shot;
  state.t = 2.0; // frozen moment, so screenshots are stable
  if (shot === 'key') {
    state.hasKey = true; state.selected = 'key';
    state.dialogue = 'Pip: A brass key! It was hiding behind the clock\u2019s face.';
  } else if (shot === 'stone') {
    state.hasKey = true; state.hasStone = true; state.doorUnlocked = true; state.selected = 'stone';
    state.dialogue = 'Pip: Click! The key turns. Now the crescent socket waits for the moonstone.';
  } else if (shot === 'win') {
    state.hasKey = true; state.hasStone = true; state.doorUnlocked = true; state.stonePlaced = true; state.won = true;
    state.dialogue = 'Pip: The Moon Door is open! Moonlight, at last. Thank you!';
  }
}

// ---------- hotspots ----------
const HOTSPOTS = [
  { id: 'clock', label: 'Grandfather clock', x: 96, y: 128, w: 150, h: 330, cx: 171, cy: 250 },
  { id: 'cage',  label: 'Birdcage',          x: 690, y: 118, w: 150, h: 210, cx: 765, cy: 210 },
  { id: 'door',  label: 'Moon Door',         x: 408, y: 118, w: 150, h: 340, cx: 483, cy: 300 },
];

// ---------- sound (synthesized, no assets) ----------
let audioCtx = null;
function tone(freq, dur, type, vol, when) {
  if (state.muted) return;
  try {
    audioCtx = audioCtx || new (window.AudioContext || window.webkitAudioContext)();
    const o = audioCtx.createOscillator();
    const g = audioCtx.createGain();
    o.type = type || 'sine';
    o.frequency.value = freq;
    g.gain.setValueAtTime(0, audioCtx.currentTime + (when || 0));
    g.gain.linearRampToValueAtTime(vol || 0.12, audioCtx.currentTime + (when || 0) + 0.02);
    g.gain.exponentialRampToValueAtTime(0.001, audioCtx.currentTime + (when || 0) + dur);
    o.connect(g).connect(audioCtx.destination);
    o.start(audioCtx.currentTime + (when || 0));
    o.stop(audioCtx.currentTime + (when || 0) + dur + 0.05);
  } catch (e) { /* audio is a garnish; never break the game */ }
}
const sfx = {
  pickup() { tone(660, 0.18, 'triangle', 0.12); tone(990, 0.25, 'triangle', 0.10, 0.09); },
  unlock() { tone(392, 0.15, 'square', 0.06); tone(523, 0.2, 'square', 0.06, 0.12); },
  win()    { [523, 659, 784, 1047].forEach((f, i) => tone(f, 0.4, 'sine', 0.12, i * 0.14)); },
  tap()    { tone(330, 0.08, 'sine', 0.06); },
};

// ---------- helpers ----------
function rr(x, y, w, h, r) { // rounded rect path
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}
function text(str, x, y, size, color, align, weight) {
  ctx.fillStyle = color;
  ctx.font = (weight || '') + ' ' + size + 'px Georgia, serif';
  ctx.textAlign = align || 'left';
  ctx.textBaseline = 'middle';
  ctx.fillText(str, x, y);
}
function sparkle(x, y, r, color) {
  ctx.save();
  ctx.translate(x, y);
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.moveTo(0, -r); ctx.quadraticCurveTo(0, 0, r, 0); ctx.quadraticCurveTo(0, 0, 0, r);
  ctx.quadraticCurveTo(0, 0, -r, 0); ctx.quadraticCurveTo(0, 0, 0, -r);
  ctx.fill();
  ctx.restore();
}

// ---------- drawing ----------
function drawBackground(t) {
  // wall
  const wall = ctx.createLinearGradient(0, 0, 0, H);
  wall.addColorStop(0, '#2a2140');
  wall.addColorStop(0.7, '#3a2b52');
  wall.addColorStop(1, '#241a33');
  ctx.fillStyle = wall;
  ctx.fillRect(0, 0, W, H);
  // wooden floor
  ctx.fillStyle = '#4a3220';
  ctx.fillRect(0, 470, W, 130);
  ctx.fillStyle = '#5a3d26';
  for (let i = 0; i < 6; i++) ctx.fillRect(0, 478 + i * 20, W, 3);
  // round window with moon + stars
  ctx.save();
  ctx.beginPath(); ctx.arc(820, 90, 62, 0, Math.PI * 2); ctx.clip();
  const sky = ctx.createLinearGradient(0, 28, 0, 152);
  sky.addColorStop(0, '#0d1030'); sky.addColorStop(1, '#2c3a6e');
  ctx.fillStyle = sky; ctx.fillRect(758, 28, 124, 124);
  for (let i = 0; i < 24; i++) {
    const sx = 770 + ((i * 47) % 100), sy = 38 + ((i * 31) % 100);
    const tw = 0.4 + 0.6 * Math.abs(Math.sin(t * 1.3 + i));
    ctx.fillStyle = 'rgba(255,255,220,' + tw.toFixed(2) + ')';
    ctx.fillRect(sx, sy, 2, 2);
  }
  ctx.fillStyle = '#f5edd0';
  ctx.beginPath(); ctx.arc(838, 72, 20, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#d9cf9f';
  ctx.beginPath(); ctx.arc(831, 66, 5, 0, Math.PI * 2); ctx.fill();
  ctx.beginPath(); ctx.arc(845, 80, 3.5, 0, Math.PI * 2); ctx.fill();
  ctx.restore();
  ctx.strokeStyle = '#6b4a2a'; ctx.lineWidth = 8;
  ctx.beginPath(); ctx.arc(820, 90, 62, 0, Math.PI * 2); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(820, 28); ctx.lineTo(820, 152); ctx.moveTo(758, 90); ctx.lineTo(882, 90); ctx.stroke();
  // rug
  ctx.fillStyle = '#7a2e3d';
  ctx.beginPath(); ctx.ellipse(480, 545, 330, 34, 0, 0, Math.PI * 2); ctx.fill();
  ctx.strokeStyle = '#c9a86a'; ctx.lineWidth = 3;
  ctx.beginPath(); ctx.ellipse(480, 545, 300, 26, 0, 0, Math.PI * 2); ctx.stroke();
  // table with gears, left
  ctx.fillStyle = '#5a3d26'; ctx.fillRect(300, 380, 130, 14);
  ctx.fillStyle = '#4a3220'; ctx.fillRect(312, 394, 10, 76); ctx.fillRect(408, 394, 10, 76);
  ctx.fillStyle = '#c9a86a';
  ctx.beginPath(); ctx.arc(340, 368, 16, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#8a6a3a';
  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * Math.PI * 2 + t * 0.2;
    ctx.fillRect(340 + Math.cos(a) * 16 - 3, 368 + Math.sin(a) * 16 - 3, 6, 6);
  }
  ctx.fillStyle = '#e8d9a0'; ctx.beginPath(); ctx.arc(340, 368, 6, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#7a5a9a'; ctx.beginPath(); ctx.arc(392, 372, 10, 0, Math.PI * 2); ctx.fill();
}

function drawClock(t) {
  const swing = Math.sin(t * 1.6) * 0.35;
  ctx.fillStyle = '#3d2716';
  rr(96, 128, 150, 330, 10); ctx.fill();
  ctx.fillStyle = '#6b4a2a';
  rr(106, 138, 130, 310, 8); ctx.fill();
  // clock face
  ctx.fillStyle = '#f5edd0';
  ctx.beginPath(); ctx.arc(171, 196, 46, 0, Math.PI * 2); ctx.fill();
  ctx.strokeStyle = '#3d2716'; ctx.lineWidth = 3;
  ctx.beginPath(); ctx.arc(171, 196, 46, 0, Math.PI * 2); ctx.stroke();
  for (let i = 0; i < 12; i++) {
    const a = (i / 12) * Math.PI * 2;
    ctx.fillStyle = '#3d2716';
    ctx.beginPath(); ctx.arc(171 + Math.sin(a) * 38, 196 - Math.cos(a) * 38, 2.5, 0, Math.PI * 2); ctx.fill();
  }
  ctx.strokeStyle = '#3d2716'; ctx.lineWidth = 3;
  ctx.beginPath(); ctx.moveTo(171, 196); ctx.lineTo(171, 164); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(171, 196); ctx.lineTo(196, 206); ctx.stroke();
  // pendulum window + pendulum
  ctx.fillStyle = '#241608';
  rr(136, 260, 70, 150, 6); ctx.fill();
  ctx.strokeStyle = '#c9a86a'; ctx.lineWidth = 4;
  ctx.beginPath(); ctx.moveTo(171, 268); ctx.lineTo(171 + Math.sin(swing) * 34, 268 + Math.cos(swing) * 110); ctx.stroke();
  ctx.fillStyle = '#e8c96a';
  ctx.beginPath(); ctx.arc(171 + Math.sin(swing) * 34, 268 + Math.cos(swing) * 110, 14, 0, Math.PI * 2); ctx.fill();
  // the hidden key glints until taken
  if (!state.hasKey) {
    const g = 0.5 + 0.5 * Math.sin(t * 3);
    ctx.fillStyle = 'rgba(255,230,120,' + (0.4 + 0.6 * g).toFixed(2) + ')';
    sparkle(196, 300, 9, 'rgba(255,230,120,' + (0.4 + 0.6 * g).toFixed(2) + ')');
  }
}

function drawCage(t) {
  // hanging chain + cage
  ctx.strokeStyle = '#8a6a3a'; ctx.lineWidth = 3;
  ctx.beginPath(); ctx.moveTo(765, 60); ctx.lineTo(765, 118); ctx.stroke();
  ctx.fillStyle = '#c9a86a';
  ctx.beginPath(); ctx.arc(765, 122, 10, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = 'rgba(220,190,120,0.25)';
  ctx.beginPath(); ctx.ellipse(765, 215, 72, 92, 0, 0, Math.PI * 2); ctx.fill();
  ctx.strokeStyle = '#8a6a3a'; ctx.lineWidth = 3;
  ctx.beginPath(); ctx.ellipse(765, 215, 72, 92, 0, 0, Math.PI * 2); ctx.stroke();
  for (let i = -2; i <= 2; i++) {
    ctx.beginPath(); ctx.moveTo(765 + i * 26, 132); ctx.lineTo(765 + i * 30, 300); ctx.stroke();
  }
  ctx.beginPath(); ctx.moveTo(693, 215); ctx.lineTo(837, 215); ctx.stroke();
  ctx.fillStyle = '#6b4a2a';
  ctx.fillRect(700, 300, 130, 12);
  // perch + sleepy owl
  ctx.fillStyle = '#8a6a3a'; ctx.fillRect(730, 268, 70, 8);
  ctx.fillStyle = '#9a7a4a';
  ctx.beginPath(); ctx.ellipse(765, 252, 22, 26, 0, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#f5edd0';
  ctx.beginPath(); ctx.arc(758, 244, 6, 0, Math.PI * 2); ctx.fill();
  ctx.beginPath(); ctx.arc(772, 244, 6, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#241608';
  ctx.fillRect(755, 243, 6, 2); ctx.fillRect(769, 243, 6, 2);
  ctx.fillStyle = '#e8a33d';
  ctx.beginPath(); ctx.moveTo(765, 250); ctx.lineTo(759, 256); ctx.lineTo(771, 256); ctx.closePath(); ctx.fill();
  // moonstone glows until taken
  if (!state.hasStone) {
    const g = 0.5 + 0.5 * Math.sin(t * 2.4 + 1);
    ctx.save();
    ctx.shadowColor = '#9fd8ff'; ctx.shadowBlur = 18 + 10 * g;
    ctx.fillStyle = '#bfe6ff';
    ctx.beginPath(); ctx.arc(800, 285, 9, 0, Math.PI * 2); ctx.fill();
    ctx.restore();
    ctx.fillStyle = '#5a8ab0';
    ctx.beginPath(); ctx.arc(797, 282, 3, 0, Math.PI * 2); ctx.fill();
  }
}

function drawDoor(t) {
  // arched moon door
  ctx.fillStyle = '#2a1c3a';
  ctx.beginPath();
  ctx.moveTo(408, 458); ctx.lineTo(408, 200);
  ctx.arc(483, 200, 75, Math.PI, 0);
  ctx.lineTo(558, 458); ctx.closePath(); ctx.fill();
  ctx.strokeStyle = '#c9a86a'; ctx.lineWidth = 6; ctx.stroke();
  if (state.won) {
    // open doorway: moonlight pours out
    const glow = ctx.createLinearGradient(408, 120, 558, 458);
    glow.addColorStop(0, '#fff8d8'); glow.addColorStop(0.6, '#cfe4ff'); glow.addColorStop(1, '#8fb4e8');
    ctx.fillStyle = glow;
    ctx.beginPath();
    ctx.moveTo(418, 458); ctx.lineTo(418, 205);
    ctx.arc(483, 205, 65, Math.PI, 0);
    ctx.lineTo(548, 458); ctx.closePath(); ctx.fill();
    ctx.fillStyle = '#f5edd0';
    ctx.beginPath(); ctx.arc(483, 250, 34, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#d9cf9f';
    ctx.beginPath(); ctx.arc(472, 240, 7, 0, Math.PI * 2); ctx.fill();
    ctx.beginPath(); ctx.arc(494, 262, 5, 0, Math.PI * 2); ctx.fill();
    for (let i = 0; i < 10; i++) {
      const sx = 430 + ((i * 53) % 100), sy = 320 + ((i * 29) % 120);
      ctx.fillStyle = 'rgba(255,255,220,' + (0.4 + 0.5 * Math.abs(Math.sin(t + i))).toFixed(2) + ')';
      ctx.fillRect(sx, sy, 3, 3);
    }
  } else {
    // closed door: planks + crescent socket + keyhole
    ctx.fillStyle = '#4a2f5a';
    ctx.beginPath();
    ctx.moveTo(418, 458); ctx.lineTo(418, 205);
    ctx.arc(483, 205, 65, Math.PI, 0);
    ctx.lineTo(548, 458); ctx.closePath(); ctx.fill();
    ctx.strokeStyle = '#3a2346'; ctx.lineWidth = 2;
    for (let x = 448; x < 548; x += 26) {
      ctx.beginPath(); ctx.moveTo(x, 150); ctx.lineTo(x, 458); ctx.stroke();
    }
    // crescent socket
    ctx.fillStyle = state.stonePlaced ? '#bfe6ff' : '#241a33';
    ctx.beginPath(); ctx.arc(483, 250, 22, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = '#c9a86a'; ctx.lineWidth = 3;
    ctx.beginPath(); ctx.arc(483, 250, 22, 0, Math.PI * 2); ctx.stroke();
    if (state.stonePlaced) {
      ctx.fillStyle = '#5a8ab0';
      ctx.beginPath(); ctx.arc(483, 250, 12, 0.3, Math.PI * 1.4); ctx.lineTo(483, 250); ctx.closePath(); ctx.fill();
    } else {
      // crescent moon drawn with two arcs (no font glyph dependency)
      ctx.fillStyle = '#c9a86a';
      ctx.beginPath(); ctx.arc(483, 250, 11, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = '#241a33';
      ctx.beginPath(); ctx.arc(488, 246, 10, 0, Math.PI * 2); ctx.fill();
    }
    // keyhole / lock
    ctx.fillStyle = state.doorUnlocked ? '#7ab86a' : '#c9a86a';
    ctx.beginPath(); ctx.arc(483, 330, 10, 0, Math.PI * 2); ctx.fill();
    ctx.fillRect(479, 330, 8, 18);
    if (!state.doorUnlocked) {
      const g = 0.5 + 0.5 * Math.sin(t * 3 + 2);
      sparkle(540, 170, 8, 'rgba(255,230,120,' + (0.4 + 0.6 * g).toFixed(2) + ')');
    }
  }
  // doorstep
  ctx.fillStyle = '#6b4a2a'; ctx.fillRect(396, 458, 174, 12);
}

function drawPip(t) {
  const bob = Math.sin(t * 1.8) * 2;
  const x = 330, y = 470 + bob;
  // shadow
  ctx.fillStyle = 'rgba(0,0,0,0.3)';
  ctx.beginPath(); ctx.ellipse(x, 474, 34, 8, 0, 0, Math.PI * 2); ctx.fill();
  // body / apron
  ctx.fillStyle = '#5a7a9a';
  rr(x - 26, y - 96, 52, 96, 18); ctx.fill();
  ctx.fillStyle = '#f5edd0';
  rr(x - 18, y - 88, 36, 70, 10); ctx.fill();
  // arms
  ctx.strokeStyle = '#5a7a9a'; ctx.lineWidth = 10; ctx.lineCap = 'round';
  ctx.beginPath(); ctx.moveTo(x - 22, y - 78); ctx.lineTo(x - 38, y - 44); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(x + 22, y - 78); ctx.lineTo(x + 38, y - 44); ctx.stroke();
  // head
  ctx.fillStyle = '#f2c9a0';
  ctx.beginPath(); ctx.arc(x, y - 118, 26, 0, Math.PI * 2); ctx.fill();
  // cap
  ctx.fillStyle = '#7a2e3d';
  ctx.beginPath(); ctx.arc(x, y - 126, 27, Math.PI, 0); ctx.fill();
  ctx.fillRect(x - 27, y - 128, 54, 8);
  // face
  ctx.fillStyle = '#241608';
  ctx.beginPath(); ctx.arc(x - 9, y - 120, 3, 0, Math.PI * 2); ctx.fill();
  ctx.beginPath(); ctx.arc(x + 9, y - 120, 3, 0, Math.PI * 2); ctx.fill();
  ctx.strokeStyle = '#241608'; ctx.lineWidth = 2;
  ctx.beginPath(); ctx.arc(x, y - 108, 8, 0.15 * Math.PI, 0.85 * Math.PI); ctx.stroke();
  ctx.fillStyle = 'rgba(240,120,120,0.4)';
  ctx.beginPath(); ctx.arc(x - 17, y - 110, 5, 0, Math.PI * 2); ctx.fill();
  ctx.beginPath(); ctx.arc(x + 17, y - 110, 5, 0, Math.PI * 2); ctx.fill();
  // lantern in hand
  ctx.strokeStyle = '#8a6a3a'; ctx.lineWidth = 3;
  ctx.beginPath(); ctx.moveTo(x + 38, y - 44); ctx.lineTo(x + 52, y - 30); ctx.stroke();
  const flick = 0.7 + 0.3 * Math.sin(t * 5);
  ctx.save();
  ctx.shadowColor = '#ffd76a'; ctx.shadowBlur = 16 * flick;
  ctx.fillStyle = '#ffd76a';
  rr(x + 44, y - 30, 16, 20, 4); ctx.fill();
  ctx.restore();
  ctx.fillStyle = '#3d2716'; ctx.fillRect(x + 44, y - 34, 16, 4);
  text('Pip', x, y + 8, 15, '#e8d9a0', 'center', 'italic');
}

function drawHotspotGlows(t) {
  HOTSPOTS.forEach((h, i) => {
    const active = state.hover === h.id || state.focus === i;
    const pulse = 0.5 + 0.5 * Math.sin(t * 2.5 + i * 1.7);
    const a = active ? 0.9 : 0.35 + 0.25 * pulse;
    ctx.strokeStyle = 'rgba(255, 215, 106, ' + a.toFixed(2) + ')';
    ctx.lineWidth = active ? 3 : 2;
    ctx.setLineDash([8, 6]);
    ctx.beginPath(); ctx.arc(h.cx, h.cy, 34 + pulse * 4, 0, Math.PI * 2); ctx.stroke();
    ctx.setLineDash([]);
    sparkle(h.cx, h.cy - 44, 7, 'rgba(255,230,150,' + a.toFixed(2) + ')');
    if (active) text(h.label, h.cx, h.y - 14, 15, '#ffe98a', 'center', 'bold');
  });
}

function drawInventory() {
  // strip
  ctx.fillStyle = 'rgba(20,12,34,0.85)';
  rr(280, 512, 400, 76, 10); ctx.fill();
  ctx.strokeStyle = '#c9a86a'; ctx.lineWidth = 2;
  rr(280, 512, 400, 76, 10); ctx.stroke();
  text('Satchel', 296, 550, 15, '#c9a86a', 'left', 'italic');
  const slots = [
    { key: 'key', name: 'Brass Key', x: 380 },
    { key: 'stone', name: 'Moonstone', x: 470 },
  ];
  slots.forEach((s) => {
    const owned = s.key === 'key' ? state.hasKey : state.hasStone;
    const sel = state.selected === s.key;
    ctx.fillStyle = sel ? 'rgba(255,215,106,0.25)' : 'rgba(255,255,255,0.06)';
    rr(s.x, 524, 76, 44, 8); ctx.fill();
    ctx.strokeStyle = sel ? '#ffd76a' : '#8a7a5a'; ctx.lineWidth = sel ? 3 : 1.5;
    rr(s.x, 524, 76, 44, 8); ctx.stroke();
    if (owned) {
      if (s.key === 'key') drawKeyIcon(s.x + 38, 546, 1);
      else drawStoneIcon(s.x + 38, 546, 1);
    } else {
      text('?', s.x + 38, 546, 18, '#6a5a7a', 'center');
    }
    text(s.name, s.x + 38, 578, 11, owned ? '#e8d9a0' : '#6a5a7a', 'center');
  });
  text('click an item to hold it', 600, 550, 12, '#9a8ab8', 'left', 'italic');
}

function drawKeyIcon(cx, cy, s) {
  ctx.save(); ctx.translate(cx, cy); ctx.scale(s, s);
  ctx.strokeStyle = '#e8c96a'; ctx.lineWidth = 4; ctx.lineCap = 'round';
  ctx.beginPath(); ctx.arc(-8, 0, 7, 0, Math.PI * 2); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(-1, 0); ctx.lineTo(14, 0); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(9, 0); ctx.lineTo(9, 7); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(14, 0); ctx.lineTo(14, 7); ctx.stroke();
  ctx.restore();
}
function drawStoneIcon(cx, cy, s) {
  ctx.save(); ctx.translate(cx, cy); ctx.scale(s, s);
  ctx.shadowColor = '#9fd8ff'; ctx.shadowBlur = 10;
  ctx.fillStyle = '#bfe6ff';
  ctx.beginPath(); ctx.arc(0, 0, 10, 0.3, Math.PI * 1.4); ctx.lineTo(0, 0); ctx.closePath(); ctx.fill();
  ctx.restore();
}

function drawDialogue() {
  ctx.fillStyle = 'rgba(16,10,28,0.9)';
  rr(24, 8, 700, 52, 10); ctx.fill();
  ctx.strokeStyle = '#7a6a9a'; ctx.lineWidth = 1.5;
  rr(24, 8, 700, 52, 10); ctx.stroke();
  ctx.fillStyle = '#f5edd0';
  ctx.font = '17px Georgia, serif';
  ctx.textAlign = 'left'; ctx.textBaseline = 'middle';
  // wrap to at most 2 lines inside the box
  const words = state.dialogue.split(' ');
  const lines = [];
  let line = '';
  for (const w of words) {
    const test = line ? line + ' ' + w : w;
    if (ctx.measureText(test).width > 660 && line) { lines.push(line); line = w; }
    else line = test;
  }
  if (line) lines.push(line);
  if (lines.length > 2) { lines[1] = lines[1].replace(/\.?\s*$/, '…'); lines.length = 2; }
  lines.forEach((l, i) => ctx.fillText(l, 44, 26 + i * 18));
}

function drawWin() {
  ctx.fillStyle = 'rgba(10,8,30,0.55)';
  ctx.fillRect(0, 0, W, H);
  ctx.save();
  ctx.shadowColor = '#fff8d8'; ctx.shadowBlur = 30;
  ctx.fillStyle = '#fff8d8';
  ctx.beginPath(); ctx.arc(480, 210, 46, 0, Math.PI * 2); ctx.fill();
  ctx.restore();
  text('The Moon Door is open!', 480, 300, 34, '#fff8d8', 'center', 'bold');
  text('Moonlight spills into the attic. Pip did it — before midnight.', 480, 340, 18, '#e8d9a0', 'center');
  ctx.fillStyle = '#ffd76a';
  rr(400, 372, 160, 44, 10); ctx.fill();
  text('Play again  (R)', 480, 395, 17, '#241608', 'center', 'bold');
  state.winButton = { x: 400, y: 372, w: 160, h: 44 };
}

function render() {
  const t = state.t;
  ctx.clearRect(0, 0, W, H);
  drawBackground(t);
  drawDoor(t);
  drawClock(t);
  drawCage(t);
  drawPip(t);
  drawHotspotGlows(t);
  drawDialogue();
  drawInventory();
  if (state.won) drawWin();
  // mute note
  text(state.muted ? 'Sound: muted (M)' : 'Sound: on (M)', 936, 20, 12, '#9a8ab8', 'right');
}

// ---------- actions ----------
function say(line) { state.dialogue = line; }

function useHotspot(id) {
  if (state.won) return;
  if (id === 'clock') {
    if (!state.hasKey) {
      state.hasKey = true; state.selected = 'key';
      say('Pip: A brass key! It was hiding behind the clock\u2019s face. Now, where is the moonstone?');
      sfx.pickup();
    } else {
      say('Pip: The clock ticks again. It says it is almost midnight — hurry!');
      sfx.tap();
    }
  } else if (id === 'cage') {
    if (!state.hasStone) {
      state.hasStone = true; state.selected = 'stone';
      say('Pip: The moonstone! It hums when I hold it. The owl does not even wake up.');
      sfx.pickup();
    } else {
      say('Pip: The cage is empty now, but it still smells of stardust.');
      sfx.tap();
    }
  } else if (id === 'door') {
    if (!state.doorUnlocked) {
      if (state.selected === 'key') {
        state.doorUnlocked = true; state.selected = null;
        say('Pip: Click! The key turns. Now the crescent socket waits for the moonstone.');
        sfx.unlock();
      } else if (state.selected === 'stone') {
        say('Pip: The socket is there, but the door is still locked. I need the brass key first.');
        sfx.tap();
      } else {
        say('Pip: Locked tight. The keyhole is shaped like a little brass key.');
        sfx.tap();
      }
    } else if (!state.stonePlaced) {
      if (state.selected === 'stone') {
        state.stonePlaced = true; state.won = true; state.selected = null;
        say('Pip: The Moon Door is open! Moonlight, at last. Thank you!');
        sfx.win();
      } else {
        say('Pip: The crescent socket waits for the moonstone. Select it from my satchel below.');
        sfx.tap();
      }
    }
  }
}

function restart() {
  state.hasKey = false; state.hasStone = false; state.doorUnlocked = false;
  state.stonePlaced = false; state.won = false; state.selected = null;
  say('Pip: The Moon Door only opens once a year — tonight! I need the brass key and the moonstone.');
}

function pickSlot(x, y) {
  // inventory slots: key 380..456, stone 470..546, y 524..568
  if (y >= 524 && y <= 568) {
    if (x >= 380 && x <= 456 && state.hasKey) { state.selected = state.selected === 'key' ? null : 'key'; sfx.tap(); return true; }
    if (x >= 470 && x <= 546 && state.hasStone) { state.selected = state.selected === 'stone' ? null : 'stone'; sfx.tap(); return true; }
  }
  return false;
}

// ---------- input ----------
function canvasPos(e) {
  const r = canvas.getBoundingClientRect();
  return { x: (e.clientX - r.left) * (W / r.width), y: (e.clientY - r.top) * (H / r.height) };
}
function hotspotAt(x, y) {
  return HOTSPOTS.find((h) => x >= h.x && x <= h.x + h.w && y >= h.y && y <= h.y + h.h) || null;
}
canvas.addEventListener('mousemove', (e) => {
  const p = canvasPos(e);
  const h = hotspotAt(p.x, p.y);
  state.hover = h ? h.id : null;
  canvas.style.cursor = h ? 'pointer' : 'default';
  if (!state.shot) render();
});
canvas.addEventListener('click', (e) => {
  const p = canvasPos(e);
  if (state.won && state.winButton &&
      p.x >= state.winButton.x && p.x <= state.winButton.x + state.winButton.w &&
      p.y >= state.winButton.y && p.y <= state.winButton.y + state.winButton.h) {
    restart(); render(); return;
  }
  if (pickSlot(p.x, p.y)) { render(); return; }
  const h = hotspotAt(p.x, p.y);
  if (h) { useHotspot(h.id); render(); }
});
document.addEventListener('keydown', (e) => {
  if (e.key === 'Tab') {
    e.preventDefault();
    state.focus = (state.focus + (e.shiftKey ? HOTSPOTS.length - 1 : 1)) % HOTSPOTS.length;
    state.hover = HOTSPOTS[state.focus].id;
  } else if (e.key === 'Enter' || e.key === ' ') {
    e.preventDefault();
    useHotspot(HOTSPOTS[state.focus].id);
  } else if (e.key === '1' && state.hasKey) {
    state.selected = state.selected === 'key' ? null : 'key';
  } else if (e.key === '2' && state.hasStone) {
    state.selected = state.selected === 'stone' ? null : 'stone';
  } else if (e.key === 'r' || e.key === 'R') {
    restart();
  } else if (e.key === 'm' || e.key === 'M') {
    state.muted = !state.muted;
  } else { return; }
  render();
});

// ---------- main loop ----------
function loop(ts) {
  if (!state.shot) state.t = ts / 1000;
  render();
  requestAnimationFrame(loop);
}
render();
requestAnimationFrame(loop);
