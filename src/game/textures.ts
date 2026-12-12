import * as THREE from 'three';
import { USER_FACE_PHOTO_PATH } from '../types/game';

export interface GameTextureSet {
  road: THREE.CanvasTexture;
  sidewalk: THREE.CanvasTexture;
  facadeWarm: THREE.CanvasTexture;
  facadeGlass: THREE.CanvasTexture;
  facadeShop: THREE.CanvasTexture;
  signBakso: THREE.CanvasTexture;
  signOrmas: THREE.CanvasTexture;
  signDemo: THREE.CanvasTexture;
  signSpanduk: THREE.CanvasTexture;
  signKoran: THREE.CanvasTexture;
  contactShadow: THREE.CanvasTexture;
  faceTexture: THREE.CanvasTexture;
  dispose: () => void;
}

function finalizeTexture(
  canvas: HTMLCanvasElement,
  renderer: THREE.WebGLRenderer,
  repeatX = 1,
  repeatY = 1
): THREE.CanvasTexture {
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = Math.min(8, renderer.capabilities.getMaxAnisotropy());
  if (repeatX !== 1 || repeatY !== 1) {
    tex.wrapS = THREE.RepeatWrapping;
    tex.wrapT = THREE.RepeatWrapping;
    tex.repeat.set(repeatX, repeatY);
  }
  tex.needsUpdate = true;
  return tex;
}

function makeRoadTexture(renderer: THREE.WebGLRenderer): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 512;
  const ctx = canvas.getContext('2d')!;

  // Clean sunlit urban asphalt
  ctx.fillStyle = '#334155';
  ctx.fillRect(0, 0, 512, 512);

  // Fine aggregate grain
  for (let i = 0; i < 4500; i++) {
    const x = Math.random() * 512;
    const y = Math.random() * 512;
    const shade = 44 + Math.floor(Math.random() * 24);
    ctx.fillStyle = `rgb(${shade}, ${shade + 8}, ${shade + 18})`;
    ctx.fillRect(x, y, 2, 2);
  }

  // Side curb warning stripes (Jakarta busway yellow-black accents)
  ctx.fillStyle = '#FACC15';
  ctx.fillRect(8, 0, 14, 512);
  ctx.fillRect(490, 0, 14, 512);

  // Lane dividers for 3 lanes (x at 1/3 and 2/3)
  ctx.fillStyle = '#FEF08A';
  for (let y = 16; y < 512; y += 96) {
    ctx.fillRect(168, y, 10, 54);
    ctx.fillRect(334, y, 10, 54);
  }

  return finalizeTexture(canvas, renderer, 1, 3);
}

function makeSidewalkTexture(renderer: THREE.WebGLRenderer): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 256;
  const ctx = canvas.getContext('2d')!;

  ctx.fillStyle = '#FDE68A';
  ctx.fillRect(0, 0, 256, 256);

  // Conblock paving pattern (khas trotoar Jakarta merah-kuning cerah)
  const tile = 32;
  for (let y = 0; y < 256; y += tile) {
    for (let x = 0; x < 256; x += tile) {
      const alt = ((x + y) / tile) % 2 === 0;
      ctx.fillStyle = alt ? '#FCD34D' : '#F87171';
      ctx.fillRect(x + 2, y + 2, tile - 4, tile - 4);
    }
  }

  return finalizeTexture(canvas, renderer, 1, 6);
}

function makeBuildingFacade(
  renderer: THREE.WebGLRenderer,
  baseBg: string,
  windowFill: string,
  accent: string
): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 512;
  const ctx = canvas.getContext('2d')!;

  ctx.fillStyle = baseBg;
  ctx.fillRect(0, 0, 256, 512);

  // Horizontal architectural bands
  ctx.fillStyle = accent;
  for (let y = 0; y < 512; y += 64) {
    ctx.fillRect(0, y, 256, 8);
  }

  // Bright reflective windows
  for (let y = 18; y < 500; y += 64) {
    for (let x = 20; x < 236; x += 48) {
      ctx.fillStyle = windowFill;
      ctx.fillRect(x, y, 32, 36);
      ctx.fillStyle = 'rgba(255,255,255,0.35)';
      ctx.fillRect(x + 4, y + 4, 10, 28);
    }
  }

  return finalizeTexture(canvas, renderer);
}

function makeSignTexture(
  renderer: THREE.WebGLRenderer,
  bg: string,
  border: string,
  title: string,
  subtitle: string,
  textColor = '#0F172A'
): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 192;
  const ctx = canvas.getContext('2d')!;

  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, 512, 192);
  ctx.strokeStyle = border;
  ctx.lineWidth = 14;
  ctx.strokeRect(10, 10, 492, 172);

  ctx.fillStyle = textColor;
  ctx.textAlign = 'center';
  ctx.font = '800 54px "Plus Jakarta Sans", sans-serif';
  ctx.fillText(title, 256, 88);
  ctx.font = '700 30px "Plus Jakarta Sans", sans-serif';
  ctx.fillText(subtitle, 256, 142);

  return finalizeTexture(canvas, renderer);
}

