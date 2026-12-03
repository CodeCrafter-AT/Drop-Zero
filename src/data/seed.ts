export interface Category {
  id: string;
  name: string;
  slug: string;
  description: string;
  imageUrl: string;
  itemCount: number;
  minPricePaise: number;
  maxPricePaise: number;
}

export interface ProductVariant {
  id: string;
  sku: string;
  size: string;
  pricePaise: number;
  mrpPaise: number;
  inStock: boolean;
}

export interface Product {
  id: string;
  brand: string;
  title: string;
  slug: string;
  startingPricePaise: number;
  mrpPaise: number;
  categoryId: string;
  categoryName: string;
  images: string[];
}

export interface ProductDetail extends Product {
  description: string;
  category: Category;
  variants: ProductVariant[];
}

export interface DropItem {
  product: Product;
  variant: ProductVariant;
  allocation: number;
  remaining: number;
  perUserLimit: number;
}

export interface Drop {
  id: string;
  title: string;
  bannerUrl: string | null;
  startsAt: string;
  endsAt: string;
  status: 'UPCOMING' | 'LIVE' | 'ENDED';
}

export interface DropDetail extends Drop {
  items: DropItem[];
}

export interface BagLineItem {
  variantId: string;
  quantity: number;
}

export interface BagQuoteItem {
  variantId: string;
  quantity: number;
  unitPricePaise: number;
  totalPricePaise: number;
  available: boolean;
}

export interface BagQuoteResponse {
  subtotalPaise: number;
  discountPaise: number;
  shippingFeePaise: number;
  taxPaise: number;
  totalPaise: number;
  appliedCoupon: string | null;
  items: BagQuoteItem[];
}

export interface AddressRecord {
  id: string;
  name: string;
  phone: string;
  line1: string;
  line2: string | null;
  city: string;
  state: string;
  pincode: string;
  isDefault: boolean;
}

export type OrderStatus =
  | 'PENDING_PAYMENT'
  | 'PLACED'
  | 'CONFIRMED'
  | 'PACKED'
  | 'SHIPPED'
  | 'OUT_FOR_DELIVERY'
  | 'DELIVERED'
  | 'CANCELLED';

export interface StoredOrder {
  id: string;
  status: OrderStatus;
  totalPaise: number;
  paymentMethod: 'UPI' | 'CARD' | 'COD';
  deliveryOption: 'STANDARD' | 'EXPRESS';
  addressId: string;
  createdAt: string;
  reservationExpiresAt: string | null;
  items: Array<{
    variantId: string;
    productName: string;
    size: string;
    pricePaise: number;
    quantity: number;
  }>;
  timeline: Array<{
    status: OrderStatus;
    at: string;
    note: string | null;
  }>;
}

export interface VaultPerk {
  id: string;
  title: string;
  description: string;
  unlocked: boolean;
}

export interface VaultStatus {
  streakDays: number;
  gemsBalance: number;
  membershipTier: 'MEMBER' | 'SILVER' | 'GOLD';
  estimatedSavingsPaise: number;
  perks: VaultPerk[];
}

interface CategorySeed {
  id: string;
  name: string;
  slug: string;
  description: string;
  imageUrl: string;
}

const CATEGORY_SEEDS: CategorySeed[] = [
  {
    id: '11111111-1111-4111-8111-111111111101',
    name: 'NOIR SCENTS',
    slug: 'noir-scents',
    description: 'Extraits de parfum, architectural candles, discovery sets & reed diffusers.',
    imageUrl:
      'https://images.unsplash.com/photo-1594035910387-fea47794261f?auto=format&fit=crop&w=900&q=80',
  },
  {
    id: '11111111-1111-4111-8111-111111111102',
    name: 'NOIR FORM',
    slug: 'noir-form',
    description: 'Sculpted sneakers, minimal leather footwear, Chelsea boots & slides.',
    imageUrl:
      'https://images.unsplash.com/photo-1542291026-7eec264c27ff?auto=format&fit=crop&w=900&q=80',
  },
  {
    id: '11111111-1111-4111-8111-111111111103',
    name: 'NOIR TIME',
    slug: 'noir-time',
    description: 'Automatic horology, minimal watches, sterling rings, chains & straps.',
    imageUrl:
      'https://images.unsplash.com/photo-1523170335258-f5ed11844a49?auto=format&fit=crop&w=900&q=80',
  },
  {
    id: '11111111-1111-4111-8111-111111111104',
    name: 'NOIR OBJECTS',
    slug: 'noir-objects',
    description: 'Full-grain wallets, titanium cardholders, crossbody bags & eyewear.',
    imageUrl:
      'https://images.unsplash.com/photo-1548036328-c9fa89d128fa?auto=format&fit=crop&w=900&q=80',
  },
  {
    id: '11111111-1111-4111-8111-111111111105',
    name: 'NOIR WARDROBE',
    slug: 'noir-wardrobe',
    description: 'Heavyweight tees, 520GSM hoodies, leather outerwear & tailored trousers.',
    imageUrl:
      'https://images.unsplash.com/photo-1556821840-3a63f95609a7?auto=format&fit=crop&w=900&q=80',
  },
  {
    id: '11111111-1111-4111-8111-111111111106',
    name: 'NOIR LIVING',
    slug: 'noir-living',
    description: 'Acoustic headphones, mechanical keyboards, desk clocks & sculptural lamps.',
    imageUrl:
      'https://images.unsplash.com/photo-1505740420928-5e560c06d30e?auto=format&fit=crop&w=900&q=80',
  },
];

