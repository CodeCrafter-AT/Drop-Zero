import { useEffect, useMemo, useRef, useState } from 'react';
import { formatInr, type Product, type ProductDetail } from '../api.ts';
import { getEditorialSpec } from '../data/editorialSpecs.ts';
import { useReducedMotion } from '../hooks/useReducedMotion.ts';
import { sfx } from '../utils/sfx.ts';
import { MagneticButton } from './MagneticButton.tsx';

interface ProductQuickViewProps {
  product: ProductDetail | null;
  sourceRect: DOMRect | null;
  allProducts: Product[];
  audioEnabled: boolean;
  busy: boolean;
  isWishlisted: boolean;
  onClose: () => void;
  onNavigateProduct: (productId: string) => void;
  onToggleWishlist: (productId: string) => void;
  onAddToBag: (variantId: string, originRect?: DOMRect | null) => void;
}

export function ProductQuickView({
  product,
  sourceRect,
  allProducts,
  audioEnabled,
  busy,
  isWishlisted,
  onClose,
  onNavigateProduct,
  onToggleWishlist,
  onAddToBag,
}: ProductQuickViewProps) {
  const modalRef = useRef<HTMLDivElement>(null);
  const mediaRef = useRef<HTMLDivElement>(null);
  const reducedMotion = useReducedMotion();

  const [selectedVariantId, setSelectedVariantId] = useState('');
  const [sizeError, setSizeError] = useState<string | null>(null);
  const [angleIndex, setAngleIndex] = useState(0);
  const [loupeEnabled, setLoupeEnabled] = useState(false);
  const [loupePos, setLoupePos] = useState<{ x: number; y: number; active: boolean }>({
    x: 50,
    y: 50,
    active: false,
  });
  const [activeHotspotId, setActiveHotspotId] = useState<string | null>(null);
  const [dragStartX, setDragStartX] = useState<number | null>(null);
  const [rotationDeg, setRotationDeg] = useState(0);
  const [touchStartX, setTouchStartX] = useState<number | null>(null);
  const [flipStyle, setFlipStyle] = useState<string>('none');

  const spec = useMemo(
    () => (product ? getEditorialSpec(product.slug, product.categoryName) : null),
    [product],
  );
  const gallery = useMemo(() => {
    if (!product || !spec) return [];
    const merged = [...product.images, ...spec.angles];
    return Array.from(new Set(merged));
  }, [product, spec]);

  useEffect(() => {
    if (!product) return;
    const firstAvailable = product.variants.find((v) => v.inStock) ?? product.variants[0];
    setSelectedVariantId(firstAvailable?.id ?? '');
    setSizeError(null);
    setAngleIndex(0);
    setRotationDeg(0);
    setActiveHotspotId(spec?.hotspots[0]?.id ?? null);
  }, [product, spec]);

  // Shared-element FLIP entry from clicked card rect
  useEffect(() => {
    if (!product || !modalRef.current || !sourceRect || reducedMotion) {
      setFlipStyle('none');
      return;
    }
    const target = modalRef.current.getBoundingClientRect();
    const dx = sourceRect.left - target.left;
    const dy = sourceRect.top - target.top;
    const sx = Math.max(0.25, sourceRect.width / Math.max(1, target.width));
    const sy = Math.max(0.25, sourceRect.height / Math.max(1, target.height));

    setFlipStyle(`translate3d(${dx}px, ${dy}px, 0) scale(${sx}, ${sy})`);
    const raf = window.requestAnimationFrame(() => {
      window.requestAnimationFrame(() => {
        setFlipStyle('translate3d(0, 0, 0) scale(1, 1)');
      });
    });
    return () => window.cancelAnimationFrame(raf);
  }, [product, sourceRect, reducedMotion]);

  // Keyboard navigation + focus trap
  useEffect(() => {
    if (!product) return;
    const prevFocus = document.activeElement as HTMLElement | null;
    modalRef.current?.focus();

    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.preventDefault();
        sfx.click(audioEnabled);
        onClose();
        return;
      }

      if (e.key === 'ArrowRight' || e.key === 'ArrowLeft') {
        if (allProducts.length <= 1) return;
        const idx = allProducts.findIndex((p) => p.id === product.id);
        if (idx < 0) return;
        const delta = e.key === 'ArrowRight' ? 1 : -1;
        const next = allProducts[(idx + delta + allProducts.length) % allProducts.length];
        sfx.click(audioEnabled);
        onNavigateProduct(next.id);
        return;
      }

      if (e.key === 'Tab' && modalRef.current) {
        const focusables = modalRef.current.querySelectorAll<HTMLElement>(
          'button:not([disabled]), [href], input:not([disabled]), select:not([disabled]), [tabindex]:not([tabindex="-1"])',
        );
        if (focusables.length === 0) return;
        const first = focusables[0];
        const last = focusables[focusables.length - 1];
        if (e.shiftKey && document.activeElement === first) {
          e.preventDefault();
          last.focus();
        } else if (!e.shiftKey && document.activeElement === last) {
          e.preventDefault();
          first.focus();
        }
      }
    };

    window.addEventListener('keydown', onKeyDown);
    return () => {
      window.removeEventListener('keydown', onKeyDown);
      prevFocus?.focus?.();
    };
  }, [product, allProducts, audioEnabled, onClose, onNavigateProduct]);

  if (!product || !spec) return null;

  const currentImage = gallery[angleIndex % Math.max(1, gallery.length)] ?? '';
  const chosenVariant = product.variants.find((v) => v.id === selectedVariantId);
  const currentHotspot = spec.hotspots.find((h) => h.id === activeHotspotId) ?? null;
  const currentIdx = allProducts.findIndex((p) => p.id === product.id);

  function handlePointerDownMedia(clientX: number) {
    if (loupeEnabled) return;
    setDragStartX(clientX);
  }

  function handlePointerMoveMedia(clientX: number, clientY: number) {
    if (loupeEnabled && mediaRef.current) {
      const rect = mediaRef.current.getBoundingClientRect();
      const x = Math.min(100, Math.max(0, ((clientX - rect.left) / rect.width) * 100));
      const y = Math.min(100, Math.max(0, ((clientY - rect.top) / rect.height) * 100));
      setLoupePos({ x, y, active: true });
      return;
    }

    if (dragStartX !== null && gallery.length > 1) {
      const delta = clientX - dragStartX;
      if (Math.abs(delta) >= 34) {
        const step = delta > 0 ? 1 : -1;
        setAngleIndex((prev) => (prev + step + gallery.length) % gallery.length);
        setRotationDeg((prev) => (prev + step * Math.round(360 / gallery.length) + 360) % 360);
        setDragStartX(clientX);
        sfx.tick(audioEnabled);
      }
    }
  }

  function handleAddClick() {
    if (!chosenVariant) {
      setSizeError('Please select an available size before adding to bag.');
      sfx.thud(audioEnabled);
      return;
    }
    if (!chosenVariant.inStock) {
      setSizeError('Selected variant is out of stock.');
      sfx.thud(audioEnabled);
      return;
    }
    setSizeError(null);
    onAddToBag(chosenVariant.id, mediaRef.current?.getBoundingClientRect() ?? null);
  }

  return (
    <div
      className="modal-backdrop"
      role="dialog"
      aria-modal="true"
      aria-label={`Product quick view: ${product.title}`}
      onClick={() => {
        sfx.click(audioEnabled);
        onClose();
      }}
    >
      <div
        ref={modalRef}
        tabIndex={-1}
        className="quickview-modal"
        style={{
          transform: flipStyle,
          transition: reducedMotion
            ? 'none'
            : 'transform 0.34s cubic-bezier(0.22, 1, 0.36, 1)',
        }}
        onClick={(e) => e.stopPropagation()}
        onTouchStart={(e) => setTouchStartX(e.touches[0]?.clientX ?? null)}
        onTouchEnd={(e) => {
          if (touchStartX === null || allProducts.length <= 1) return;
          const endX = e.changedTouches[0]?.clientX ?? touchStartX;
          const diff = endX - touchStartX;
          if (Math.abs(diff) > 70 && !loupeEnabled) {
            const delta = diff < 0 ? 1 : -1;
            const next =
              allProducts[(currentIdx + delta + allProducts.length) % allProducts.length];
            onNavigateProduct(next.id);
          }
          setTouchStartX(null);
        }}
      >
        <div className="qv-topbar">
          <div className="row" style={{ gap: 8 }}>
            <span className="mono qv-index">
              ARCHIVE {String(Math.max(0, currentIdx) + 1).padStart(2, '0')}/
              {String(allProducts.length).padStart(2, '0')}
            </span>
            <span className="badge muted">{product.categoryName}</span>
          </div>
          <div className="row" style={{ gap: 6 }}>
            {allProducts.length > 1 && (
              <>
                <button
                  type="button"
                  className="btn"
                  aria-label="Previous product"
                  onClick={() => {
                    sfx.click(audioEnabled);
                    const prev =
                      allProducts[(currentIdx - 1 + allProducts.length) % allProducts.length];
                    onNavigateProduct(prev.id);
                  }}
                >
                  ← Prev
                </button>
                <button
                  type="button"
                  className="btn"
                  aria-label="Next product"
                  onClick={() => {
                    sfx.click(audioEnabled);
                    const next = allProducts[(currentIdx + 1) % allProducts.length];
                    onNavigateProduct(next.id);
                  }}
                >
                  Next →
                </button>
              </>
            )}
            <button
              type="button"
              className="btn"
              onClick={() => {
                sfx.click(audioEnabled);
                onClose();
              }}
            >
              Close [ESC]
            </button>
          </div>
        </div>

        <div className="qv-grid">
          <div className="qv-media-col">
            <div
              ref={mediaRef}
              className={`qv-stage ${loupeEnabled ? 'loupe-active' : 'drag-active'}`}
              onMouseDown={(e) => handlePointerDownMedia(e.clientX)}
              onMouseMove={(e) => handlePointerMoveMedia(e.clientX, e.clientY)}
              onMouseUp={() => setDragStartX(null)}
              onMouseLeave={() => {
                setDragStartX(null);
                setLoupePos((p) => ({ ...p, active: false }));
              }}
              onTouchStart={(e) => {
                const t = e.touches[0];
                if (!t) return;
                if (loupeEnabled) {
                  handlePointerMoveMedia(t.clientX, t.clientY);
                } else {
                  handlePointerDownMedia(t.clientX);
                }
              }}
              onTouchMove={(e) => {
                const t = e.touches[0];
                if (t) handlePointerMoveMedia(t.clientX, t.clientY);
              }}
              onTouchEnd={() => {
                setDragStartX(null);
                setLoupePos((p) => ({ ...p, active: false }));
              }}
            >
              {currentImage ? (
                <img
                  src={currentImage}
                  alt={product.title}
                  draggable={false}
                  style={{
                    transform:
                      loupeEnabled && loupePos.active
                        ? 'scale(1.85)'
                        : 'scale(1)',
                    transformOrigin: `${loupePos.x}% ${loupePos.y}%`,
                    transition: loupeEnabled ? 'transform 0.08s ease-out' : 'transform 0.25s ease',
                  }}
                />
              ) : null}

              {!loupeEnabled &&
                spec.hotspots.map((spot, i) => (
                  <button
                    key={spot.id}
                    type="button"
                    className={`hotspot-pin ${activeHotspotId === spot.id ? 'active' : ''}`}
                    style={{ left: `${spot.x}%`, top: `${spot.y}%` }}
                    aria-label={`Inspect ${spot.label}`}
                    onClick={(e) => {
                      e.stopPropagation();
                      sfx.click(audioEnabled);
                      setActiveHotspotId(spot.id);
                    }}
                  >
                    {i + 1}
                  </button>
                ))}

              <div className="qv-stage-hud mono">
                <span>
                  {loupeEnabled
                    ? 'LOUPE 1.85× ACTIVE (MOVE OR TOUCH TO INSPECT)'
                    : `360° DRAG · ${rotationDeg}° · FRAME ${angleIndex + 1}/${Math.max(1, gallery.length)}`}
                </span>
              </div>
            </div>

            <div className="qv-controls-bar">
              <div className="qv-thumbs">
                {gallery.map((url, idx) => (
                  <button
                    key={url}
                    type="button"
                    className={`qv-thumb ${idx === angleIndex ? 'active' : ''}`}
                    onClick={() => {
                      sfx.click(audioEnabled);
                      setAngleIndex(idx);
                      setRotationDeg(Math.round((idx / Math.max(1, gallery.length)) * 360));
                    }}
                  >
                    <img src={url} alt={`${product.title} angle ${idx + 1}`} loading="lazy" />
                  </button>
                ))}
              </div>
              <button
                type="button"
                className={`btn ${loupeEnabled ? 'btn-primary' : ''}`}
                onClick={() => {
                  sfx.click(audioEnabled);
                  setLoupeEnabled((v) => !v);
                }}
              >
                {loupeEnabled ? 'Exit Loupe' : 'Magnify Loupe'}
              </button>
            </div>

            {currentHotspot && (
              <div className="hotspot-callout">
                <div className="mono hotspot-title">{currentHotspot.label}</div>
                <div className="hotspot-detail">{currentHotspot.detail}</div>
              </div>
            )}
          </div>

          <div className="qv-info-col">
            <div className="row">
              <span className="card-brand mono">{product.brand}</span>
              <button
                type="button"
                className={`icon-btn ${isWishlisted ? 'active' : ''}`}
                aria-label={isWishlisted ? 'Remove from wishlist' : 'Save to wishlist'}
                onClick={() => {
                  sfx.click(audioEnabled);
                  onToggleWishlist(product.id);
                }}
              >
                {isWishlisted ? '♥' : '♡'}
              </button>
            </div>

            <h2 className="qv-title">{product.title}</h2>
            <p className="qv-desc">{product.description}</p>

            <div className="spec-table">
              <div className="spec-row">
                <span className="mono spec-k">MATERIAL</span>
                <span className="spec-v">{spec.material}</span>
              </div>
              <div className="spec-row">
                <span className="mono spec-k">WEIGHT</span>
                <span className="spec-v mono">{spec.weight}</span>
              </div>
              <div className="spec-row">
                <span className="mono spec-k">DIMENSIONS</span>
                <span className="spec-v mono">{spec.dimensions}</span>
              </div>
              <div className="spec-row">
                <span className="mono spec-k">CONSTRUCTION</span>
                <span className="spec-v">{spec.construction}</span>
              </div>
              <div className="spec-row">
                <span className="mono spec-k">EDITION</span>
                <span className="spec-v mono">{spec.editionSize}</span>
              </div>
            </div>

            <div className="mono" style={{ fontSize: 11, color: '#666666', marginTop: 14 }}>
              SELECT SIZE / VARIANT
            </div>
            <div className="variants">
              {product.variants.map((variant) => (
                <button
                  key={variant.id}
                  type="button"
                  disabled={!variant.inStock}
                  className={`variant-chip ${selectedVariantId === variant.id ? 'selected' : ''}`}
                  onClick={() => {
                    sfx.click(audioEnabled);
                    setSelectedVariantId(variant.id);
                    setSizeError(null);
                  }}
                >
                  {variant.size} · {formatInr(variant.pricePaise)}
                  {!variant.inStock ? ' (Sold Out)' : ''}
                </button>
              ))}
            </div>

            {sizeError && (
              <div className="mono inline-error" role="alert">
                {sizeError}
              </div>
            )}

            {chosenVariant && (
              <div className="row" style={{ margin: '12px 0 16px' }}>
                <span className="mono" style={{ fontSize: 11, color: '#666666' }}>
                  SKU: {chosenVariant.sku}
                </span>
                <span className="price mono">
                  {formatInr(chosenVariant.pricePaise)}
                  {chosenVariant.mrpPaise > chosenVariant.pricePaise && (
                    <span className="strike">{formatInr(chosenVariant.mrpPaise)}</span>
                  )}
                </span>
              </div>
            )}

            <MagneticButton
              type="button"
              className="btn btn-primary"
              style={{ width: '100%', padding: '12px 16px' }}
              disabled={busy}
              onClick={handleAddClick}
            >
              Simulate Purchase — Add to Bag
            </MagneticButton>

            <div className="sandbox-note mono">
              SANDBOX MODE · SIMULATED INVENTORY & DEMO CHECKOUT ONLY
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