function makeContactShadowTexture(renderer: THREE.WebGLRenderer): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 128;
  canvas.height = 128;
  const ctx = canvas.getContext('2d')!;
  const grad = ctx.createRadialGradient(64, 64, 8, 64, 64, 62);
  grad.addColorStop(0, 'rgba(15, 23, 42, 0.55)');
  grad.addColorStop(0.6, 'rgba(15, 23, 42, 0.2)');
  grad.addColorStop(1, 'rgba(15, 23, 42, 0)');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 128, 128);
  return finalizeTexture(canvas, renderer);
}

/**
 * Maps the user's actual photo onto a 512x512 face texture WITHOUT modifying
 * facial structure, proportions, or features. Only replaces the uniform bright-red
 * studio background around the head with natural skin/hair edge tone so it sits
 * seamlessly on the 3D character's head.
 */
function makeFaceTexture(renderer: THREE.WebGLRenderer): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 512;
  const ctx = canvas.getContext('2d')!;

  // Base skin tone fallback while image loads
  ctx.fillStyle = '#E0AC88';
  ctx.fillRect(0, 0, 512, 512);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = Math.min(8, renderer.capabilities.getMaxAnisotropy());

  const img = new Image();
  img.crossOrigin = 'anonymous';
  img.onload = () => {
    // Crop tightly around the head & hair region using exact 1:1 aspect ratio
    // so facial geometry is 100% preserved (no horizontal or vertical squash/stretch).
    const iw = img.naturalWidth;
    const ih = img.naturalHeight;
    const cropSize = Math.round(iw * 0.54);
    const sx = Math.round((iw - cropSize) * 0.5);
    const sy = Math.round(ih * 0.085);

    ctx.clearRect(0, 0, 512, 512);
    ctx.drawImage(img, sx, sy, cropSize, cropSize, 0, 0, 512, 512);

    // Gently replace ONLY the pure red studio backdrop pixels with transparent/skin-hair base
    const imgData = ctx.getImageData(0, 0, 512, 512);
    const d = imgData.data;
    for (let i = 0; i < d.length; i += 4) {
      const r = d[i];
      const g = d[i + 1];
      const b = d[i + 2];
      const py = Math.floor((i / 4) / 512);
      // Detect pure red backdrop only; preserve skin, lips, eyes, and dark hair untouched
      if (r > 138 && g < 68 && b < 68 && r - Math.max(g, b) > 90) {
        if (py < 200) {
          // Upper area behind hair -> blend cleanly into natural hair charcoal
          d[i] = 28;
          d[i + 1] = 28;
          d[i + 2] = 32;
        } else {
          // Lower cheeks/neck area -> blend cleanly into natural skin tone
          d[i] = 224;
          d[i + 1] = 172;
          d[i + 2] = 136;
        }
      }
    }
    ctx.putImageData(imgData, 0, 0);
    tex.needsUpdate = true;
  };
  img.src = USER_FACE_PHOTO_PATH;

  return tex;
}

export function createGameTextures(renderer: THREE.WebGLRenderer): GameTextureSet {
  const road = makeRoadTexture(renderer);
  const sidewalk = makeSidewalkTexture(renderer);
  const facadeWarm = makeBuildingFacade(renderer, '#F8FAFC', '#38BDF8', '#F59E0B');
  const facadeGlass = makeBuildingFacade(renderer, '#0EA5E9', '#BAE6FD', '#FFFFFF');
  const facadeShop = makeBuildingFacade(renderer, '#FEF3C7', '#0284C7', '#EF4444');
  const signBakso = makeSignTexture(renderer, '#38BDF8', '#FFFFFF', 'BAKSO URAT', 'MAS JOKO', '#FFFFFF');
  const signOrmas = makeSignTexture(renderer, '#F97316', '#0F172A', 'POSKO ORMAS', 'UANG KEAMANAN!', '#0F172A');
  const signDemo = makeSignTexture(renderer, '#EF4444', '#FEF08A', 'AKSI DEMO!', 'NAIKKAN GAJI!', '#FFFFFF');
  const signSpanduk = makeSignTexture(renderer, '#FACC15', '#EF4444', 'AWAS SPANDUK!', 'TUNDUK / SLIDE!', '#0F172A');
  const signKoran = makeSignTexture(renderer, '#FFFFFF', '#0284C7', 'KORAN PAGI', 'BERITA HANGAT', '#0F172A');
  const contactShadow = makeContactShadowTexture(renderer);
  const faceTexture = makeFaceTexture(renderer);

  const all = [
    road,
    sidewalk,
    facadeWarm,
    facadeGlass,
    facadeShop,
    signBakso,
    signOrmas,
    signDemo,
    signSpanduk,
    signKoran,
    contactShadow,
    faceTexture,
  ];

  return {
    road,
    sidewalk,
    facadeWarm,
    facadeGlass,
    facadeShop,
    signBakso,
    signOrmas,
    signDemo,
    signSpanduk,
    signKoran,
    contactShadow,
    faceTexture,
    dispose: () => {
      all.forEach((t) => t.dispose());
    },
  };
}
