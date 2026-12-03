export interface TechnicalHotspot {
  id: string;
  x: number; // percentage 0-100
  y: number; // percentage 0-100
  label: string;
  detail: string;
}

export interface EditorialProductSpec {
  material: string;
  weight: string;
  dimensions: string;
  composition: string;
  construction: string;
  origin: string;
  editionSize: string;
  angles: string[];
  hotspots: TechnicalHotspot[];
}

export const EDITORIAL_SPECS: Record<string, EditorialProductSpec> = {
  'folex-submariner-gold': {
    material: '316L Brushed Stainless Steel + PVD Gold',
    weight: '154 g',
    dimensions: '40mm × 12.5mm Case',
    composition: '904-grade parity alloy, sapphire-coated crystal',
    construction: 'Screw-down crown, 120-click unidirectional bezel',
    origin: 'Geneva / Mumbai Studio Archive',
    editionSize: '50 Numbered Units',
    angles: [
      'https://images.unsplash.com/photo-1523170335258-f5ed11844a49?auto=format&fit=crop&w=1000&q=80',
      'https://images.unsplash.com/photo-1547996160-81dfa63595aa?auto=format&fit=crop&w=1000&q=80',
      'https://images.unsplash.com/photo-1522312346375-d1a52e2b99b3?auto=format&fit=crop&w=1000&q=80',
      'https://images.unsplash.com/photo-1524592094714-0f0654e20314?auto=format&fit=crop&w=1000&q=80',
    ],
    hotspots: [
      { id: 'bezel', x: 52, y: 26, label: 'Unidirectional Bezel', detail: '120-click ceramic insert with engraved 60-min scale' },
      { id: 'crystal', x: 48, y: 48, label: 'Sapphire Crystal', detail: 'Anti-reflective cyclops lens over high-contrast dial' },
      { id: 'bracelet', x: 50, y: 76, label: 'Oyster Link', detail: 'Solid brushed 316L links with micro-adjust clasp' },
    ],
  },
  'folex-daytona-noir-chronograph': {
    material: 'DLC Matte Steel + Ceramic Bezel',
    weight: '148 g',
    dimensions: '40mm × 11.8mm Case',
    composition: 'Diamond-like carbon coat over surgical steel',
    construction: 'Triple-register chronograph with screw-lock pushers',
    origin: 'Geneva / Mumbai Studio Archive',
    editionSize: '30 Numbered Units',
    angles: [
      'https://images.unsplash.com/photo-1522312346375-d1a52e2b99b3?auto=format&fit=crop&w=1000&q=80',
      'https://images.unsplash.com/photo-1523170335258-f5ed11844a49?auto=format&fit=crop&w=1000&q=80',
      'https://images.unsplash.com/photo-1547996160-81dfa63595aa?auto=format&fit=crop&w=1000&q=80',
    ],
    hotspots: [
      { id: 'tachymeter', x: 46, y: 24, label: 'Tachymeter Ring', detail: 'Laser-etched matte ceramic 400-unit scale' },
      { id: 'pushers', x: 70, y: 46, label: 'Chrono Pushers', detail: 'Knurled screw-down twin timing actuators' },
    ],
  },
  'noir-520gsm-boxy-hoodie': {
    material: '520GSM Heavyweight French Terry',
    weight: '940 g',
    dimensions: 'Boxy Drop-Shoulder Cut',
    composition: '100% Combed Ring-Spun Organic Cotton',
    construction: 'Double-lined hood, flatlock seams, 480GSM rib cuffs',
    origin: 'Tiruppur Atelier, India',
    editionSize: '100 Numbered Units',
    angles: [
      'https://images.unsplash.com/photo-1556821840-3a63f95609a7?auto=format&fit=crop&w=1000&q=80',
      'https://images.unsplash.com/photo-1578632767115-351597cf2477?auto=format&fit=crop&w=1000&q=80',
      'https://images.unsplash.com/photo-1591047139829-d91aecb6caea?auto=format&fit=crop&w=1000&q=80',
    ],
    hotspots: [
      { id: 'hood', x: 50, y: 22, label: 'Double-Layer Hood', detail: 'Self-standing 1040GSM combined hood architecture' },
      { id: 'fleece', x: 46, y: 54, label: '520GSM Terry', detail: 'Enzyme-washed dry-hand loop-back cotton' },
      { id: 'hem', x: 52, y: 80, label: 'Ribbed Hem', detail: 'Zero-sag high-recovery 2x2 cotton elastane rib' },
    ],
  },
  'noir-technical-shell-trench': {
    material: '3-Layer Bonded Matte Nylon Shell',
    weight: '780 g',
    dimensions: 'Relaxed Full-Length Silhouette',
    composition: '100% Ripstop Nylon + ePTFE Membrane',
    construction: 'Ultrasonically welded seams, concealed storm placket',
    origin: 'Bengaluru Tech Lab',
    editionSize: '25 Numbered Units',
    angles: [
      'https://images.unsplash.com/photo-1591047139829-d91aecb6caea?auto=format&fit=crop&w=1000&q=80',
      'https://images.unsplash.com/photo-1556821840-3a63f95609a7?auto=format&fit=crop&w=1000&q=80',
    ],
    hotspots: [
      { id: 'collar', x: 50, y: 20, label: 'Storm Collar', detail: 'Magnetic throat latch with brushed matte snaps' },
      { id: 'placket', x: 52, y: 52, label: 'Sealed Placket', detail: '20,000mm hydrostatic water-column barrier' },
    ],
  },
  'zeptout-velocity-runner-v2': {
    material: 'Ballistic Ripstop + Carbon Plate',
    weight: '310 g (Single)',
    dimensions: '42mm Stack / 8mm Drop',
    composition: 'Dyneema-blend mesh, supercritical EVA foam',
    construction: 'Heat-welded cage overlays, lugged rubber outsole',
    origin: 'Delhi NCR Footwear Lab',
    editionSize: '35 Numbered Pairs',
    angles: [
      'https://images.unsplash.com/photo-1542291026-7eec264c27ff?auto=format&fit=crop&w=1000&q=80',
      'https://images.unsplash.com/photo-1600185365926-3a2ce3cdb9eb?auto=format&fit=crop&w=1000&q=80',
      'https://images.unsplash.com/photo-1595950653106-6c9ebd614d3a?auto=format&fit=crop&w=1000&q=80',
    ],
    hotspots: [
      { id: 'upper', x: 42, y: 40, label: 'Ripstop Upper', detail: 'Breathable mono-mesh with heat-welded mudguard' },
      { id: 'midsole', x: 54, y: 72, label: 'Carbon Midsole', detail: 'Dual-density propulsion plate with 42mm heel stack' },
    ],
  },
  'zeptout-monolith-high-top': {
    material: 'Full-Grain Tumbled Calfskin',
    weight: '520 g (Single)',
    dimensions: '185mm Collar Height',
    composition: '1.8mm vegetable-tanned leather, Vibram-style sole',
    construction: '360° stitched sidewall + medial YKK Excella zip',
    origin: 'Agra Artisanal Workshop',
    editionSize: '40 Numbered Pairs',
    angles: [
      'https://images.unsplash.com/photo-1600185365926-3a2ce3cdb9eb?auto=format&fit=crop&w=1000&q=80',
      'https://images.unsplash.com/photo-1542291026-7eec264c27ff?auto=format&fit=crop&w=1000&q=80',
    ],
    hotspots: [
      { id: 'collar', x: 48, y: 26, label: 'Padded Collar', detail: 'Anatomical memory-foam ankle lock' },
      { id: 'outsole', x: 52, y: 78, label: 'Lugged Outsole', detail: 'Deep-tread vulcanized architectural platform' },
    ],
  },
  'ghumato-monogram-crossbody': {
    material: '1680D Ballistic Nylon + Fidlock',
    weight: '380 g',
    dimensions: '28cm × 16cm × 8cm',
    composition: 'PU-coated Cordura nylon, anodized aluminum buckles',
    construction: 'Bar-tacked stress points, AquaGuard zip track',
    origin: 'Mumbai Carry Studio',
    editionSize: '75 Numbered Units',
    angles: [
      'https://images.unsplash.com/photo-1548036328-c9fa89d128fa?auto=format&fit=crop&w=1000&q=80',
      'https://images.unsplash.com/photo-1627123424574-724758594e93?auto=format&fit=crop&w=1000&q=80',
    ],
    hotspots: [
      { id: 'buckle', x: 35, y: 36, label: 'Fidlock V-Buckle', detail: 'One-handed magnetic quick-release aluminum hardware' },
      { id: 'shell', x: 56, y: 58, label: '1680D Shell', detail: 'Abrasion-proof weather-sealed main compartment' },
    ],
  },
  'ghumato-titanium-cardholder': {
    material: 'CNC Grade 5 Brushed Titanium',
    weight: '64 g',
    dimensions: '96mm × 62mm × 7mm',
    composition: 'Ti-6Al-4V billet + internal elastomer tension band',
    construction: '5-axis CNC milled unibody with laser-etched serial',
    origin: 'Pune Precision Lab',
    editionSize: '120 Numbered Units',
    angles: [
      'https://images.unsplash.com/photo-1627123424574-724758594e93?auto=format&fit=crop&w=1000&q=80',
      'https://images.unsplash.com/photo-1548036328-c9fa89d128fa?auto=format&fit=crop&w=1000&q=80',
    ],
    hotspots: [
      { id: 'chassis', x: 50, y: 45, label: 'Ti-6Al-4V Unibody', detail: 'Micro-beaded matte finish with integrated RFID shield' },
      { id: 'notch', x: 64, y: 65, label: 'Thumb Ejector', detail: 'Chamfered rapid-fanning access slot for 8 cards' },
    ],
  },
};

