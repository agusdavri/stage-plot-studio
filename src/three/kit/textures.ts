/**
 * Texture procedurali disegnate su canvas: nessun file immagine da scaricare.
 * Ogni texture è creata una volta sola e condivisa. In ambienti senza canvas 2D
 * (test in Node) le funzioni restituiscono null e i materiali restano senza mappa.
 */
import * as THREE from 'three';

const cache = new Map<string, THREE.Texture | null>();

type Draw = (ctx: CanvasRenderingContext2D, w: number, h: number) => void;

function canvasTex(
  key: string,
  w: number,
  h: number,
  draw: Draw,
  o: { srgb?: boolean; repeat?: [number, number]; aniso?: number } = {},
): THREE.Texture | null {
  if (cache.has(key)) return cache.get(key)!;
  let tex: THREE.Texture | null = null;
  try {
    const c = typeof document !== 'undefined' ? document.createElement('canvas') : null;
    const ctx = c?.getContext('2d');
    if (c && ctx) {
      c.width = w;
      c.height = h;
      draw(ctx, w, h);
      tex = new THREE.CanvasTexture(c);
      tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
      if (o.repeat) tex.repeat.set(...o.repeat);
      tex.colorSpace = o.srgb ? THREE.SRGBColorSpace : THREE.NoColorSpace;
      tex.anisotropy = o.aniso ?? 4;
      tex.name = key;
    }
  } catch {
    tex = null;
  }
  cache.set(key, tex);
  return tex;
}

/** generatore pseudo-casuale deterministico: le texture sono uguali a ogni avvio */
function rng(seed: number) {
  let s = seed >>> 0;
  return () => {
    s = (s * 1664525 + 1013904223) >>> 0;
    return s / 4294967296;
  };
}

function noise(ctx: CanvasRenderingContext2D, w: number, h: number, base: number, amp: number, seed: number, cell = 1) {
  const r = rng(seed);
  const img = ctx.createImageData(w, h);
  for (let y = 0; y < h; y += cell)
    for (let x = 0; x < w; x += cell) {
      const v = Math.max(0, Math.min(255, base + (r() - 0.5) * 2 * amp));
      for (let dy = 0; dy < cell; dy++)
        for (let dx = 0; dx < cell; dx++) {
          const i = ((y + dy) * w + (x + dx)) * 4;
          img.data[i] = img.data[i + 1] = img.data[i + 2] = v;
          img.data[i + 3] = 255;
        }
    }
  ctx.putImageData(img, 0, 0);
}

/** tela degli amplificatori: trama fitta, usata come mappa colore (grigio, va moltiplicata) */
export const grilleClothTex = () =>
  canvasTex(
    'grille',
    128,
    128,
    (ctx, w, h) => {
      ctx.fillStyle = '#5a5a5a';
      ctx.fillRect(0, 0, w, h);
      for (let i = 0; i < w; i += 4) {
        ctx.fillStyle = i % 8 ? '#8a8a8a' : '#6e6e6e';
        ctx.fillRect(i, 0, 2, h);
        ctx.fillStyle = i % 8 ? 'rgba(30,30,30,0.55)' : 'rgba(20,20,20,0.7)';
        ctx.fillRect(0, i, w, 2);
      }
    },
    { srgb: true, repeat: [10, 10] },
  );

/** griglia metallica forata di spie e casse */
export const perforatedTex = () =>
  canvasTex(
    'perforated',
    64,
    64,
    (ctx, w, h) => {
      ctx.fillStyle = '#9a9a9a';
      ctx.fillRect(0, 0, w, h);
      ctx.fillStyle = '#141414';
      for (let y = 0; y < h; y += 8)
        for (let x = (y / 8) % 2 ? 4 : 0; x < w; x += 8) {
          ctx.beginPath();
          ctx.arc(x + 2, y + 4, 2.6, 0, Math.PI * 2);
          ctx.fill();
        }
    },
    { srgb: true, repeat: [14, 14] },
  );

/** tolex: grana irregolare per la mappa di rilievo */
export const tolexBump = () =>
  canvasTex(
    'tolex',
    128,
    128,
    (ctx, w, h) => {
      noise(ctx, w, h, 128, 70, 7, 2);
      ctx.globalAlpha = 0.35;
      ctx.filter = 'blur(1px)';
      ctx.drawImage(ctx.canvas, 0, 0);
    },
    { repeat: [6, 6] },
  );

