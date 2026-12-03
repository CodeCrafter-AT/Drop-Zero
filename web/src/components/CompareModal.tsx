import { formatInr, type Product } from '../api.ts';
import { getEditorialSpec } from '../data/editorialSpecs.ts';

interface CompareModalProps {
  open: boolean;
  products: Product[];
  onClose: () => void;
  onRemove: (productId: string) => void;
  onInspect: (productId: string) => void;
}

export function CompareModal({
  open,
  products,
  onClose,
  onRemove,
  onInspect,
}: CompareModalProps) {
  if (!open || products.length < 2) return null;

  const rows: Array<{ label: string; getValue: (p: Product) => string }> = [
    { label: 'BRAND', getValue: (p) => p.brand.toUpperCase() },
    { label: 'CATEGORY', getValue: (p) => p.categoryName },
    { label: 'DROP PRICE', getValue: (p) => formatInr(p.startingPricePaise) },
    { label: 'MRP', getValue: (p) => formatInr(p.mrpPaise) },
    { label: 'MATERIAL', getValue: (p) => getEditorialSpec(p.slug, p.categoryName).material },
    { label: 'WEIGHT', getValue: (p) => getEditorialSpec(p.slug, p.categoryName).weight },
    { label: 'DIMENSIONS', getValue: (p) => getEditorialSpec(p.slug, p.categoryName).dimensions },
    { label: 'CONSTRUCTION', getValue: (p) => getEditorialSpec(p.slug, p.categoryName).construction },
    { label: 'EDITION', getValue: (p) => getEditorialSpec(p.slug, p.categoryName).editionSize },
  ];

  return (
    <div
      className="modal-backdrop"
      role="dialog"
      aria-modal="true"
      aria-label="Side by side product comparison"
      onClick={onClose}
    >
      <div className="compare-modal" onClick={(e) => e.stopPropagation()}>
        <div className="row" style={{ marginBottom: 16 }}>
          <h2 className="section-title">Side-by-Side Comparison ({products.length})</h2>
          <button type="button" className="btn" onClick={onClose}>
            Close
          </button>
        </div>

        <div className="compare-scroll">
          <table className="compare-table">
            <thead>
              <tr>
                <th className="mono">SPECIFICATION</th>
                {products.map((p) => (
                  <th key={p.id}>
                    <div className="compare-col-head">
                      <img src={p.images[0]} alt={p.title} loading="lazy" />
                      <strong>{p.title}</strong>
                      <div className="row" style={{ gap: 6 }}>
                        <button
                          type="button"
                          className="btn"
                          onClick={() => {
                            onClose();
                            onInspect(p.id);
                          }}
                        >
                          Inspect
                        </button>
                        <button type="button" className="btn" onClick={() => onRemove(p.id)}>
                          Remove
                        </button>
                      </div>
                    </div>
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {rows.map((row) => (
                <tr key={row.label}>
                  <td className="mono compare-key">{row.label}</td>
                  {products.map((p) => (
                    <td key={p.id}>{row.getValue(p)}</td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
