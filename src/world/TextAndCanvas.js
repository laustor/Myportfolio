import * as THREE from 'three';

/**
 * Studio-Grade Editorial Canvas2D texture generators for architectural
 * 3D billboards, monoliths, hero monument, Redbecoz stage, social tiles,
 * and playful zone signage.
 *
 * Anti-shimmering mipmap + anisotropy filtering enabled on every texture.
 */

let _maxAnisotropy = 4;

export function setMaxAnisotropy(max) {
  _maxAnisotropy = Math.max(1, Math.min(8, max || 4));
}

export function configureCanvasTexture(tex) {
  tex.anisotropy = Math.min(8, _maxAnisotropy);
  tex.minFilter = THREE.LinearMipmapLinearFilter;
  tex.magFilter = THREE.LinearFilter;
  tex.generateMipmaps = true;
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  return tex;
}

export function createDecalMaterial(tex, options = {}) {
  return new THREE.MeshBasicMaterial({
    map: tex,
    transparent: Boolean(options.transparent),
    depthWrite: options.depthWrite !== undefined ? options.depthWrite : !options.transparent,
    polygonOffset: true,
    polygonOffsetFactor: -1,
    polygonOffsetUnits: -1,
  });
}

const THEME = {
  cream: '#FAF3E8',
  creamBorder: '#E2D0BC',
  creamPill: '#EFE2D0',
  charcoal: '#1C1917',
  charcoalBorder: '#3C342E',
  charcoalPill: '#2B2521',
  ink: '#1A1614',
  mutedDark: '#574B43',
  mutedLight: '#CFC2B6',
  terracotta: '#E86A33',
  amber: '#F4A261',
  red: '#D94436',
};

const SHORT_PROJECT_SUMMARIES = {
  ayuxhdots2: 'Minimal Arch + Hyprland dotfiles',
  'power-menu': 'Zero-daemon fuzzel power switcher',
  'my-portfolio': 'Fast static site on Vercel',
  'fluxon-storm': 'Educational CLI load-test simulator',
};

const SHORT_PROJECT_TITLES = {
  ayuxhdots2: 'Ayuxhdots2',
  'power-menu': 'Power Menu',
  'my-portfolio': 'My Portfolio',
  'fluxon-storm': 'fluxon Storm',
};

const SHORT_SKILL_TITLES = {
  'os-wm': 'OS & WM',
  'dev-tools': 'Dev Tools',
  'media-auto': 'A/V Auto',
  'cyber-net': 'Cybersec',
};

function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.lineTo(x + w - r, y);
  ctx.quadraticCurveTo(x + w, y, x + w, y + r);
  ctx.lineTo(x + w, y + h - r);
  ctx.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
  ctx.lineTo(x + r, y + h);
  ctx.quadraticCurveTo(x, y + h, x, y + h - r);
  ctx.lineTo(x, y + r);
  ctx.quadraticCurveTo(x, y, x + r, y);
  ctx.closePath();
}

function drawPillRow(ctx, labels, startX, centerY, maxWidth, font, bg, fg, border) {
  ctx.font = font;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  let tx = startX;
  const height = 58;
  const gap = 16;

  for (const label of labels) {
    const tw = ctx.measureText(label).width + 46;
    if (tx + tw > startX + maxWidth) break;
    roundRect(ctx, tx, centerY - height / 2, tw, height, height / 2);
    ctx.fillStyle = bg;
    ctx.fill();
    if (border) {
      ctx.strokeStyle = border;
      ctx.lineWidth = 3;
      ctx.stroke();
    }
    ctx.fillStyle = fg;
    ctx.fillText(label, tx + tw / 2, centerY + 1);
    tx += tw + gap;
  }
}

function drawBottomBar(ctx, w, h, leftText, rightText, bg, fg, accent) {
  ctx.fillStyle = bg;
  ctx.fillRect(0, h - 68, w, 68);
  ctx.fillStyle = accent;
  ctx.fillRect(0, h - 68, 12, 68);

  ctx.textBaseline = 'middle';
  ctx.font = '700 26px "JetBrains Mono", monospace';
  ctx.fillStyle = fg;
  ctx.textAlign = 'left';
  ctx.fillText(leftText, 56, h - 33);

  ctx.textAlign = 'right';
  ctx.fillStyle = accent;
  ctx.fillText(rightText, w - 56, h - 33);
}

