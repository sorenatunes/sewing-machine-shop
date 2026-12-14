// All surface images are drawn in code, so the shop needs no picture files.
// Each one is drawn once and then reused.
import * as THREE from 'three';

const cache = new Map();

function cached(key, make) {
  if (!cache.has(key)) cache.set(key, make());
  return cache.get(key);
}

// A fixed sequence of "random" numbers, so every visitor sees the same grain.
export function randomSource(seed) {
  let state = seed;
  return () => {
    state = (state * 16807) % 2147483647;
    return state / 2147483647;
  };
}

function canvas(width, height) {
  const element = document.createElement('canvas');
  element.width = width;
  element.height = height;
  return [element, element.getContext('2d')];
}

function texture(source, { color = true, repeat = false } = {}) {
  const result = new THREE.CanvasTexture(source);
  if (color) result.colorSpace = THREE.SRGBColorSpace;
  if (repeat) result.wrapS = result.wrapT = THREE.RepeatWrapping;
  result.anisotropy = 8;
  return result;
}

// Smooth noise that repeats every periodX by periodY cells, so textures tile without seams.
function noise(seed) {
  const random = randomSource(seed);
  const grid = Float32Array.from({ length: 65536 }, random);
  return (x, y, periodX = 256, periodY = 256) => {
    const x0 = Math.floor(x);
    const y0 = Math.floor(y);
    const fx = (x - x0) ** 2 * (3 - 2 * (x - x0));
    const fy = (y - y0) ** 2 * (3 - 2 * (y - y0));
    const at = (i, j) => grid[((j % periodY) << 8) | (i % periodX)];
    const top = at(x0, y0) + (at(x0 + 1, y0) - at(x0, y0)) * fx;
    const bottom = at(x0, y0 + 1) + (at(x0 + 1, y0 + 1) - at(x0, y0 + 1)) * fx;
    return top + (bottom - top) * fy;
  };
}

function pixels(width, height, shade) {
  const [element, context] = canvas(width, height);
  const image = context.createImageData(width, height);
  for (let y = 0, i = 0; y < height; y += 1) {
    for (let x = 0; x < width; x += 1, i += 4) {
      const [r, g, b] = shade(x, y);
      image.data[i] = r;
      image.data[i + 1] = g;
      image.data[i + 2] = b;
      image.data[i + 3] = 255;
    }
  }
  context.putImageData(image, 0, 0);
  return element;
}

// ---------- wood, iron, engraving ----------

const WOODS = {
  walnut: { light: [134, 82, 46], dark: [56, 29, 15], rings: 13, seed: 11 },
  mahogany: { light: [128, 58, 34], dark: [52, 18, 12], rings: 11, seed: 23 },
  oak: { light: [190, 139, 84], dark: [122, 78, 40], rings: 16, seed: 37 },
  birch: { light: [222, 188, 140], dark: [178, 134, 88], rings: 10, seed: 41 },
};

export const woodTexture = (kind) => cached(`wood-${kind}`, () => {
  const { light, dark, rings, seed } = WOODS[kind];
  const [wide, fine, pore, tone] = [noise(seed), noise(seed + 1), noise(seed + 2), noise(seed + 3)];
  const source = pixels(1024, 512, (x, y) => {
    const u = x / 1024;
    const v = y / 512;
    const warp = wide(u * 4, v * 8, 4, 8) * 1.7 + fine(u * 16, v * 32, 16, 32) * 0.35;
    const ring = v * rings + warp * 1.9;
    const line = (ring - Math.floor(ring)) ** 3;
    const pores = pore(u * 160, v * 256, 160, 256) > 0.74 ? 0.16 : 0;
    const mix = Math.min(1, Math.max(0, line * 0.75 + (tone(u * 5, v * 6, 5, 6) - 0.5) * 0.8 + pores + 0.08));
    return light.map((value, i) => value + (dark[i] - value) * mix);
  });
  return { map: texture(source, { repeat: true }), bump: texture(source, { color: false, repeat: true }) };
});

export const grainTexture = () => cached('grain', () => {
  const [coarse, fine] = [noise(5), noise(9)];
  const source = pixels(256, 256, (x, y) => {
    const value = 128 + (coarse(x / 8, y / 8, 32, 32) - 0.5) * 70 + (fine(x / 2, y / 2, 128, 128) - 0.5) * 90;
    return [value, value, value];
  });
  return texture(source, { color: false, repeat: true });
});

