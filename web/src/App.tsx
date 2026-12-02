import { useCallback, useEffect, useState } from 'react';
import {
  api,
  formatInr,
  type AuthUser,
  type BagResponse,
  type Category,
  type DropDetail,
  type DropSummary,
  type OrderRecord,
  type Product,
  type ProductDetail,
} from './api.ts';

type Tab = 'catalog' | 'drops' | 'orders';

function ProductThumb({ product }: { product: Product }) {
  const [failed, setFailed] = useState(false);

  if (failed || product.images.length === 0) {
    return (
      <div className="monogram">
        <span className="monogram-letters">{product.brand.slice(0, 2).toUpperCase()}</span>
        <span className="mono" style={{ fontSize: 11 }}>
          {product.slug.toUpperCase()}
        </span>
      </div>
    );
  }

  return (
    <img
      src={product.images[0]}
      alt={product.title}
      loading="lazy"
      onError={() => setFailed(true)}
    />
  );
}

export function App() {
  const [tab, setTab] = useState<Tab>('catalog');
  const [apiHealthy, setApiHealthy] = useState<boolean | null>(null);
  const [products, setProducts] = useState<Product[]>([]);
  const [categories, setCategories] = useState<Category[]>([]);
  const [drops, setDrops] = useState<{
    active: DropSummary[];
    upcoming: DropSummary[];
    ended: DropSummary[];
  }>({ active: [], upcoming: [], ended: [] });
  const [activeDropDetail, setActiveDropDetail] = useState<DropDetail | null>(null);
  const [bag, setBag] = useState<BagResponse | null>(null);
  const [orders, setOrders] = useState<OrderRecord[]>([]);
  const [loading, setLoading] = useState(true);

  const [searchQuery, setSearchQuery] = useState('');
  const [selectedCategory, setSelectedCategory] = useState('');
  const [sort, setSort] = useState('');

  const [selectedProduct, setSelectedProduct] = useState<ProductDetail | null>(null);
  const [selectedVariantId, setSelectedVariantId] = useState<string>('');
  const [bagOpen, setBagOpen] = useState(false);
  const [authOpen, setAuthOpen] = useState(false);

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

  const refreshBag = useCallback(async () => {
    try {
      const data = await api.getBag();
      setBag(data);
    } catch {
      // ignore initial bag errors
    }
  }, []);

  const refreshOrders = useCallback(async () => {
    try {
      const data = await api.getOrders();
      setOrders(data.items);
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
        if (dropsData.active[0]) {
          const detail = await api.getDropDetail(dropsData.active[0].id);
          if (active) setActiveDropDetail(detail);
        }
        await Promise.all([refreshBag(), refreshOrders()]);
      } catch {
        if (active) setApiHealthy(false);
      } finally {
        if (active) setLoading(false);
      }
    })();
    return () => {
      active = false;
    };
  }, [refreshBag, refreshOrders]);

  useEffect(() => {
    loadCatalog().catch(() => {
      notify('Unable to load catalog');
    });
  }, [loadCatalog, notify]);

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
        addressId: '55555555-5555-4555-8555-555555555501',
        deliveryOption,
        paymentMethod,
      });
      await refreshOrders();
      setBagOpen(false);
      setTab('orders');
      notify(`Order ${order.id.slice(0, 8)} created (${order.status})`);
    } catch (err) {
      notify(err instanceof Error ? err.message : 'Order creation failed');
    } finally {
      setBusy(false);
    }
  }

  const bagCount = bag?.items.reduce((acc, item) => acc + item.quantity, 0) ?? 0;

  return (
    <div className="shell">
      <header className="topbar">
        <div className="topbar-inner">
          <div className="brand">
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
              className={`nav-btn ${tab === 'orders' ? 'active' : ''}`}
              onClick={() => setTab('orders')}
            >
              Orders ({orders.length})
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
                <h1>Simulated drops. Zero compromises.</h1>
                <p>
                  Stark monochrome storefront wired directly to the DropZero Fastify API. Browse
                  limited releases, verify via OTP, reserve stock in your bag, and simulate UPI/COD
                  checkout.
                </p>
                <div className="hero-actions">
                  <button className="btn btn-primary" onClick={() => setTab('drops')}>
                    View Live Drops
                  </button>
                  <a className="btn" href="/docs">
                    OpenAPI Portal
                  </a>
                </div>
              </div>

              {drops.active[0] && (
                <div className="drop-card">
                  <div className="row" style={{ marginBottom: 10 }}>
                    <span className="badge">{drops.active[0].status}</span>
                    <span className="mono" style={{ fontSize: 11, color: '#9a9a9a' }}>
                      {activeDropDetail ? `${activeDropDetail.items.length} ITEMS` : 'CAPSULE'}
                    </span>
                  </div>
                  <h2 style={{ margin: '0 0 8px', fontSize: 18 }}>{drops.active[0].title}</h2>
                  <p style={{ margin: '0 0 14px', fontSize: 12, color: '#9a9a9a' }}>
                    Ends {new Date(drops.active[0].endsAt).toLocaleString()}
                  </p>
                  {activeDropDetail?.items[0] && (
                    <button
                      className="btn btn-primary"
                      style={{ width: '100%' }}
                      onClick={() => openProduct(activeDropDetail.items[0].product.id)}
                    >
                      Inspect Featured Piece
                    </button>
                  )}
                </div>
              )}
            </section>

            <section>
              <div className="section-header">
                <h2 className="section-title">Catalog ({products.length})</h2>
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
                <p className="mono" style={{ color: '#9a9a9a' }}>
                  Loading catalog...
                </p>
              ) : products.length === 0 ? (
                <p className="mono" style={{ color: '#9a9a9a' }}>
                  No pieces matched your filter.
                </p>
              ) : (
                <div className="grid">
                  {products.map((product) => (
                    <article key={product.id} className="card">
                      <div className="card-media">
                        <ProductThumb product={product} />
                      </div>
                      <div className="card-body">
                        <span className="card-brand mono">{product.brand}</span>
                        <h3 className="card-title">{product.title}</h3>
                        <div className="card-footer">
                          <span className="price mono">{formatInr(product.startingPricePaise)}</span>
                          <button className="btn" onClick={() => openProduct(product.id)}>
                            Select Size
                          </button>
                        </div>
                      </div>
                    </article>
                  ))}
                </div>
              )}
            </section>
          </>
        )}

        {tab === 'drops' && (
          <section>
            <div className="section-header">
              <h2 className="section-title">Drop Schedule</h2>
            </div>

            {activeDropDetail && (
              <div className="drop-card" style={{ marginBottom: 24 }}>
                <div className="row" style={{ marginBottom: 12 }}>
                  <span className="badge">{activeDropDetail.status}</span>
                  <span className="mono" style={{ fontSize: 12, color: '#9a9a9a' }}>
                    {activeDropDetail.id.slice(0, 8)}
                  </span>
                </div>
                <h3 style={{ margin: '0 0 16px', fontSize: 22 }}>{activeDropDetail.title}</h3>
                <div className="grid">
                  {activeDropDetail.items.map((item) => (
                    <div key={item.variant.id} className="card" style={{ padding: 16 }}>
                      <div className="row">
                        <span className="card-brand mono">{item.product.brand}</span>
                        <span className="mono" style={{ fontSize: 11, color: '#9a9a9a' }}>
                          {item.remaining}/{item.allocation} LEFT
                        </span>
                      </div>
                      <h4 style={{ margin: '8px 0 4px' }}>{item.product.title}</h4>
                      <p className="mono" style={{ margin: '0 0 12px', fontSize: 12, color: '#9a9a9a' }}>
                        Size {item.variant.size} · {formatInr(item.variant.pricePaise)}
                      </p>
                      <button
                        className="btn btn-primary"
                        disabled={busy || !item.variant.inStock}
                        onClick={() => handleAddToBag(item.variant.id)}
                      >
                        Simulate Purchase
                      </button>
                    </div>
                  ))}
                </div>
              </div>
            )}

            <div className="grid">
              {[...drops.upcoming, ...drops.ended].map((drop) => (
                <div key={drop.id} className="card" style={{ padding: 18 }}>
                  <div className="row" style={{ marginBottom: 10 }}>
                    <span className="badge muted">{drop.status}</span>
                  </div>
                  <h3 style={{ margin: '0 0 8px', fontSize: 17 }}>{drop.title}</h3>
                  <p className="mono" style={{ margin: 0, fontSize: 12, color: '#9a9a9a' }}>
                    Starts: {new Date(drop.startsAt).toLocaleString()}
                  </p>
                </div>
              ))}
            </div>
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
                <p style={{ margin: '0 0 12px', color: '#9a9a9a' }}>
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
                    <p className="mono" style={{ margin: '0 0 10px', fontSize: 12, color: '#9a9a9a' }}>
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
      </main>

      <footer className="footer">
        <div className="footer-inner">
          <span className="mono">DROPZERO // FASTIFY + REACT MONOCHROME BUILD</span>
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
            <p style={{ margin: '0 0 16px', color: '#9a9a9a', fontSize: 14, lineHeight: 1.5 }}>
              {selectedProduct.description}
            </p>
            <div className="mono" style={{ fontSize: 11, color: '#9a9a9a' }}>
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
                    <span className="mono" style={{ fontSize: 12, color: '#9a9a9a' }}>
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
              <p style={{ color: '#9a9a9a', fontSize: 14 }}>Your bag is empty.</p>
            ) : (
              <>
                <div style={{ display: 'grid', gap: 12 }}>
                  {bag.items.map((item) => (
                    <div key={item.variantId} className="drop-card" style={{ padding: 14 }}>
                      <div className="row">
                        <strong>{item.productTitle || item.variantId}</strong>
                        <span className="mono">{formatInr(item.totalPricePaise)}</span>
                      </div>
                      <div className="mono" style={{ fontSize: 11, color: '#9a9a9a', marginTop: 4 }}>
                        {item.brand} · Size {item.size} · Qty {item.quantity}
                      </div>
                    </div>
                  ))}
                </div>

                <div className="divider" />

                <div style={{ display: 'grid', gap: 6, fontSize: 13 }}>
                  <div className="row">
                    <span style={{ color: '#9a9a9a' }}>Subtotal</span>
                    <span className="mono">{formatInr(bag.subtotalPaise)}</span>
                  </div>
                  <div className="row">
                    <span style={{ color: '#9a9a9a' }}>Shipping</span>
                    <span className="mono">{formatInr(bag.shippingFeePaise)}</span>
                  </div>
                  <div className="row">
                    <span style={{ color: '#9a9a9a' }}>GST (18%)</span>
                    <span className="mono">{formatInr(bag.taxPaise)}</span>
                  </div>
                  <div className="row" style={{ fontWeight: 700, fontSize: 15, marginTop: 6 }}>
                    <span>Total</span>
                    <span className="mono">{formatInr(bag.totalPaise)}</span>
                  </div>
                </div>

                <div className="divider" />

                <div style={{ display: 'grid', gap: 10 }}>
                  <label className="mono" style={{ fontSize: 11, color: '#9a9a9a' }}>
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

                  <label className="mono" style={{ fontSize: 11, color: '#9a9a9a' }}>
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
            <p style={{ margin: '0 0 14px', fontSize: 13, color: '#9a9a9a' }}>
              Enter an Indian mobile number (`+91XXXXXXXXXX`). Demo OTP is <span className="mono">123456</span>.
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
