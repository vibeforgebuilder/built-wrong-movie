import * as THREE from 'three';
import { CharacterId } from '../types/storyboard';

/**
 * Generates high-DPI 2D paper-cutout cartoon character textures with thick outlines,
 * period 19th-century railroading attire, and expressive comic cues (purple angry boss
 * with ear steam, striped-cap young engineer, bowler-hat rival mogul).
 */
export function createCharacterTexture(characterId: CharacterId): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 680;
  const ctx = canvas.getContext('2d')!;

  ctx.clearRect(0, 0, canvas.width, canvas.height);

  // Subtle paper-cutout drop shadow silhouette
  ctx.save();
  ctx.lineJoin = 'round';
  ctx.lineCap = 'round';

  const cx = 256;
  const strokeMain = '#111827';

  // Stick legs & boots
  ctx.strokeStyle = strokeMain;
  ctx.lineWidth = 14;
  ctx.beginPath();
  ctx.moveTo(cx - 34, 465);
  ctx.lineTo(cx - 46, 610);
  ctx.moveTo(cx + 34, 465);
  ctx.lineTo(cx + 46, 610);
  ctx.stroke();

  // Boots
  ctx.fillStyle = '#1f2937';
  ctx.beginPath();
  ctx.roundRect(cx - 74, 598, 46, 26, 10);
  ctx.roundRect(cx + 28, 598, 46, 26, 10);
  ctx.fill();
  ctx.lineWidth = 7;
  ctx.stroke();

  if (characterId === 'engineer') {
    // Torso: Blue denim overall + warm tan work vest
    ctx.fillStyle = '#2563eb';
    ctx.beginPath();
    ctx.roundRect(cx - 64, 305, 128, 170, 26);
    ctx.fill();
    ctx.lineWidth = 10;
    ctx.strokeStyle = strokeMain;
    ctx.stroke();

    // Vest panels
    ctx.fillStyle = '#d97706';
    ctx.beginPath();
    ctx.roundRect(cx - 58, 310, 44, 140, 12);
    ctx.roundRect(cx + 14, 310, 44, 140, 12);
    ctx.fill();
    ctx.lineWidth = 7;
    ctx.stroke();

    // Stick arms holding calipers
    ctx.lineWidth = 13;
    ctx.beginPath();
    ctx.moveTo(cx - 62, 335);
    ctx.lineTo(cx - 122, 415);
    ctx.moveTo(cx + 62, 335);
    ctx.lineTo(cx + 128, 395);
    ctx.stroke();

    // Steel calipers in right hand
    ctx.strokeStyle = '#cbd5e1';
    ctx.lineWidth = 9;
    ctx.beginPath();
    ctx.moveTo(cx + 128, 395);
    ctx.lineTo(cx + 165, 345);
    ctx.lineTo(cx + 185, 412);
    ctx.stroke();

    // Circular cartoon head
    ctx.fillStyle = '#fde68a';
    ctx.strokeStyle = strokeMain;
    ctx.lineWidth = 10;
    ctx.beginPath();
    ctx.arc(cx, 220, 82, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    // Confident eyes + brow
    ctx.fillStyle = '#111827';
    ctx.beginPath();
    ctx.arc(cx - 26, 212, 10, 0, Math.PI * 2);
    ctx.arc(cx + 26, 212, 10, 0, Math.PI * 2);
    ctx.fill();

    ctx.lineWidth = 7;
    ctx.beginPath();
    ctx.arc(cx, 236, 28, 0.15 * Math.PI, 0.85 * Math.PI);
    ctx.stroke();

    // Striped 19th-century engineer cap
    ctx.fillStyle = '#f8fafc';
    ctx.beginPath();
    ctx.arc(cx, 168, 78, Math.PI, 0);
    ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = '#2563eb';
    ctx.lineWidth = 10;
    for (let sx = -45; sx <= 45; sx += 22) {
      ctx.beginPath();
      ctx.moveTo(cx + sx, 102);
      ctx.lineTo(cx + sx, 168);
      ctx.stroke();
    }
    ctx.strokeStyle = strokeMain;
    ctx.lineWidth = 9;
    ctx.beginPath();
    ctx.arc(cx, 168, 78, Math.PI, 0);
    ctx.closePath();
    ctx.stroke();

    // Cap brim
    ctx.fillStyle = '#1e3a8a';
    ctx.beginPath();
    ctx.roundRect(cx - 88, 158, 176, 22, 10);
    ctx.fill();
    ctx.stroke();
  } else if (characterId === 'boss_purple') {
    // Wide industrialist coat + pocket watch chain
    ctx.fillStyle = '#1e293b';
    ctx.beginPath();
    ctx.roundRect(cx - 82, 298, 164, 178, 28);
    ctx.fill();
    ctx.lineWidth = 10;
    ctx.strokeStyle = strokeMain;
    ctx.stroke();

    // Crimson tie + gold pocket chain
    ctx.fillStyle = '#e11d48';
    ctx.beginPath();
    ctx.moveTo(cx, 312);
    ctx.lineTo(cx - 16, 405);
    ctx.lineTo(cx, 425);
    ctx.lineTo(cx + 16, 405);
    ctx.closePath();
    ctx.fill();

    ctx.strokeStyle = '#fbbf24';
    ctx.lineWidth = 6;
    ctx.beginPath();
    ctx.arc(cx + 32, 405, 28, 0.1 * Math.PI, 0.9 * Math.PI);
    ctx.stroke();

    // Shaking raised angry arms
    ctx.strokeStyle = strokeMain;
    ctx.lineWidth = 13;
    ctx.beginPath();
    ctx.moveTo(cx - 80, 325);
    ctx.lineTo(cx - 142, 240);
    ctx.moveTo(cx + 80, 325);
    ctx.lineTo(cx + 142, 240);
    ctx.stroke();

    // Steam clouds puffing out of BOTH ears!
    ctx.fillStyle = '#f8fafc';
    ctx.strokeStyle = '#64748b';
    ctx.lineWidth = 5;
    [-1, 1].forEach((dir) => {
      [
        [cx + dir * 116, 212, 24],
        [cx + dir * 154, 188, 30],
        [cx + dir * 195, 162, 22],
      ].forEach(([px, py, r]) => {
        ctx.beginPath();
        ctx.arc(px, py, r, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
      });
    });

    // Solid purple enraged circular head!
    ctx.fillStyle = '#9333ea';
    ctx.strokeStyle = strokeMain;
    ctx.lineWidth = 10;
    ctx.beginPath();
    ctx.arc(cx, 215, 84, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    // Furious furrowed brows + wide eyes + shouting mouth
    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    ctx.arc(cx - 28, 206, 15, 0, Math.PI * 2);
    ctx.arc(cx + 28, 206, 15, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#111827';
    ctx.beginPath();
    ctx.arc(cx - 26, 206, 6, 0, Math.PI * 2);
    ctx.arc(cx + 26, 206, 6, 0, Math.PI * 2);
    ctx.fill();

    ctx.lineWidth = 9;
    ctx.beginPath();
    ctx.moveTo(cx - 48, 180);
    ctx.lineTo(cx - 10, 196);
    ctx.moveTo(cx + 48, 180);
    ctx.lineTo(cx + 10, 196);
    ctx.stroke();

    // Shouting mouth
    ctx.fillStyle = '#4c0519';
    ctx.beginPath();
    ctx.ellipse(cx, 254, 30, 20, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    // Tall 19th-century top hat
    ctx.fillStyle = '#0f172a';
    ctx.beginPath();
    ctx.roundRect(cx - 64, 52, 128, 96, 10);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#dc2626';
    ctx.fillRect(cx - 60, 124, 120, 16);
    ctx.fillStyle = '#0f172a';
    ctx.beginPath();
    ctx.roundRect(cx - 98, 138, 196, 20, 10);
    ctx.fill();
    ctx.stroke();
  } else {
    // Rival Mogul: Burgundy tailcoat, gold monocle, bowler hat
    ctx.fillStyle = '#7f1d1d';
    ctx.beginPath();
    ctx.roundRect(cx - 74, 302, 148, 174, 26);
    ctx.fill();
    ctx.lineWidth = 10;
    ctx.strokeStyle = strokeMain;
    ctx.stroke();

    // White shirt front + bow tie
    ctx.fillStyle = '#f8fafc';
    ctx.beginPath();
    ctx.moveTo(cx - 26, 305);
    ctx.lineTo(cx + 26, 305);
    ctx.lineTo(cx, 410);
    ctx.closePath();
    ctx.fill();

    // Arms
    ctx.lineWidth = 13;
    ctx.beginPath();
    ctx.moveTo(cx - 72, 332);
    ctx.lineTo(cx - 122, 412);
    ctx.moveTo(cx + 72, 332);
    ctx.lineTo(cx + 124, 392);
    ctx.stroke();

    // Head
    ctx.fillStyle = '#fed7aa';
    ctx.lineWidth = 10;
    ctx.beginPath();
    ctx.arc(cx, 220, 80, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    // Eyes + gold monocle
    ctx.fillStyle = '#111827';
    ctx.beginPath();
    ctx.arc(cx - 26, 212, 9, 0, Math.PI * 2);
    ctx.arc(cx + 26, 212, 9, 0, Math.PI * 2);
    ctx.fill();

    ctx.strokeStyle = '#f59e0b';
    ctx.lineWidth = 6;
    ctx.beginPath();
    ctx.arc(cx + 26, 212, 22, 0, Math.PI * 2);
    ctx.stroke();

    // Mustache
    ctx.fillStyle = '#334155';
    ctx.beginPath();
    ctx.ellipse(cx - 18, 244, 22, 9, -0.15, 0, Math.PI * 2);
    ctx.ellipse(cx + 18, 244, 22, 9, 0.15, 0, Math.PI * 2);
    ctx.fill();

    // Bowler hat
    ctx.fillStyle = '#1e293b';
    ctx.strokeStyle = strokeMain;
    ctx.lineWidth = 9;
    ctx.beginPath();
    ctx.arc(cx, 156, 68, Math.PI, 0);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.beginPath();
    ctx.roundRect(cx - 94, 148, 188, 20, 10);
    ctx.fill();
    ctx.stroke();
  }

  ctx.restore();

  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.needsUpdate = true;
  return texture;
}

export function createNewspaperTexture(): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 640;
  const ctx = canvas.getContext('2d')!;

  // Vintage newsprint paper
  ctx.fillStyle = '#efe6d0';
  ctx.fillRect(0, 0, 512, 640);

  ctx.strokeStyle = '#292524';
  ctx.lineWidth = 8;
  ctx.strokeRect(18, 18, 476, 604);

  ctx.fillStyle = '#1c1917';
  ctx.font = 'bold 34px Georgia, serif';
  ctx.textAlign = 'center';
  ctx.fillText('THE RED MESA HERALD', 256, 76);

  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.moveTo(38, 96);
  ctx.lineTo(474, 96);
  ctx.moveTo(38, 106);
  ctx.lineTo(474, 106);
  ctx.stroke();

  ctx.fillStyle = '#b91c1c';
  ctx.font = '900 46px Impact, sans-serif';
  ctx.fillText('CLICKETY-CLACK', 256, 174);
  ctx.fillText('LINE MOCKED!', 256, 226);

  // Cartoon train sketch box
  ctx.fillStyle = '#e2d5b5';
  ctx.fillRect(46, 254, 420, 180);
  ctx.strokeRect(46, 254, 420, 180);

  // Simple bold locomotive silhouette
  ctx.fillStyle = '#1c1917';
  ctx.fillRect(110, 318, 220, 68);
  ctx.fillRect(265, 286, 65, 98);
  ctx.fillRect(130, 282, 26, 40);
  ctx.beginPath();
  ctx.arc(145, 395, 22, 0, Math.PI * 2);
  ctx.arc(215, 395, 22, 0, Math.PI * 2);
  ctx.arc(295, 395, 24, 0, Math.PI * 2);
  ctx.fill();

  ctx.fillStyle = '#292524';
  ctx.font = 'bold 22px Georgia, serif';
  ctx.fillText('"LOUD, BUMPY & BEHIND!"', 256, 480);

  // News columns
  ctx.fillStyle = '#57534e';
  for (let row = 0; row < 5; row++) {
    ctx.fillRect(46, 508 + row * 20, 194, 10);
    ctx.fillRect(272, 508 + row * 20, 194, 10);
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

export function createGravelTextures(maxAnisotropy: number): {
  map: THREE.CanvasTexture;
  bumpMap: THREE.CanvasTexture;
} {
  const size = 256;
  const colorCanvas = document.createElement('canvas');
  colorCanvas.width = size;
  colorCanvas.height = size;
  const cCtx = colorCanvas.getContext('2d')!;

  const bumpCanvas = document.createElement('canvas');
  bumpCanvas.width = size;
  bumpCanvas.height = size;
  const bCtx = bumpCanvas.getContext('2d')!;

  cCtx.fillStyle = '#5a5047';
  cCtx.fillRect(0, 0, size, size);
  bCtx.fillStyle = '#7f7f7f';
  bCtx.fillRect(0, 0, size, size);

  // Deterministic pseudo-random crushed ballast stones
  let seed = 1337;
  const rand = () => {
    seed = (seed * 16807) % 2147483647;
    return (seed - 1) / 2147483646;
  };

  for (let i = 0; i < 1800; i++) {
    const x = rand() * size;
    const y = rand() * size;
    const r = 1.5 + rand() * 3.5;
    const shade = Math.floor(65 + rand() * 75);
    cCtx.fillStyle = `rgb(${shade + 14}, ${shade + 5}, ${shade - 4})`;
    cCtx.beginPath();
    cCtx.arc(x, y, r, 0, Math.PI * 2);
    cCtx.fill();

    const bumpVal = Math.floor(80 + rand() * 165);
    bCtx.fillStyle = `rgb(${bumpVal}, ${bumpVal}, ${bumpVal})`;
    bCtx.beginPath();
    bCtx.arc(x, y, r, 0, Math.PI * 2);
    bCtx.fill();
  }

  const map = new THREE.CanvasTexture(colorCanvas);
  map.colorSpace = THREE.SRGBColorSpace;
  map.wrapS = THREE.RepeatWrapping;
  map.wrapT = THREE.RepeatWrapping;
  map.repeat.set(2, 16);
  map.anisotropy = maxAnisotropy;

  const bumpMap = new THREE.CanvasTexture(bumpCanvas);
  bumpMap.wrapS = THREE.RepeatWrapping;
  bumpMap.wrapT = THREE.RepeatWrapping;
  bumpMap.repeat.set(2, 16);
  bumpMap.anisotropy = maxAnisotropy;

  return { map, bumpMap };
}

export function createCanyonRockTexture(maxAnisotropy: number): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 256;
  const ctx = canvas.getContext('2d')!;

  const bands = [
    '#9a4d32',
    '#b8613d',
    '#803e2a',
    '#c77447',
    '#7a3c2b',
    '#ad5634',
    '#d28759',
    '#8b442c',
  ];

  let y = 0;
  for (let i = 0; i < 16; i++) {
    const h = 16;
    ctx.fillStyle = bands[i % bands.length];
    ctx.fillRect(0, y, 256, h);
    y += h;
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(3, 2);
  tex.anisotropy = maxAnisotropy;
  return tex;
}

export function createContactShadowTexture(): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 128;
  canvas.height = 128;
  const ctx = canvas.getContext('2d')!;
  const grad = ctx.createRadialGradient(64, 64, 4, 64, 64, 60);
  grad.addColorStop(0, 'rgba(0,0,0,0.65)');
  grad.addColorStop(1, 'rgba(0,0,0,0)');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 128, 128);
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}
