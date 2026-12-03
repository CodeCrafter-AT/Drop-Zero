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

export interface DropSummary {
  id: string;
  title: string;
  bannerUrl: string | null;
  startsAt: string;
  endsAt: string;
  status: 'UPCOMING' | 'LIVE' | 'ENDED';
  notified?: boolean;
}

export interface DropDetail extends DropSummary {
  items: Array<{
    product: Product;
    variant: ProductVariant;
    allocation: number;
    remaining: number;
    perUserLimit: number;
  }>;
}

export interface BagItem {
  variantId: string;
  quantity: number;
  unitPricePaise: number;
  totalPricePaise: number;
  available: boolean;
  productTitle?: string | null;
  brand?: string | null;
  size?: string | null;
  sku?: string | null;
  imageUrl?: string | null;
}

export interface BagResponse {
  subtotalPaise: number;
  discountPaise: number;
  shippingFeePaise: number;
  taxPaise: number;
  totalPaise: number;
  appliedCoupon?: string | null;
  items: BagItem[];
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

export interface OrderRecord {
  id: string;
  status: string;
  totalPaise: number;
  paymentMethod: 'UPI' | 'CARD' | 'COD';
  deliveryOption: 'STANDARD' | 'EXPRESS';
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
    status: string;
    at: string;
    note: string | null;
  }>;
}

export interface VaultStatus {
  streakDays: number;
  gemsBalance: number;
  membershipTier: 'MEMBER' | 'SILVER' | 'GOLD';
  estimatedSavingsPaise: number;
  perks: Array<{
    id: string;
    title: string;
    description: string;
    unlocked: boolean;
  }>;
}

export interface AuthUser {
  id: string;
  phone: string;
  phoneVerified: boolean;
  name: string | null;
}

const API_BASE = (import.meta.env.VITE_API_URL ?? '').replace(/\/$/, '');
const SESSION_STORAGE_KEY = 'dropzero_session_id';

export function getSessionId(): string {
  let id = localStorage.getItem(SESSION_STORAGE_KEY);
  if (!id) {
    id = crypto.randomUUID();
    localStorage.setItem(SESSION_STORAGE_KEY, id);
  }
  return id;
}

async function request<T>(path: string, init: RequestInit = {}): Promise<T> {
  const headers = new Headers(init.headers);
  headers.set('x-session-id', getSessionId());
  const token = localStorage.getItem('dropzero_token');
  if (token && !headers.has('authorization')) {
    headers.set('authorization', `Bearer ${token}`);
  }
  if (init.body && !headers.has('content-type')) {
    headers.set('content-type', 'application/json');
  }

  const res = await fetch(`${API_BASE}${path}`, {
    ...init,
    headers,
  });

  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    throw new Error(data.message || `Request failed (${res.status})`);
  }
  return data as T;
}

export function formatInr(paise: number): string {
  return new Intl.NumberFormat('en-IN', {
    style: 'currency',
    currency: 'INR',
    maximumFractionDigits: 0,
  }).format(paise / 100);
}

export const api = {
  getHealth: () => request<{ status: string; timestamp: string }>('/v1/health'),
  getCatalog: (params?: { query?: string; categoryId?: string; sort?: string }) => {
    const qs = new URLSearchParams();
    qs.set('limit', '50');
    if (params?.query) qs.set('query', params.query);
    if (params?.categoryId) qs.set('categoryId', params.categoryId);
    if (params?.sort) qs.set('sort', params.sort);
    const suffix = `?${qs.toString()}`;
    return request<{ items: Product[]; categories: Category[]; hasMore: boolean }>(
      `/v1/catalog${suffix}`,
    );
  },
  getProduct: (id: string) => request<ProductDetail>(`/v1/products/${id}`),
  getDrops: () =>
    request<{ active: DropSummary[]; upcoming: DropSummary[]; ended: DropSummary[] }>('/v1/drops'),
  getDropDetail: (id: string) => request<DropDetail>(`/v1/drops/${id}`),
  notifyDrop: (id: string) =>
    request<{ dropId: string; subscribed: boolean; message: string }>(`/v1/drops/${id}/notify`, {
      method: 'POST',
    }),
  getWishlist: () => request<{ items: Product[] }>('/v1/wishlist'),
  addToWishlist: (productId: string) =>
    request<{ success: boolean }>(`/v1/wishlist/${productId}`, { method: 'POST' }),
  removeFromWishlist: (productId: string) =>
    request<{ success: boolean }>(`/v1/wishlist/${productId}`, { method: 'DELETE' }),
  requestOtp: (phone: string) =>
    request<{ message: string; expiresAt: string; resendCooldownSeconds: number }>(
      '/v1/auth/otp/request',
      { method: 'POST', body: JSON.stringify({ phone }) },
    ),
  verifyOtp: (phone: string, code: string) =>
    request<{ accessToken: string; refreshToken: string; user: AuthUser }>(
      '/v1/auth/otp/verify',
      { method: 'POST', body: JSON.stringify({ phone, code }) },
    ),
  logout: () => request<{ success: boolean }>('/v1/auth/logout', { method: 'POST' }),
  getBag: () => request<BagResponse>('/v1/bag'),
  addToBag: (variantId: string, quantity = 1) =>
    request<BagResponse>('/v1/bag/items', {
      method: 'POST',
      body: JSON.stringify({ variantId, quantity }),
    }),
  updateBagItem: (variantId: string, quantity: number) =>
    request<BagResponse>(`/v1/bag/items/${variantId}`, {
      method: 'PATCH',
      body: JSON.stringify({ quantity }),
    }),
  removeBagItem: (variantId: string) =>
    request<BagResponse>(`/v1/bag/items/${variantId}`, {
      method: 'DELETE',
    }),
  quoteBag: (payload: {
    items: Array<{ variantId: string; quantity: number }>;
    couponCode?: string;
    deliveryOption?: 'STANDARD' | 'EXPRESS';
  }) =>
    request<BagResponse>('/v1/bag/quote', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),
  getAddresses: () => request<AddressRecord[]>('/v1/addresses'),
  createAddress: (payload: {
    name: string;
    phone: string;
    line1: string;
    line2?: string;
    city: string;
    state: string;
    pincode: string;
    isDefault?: boolean;
  }) =>
    request<AddressRecord>('/v1/addresses', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),
  createOrder: (payload: {
    items: Array<{ variantId: string; quantity: number }>;
    addressId: string;
    deliveryOption: 'STANDARD' | 'EXPRESS';
    paymentMethod: 'UPI' | 'CARD' | 'COD';
    couponCode?: string;
  }) =>
    request<OrderRecord>('/v1/orders', {
      method: 'POST',
      headers: { 'idempotency-key': crypto.randomUUID() },
      body: JSON.stringify(payload),
    }),
  getOrders: () => request<{ items: OrderRecord[] }>('/v1/orders'),
  getVault: () => request<VaultStatus>('/v1/vault'),
};