/** spazzolato: righe sottili lungo u, per la rugosità di metalli e alluminio */
export const brushedRough = () =>
  canvasTex(
    'brushed',
    16,
    256,
    (ctx, w, h) => {
      const r = rng(3);
      for (let y = 0; y < h; y++) {
        const v = 120 + Math.round((r() - 0.5) * 90);
        ctx.fillStyle = `rgb(${v},${v},${v})`;
        ctx.fillRect(0, y, w, 1);
      }
    },
    { repeat: [1, 2] },
  );

/** anelli di tornitura dei piatti (lungo il profilo del tornio): rugosità variabile */
export const cymbalRough = () =>
  canvasTex(
    'cymbal',
    8,
    512,
    (ctx, w, h) => {
      const r = rng(11);
      for (let y = 0; y < h; y++) {
        const lathe = Math.sin(y * 1.7) * 30 + Math.sin(y * 0.31) * 18;
        const v = Math.max(40, Math.min(230, 120 + lathe + (r() - 0.5) * 40));
        ctx.fillStyle = `rgb(${v},${v},${v})`;
        ctx.fillRect(0, y, w, 1);
      }
      // campana più lucida (inizio del profilo)
      const g = ctx.createLinearGradient(0, 0, 0, h * 0.18);
      g.addColorStop(0, 'rgba(40,40,40,0.9)');
      g.addColorStop(1, 'rgba(40,40,40,0)');
      ctx.fillStyle = g;
      ctx.fillRect(0, 0, w, h * 0.18);
    },
    { repeat: [1, 1] },
  );

/** pedane del palco: pannelli 2×1 m in compensato verniciato nero con fughe */
export const deckTex = (dark: boolean) =>
  canvasTex(
    `deck-${dark}`,
    512,
    256,
    (ctx, w, h) => {
      noise(ctx, w, h, dark ? 52 : 96, dark ? 4 : 6, 21, 4);
      ctx.filter = 'blur(1.5px)';
      ctx.drawImage(ctx.canvas, 0, 0);
      ctx.filter = 'none';
      // venature appena accennate (vernice sopra il legno)
      const r = rng(5);
      ctx.globalAlpha = 0.04;
      for (let i = 0; i < 24; i++) {
        ctx.strokeStyle = r() > 0.5 ? '#000' : '#fff';
        ctx.lineWidth = 1 + r() * 2;
        const y = r() * h;
        ctx.beginPath();
        ctx.moveTo(0, y);
        ctx.bezierCurveTo(w * 0.3, y + (r() - 0.5) * 12, w * 0.7, y + (r() - 0.5) * 12, w, y);
        ctx.stroke();
      }
      ctx.globalAlpha = 1;
      // fughe tra i pannelli
      ctx.fillStyle = dark ? '#0c0c0d' : '#3a3a3c';
      ctx.fillRect(0, 0, w, 3);
      ctx.fillRect(0, 0, 3, h);
      // viti
      ctx.fillStyle = dark ? '#6b6b70' : '#2b2b2e';
      for (const [x, y] of [
        [14, 14],
        [w - 14, 14],
        [14, h - 14],
        [w - 14, h - 14],
        [w / 2, 14],
        [w / 2, h - 14],
      ]) {
        ctx.beginPath();
        ctx.arc(x, y, 2.2, 0, Math.PI * 2);
        ctx.fill();
      }
    },
    { srgb: true, aniso: 8, repeat: [0.5, 1] },
  );

/** moquette / tappeto batteria / tappeto nero teatrale */
export const carpetTex = () =>
  canvasTex(
    'carpet',
    128,
    128,
    (ctx, w, h) => {
      noise(ctx, w, h, 150, 60, 31, 1);
    },
    { srgb: true, repeat: [4, 4] },
  );

