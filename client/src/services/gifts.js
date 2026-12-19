/**
 * Curated Gift Ideas catalogue service (isolated from user wishlists and event DB).
 * Each item provides a verified category, genuine product photograph, and specific Amazon search URL.
 */

export const GIFT_CATEGORIES = [
  { id: 'ALL', label: 'All' },
  { id: 'For Her', label: 'For Her' },
  { id: 'For Him', label: 'For Him' },
  { id: 'For Kids', label: 'For Kids' },
];

const CATEGORY_ALIASES = {
  ALL: 'ALL',
  FOR_HER: 'For Her',
  'For Her': 'For Her',
  FOR_HIM: 'For Him',
  'For Him': 'For Him',
  FOR_KIDS: 'For Kids',
  'For Kids': 'For Kids',
};

export const GIFT_CATALOGUE = [
  {
    id: 1,
    name: 'Soy Wax Scented Candle',
    category: 'For Her',
    description: 'Relaxing scented candle for cozy evenings.',
    imageUrl: 'https://images.unsplash.com/photo-1603006905003-be475563bc59?w=600',
    productUrl: 'https://www.amazon.in/s?k=soy+wax+scented+candle',
  },
  {
    id: 2,
    name: 'Ceramic Coffee Mug',
    category: 'For Her',
    description: 'Beautiful ceramic mug for everyday coffee.',
    imageUrl: 'https://images.unsplash.com/photo-1514228742587-6b1558fcca3d?w=600',
    productUrl: 'https://www.amazon.in/s?k=ceramic+coffee+mug',
  },
  {
    id: 3,
    name: 'Hardcover Guided Journal',
    category: 'For Her',
    description: 'Elegant notebook for thoughts and daily planning.',
    imageUrl: 'https://images.unsplash.com/photo-1544947950-fa07a98d237f?w=600',
    productUrl: 'https://www.amazon.in/s?k=hardcover+guided+journal',
  },
  {
    id: 4,
    name: 'Wireless Bluetooth Earbuds',
    category: 'For Her',
    description: 'Wireless audio companion for music and calls.',
    imageUrl: 'https://images.unsplash.com/photo-1505740420928-5e560c06d30e?w=600',
    productUrl: 'https://www.amazon.in/s?k=wireless+bluetooth+earbuds',
  },
  {
    id: 5,
    name: 'RFID Blocking Leather Wallet',
    category: 'For Him',
    description: 'Slim and stylish everyday leather wallet.',
    imageUrl: 'https://images.unsplash.com/photo-1627123424574-724758594e93?w=600',
    productUrl: 'https://www.amazon.in/s?k=mens+leather+wallet',
  },
  {
    id: 6,
    name: 'Insulated Travel Tumbler',
    category: 'For Him',
    description: 'Stainless steel tumbler for daily travel.',
    imageUrl: 'https://images.unsplash.com/photo-1602143407151-7111542de6e8?w=600',
    productUrl: 'https://www.amazon.in/s?k=insulated+travel+tumbler',
  },
  {
    id: 7,
    name: 'Adjustable LED Desk Lamp',
    category: 'For Him',
    description: 'Modern desk lighting for study and work.',
    imageUrl: 'https://images.unsplash.com/photo-1507473885765-e6ed057f782c?w=600',
    productUrl: 'https://www.amazon.in/s?k=adjustable+led+desk+lamp',
  },
  {
    id: 8,
    name: 'Kids Building Blocks',
    category: 'For Kids',
    description: 'Creative building blocks for imaginative play.',
    imageUrl: 'https://images.unsplash.com/photo-1587654780291-39c9404d746b?w=600',
    productUrl: 'https://www.amazon.in/s?k=kids+building+blocks',
  },
  {
    id: 9,
    name: 'Kids Art and Craft Kit',
    category: 'For Kids',
    description: 'Colourful creative kit for young artists.',
    imageUrl: 'https://images.unsplash.com/photo-1513364776144-60967b0f800f?w=600',
    productUrl: 'https://www.amazon.in/s?k=kids+art+and+craft+kit',
  },
  {
    id: 10,
    name: 'Kids Remote Control Car',
    category: 'For Kids',
    description: 'Fun remote control toy car.',
    imageUrl: 'https://images.unsplash.com/photo-1594787318286-3d835c1d207f?w=600',
    productUrl: 'https://www.amazon.in/s?k=kids+remote+control+car',
  },
];

export function normalizeGiftCategory(categoryId = 'ALL') {
  return CATEGORY_ALIASES[categoryId] || categoryId || 'ALL';
}

export function getGiftsByCategory(categoryId = 'ALL') {
  const normalized = normalizeGiftCategory(categoryId);
  if (!normalized || normalized === 'ALL') {
    return GIFT_CATALOGUE;
  }
  return GIFT_CATALOGUE.filter((item) => item.category === normalized);
}

export function filterGifts({ category = 'ALL', query = '' } = {}) {
  const byCategory = getGiftsByCategory(category);
  const needle = String(query || '').trim().toLowerCase();
  if (!needle) {
    return byCategory;
  }
  return byCategory.filter(
    (item) =>
      item.name.toLowerCase().includes(needle) ||
      item.category.toLowerCase().includes(needle) ||
      item.description.toLowerCase().includes(needle)
  );
}