export function getEditorialSpec(slug: string, brandOrCategory?: string): EditorialProductSpec {
  if (EDITORIAL_SPECS[slug]) {
    return EDITORIAL_SPECS[slug];
  }

  const key = (brandOrCategory || '').toUpperCase();
  if (key.includes('SCENT')) {
    return {
      material: 'Weighted Matte Glass + Anodized Cap',
      weight: '340 g',
      dimensions: '95mm × 52mm × 52mm',
      composition: 'Botanical Extrait Oil, Organic Grain Alcohol',
      construction: 'Cold-macerated 60 days, hand-crimped atomizer',
      origin: 'Grasse / Mumbai Atelier',
      editionSize: 'Demo Archive Batch',
      angles: [],
      hotspots: [
        { id: 'atomizer', x: 50, y: 24, label: 'Micro-Mist Atomizer', detail: 'Precision-crimped anodized aluminum spray collar' },
        { id: 'flacon', x: 50, y: 60, label: 'Matte Flacon', detail: 'UV-shielded thick-wall mineral glass vessel' },
      ],
    };
  }
  if (key.includes('FORM')) {
    return {
      material: 'Full-Grain Calfskin / Technical Mesh',
      weight: '410 g (Single)',
      dimensions: 'True-to-size European Last',
      composition: 'Vegetable-tanned leather, vulcanized rubber sole',
      construction: 'Sidewall-stitched cupsole with cushioned footbed',
      origin: 'Milan / Agra Footwear Studio',
      editionSize: 'Demo Archive Batch',
      angles: [],
      hotspots: [
        { id: 'upper', x: 46, y: 42, label: 'Sculpted Upper', detail: 'Tonal reinforced paneling with clean stitch lines' },
        { id: 'sole', x: 54, y: 74, label: 'Architectural Sole', detail: 'High-density traction outsole for daily wear' },
      ],
    };
  }
  if (key.includes('TIME')) {
    return {
      material: '316L Surgical Steel / 925 Sterling',
      weight: '112 g',
      dimensions: 'Precision Studio Calibre',
      composition: 'Brushed alloy, sapphire crystal / solid silver',
      construction: 'CNC-finished links and micro-beveled edges',
      origin: 'Geneva / Pune Studio',
      editionSize: 'Demo Archive Batch',
      angles: [],
      hotspots: [
        { id: 'case', x: 50, y: 44, label: 'Milled Housing', detail: 'Brushed satin finish with chamfered lugs' },
        { id: 'clasp', x: 50, y: 76, label: 'Precision Clasp', detail: 'Flush-fit locking mechanism with engraved mark' },
      ],
    };
  }
  if (key.includes('LIVING')) {
    return {
      material: 'Bead-Blasted 6063 Aluminum',
      weight: '1.15 kg',
      dimensions: 'Studio Desk Footprint',
      composition: 'Anodized aluminum, acoustic weave, PBT',
      construction: 'Unibody CNC housing with damped internal mount',
      origin: 'Tokyo / Bengaluru Hardware Lab',
      editionSize: 'Demo Archive Batch',
      angles: [],
      hotspots: [
        { id: 'chassis', x: 50, y: 44, label: 'CNC Unibody', detail: 'Micro-beaded matte aluminum acoustic enclosure' },
        { id: 'interface', x: 52, y: 70, label: 'Tactile Controls', detail: 'Zero-play knurled aluminum rotary & switch array' },
      ],
    };
  }

  return {
    material: '1680D Ballistic / Heavyweight Cotton',
    weight: '540 g',
    dimensions: 'Standard Studio Spec',
    composition: 'Verified Demo Archive Textile & Hardware',
    construction: 'Reinforced flatlock / bar-tacked seams',
    origin: 'NOIR Studio Archive',
    editionSize: 'Demo Archive Batch',
    angles: [],
    hotspots: [
      { id: 'surface', x: 50, y: 48, label: 'Monochrome Finish', detail: 'Matte low-lustre surface engineered for longevity' },
    ],
  };
}

export function generatePassportSerial(seed: string): string {
  let hash = 2166136261;
  for (let i = 0; i < seed.length; i += 1) {
    hash ^= seed.charCodeAt(i);
    hash = Math.imul(hash, 16777619);
  }
  const code = (hash >>> 0).toString(16).toUpperCase().padStart(8, '0').slice(0, 4);
  return `DZ-2026-${code}`;
}