interface ProductSeed {
  id: string;
  brand: string;
  title: string;
  slug: string;
  categoryId: string;
  description: string;
  images: string[];
  variants: ProductVariant[];
}

function makeUuid(prefix: string, num: number): string {
  return `${prefix}-${prefix.slice(0, 4)}-4${prefix.slice(1, 4)}-8${prefix.slice(1, 4)}-${String(num).padStart(12, '0')}`;
}

const PRODUCT_SEEDS: ProductSeed[] = [
  // A. NOIR SCENTS (5)
  {
    id: makeUuid('22222222', 1),
    brand: 'NOIR SCENTS',
    title: 'NOIR 001 — Midnight Oud Eau de Parfum',
    slug: 'noir-001-midnight-oud',
    categoryId: CATEGORY_SEEDS[0].id,
    description:
      'Smoked agarwood, cold black pepper, and dry cedarwood housed in a weighted matte-glass flacon.',
    images: [
      'https://images.unsplash.com/photo-1594035910387-fea47794261f?auto=format&fit=crop&w=900&q=80',
      'https://images.unsplash.com/photo-1541643600914-78b084683601?auto=format&fit=crop&w=900&q=80',
    ],
    variants: [
      { id: makeUuid('33333333', 101), sku: 'NS-001-50', size: '50ml', pricePaise: 680000, mrpPaise: 680000, inStock: true },
      { id: makeUuid('33333333', 102), sku: 'NS-001-100', size: '100ml', pricePaise: 1080000, mrpPaise: 1080000, inStock: true },
    ],
  },
  {
    id: makeUuid('22222222', 2),
    brand: 'NOIR SCENTS',
    title: 'NOIR 002 — Obsidian Extrait de Parfum',
    slug: 'noir-002-obsidian',
    categoryId: CATEGORY_SEEDS[0].id,
    description:
      '32% oil concentration blending volcanic vetiver, crushed iris root, and dark mineral amber.',
    images: [
      'https://images.unsplash.com/photo-1541643600914-78b084683601?auto=format&fit=crop&w=900&q=80',
    ],
    variants: [
      { id: makeUuid('33333333', 103), sku: 'NS-002-50', size: '50ml', pricePaise: 940000, mrpPaise: 940000, inStock: true },
    ],
  },
  {
    id: makeUuid('22222222', 3),
    brand: 'NOIR SCENTS',
    title: 'NOIR 003 — Velvet Smoke Candle',
    slug: 'noir-003-velvet-smoke',
    categoryId: CATEGORY_SEEDS[0].id,
    description:
      'Hand-poured botanical soy-beeswax blend with cade oil, labdanum, and charred birch in a ceramic vessel.',
    images: [
      'https://images.unsplash.com/photo-1603006905003-be475563bc59?auto=format&fit=crop&w=900&q=80',
    ],
    variants: [
      { id: makeUuid('33333333', 104), sku: 'NS-003-280', size: '280g', pricePaise: 420000, mrpPaise: 420000, inStock: true },
    ],
  },
  {
    id: makeUuid('22222222', 4),
    brand: 'NOIR SCENTS',
    title: 'NOIR 004 — After Hours Discovery Set',
    slug: 'noir-004-after-hours',
    categoryId: CATEGORY_SEEDS[0].id,
    description:
      'Four 10ml travel atomizers spanning Midnight Oud, Obsidian, Velvet Smoke, and Cold Concrete.',
    images: [
      'https://images.unsplash.com/photo-1592945403244-b3fbafd7f539?auto=format&fit=crop&w=900&q=80',
    ],
    variants: [
      { id: makeUuid('33333333', 105), sku: 'NS-004-SET', size: '4 × 10ml', pricePaise: 490000, mrpPaise: 490000, inStock: true },
    ],
  },
  {
    id: makeUuid('22222222', 5),
    brand: 'NOIR SCENTS',
    title: 'Monolith Reed Diffuser',
    slug: 'monolith-reed-diffuser',
    categoryId: CATEGORY_SEEDS[0].id,
    description:
      'Matte-black porcelain vessel paired with eight charcoal rattan reeds and crisp hinoki cypress oil.',
    images: [
      'https://images.unsplash.com/photo-1602928321679-560bb453f190?auto=format&fit=crop&w=900&q=80',
    ],
    variants: [
      { id: makeUuid('33333333', 106), sku: 'NS-005-200', size: '200ml', pricePaise: 540000, mrpPaise: 540000, inStock: true },
    ],
  },

  // B. NOIR FORM (5)
  {
    id: makeUuid('22222222', 6),
    brand: 'NOIR FORM',
    title: 'Velocity Carbon Runner V2',
    slug: 'velocity-carbon-runner-v2',
    categoryId: CATEGORY_SEEDS[1].id,
    description:
      'Sculpted dual-density midsole with ripstop mono-mesh upper and reflective silver heel counter.',
    images: [
      'https://images.unsplash.com/photo-1542291026-7eec264c27ff?auto=format&fit=crop&w=900&q=80',
      'https://images.unsplash.com/photo-1595950653106-6c9ebd614d3a?auto=format&fit=crop&w=900&q=80',
    ],
    variants: [
      { id: makeUuid('33333333', 201), sku: 'NF-RUN-UK8', size: 'UK 8', pricePaise: 1490000, mrpPaise: 1490000, inStock: true },
      { id: makeUuid('33333333', 202), sku: 'NF-RUN-UK9', size: 'UK 9', pricePaise: 1490000, mrpPaise: 1490000, inStock: true },
    ],
  },
  {
    id: makeUuid('22222222', 7),
    brand: 'NOIR FORM',
    title: 'Atelier Low-Top Calfskin Sneaker',
    slug: 'atelier-low-top-sneaker',
    categoryId: CATEGORY_SEEDS[1].id,
    description:
      'Minimal Italian-milled full-grain calfskin upper stitched to a tonal vulcanized cupsole.',
    images: [
      'https://images.unsplash.com/photo-1600185365926-3a2ce3cdb9eb?auto=format&fit=crop&w=900&q=80',
    ],
    variants: [
      { id: makeUuid('33333333', 203), sku: 'NF-LOW-UK8', size: 'UK 8', pricePaise: 1850000, mrpPaise: 1850000, inStock: true },
      { id: makeUuid('33333333', 204), sku: 'NF-LOW-UK9', size: 'UK 9', pricePaise: 1850000, mrpPaise: 1850000, inStock: true },
    ],
  },
  {
    id: makeUuid('22222222', 8),
    brand: 'NOIR FORM',
    title: 'Obsidian Lugged Chelsea Boot',
    slug: 'obsidian-chelsea-boot',
    categoryId: CATEGORY_SEEDS[1].id,
    description:
      'Whole-cut matte box-calf Chelsea boot with storm-welted construction and deep-tread rubber lug sole.',
    images: [
      'https://images.unsplash.com/photo-1638247025967-b4e38f787b76?auto=format&fit=crop&w=900&q=80',
    ],
    variants: [
      { id: makeUuid('33333333', 205), sku: 'NF-BOT-UK8', size: 'UK 8', pricePaise: 2490000, mrpPaise: 2490000, inStock: true },
      { id: makeUuid('33333333', 206), sku: 'NF-BOT-UK9', size: 'UK 9', pricePaise: 2490000, mrpPaise: 2490000, inStock: false },
    ],
  },
  {
    id: makeUuid('22222222', 9),
    brand: 'NOIR FORM',
    title: 'Architectural Penny Loafer',
    slug: 'architectural-penny-loafer',
    categoryId: CATEGORY_SEEDS[1].id,
    description:
      'Square-toe brushed leather loafer with stacked leather heel and tonal hand-sewn apron.',
    images: [
      'https://images.unsplash.com/photo-1614252235316-8c857d38b5f4?auto=format&fit=crop&w=900&q=80',
    ],
    variants: [
      { id: makeUuid('33333333', 207), sku: 'NF-LOA-UK8', size: 'UK 8', pricePaise: 2150000, mrpPaise: 2150000, inStock: true },
    ],
  },
  {
    id: makeUuid('22222222', 10),
    brand: 'NOIR FORM',
    title: 'Monolith Molded Recovery Slide',
    slug: 'monolith-molded-slide',
    categoryId: CATEGORY_SEEDS[1].id,
    description:
      'Single-piece closed-cell EVA architectural slide with contoured footbed and matte finish.',
    images: [
      'https://images.unsplash.com/photo-1603487742131-4160ec999306?auto=format&fit=crop&w=900&q=80',
    ],
    variants: [
      { id: makeUuid('33333333', 208), sku: 'NF-SLD-UK8', size: 'UK 8', pricePaise: 590000, mrpPaise: 590000, inStock: true },
      { id: makeUuid('33333333', 209), sku: 'NF-SLD-UK9', size: 'UK 9', pricePaise: 590000, mrpPaise: 590000, inStock: true },
    ],
  },

  // C. NOIR TIME (5)
  {
    id: makeUuid('22222222', 11),
    brand: 'NOIR TIME',
    title: 'Chronograph 01 Automatic Watch',
    slug: 'chronograph-01-automatic',
    categoryId: CATEGORY_SEEDS[2].id,
    description:
      '316L brushed stainless steel case with sapphire exhibition caseback and unidirectional bezel.',
    images: [
      'https://images.unsplash.com/photo-1523170335258-f5ed11844a49?auto=format&fit=crop&w=900&q=80',
      'https://images.unsplash.com/photo-1547996160-81dfa63595aa?auto=format&fit=crop&w=900&q=80',
    ],
    variants: [
      { id: makeUuid('33333333', 301), sku: 'NT-CHR-40', size: '40mm', pricePaise: 4250000, mrpPaise: 4250000, inStock: true },
      { id: makeUuid('33333333', 302), sku: 'NT-CHR-42', size: '42mm', pricePaise: 4550000, mrpPaise: 4550000, inStock: true },
    ],
  },
  {
    id: makeUuid('22222222', 12),
    brand: 'NOIR TIME',
    title: 'Minimal Dress Watch 38mm',
    slug: 'minimal-dress-watch-38',
    categoryId: CATEGORY_SEEDS[2].id,
    description:
      'Ultra-thin 7.8mm sunray black dial timepiece with applied silver baton indices and calfskin strap.',
    images: [
      'https://images.unsplash.com/photo-1522312346375-d1a52e2b99b3?auto=format&fit=crop&w=900&q=80',
    ],
    variants: [
      { id: makeUuid('33333333', 303), sku: 'NT-MIN-38', size: '38mm', pricePaise: 2890000, mrpPaise: 2890000, inStock: true },
    ],
  },
  {
    id: makeUuid('22222222', 13),
    brand: 'NOIR TIME',
    title: '925 Sterling Curb Chain Bracelet',
    slug: 'sterling-curb-bracelet',
    categoryId: CATEGORY_SEEDS[2].id,
    description:
      'Hand-finished solid 925 sterling silver 8mm diamond-cut curb link bracelet with box clasp.',
    images: [
      'https://images.unsplash.com/photo-1611591437281-460bfbe1220a?auto=format&fit=crop&w=900&q=80',
    ],
    variants: [
      { id: makeUuid('33333333', 304), sku: 'NT-BRC-19', size: '19cm', pricePaise: 1120000, mrpPaise: 1120000, inStock: true },
    ],
  },
  {
    id: makeUuid('22222222', 14),
    brand: 'NOIR TIME',
    title: 'Brushed Signet Ring',
    slug: 'brushed-signet-ring',
    categoryId: CATEGORY_SEEDS[2].id,
    description:
      'Architectural flat-top signet ring milled from oxidized sterling silver with chamfered inner band.',
    images: [
      'https://images.unsplash.com/photo-1605100804763-247f67b3557e?auto=format&fit=crop&w=900&q=80',
    ],
    variants: [
      { id: makeUuid('33333333', 305), sku: 'NT-RNG-9', size: 'US 9', pricePaise: 780000, mrpPaise: 780000, inStock: true },
      { id: makeUuid('33333333', 306), sku: 'NT-RNG-10', size: 'US 10', pricePaise: 780000, mrpPaise: 780000, inStock: true },
    ],
  },
  {
    id: makeUuid('22222222', 15),
    brand: 'NOIR TIME',
    title: 'FKM Rubber Quick-Release Watch Strap',
    slug: 'fkm-watch-strap',
    categoryId: CATEGORY_SEEDS[2].id,
    description:
      'Vulcanized fluoroelastomer 20mm strap with brushed titanium tang buckle and tool-free spring bars.',
    images: [
      'https://images.unsplash.com/photo-1524592094714-0f0654e20314?auto=format&fit=crop&w=900&q=80',
    ],
    variants: [
      { id: makeUuid('33333333', 307), sku: 'NT-STP-20', size: '20mm', pricePaise: 390000, mrpPaise: 390000, inStock: true },
    ],
  },

  // D. NOIR OBJECTS (5)
  {
    id: makeUuid('22222222', 16),
    brand: 'NOIR OBJECTS',
    title: 'Ballistic Nylon Crossbody Sling',
    slug: 'ballistic-crossbody-sling',
    categoryId: CATEGORY_SEEDS[3].id,
    description:
      '1680D Cordura ballistic sling with Fidlock magnetic V-buckle and weather-sealed AquaGuard zip.',
    images: [
      'https://images.unsplash.com/photo-1548036328-c9fa89d128fa?auto=format&fit=crop&w=900&q=80',
    ],
    variants: [
      { id: makeUuid('33333333', 401), sku: 'NO-SLG-OS', size: 'One Size', pricePaise: 890000, mrpPaise: 890000, inStock: true },
    ],
  },
  {
    id: makeUuid('22222222', 17),
    brand: 'NOIR OBJECTS',
    title: 'Grade 5 Titanium Cardholder',
    slug: 'titanium-cardholder',
    categoryId: CATEGORY_SEEDS[3].id,
    description:
      'CNC-machined Ti-6Al-4V billet card sleeve holding up to 8 cards with integrated RFID shield.',
    images: [
      'https://images.unsplash.com/photo-1627123424574-724758594e93?auto=format&fit=crop&w=900&q=80',
    ],
    variants: [
      { id: makeUuid('33333333', 402), sku: 'NO-CRD-OS', size: 'One Size', pricePaise: 540000, mrpPaise: 540000, inStock: true },
    ],
  },
  {
    id: makeUuid('22222222', 18),
    brand: 'NOIR OBJECTS',
    title: 'Weekender Full-Grain Duffel',
    slug: 'weekender-leather-duffel',
    categoryId: CATEGORY_SEEDS[3].id,
    description:
      '42-liter cabin-compliant pebbled calfskin duffel with solid steel feet and padded laptop sleeve.',
    images: [
      'https://images.unsplash.com/photo-1553062407-98eeb64c6a62?auto=format&fit=crop&w=900&q=80',
    ],
    variants: [
      { id: makeUuid('33333333', 403), sku: 'NO-DUF-42L', size: '42L', pricePaise: 3250000, mrpPaise: 3250000, inStock: true },
    ],
  },
  {
    id: makeUuid('22222222', 19),
    brand: 'NOIR OBJECTS',
    title: 'Acetate Frame Sunglasses 04',
    slug: 'acetate-sunglasses-04',
    categoryId: CATEGORY_SEEDS[3].id,
    description:
      '8mm Japanese Mazzucchelli cellulose acetate frame with five-barrel hinges and UV400 nylon lenses.',
    images: [
      'https://images.unsplash.com/photo-1511499767150-a48a237f0083?auto=format&fit=crop&w=900&q=80',
    ],
    variants: [
      { id: makeUuid('33333333', 404), sku: 'NO-EYE-04', size: '50-22-145', pricePaise: 1290000, mrpPaise: 1290000, inStock: true },
    ],
  },
  {
    id: makeUuid('22222222', 20),
    brand: 'NOIR OBJECTS',
    title: 'Cobra Buckle Bridle Belt',
    slug: 'cobra-bridle-belt',
    categoryId: CATEGORY_SEEDS[3].id,
    description:
      '32mm vegetable-tanned bridle leather strap fitted with a CNC anodized quick-release clasp.',
    images: [
      'https://images.unsplash.com/photo-1624222247344-550fb60583dc?auto=format&fit=crop&w=900&q=80',
    ],
    variants: [
      { id: makeUuid('33333333', 405), sku: 'NO-BLT-M', size: 'M (30-34)', pricePaise: 690000, mrpPaise: 690000, inStock: true },
    ],
  },

  // E. NOIR WARDROBE (5)
  {
    id: makeUuid('22222222', 21),
    brand: 'NOIR WARDROBE',
    title: '520GSM Boxy Drop-Shoulder Hoodie',
    slug: 'noir-520gsm-boxy-hoodie',
    categoryId: CATEGORY_SEEDS[4].id,
    description:
      'Ultra-heavyweight loop-back organic French terry hoodie with double-lined self-standing hood.',
    images: [
      'https://images.unsplash.com/photo-1556821840-3a63f95609a7?auto=format&fit=crop&w=900&q=80',
    ],
    variants: [
      { id: makeUuid('33333333', 501), sku: 'NW-HOD-M', size: 'M', pricePaise: 990000, mrpPaise: 990000, inStock: true },
      { id: makeUuid('33333333', 502), sku: 'NW-HOD-L', size: 'L', pricePaise: 990000, mrpPaise: 990000, inStock: true },
      { id: makeUuid('33333333', 503), sku: 'NW-HOD-XL', size: 'XL', pricePaise: 990000, mrpPaise: 990000, inStock: false },
    ],
  },
  {
    id: makeUuid('22222222', 22),
    brand: 'NOIR WARDROBE',
    title: '340GSM Architectural Heavy Tee',
    slug: 'architectural-heavy-tee',
    categoryId: CATEGORY_SEEDS[4].id,
    description:
      'Compact-spun 340GSM jersey T-shirt with thick 28mm mock-rib collar and boxy cropped drape.',
    images: [
      'https://images.unsplash.com/photo-1521572163474-6864f9cf17ab?auto=format&fit=crop&w=900&q=80',
    ],
    variants: [
      { id: makeUuid('33333333', 504), sku: 'NW-TEE-M', size: 'M', pricePaise: 450000, mrpPaise: 450000, inStock: true },
      { id: makeUuid('33333333', 505), sku: 'NW-TEE-L', size: 'L', pricePaise: 450000, mrpPaise: 450000, inStock: true },
    ],
  },
  {
    id: makeUuid('22222222', 23),
    brand: 'NOIR WARDROBE',
    title: '3-Layer Technical Shell Coat',
    slug: 'technical-shell-coat',
    categoryId: CATEGORY_SEEDS[4].id,
    description:
      'Bonded matte ripstop nylon coat with ultrasonically welded seams and magnetic storm placket.',
    images: [
      'https://images.unsplash.com/photo-1591047139829-d91aecb6caea?auto=format&fit=crop&w=900&q=80',
    ],
    variants: [
      { id: makeUuid('33333333', 506), sku: 'NW-COT-M', size: 'M', pricePaise: 2650000, mrpPaise: 2650000, inStock: true },
      { id: makeUuid('33333333', 507), sku: 'NW-COT-L', size: 'L', pricePaise: 2650000, mrpPaise: 2650000, inStock: true },
    ],
  },
  {
    id: makeUuid('22222222', 24),
    brand: 'NOIR WARDROBE',
    title: 'Cropped Lambskin Moto Jacket',
    slug: 'cropped-lambskin-jacket',
    categoryId: CATEGORY_SEEDS[4].id,
    description:
      'Supple drum-dyed lambskin jacket lined in cupro twill with custom brushed-silver two-way zipper.',
    images: [
      'https://images.unsplash.com/photo-1551028719-00167b16eac5?auto=format&fit=crop&w=900&q=80',
    ],
    variants: [
      { id: makeUuid('33333333', 508), sku: 'NW-LTH-M', size: 'M', pricePaise: 4890000, mrpPaise: 4890000, inStock: true },
    ],
  },
  {
    id: makeUuid('22222222', 25),
    brand: 'NOIR WARDROBE',
    title: 'Pleated Virgin Wool Trousers',
    slug: 'pleated-wool-trousers',
    categoryId: CATEGORY_SEEDS[4].id,
    description:
      'Wide-leg double-pleated trouser tailored in 290GSM Japanese virgin wool gabardine.',
    images: [
      'https://images.unsplash.com/photo-1594633312681-425c7b97ccd1?auto=format&fit=crop&w=900&q=80',
    ],
    variants: [
      { id: makeUuid('33333333', 509), sku: 'NW-TRS-32', size: '32', pricePaise: 1490000, mrpPaise: 1490000, inStock: true },
    ],
  },

  // F. NOIR LIVING (5)
  {
    id: makeUuid('22222222', 26),
    brand: 'NOIR LIVING',
    title: 'Studio Reference ANC Headphones',
    slug: 'studio-reference-headphones',
    categoryId: CATEGORY_SEEDS[5].id,
    description:
      'Anodized aluminum earcups with lambskin memory cushions, 40mm beryllium drivers, and USB-C DAC.',
    images: [
      'https://images.unsplash.com/photo-1505740420928-5e560c06d30e?auto=format&fit=crop&w=900&q=80',
    ],
    variants: [
      { id: makeUuid('33333333', 601), sku: 'NL-HDP-01', size: 'One Size', pricePaise: 3490000, mrpPaise: 3490000, inStock: true },
    ],
  },
  {
    id: makeUuid('22222222', 27),
    brand: 'NOIR LIVING',
    title: 'Monolith 65% CNC Mechanical Keyboard',
    slug: 'monolith-mechanical-keyboard',
    categoryId: CATEGORY_SEEDS[5].id,
    description:
      'Bead-blasted 6063 aluminum gasket-mount chassis with monochrome PBT keycaps and lubricated linears.',
    images: [
      'https://images.unsplash.com/photo-1587829741301-dc798b83add3?auto=format&fit=crop&w=900&q=80',
    ],
    variants: [
      { id: makeUuid('33333333', 602), sku: 'NL-KBD-65', size: '65% ANSI', pricePaise: 2290000, mrpPaise: 2290000, inStock: true },
    ],
  },
  {
    id: makeUuid('22222222', 28),
    brand: 'NOIR LIVING',
    title: 'Brushed Steel Desk Clock',
    slug: 'brushed-steel-desk-clock',
    categoryId: CATEGORY_SEEDS[5].id,
    description:
      'Silent-sweep quartz desk timepiece milled from a solid 1.2kg block of brushed stainless steel.',
    images: [
      'https://images.unsplash.com/photo-1563861826100-9cb868fdbe1c?auto=format&fit=crop&w=900&q=80',
    ],
    variants: [
      { id: makeUuid('33333333', 603), sku: 'NL-CLK-01', size: '110mm', pricePaise: 1190000, mrpPaise: 1190000, inStock: true },
    ],
  },
  {
    id: makeUuid('22222222', 29),
    brand: 'NOIR LIVING',
    title: 'Cantilever Architectural Desk Lamp',
    slug: 'cantilever-desk-lamp',
    categoryId: CATEGORY_SEEDS[5].id,
    description:
      'Machined matte-black aluminum task luminaire with stepless capacitive dimmer and 97 CRI LED.',
    images: [
      'https://images.unsplash.com/photo-1507473885765-e6ed057f782c?auto=format&fit=crop&w=900&q=80',
    ],
    variants: [
      { id: makeUuid('33333333', 604), sku: 'NL-LMP-01', size: 'EU / IN Plug', pricePaise: 1690000, mrpPaise: 1690000, inStock: true },
    ],
  },
  {
    id: makeUuid('22222222', 30),
    brand: 'NOIR LIVING',
    title: 'Acoustic Slate Wireless Speaker',
    slug: 'acoustic-slate-speaker',
    categoryId: CATEGORY_SEEDS[5].id,
    description:
      'Woven acoustic fabric grille over a milled aluminum frame with dual-woofers and lossless AirPlay.',
    images: [
      'https://images.unsplash.com/photo-1545454675-3531b543be5d?auto=format&fit=crop&w=900&q=80',
    ],
    variants: [
      { id: makeUuid('33333333', 605), sku: 'NL-SPK-01', size: 'Studio', pricePaise: 2990000, mrpPaise: 2990000, inStock: true },
    ],
  },
];