export const engravingTexture = () => cached('engraving', () => {
  const [element, c] = canvas(256, 512);
  c.fillStyle = '#808080';
  c.fillRect(0, 0, 256, 512);
  c.strokeStyle = '#2c2c2c';
  c.lineWidth = 4;
  c.strokeRect(20, 24, 216, 464);
  c.strokeRect(32, 36, 192, 440);
  for (let row = 0; row < 4; row += 1) {
    for (const side of [-1, 1]) {
      spiral(c, 128 + side * 45, 100 + row * 105, 38, 2.2, side, row * 1.3, 4);
      leaf(c, 128 + side * 30, 150 + row * 105, side * 0.9 + Math.PI / 2, 44, '#3a3a3a');
    }
  }
  const result = texture(element, { color: false });
  // The face plate is 0.52 by 1.2 units; stretch the engraving over exactly that.
  result.repeat.set(1 / 0.52, 1 / 1.2);
  result.offset.set(0.5, 0.5);
  return result;
});

// ---------- cloth, thread, leather ----------

export const ginghamTexture = () => cached('gingham', () => {
  const [element, c] = canvas(512, 512);
  c.fillStyle = '#f3eee2';
  c.fillRect(0, 0, 512, 512);
  c.fillStyle = 'rgba(66, 103, 160, 0.34)';
  for (let i = 0; i < 512; i += 64) {
    c.fillRect(i, 0, 32, 512);
    c.fillRect(0, i, 512, 32);
  }
  weave(c, 512);
  return texture(element, { repeat: true });
});

export const floralTexture = () => cached('floral', () => {
  const [element, c] = canvas(512, 512);
  c.fillStyle = '#2d4a39';
  c.fillRect(0, 0, 512, 512);
  const random = randomSource(91);
  const colors = ['#e8b4b8', '#f1e3c2', '#d98a7a', '#c9d6b0'];
  for (let i = 0; i < 90; i += 1) {
    const x = random() * 512;
    const y = random() * 512;
    const size = 7 + random() * 9;
    const color = colors[Math.floor(random() * colors.length)];
    // Drawn on all sides too, so the pattern tiles.
    for (const dx of [-512, 0, 512]) {
      for (const dy of [-512, 0, 512]) {
        leaf(c, x + dx, y + dy, random() * 6.28, size * 2.4, '#6f8f5e');
        c.fillStyle = color;
        for (let petal = 0; petal < 5; petal += 1) {
          const angle = (petal / 5) * Math.PI * 2;
          c.beginPath();
          c.arc(x + dx + Math.cos(angle) * size, y + dy + Math.sin(angle) * size, size * 0.72, 0, Math.PI * 2);
          c.fill();
        }
        c.fillStyle = '#b8862f';
        c.beginPath();
        c.arc(x + dx, y + dy, size * 0.5, 0, Math.PI * 2);
        c.fill();
      }
    }
  }
  weave(c, 512);
  return texture(element, { repeat: true });
});

function weave(c, size) {
  const random = randomSource(3);
  for (let i = 0; i < size; i += 3) {
    c.fillStyle = random() > 0.5 ? 'rgba(255,255,255,0.13)' : 'rgba(60,40,20,0.08)';
    c.fillRect(i, 0, 1, size);
    c.fillStyle = random() > 0.5 ? 'rgba(255,255,255,0.13)' : 'rgba(60,40,20,0.08)';
    c.fillRect(0, i, size, 1);
  }
}

// Fine rings, as on a tightly wound reel of thread.
export const windingTexture = () => cached('winding', () => {
  const random = randomSource(17);
  const [element, c] = canvas(32, 256);
  for (let y = 0; y < 256; y += 2) {
    const value = Math.round(170 + random() * 85);
    c.fillStyle = `rgb(${value}, ${value}, ${value})`;
    c.fillRect(0, y, 32, 2);
  }
  return texture(element);
});

export const beltTexture = () => cached('belt', () => {
  const [element, c] = canvas(256, 64);
  c.fillStyle = '#5b3820';
  c.fillRect(0, 0, 256, 64);
  c.fillStyle = '#c59a6c';
  for (let x = 0; x < 256; x += 32) {
    for (const y of [10, 26, 42, 58]) c.fillRect(x, y, 14, 3);
  }
  c.fillStyle = '#2e1b0e';
  c.fillRect(0, 0, 14, 64);
  return texture(element, { repeat: true });
});

export const tapeTexture = () => cached('tape', () => {
  const [element, c] = canvas(512, 48);
  c.fillStyle = '#f1cf4a';
  c.fillRect(0, 0, 512, 48);
  c.fillStyle = '#2b211a';
  for (let x = 0; x < 512; x += 8) c.fillRect(x, 0, 2, x % 64 === 0 ? 26 : x % 32 === 0 ? 19 : 12);
  c.font = '700 17px system-ui, sans-serif';
  for (let i = 1; i < 8; i += 1) c.fillText(String(i), i * 64 - 5, 43);
  return texture(element);
});

