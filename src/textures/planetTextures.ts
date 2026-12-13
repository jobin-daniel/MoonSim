import * as THREE from 'three';
import {
  CITY_LIGHT_HUBS,
  CONTINENT_POLYGONS,
  LUNAR_BRIGHT_CRATERS,
  LUNAR_MARIA,
} from './worldLandData';

function lonToX(lon: number, width: number): number {
  return ((lon + 180) / 360) * width;
}

function latToY(lat: number, height: number): number {
  return ((90 - lat) / 180) * height;
}

/** Simple deterministic pseudo-random generator for consistent planetary textures */
function mulberry32(seed: number): () => number {
  let a = seed >>> 0;
  return () => {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export interface PlanetTextureSet {
  earthDay: THREE.CanvasTexture;
  earthNight: THREE.CanvasTexture;
  earthSpecular: THREE.CanvasTexture;
  earthClouds: THREE.CanvasTexture;
  moonAlbedo: THREE.CanvasTexture;
  moonBump: THREE.CanvasTexture;
}

export function createPlanetTextures(): PlanetTextureSet {
  const earthW = 2048;
  const earthH = 1024;

  // 1. Land mask canvas (white = land, black = ocean)
  const maskCanvas = document.createElement('canvas');
  maskCanvas.width = earthW;
  maskCanvas.height = earthH;
  const maskCtx = maskCanvas.getContext('2d')!;
  maskCtx.fillStyle = '#000000';
  maskCtx.fillRect(0, 0, earthW, earthH);

  maskCtx.fillStyle = '#ffffff';
  for (const poly of CONTINENT_POLYGONS) {
    maskCtx.beginPath();
    poly.points.forEach(([lon, lat], i) => {
      const x = lonToX(lon, earthW);
      const y = latToY(lat, earthH);
      if (i === 0) maskCtx.moveTo(x, y);
      else maskCtx.lineTo(x, y);
    });
    maskCtx.closePath();
    maskCtx.fill();
  }

  // Softly blur coastline slightly then threshold/noise for natural jagged coastlines
  const maskData = maskCtx.getImageData(0, 0, earthW, earthH);

  // 2. Earth Day, Specular, Night canvases
  const dayCanvas = document.createElement('canvas');
  dayCanvas.width = earthW;
  dayCanvas.height = earthH;
  const dayCtx = dayCanvas.getContext('2d')!;

  const specCanvas = document.createElement('canvas');
  specCanvas.width = earthW;
  specCanvas.height = earthH;
  const specCtx = specCanvas.getContext('2d')!;

  // Base ocean gradient
  const oceanGrad = dayCtx.createLinearGradient(0, 0, 0, earthH);
  oceanGrad.addColorStop(0, '#102a4c');
  oceanGrad.addColorStop(0.2, '#0c2e59');
  oceanGrad.addColorStop(0.5, '#0b386b');
  oceanGrad.addColorStop(0.8, '#0c2e59');
  oceanGrad.addColorStop(1, '#102a4c');
  dayCtx.fillStyle = oceanGrad;
  dayCtx.fillRect(0, 0, earthW, earthH);

  // Specular base: oceans reflective, land matte
  specCtx.fillStyle = '#555555';
  specCtx.fillRect(0, 0, earthW, earthH);

  const dayImg = dayCtx.getImageData(0, 0, earthW, earthH);
  const specImg = specCtx.getImageData(0, 0, earthW, earthH);
  const rand = mulberry32(4207);

  for (let y = 0; y < earthH; y++) {
    const lat = 90 - (y / earthH) * 180;
    const absLat = Math.abs(lat);
    for (let x = 0; x < earthW; x++) {
      const idx = (y * earthW + x) * 4;
      const isLand = maskData.data[idx] > 128;
      const lon = (x / earthW) * 360 - 180;

      // Multi-frequency deterministic terrain variation
      const n1 = Math.sin(lon * 0.14) * Math.cos(lat * 0.16);
      const n2 = Math.sin((lon + 35) * 0.37) * Math.sin((lat - 12) * 0.31);
      const grain = (rand() - 0.5) * 12;

      if (isLand) {
        // Biome coloring based on latitude & longitude
        let r = 46;
        let g = 108;
        let b = 52;

        // Polar ice / Antarctica / Greenland
        const iceThreshold = lat < 0 ? 64 : 70;
        if (absLat > iceThreshold + n1 * 4) {
          r = 228;
          g = 236;
          b = 244;
        } else if (
          // Sahara, Arabian desert, Central Asia, Australian outback, SW North America
          (lat > 14 && lat < 33 && lon > -17 && lon < 62) ||
          (lat > -30 && lat < -18 && lon > 118 && lon < 142) ||
          (lat > 24 && lat < 36 && lon > -116 && lon < -102)
        ) {
          // Desert tan/ochre
          r = 188 + n1 * 18;
          g = 158 + n2 * 14;
          b = 108 + n1 * 10;
        } else if (absLat < 16) {
          // Tropical lush green
          r = 34 + n1 * 12;
          g = 104 + n2 * 16;
          b = 42 + n1 * 8;
        } else if (absLat < 45) {
          // Temperate forest / grassland
          r = 66 + n1 * 20;
          g = 114 + n2 * 14;
          b = 56 + n1 * 10;
        } else {
          // Boreal / tundra
          r = 84 + n1 * 16;
          g = 102 + n2 * 12;
          b = 76 + n1 * 12;
        }

        dayImg.data[idx] = Math.max(0, Math.min(255, r + grain));
        dayImg.data[idx + 1] = Math.max(0, Math.min(255, g + grain));
        dayImg.data[idx + 2] = Math.max(0, Math.min(255, b + grain));
        dayImg.data[idx + 3] = 255;

        // Land is non-specular
        specImg.data[idx] = 18;
        specImg.data[idx + 1] = 18;
        specImg.data[idx + 2] = 18;
        specImg.data[idx + 3] = 255;
      } else {
        // Ocean bathymetry subtle texture
        const wave = n1 * 6 + n2 * 4 + grain * 0.25;
        dayImg.data[idx] = Math.max(0, Math.min(255, dayImg.data[idx] + wave));
        dayImg.data[idx + 1] = Math.max(0, Math.min(255, dayImg.data[idx + 1] + wave * 1.1));
        dayImg.data[idx + 2] = Math.max(0, Math.min(255, dayImg.data[idx + 2] + wave * 1.3));
      }
    }
  }
  dayCtx.putImageData(dayImg, 0, 0);
  specCtx.putImageData(specImg, 0, 0);

  // Subtle continental shelf glow around coastlines
  dayCtx.save();
  dayCtx.globalCompositeOperation = 'source-over';
  dayCtx.strokeStyle = 'rgba(72, 168, 212, 0.28)';
  dayCtx.lineWidth = 4;
  for (const poly of CONTINENT_POLYGONS) {
    dayCtx.beginPath();
    poly.points.forEach(([lon, lat], i) => {
      const x = lonToX(lon, earthW);
      const y = latToY(lat, earthH);
      if (i === 0) dayCtx.moveTo(x, y);
      else dayCtx.lineTo(x, y);
    });
    dayCtx.closePath();
    dayCtx.stroke();
  }
  dayCtx.restore();

  // 3. Earth Night Lights texture
  const nightCanvas = document.createElement('canvas');
  nightCanvas.width = earthW;
  nightCanvas.height = earthH;
  const nightCtx = nightCanvas.getContext('2d')!;
  nightCtx.fillStyle = '#000000';
  nightCtx.fillRect(0, 0, earthW, earthH);

  for (const [lon, lat, intensity] of CITY_LIGHT_HUBS) {
    const cx = lonToX(lon, earthW);
    const cy = latToY(lat, earthH);
    const glowR = 16 + intensity * 14;
    const grad = nightCtx.createRadialGradient(cx, cy, 0, cx, cy, glowR);
    grad.addColorStop(0, `rgba(255, 220, 140, ${0.9 * intensity})`);
    grad.addColorStop(0.35, `rgba(255, 180, 90, ${0.45 * intensity})`);
    grad.addColorStop(1, 'rgba(255, 140, 50, 0)');
    nightCtx.fillStyle = grad;
    nightCtx.beginPath();
    nightCtx.arc(cx, cy, glowR, 0, Math.PI * 2);
    nightCtx.fill();

    // Cluster pinpoints
    for (let k = 0; k < 12; k++) {
      const ox = (rand() - 0.5) * 26;
      const oy = (rand() - 0.5) * 18;
      const px = Math.max(0, Math.min(earthW - 1, Math.round(cx + ox)));
      const py = Math.max(0, Math.min(earthH - 1, Math.round(cy + oy)));
      const mIdx = (py * earthW + px) * 4;
      if (maskData.data[mIdx] > 128) {
        nightCtx.fillStyle = `rgba(255, 232, 175, ${0.5 + rand() * 0.5})`;
        nightCtx.fillRect(px, py, 2, 2);
      }
    }
  }

  // 4. Subtle Earth Cloud Layer
  const cloudCanvas = document.createElement('canvas');
  cloudCanvas.width = 1024;
  cloudCanvas.height = 512;
  const cloudCtx = cloudCanvas.getContext('2d')!;
  cloudCtx.clearRect(0, 0, 1024, 512);
  for (let i = 0; i < 240; i++) {
    const cx = rand() * 1024;
    const cy = 40 + rand() * 432;
    const rx = 18 + rand() * 72;
    const ry = 6 + rand() * 18;
    const alpha = 0.08 + rand() * 0.16;
    const g = cloudCtx.createRadialGradient(cx, cy, 2, cx, cy, rx);
    g.addColorStop(0, `rgba(255, 255, 255, ${alpha})`);
    g.addColorStop(1, 'rgba(255, 255, 255, 0)');
    cloudCtx.save();
    cloudCtx.translate(cx, cy);
    cloudCtx.rotate((rand() - 0.5) * 0.4);
    cloudCtx.scale(1, ry / rx);
    cloudCtx.fillStyle = g;
    cloudCtx.beginPath();
    cloudCtx.arc(0, 0, rx, 0, Math.PI * 2);
    cloudCtx.fill();
    cloudCtx.restore();
  }

  // 5. Moon Albedo + Bump textures (1024x512, selenographic lon=0° at u=0.5)
  const moonW = 1024;
  const moonH = 512;
  const moonCanvas = document.createElement('canvas');
  moonCanvas.width = moonW;
  moonCanvas.height = moonH;
  const moonCtx = moonCanvas.getContext('2d')!;

  const bumpCanvas = document.createElement('canvas');
  bumpCanvas.width = moonW;
  bumpCanvas.height = moonH;
  const bumpCtx = bumpCanvas.getContext('2d')!;

  // Lunar highland base
  moonCtx.fillStyle = '#b9b8b3';
  moonCtx.fillRect(0, 0, moonW, moonH);
  bumpCtx.fillStyle = '#8a8a8a';
  bumpCtx.fillRect(0, 0, moonW, moonH);

  // Subtle surface grain
  const moonImg = moonCtx.getImageData(0, 0, moonW, moonH);
  const bumpImg = bumpCtx.getImageData(0, 0, moonW, moonH);
  for (let y = 0; y < moonH; y++) {
    const lat = 90 - (y / moonH) * 180;
    for (let x = 0; x < moonW; x++) {
      const lon = (x / moonW) * 360 - 180;
      const idx = (y * moonW + x) * 4;
      const macro =
        Math.sin(lon * 0.11) * Math.cos(lat * 0.13) * 12 +
        Math.sin((lon + 40) * 0.29) * Math.sin(lat * 0.27) * 7;
      const micro = (rand() - 0.5) * 10;
      const val = Math.max(130, Math.min(220, 185 + macro + micro));
      moonImg.data[idx] = val;
      moonImg.data[idx + 1] = val - 2;
      moonImg.data[idx + 2] = val - 6;
      const bVal = Math.max(70, Math.min(200, 138 + macro * 1.4 + micro * 1.8));
      bumpImg.data[idx] = bVal;
      bumpImg.data[idx + 1] = bVal;
      bumpImg.data[idx + 2] = bVal;
    }
  }
  moonCtx.putImageData(moonImg, 0, 0);
  bumpCtx.putImageData(bumpImg, 0, 0);

  // Paint lunar maria (dark basaltic plains)
  for (const mare of LUNAR_MARIA) {
    const cx = lonToX(mare.lon, moonW);
    const cy = latToY(mare.lat, moonH);
    const rx = (mare.rx / 360) * moonW;
    const ry = (mare.ry / 180) * moonH;

    moonCtx.save();
    moonCtx.translate(cx, cy);
    if (mare.rot) moonCtx.rotate(mare.rot);
    moonCtx.scale(1, ry / rx);
    const grad = moonCtx.createRadialGradient(0, 0, rx * 0.15, 0, 0, rx);
    grad.addColorStop(0, `rgba(68, 70, 74, ${mare.darkness * 1.35})`);
    grad.addColorStop(0.7, `rgba(82, 84, 88, ${mare.darkness})`);
    grad.addColorStop(1, 'rgba(95, 95, 95, 0)');
    moonCtx.fillStyle = grad;
    moonCtx.beginPath();
    moonCtx.arc(0, 0, rx, 0, Math.PI * 2);
    moonCtx.fill();
    moonCtx.restore();

    // Maria are slightly lower in elevation
    bumpCtx.save();
    bumpCtx.translate(cx, cy);
    if (mare.rot) bumpCtx.rotate(mare.rot);
    bumpCtx.scale(1, ry / rx);
    const bGrad = bumpCtx.createRadialGradient(0, 0, rx * 0.2, 0, 0, rx);
    bGrad.addColorStop(0, 'rgba(40, 40, 40, 0.35)');
    bGrad.addColorStop(1, 'rgba(40, 40, 40, 0)');
    bumpCtx.fillStyle = bGrad;
    bumpCtx.beginPath();
    bumpCtx.arc(0, 0, rx, 0, Math.PI * 2);
    bumpCtx.fill();
    bumpCtx.restore();
  }

  // Paint hundreds of small craters for realistic lunar surface texture
  for (let i = 0; i < 480; i++) {
    const cx = rand() * moonW;
    const cy = 20 + rand() * (moonH - 40);
    const r = 1.5 + Math.pow(rand(), 2.2) * 14;

    // Crater floor
    moonCtx.fillStyle = `rgba(92, 92, 94, ${0.12 + rand() * 0.16})`;
    moonCtx.beginPath();
    moonCtx.arc(cx, cy, r, 0, Math.PI * 2);
    moonCtx.fill();

    // Bright rim
    moonCtx.strokeStyle = `rgba(225, 224, 218, ${0.14 + rand() * 0.18})`;
    moonCtx.lineWidth = Math.max(0.8, r * 0.16);
    moonCtx.beginPath();
    moonCtx.arc(cx, cy, r, 0, Math.PI * 2);
    moonCtx.stroke();

    // Bump crater depression & raised rim
    bumpCtx.fillStyle = 'rgba(55, 55, 55, 0.32)';
    bumpCtx.beginPath();
    bumpCtx.arc(cx, cy, r * 0.85, 0, Math.PI * 2);
    bumpCtx.fill();
    bumpCtx.strokeStyle = 'rgba(225, 225, 225, 0.35)';
    bumpCtx.lineWidth = Math.max(1, r * 0.22);
    bumpCtx.beginPath();
    bumpCtx.arc(cx, cy, r, 0, Math.PI * 2);
    bumpCtx.stroke();
  }

  // Paint famous bright ray craters (Tycho, Copernicus, Aristarchus, Kepler)
  for (const c of LUNAR_BRIGHT_CRATERS) {
    const cx = lonToX(c.lon, moonW);
    const cy = latToY(c.lat, moonH);
    const r = (c.radius / 360) * moonW;

    if (c.rays > 0) {
      // Bright ejecta rays
      for (let ray = 0; ray < 14; ray++) {
        const ang = (ray / 14) * Math.PI * 2 + (rand() - 0.5) * 0.25;
        const len = r * (3 + rand() * 6.5) * c.rays;
        const grad = moonCtx.createLinearGradient(cx, cy, cx + Math.cos(ang) * len, cy + Math.sin(ang) * len);
        grad.addColorStop(0, `rgba(242, 240, 232, ${0.42 * c.rays})`);
        grad.addColorStop(1, 'rgba(242, 240, 232, 0)');
        moonCtx.strokeStyle = grad;
        moonCtx.lineWidth = 1.2 + rand() * 1.8;
        moonCtx.beginPath();
        moonCtx.moveTo(cx, cy);
        moonCtx.lineTo(cx + Math.cos(ang) * len, cy + Math.sin(ang) * len);
        moonCtx.stroke();
      }
      const halo = moonCtx.createRadialGradient(cx, cy, r * 0.2, cx, cy, r * 2.2);
      halo.addColorStop(0, 'rgba(245, 244, 238, 0.72)');
      halo.addColorStop(1, 'rgba(245, 244, 238, 0)');
      moonCtx.fillStyle = halo;
      moonCtx.beginPath();
      moonCtx.arc(cx, cy, r * 2.2, 0, Math.PI * 2);
      moonCtx.fill();
    } else {
      // Dark-floored crater like Plato
      moonCtx.fillStyle = 'rgba(72, 74, 78, 0.75)';
      moonCtx.beginPath();
      moonCtx.arc(cx, cy, r, 0, Math.PI * 2);
      moonCtx.fill();
    }
  }

  const makeTex = (canvas: HTMLCanvasElement, srgb = false) => {
    const tex = new THREE.CanvasTexture(canvas);
    tex.wrapS = THREE.RepeatWrapping;
    tex.wrapT = THREE.ClampToEdgeWrapping;
    tex.colorSpace = srgb ? THREE.SRGBColorSpace : THREE.NoColorSpace;
    tex.anisotropy = 8;
    tex.needsUpdate = true;
    return tex;
  };

  return {
    earthDay: makeTex(dayCanvas, true),
    earthNight: makeTex(nightCanvas, true),
    earthSpecular: makeTex(specCanvas, false),
    earthClouds: makeTex(cloudCanvas, true),
    moonAlbedo: makeTex(moonCanvas, true),
    moonBump: makeTex(bumpCanvas, false),
  };
}