export const CATEGORIES: Category[] = CATEGORY_SEEDS.map((cat) => {
  const catProducts = PRODUCT_SEEDS.filter((p) => p.categoryId === cat.id);
  const prices = catProducts.flatMap((p) => p.variants.map((v) => v.pricePaise));
  return {
    ...cat,
    itemCount: catProducts.length,
    minPricePaise: prices.length > 0 ? Math.min(...prices) : 0,
    maxPricePaise: prices.length > 0 ? Math.max(...prices) : 0,
  };
});

export const PRODUCTS: ProductDetail[] = PRODUCT_SEEDS.map((seed) => {
  const category = CATEGORIES.find((c) => c.id === seed.categoryId) ?? CATEGORIES[0];
  const startingPricePaise = Math.min(...seed.variants.map((v) => v.pricePaise));
  const mrpPaise = Math.min(...seed.variants.map((v) => v.mrpPaise));
  return {
    id: seed.id,
    brand: seed.brand,
    title: seed.title,
    slug: seed.slug,
    startingPricePaise,
    mrpPaise,
    categoryId: category.id,
    categoryName: category.name,
    images: seed.images,
    description: seed.description,
    category,
    variants: seed.variants,
  };
});

export function toProductSummary(detail: ProductDetail): Product {
  return {
    id: detail.id,
    brand: detail.brand,
    title: detail.title,
    slug: detail.slug,
    startingPricePaise: detail.startingPricePaise,
    mrpPaise: detail.mrpPaise,
    categoryId: detail.categoryId,
    categoryName: detail.categoryName,
    images: detail.images,
  };
}

