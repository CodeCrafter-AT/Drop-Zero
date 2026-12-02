export interface Category {
  id: string;
  name: string;
  slug: string;
  imageUrl: string | null;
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
  items: BagQuoteItem[];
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

export const CATEGORIES: Category[] = [
  {
    id: '11111111-1111-4111-8111-111111111101',
    name: 'Watches',
    slug: 'watches',
    imageUrl: 'https://cdn.dropzero.in/categories/watches.jpg',
  },
  {
    id: '11111111-1111-4111-8111-111111111102',
    name: 'Streetwear',
    slug: 'streetwear',
    imageUrl: 'https://cdn.dropzero.in/categories/streetwear.jpg',
  },
  {
    id: '11111111-1111-4111-8111-111111111103',
    name: 'Footwear',
    slug: 'footwear',
    imageUrl: 'https://cdn.dropzero.in/categories/footwear.jpg',
  },
  {
    id: '11111111-1111-4111-8111-111111111104',
    name: 'Accessories',
    slug: 'accessories',
    imageUrl: 'https://cdn.dropzero.in/categories/accessories.jpg',
  },
];

export const PRODUCTS: ProductDetail[] = [
  {
    id: '22222222-2222-4222-8222-222222222201',
    brand: 'Folex',
    title: 'Folex Submariner Gold',
    slug: 'folex-submariner-gold',
    startingPricePaise: 499900,
    images: [
      'https://cdn.dropzero.in/products/folex-submariner-1.jpg',
      'https://cdn.dropzero.in/products/folex-submariner-2.jpg',
    ],
    description:
      'Satirical parity luxury timepiece crafted with brushed 316L stainless steel, gold-tone bezel, and sapphire-coated mineral crystal.',
    category: CATEGORIES[0],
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
    id: '22222222-2222-4222-8222-222222222202',
    brand: 'NOIR',
    title: 'NOIR 520GSM Boxy Hoodie',
    slug: 'noir-520gsm-boxy-hoodie',
    startingPricePaise: 349900,
    images: [
      'https://cdn.dropzero.in/products/noir-hoodie-1.jpg',
      'https://cdn.dropzero.in/products/noir-hoodie-2.jpg',
    ],
    description:
      'Ultra-heavyweight 520GSM French terry drop-shoulder hoodie in obsidian black with tonal puff-print back crest.',
    category: CATEGORIES[1],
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
    id: '22222222-2222-4222-8222-222222222203',
    brand: 'ZeptOut',
    title: 'ZeptOut Velocity Runner V2',
    slug: 'zeptout-velocity-runner-v2',
    startingPricePaise: 699900,
    images: [
      'https://cdn.dropzero.in/products/zeptout-runner-1.jpg',
    ],
    description:
      'Sculpted carbon-look midsole with ripstop mesh upper engineered for 10-minute urban sprint aesthetics.',
    category: CATEGORIES[2],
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
    id: '22222222-2222-4222-8222-222222222204',
    brand: 'Ghumato',
    title: 'Ghumato Monogram Crossbody',
    slug: 'ghumato-monogram-crossbody',
    startingPricePaise: 249900,
    images: [
      'https://cdn.dropzero.in/products/ghumato-crossbody-1.jpg',
    ],
    description:
      'Water-resistant ballistic nylon sling with matte gunmetal hardware and quick-release magnetic Fidlock buckle.',
    category: CATEGORIES[3],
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
];

function toProductSummary(detail: ProductDetail): Product {
  return {
    id: detail.id,
    brand: detail.brand,
    title: detail.title,
    slug: detail.slug,
    startingPricePaise: detail.startingPricePaise,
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
        bannerUrl: 'https://cdn.dropzero.in/drops/drop-001.jpg',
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
            product: toProductSummary(PRODUCTS[1]),
            variant: PRODUCTS[1].variants[0],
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
        title: 'Drop 002: ZeptOut Velocity Archive',
        bannerUrl: 'https://cdn.dropzero.in/drops/drop-002.jpg',
        startsAt: new Date(now + 24 * hour).toISOString(),
        endsAt: new Date(now + 30 * hour).toISOString(),
        status: 'UPCOMING',
        items: [
          {
            product: toProductSummary(PRODUCTS[2]),
            variant: PRODUCTS[2].variants[0],
            allocation: 40,
            remaining: 40,
            perUserLimit: 1,
          },
        ],
      },
    ],
    ended: [
      {
        id: '44444444-4444-4444-8444-444444444400',
        title: 'Drop 000: Genesis Vault Edition',
        bannerUrl: 'https://cdn.dropzero.in/drops/drop-000.jpg',
        startsAt: new Date(now - 72 * hour).toISOString(),
        endsAt: new Date(now - 66 * hour).toISOString(),
        status: 'ENDED',
        items: [
          {
            product: toProductSummary(PRODUCTS[3]),
            variant: PRODUCTS[3].variants[0],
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

  const discountPaise =
    couponCode && couponCode.toUpperCase() === 'DROPZERO10'
      ? Math.round(subtotalPaise * 0.1)
      : 0;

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
    items: quotedItems,
  };
}

// Ephemeral in-memory stores for portfolio/demo usage when no DB/Redis is attached
export const otpStore = new Map<string, { code: string; expiresAt: string }>();
export const bagStore = new Map<string, BagLineItem[]>();
export const ordersStore = new Map<string, StoredOrder>();
export const idempotencyStore = new Map<string, StoredOrder>();