export const dialTexture = () => cached('dial', () => {
  const [element, c] = canvas(256, 256);
  c.fillStyle = '#f1e9d2';
  c.beginPath();
  c.arc(128, 128, 126, 0, Math.PI * 2);
  c.fill();
  c.fillStyle = c.strokeStyle = '#2b211a';
  c.lineWidth = 5;
  c.textAlign = 'center';
  c.textBaseline = 'middle';
  c.font = '700 30px system-ui, sans-serif';
  for (let i = 0; i <= 20; i += 1) {
    const angle = Math.PI * 0.75 + (i / 20) * Math.PI * 1.5;
    const inner = i % 4 === 0 ? 96 : 108;
    c.beginPath();
    c.moveTo(128 + Math.cos(angle) * inner, 128 + Math.sin(angle) * inner);
    c.lineTo(128 + Math.cos(angle) * 118, 128 + Math.sin(angle) * 118);
    c.stroke();
    if (i % 4 === 0) c.fillText(String(i / 4), 128 + Math.cos(angle) * 72, 128 + Math.sin(angle) * 72);
  }
  return texture(element);
});

export const shadowTexture = () => cached('shadow', () => {
  const [element, c] = canvas(256, 256);
  const gradient = c.createRadialGradient(128, 128, 0, 128, 128, 128);
  gradient.addColorStop(0, 'rgba(40, 25, 10, 0.55)');
  gradient.addColorStop(0.55, 'rgba(40, 25, 10, 0.32)');
  gradient.addColorStop(1, 'rgba(40, 25, 10, 0)');
  c.fillStyle = gradient;
  c.fillRect(0, 0, 256, 256);
  return texture(element);
});

// ---------- painted decoration (drawn white, then coloured gold, silver or copper) ----------

function curve(c, [p0, p1, p2, p3], from, to) {
  const at = (t, i) => (1 - t) ** 3 * p0[i] + 3 * (1 - t) ** 2 * t * p1[i] + 3 * (1 - t) * t * t * p2[i] + t ** 3 * p3[i];
  for (let step = 0; step < 48; step += 1) {
    const t = step / 48;
    c.lineWidth = from + (to - from) * t;
    c.beginPath();
    c.moveTo(at(t, 0), at(t, 1));
    c.lineTo(at(t + 1 / 48, 0), at(t + 1 / 48, 1));
    c.stroke();
  }
}

function spiral(c, x, y, radius, turns, direction, start, width) {
  const steps = 70;
  const point = (t) => {
    const r = radius * (1 - t * 0.85);
    const angle = start + direction * t * turns * Math.PI * 2;
    return [x + Math.cos(angle) * r, y + Math.sin(angle) * r];
  };
  for (let i = 0; i < steps; i += 1) {
    c.lineWidth = width * (1 - (i / steps) * 0.6);
    c.beginPath();
    c.moveTo(...point(i / steps));
    c.lineTo(...point((i + 1) / steps));
    c.stroke();
  }
}

function leaf(c, x, y, angle, length, color) {
  c.save();
  c.translate(x, y);
  c.rotate(angle);
  if (color) c.fillStyle = color;
  c.beginPath();
  c.moveTo(0, 0);
  c.quadraticCurveTo(length * 0.45, -length * 0.36, length, 0);
  c.quadraticCurveTo(length * 0.45, length * 0.36, 0, 0);
  c.fill();
  c.restore();
}

function dot(c, x, y, r) {
  c.beginPath();
  c.arc(x, y, r, 0, Math.PI * 2);
  c.fill();
}

function name(c, x, y, size, script) {
  c.textAlign = 'center';
  c.textBaseline = 'middle';
  c.font = script
    ? `italic 700 ${size}px "Segoe Script", "Brush Script MT", cursive`
    : `700 ${size}px Georgia, "Times New Roman", serif`;
  c.fillText('AC/DC', x, y);
  return c.measureText('AC/DC').width;
}

// Runs the drawing twice, mirrored left and right of the middle.
function mirrored(c, x, y, draw) {
  for (const side of [-1, 1]) {
    c.save();
    c.translate(x, y);
    c.scale(side, 1);
    draw();
    c.restore();
  }
}

