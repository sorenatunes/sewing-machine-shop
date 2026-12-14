// Shared by the browser and the server, so prices and options have one source of truth.
// Prices are in euro cents.

export const MODELS = [
  { id: 'amalia', name: 'Amalia', year: 1892, price: 44900, defaultColor: '#151515' },
  { id: 'wilhelmina', name: 'Wilhelmina', year: 1910, price: 89900, defaultColor: '#6e1423' },
  { id: 'marlene', name: 'Marlene', year: 1955, price: 62900, defaultColor: '#9fcfbd' },
];

export const PAINTS = [
  { id: 'black', hex: '#151515' },
  { id: 'burgundy', hex: '#6e1423' },
  { id: 'green', hex: '#1f4d3a' },
  { id: 'blue', hex: '#1d3461' },
  { id: 'cream', hex: '#e9dcc0' },
  { id: 'mint', hex: '#9fcfbd' },
  { id: 'rose', hex: '#d8a0a6' },
];

// Extras that are ordered together with a machine. Prices are examples.
export const ACCESSORIES = [
  { id: 'threads', price: 1495 },
  { id: 'needles', price: 650 },
  { id: 'oil', price: 595 },
  { id: 'scissors', price: 2400 },
  { id: 'cover', price: 3200 },
  { id: 'pincushion', price: 850 },
];

export const TRIMS = [
  { id: 'gold', hex: '#d4af37' },
  { id: 'silver', hex: '#d9dde1' },
  { id: 'copper', hex: '#c4744a' },
];

export const STATUSES = ['new', 'processing', 'shipped', 'delivered', 'cancelled'];

export const COUNTRIES = ['NL', 'BE', 'DE', 'AT', 'CH', 'LU', 'FR', 'GB', 'DK'];

export const MAX_QUANTITY = 10;

export const findAccessory = (id) => ACCESSORIES.find((a) => a.id === id);
export const findModel = (id) => MODELS.find((m) => m.id === id);
export const findTrim = (id) => TRIMS.find((t) => t.id === id);
export const isHexColor = (value) => typeof value === 'string' && /^#[0-9a-f]{6}$/i.test(value);