/** pavimento della sala: cemento lisciato */
export const concreteTex = () =>
  canvasTex(
    'concrete',
    256,
    256,
    (ctx, w, h) => {
      noise(ctx, w, h, 150, 8, 41, 4);
      ctx.globalAlpha = 0.8;
      ctx.filter = 'blur(4px)';
      ctx.drawImage(ctx.canvas, 0, 0);
      ctx.filter = 'none';
      ctx.globalAlpha = 1;
      noise2(ctx, w, h);
    },
    { srgb: true, repeat: [40, 40] },
  );

function noise2(ctx: CanvasRenderingContext2D, w: number, h: number) {
  const r = rng(77);
  ctx.globalAlpha = 0.12;
  for (let i = 0; i < 400; i++) {
    ctx.fillStyle = r() > 0.5 ? '#000' : '#fff';
    ctx.fillRect(r() * w, r() * h, 1, 1);
  }
  ctx.globalAlpha = 1;
}

/** legno (manici, sgabelli, pianoforte verticale): venatura lungo v */
export const woodTex = () =>
  canvasTex(
    'wood',
    64,
    256,
    (ctx, w, h) => {
      const r = rng(9);
      for (let x = 0; x < w; x++) {
        const v = 150 + Math.sin(x * 0.6 + r() * 0.5) * 30 + (r() - 0.5) * 30;
        ctx.fillStyle = `rgb(${v | 0},${v | 0},${v | 0})`;
        ctx.fillRect(x, 0, 1, h);
      }
      ctx.globalAlpha = 0.15;
      for (let i = 0; i < 30; i++) {
        ctx.fillStyle = '#000';
        ctx.fillRect(r() * w, r() * h, 1 + r() * 2, 10 + r() * 40);
      }
    },
    { srgb: true },
  );

/** velluto dei tendaggi: pieghe verticali chiaro/scuro */
export const drapeTex = () =>
  canvasTex(
    'drape',
    256,
    8,
    (ctx, w, h) => {
      for (let x = 0; x < w; x++) {
        const v = 150 + Math.sin((x / w) * Math.PI * 2 * 6) * 70 + Math.sin((x / w) * Math.PI * 2 * 17) * 20;
        ctx.fillStyle = `rgb(${v | 0},${v | 0},${v | 0})`;
        ctx.fillRect(x, 0, 1, h);
      }
    },
    { srgb: true, repeat: [1, 1] },
  );

/** contenuto del LED wall: onde di colore su punti luminosi, come una grafica da concerto */
export const ledShowTex = () =>
  canvasTex(
    'ledshow',
    768,
    448,
    (ctx, w, h) => {
      const bg = ctx.createLinearGradient(0, 0, w, h);
      bg.addColorStop(0, '#1b1464');
      bg.addColorStop(0.45, '#7a1fa2');
      bg.addColorStop(0.75, '#e0457b');
      bg.addColorStop(1, '#ff9d4d');
      ctx.fillStyle = bg;
      ctx.fillRect(0, 0, w, h);
      ctx.globalCompositeOperation = 'lighter';
      const sun = ctx.createRadialGradient(w / 2, h * 0.62, 8, w / 2, h * 0.62, h * 0.62);
      sun.addColorStop(0, 'rgba(255,214,150,0.95)');
      sun.addColorStop(0.35, 'rgba(255,120,120,0.45)');
      sun.addColorStop(1, 'rgba(80,20,120,0)');
      ctx.fillStyle = sun;
      ctx.fillRect(0, 0, w, h);
      for (let i = 0; i < 7; i++) {
        ctx.beginPath();
        for (let x = 0; x <= w; x += 8) {
          const y = h * (0.5 + i * 0.075) + Math.sin(x / 74 + i * 0.9) * (16 + i * 5) + Math.sin(x / 31 + i) * 6;
          if (x) ctx.lineTo(x, y);
          else ctx.moveTo(x, y);
        }
        ctx.lineTo(w, h);
        ctx.lineTo(0, h);
        ctx.fillStyle = i % 2 ? 'rgba(40,90,220,0.16)' : 'rgba(10,190,210,0.12)';
        ctx.fill();
      }
      ctx.globalCompositeOperation = 'source-over';
      // trama dei pixel, appena percepibile da vicino
      ctx.fillStyle = 'rgba(0,0,0,0.3)';
      for (let y = 0; y < h; y += 4) ctx.fillRect(0, y, w, 1);
      for (let x = 0; x < w; x += 4) ctx.fillRect(x, 0, 1, h);
    },
    { srgb: true },
  );

