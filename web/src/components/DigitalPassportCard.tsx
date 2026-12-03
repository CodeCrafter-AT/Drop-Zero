import { generatePassportSerial, getEditorialSpec } from '../data/editorialSpecs.ts';

interface DigitalPassportCardProps {
  id: string;
  brand: string;
  title: string;
  slug: string;
  priceFormatted: string;
  badgeText: string;
  actionLabel?: string;
  onAction?: () => void;
  secondaryLabel?: string;
  onSecondary?: () => void;
}

export function SvgBarcode({ code }: { code: string }) {
  const bars = code.split('').map((ch, idx) => {
    const val = ch.charCodeAt(0);
    const width = (val % 3) + 1;
    const x = idx * 7 + 4;
    return <rect key={`${ch}-${idx}`} x={x} y={2} width={width} height={24} fill="#000000" />;
  });

  return (
    <svg
      width={code.length * 7 + 8}
      height={28}
      viewBox={`0 0 ${code.length * 7 + 8} 28`}
      aria-label={`Barcode ${code}`}
    >
      {bars}
    </svg>
  );
}

export function DigitalPassportCard({
  id,
  brand,
  title,
  slug,
  priceFormatted,
  badgeText,
  actionLabel,
  onAction,
  secondaryLabel,
  onSecondary,
}: DigitalPassportCardProps) {
  const serial = generatePassportSerial(`${id}-${slug}`);
  const spec = getEditorialSpec(slug);

  return (
    <article className="passport-card">
      <div className="row" style={{ marginBottom: 10 }}>
        <span className="mono passport-serial">{serial}</span>
        <span className="badge">{badgeText}</span>
      </div>

      <div className="card-brand mono">{brand}</div>
      <h3 className="card-title" style={{ margin: '4px 0 8px' }}>
        {title}
      </h3>

      <div className="passport-meta mono">
        <div>ORIGIN: {spec.origin}</div>
        <div>MATERIAL: {spec.material}</div>
        <div>EDITION: {spec.editionSize}</div>
      </div>

      <div className="passport-barcode">
        <SvgBarcode code={serial} />
        <span className="mono" style={{ fontSize: 10, color: '#666666' }}>
          SANDBOX PROVENANCE · {priceFormatted}
        </span>
      </div>

      {(actionLabel || secondaryLabel) && (
        <div className="row" style={{ marginTop: 12, gap: 8 }}>
          {secondaryLabel && onSecondary && (
            <button type="button" className="btn" onClick={onSecondary}>
              {secondaryLabel}
            </button>
          )}
          {actionLabel && onAction && (
            <button type="button" className="btn btn-primary" style={{ flex: 1 }} onClick={onAction}>
              {actionLabel}
            </button>
          )}
        </div>
      )}
    </article>
  );
}
