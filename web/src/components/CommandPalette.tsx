import { useEffect, useMemo, useRef, useState } from 'react';
import { formatInr, type Category, type DropSummary, type Product } from '../api.ts';

interface CommandPaletteProps {
  open: boolean;
  onClose: () => void;
  products: Product[];
  categories: Category[];
  drops: DropSummary[];
  onSelectProduct: (product: Product) => void;
  onSelectCategory: (categoryId: string) => void;
  onSelectDrop: (dropId: string) => void;
}

type SearchResult =
  | { kind: 'product'; id: string; title: string; meta: string; item: Product }
  | { kind: 'category'; id: string; title: string; meta: string; item: Category }
  | { kind: 'drop'; id: string; title: string; meta: string; item: DropSummary };

export function CommandPalette({
  open,
  onClose,
  products,
  categories,
  drops,
  onSelectProduct,
  onSelectCategory,
  onSelectDrop,
}: CommandPaletteProps) {
  const [query, setQuery] = useState('');
  const [activeIndex, setActiveIndex] = useState(0);
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (open) {
      setQuery('');
      setActiveIndex(0);
      window.setTimeout(() => inputRef.current?.focus(), 10);
    }
  }, [open]);

  const results = useMemo<SearchResult[]>(() => {
    const q = query.trim().toLowerCase();
    const out: SearchResult[] = [];

    for (const p of products) {
      if (
        !q ||
        p.title.toLowerCase().includes(q) ||
        p.brand.toLowerCase().includes(q) ||
        p.categoryName.toLowerCase().includes(q)
      ) {
        out.push({
          kind: 'product',
          id: `p-${p.id}`,
          title: p.title,
          meta: `${p.brand.toUpperCase()} · ${formatInr(p.startingPricePaise)}`,
          item: p,
        });
      }
    }

    for (const c of categories) {
      if (!q || c.name.toLowerCase().includes(q) || c.description.toLowerCase().includes(q)) {
        out.push({
          kind: 'category',
          id: `c-${c.id}`,
          title: c.name,
          meta: `CATEGORY · ${c.itemCount} PIECES`,
          item: c,
        });
      }
    }

    for (const d of drops) {
      if (!q || d.title.toLowerCase().includes(q) || d.status.toLowerCase().includes(q)) {
        out.push({
          kind: 'drop',
          id: `d-${d.id}`,
          title: d.title,
          meta: `DROP · ${d.status}`,
          item: d,
        });
      }
    }

    return out.slice(0, 12);
  }, [query, products, categories, drops]);

  useEffect(() => {
    setActiveIndex(0);
  }, [query]);

  function activateResult(result: SearchResult | undefined) {
    if (!result) return;
    if (result.kind === 'product') onSelectProduct(result.item);
    else if (result.kind === 'category') onSelectCategory(result.item.id);
    else onSelectDrop(result.item.id);
    onClose();
  }

  if (!open) return null;

  return (
    <div
      className="modal-backdrop"
      role="dialog"
      aria-modal="true"
      aria-label="Command palette search"
      onClick={onClose}
    >
      <div
        className="cmd-palette"
        onClick={(e) => e.stopPropagation()}
        onKeyDown={(e) => {
          if (e.key === 'Escape') {
            e.preventDefault();
            onClose();
          } else if (e.key === 'ArrowDown') {
            e.preventDefault();
            setActiveIndex((i) => (results.length > 0 ? (i + 1) % results.length : 0));
          } else if (e.key === 'ArrowUp') {
            e.preventDefault();
            setActiveIndex((i) =>
              results.length > 0 ? (i - 1 + results.length) % results.length : 0,
            );
          } else if (e.key === 'Enter') {
            e.preventDefault();
            activateResult(results[activeIndex]);
          }
        }}
      >
        <div className="cmd-input-row">
          <span className="mono cmd-prefix">&gt;_</span>
          <input
            ref={inputRef}
            className="cmd-input"
            placeholder="Search products, brands, drops, or categories..."
            value={query}
            onChange={(e) => setQuery(e.target.value)}
          />
          <button type="button" className="btn" onClick={onClose}>
            ESC
          </button>
        </div>

        <div className="cmd-results" role="listbox">
          {results.length === 0 ? (
            <div className="cmd-empty mono">NO MATCHING ARCHIVE ENTRIES FOR &ldquo;{query}&rdquo;</div>
          ) : (
            results.map((res, idx) => (
              <button
                key={res.id}
                type="button"
                role="option"
                aria-selected={idx === activeIndex}
                className={`cmd-item ${idx === activeIndex ? 'active' : ''}`}
                onMouseEnter={() => setActiveIndex(idx)}
                onClick={() => activateResult(res)}
              >
                <span className="cmd-item-title">{res.title}</span>
                <span className="mono cmd-item-meta">{res.meta}</span>
              </button>
            ))
          )}
        </div>

        <div className="cmd-footer mono">
          <span>↑↓ NAVIGATE</span>
          <span>↵ OPEN</span>
          <span>ESC CLOSE</span>
        </div>
      </div>
    </div>
  );
}