function drawFallbackIcon(ctx, iconKey, cx, cy, size, color) {
  ctx.save();
  ctx.translate(cx, cy);
  ctx.fillStyle = color;
  ctx.strokeStyle = color;
  ctx.lineWidth = Math.max(4, size * 0.1);
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  const r = size * 0.42;

  switch (iconKey) {
    case 'archlinux':
    case 'linux':
      ctx.beginPath();
      ctx.moveTo(0, -r);
      ctx.lineTo(r * 0.85, r * 0.9);
      ctx.quadraticCurveTo(0, r * 0.35, -r * 0.85, r * 0.9);
      ctx.closePath();
      ctx.fill();
      break;
    case 'gnubash':
    case 'terminal':
      ctx.beginPath();
      ctx.moveTo(-r * 0.65, -r * 0.45);
      ctx.lineTo(-r * 0.08, 0);
      ctx.lineTo(-r * 0.65, r * 0.45);
      ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(r * 0.08, r * 0.45);
      ctx.lineTo(r * 0.72, r * 0.45);
      ctx.stroke();
      break;
    case 'vercel':
      ctx.beginPath();
      ctx.moveTo(0, -r * 0.85);
      ctx.lineTo(r * 0.95, r * 0.8);
      ctx.lineTo(-r * 0.95, r * 0.8);
      ctx.closePath();
      ctx.fill();
      break;
    case 'wireshark':
      ctx.beginPath();
      ctx.moveTo(-r * 0.85, r * 0.65);
      ctx.quadraticCurveTo(-r * 0.1, -r * 0.95, r * 0.45, -r * 0.75);
      ctx.quadraticCurveTo(r * 0.1, -r * 0.1, r * 0.85, r * 0.65);
      ctx.closePath();
      ctx.fill();
      break;
    case 'python':
      ctx.beginPath();
      ctx.arc(-r * 0.2, -r * 0.2, r * 0.48, 0, Math.PI * 2);
      ctx.stroke();
      ctx.beginPath();
      ctx.arc(r * 0.2, r * 0.2, r * 0.48, 0, Math.PI * 2);
      ctx.stroke();
      break;
    case 'ffmpeg':
      ctx.beginPath();
      ctx.moveTo(-r * 0.65, -r * 0.65);
      ctx.lineTo(r * 0.65, r * 0.65);
      ctx.moveTo(-r * 0.65, r * 0.1);
      ctx.lineTo(r * 0.1, -r * 0.65);
      ctx.moveTo(-r * 0.1, r * 0.65);
      ctx.lineTo(r * 0.65, -r * 0.1);
      ctx.stroke();
      break;
    case 'github':
      ctx.beginPath();
      ctx.arc(0, 0, r * 0.78, 0, Math.PI * 2);
      ctx.stroke();
      ctx.beginPath();
      ctx.arc(0, -r * 0.04, r * 0.34, 0, Math.PI * 2);
      ctx.fill();
      break;
    case 'youtube':
      roundRect(ctx, -r * 0.95, -r * 0.65, r * 1.9, r * 1.3, r * 0.28);
      ctx.fill();
      ctx.fillStyle = THEME.charcoal;
      ctx.beginPath();
      ctx.moveTo(-r * 0.22, -r * 0.32);
      ctx.lineTo(r * 0.38, 0);
      ctx.lineTo(-r * 0.22, r * 0.32);
      ctx.closePath();
      ctx.fill();
      break;
    case 'instagram':
      roundRect(ctx, -r * 0.82, -r * 0.82, r * 1.64, r * 1.64, r * 0.44);
      ctx.stroke();
      ctx.beginPath();
      ctx.arc(0, 0, r * 0.38, 0, Math.PI * 2);
      ctx.stroke();
      ctx.beginPath();
      ctx.arc(r * 0.46, -r * 0.46, r * 0.1, 0, Math.PI * 2);
      ctx.fill();
      break;
    default:
      ctx.beginPath();
      ctx.arc(0, 0, r * 0.7, 0, Math.PI * 2);
      ctx.fill();
  }
  ctx.restore();
}

