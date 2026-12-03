import { useCallback, useEffect, useState } from 'react';
import {
  api,
  formatInr,
  type AddressRecord,
  type AuthUser,
  type BagResponse,
  type Category,
  type DropDetail,
  type DropSummary,
  type OrderRecord,
  type Product,
  type ProductDetail,
  type VaultStatus,
} from './api.ts';

type Tab = 'catalog' | 'drops' | 'wishlist' | 'orders' | 'vault';

function FallbackMonogram({ label, sub }: { label: string; sub: string }) {
  return (
    <div className="monogram">
      <svg width="40" height="40" viewBox="0 0 40 40" fill="none" aria-hidden="true">
        <rect x="1" y="1" width="38" height="38" stroke="#000000" strokeWidth="1.5" />
        <text
          x="50%"
          y="54%"
          textAnchor="middle"
          dominantBaseline="middle"
          fill="#000000"
          fontSize="13"
          fontWeight="700"
          fontFamily="JetBrains Mono, monospace"
        >
          {label.slice(0, 2).toUpperCase()}
        </text>
      </svg>
      <span className="mono" style={{ fontSize: 10 }}>
        {sub}
      </span>
    </div>
  );
}

function MediaImage({
  src,
  alt,
  fallbackLabel,
  fallbackSub,
}: {
  src?: string | null;
  alt: string;
  fallbackLabel: string;
  fallbackSub: string;
}) {
  const [failed, setFailed] = useState(false);

  if (!src || failed) {
    return <FallbackMonogram label={fallbackLabel} sub={fallbackSub} />;
  }

  return <img src={src} alt={alt} loading="lazy" onError={() => setFailed(true)} />;
}

function formatCountdown(targetIso: string, nowMs: number): string {
  const diff = Math.max(0, Date.parse(targetIso) - nowMs);
  const totalSec = Math.floor(diff / 1000);
  const hrs = Math.floor(totalSec / 3600);
  const mins = Math.floor((totalSec % 3600) / 60);
  const secs = totalSec % 60;
  return [hrs, mins, secs].map((n) => String(n).padStart(2, '0')).join(':');
}

