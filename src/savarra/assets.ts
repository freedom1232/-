/* Local copies of the SAVARRA media (downloaded into public/savarra).
   BASE_URL is './' in builds and '/' in dev, so these resolve next to index.html. */
const base = import.meta.env.BASE_URL || './';
const pub = (path: string) => `${base}savarra/${path}`;

export const V = {
  dolly: pub('video/dolly.mp4'),
  herd: pub('video/herd.mp4'),
  grow: pub('video/grow.mp4'),
  egrets: pub('video/egrets.mp4'),
};

export const RAW = {
  plate: pub('img/plate.webp'),
  acacia: pub('img/acacia.webp'),
  hills: pub('img/hills.webp'),
  ridge: pub('img/ridge.webp'),
  huts: pub('img/huts.webp'),
  cloud: pub('img/cloud.webp'),
  cards: pub('img/cards.webp'),
};

/* The originals went through an image proxy; the local files are already sized webp copies. */
export const IMG = RAW;