function loadExternalIcon(url, onLoad) {
  if (!url || typeof Image === 'undefined') return;
  const img = new Image();
  img.crossOrigin = 'anonymous';
  img.onload = () => onLoad(img);
  img.onerror = () => {};
  img.src = url;
}

/**
 * Painted ground text / emblem label.
 */
export function createGroundTextTexture(lines, options = {}) {
  const w = options.width || 1200;
  const h = options.height || 192;
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d');

  ctx.clearRect(0, 0, w, h);

  if (options.bgColor) {
    roundRect(ctx, 14, 14, w - 28, h - 28, 28);
    ctx.fillStyle = options.bgColor;
    ctx.fill();
    if (options.borderColor) {
      ctx.strokeStyle = options.borderColor;
      ctx.lineWidth = 6;
      ctx.stroke();
    }
  }

  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';

  const count = lines.length;
  lines.forEach((line, idx) => {
    ctx.font = line.font || '700 48px "Fredoka", "Plus Jakarta Sans", system-ui, sans-serif';
    ctx.fillStyle = line.color || THEME.cream;
    const y = ((idx + 1) / (count + 1)) * h + (line.yOffset || 0);
    ctx.fillText(line.text, w / 2, y);
  });

  return configureCanvasTexture(new THREE.CanvasTexture(canvas));
}

/**
 * Studio-Grade Hero Monument plate (1024x512).
 */
export function createHeroMonumentTexture(profile) {
  const w = 1024;
  const h = 512;
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d');

  ctx.fillStyle = THEME.cream;
  ctx.fillRect(0, 0, w, h);

  // Subtle architectural grid lines
  ctx.strokeStyle = 'rgba(26, 22, 20, 0.04)';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(56, 78);
  ctx.lineTo(w - 56, 78);
  ctx.moveTo(56, 268);
  ctx.lineTo(w - 56, 268);
  ctx.stroke();

  // Top terracotta accent bar
  ctx.fillStyle = THEME.terracotta;
  ctx.fillRect(0, 0, w, 14);

  // Eyebrow metadata
  ctx.textAlign = 'left';
  ctx.textBaseline = 'middle';
  ctx.font = '700 24px "JetBrains Mono", monospace';
  ctx.fillStyle = THEME.terracotta;
  ctx.fillText(`IDENTITY  ·  AGE ${profile.age} · ${profile.location.toUpperCase()}`, 56, 52);

  // Huge bold Name
  ctx.font = '800 104px "Plus Jakarta Sans", system-ui, sans-serif';
  ctx.fillStyle = THEME.ink;
  ctx.fillText(profile.name.toUpperCase(), 54, 150);

  // Short punchy subtitle
  ctx.font = '700 42px "Plus Jakarta Sans", system-ui, sans-serif';
  ctx.fillStyle = THEME.mutedDark;
  ctx.fillText('Arch Linux · Cybersec · Creator', 56, 232);

  // Clean large pill tags
  drawPillRow(
    ctx,
    ['Hyprland', 'Security', 'Redbecoz'],
    56,
    346,
    w - 112,
    '700 34px "JetBrains Mono", monospace',
    THEME.creamPill,
    THEME.ink,
    THEME.creamBorder
  );

  drawBottomBar(
    ctx,
    w,
    h,
    `@${profile.githubHandle}  ·  ${profile.devHandle}`,
    'EXPLORE ↗',
    THEME.charcoal,
    THEME.cream,
    THEME.amber
  );

  return configureCanvasTexture(new THREE.CanvasTexture(canvas));
}

/**
 * Studio-Grade Editorial Project Billboard (1024x512).
 */
