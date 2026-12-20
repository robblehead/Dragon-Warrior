// Live 8-bit NES Hero Scene for ErdrickWarrior.com landing page
import './analytics.js';
const SAVE_KEY = 'dragon_warrior_nes_save_v1';

function initSaveBadge() {
  try {
    const raw = localStorage.getItem(SAVE_KEY);
    if (!raw) return;
    const data = JSON.parse(raw);
    const level = data?.stats?.level;
    const primaryCta = document.getElementById('hero-cta-primary');
    const saveNote = document.getElementById('hero-save-note');
    if (primaryCta) {
      primaryCta.textContent = 'CONTINUE QUEST';
    }
    if (saveNote && Number.isFinite(level)) {
      saveNote.textContent = `Saved quest detected on this device (LV ${level}).`;
      saveNote.hidden = false;
    }
  } catch {
    // Ignore storage access errors in private mode
  }
}

function initHeroCanvas() {
  const canvas = document.getElementById('hero-scene');
  if (!canvas) return;
  const ctx = canvas.getContext('2d');
  if (!ctx) return;

  const W = 256;
  const H = 112;
  const prefersReducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  const stars = [
    [16, 12, 0], [42, 22, 1], [68, 9, 2], [96, 18, 0], [128, 8, 1],
    [154, 24, 2], [186, 14, 0], [214, 20, 1], [238, 11, 2], [28, 34, 1],
    [82, 32, 0], [168, 36, 2], [226, 33, 0], [112, 28, 1]
  ];

  function px(x, y, w, h, color) {
    ctx.fillStyle = color;
    ctx.fillRect(Math.floor(x), Math.floor(y), Math.floor(w), Math.floor(h));
  }

  function drawCastle(x, y) {
    // Keep body
    px(x + 8, y + 18, 40, 26, '#bcbcbc');
    px(x + 10, y + 20, 36, 24, '#7c7c7c');
    // Towers
    px(x, y + 10, 12, 34, '#bcbcbc');
    px(x + 44, y + 10, 12, 34, '#bcbcbc');
    px(x + 20, y + 4, 16, 40, '#fcfcfc');
    px(x + 22, y + 6, 12, 38, '#bcbcbc');
    // Battlements
    for (let i = 0; i < 3; i++) {
      px(x + i * 4, y + 6, 3, 4, '#fcfcfc');
      px(x + 44 + i * 4, y + 6, 3, 4, '#fcfcfc');
    }
    for (let i = 0; i < 4; i++) {
      px(x + 20 + i * 4, y, 3, 4, '#fcfcfc');
    }
    // Red royal banners
    px(x + 27, y - 6, 1, 6, '#fcfcfc');
    px(x + 28, y - 6, 5, 3, '#d82800');
    // Gate & windows
    px(x + 24, y + 32, 8, 12, '#000000');
    px(x + 25, y + 30, 6, 2, '#000000');
    px(x + 4, y + 18, 4, 5, '#000000');
    px(x + 48, y + 18, 4, 5, '#000000');
    px(x + 26, y + 14, 4, 5, '#f8b800');
  }

  function drawHero(x, y, step) {
    // Blue helmet & horns
    px(x + 2, y, 10, 4, '#0078f8');
    px(x + 1, y + 1, 2, 2, '#3cbcfc');
    px(x + 11, y + 1, 2, 2, '#3cbcfc');
    // Visor / face
    px(x + 3, y + 4, 8, 4, '#fce4a0');
    px(x + 5, y + 5, 1, 2, '#000000');
    px(x + 9, y + 5, 1, 2, '#000000');
    // Armor tunic
    px(x + 2, y + 8, 10, 6, '#0078f8');
    px(x + 4, y + 9, 6, 4, '#3cbcfc');
    // Sword raised slightly
    px(x + 13, y + 2 - step, 2, 10, '#fcfcfc');
    px(x + 12, y + 9 - step, 4, 2, '#f8b800');
    // Shield
    px(x - 1, y + 8, 4, 6, '#a81000');
    px(x, y + 9, 2, 4, '#f8b800');
    // Boots
    px(x + 3, y + 14, 3, 2 + (step ? 0 : 1), '#503000');
    px(x + 8, y + 14, 3, 2 + (step ? 1 : 0), '#503000');
  }

  function drawSlime(x, y, bounce) {
    const by = y - bounce;
    px(x + 6, by, 2, 2, '#3cbcfc');
    px(x + 5, by + 2, 4, 2, '#3cbcfc');
    px(x + 3, by + 4, 8, 2, '#3cbcfc');
    px(x + 1, by + 6, 12, 4, '#3cbcfc');
    px(x + 2, by + 10, 10, 2, '#0078f8');
    // Eyes
    px(x + 4, by + 6, 2, 2, '#fcfcfc');
    px(x + 8, by + 6, 2, 2, '#fcfcfc');
    px(x + 5, by + 7, 1, 1, '#000000');
    px(x + 9, by + 7, 1, 1, '#000000');
    // Smile
    px(x + 5, by + 9, 4, 1, '#d82800');
  }

  function render(now) {
    const t = prefersReducedMotion ? 0 : now / 1000;
    const step = Math.floor(t * 2.4) % 2;
    const bounce = prefersReducedMotion ? 0 : Math.round(Math.abs(Math.sin(t * 3.8)) * 3);

    // Night sky bands (authentic NES palette steps)
    px(0, 0, W, 38, '#000000');
    px(0, 38, W, 24, '#001848');
    px(0, 62, W, 16, '#003888');

    // Moon
    px(214, 14, 12, 12, '#f8d878');
    px(218, 14, 8, 10, '#000000');

    // Twinkling stars
    stars.forEach(([sx, sy, phase]) => {
      const bright = prefersReducedMotion || (Math.floor(t * 2 + phase) % 3 !== 0);
      px(sx, sy, 2, 2, bright ? '#fcfcfc' : '#3cbcfc');
    });

    // Distant mountains
    for (let i = 0; i < 6; i++) {
      const mx = i * 48 - 8;
      px(mx + 14, 58, 16, 20, '#303060');
      px(mx + 6, 66, 32, 12, '#303060');
      px(mx + 18, 54, 8, 6, '#505088');
    }

    // Tantegel Castle silhouette on the right
    drawCastle(168, 34);

    // Ground & pixel grass tiles
    px(0, 78, W, 34, '#00a800');
    px(0, 78, W, 3, '#58d854');
    // Brick road leading to castle
    px(0, 92, W, 14, '#c84c0c');
    px(0, 92, W, 2, '#f8b800');
    for (let bx = 0; bx < W; bx += 16) {
      px(bx, 94, 1, 12, '#7c2800');
      px(bx + 8, 99, 1, 7, '#7c2800');
    }
    px(0, 99, W, 1, '#7c2800');

    // Water shore shimmer at bottom
    px(0, 106, W, 6, '#0058f8');
    const waveShift = Math.floor(t * 2) % 2 ? 4 : 0;
    for (let wx = waveShift; wx < W; wx += 16) {
      px(wx, 108, 6, 1, '#3cbcfc');
    }

    // Hero & Blue Slime facing off on the road
    drawHero(56, 80, step);
    drawSlime(124, 84, bounce);

    if (!prefersReducedMotion) {
      requestAnimationFrame(render);
    }
  }

  requestAnimationFrame(render);
}

if (document.readyState === 'loading') {
  document.addEventListener('DOMContentLoaded', () => {
    initSaveBadge();
    initHeroCanvas();
  });
} else {
  initSaveBadge();
  initHeroCanvas();
}
