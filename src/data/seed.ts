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
    name: 'Watches',
    slug: 'watches',
    description: 'Precision-milled horology & limited parity timepieces.',
    imageUrl:
      'https://images.unsplash.com/photo-1523170335258-f5ed11844a49?auto=format&fit=crop&w=900&q=80',
  },
  {
    id: '11111111-1111-4111-8111-111111111102',
    name: 'Apparel',
    slug: 'apparel',
    description: 'Heavyweight 520GSM French terry hoodies & monochrome outerwear.',
    imageUrl:
      'https://images.unsplash.com/photo-1556821840-3a63f95609a7?auto=format&fit=crop&w=900&q=80',
  },
  {
    id: '11111111-1111-4111-8111-111111111103',
    name: 'Footwear',
    slug: 'footwear',
    description: 'Sculpted technical runners & architectural monochrome silhouettes.',
    imageUrl:
      'https://images.unsplash.com/photo-1542291026-7eec264c27ff?auto=format&fit=crop&w=900&q=80',
  },
  {
    id: '11111111-1111-4111-8111-111111111104',
    name: 'Accessories',
    slug: 'accessories',
    description: 'Ballistic nylon slings, titanium hardware & everyday carry.',
    imageUrl:
      'https://images.unsplash.com/photo-1548036328-c9fa89d128fa?auto=format&fit=crop&w=900&q=80',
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

const PRODUCT_SEEDS: ProductSeed[] = [
  {
    id: '22222222-2222-4222-8222-222222222201',
    brand: 'Folex',
    title: 'Folex Submariner Gold',
    slug: 'folex-submariner-gold',
    categoryId: CATEGORY_SEEDS[0].id,
    description:
      'Satirical parity luxury timepiece crafted with brushed 316L stainless steel, gold-tone bezel, and sapphire-coated mineral crystal.',
    images: [
      'https://images.unsplash.com/photo-1523170335258-f5ed11844a49?auto=format&fit=crop&w=900&q=80',
      'https://images.unsplash.com/photo-1547996160-81dfa63595aa?auto=format&fit=crop&w=900&q=80',
    ],
    variants: [
      {
        id: '33333333-3333-4333-8333-333333333301',
        sku: 'FOL-SUB-GLD-40',
        size: '40mm',
        pricePaise: 499900,
        mrpPaise: 999900,
        inStock: true,
      },
      {
        id: '33333333-3333-4333-8333-333333333302',
        sku: 'FOL-SUB-GLD-42',
        size: '42mm',
        pricePaise: 549900,
        mrpPaise: 1099900,
        inStock: true,
      },
    ],
  },
  {
    id: '22222222-2222-4222-8222-222222222205',
    brand: 'Folex',
    title: 'Folex Daytona Noir Chronograph',
    slug: 'folex-daytona-noir-chronograph',
    categoryId: CATEGORY_SEEDS[0].id,
    description:
      'Matte-black ceramic tachymeter bezel with triple-register dial and brushed oyster-link bracelet.',
    images: [
      'https://images.unsplash.com/photo-1522312346375-d1a52e2b99b3?auto=format&fit=crop&w=900&q=80',
    ],
    variants: [
      {
        id: '33333333-3333-4333-8333-333333333309',
        sku: 'FOL-DAY-BLK-40',
        size: '40mm',
        pricePaise: 649900,
        mrpPaise: 1199900,
        inStock: true,
      },
    ],
  },
  {
    id: '22222222-2222-4222-8222-222222222202',
    brand: 'NOIR',
    title: 'NOIR 520GSM Boxy Hoodie',
    slug: 'noir-520gsm-boxy-hoodie',
    categoryId: CATEGORY_SEEDS[1].id,
    description:
      'Ultra-heavyweight 520GSM French terry drop-shoulder hoodie in obsidian black with tonal puff-print back crest.',
    images: [
      'https://images.unsplash.com/photo-1556821840-3a63f95609a7?auto=format&fit=crop&w=900&q=80',
    ],
    variants: [
      {
        id: '33333333-3333-4333-8333-333333333303',
        sku: 'NOIR-HOD-OBS-M',
        size: 'M',
        pricePaise: 349900,
        mrpPaise: 599900,
        inStock: true,
      },
      {
        id: '33333333-3333-4333-8333-333333333304',
        sku: 'NOIR-HOD-OBS-L',
        size: 'L',
        pricePaise: 349900,
        mrpPaise: 599900,
        inStock: true,
      },
      {
        id: '33333333-3333-4333-8333-333333333305',
        sku: 'NOIR-HOD-OBS-XL',
        size: 'XL',
        pricePaise: 369900,
        mrpPaise: 629900,
        inStock: false,
      },
    ],
  },
  {
    id: '22222222-2222-4222-8222-222222222206',
    brand: 'NOIR',
    title: 'NOIR Technical Shell Trench',
    slug: 'noir-technical-shell-trench',
    categoryId: CATEGORY_SEEDS[1].id,
    description:
      'Three-layer bonded matte shell coat with concealed storm placket and articulated sleeve gussets.',
    images: [
      'https://images.unsplash.com/photo-1591047139829-d91aecb6caea?auto=format&fit=crop&w=900&q=80',
    ],
    variants: [
      {
        id: '33333333-3333-4333-8333-333333333310',
        sku: 'NOIR-TRN-BLK-M',
        size: 'M',
        pricePaise: 899900,
        mrpPaise: 1499900,
        inStock: true,
      },
      {
        id: '33333333-3333-4333-8333-333333333311',
        sku: 'NOIR-TRN-BLK-L',
        size: 'L',
        pricePaise: 899900,
        mrpPaise: 1499900,
        inStock: true,
      },
    ],
  },
  {
    id: '22222222-2222-4222-8222-222222222203',
    brand: 'ZeptOut',
    title: 'ZeptOut Velocity Runner V2',
    slug: 'zeptout-velocity-runner-v2',
    categoryId: CATEGORY_SEEDS[2].id,
    description:
      'Sculpted carbon-look midsole with ripstop mesh upper engineered for 10-minute urban sprint aesthetics.',
    images: [
      'https://images.unsplash.com/photo-1542291026-7eec264c27ff?auto=format&fit=crop&w=900&q=80',
    ],
    variants: [
      {
        id: '33333333-3333-4333-8333-333333333306',
        sku: 'ZEP-RUN-BLK-UK8',
        size: 'UK 8',
        pricePaise: 699900,
        mrpPaise: 1299900,
        inStock: true,
      },
      {
        id: '33333333-3333-4333-8333-333333333307',
        sku: 'ZEP-RUN-BLK-UK9',
        size: 'UK 9',
        pricePaise: 699900,
        mrpPaise: 1299900,
        inStock: true,
      },
    ],
  },
  {
    id: '22222222-2222-4222-8222-222222222207',
    brand: 'ZeptOut',
    title: 'ZeptOut Monolith High-Top',
    slug: 'zeptout-monolith-high-top',
    categoryId: CATEGORY_SEEDS[2].id,
    description:
      'Full-grain tumbled calfskin upper over a lugged vulcanized platform outsole.',
    images: [
      'https://images.unsplash.com/photo-1600185365926-3a2ce3cdb9eb?auto=format&fit=crop&w=900&q=80',
    ],
    variants: [
      {
        id: '33333333-3333-4333-8333-333333333312',
        sku: 'ZEP-MON-WHT-UK8',
        size: 'UK 8',
        pricePaise: 799900,
        mrpPaise: 1399900,
        inStock: true,
      },
      {
        id: '33333333-3333-4333-8333-333333333313',
        sku: 'ZEP-MON-WHT-UK9',
        size: 'UK 9',
        pricePaise: 799900,
        mrpPaise: 1399900,
        inStock: true,
      },
    ],
  },
  {
    id: '22222222-2222-4222-8222-222222222204',
    brand: 'Ghumato',
    title: 'Ghumato Monogram Crossbody',
    slug: 'ghumato-monogram-crossbody',
    categoryId: CATEGORY_SEEDS[3].id,
    description:
      'Water-resistant ballistic nylon sling with matte gunmetal hardware and quick-release magnetic Fidlock buckle.',
    images: [
      'https://images.unsplash.com/photo-1548036328-c9fa89d128fa?auto=format&fit=crop&w=900&q=80',
    ],
    variants: [
      {
        id: '33333333-3333-4333-8333-333333333308',
        sku: 'GHU-BAG-BLK-OS',
        size: 'One Size',
        pricePaise: 249900,
        mrpPaise: 449900,
        inStock: true,
      },
    ],
  },
  {
    id: '22222222-2222-4222-8222-222222222208',
    brand: 'Ghumato',
    title: 'Ghumato Titanium Cardholder',
    slug: 'ghumato-titanium-cardholder',
    categoryId: CATEGORY_SEEDS[3].id,
    description:
      'CNC-machined Grade 5 brushed titanium card sleeve with RFID shield and laser-etched serial.',
    images: [
      'https://images.unsplash.com/photo-1627123424574-724758594e93?auto=format&fit=crop&w=900&q=80',
    ],
    variants: [
      {
        id: '33333333-3333-4333-8333-333333333314',
        sku: 'GHU-CRD-TIT-OS',
        size: 'One Size',
        pricePaise: 199900,
        mrpPaise: 349900,
        inStock: true,
      },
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
        title: 'Drop 001: Cyber Folex & NOIR Capsule',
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
            product: toProductSummary(PRODUCTS[2]),
            variant: PRODUCTS[2].variants[0],
            allocation: 100,
            remaining: 27,
            perUserLimit: 2,
          },
          {
            product: toProductSummary(PRODUCTS[4]),
            variant: PRODUCTS[4].variants[0],
            allocation: 35,
            remaining: 9,
            perUserLimit: 1,
          },
        ],
      },
    ],
    upcoming: [
      {
        id: '44444444-4444-4444-8444-444444444402',
        title: 'Drop 002: ZeptOut Monolith Archive',
        bannerUrl:
          'https://images.unsplash.com/photo-1600185365926-3a2ce3cdb9eb?auto=format&fit=crop&w=1200&q=80',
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
            product: toProductSummary(PRODUCTS[3]),
            variant: PRODUCTS[3].variants[0],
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
        title: 'Drop 000: Genesis Vault Edition',
        bannerUrl:
          'https://images.unsplash.com/photo-1548036328-c9fa89d128fa?auto=format&fit=crop&w=1200&q=80',
        startsAt: new Date(now - 72 * hour).toISOString(),
        endsAt: new Date(now - 66 * hour).toISOString(),
        status: 'ENDED',
        items: [
          {
            product: toProductSummary(PRODUCTS[6]),
            variant: PRODUCTS[6].variants[0],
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
export const otpStore = new Map<string, { code: string; expiresAt: string }>();
export const bagStore = new Map<string, BagLineItem[]>();
export const wishlistStore = new Map<string, Set<string>>();
export const addressStore = new Map<string, AddressRecord[]>();
export const dropNotifyStore = new Map<string, Set<string>>();
export const ordersStore = new Map<string, StoredOrder>();
export const idempotencyStore = new Map<string, StoredOrder>();
