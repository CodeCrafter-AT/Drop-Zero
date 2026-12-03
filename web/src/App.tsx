import { useCallback, useEffect, useRef, useState } from 'react';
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
import { CommandPalette } from './components/CommandPalette.tsx';
import { CompareModal } from './components/CompareModal.tsx';
import { DigitalPassportCard, SvgBarcode } from './components/DigitalPassportCard.tsx';
import { HoldToCopButton } from './components/HoldToCopButton.tsx';
import { MagneticButton } from './components/MagneticButton.tsx';
import { ProductQuickView } from './components/ProductQuickView.tsx';
import { generatePassportSerial } from './data/editorialSpecs.ts';
import { useReducedMotion } from './hooks/useReducedMotion.ts';
import { useScrambleText } from './hooks/useScrambleText.ts';
import { getInitialAudioPreference, sfx } from './utils/sfx.ts';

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

function ScrambleTitle({ text, reducedMotion }: { text: string; reducedMotion: boolean }) {
  const [tick, setTick] = useState(0);
  const scrambled = useScrambleText(text, tick, reducedMotion);

  return (
    <span onMouseEnter={() => setTick((t) => t + 1)}>{scrambled}</span>
  );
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
  const reducedMotion = useReducedMotion();
  const bagBtnRef = useRef<HTMLButtonElement>(null);

  const [tab, setTab] = useState<Tab>('catalog');
  const [nowMs, setNowMs] = useState(() => Date.now());
  const [audioEnabled, setAudioEnabled] = useState<boolean>(() => getInitialAudioPreference());
  const [cmdOpen, setCmdOpen] = useState(false);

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
  const [lastOrderReceipt, setLastOrderReceipt] = useState<OrderRecord | null>(null);
  const [vault, setVault] = useState<VaultStatus | null>(null);
  const [loading, setLoading] = useState(true);

  const [searchQuery, setSearchQuery] = useState('');
  const [selectedCategory, setSelectedCategory] = useState('');
  const [sort, setSort] = useState('');

  const [quickViewProduct, setQuickViewProduct] = useState<ProductDetail | null>(null);
  const [quickViewRect, setQuickViewRect] = useState<DOMRect | null>(null);
  const [compareIds, setCompareIds] = useState<string[]>([]);
  const [compareOpen, setCompareOpen] = useState(false);

  const [bagOpen, setBagOpen] = useState(false);
  const [authOpen, setAuthOpen] = useState(false);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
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

  const [flyGhost, setFlyGhost] = useState<{
    src: string;
    left: number;
    top: number;
    width: number;
    height: number;
    opacity: number;
  } | null>(null);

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

  // Global Cmd+K / '/' shortcut for Command Palette
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null;
      const inInput =
        target?.tagName === 'INPUT' ||
        target?.tagName === 'TEXTAREA' ||
        target?.tagName === 'SELECT';

      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        sfx.click(audioEnabled);
        setCmdOpen((o) => !o);
      } else if (e.key === '/' && !inInput && !quickViewProduct && !cmdOpen) {
        e.preventDefault();
        sfx.click(audioEnabled);
        setCmdOpen(true);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [audioEnabled, quickViewProduct, cmdOpen]);

  const toggleAudio = () => {
    setAudioEnabled((prev) => {
      const next = !prev;
      localStorage.setItem('dropzero_audio', next ? 'on' : 'off');
      if (next) sfx.click(true);
      return next;
    });
  };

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

  async function openProduct(id: string, cardEl?: Element | null) {
    sfx.click(audioEnabled);
    setQuickViewRect(cardEl ? cardEl.getBoundingClientRect() : null);
    try {
      const detail = await api.getProduct(id);
      setQuickViewProduct(detail);
    } catch (err) {
      notify(err instanceof Error ? err.message : 'Failed to load product');
    }
  }

  async function toggleWishlist(productId: string) {
    const isSaved = wishlist.some((p) => p.id === productId);
    sfx.click(audioEnabled);
    try {
      if (isSaved) {
        await api.removeFromWishlist(productId);
        notify('Removed from wishlist');
      } else {
        await api.addToWishlist(productId);
        notify('Saved to Digital Passport Vault');
      }
      await refreshWishlist();
    } catch (err) {
      notify(err instanceof Error ? err.message : 'Wishlist update failed');
    }
  }

  function toggleCompare(productId: string) {
    sfx.click(audioEnabled);
    setCompareIds((prev) => {
      if (prev.includes(productId)) {
        return prev.filter((id) => id !== productId);
      }
      if (prev.length >= 3) {
        notify('Compare up to 3 pieces at once');
        return prev;
      }
      return [...prev, productId];
    });
  }

  function triggerFlyToBag(originRect: DOMRect | null | undefined, imgSrc: string) {
    if (reducedMotion || !originRect || !bagBtnRef.current) return;
    const dest = bagBtnRef.current.getBoundingClientRect();
    setFlyGhost({
      src: imgSrc,
      left: originRect.left,
      top: originRect.top,
      width: Math.min(120, originRect.width * 0.4),
      height: Math.min(90, originRect.height * 0.4),
      opacity: 0.95,
    });

    window.requestAnimationFrame(() => {
      window.requestAnimationFrame(() => {
        setFlyGhost({
          src: imgSrc,
          left: dest.left + dest.width / 2 - 14,
          top: dest.top + dest.height / 2 - 14,
          width: 28,
          height: 28,
          opacity: 0.15,
        });
      });
    });

    window.setTimeout(() => setFlyGhost(null), 540);
  }

  async function handleAddToBag(
    variantId: string,
    originRect?: DOMRect | null,
    imgSrc?: string,
  ) {
    setBusy(true);
    try {
      const updatedBag = await api.addToBag(variantId, 1);
      sfx.confirm(audioEnabled);
      triggerFlyToBag(originRect, imgSrc || quickViewProduct?.images[0] || '');
      setBag(updatedBag);
      setQuickViewProduct(null);
      setLastOrderReceipt(null);
      setBagOpen(true);
      notify('Added to bag');
    } catch (err) {
      sfx.thud(audioEnabled);
      notify(err instanceof Error ? err.message : 'Could not add item');
    } finally {
      setBusy(false);
    }
  }

  async function handleUpdateBagQty(variantId: string, nextQty: number) {
    sfx.click(audioEnabled);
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
    sfx.click(audioEnabled);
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
        sfx.confirm(audioEnabled);
        notify(`Promo ${quoted.appliedCoupon} stamped`);
      } else {
        setAppliedCoupon('');
        sfx.thud(audioEnabled);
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
      sfx.confirm(audioEnabled);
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
      sfx.thud(audioEnabled);
      notify(err instanceof Error ? err.message : 'Invalid address fields');
    } finally {
      setBusy(false);
    }
  }

  async function handleRequestOtp() {
    setBusy(true);
    try {
      await api.requestOtp(phone);
      sfx.confirm(audioEnabled);
      setOtpRequested(true);
      notify('Demo OTP sent: 123456');
    } catch (err) {
      sfx.thud(audioEnabled);
      notify(err instanceof Error ? err.message : 'OTP request failed');
    } finally {
      setBusy(false);
    }
  }

  async function handleVerifyOtp() {
    setBusy(true);
    try {
      const res = await api.verifyOtp(phone, otpCode);
      sfx.confirm(audioEnabled);
      localStorage.setItem('dropzero_token', res.accessToken);
      localStorage.setItem('dropzero_user', JSON.stringify(res.user));
      setUser(res.user);
      setAuthOpen(false);
      setOtpRequested(false);
      await Promise.all([refreshBag(), refreshWishlist(), refreshAddresses()]);
      notify(`Signed in as ${res.user.phone}`);
    } catch (err) {
      sfx.thud(audioEnabled);
      notify(err instanceof Error ? err.message : 'Invalid OTP');
    } finally {
      setBusy(false);
    }
  }

  async function handleLogout() {
    setBusy(true);
    try {
      await api.logout();
    } catch {
      // ignore network errors on logout
    } finally {
      localStorage.removeItem('dropzero_token');
      localStorage.removeItem('dropzero_user');
      setUser(null);
      setAuthOpen(false);
      setBusy(false);
      await Promise.all([refreshBag(), refreshWishlist(), refreshAddresses()]);
      notify('Signed out');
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
      sfx.confirm(audioEnabled);
      setOrders((prev) => {
        const next = [order, ...prev.filter((o) => o.id !== order.id)];
        localStorage.setItem('dropzero_orders', JSON.stringify(next));
        return next;
      });
      setLastOrderReceipt(order);
      setAppliedCoupon('');
      setCouponInput('');
      await Promise.all([refreshBag(), refreshOrders(), refreshVault()]);
      notify(`Demo order #${order.id.slice(0, 8).toUpperCase()} stamped`);
    } catch (err) {
      sfx.thud(audioEnabled);
      notify(err instanceof Error ? err.message : 'Order creation failed');
    } finally {
      setBusy(false);
    }
  }

  const bagCount = bag?.items.reduce((acc, item) => acc + item.quantity, 0) ?? 0;
  const allDropsList = [...drops.active, ...drops.upcoming, ...drops.ended];
  const compareProducts = products.filter((p) => compareIds.includes(p.id));

  return (
    <div className="shell">
      <div className="ticker-bar mono" aria-hidden="true">
        <div className="ticker-track">
          <span>NOIR LUXURY // OBJECTS OF DESIRE. CURATED FOR THE FEW.</span>
          <span>DEMONSTRATION STOREFRONT — SIMULATED STOCK &amp; TEST ORDERS</span>
          <span>PROMO CODES: DROPZERO10 (10% OFF) · NOIR20 (20% OFF)</span>
          <span>PRESS ⌘K OR / TO SEARCH 30 CURATED OBJECTS</span>
          <span>DEMO OTP: 123456</span>
        </div>
      </div>

      <header className="topbar">
        <div className="topbar-inner">
          <div
            className="brand"
            onClick={() => {
              sfx.click(audioEnabled);
              setTab('catalog');
            }}
          >
            <span className="brand-mark">N</span>
            <span>NOIR LUXURY</span>
          </div>

          <nav className="nav-links" aria-label="Primary navigation">
            {(['catalog', 'drops', 'wishlist', 'orders', 'vault'] as Tab[]).map((t) => (
              <button
                key={t}
                type="button"
                className={`nav-btn ${tab === t ? 'active' : ''}`}
                onClick={() => {
                  sfx.click(audioEnabled);
                  setTab(t);
                }}
              >
                {t === 'catalog' && 'Catalog'}
                {t === 'drops' && `Drops (${drops.active.length})`}
                {t === 'wishlist' && `Wishlist (${wishlist.length})`}
                {t === 'orders' && `Orders (${orders.length})`}
                {t === 'vault' && 'Vault'}
              </button>
            ))}
            <a className="nav-btn" href="/docs">
              API Docs
            </a>
          </nav>

          <div className="actions">
            <div className="topbar-desktop-controls" style={{ display: 'flex', gap: 8, alignItems: 'center' }}>
              <button
                type="button"
                className="btn mono"
                aria-label="Open command search"
                onClick={() => {
                  sfx.click(audioEnabled);
                  setCmdOpen(true);
                }}
              >
                ⌘K Search
              </button>
              <button
                type="button"
                className="btn mono"
                aria-pressed={audioEnabled}
                onClick={toggleAudio}
              >
                AUDIO: {audioEnabled ? 'ON' : 'OFF'}
              </button>
              <span className="pill mono" title="Backend health status">
                <span className={`dot ${apiHealthy === false ? 'offline' : ''}`} />
                {apiHealthy === null ? 'SYNC' : apiHealthy ? 'API LIVE' : 'OFFLINE'}
              </span>
              <button
                type="button"
                className="btn"
                onClick={() => {
                  sfx.click(audioEnabled);
                  setAuthOpen(true);
                }}
              >
                {user ? user.phone.slice(-4) : 'Sign In'}
              </button>
            </div>
            <button
              type="button"
              className="btn mobile-menu-btn"
              aria-expanded={mobileMenuOpen}
              aria-label="Toggle navigation menu"
              onClick={() => {
                sfx.click(audioEnabled);
                setMobileMenuOpen((o) => !o);
              }}
            >
              {mobileMenuOpen ? 'Close' : 'Menu'}
            </button>
            <MagneticButton
              ref={bagBtnRef}
              type="button"
              className="btn btn-primary"
              onClick={() => {
                sfx.click(audioEnabled);
                setLastOrderReceipt(null);
                setBagOpen(true);
              }}
            >
              Bag ({bagCount})
            </MagneticButton>
          </div>
        </div>

        {mobileMenuOpen && (
          <div className="mobile-drawer" role="region" aria-label="Mobile navigation">
            <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>
              {(['catalog', 'drops', 'wishlist', 'orders', 'vault'] as Tab[]).map((t) => (
                <button
                  key={`mob-${t}`}
                  type="button"
                  className={`nav-btn ${tab === t ? 'active' : ''}`}
                  onClick={() => {
                    sfx.click(audioEnabled);
                    setTab(t);
                    setMobileMenuOpen(false);
                  }}
                >
                  {t === 'catalog' && 'Catalog'}
                  {t === 'drops' && `Drops (${drops.active.length})`}
                  {t === 'wishlist' && `Wishlist (${wishlist.length})`}
                  {t === 'orders' && `Orders (${orders.length})`}
                  {t === 'vault' && 'Vault'}
                </button>
              ))}
              <a className="nav-btn" href="/docs">
                API Docs
              </a>
            </div>
            <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap', paddingTop: 6 }}>
              <button
                type="button"
                className="btn mono"
                onClick={() => {
                  setMobileMenuOpen(false);
                  setCmdOpen(true);
                }}
              >
                ⌘K Search
              </button>
              <button type="button" className="btn mono" onClick={toggleAudio}>
                AUDIO: {audioEnabled ? 'ON' : 'OFF'}
              </button>
              <button
                type="button"
                className="btn"
                onClick={() => {
                  setMobileMenuOpen(false);
                  setAuthOpen(true);
                }}
              >
                {user ? `Account (${user.phone.slice(-4)})` : 'Sign In'}
              </button>
            </div>
          </div>
        )}
      </header>

      <main className="main">
        {tab === 'catalog' && (
          <>
            <section className="hero">
              <div className="hero-left">
                <div>
                  <div className="hero-eyebrow mono">
                    NOIR LUXURY // DEMONSTRATION SHOWROOM
                  </div>
                  <h1>
                    Objects of desire.
                    <br />
                    <em>Curated for the few.</em>
                  </h1>
                  <p>
                    Six monochrome collections spanning fine scents, architectural footwear,
                    horology, carry objects, tailored wardrobe, and acoustic living. Built for
                    tactile inspection and simulated checkout.
                  </p>
                </div>
                <div className="hero-actions">
                  <MagneticButton
                    type="button"
                    className="btn btn-primary"
                    onClick={() => {
                      sfx.click(audioEnabled);
                      document.getElementById('catalogue')?.scrollIntoView({ behavior: 'smooth' });
                    }}
                  >
                    Shop Collection
                  </MagneticButton>
                  <button
                    type="button"
                    className="btn"
                    onClick={() => {
                      sfx.click(audioEnabled);
                      setTab('drops');
                    }}
                  >
                    Live Drops ({drops.active.length})
                  </button>
                  <button
                    type="button"
                    className="btn"
                    onClick={() => {
                      sfx.click(audioEnabled);
                      setTab('vault');
                    }}
                  >
                    Vault ({vault ? `${vault.gemsBalance} Gems` : 'Rewards'})
                  </button>
                </div>
              </div>

              {drops.active[0] && (
                <div className="hero-right">
                  {drops.active[0].bannerUrl && (
                    <img
                      className="hero-campaign-img"
                      src={drops.active[0].bannerUrl}
                      alt={drops.active[0].title}
                    />
                  )}
                  <div className="hero-right-overlay">
                    <div className="row" style={{ marginBottom: 8 }}>
                      <span className="badge silver">LIVE RELEASE</span>
                      <span className="mono" style={{ fontSize: 10, color: '#BFC3C7' }}>
                        DEMO ALLOCATION
                      </span>
                    </div>
                    <div className="hero-clock mono">
                      {formatCountdown(drops.active[0].endsAt, nowMs)}
                    </div>
                    <h2
                      className="serif"
                      style={{ margin: '0 0 6px', fontSize: 24, fontWeight: 400, color: '#FFFFFF' }}
                    >
                      {drops.active[0].title}
                    </h2>
                    <p style={{ margin: '0 0 16px', fontSize: 12, color: '#BFC3C7' }}>
                      {selectedDropDetail
                        ? `${selectedDropDetail.items.length} limited pieces in active capsule`
                        : 'Limited release capsule'}
                    </p>
                    <div className="row" style={{ gap: 8 }}>
                      <button
                        type="button"
                        className="btn"
                        style={{
                          background: 'transparent',
                          color: '#FFFFFF',
                          borderColor: '#BFC3C7',
                        }}
                        onClick={() => {
                          sfx.click(audioEnabled);
                          setTab('drops');
                        }}
                      >
                        Enter Drop
                      </button>
                      <HoldToCopButton
                        label="Hold to Cop"
                        doneLabel="Access Reserved ✓"
                        completed={Boolean(drops.active[0].notified)}
                        disabled={busy}
                        audioEnabled={audioEnabled}
                        onConfirm={() => handleNotifyDrop(drops.active[0].id)}
                      />
                    </div>
                  </div>
                </div>
              )}
            </section>

            <section>
              <div className="section-header">
                <div>
                  <h2 className="section-title">Collections</h2>
                  <div className="editorial-heading">Six disciplines of monochrome form</div>
                </div>
                {selectedCategory && (
                  <button
                    type="button"
                    className="btn"
                    onClick={() => {
                      sfx.click(audioEnabled);
                      setSelectedCategory('');
                    }}
                  >
                    All Collections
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
                      onClick={() => {
                        sfx.click(audioEnabled);
                        setSelectedCategory(isActive ? '' : cat.id);
                      }}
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
                          <strong style={{ fontSize: 13, textTransform: 'uppercase' }}>
                            {cat.name}
                          </strong>
                          <span className="mono" style={{ fontSize: 10, color: '#666666' }}>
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

            <section id="catalogue">
              <div className="section-header">
                <div>
                  <h2 className="section-title">
                    Featured Catalogue ({products.length}) · Demonstration Data
                  </h2>
                  <div className="editorial-heading">Curated Objects</div>
                </div>
                <div className="filters">
                  <input
                    className="input"
                    type="search"
                    placeholder="Filter brand or piece..."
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
                <div className="editorial-grid">
                  {products.map((product, index) => {
                    const saved = wishlist.some((w) => w.id === product.id);
                    const compared = compareIds.includes(product.id);
                    const isFeatured = index === 0 && products.length >= 4;
                    return (
                      <article
                        key={product.id}
                        className={`card ${isFeatured ? 'featured-span' : ''}`}
                      >
                        <div
                          className="card-media"
                          onClick={(e) => openProduct(product.id, e.currentTarget)}
                        >
                          <div className="card-top-actions">
                            <button
                              type="button"
                              className={`icon-btn ${compared ? 'active' : ''}`}
                              title="Compare side-by-side"
                              aria-label={`Compare ${product.title}`}
                              onClick={(e) => {
                                e.stopPropagation();
                                toggleCompare(product.id);
                              }}
                            >
                              ⇄
                            </button>
                            <button
                              type="button"
                              className={`icon-btn ${saved ? 'active' : ''}`}
                              aria-label={saved ? 'Remove from wishlist' : 'Save to wishlist'}
                              onClick={(e) => {
                                e.stopPropagation();
                                toggleWishlist(product.id);
                              }}
                            >
                              {saved ? '♥' : '♡'}
                            </button>
                          </div>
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
                          <h3 className="card-title">
                            <ScrambleTitle text={product.title} reducedMotion={reducedMotion} />
                          </h3>
                          <div className="card-footer">
                            <span className="price mono">
                              {formatInr(product.startingPricePaise)}
                              {product.mrpPaise > product.startingPricePaise && (
                                <span className="strike">{formatInr(product.mrpPaise)}</span>
                              )}
                            </span>
                            <button
                              type="button"
                              className="btn"
                              onClick={(e) =>
                                openProduct(product.id, e.currentTarget.closest('.card'))
                              }
                            >
                              Inspect / Size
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
              <h2 className="section-title">Live &amp; Upcoming Drops</h2>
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
                    ? `Ends ${formatCountdown(drop.endsAt, nowMs)}`
                    : drop.status === 'UPCOMING'
                      ? `Starts ${formatCountdown(drop.startsAt, nowMs)}`
                      : 'Closed';

                return (
                  <div
                    key={drop.id}
                    className={`cat-card ${isSelected ? 'active' : ''}`}
                    style={{ padding: 16 }}
                    onClick={() => {
                      sfx.click(audioEnabled);
                      selectDrop(drop.id);
                    }}
                  >
                    <div className="row" style={{ marginBottom: 10 }}>
                      <span className={`badge ${drop.status === 'ENDED' ? 'muted' : ''}`}>
                        {badgeText}
                      </span>
                      <span className="mono" style={{ fontSize: 11, color: '#666666' }}>
                        {timerText}
                      </span>
                    </div>
                    <strong style={{ fontSize: 14, marginBottom: 12 }}>{drop.title}</strong>
                    {drop.status !== 'ENDED' && (
                      <div onClick={(e) => e.stopPropagation()}>
                        <HoldToCopButton
                          label={drop.status === 'LIVE' ? 'Hold 1.5s to Reserve' : 'Hold 1.5s Notify'}
                          doneLabel="Access Reserved ✓"
                          completed={Boolean(drop.notified)}
                          disabled={busy}
                          audioEnabled={audioEnabled}
                          onConfirm={() => handleNotifyDrop(drop.id)}
                        />
                      </div>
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
                    <HoldToCopButton
                      label="Hold to Cop Access"
                      doneLabel="Drop Alert Active ✓"
                      completed={Boolean(selectedDropDetail.notified)}
                      disabled={busy}
                      audioEnabled={audioEnabled}
                      onConfirm={() => handleNotifyDrop(selectedDropDetail.id)}
                    />
                  )}
                </div>

                <div className="editorial-grid">
                  {selectedDropDetail.items.map((item) => (
                    <div key={item.variant.id} className="card">
                      <div
                        className="card-media"
                        onClick={(e) => openProduct(item.product.id, e.currentTarget)}
                      >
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
                          <span className="mono" style={{ fontSize: 10, color: '#666666' }}>
                            {item.remaining}/{item.allocation} LEFT
                          </span>
                        </div>
                        <h4 className="card-title">{item.product.title}</h4>
                        <p className="mono" style={{ margin: 0, fontSize: 12, color: '#666666' }}>
                          Size {item.variant.size} · {formatInr(item.variant.pricePaise)}
                        </p>
                        <div className="card-footer">
                          <MagneticButton
                            type="button"
                            className="btn btn-primary"
                            style={{ width: '100%' }}
                            disabled={
                              busy || !item.variant.inStock || selectedDropDetail.status === 'ENDED'
                            }
                            onClick={(e) =>
                              handleAddToBag(
                                item.variant.id,
                                e.currentTarget.closest('.card')?.getBoundingClientRect(),
                                item.product.images[0],
                              )
                            }
                          >
                            {selectedDropDetail.status === 'ENDED'
                              ? 'Drop Ended'
                              : 'Simulate Purchase'}
                          </MagneticButton>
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
              <h2 className="section-title">
                Personal Collection Passports ({wishlist.length})
              </h2>
              <button type="button" className="btn" onClick={() => setTab('catalog')}>
                Browse Catalog
              </button>
            </div>
            {wishlist.length === 0 ? (
              <div className="drop-card">
                <p style={{ margin: '0 0 12px', color: '#666666' }}>
                  No saved pieces yet. Tap the heart icon on any product card to mint a serialized
                  Digital Product Passport here.
                </p>
                <button
                  type="button"
                  className="btn btn-primary"
                  onClick={() => setTab('catalog')}
                >
                  Explore Pieces
                </button>
              </div>
            ) : (
              <div className="editorial-grid">
                {wishlist.map((product) => (
                  <DigitalPassportCard
                    key={product.id}
                    id={product.id}
                    brand={product.brand}
                    title={product.title}
                    slug={product.slug}
                    priceFormatted={formatInr(product.startingPricePaise)}
                    badgeText="SAVED PASSPORT"
                    secondaryLabel="Remove"
                    onSecondary={() => toggleWishlist(product.id)}
                    actionLabel="Inspect / Buy"
                    onAction={() => openProduct(product.id)}
                  />
                ))}
              </div>
            )}
          </section>
        )}

        {tab === 'orders' && (
          <section>
            <div className="section-header">
              <h2 className="section-title">Demo Order Passports ({orders.length})</h2>
              <button type="button" className="btn" onClick={() => refreshOrders()}>
                Refresh
              </button>
            </div>
            {orders.length === 0 ? (
              <div className="drop-card">
                <p style={{ margin: '0 0 12px', color: '#666666' }}>
                  No simulated orders yet. Add an item from the catalog to generate a thermal
                  receipt &amp; Digital Order Passport.
                </p>
                <button
                  type="button"
                  className="btn btn-primary"
                  onClick={() => setTab('catalog')}
                >
                  Browse Catalog
                </button>
              </div>
            ) : (
              <div style={{ display: 'grid', gap: 14 }}>
                {orders.map((order) => {
                  const serial = generatePassportSerial(order.id);
                  return (
                    <div key={order.id} className="drop-card">
                      <div className="row" style={{ marginBottom: 10, flexWrap: 'wrap' }}>
                        <span className="mono" style={{ fontSize: 13, fontWeight: 700 }}>
                          {serial} · ORDER #{order.id.slice(0, 8).toUpperCase()}
                        </span>
                        <span className="badge">{order.status} · SANDBOX</span>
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
                      <div className="divider" />
                      <SvgBarcode code={serial} />
                    </div>
                  );
                })}
              </div>
            )}
          </section>
        )}

        {tab === 'vault' && (
          <section>
            <div className="section-header">
              <h2 className="section-title">DropZero Rewards Vault &amp; Passports</h2>
              <button type="button" className="btn" onClick={() => refreshVault()}>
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

                <div className="cat-grid" style={{ marginBottom: 24 }}>
                  {vault.perks.map((perk) => (
                    <div key={perk.id} className="cat-card" style={{ padding: 18 }}>
                      <div className="row" style={{ marginBottom: 8 }}>
                        <span className={`badge ${perk.unlocked ? '' : 'muted'}`}>
                          {perk.unlocked ? 'UNLOCKED' : 'LOCKED'}
                        </span>
                      </div>
                      <h3 style={{ margin: '0 0 6px', fontSize: 15 }}>{perk.title}</h3>
                      <p style={{ margin: 0, fontSize: 12, color: '#666666', lineHeight: 1.5 }}>
                        {perk.description}
                      </p>
                    </div>
                  ))}
                </div>

                {orders.length > 0 && (
                  <>
                    <div className="section-header">
                      <h3 className="section-title">Claimed Order Passports</h3>
                    </div>
                    <div className="editorial-grid">
                      {orders.flatMap((o) =>
                        o.items.map((item) => (
                          <DigitalPassportCard
                            key={`${o.id}-${item.variantId}`}
                            id={o.id}
                            brand="DROPZERO VAULT"
                            title={`${item.productName} (${item.size})`}
                            slug={item.productName.toLowerCase().replace(/\s+/g, '-')}
                            priceFormatted={formatInr(item.pricePaise)}
                            badgeText="CLAIMED DEMO"
                          />
                        )),
                      )}
                    </div>
                  </>
                )}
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
          <span className="mono">
            DROPZERO // SWISS-EDITORIAL ARCHIVE · SANDBOX DEMO (NO REAL PAYMENTS)
          </span>
          <div style={{ display: 'flex', gap: 16 }}>
            <a href="/docs">API Documentation</a>
            <a href="/openapi.yaml">OpenAPI YAML</a>
            <a href="/v1/health">Health JSON</a>
          </div>
        </div>
      </footer>

      {compareIds.length > 0 && (
        <div className="compare-bar mono">
          <span>COMPARE QUEUE ({compareIds.length}/3)</span>
          {compareIds.length >= 2 && (
            <button
              type="button"
              className="btn"
              onClick={() => {
                sfx.click(audioEnabled);
                setCompareOpen(true);
              }}
            >
              Open Matrix
            </button>
          )}
          <button
            type="button"
            className="btn"
            onClick={() => {
              sfx.click(audioEnabled);
              setCompareIds([]);
            }}
          >
            Clear
          </button>
        </div>
      )}

      <CommandPalette
        open={cmdOpen}
        onClose={() => setCmdOpen(false)}
        products={products}
        categories={categories}
        drops={allDropsList}
        onSelectProduct={(p) => openProduct(p.id)}
        onSelectCategory={(catId) => {
          setTab('catalog');
          setSelectedCategory(catId);
        }}
        onSelectDrop={(dropId) => {
          setTab('drops');
          void selectDrop(dropId);
        }}
      />

      <ProductQuickView
        product={quickViewProduct}
        sourceRect={quickViewRect}
        allProducts={products}
        audioEnabled={audioEnabled}
        busy={busy}
        isWishlisted={
          quickViewProduct ? wishlist.some((w) => w.id === quickViewProduct.id) : false
        }
        onClose={() => setQuickViewProduct(null)}
        onNavigateProduct={(id) => void openProduct(id)}
        onToggleWishlist={(id) => void toggleWishlist(id)}
        onAddToBag={(variantId, rect) => void handleAddToBag(variantId, rect)}
      />

      <CompareModal
        open={compareOpen}
        products={compareProducts}
        onClose={() => setCompareOpen(false)}
        onRemove={(id) => setCompareIds((prev) => prev.filter((x) => x !== id))}
        onInspect={(id) => void openProduct(id)}
      />

      {bagOpen && (
        <div
          className="drawer-backdrop"
          role="dialog"
          aria-modal="true"
          aria-label="Shopping bag"
          onClick={() => setBagOpen(false)}
          onKeyDown={(e) => {
            if (e.key === 'Escape') setBagOpen(false);
          }}
        >
          <aside className="drawer" onClick={(e) => e.stopPropagation()}>
            <div className="row" style={{ marginBottom: 14 }}>
              <h2
                className="mono"
                style={{ margin: 0, fontSize: 14, letterSpacing: '0.12em', textTransform: 'uppercase' }}
              >
                {lastOrderReceipt ? 'DEMO ORDER RECEIPT' : `THERMAL BAG (${bagCount})`}
              </h2>
              <button
                type="button"
                className="btn"
                onClick={() => {
                  sfx.click(audioEnabled);
                  setBagOpen(false);
                }}
              >
                Close
              </button>
            </div>

            {lastOrderReceipt ? (
              <div className="receipt-box">
                <div className="receipt-header">
                  <div className="mono" style={{ fontWeight: 700, fontSize: 15 }}>
                    DROPZERO // BOUTIQUE RECEIPT
                  </div>
                  <div className="mono" style={{ fontSize: 11, color: '#666666', marginTop: 4 }}>
                    SANDBOX DEMO ORDER · NOT A FINANCIAL TRANSACTION
                  </div>
                </div>
                <div style={{ display: 'grid', gap: 6, fontSize: 12 }} className="mono">
                  <div className="row">
                    <span>ORDER ID</span>
                    <span>#{lastOrderReceipt.id.slice(0, 8).toUpperCase()}</span>
                  </div>
                  <div className="row">
                    <span>PASSPORT</span>
                    <span>{generatePassportSerial(lastOrderReceipt.id)}</span>
                  </div>
                  <div className="row">
                    <span>STATUS</span>
                    <span>{lastOrderReceipt.status}</span>
                  </div>
                  <div className="divider" />
                  {lastOrderReceipt.items.map((item) => (
                    <div key={item.variantId} className="row">
                      <span>
                        {item.productName} ({item.size}) ×{item.quantity}
                      </span>
                      <span>{formatInr(item.pricePaise * item.quantity)}</span>
                    </div>
                  ))}
                  <div className="divider" />
                  <div className="row" style={{ fontWeight: 700, fontSize: 14 }}>
                    <span>TOTAL PAID (DEMO)</span>
                    <span>{formatInr(lastOrderReceipt.totalPaise)}</span>
                  </div>
                </div>
                <div style={{ marginTop: 14, textAlign: 'center' }}>
                  <SvgBarcode code={generatePassportSerial(lastOrderReceipt.id)} />
                </div>
                <button
                  type="button"
                  className="btn btn-primary"
                  style={{ width: '100%', marginTop: 14 }}
                  onClick={() => {
                    setBagOpen(false);
                    setTab('orders');
                  }}
                >
                  View in Orders &amp; Vault
                </button>
              </div>
            ) : !bag || bag.items.length === 0 ? (
              <p style={{ color: '#666666', fontSize: 13 }}>Your thermal bag is empty.</p>
            ) : (
              <div className="receipt-box">
                <div className="receipt-header">
                  <div className="mono" style={{ fontWeight: 700, fontSize: 13 }}>
                    DROPZERO // SANDBOX CHECKOUT
                  </div>
                  <div className="mono" style={{ fontSize: 10, color: '#666666', marginTop: 3 }}>
                    DEMO MODE · SIMULATED STOCK &amp; OTP 123456
                  </div>
                </div>

                <div style={{ display: 'grid', gap: 10 }}>
                  {bag.items.map((item) => (
                    <div
                      key={item.variantId}
                      style={{
                        borderBottom: '1px dashed #d4d4d4',
                        paddingBottom: 10,
                      }}
                    >
                      <div className="row">
                        <strong style={{ fontSize: 13 }}>{item.productTitle || item.variantId}</strong>
                        <span className="mono" style={{ fontSize: 12 }}>
                          {formatInr(item.totalPricePaise)}
                        </span>
                      </div>
                      <div className="mono" style={{ fontSize: 11, color: '#666666', margin: '4px 0 8px' }}>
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

                <div className="row" style={{ margin: '12px 0' }}>
                  <input
                    className="input mono"
                    style={{ flex: 1 }}
                    placeholder="Promo (DROPZERO10)"
                    value={couponInput}
                    onChange={(e) => setCouponInput(e.target.value)}
                  />
                  <button type="button" className="btn" disabled={busy} onClick={handleApplyCoupon}>
                    Apply
                  </button>
                </div>

                <div style={{ display: 'grid', gap: 6, fontSize: 12 }} className="mono">
                  <div className="row">
                    <span style={{ color: '#666666' }}>SUBTOTAL</span>
                    <span>{formatInr(bag.subtotalPaise)}</span>
                  </div>
                  {bag.discountPaise > 0 && (
                    <div className="row">
                      <span className="promo-stamp">PROMO {appliedCoupon}</span>
                      <span>-{formatInr(bag.discountPaise)}</span>
                    </div>
                  )}
                  <div className="row">
                    <span style={{ color: '#666666' }}>SHIPPING</span>
                    <span>{formatInr(bag.shippingFeePaise)}</span>
                  </div>
                  <div className="row">
                    <span style={{ color: '#666666' }}>GST (18%)</span>
                    <span>{formatInr(bag.taxPaise)}</span>
                  </div>
                  <div className="row" style={{ fontWeight: 700, fontSize: 14, marginTop: 4 }}>
                    <span>TOTAL</span>
                    <span>{formatInr(bag.totalPaise)}</span>
                  </div>
                </div>

                <div className="divider" />

                <div style={{ display: 'grid', gap: 8 }}>
                  <div className="row">
                    <label className="mono" style={{ fontSize: 10, color: '#666666' }}>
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

                  <label className="mono" style={{ fontSize: 10, color: '#666666' }}>
                    PAYMENT METHOD (DEMO)
                  </label>
                  <select
                    className="select"
                    value={paymentMethod}
                    onChange={(e) => setPaymentMethod(e.target.value as 'UPI' | 'CARD' | 'COD')}
                  >
                    <option value="UPI">UPI Instant (Demo)</option>
                    <option value="CARD">Card (Demo)</option>
                    <option value="COD">Cash on Delivery (Demo)</option>
                  </select>

                  <label className="mono" style={{ fontSize: 10, color: '#666666' }}>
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

                  <MagneticButton
                    type="button"
                    className="btn btn-primary"
                    style={{ marginTop: 6, width: '100%', padding: '12px 14px' }}
                    disabled={busy}
                    onClick={handleCheckout}
                  >
                    Complete Simulated Order
                  </MagneticButton>
                </div>
              </div>
            )}
          </aside>
        </div>
      )}

      {authOpen && (
        <div
          className="modal-backdrop"
          role="dialog"
          aria-modal="true"
          aria-label="Sandbox OTP Verification"
          onClick={() => setAuthOpen(false)}
          onKeyDown={(e) => {
            if (e.key === 'Escape') setAuthOpen(false);
          }}
        >
          <div className="modal" onClick={(e) => e.stopPropagation()}>
            <div className="row" style={{ marginBottom: 14 }}>
              <h2
                className="mono"
                style={{ margin: 0, fontSize: 14, textTransform: 'uppercase', letterSpacing: '0.12em' }}
              >
                {user ? 'Member Account' : 'Sandbox OTP Verification'}
              </h2>
              <button type="button" className="btn" onClick={() => setAuthOpen(false)}>
                Close
              </button>
            </div>
            {user ? (
              <div style={{ display: 'grid', gap: 12 }}>
                <p style={{ margin: 0, fontSize: 13, color: '#666666' }}>
                  Signed in as <strong style={{ color: '#000000' }}>{user.phone}</strong> (Sandbox
                  Demo Session).
                </p>
                <button
                  type="button"
                  className="btn btn-primary"
                  disabled={busy}
                  onClick={handleLogout}
                >
                  Sign Out &amp; Invalidate Session
                </button>
              </div>
            ) : (
              <>
                <p style={{ margin: '0 0 14px', fontSize: 13, color: '#666666' }}>
                  Enter an Indian mobile number (+91XXXXXXXXXX). Demo OTP is{' '}
                  <span className="mono">123456</span> (no real SMS sent).
                </p>
                <div style={{ display: 'grid', gap: 10 }}>
                  <input
                    className="input mono"
                    value={phone}
                    onChange={(e) => setPhone(e.target.value)}
                    placeholder="+919876543210"
                  />
                  {!otpRequested ? (
                    <button
                      type="button"
                      className="btn btn-primary"
                      disabled={busy}
                      onClick={handleRequestOtp}
                    >
                      Request Demo OTP
                    </button>
                  ) : (
                    <>
                      <input
                        className="input mono"
                        value={otpCode}
                        onChange={(e) => setOtpCode(e.target.value)}
                        placeholder="123456"
                      />
                      <button
                        type="button"
                        className="btn btn-primary"
                        disabled={busy}
                        onClick={handleVerifyOtp}
                      >
                        Verify &amp; Sign In
                      </button>
                    </>
                  )}
                </div>
              </>
            )}
          </div>
        </div>
      )}

      {flyGhost && (
        <div
          className="fly-ghost"
          style={{
            left: flyGhost.left,
            top: flyGhost.top,
            width: flyGhost.width,
            height: flyGhost.height,
            opacity: flyGhost.opacity,
          }}
        >
          {flyGhost.src ? (
            <img
              src={flyGhost.src}
              alt=""
              style={{ width: '100%', height: '100%', objectFit: 'cover' }}
            />
          ) : null}
        </div>
      )}

      {toast && <div className="toast mono">{toast}</div>}
    </div>
  );
}