/** macchia di luce sul pavimento: bordo morbido */
export const poolTex = () =>
  canvasTex(
    'pool',
    128,
    128,
    (ctx, w, h) => {
      const g = ctx.createRadialGradient(w / 2, h / 2, 0, w / 2, h / 2, w / 2);
      g.addColorStop(0, '#ffffff');
      g.addColorStop(0.45, '#9a9a9a');
      g.addColorStop(0.75, '#2c2c2c');
      g.addColorStop(1, '#000000');
      ctx.fillStyle = g;
      ctx.fillRect(0, 0, w, h);
    },
    { srgb: true },
  );

/** sfondo della vista: sfumatura verticale */
export const skyTex = (kind: 'show' | 'dark' | 'light') =>
  canvasTex(
    `sky-${kind}`,
    4,
    256,
    (ctx, w, h) => {
      const stops =
        kind === 'show'
          ? ['#080a14', '#10112a', '#14121f', '#14121f']
          : kind === 'dark'
            ? ['#1c1e24', '#17181d', '#121317', '#101114']
            : ['#dfe6f0', '#eef1f6', '#f3f3f4', '#e6e7ea'];
      const g = ctx.createLinearGradient(0, 0, 0, h);
      stops.forEach((c, i) => g.addColorStop(i / 3, c));
      ctx.fillStyle = g;
      ctx.fillRect(0, 0, w, h);
    },
    { srgb: true },
  );

/** gradiente verticale per i fasci di luce finti (bianco in alto, trasparente in basso) */
export const beamTex = () =>
  canvasTex(
    'beam',
    4,
    128,
    (ctx, w, h) => {
      const g = ctx.createLinearGradient(0, 0, 0, h);
      // alto della texture = sorgente (uv v=1): pieno al proiettore, svanisce verso terra
      g.addColorStop(0, 'rgba(255,255,255,1)');
      g.addColorStop(0.25, 'rgba(255,255,255,0.55)');
      g.addColorStop(0.7, 'rgba(255,255,255,0.18)');
      g.addColorStop(1, 'rgba(255,255,255,0.04)');
      ctx.fillStyle = g;
      ctx.fillRect(0, 0, w, h);
    },
    { srgb: true, repeat: [1, 1] },
  );

/** tastiera: ottava di tasti bianchi e neri vista dall'alto (u = lungo la tastiera) */
export const keysTex = () =>
  canvasTex(
    'keys',
    280,
    64,
    (ctx, w, h) => {
      ctx.fillStyle = '#f4f2ec';
      ctx.fillRect(0, 0, w, h);
      const white = w / 7;
      ctx.fillStyle = '#9a9890';
      for (let i = 0; i <= 7; i++) ctx.fillRect(Math.round(i * white), 0, 1.5, h);
      ctx.fillStyle = '#141414';
      for (const i of [1, 2, 4, 5, 6]) ctx.fillRect(i * white - white * 0.3, 0, white * 0.6, h * 0.62);
    },
    { srgb: true },
  );

/** pannello comandi degli ampli: manopole stampate come riferimento (u lungo il pannello) */
export const faderTex = () =>
  canvasTex(
    'faders',
    256,
    128,
    (ctx, w, h) => {
      ctx.fillStyle = '#26282c';
      ctx.fillRect(0, 0, w, h);
      for (let x = 6; x < w; x += 10) {
        ctx.fillStyle = '#0d0e10';
        ctx.fillRect(x + 3, 40, 2, 80);
        ctx.fillStyle = '#c8cacf';
        ctx.fillRect(x, 70 + ((x * 37) % 40), 8, 6);
        for (let k = 0; k < 4; k++) {
          ctx.fillStyle = k === 0 ? '#3b82f6' : '#8b8d92';
          ctx.beginPath();
          ctx.arc(x + 4, 6 + k * 8, 2.6, 0, Math.PI * 2);
          ctx.fill();
        }
      }
    },
    { srgb: true },
  );

export function disposeTextures() {
  for (const t of cache.values()) t?.dispose();
  cache.clear();
}