export function getDropsData(): {
  active: DropDetail[];
  upcoming: DropDetail[];
  ended: DropDetail[];
} {
  const now = Date.now();
  const hour = 60 * 60 * 1000;

  return {
    active: [
      {
        id: '44444444-4444-4444-8444-444444444401',
        title: 'Drop 001: NOIR 001 Scents & Horology Capsule',
        bannerUrl:
          'https://images.unsplash.com/photo-1523170335258-f5ed11844a49?auto=format&fit=crop&w=1200&q=80',
        startsAt: new Date(now - 1 * hour).toISOString(),
        endsAt: new Date(now + 5 * hour).toISOString(),
        status: 'LIVE',
        items: [
          {
            product: toProductSummary(PRODUCTS[0]),
            variant: PRODUCTS[0].variants[0],
            allocation: 50,
            remaining: 12,
            perUserLimit: 1,
          },
          {
            product: toProductSummary(PRODUCTS[10]),
            variant: PRODUCTS[10].variants[0],
            allocation: 30,
            remaining: 8,
            perUserLimit: 1,
          },
          {
            product: toProductSummary(PRODUCTS[20]),
            variant: PRODUCTS[20].variants[0],
            allocation: 100,
            remaining: 27,
            perUserLimit: 2,
          },
        ],
      },
    ],
    upcoming: [
      {
        id: '44444444-4444-4444-8444-444444444402',
        title: 'Drop 002: NOIR FORM & LIVING Archive',
        bannerUrl:
          'https://images.unsplash.com/photo-1505740420928-5e560c06d30e?auto=format&fit=crop&w=1200&q=80',
        startsAt: new Date(now + 18 * hour).toISOString(),
        endsAt: new Date(now + 24 * hour).toISOString(),
        status: 'UPCOMING',
        items: [
          {
            product: toProductSummary(PRODUCTS[5]),
            variant: PRODUCTS[5].variants[0],
            allocation: 40,
            remaining: 40,
            perUserLimit: 1,
          },
          {
            product: toProductSummary(PRODUCTS[25]),
            variant: PRODUCTS[25].variants[0],
            allocation: 25,
            remaining: 25,
            perUserLimit: 1,
          },
        ],
      },
    ],
    ended: [
      {
        id: '44444444-4444-4444-8444-444444444400',
        title: 'Drop 000: Genesis Objects Edition',
        bannerUrl:
          'https://images.unsplash.com/photo-1548036328-c9fa89d128fa?auto=format&fit=crop&w=1200&q=80',
        startsAt: new Date(now - 72 * hour).toISOString(),
        endsAt: new Date(now - 66 * hour).toISOString(),
        status: 'ENDED',
        items: [
          {
            product: toProductSummary(PRODUCTS[15]),
            variant: PRODUCTS[15].variants[0],
            allocation: 75,
            remaining: 0,
            perUserLimit: 1,
          },
        ],
      },
    ],
  };
}