export function createProjectBillboardTexture(project, index = 0) {
  const w = 1024;
  const h = 512;
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d');
  const tex = new THREE.CanvasTexture(canvas);
  configureCanvasTexture(tex);

  const isLight = index % 2 === 0;
  const bg = isLight ? THEME.cream : THEME.charcoal;
  const border = isLight ? THEME.creamBorder : THEME.charcoalBorder;
  const textMain = isLight ? THEME.ink : THEME.cream;
  const textSub = isLight ? THEME.mutedDark : THEME.mutedLight;
  const pillBg = isLight ? THEME.creamPill : THEME.charcoalPill;
  const accent = isLight ? THEME.terracotta : THEME.amber;

  const title = SHORT_PROJECT_TITLES[project.id] || project.title;
  const summary = SHORT_PROJECT_SUMMARIES[project.id] || 'Interactive build showcase';
  const tags = project.tags.slice(0, 3);

  const paint = (loadedImg = null) => {
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, w, h);

    // Top accent bar
    ctx.fillStyle = accent;
    ctx.fillRect(0, 0, w, 14);

    // Eyebrow label + crisp rule
    ctx.textAlign = 'left';
    ctx.textBaseline = 'middle';
    ctx.font = '700 24px "JetBrains Mono", monospace';
    ctx.fillStyle = accent;
    ctx.fillText(`PROJECT 0${index + 1}  ·  ${project.badge}`, 56, 52);

    ctx.fillStyle = border;
    ctx.fillRect(56, 78, w - 112, 3);

    // Massive Headline
    ctx.font = '800 88px "Plus Jakarta Sans", system-ui, sans-serif';
    ctx.fillStyle = textMain;
    ctx.fillText(title, 56, 152);

    // Top-right architectural icon medallion
    ctx.fillStyle = pillBg;
    ctx.beginPath();
    ctx.arc(w - 108, 154, 52, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = border;
    ctx.lineWidth = 4;
    ctx.stroke();

    if (loadedImg) {
      ctx.drawImage(loadedImg, w - 140, 122, 64, 64);
    } else {
      drawFallbackIcon(ctx, project.iconKey, w - 108, 154, 66, accent);
    }

    // Punchy 1-line summary
    ctx.font = '700 42px "Plus Jakarta Sans", system-ui, sans-serif';
    ctx.fillStyle = textSub;
    ctx.fillText(summary, 56, 240);

    // Subtle divider
    ctx.fillStyle = border;
    ctx.fillRect(56, 282, w - 112, 2);

    // 3 large pill tags
    drawPillRow(
      ctx,
      tags,
      56,
      356,
      w - 112,
      '700 32px "JetBrains Mono", monospace',
      pillBg,
      textMain,
      border
    );

    drawBottomBar(
      ctx,
      w,
      h,
      'DRIVE ON PAD',
      'PRESS ENTER ↗',
      isLight ? THEME.charcoal : '#2B2420',
      THEME.cream,
      accent
    );

    tex.needsUpdate = true;
  };

  paint(null);
  const iconTint = isLight ? 'e86a33' : 'faf3e8';
  const tintedUrl = project.iconCdn
    ? project.iconCdn.replace(/\/[0-9a-fA-F]{6}$/, `/${iconTint}`)
    : null;
  loadExternalIcon(tintedUrl, paint);
  return tex;
}

/**
 * Studio-Grade Vertical Skill Monolith (768x1024).
 */