const DECALS = {
  arm: {
    size: [2048, 320],
    draw(c) {
      const half = name(c, 1024, 158, 150, true) / 2;
      mirrored(c, 1024, 160, () => {
        const x = half + 36;
        curve(c, [[x, 10], [x + 170, -170], [x + 340, 110], [x + 540, -6]], 15, 5);
        spiral(c, x + 572, 26, 46, 1.8, 1, -2.4, 9);
        curve(c, [[x + 6, 40], [x + 120, 170], [x + 300, 60], [x + 420, 66]], 11, 4);
        spiral(c, x + 446, 40, 36, 1.7, -1, 1.2, 7);
        spiral(c, x + 70, -46, 38, 1.9, -1, 2.4, 8);
        for (const [dx, dy, angle] of [[120, -68, -1.9], [185, -40, 0.7], [280, 8, -1.1], [335, 24, 1.2], [430, 22, -0.6], [180, 96, 0.5], [260, 92, -0.9]]) {
          leaf(c, x + dx, dy, angle, 62);
        }
        for (let i = 0; i < 6; i += 1) dot(c, x + 645 + i * 34, 10 - i * 2, 11 - i * 1.5);
      });
      curve(c, [[1024 - half, 262], [1024 - 90, 318], [1024 + 90, 214], [1024 + half, 262]], 9, 9);
    },
  },
  bed: {
    size: [2048, 192],
    draw(c) {
      mirrored(c, 1024, 96, () => {
        for (let i = 0; i < 4; i += 1) {
          const x = 60 + i * 235;
          const scale = 1 - i * 0.12;
          curve(c, [[x, 0], [x + 70, -90 * scale], [x + 160, 90 * scale], [x + 235, 0]], 9, 9);
          spiral(c, x + 70, 14, 34 * scale, 1.7, -1, -1.6, 7);
          spiral(c, x + 165, -14, 34 * scale, 1.7, -1, 1.6, 7);
          leaf(c, x + 112, -4, -0.9, 52 * scale);
          leaf(c, x + 122, 4, 2.25, 52 * scale);
          dot(c, x + 235, 0, 10 * scale);
        }
      });
      for (let i = 0; i < 8; i += 1) leaf(c, 1024, 96, (i / 8) * Math.PI * 2, i % 2 ? 46 : 70);
    },
  },
  medallion: {
    size: [512, 512],
    draw(c) {
      for (const [r, width] of [[244, 8], [226, 3], [112, 6], [98, 2]]) {
        c.lineWidth = width;
        c.beginPath();
        c.arc(256, 256, r, 0, Math.PI * 2);
        c.stroke();
      }
      for (let i = 0; i < 28; i += 1) {
        const angle = (i / 28) * Math.PI * 2;
        const x = 256 + Math.cos(angle) * 168;
        const y = 256 + Math.sin(angle) * 168;
        leaf(c, x, y, angle + Math.PI / 2 - 0.55, 50);
        leaf(c, x, y, angle + Math.PI / 2 + 0.55, 50);
        dot(c, 256 + Math.cos(angle) * 210, 256 + Math.sin(angle) * 210, 6);
      }
      name(c, 256, 262, 54, false);
      for (const y of [208, 310]) dot(c, 256, y, 8);
    },
  },
  sprig: {
    size: [512, 256],
    draw(c) {
      mirrored(c, 256, 140, () => {
        curve(c, [[8, 30], [60, -90], [150, -60], [190, -6]], 11, 5);
        spiral(c, 196, 22, 36, 1.7, 1, -1.9, 8);
        leaf(c, 70, -42, -1.9, 62);
        leaf(c, 120, -52, -0.5, 58);
        spiral(c, 44, 44, 30, 1.6, -1, -1.6, 7);
        dot(c, 120, 10, 9);
      });
      leaf(c, 256, 130, -Math.PI / 2, 92);
      dot(c, 256, 188, 14);
    },
  },
  plate: {
    size: [1024, 192],
    draw(c) {
      c.lineWidth = 10;
      c.beginPath();
      c.roundRect(10, 10, 1004, 172, 70);
      c.stroke();
      const half = name(c, 512, 102, 128, false) / 2;
      mirrored(c, 512, 96, () => {
        curve(c, [[half + 30, 0], [half + 90, -80], [half + 180, 40], [half + 230, 0]], 11, 6);
        spiral(c, half + 60, 16, 30, 1.6, -1, -1.6, 7);
        dot(c, half + 260, 0, 11);
      });
    },
  },
};

export const decalTexture = (kind) => cached(`decal-${kind}`, () => {
  const { size: [width, height], draw } = DECALS[kind];
  const [element, c] = canvas(width, height);
  c.strokeStyle = c.fillStyle = '#ffffff';
  c.lineCap = 'round';
  c.lineJoin = 'round';
  draw(c);
  return texture(element);
});