export function findVariantById(variantId: string): {
  product: ProductDetail;
  variant: ProductVariant;
} | null {
  for (const product of PRODUCTS) {
    const variant = product.variants.find((v) => v.id === variantId);
    if (variant) {
      return { product, variant };
    }
  }
  return null;
}

const COUPON_DISCOUNTS: Record<string, number> = {
  DROPZERO10: 0.1,
  NOIR20: 0.2,
};

export function calculateBagQuote(
  items: BagLineItem[],
  deliveryOption: 'STANDARD' | 'EXPRESS' = 'STANDARD',
  couponCode?: string,
): BagQuoteResponse {
  let subtotalPaise = 0;
  const quotedItems: BagQuoteItem[] = [];

  for (const item of items) {
    const found = findVariantById(item.variantId);
    if (!found) {
      quotedItems.push({
        variantId: item.variantId,
        quantity: item.quantity,
        unitPricePaise: 0,
        totalPricePaise: 0,
        available: false,
      });
      continue;
    }

    const unitPricePaise = found.variant.pricePaise;
    const totalPricePaise = unitPricePaise * item.quantity;
    if (found.variant.inStock) {
      subtotalPaise += totalPricePaise;
    }

    quotedItems.push({
      variantId: item.variantId,
      quantity: item.quantity,
      unitPricePaise,
      totalPricePaise,
      available: found.variant.inStock,
    });
  }

  const normalizedCoupon = couponCode?.trim().toUpperCase() || null;
  const discountRate = normalizedCoupon ? (COUPON_DISCOUNTS[normalizedCoupon] ?? 0) : 0;
  const discountPaise = discountRate > 0 ? Math.round(subtotalPaise * discountRate) : 0;

  const discountedSubtotal = Math.max(0, subtotalPaise - discountPaise);
  const shippingFeePaise =
    discountedSubtotal === 0
      ? 0
      : deliveryOption === 'EXPRESS'
        ? 19900
        : discountedSubtotal >= 299900
          ? 0
          : 9900;
  const taxPaise = Math.round(discountedSubtotal * 0.18);
  const totalPaise = discountedSubtotal + shippingFeePaise + taxPaise;

  return {
    subtotalPaise,
    discountPaise,
    shippingFeePaise,
    taxPaise,
    totalPaise,
    appliedCoupon: discountRate > 0 ? normalizedCoupon : null,
    items: quotedItems,
  };
}

export const DEFAULT_ADDRESS: AddressRecord = {
  id: '55555555-5555-4555-8555-555555555501',
  name: 'Aarav Sharma',
  phone: '+919876543210',
  line1: 'Flat 402, Skyline Heights',
  line2: 'MG Road, Sector 14',
  city: 'Gurugram',
  state: 'Haryana',
  pincode: '122001',
  isDefault: true,
};

// Ephemeral in-memory stores for portfolio/demo usage when no DB/Redis is attached
export const otpStore = new Map<
  string,
  { code: string; expiresAt: string; resendAvailableAt: number; attempts: number }
>();
export const bagStore = new Map<string, BagLineItem[]>();
export const wishlistStore = new Map<string, Set<string>>();
export const addressStore = new Map<string, AddressRecord[]>();
export const dropNotifyStore = new Map<string, Map<string, string>>();
export const dropRemainingStore = new Map<string, number>();
export const ordersStore = new Map<string, StoredOrder>();
export const idempotencyStore = new Map<string, StoredOrder>();