export function App() {
  const [tab, setTab] = useState<Tab>('catalog');
  const [nowMs, setNowMs] = useState(() => Date.now());
  const [apiHealthy, setApiHealthy] = useState<boolean | null>(null);
  const [products, setProducts] = useState<Product[]>([]);
  const [categories, setCategories] = useState<Category[]>([]);
  const [drops, setDrops] = useState<{
    active: DropSummary[];
    upcoming: DropSummary[];
    ended: DropSummary[];
  }>({ active: [], upcoming: [], ended: [] });
  const [selectedDropId, setSelectedDropId] = useState<string>('');
  const [selectedDropDetail, setSelectedDropDetail] = useState<DropDetail | null>(null);
  const [wishlist, setWishlist] = useState<Product[]>([]);
  const [bag, setBag] = useState<BagResponse | null>(null);
  const [addresses, setAddresses] = useState<AddressRecord[]>([]);
  const [selectedAddressId, setSelectedAddressId] = useState<string>('');
  const [orders, setOrders] = useState<OrderRecord[]>(() => {
    try {
      const raw = localStorage.getItem('dropzero_orders');
      return raw ? (JSON.parse(raw) as OrderRecord[]) : [];
    } catch {
      return [];
    }
  });
  const [vault, setVault] = useState<VaultStatus | null>(null);
  const [loading, setLoading] = useState(true);

  const [searchQuery, setSearchQuery] = useState('');
  const [selectedCategory, setSelectedCategory] = useState('');
  const [sort, setSort] = useState('');

  const [selectedProduct, setSelectedProduct] = useState<ProductDetail | null>(null);
  const [selectedVariantId, setSelectedVariantId] = useState<string>('');
  const [bagOpen, setBagOpen] = useState(false);
  const [authOpen, setAuthOpen] = useState(false);
  const [showNewAddress, setShowNewAddress] = useState(false);

  const [couponInput, setCouponInput] = useState('');
  const [appliedCoupon, setAppliedCoupon] = useState('');

  const [newAddr, setNewAddr] = useState({
    name: '',
    phone: '+919876543210',
    line1: '',
    city: '',
    state: '',
    pincode: '',
  });

  const [phone, setPhone] = useState('+919876543210');
  const [otpCode, setOtpCode] = useState('123456');
  const [otpRequested, setOtpRequested] = useState(false);
  const [user, setUser] = useState<AuthUser | null>(() => {
    const raw = localStorage.getItem('dropzero_user');
    return raw ? (JSON.parse(raw) as AuthUser) : null;
  });

  const [paymentMethod, setPaymentMethod] = useState<'UPI' | 'CARD' | 'COD'>('UPI');
  const [deliveryOption, setDeliveryOption] = useState<'STANDARD' | 'EXPRESS'>('EXPRESS');
  const [busy, setBusy] = useState(false);
  const [toast, setToast] = useState<string | null>(null);

  const notify = useCallback((message: string) => {
    setToast(message);
    window.setTimeout(() => {
      setToast((curr) => (curr === message ? null : curr));
    }, 3200);
  }, []);

  useEffect(() => {
    const timer = window.setInterval(() => setNowMs(Date.now()), 1000);
    return () => window.clearInterval(timer);
  }, []);

  const refreshBag = useCallback(async () => {
    try {
      const data = await api.getBag();
      setBag(data);
    } catch {
      // ignore
    }
  }, []);

  const refreshWishlist = useCallback(async () => {
    try {
      const data = await api.getWishlist();
      setWishlist(data.items);
    } catch {
      // ignore
    }
  }, []);

  const refreshAddresses = useCallback(async () => {
    try {
      const data = await api.getAddresses();
      setAddresses(data);
      if (data.length > 0) {
        setSelectedAddressId((curr) => curr || data[0].id);
      }
    } catch {
      // ignore
    }
  }, []);

  const refreshOrders = useCallback(async () => {
    try {
      const data = await api.getOrders();
      setOrders((prev) => {
        const byId = new Map<string, OrderRecord>();
        for (const o of data.items) byId.set(o.id, o);
        for (const o of prev) if (!byId.has(o.id)) byId.set(o.id, o);
        const merged = Array.from(byId.values()).sort((a, b) =>
          b.createdAt.localeCompare(a.createdAt),
        );
        localStorage.setItem('dropzero_orders', JSON.stringify(merged));
        return merged;
      });
    } catch {
      // ignore
    }
  }, []);

  const refreshVault = useCallback(async () => {
    try {
      const data = await api.getVault();
      setVault(data);
    } catch {
      // ignore
    }
  }, []);

  const loadCatalog = useCallback(async () => {
    const data = await api.getCatalog({
      query: searchQuery || undefined,
      categoryId: selectedCategory || undefined,
      sort: sort || undefined,
    });
    setProducts(data.items);
    setCategories(data.categories);
  }, [searchQuery, selectedCategory, sort]);

  useEffect(() => {
    let active = true;
    (async () => {
      try {
        const [health, dropsData] = await Promise.all([api.getHealth(), api.getDrops()]);
        if (!active) return;
        setApiHealthy(health.status === 'ok');
        setDrops(dropsData);
        const initialDrop = dropsData.active[0] ?? dropsData.upcoming[0] ?? dropsData.ended[0];
        if (initialDrop) {
          setSelectedDropId(initialDrop.id);
          const detail = await api.getDropDetail(initialDrop.id);
          if (active) setSelectedDropDetail(detail);
        }
        await Promise.all([
          refreshBag(),
          refreshWishlist(),
          refreshAddresses(),
          refreshOrders(),
          refreshVault(),
        ]);
      } catch {
        if (active) setApiHealthy(false);
      } finally {
        if (active) setLoading(false);
      }
    })();
    return () => {
      active = false;
    };
  }, [refreshAddresses, refreshBag, refreshOrders, refreshVault, refreshWishlist]);

  useEffect(() => {
    loadCatalog().catch(() => {
      notify('Unable to load catalog');
    });
  }, [loadCatalog, notify]);

  async function selectDrop(dropId: string) {
    setSelectedDropId(dropId);
    try {
      const detail = await api.getDropDetail(dropId);
      setSelectedDropDetail(detail);
    } catch (err) {
      notify(err instanceof Error ? err.message : 'Unable to load drop');
    }
  }

  async function handleNotifyDrop(dropId: string) {
    setBusy(true);
    try {
      const res = await api.notifyDrop(dropId);
      const updated = await api.getDrops();
      setDrops(updated);
      if (selectedDropId === dropId) {
        const detail = await api.getDropDetail(dropId);
        setSelectedDropDetail(detail);
      }
      notify(res.message);
    } catch (err) {
      notify(err instanceof Error ? err.message : 'Failed to reserve drop');
    } finally {
      setBusy(false);
    }
  }

  async function openProduct(id: string) {
    try {
      const detail = await api.getProduct(id);
      setSelectedProduct(detail);
      const firstAvailable = detail.variants.find((v) => v.inStock) ?? detail.variants[0];
      setSelectedVariantId(firstAvailable?.id ?? '');
    } catch (err) {
      notify(err instanceof Error ? err.message : 'Failed to load product');
    }
  }

  async function toggleWishlist(productId: string) {
    const isSaved = wishlist.some((p) => p.id === productId);
    try {
      if (isSaved) {
        await api.removeFromWishlist(productId);
        notify('Removed from wishlist');
      } else {
        await api.addToWishlist(productId);
        notify('Saved to wishlist');
      }
      await refreshWishlist();
    } catch (err) {
      notify(err instanceof Error ? err.message : 'Wishlist update failed');
    }
  }

  async function handleAddToBag(variantId: string) {
    setBusy(true);
    try {
      await api.addToBag(variantId, 1);
      await refreshBag();
      setSelectedProduct(null);
      setBagOpen(true);
      notify('Added to bag');
    } catch (err) {
      notify(err instanceof Error ? err.message : 'Could not add item');
    } finally {
      setBusy(false);
    }
  }

  async function handleUpdateBagQty(variantId: string, nextQty: number) {
    setBusy(true);
    try {
      const updated =
        nextQty <= 0
          ? await api.removeBagItem(variantId)
          : await api.updateBagItem(variantId, nextQty);
      setBag(updated);
    } catch (err) {
      notify(err instanceof Error ? err.message : 'Could not update bag');
    } finally {
      setBusy(false);
    }
  }

  async function handleApplyCoupon() {
    if (!bag || bag.items.length === 0) return;
    setBusy(true);
    try {
      const quoted = await api.quoteBag({
        items: bag.items.map((i) => ({ variantId: i.variantId, quantity: i.quantity })),
        couponCode: couponInput.trim() || undefined,
        deliveryOption,
      });
      setBag((prev) => (prev ? { ...prev, ...quoted, items: prev.items } : quoted));
      if (quoted.appliedCoupon) {
        setAppliedCoupon(quoted.appliedCoupon);
        notify(`Promo ${quoted.appliedCoupon} applied`);
      } else {
        setAppliedCoupon('');
        notify('Invalid code — try DROPZERO10 or NOIR20');
      }
    } catch (err) {
      notify(err instanceof Error ? err.message : 'Quote failed');
    } finally {
      setBusy(false);
    }
  }

  async function handleSaveAddress() {
    setBusy(true);
    try {
      const created = await api.createAddress({ ...newAddr, isDefault: true });
      await refreshAddresses();
      setSelectedAddressId(created.id);
      setShowNewAddress(false);
      setNewAddr({
        name: '',
        phone: '+919876543210',
        line1: '',
        city: '',
        state: '',
        pincode: '',
      });
      notify('Shipping address saved');
    } catch (err) {
      notify(err instanceof Error ? err.message : 'Invalid address fields');
    } finally {
      setBusy(false);
    }
  }

  async function handleRequestOtp() {
    setBusy(true);
    try {
      await api.requestOtp(phone);
      setOtpRequested(true);
      notify('Demo OTP sent: 123456');
    } catch (err) {
      notify(err instanceof Error ? err.message : 'OTP request failed');
    } finally {
      setBusy(false);
    }
  }

  async function handleVerifyOtp() {
    setBusy(true);
    try {
      const res = await api.verifyOtp(phone, otpCode);
      localStorage.setItem('dropzero_token', res.accessToken);
      localStorage.setItem('dropzero_user', JSON.stringify(res.user));
      setUser(res.user);
      setAuthOpen(false);
      setOtpRequested(false);
      notify(`Signed in as ${res.user.phone}`);
    } catch (err) {
      notify(err instanceof Error ? err.message : 'Invalid OTP');
    } finally {
      setBusy(false);
    }
  }

  async function handleCheckout() {
    if (!bag || bag.items.length === 0) return;
    setBusy(true);
    try {
      const order = await api.createOrder({
        items: bag.items.map((i) => ({ variantId: i.variantId, quantity: i.quantity })),
        addressId: selectedAddressId || '55555555-5555-4555-8555-555555555501',
        deliveryOption,
        paymentMethod,
        couponCode: appliedCoupon || undefined,
      });
      setOrders((prev) => {
        const next = [order, ...prev.filter((o) => o.id !== order.id)];
        localStorage.setItem('dropzero_orders', JSON.stringify(next));
        return next;
      });
      setAppliedCoupon('');
      setCouponInput('');
      await Promise.all([refreshBag(), refreshOrders(), refreshVault()]);
      setBagOpen(false);
      setTab('orders');
      notify(`Order #${order.id.slice(0, 8).toUpperCase()} placed (${order.status})`);
    } catch (err) {
      notify(err instanceof Error ? err.message : 'Order creation failed');
    } finally {
      setBusy(false);
    }
  }

  const bagCount = bag?.items.reduce((acc, item) => acc + item.quantity, 0) ?? 0;
  const allDropsList = [...drops.active, ...drops.upcoming, ...drops.ended];

  return (
    <div className="shell">
      <header className="topbar">
        <div className="topbar-inner">
          <div className="brand" onClick={() => setTab('catalog')}>
            <span className="brand-mark">0</span>
            <span>DROPZERO</span>
          </div>

          <nav className="nav-links" aria-label="Primary navigation">
            <button
              className={`nav-btn ${tab === 'catalog' ? 'active' : ''}`}
              onClick={() => setTab('catalog')}
            >
              Catalog
            </button>
            <button
              className={`nav-btn ${tab === 'drops' ? 'active' : ''}`}
              onClick={() => setTab('drops')}
            >
              Drops ({drops.active.length})
            </button>
            <button
              className={`nav-btn ${tab === 'wishlist' ? 'active' : ''}`}
              onClick={() => setTab('wishlist')}
            >
              Wishlist ({wishlist.length})
            </button>
            <button
              className={`nav-btn ${tab === 'orders' ? 'active' : ''}`}
              onClick={() => setTab('orders')}
            >
              Orders ({orders.length})
            </button>
            <button
              className={`nav-btn ${tab === 'vault' ? 'active' : ''}`}
              onClick={() => setTab('vault')}
            >
              Vault
            </button>
            <a className="nav-btn" href="/docs">
              API Docs
            </a>
          </nav>

          <div className="actions">
            <span className="pill mono" title="Backend health status">
              <span className={`dot ${apiHealthy === false ? 'offline' : ''}`} />
              {apiHealthy === null ? 'SYNC' : apiHealthy ? 'API LIVE' : 'OFFLINE'}
            </span>
            <button className="btn" onClick={() => setAuthOpen(true)}>
              {user ? user.phone.slice(-4) : 'Sign In'}
            </button>
            <button className="btn btn-primary" onClick={() => setBagOpen(true)}>
              Bag ({bagCount})
            </button>
          </div>
        </div>
      </header>

      <main className="main">
        {tab === 'catalog' && (
          <>
            <section className="hero">
              <div>
                <div className="hero-eyebrow mono">NOIR LUXURY // LIMITED RELEASE PLATFORM</div>
                <h1>Minimalist drops. Engineered precision.</h1>
                <p>
                  Curated horology, heavyweight apparel, technical footwear, and carry essentials.
                  Browse categories, save to your wishlist, apply promo codes, and simulate UPI or
                  COD checkout.
                </p>
                <div className="hero-actions">
                  <button className="btn btn-primary" onClick={() => setTab('drops')}>
                    Explore Live Drops
                  </button>
                  <button className="btn" onClick={() => setTab('vault')}>
                    Open Vault ({vault ? `${vault.gemsBalance} Gems` : 'Rewards'})
                  </button>
                  <a className="btn" href="/docs">
                    OpenAPI Docs
                  </a>
                </div>
              </div>

              {drops.active[0] && (
                <div className="drop-card">
                  <div className="row" style={{ marginBottom: 10 }}>
                    <span className="badge">LIVE NOW</span>
                    <span className="mono" style={{ fontSize: 11, color: '#666666' }}>
                      ENDS IN {formatCountdown(drops.active[0].endsAt, nowMs)}
                    </span>
                  </div>
                  <h2 style={{ margin: '0 0 8px', fontSize: 18 }}>{drops.active[0].title}</h2>
                  <p style={{ margin: '0 0 14px', fontSize: 12, color: '#666666' }}>
                    {selectedDropDetail
                      ? `${selectedDropDetail.items.length} limited allocation pieces available`
                      : 'Limited release capsule'}
                  </p>
                  <div className="row">
                    <button
                      className="btn btn-primary"
                      style={{ flex: 1 }}
                      onClick={() => setTab('drops')}
                    >
                      Enter Drop
                    </button>
                    <button
                      className="btn"
                      disabled={busy}
                      onClick={() => handleNotifyDrop(drops.active[0].id)}
                    >
                      {drops.active[0].notified ? 'Reserved' : 'Reserve Access'}
                    </button>
                  </div>
                </div>
              )}
            </section>

            <section>
              <div className="section-header">
                <h2 className="section-title">Shop by Category</h2>
                {selectedCategory && (
                  <button className="btn" onClick={() => setSelectedCategory('')}>
                    Clear Filter
                  </button>
                )}
              </div>

              <div className="cat-grid">
                {categories.map((cat) => {
                  const isActive = selectedCategory === cat.id;
                  return (
                    <button
                      key={cat.id}
                      type="button"
                      className={`cat-card ${isActive ? 'active' : ''}`}
                      onClick={() => setSelectedCategory(isActive ? '' : cat.id)}
                    >
                      <div className="cat-media">
                        <MediaImage
                          src={cat.imageUrl}
                          alt={cat.name}
                          fallbackLabel={cat.name}
                          fallbackSub={cat.slug.toUpperCase()}
                        />
                      </div>
                      <div className="cat-body">
                        <div className="row">
                          <strong style={{ fontSize: 14 }}>{cat.name}</strong>
                          <span className="mono" style={{ fontSize: 11, color: '#666666' }}>
                            {cat.itemCount} ITEMS
                          </span>
                        </div>
                        <span style={{ fontSize: 12, color: '#666666', lineHeight: 1.4 }}>
                          {cat.description}
                        </span>
                        <span className="mono" style={{ fontSize: 11, color: '#000000' }}>
                          {formatInr(cat.minPricePaise)} – {formatInr(cat.maxPricePaise)}
                        </span>
                      </div>
                    </button>
                  );
                })}
              </div>
            </section>

            <section>
              <div className="section-header">
                <h2 className="section-title">Purchase Catalog ({products.length})</h2>
                <div className="filters">
                  <input
                    className="input"
                    type="search"
                    placeholder="Search brand or piece..."
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                  />
                  <select
                    className="select"
                    value={selectedCategory}
                    onChange={(e) => setSelectedCategory(e.target.value)}
                    aria-label="Category filter"
                  >
                    <option value="">All Categories</option>
                    {categories.map((cat) => (
                      <option key={cat.id} value={cat.id}>
                        {cat.name}
                      </option>
                    ))}
                  </select>
                  <select
                    className="select"
                    value={sort}
                    onChange={(e) => setSort(e.target.value)}
                    aria-label="Sort products"
                  >
                    <option value="">Featured</option>
                    <option value="PRICE_ASC">Price: Low to High</option>
                    <option value="PRICE_DESC">Price: High to Low</option>
                  </select>
                </div>
              </div>

              {loading ? (
                <p className="mono" style={{ color: '#666666' }}>
                  Loading catalog...
                </p>
              ) : products.length === 0 ? (
                <p className="mono" style={{ color: '#666666' }}>
                  No pieces matched your filter.
                </p>
              ) : (
                <div className="grid">
                  {products.map((product) => {
                    const saved = wishlist.some((w) => w.id === product.id);
                    return (
                      <article key={product.id} className="card">
                        <div className="card-media">
                          <button
                            type="button"
                            className={`icon-btn card-wishlist ${saved ? 'active' : ''}`}
                            aria-label={saved ? 'Remove from wishlist' : 'Save to wishlist'}
                            onClick={() => toggleWishlist(product.id)}
                          >
                            {saved ? '♥' : '♡'}
                          </button>
                          <MediaImage
                            src={product.images[0]}
                            alt={product.title}
                            fallbackLabel={product.brand}
                            fallbackSub={product.slug.toUpperCase()}
                          />
                        </div>
                        <div className="card-body">
                          <div className="row">
                            <span className="card-brand mono">{product.brand}</span>
                            <span className="mono" style={{ fontSize: 10, color: '#666666' }}>
                              {product.categoryName}
                            </span>
                          </div>
                          <h3 className="card-title">{product.title}</h3>
                          <div className="card-footer">
                            <span className="price mono">
                              {formatInr(product.startingPricePaise)}
                              {product.mrpPaise > product.startingPricePaise && (
                                <span className="strike">{formatInr(product.mrpPaise)}</span>
                              )}
                            </span>
                            <button className="btn" onClick={() => openProduct(product.id)}>
                              Select Size
                            </button>
                          </div>
                        </div>
                      </article>
                    );
                  })}
                </div>
              )}
            </section>
          </>
        )}

        {tab === 'drops' && (
          <section>
            <div className="section-header">
              <h2 className="section-title">Live & Upcoming Drops</h2>
            </div>

            <div className="cat-grid" style={{ marginBottom: 24 }}>
              {allDropsList.map((drop) => {
                const isSelected = selectedDropId === drop.id;
                const badgeText =
                  drop.status === 'LIVE'
                    ? 'LIVE NOW'
                    : drop.status === 'UPCOMING'
                      ? 'UPCOMING'
                      : 'ENDED';
                const timerText =
                  drop.status === 'LIVE'
                    ? `Ends in ${formatCountdown(drop.endsAt, nowMs)}`
                    : drop.status === 'UPCOMING'
                      ? `Starts in ${formatCountdown(drop.startsAt, nowMs)}`
                      : 'Closed';

                return (
                  <div
                    key={drop.id}
                    className={`cat-card ${isSelected ? 'active' : ''}`}
                    style={{ padding: 16, cursor: 'pointer' }}
                    onClick={() => selectDrop(drop.id)}
                  >
                    <div className="row" style={{ marginBottom: 10 }}>
                      <span className={`badge ${drop.status === 'ENDED' ? 'muted' : ''}`}>
                        {badgeText}
                      </span>
                      <span className="mono" style={{ fontSize: 11, color: '#666666' }}>
                        {timerText}
                      </span>
                    </div>
                    <strong style={{ fontSize: 15, marginBottom: 10 }}>{drop.title}</strong>
                    {drop.status !== 'ENDED' && (
                      <button
                        type="button"
                        className={`btn ${drop.notified ? '' : 'btn-primary'}`}
                        disabled={busy}
                        onClick={(e) => {
                          e.stopPropagation();
                          handleNotifyDrop(drop.id);
                        }}
                      >
                        {drop.notified
                          ? 'Access Reserved ✓'
                          : drop.status === 'LIVE'
                            ? 'Reserve Priority Access'
                            : 'Notify Me'}
                      </button>
                    )}
                  </div>
                );
              })}
            </div>

            {selectedDropDetail && (
              <div className="drop-card">
                <div className="row" style={{ marginBottom: 16, flexWrap: 'wrap' }}>
                  <div>
                    <span className={`badge ${selectedDropDetail.status === 'ENDED' ? 'muted' : ''}`}>
                      {selectedDropDetail.status === 'LIVE' ? 'LIVE NOW' : selectedDropDetail.status}
                    </span>
                    <h3 style={{ margin: '8px 0 0', fontSize: 20 }}>{selectedDropDetail.title}</h3>
                  </div>
                  {selectedDropDetail.status !== 'ENDED' && (
                    <button
                      className="btn btn-primary"
                      disabled={busy}
                      onClick={() => handleNotifyDrop(selectedDropDetail.id)}
                    >
                      {selectedDropDetail.notified ? 'Drop Alert Active ✓' : 'Reserve Drop Access'}
                    </button>
                  )}
                </div>

                <div className="grid">
                  {selectedDropDetail.items.map((item) => (
                    <div key={item.variant.id} className="card">
                      <div className="card-media">
                        <MediaImage
                          src={item.product.images[0]}
                          alt={item.product.title}
                          fallbackLabel={item.product.brand}
                          fallbackSub={item.product.slug.toUpperCase()}
                        />
                      </div>
                      <div className="card-body">
                        <div className="row">
                          <span className="card-brand mono">{item.product.brand}</span>
                          <span className="mono" style={{ fontSize: 11, color: '#666666' }}>
                            {item.remaining}/{item.allocation} LEFT
                          </span>
                        </div>
                        <h4 className="card-title">{item.product.title}</h4>
                        <p className="mono" style={{ margin: 0, fontSize: 12, color: '#666666' }}>
                          Size {item.variant.size} · {formatInr(item.variant.pricePaise)}
                        </p>
                        <div className="card-footer">
                          <button
                            className="btn btn-primary"
                            style={{ width: '100%' }}
                            disabled={
                              busy || !item.variant.inStock || selectedDropDetail.status === 'ENDED'
                            }
                            onClick={() => handleAddToBag(item.variant.id)}
                          >
                            {selectedDropDetail.status === 'ENDED'
                              ? 'Drop Ended'
                              : 'Simulate Purchase'}
                          </button>
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </section>
        )}

        {tab === 'wishlist' && (
          <section>
            <div className="section-header">
              <h2 className="section-title">Saved Wishlist ({wishlist.length})</h2>
              <button className="btn" onClick={() => setTab('catalog')}>
                Browse Catalog
              </button>
            </div>
            {wishlist.length === 0 ? (
              <div className="drop-card">
                <p style={{ margin: '0 0 12px', color: '#666666' }}>
                  No saved pieces yet. Tap the heart icon on any product card to save it here.
                </p>
                <button className="btn btn-primary" onClick={() => setTab('catalog')}>
                  Explore Pieces
                </button>
              </div>
            ) : (
              <div className="grid">
                {wishlist.map((product) => (
                  <article key={product.id} className="card">
                    <div className="card-media">
                      <MediaImage
                        src={product.images[0]}
                        alt={product.title}
                        fallbackLabel={product.brand}
                        fallbackSub={product.slug.toUpperCase()}
                      />
                    </div>
                    <div className="card-body">
                      <span className="card-brand mono">{product.brand}</span>
                      <h3 className="card-title">{product.title}</h3>
                      <div className="card-footer">
                        <span className="price mono">{formatInr(product.startingPricePaise)}</span>
                        <div style={{ display: 'flex', gap: 6 }}>
                          <button className="btn" onClick={() => toggleWishlist(product.id)}>
                            Remove
                          </button>
                          <button className="btn btn-primary" onClick={() => openProduct(product.id)}>
                            Buy
                          </button>
                        </div>
                      </div>
                    </div>
                  </article>
                ))}
              </div>
            )}
          </section>
        )}

        {tab === 'orders' && (
          <section>
            <div className="section-header">
              <h2 className="section-title">Orders ({orders.length})</h2>
              <button className="btn" onClick={() => refreshOrders()}>
                Refresh
              </button>
            </div>
            {orders.length === 0 ? (
              <div className="drop-card">
                <p style={{ margin: '0 0 12px', color: '#666666' }}>
                  No simulated orders yet. Add an item from the catalog to test checkout.
                </p>
                <button className="btn btn-primary" onClick={() => setTab('catalog')}>
                  Browse Catalog
                </button>
              </div>
            ) : (
              <div style={{ display: 'grid', gap: 14 }}>
                {orders.map((order) => (
                  <div key={order.id} className="drop-card">
                    <div className="row" style={{ marginBottom: 10, flexWrap: 'wrap' }}>
                      <span className="mono" style={{ fontSize: 13 }}>
                        ORDER #{order.id.slice(0, 8).toUpperCase()}
                      </span>
                      <span className="badge">{order.status}</span>
                    </div>
                    <p className="mono" style={{ margin: '0 0 10px', fontSize: 12, color: '#666666' }}>
                      {order.paymentMethod} · {order.deliveryOption} · Total{' '}
                      {formatInr(order.totalPaise)}
                    </p>
                    {order.items.map((item) => (
                      <div key={item.variantId} className="row" style={{ fontSize: 13 }}>
                        <span>
                          {item.productName} ({item.size}) × {item.quantity}
                        </span>
                        <span className="mono">{formatInr(item.pricePaise * item.quantity)}</span>
                      </div>
                    ))}
                  </div>
                ))}
              </div>
            )}
          </section>
        )}

        {tab === 'vault' && (
          <section>
            <div className="section-header">
              <h2 className="section-title">DropZero Rewards Vault</h2>
              <button className="btn" onClick={() => refreshVault()}>
                Sync Vault
              </button>
            </div>
            {vault ? (
              <>
                <div className="vault-stats">
                  <div className="stat-box">
                    <div className="stat-label mono">Membership Tier</div>
                    <div className="stat-val mono">{vault.membershipTier}</div>
                  </div>
                  <div className="stat-box">
                    <div className="stat-label mono">Vault Gems</div>
                    <div className="stat-val mono">{vault.gemsBalance}</div>
                  </div>
                  <div className="stat-box">
                    <div className="stat-label mono">Active Streak</div>
                    <div className="stat-val mono">{vault.streakDays} DAYS</div>
                  </div>
                  <div className="stat-box">
                    <div className="stat-label mono">Estimated Savings</div>
                    <div className="stat-val mono">{formatInr(vault.estimatedSavingsPaise)}</div>
                  </div>
                </div>

                <div className="grid">
                  {vault.perks.map((perk) => (
                    <div key={perk.id} className="drop-card">
                      <div className="row" style={{ marginBottom: 8 }}>
                        <span className={`badge ${perk.unlocked ? '' : 'muted'}`}>
                          {perk.unlocked ? 'UNLOCKED' : 'LOCKED'}
                        </span>
                      </div>
                      <h3 style={{ margin: '0 0 6px', fontSize: 16 }}>{perk.title}</h3>
                      <p style={{ margin: 0, fontSize: 13, color: '#666666', lineHeight: 1.5 }}>
                        {perk.description}
                      </p>
                    </div>
                  ))}
                </div>
              </>
            ) : (
              <p className="mono" style={{ color: '#666666' }}>
                Loading Vault status...
              </p>
            )}
          </section>
        )}
      </main>

      <footer className="footer">
        <div className="footer-inner">
          <span className="mono">DROPZERO // NOIR LUXURY</span>
          <div style={{ display: 'flex', gap: 16 }}>
            <a href="/docs">API Documentation</a>
            <a href="/openapi.yaml">OpenAPI YAML</a>
            <a href="/v1/health">Health JSON</a>
          </div>
        </div>
      </footer>

      {selectedProduct && (
        <div className="modal-backdrop" onClick={() => setSelectedProduct(null)}>
          <div className="modal" onClick={(e) => e.stopPropagation()}>
            <div className="row" style={{ marginBottom: 12 }}>
              <span className="card-brand mono">{selectedProduct.brand}</span>
              <button className="btn" onClick={() => setSelectedProduct(null)}>
                Close
              </button>
            </div>
            <h2 style={{ margin: '0 0 8px' }}>{selectedProduct.title}</h2>
            <p style={{ margin: '0 0 16px', color: '#666666', fontSize: 14, lineHeight: 1.5 }}>
              {selectedProduct.description}
            </p>
            <div className="mono" style={{ fontSize: 11, color: '#666666' }}>
              SELECT VARIANT
            </div>
            <div className="variants">
              {selectedProduct.variants.map((variant) => (
                <button
                  key={variant.id}
                  disabled={!variant.inStock}
                  className={`variant-chip ${selectedVariantId === variant.id ? 'selected' : ''}`}
                  onClick={() => setSelectedVariantId(variant.id)}
                >
                  {variant.size} · {formatInr(variant.pricePaise)}
                  {!variant.inStock ? ' (Sold Out)' : ''}
                </button>
              ))}
            </div>
            {(() => {
              const chosen = selectedProduct.variants.find((v) => v.id === selectedVariantId);
              if (!chosen) return null;
              return (
                <>
                  <div className="row" style={{ margin: '16px 0' }}>
                    <span className="mono" style={{ fontSize: 12, color: '#666666' }}>
                      SKU: {chosen.sku}
                    </span>
                    <span className="price mono">
                      {formatInr(chosen.pricePaise)}
                      <span className="strike">{formatInr(chosen.mrpPaise)}</span>
                    </span>
                  </div>
                  <button
                    className="btn btn-primary"
                    style={{ width: '100%' }}
                    disabled={busy || !chosen.inStock}
                    onClick={() => handleAddToBag(chosen.id)}
                  >
                    Simulate Purchase — Add to Bag
                  </button>
                </>
              );
            })()}
          </div>
        </div>
      )}

      {bagOpen && (
        <div className="drawer-backdrop" onClick={() => setBagOpen(false)}>
          <aside className="drawer" onClick={(e) => e.stopPropagation()}>
            <div className="row" style={{ marginBottom: 16 }}>
              <h2 style={{ margin: 0, fontSize: 16, letterSpacing: '0.1em', textTransform: 'uppercase' }}>
                Your Bag ({bagCount})
              </h2>
              <button className="btn" onClick={() => setBagOpen(false)}>
                Close
              </button>
            </div>

            {!bag || bag.items.length === 0 ? (
              <p style={{ color: '#666666', fontSize: 14 }}>Your bag is empty.</p>
            ) : (
              <>
                <div style={{ display: 'grid', gap: 12 }}>
                  {bag.items.map((item) => (
                    <div key={item.variantId} className="drop-card" style={{ padding: 14 }}>
                      <div className="row">
                        <strong>{item.productTitle || item.variantId}</strong>
                        <span className="mono">{formatInr(item.totalPricePaise)}</span>
                      </div>
                      <div className="mono" style={{ fontSize: 11, color: '#666666', margin: '4px 0 10px' }}>
                        {item.brand} · Size {item.size}
                      </div>
                      <div className="row">
                        <div className="qty-controls">
                          <button
                            type="button"
                            className="qty-btn"
                            disabled={busy}
                            onClick={() => handleUpdateBagQty(item.variantId, item.quantity - 1)}
                          >
                            −
                          </button>
                          <span className="qty-val mono">{item.quantity}</span>
                          <button
                            type="button"
                            className="qty-btn"
                            disabled={busy}
                            onClick={() => handleUpdateBagQty(item.variantId, item.quantity + 1)}
                          >
                            +
                          </button>
                        </div>
                        <button
                          type="button"
                          className="btn"
                          disabled={busy}
                          onClick={() => handleUpdateBagQty(item.variantId, 0)}
                        >
                          Remove
                        </button>
                      </div>
                    </div>
                  ))}
                </div>

                <div className="divider" />

                <div className="row" style={{ marginBottom: 12 }}>
                  <input
                    className="input mono"
                    style={{ flex: 1 }}
                    placeholder="Promo code (DROPZERO10)"
                    value={couponInput}
                    onChange={(e) => setCouponInput(e.target.value)}
                  />
                  <button type="button" className="btn" disabled={busy} onClick={handleApplyCoupon}>
                    Apply
                  </button>
                </div>

                <div style={{ display: 'grid', gap: 6, fontSize: 13 }}>
                  <div className="row">
                    <span style={{ color: '#666666' }}>Subtotal</span>
                    <span className="mono">{formatInr(bag.subtotalPaise)}</span>
                  </div>
                  {bag.discountPaise > 0 && (
                    <div className="row">
                      <span style={{ color: '#666666' }}>
                        Discount {appliedCoupon ? `(${appliedCoupon})` : ''}
                      </span>
                      <span className="mono">-{formatInr(bag.discountPaise)}</span>
                    </div>
                  )}
                  <div className="row">
                    <span style={{ color: '#666666' }}>Shipping</span>
                    <span className="mono">{formatInr(bag.shippingFeePaise)}</span>
                  </div>
                  <div className="row">
                    <span style={{ color: '#666666' }}>GST (18%)</span>
                    <span className="mono">{formatInr(bag.taxPaise)}</span>
                  </div>
                  <div className="row" style={{ fontWeight: 700, fontSize: 15, marginTop: 6 }}>
                    <span>Total</span>
                    <span className="mono">{formatInr(bag.totalPaise)}</span>
                  </div>
                </div>

                <div className="divider" />

                <div style={{ display: 'grid', gap: 10 }}>
                  <div className="row">
                    <label className="mono" style={{ fontSize: 11, color: '#666666' }}>
                      SHIPPING ADDRESS
                    </label>
                    <button
                      type="button"
                      className="btn"
                      style={{ padding: '4px 8px' }}
                      onClick={() => setShowNewAddress((s) => !s)}
                    >
                      {showNewAddress ? 'Cancel' : '+ Add Address'}
                    </button>
                  </div>

                  {showNewAddress ? (
                    <div className="drop-card" style={{ padding: 12, display: 'grid', gap: 8 }}>
                      <input
                        className="input"
                        placeholder="Full name"
                        value={newAddr.name}
                        onChange={(e) => setNewAddr({ ...newAddr, name: e.target.value })}
                      />
                      <input
                        className="input"
                        placeholder="Address line 1"
                        value={newAddr.line1}
                        onChange={(e) => setNewAddr({ ...newAddr, line1: e.target.value })}
                      />
                      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 8 }}>
                        <input
                          className="input"
                          placeholder="City"
                          value={newAddr.city}
                          onChange={(e) => setNewAddr({ ...newAddr, city: e.target.value })}
                        />
                        <input
                          className="input"
                          placeholder="State"
                          value={newAddr.state}
                          onChange={(e) => setNewAddr({ ...newAddr, state: e.target.value })}
                        />
                      </div>
                      <input
                        className="input mono"
                        placeholder="6-digit Pincode"
                        value={newAddr.pincode}
                        onChange={(e) => setNewAddr({ ...newAddr, pincode: e.target.value })}
                      />
                      <button
                        type="button"
                        className="btn btn-primary"
                        disabled={busy}
                        onClick={handleSaveAddress}
                      >
                        Save Address
                      </button>
                    </div>
                  ) : (
                    <select
                      className="select"
                      value={selectedAddressId}
                      onChange={(e) => setSelectedAddressId(e.target.value)}
                    >
                      {addresses.map((addr) => (
                        <option key={addr.id} value={addr.id}>
                          {addr.name} — {addr.line1}, {addr.city} ({addr.pincode})
                        </option>
                      ))}
                    </select>
                  )}

                  <label className="mono" style={{ fontSize: 11, color: '#666666' }}>
                    PAYMENT METHOD
                  </label>
                  <select
                    className="select"
                    value={paymentMethod}
                    onChange={(e) => setPaymentMethod(e.target.value as 'UPI' | 'CARD' | 'COD')}
                  >
                    <option value="UPI">UPI Instant</option>
                    <option value="CARD">Card</option>
                    <option value="COD">Cash on Delivery</option>
                  </select>

                  <label className="mono" style={{ fontSize: 11, color: '#666666' }}>
                    DELIVERY TIER
                  </label>
                  <select
                    className="select"
                    value={deliveryOption}
                    onChange={(e) => setDeliveryOption(e.target.value as 'STANDARD' | 'EXPRESS')}
                  >
                    <option value="EXPRESS">Express Dispatch</option>
                    <option value="STANDARD">Standard Dispatch</option>
                  </select>

                  <button
                    className="btn btn-primary"
                    style={{ marginTop: 8, width: '100%' }}
                    disabled={busy}
                    onClick={handleCheckout}
                  >
                    Complete Simulated Order
                  </button>
                </div>
              </>
            )}
          </aside>
        </div>
      )}

      {authOpen && (
        <div className="modal-backdrop" onClick={() => setAuthOpen(false)}>
          <div className="modal" onClick={(e) => e.stopPropagation()}>
            <div className="row" style={{ marginBottom: 14 }}>
              <h2 style={{ margin: 0, fontSize: 16, textTransform: 'uppercase', letterSpacing: '0.1em' }}>
                OTP Verification
              </h2>
              <button className="btn" onClick={() => setAuthOpen(false)}>
                Close
              </button>
            </div>
            <p style={{ margin: '0 0 14px', fontSize: 13, color: '#666666' }}>
              Enter an Indian mobile number (`+91XXXXXXXXXX`). Demo OTP is{' '}
              <span className="mono">123456</span>.
            </p>
            <div style={{ display: 'grid', gap: 10 }}>
              <input
                className="input mono"
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                placeholder="+919876543210"
              />
              {!otpRequested ? (
                <button className="btn btn-primary" disabled={busy} onClick={handleRequestOtp}>
                  Request OTP
                </button>
              ) : (
                <>
                  <input
                    className="input mono"
                    value={otpCode}
                    onChange={(e) => setOtpCode(e.target.value)}
                    placeholder="123456"
                  />
                  <button className="btn btn-primary" disabled={busy} onClick={handleVerifyOtp}>
                    Verify & Sign In
                  </button>
                </>
              )}
            </div>
          </div>
        </div>
      )}

      {toast && <div className="toast mono">{toast}</div>}
    </div>
  );
}