export function createSkillMonolithTexture(skill, index = 0) {
  const w = 768;
  const h = 1024;
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d');
  const tex = new THREE.CanvasTexture(canvas);
  configureCanvasTexture(tex);

  const title = SHORT_SKILL_TITLES[skill.id] || skill.title;
  const topItems = skill.items.slice(0, 5);
  const accent = index % 2 === 0 ? THEME.terracotta : THEME.amber;

  const paint = (loadedImg = null) => {
    ctx.fillStyle = THEME.charcoal;
    ctx.fillRect(0, 0, w, h);

    ctx.fillStyle = accent;
    ctx.fillRect(0, 0, w, 18);

    // Eyebrow
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.font = '700 26px "JetBrains Mono", monospace';
    ctx.fillStyle = accent;
    ctx.fillText(`CORE STACK 0${index + 1}`, w / 2, 66);

    // Icon badge
    ctx.fillStyle = THEME.charcoalPill;
    ctx.beginPath();
    ctx.arc(w / 2, 162, 68, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = accent;
    ctx.lineWidth = 4;
    ctx.stroke();

    if (loadedImg) {
      ctx.drawImage(loadedImg, w / 2 - 40, 122, 80, 80);
    } else {
      drawFallbackIcon(ctx, skill.iconKey, w / 2, 162, 82, THEME.cream);
    }

    // Massive Title
    ctx.font = '800 84px "Plus Jakarta Sans", system-ui, sans-serif';
    ctx.fillStyle = THEME.cream;
    ctx.fillText(title, w / 2, 294);

    ctx.fillStyle = THEME.charcoalBorder;
    ctx.fillRect(58, 362, w - 116, 3);

    // Stacked bold editorial pills
    let y = 446;
    for (let i = 0; i < topItems.length; i++) {
      const shortItem = topItems[i].split('(')[0].trim();
      roundRect(ctx, 56, y - 38, w - 112, 76, 18);
      ctx.fillStyle = THEME.charcoalPill;
      ctx.fill();
      ctx.strokeStyle = THEME.charcoalBorder;
      ctx.lineWidth = 3;
      ctx.stroke();

      // Left color tab inside pill
      ctx.fillStyle = accent;
      roundRect(ctx, 72, y - 14, 10, 28, 5);
      ctx.fill();

      ctx.font = '700 36px "JetBrains Mono", monospace';
      ctx.fillStyle = THEME.cream;
      ctx.textAlign = 'center';
      ctx.fillText(shortItem, w / 2 + 8, y + 2);
      y += 96;
    }

    drawBottomBar(ctx, w, h, 'SKILLS', 'ENTER ↗', '#2B2420', THEME.cream, accent);
    tex.needsUpdate = true;
  };

  paint(null);
  const tintedUrl = skill.iconCdn
    ? skill.iconCdn.replace(/\/[0-9a-fA-F]{6}$/, '/faf3e8')
    : null;
  loadExternalIcon(tintedUrl, paint);
  return tex;
}

/**
 * Studio-Grade Currently Focused On board (1024x512).
 */
export function createFocusBoardTexture() {
  const w = 1024;
  const h = 512;
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d');

  ctx.fillStyle = THEME.cream;
  ctx.fillRect(0, 0, w, h);
  ctx.fillStyle = THEME.amber;
  ctx.fillRect(0, 0, w, 14);

  ctx.textAlign = 'left';
  ctx.textBaseline = 'middle';
  ctx.font = '700 24px "JetBrains Mono", monospace';
  ctx.fillStyle = THEME.terracotta;
  ctx.fillText('ROADMAP  ·  ACTIVE FOCUS', 56, 52);

  ctx.fillStyle = THEME.creamBorder;
  ctx.fillRect(56, 78, w - 112, 3);

  ctx.font = '800 84px "Plus Jakarta Sans", system-ui, sans-serif';
  ctx.fillStyle = THEME.ink;
  ctx.fillText('NOW FOCUSED', 56, 148);

  const items = [
    'Linux & Ethical Cybersecurity',
    'Minimal CLI & Shell Utilities',
    'Daily Short-Form Tech Videos',
  ];

  let y = 246;
  items.forEach((text, i) => {
    ctx.fillStyle = i % 2 === 0 ? THEME.terracotta : THEME.amber;
    roundRect(ctx, 56, y - 12, 24, 24, 6);
    ctx.fill();

    ctx.font = '700 42px "Plus Jakarta Sans", system-ui, sans-serif';
    ctx.fillStyle = THEME.ink;
    ctx.fillText(text, 102, y + 1);
    y += 72;
  });

  drawBottomBar(ctx, w, h, 'DRIVE ON PAD', 'PRESS ENTER ↗', THEME.charcoal, THEME.cream, THEME.amber);
  return configureCanvasTexture(new THREE.CanvasTexture(canvas));
}

/**
 * Studio-Grade Redbecoz YouTube Channel showcase (1024x512).
 */
export function createRedbecozTexture(profile) {
  const w = 1024;
  const h = 512;
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d');
  const tex = new THREE.CanvasTexture(canvas);
  configureCanvasTexture(tex);

  const paint = (loadedImg = null) => {
    ctx.fillStyle = THEME.charcoal;
    ctx.fillRect(0, 0, w, h);
    ctx.fillStyle = THEME.red;
    ctx.fillRect(0, 0, w, 14);

    ctx.textAlign = 'left';
    ctx.textBaseline = 'middle';
    ctx.font = '700 24px "JetBrains Mono", monospace';
    ctx.fillStyle = THEME.red;
    ctx.fillText('YOUTUBE  ·  SHORTS & REELS', 56, 52);

    ctx.fillStyle = THEME.charcoalBorder;
    ctx.fillRect(56, 78, w - 112, 3);

    // Play badge
    roundRect(ctx, 56, 108, 128, 92, 22);
    ctx.fillStyle = THEME.red;
    ctx.fill();
    if (loadedImg) {
      ctx.drawImage(loadedImg, 80, 114, 80, 80);
    } else {
      ctx.fillStyle = THEME.cream;
      ctx.beginPath();
      ctx.moveTo(106, 132);
      ctx.lineTo(146, 154);
      ctx.lineTo(106, 176);
      ctx.closePath();
      ctx.fill();
    }

    ctx.font = '800 94px "Plus Jakarta Sans", system-ui, sans-serif';
    ctx.fillStyle = THEME.cream;
    ctx.fillText(profile.youtubeName, 214, 156);

    ctx.font = '700 44px "Plus Jakarta Sans", system-ui, sans-serif';
    ctx.fillStyle = THEME.mutedLight;
    ctx.fillText('30–40s Tech & AI Shorts', 56, 250);

    drawPillRow(
      ctx,
      ['Arch Linux', 'Rust', 'Pipelines'],
      56,
      354,
      w - 112,
      '700 32px "JetBrains Mono", monospace',
      THEME.charcoalPill,
      THEME.cream,
      THEME.charcoalBorder
    );

    drawBottomBar(ctx, w, h, 'DRIVE ON PAD', 'VISIT CHANNEL ↗', '#2B2420', THEME.cream, THEME.red);
    tex.needsUpdate = true;
  };

  paint(null);
  loadExternalIcon('https://cdn.simpleicons.org/youtube/faf3e8', paint);
  return tex;
}

/**
 * Drivable Social Tile texture (512x512).
 */
export function createSocialTileTexture(social) {
  const w = 512;
  const h = 512;
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d');
  const tex = new THREE.CanvasTexture(canvas);
  configureCanvasTexture(tex);

  const isYouTube = social.iconKey === 'youtube';
  const accent = isYouTube ? THEME.red : social.iconKey === 'github' ? THEME.terracotta : THEME.amber;

  const paint = (loadedImg = null) => {
    ctx.fillStyle = THEME.charcoal;
    ctx.fillRect(0, 0, w, h);

    roundRect(ctx, 18, 18, w - 36, h - 36, 28);
    ctx.strokeStyle = accent;
    ctx.lineWidth = 12;
    ctx.stroke();

    if (loadedImg) {
      ctx.drawImage(loadedImg, w / 2 - 70, 72, 140, 140);
    } else {
      drawFallbackIcon(ctx, social.iconKey, w / 2, 148, 148, THEME.cream);
    }

    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.font = '700 32px "JetBrains Mono", monospace';
    ctx.fillStyle = accent;
    ctx.fillText(social.title.toUpperCase(), w / 2, 286);

    ctx.font = '800 52px "Plus Jakarta Sans", system-ui, sans-serif';
    ctx.fillStyle = THEME.cream;
    ctx.fillText(social.handle, w / 2, 360);

    ctx.font = '700 26px "JetBrains Mono", monospace';
    ctx.fillStyle = THEME.mutedLight;
    ctx.fillText('PRESS ENTER', w / 2, 434);

    tex.needsUpdate = true;
  };

  paint(null);
  const tintedUrl = social.iconCdn
    ? social.iconCdn.replace(/\/[0-9a-fA-F]{6}$/, '/faf3e8')
    : null;
  loadExternalIcon(tintedUrl, paint);
  return tex;
}

/**
 * Studio-Grade Contact / Instagram Showcase Monolith (1024x512).
 */
export function createContactBoardTexture(profile) {
  const w = 1024;
  const h = 512;
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d');
  const tex = new THREE.CanvasTexture(canvas);
  configureCanvasTexture(tex);

  const paint = (loadedImg = null) => {
    ctx.fillStyle = THEME.charcoal;
    ctx.fillRect(0, 0, w, h);

    // Warm Instagram gradient accent bar
    const topGrad = ctx.createLinearGradient(0, 0, w, 0);
    topGrad.addColorStop(0, '#F58529');
    topGrad.addColorStop(0.5, '#DD2A7B');
    topGrad.addColorStop(1, '#E86A33');
    ctx.fillStyle = topGrad;
    ctx.fillRect(0, 0, w, 16);

    ctx.textAlign = 'left';
    ctx.textBaseline = 'middle';
    ctx.font = '700 24px "JetBrains Mono", monospace';
    ctx.fillStyle = '#FFB88C';
    ctx.fillText('CONTACT  ·  INSTAGRAM', 56, 54);

    ctx.fillStyle = THEME.charcoalBorder;
    ctx.fillRect(56, 80, w - 112, 3);

    // Instagram gradient icon badge
    const iconGrad = ctx.createLinearGradient(56, 110, 198, 252);
    iconGrad.addColorStop(0, '#F58529');
    iconGrad.addColorStop(0.55, '#DD2A7B');
    iconGrad.addColorStop(1, '#8134AF');
    roundRect(ctx, 56, 114, 140, 140, 34);
    ctx.fillStyle = iconGrad;
    ctx.fill();

    if (loadedImg) {
      ctx.drawImage(loadedImg, 84, 142, 84, 84);
    } else {
      drawFallbackIcon(ctx, 'instagram', 126, 184, 92, THEME.cream);
    }

    // Name & Handle
    ctx.font = '800 84px "Plus Jakarta Sans", system-ui, sans-serif';
    ctx.fillStyle = THEME.cream;
    ctx.fillText(profile.name, 228, 152);

    ctx.font = '700 54px "JetBrains Mono", monospace';
    ctx.fillStyle = '#F4A261';
    ctx.fillText(profile.instagramDisplay, 228, 226);

    // Clean subtitle
    ctx.font = '700 38px "Plus Jakarta Sans", system-ui, sans-serif';
    ctx.fillStyle = THEME.mutedLight;
    ctx.fillText(profile.instagramSubtitle, 56, 332);

    drawBottomBar(
      ctx,
      w,
      h,
      'DRIVE ON PAD',
      'CONNECT WITH AYUSH ↗',
      '#2B2420',
      THEME.cream,
      '#F58529'
    );
    tex.needsUpdate = true;
  };

  paint(null);
  loadExternalIcon('https://cdn.simpleicons.org/instagram/faf3e8', paint);
  return tex;
}

/**
 * Playful Bruno Simon–style signpost & arch header texture (Fredoka!).
 */
export function createSignBladeTexture(label, accent = THEME.terracotta) {
  const w = 512;
  const h = 116;
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d');

  ctx.fillStyle = THEME.charcoal;
  ctx.fillRect(0, 0, w, h);

  ctx.strokeStyle = THEME.charcoalBorder;
  ctx.lineWidth = 6;
  ctx.strokeRect(3, 3, w - 6, h - 6);

  ctx.fillStyle = accent;
  ctx.fillRect(0, 0, 22, h);
  ctx.fillRect(w - 22, 0, 22, h);

  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.font = '700 44px "Fredoka", "Plus Jakarta Sans", system-ui, sans-serif';
  ctx.fillStyle = THEME.cream;
  ctx.fillText(label, w / 2, h / 2 + 2);

  return configureCanvasTexture(new THREE.CanvasTexture(canvas));
}
