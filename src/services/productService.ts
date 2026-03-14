import Papa from 'papaparse';
import {SAME_DAY_CUTOFF_HOUR, SHEET_URL, categoryConfigs} from '../constants/app';
import {CartItem, DeliveryQuote, Language, MattressPriceEntry, Product, ProductDetailItem, SheetRow, VariantGroup, VariantOption} from '../types/app';
import {strings} from '../constants/translations';

const FALLBACK_IMAGE = 'https://via.placeholder.com/800x800/F7F1EA/1E3B35?text=Shri+Krishna+Furniture';
const MATTRESS_VARIANT_DIMENSIONS = [
  {group: 'Single', label: '72x36 inch'},
  {group: 'Diwan', label: '72x48 inch'},
  {group: 'Queen', label: '72x72 inch'},
  {group: 'King', label: '72x78 inch'},
  {group: 'Queen', label: '78x60 inch'},
] as const;
const MATTRESS_THICKNESS_OPTIONS = ['4 inch', '5 inch', '6 inch', '8 inch'] as const;
const MATTRESS_PRICE_DIMENSIONS = Array.from(new Set(MATTRESS_VARIANT_DIMENSIONS.map(item => item.label)));

export function formatPrice(value: number) {
  return `₹${Math.max(0, value).toLocaleString('en-IN')}`;
}

export function getCategoryLabel(category: string, language: Language) {
  const found = categoryConfigs.find(item => item.key === category);
  return found ? found[language] : category;
}

export function getCategoryIcon(category: string) {
  const found = categoryConfigs.find(item => item.key === category);
  return found?.icon ?? '🛍️';
}

function calculateOfferPercent(mrp: number, sellingPrice: number) {
  if (mrp <= 0 || sellingPrice <= 0 || sellingPrice >= mrp) return 0;
  return Math.round(((mrp - sellingPrice) / mrp) * 100);
}

function normalizeCategory(value: string) {
  const raw = value.trim().toLowerCase();

  if (raw === 'mattress' || raw === 'mattresses') return 'Mattresses';
  if (raw === 'wardrobe' || raw === 'wardrobes') return 'Wardrobes';
  if (raw === 'chair' || raw === 'chairs' || raw === 'plastic chair') return 'Plastic Chairs';
  if (raw === 'office chair' || raw === 'office chairs') return 'Office Chairs';
  if (raw === 'side table' || raw === 'side tables') return 'Side Tables';
  if (raw === 'dressing table' || raw === 'dressing tables') return 'Dressing Tables';
  if (raw === 'center table' || raw === 'center tables') return 'Center Tables';
  if (raw === 'study table' || raw === 'study tables') return 'Study Tables';
  if (raw === 'tv unit' || raw === 'tv units') return 'TV Units';
  if (raw === 'bed' || raw === 'beds') return 'Beds';
  if (raw === 'sofa' || raw === 'sofa set' || raw === 'sofas') return 'Sofa Set';

  const matched = categoryConfigs.find(item => item.key.toLowerCase() === raw);
  return matched ? matched.key : 'Utility Items';
}

function extractDriveFileId(url: string) {
  if (!url) return '';
  const trimmed = url.trim();

  if (trimmed.includes('drive.google.com/file/d/')) {
    const match = trimmed.match(/\/file\/d\/([^/]+)/);
    return match?.[1] ?? '';
  }

  if (trimmed.includes('drive.google.com/open?id=')) {
    const match = trimmed.match(/id=([^&]+)/);
    return match?.[1] ?? '';
  }

  if (trimmed.includes('drive.google.com/uc?')) {
    const match = trimmed.match(/id=([^&]+)/);
    return match?.[1] ?? '';
  }

  if (trimmed.includes('drive.google.com/thumbnail?')) {
    const match = trimmed.match(/id=([^&]+)/);
    return match?.[1] ?? '';
  }

  return '';
}

function normalizeDriveImageUrl(url: string, mode: 'full' | 'thumb' = 'full') {
  if (!url) return '';
  const trimmed = url.trim();
  const driveId = extractDriveFileId(trimmed);

  if (driveId) {
    if (mode === 'thumb') {
      return `https://drive.google.com/thumbnail?id=${driveId}&sz=w800`;
    }
    return `https://drive.google.com/uc?export=view&id=${driveId}`;
  }

  return trimmed;
}

export function buildImageSource(uri?: string, mode: 'full' | 'thumb' = 'full') {
  const normalized = normalizeDriveImageUrl(String(uri || '').trim(), mode);
  return {
    uri: normalized || FALLBACK_IMAGE,
  };
}

export function getFallbackImageSource() {
  return {
    uri: FALLBACK_IMAGE,
  };
}

function parseBoolean(value?: string | boolean) {
  const text = String(value ?? '').trim().toLowerCase();
  return text === 'true' || text === 'yes' || text === '1';
}

function parseImagesFromRow(row: SheetRow) {
  const directImages = [row.image1, row.image2, row.image3, row.image4, row.image5]
    .filter(Boolean)
    .map(value => normalizeDriveImageUrl(String(value), 'full'));

  const jsonImages: string[] = [];
  if (row.images_json) {
    try {
      const parsed = JSON.parse(String(row.images_json));
      if (Array.isArray(parsed)) {
        jsonImages.push(...parsed.map(item => normalizeDriveImageUrl(String(item), 'full')).filter(Boolean));
      }
    } catch {}
  }

  const merged = [...directImages, ...jsonImages].filter(Boolean);
  const unique = merged.filter((item, index) => merged.indexOf(item) === index);

  return unique.length ? unique : ['https://via.placeholder.com/600'];
}

function parseTags(value?: string) {
  if (!value) return [];
  return String(value)
    .split(',')
    .map(item => item.trim())
    .filter(Boolean);
}

function parseSimpleList(value?: string | number | boolean) {
  if (!value) return [];
  return String(value)
    .split(/[\n,]/)
    .map(item => item.trim())
    .filter(Boolean);
}

function parseVariantGroups(value?: string) {
  if (!value) return [] as VariantGroup[];
  try {
    const parsed = JSON.parse(String(value));
    if (Array.isArray(parsed)) {
      return parsed
        .map((group: any): VariantGroup | null => {
          const name = String(group?.name || group?.label || '').trim();
          const optionsRaw = Array.isArray(group?.options) ? group.options : [];
          const options = optionsRaw
            .map((option: any): VariantOption | null => {
              const label = String(option?.label || option?.name || '').trim();
              if (!label) return null;
              return {
                label,
                price: option?.price !== undefined && option?.price !== '' ? Number(option.price) : undefined,
                mrp: option?.mrp !== undefined && option?.mrp !== '' ? Number(option.mrp) : undefined,
                image: option?.image ? normalizeDriveImageUrl(String(option.image), 'full') : undefined,
                stockQty: option?.stockQty !== undefined && option?.stockQty !== '' ? Number(option.stockQty) : undefined,
                inStock: option?.inStock !== undefined ? Boolean(option.inStock) : undefined,
              };
            })
            .filter(Boolean) as VariantOption[];
          if (!name || !options.length) return null;
          return {name, options};
        })
        .filter(Boolean) as VariantGroup[];
    }
  } catch {}
  return [] as VariantGroup[];
}

function buildMattressVariantGroups(
  category: string,
  existing: VariantGroup[],
  allowedDimensions: string[] = [],
  allowedThicknesses: string[] = [],
) {
  if (category !== 'Mattresses' || existing.length) return existing;

  const normalizedAllowedDimensions = new Set(allowedDimensions.map(item => item.trim().toLowerCase()));
  const normalizedAllowedThicknesses = new Set(allowedThicknesses.map(item => item.trim().toLowerCase()));
  const dimensionOptions = MATTRESS_VARIANT_DIMENSIONS.filter(item =>
    !normalizedAllowedDimensions.size || normalizedAllowedDimensions.has(item.label.toLowerCase()),
  );
  const thicknessOptions = MATTRESS_THICKNESS_OPTIONS.filter(
    item => !normalizedAllowedThicknesses.size || normalizedAllowedThicknesses.has(item.toLowerCase()),
  );

  return [
    {
      name: 'Size Group',
      options: Array.from(new Set(dimensionOptions.map(item => item.group))).map(label => ({label})),
    },
    {
      name: 'Dimension',
      options: dimensionOptions.map(item => ({
        label: item.label,
        groupKey: item.group,
      })),
    },
    {
      name: 'Thickness',
      options: thicknessOptions.map(label => ({label})),
    },
  ];
}

function buildSimpleColorVariantGroups(existing: VariantGroup[], availableColors: string[] = []) {
  if (!availableColors.length) return existing;
  const hasColorGroup = existing.some(group => group.name.trim().toLowerCase() === 'color');
  if (hasColorGroup) return existing;

  return [
    ...existing,
    {
      name: 'Color',
      options: availableColors.map(label => ({label})),
    },
  ];
}

function getMattressDimensionKey(label: string) {
  return String(label || '')
    .toLowerCase()
    .replace(/\s*inch\b/g, '')
    .replace(/\s+/g, '')
    .trim();
}

function getMattressThicknessKey(label: string) {
  return String(label || '')
    .toLowerCase()
    .replace(/\s*inch\b/g, '')
    .replace(/\s+/g, '')
    .trim();
}

function cleanMattressPricingToken(value: string) {
  return String(value || '')
    .trim()
    .replace(/^[`"'“”‘’]+/, '')
    .replace(/[`"'“”‘’]+$/, '')
    .replace(/^₹\s*/, '')
    .trim();
}

function buildMattressPriceMatrix(row: SheetRow) {
  const matrix: Record<string, MattressPriceEntry> = {};

  MATTRESS_PRICE_DIMENSIONS.forEach(dimension => {
    const dimensionKey = getMattressDimensionKey(dimension);
    MATTRESS_THICKNESS_OPTIONS.forEach(thickness => {
      const thicknessKey = getMattressThicknessKey(thickness);
      const priceColumn = `price_${dimensionKey}_${thicknessKey}`;
      const mrpColumn = `mrp_${dimensionKey}_${thicknessKey}`;
      const rawPrice = row[priceColumn];
      const rawMrp = row[mrpColumn];
      const hasPrice = rawPrice !== undefined && String(rawPrice).trim() !== '';
      const hasMrp = rawMrp !== undefined && String(rawMrp).trim() !== '';

      if (!hasPrice && !hasMrp) return;

      matrix[`${dimensionKey}_${thicknessKey}`] = {
        price: hasPrice ? Number(rawPrice) : undefined,
        mrp: hasMrp ? Number(rawMrp) : undefined,
      };
    });
  });

  return matrix;
}

function parseMattressPricingText(value?: string) {
  const matrix: Record<string, MattressPriceEntry> = {};
  const dimensions: string[] = [];
  const thicknesses: string[] = [];

  if (!value) {
    return {matrix, dimensions, thicknesses};
  }

  String(value)
    .split(/\r?\n/)
    .map(line => line.trim())
    .filter(Boolean)
    .forEach(line => {
      const cleanedLine = cleanMattressPricingToken(line);
      if (!cleanedLine) return;
      const parts = cleanedLine.includes('|')
        ? cleanedLine.split('|').map(item => cleanMattressPricingToken(item))
        : cleanedLine.split(',').map(item => cleanMattressPricingToken(item));

      if (parts.length < 3) return;

      const [dimensionRaw, thicknessRaw, priceRaw, mrpRaw] = parts;
      const dimension = dimensionRaw.toLowerCase().includes('inch') ? dimensionRaw : `${dimensionRaw} inch`;
      const thickness = thicknessRaw.toLowerCase().includes('inch') ? thicknessRaw : `${thicknessRaw} inch`;
      const price = Number(priceRaw);
      const mrp = mrpRaw !== undefined && mrpRaw !== '' ? Number(mrpRaw) : undefined;

      if (!Number.isFinite(price)) return;

      const matrixKey = `${getMattressDimensionKey(dimension)}_${getMattressThicknessKey(thickness)}`;
      matrix[matrixKey] = {
        price,
        mrp: mrp !== undefined && Number.isFinite(mrp) ? mrp : undefined,
      };

      if (!dimensions.includes(dimension)) dimensions.push(dimension);
      if (!thicknesses.includes(thickness)) thicknesses.push(thickness);
    });

  return {matrix, dimensions, thicknesses};
}

function parseProductDetailItems(value?: string) {
  if (!value) return [] as ProductDetailItem[];
  try {
    const parsed = JSON.parse(String(value));
    if (!Array.isArray(parsed)) return [] as ProductDetailItem[];
    return parsed
      .map((item: any): ProductDetailItem | null => {
        const title = String(item?.title || item?.label || '').trim();
        const detailValue = String(item?.value || item?.text || '').trim();
        if (!title || !detailValue) return null;
        return {
          title,
          value: detailValue,
          icon: item?.icon ? String(item.icon).trim() : undefined,
        };
      })
      .filter(Boolean) as ProductDetailItem[];
  } catch {}

  return String(value)
    .split(/\r?\n/)
    .map(line => line.trim())
    .filter(Boolean)
    .map((line): ProductDetailItem | null => {
      const iconSplit = line.includes('|') ? line.split('|').map(part => part.trim()) : [];
      if (iconSplit.length >= 3) {
        const [icon, title, ...rest] = iconSplit;
        const detailValue = rest.join(' | ').trim();
        if (!title || !detailValue) return null;
        return {
          icon: icon || undefined,
          title,
          value: detailValue,
        };
      }

      const colonIndex = line.indexOf(':');
      if (colonIndex > 0) {
        const title = line.slice(0, colonIndex).trim();
        const detailValue = line.slice(colonIndex + 1).trim();
        if (!title || !detailValue) return null;
        return {
          title,
          value: detailValue,
        };
      }

      return null;
    })
    .filter(Boolean) as ProductDetailItem[];
}

function buildDefaultMattressSpecifications(product: Product) {
  return [
    {icon: '〰', title: 'Mattress Feel', value: 'Medium Firm'},
    {icon: '▤', title: 'Cover Material', value: product.material || 'Premium breathable fabric'},
    {icon: '⌯', title: 'Cover Type', value: 'Soft-finish outer cover'},
    {icon: '▣', title: 'Mattress Material', value: product.material || 'Comfort layers with support base'},
    {icon: '✓', title: 'Mattress Usability', value: 'Suitable for regular everyday sleeping comfort'},
  ] as ProductDetailItem[];
}

function buildDefaultMattressDimensions(product: Product) {
  return [
    {icon: '↕', title: 'Dimensions', value: product.dimensions || 'Select a mattress size above'},
    {icon: '▥', title: 'Thickness', value: 'Select thickness above'},
    {icon: '◫', title: 'Size Group', value: 'Select size group above'},
    {icon: '◆', title: 'Variant', value: 'Choose your preferred mattress variant'},
  ] as ProductDetailItem[];
}

function buildDefaultMattressPolicies(product: Product) {
  return [
    {icon: '✓', title: 'Warranty', value: product.warranty || 'Brand warranty applies as per manufacturer policy.'},
    {icon: '◉', title: 'Verification', value: 'Please verify selected size and thickness before placing the order.'},
    {icon: '☎', title: 'Support', value: 'For size or comfort guidance, contact store support before checkout.'},
  ] as ProductDetailItem[];
}

export function mapSheetRowToProduct(row: SheetRow, index: number): Product {
  let mrp = Number(row.MRP || row.mrp || row.price || 0);
  let sellingPrice = Number(row.price || row.MRP || row.mrp || 0);
  const offerFromSheet = Number(row.offer || 0);

  const stockQty =
    row.stockQty !== undefined && String(row.stockQty).trim() !== ''
      ? Number(row.stockQty || 0)
      : parseBoolean(row.inStock)
      ? 10
      : 0;

  const isVisibleRaw = String(row.hideShow || 'Show').trim().toLowerCase();
  const isVisible = isVisibleRaw !== 'hide';
  const category = normalizeCategory(String(row.category || ''));
  const parsedVariantGroups = parseVariantGroups(row.variants_json);
  const availableColors = parseSimpleList(row.available_colors);
  const pricingTextConfig = parseMattressPricingText(row.mattress_pricing);
  const allowedMattressDimensions =
    parseSimpleList(row.mattress_available_dimensions).length > 0
      ? parseSimpleList(row.mattress_available_dimensions)
      : pricingTextConfig.dimensions;
  const allowedMattressThicknesses =
    parseSimpleList(row.mattress_available_thicknesses).length > 0
      ? parseSimpleList(row.mattress_available_thicknesses)
      : pricingTextConfig.thicknesses;
  const matrixFromLegacyColumns = category === 'Mattresses' ? buildMattressPriceMatrix(row) : {};
  const mattressPriceMatrix =
    Object.keys(pricingTextConfig.matrix).length > 0 ? pricingTextConfig.matrix : matrixFromLegacyColumns;
  const firstMattressPriceEntry = Object.values(mattressPriceMatrix)[0];

  if (category === 'Mattresses' && firstMattressPriceEntry) {
    if (firstMattressPriceEntry.price !== undefined) {
      sellingPrice = firstMattressPriceEntry.price;
    }
    if (firstMattressPriceEntry.mrp !== undefined) {
      mrp = firstMattressPriceEntry.mrp;
    } else if (firstMattressPriceEntry.price !== undefined && mrp <= 0) {
      mrp = firstMattressPriceEntry.price;
    }
  }

  const finalOffer = offerFromSheet > 0 ? offerFromSheet : calculateOfferPercent(mrp, sellingPrice);
  const displayOrder = Number(row.displayOrder || index + 1);
  const homeDisplayOrder = Number(row.homeDisplayOrder || displayOrder || index + 1);
  const categoryDisplayOrder = Number(row.categoryDisplayOrder || displayOrder || index + 1);

  const baseProduct: Product = {
    id: String(row.id || `sheet_${index + 1}`),
    name: String(row.name || 'Product'),
    mrp,
    sellingPrice,
    offerPercent: finalOffer,
    category,
    description: String(row.description || ''),
    descriptionHi: row.description_hi ? String(row.description_hi) : undefined,
    images: parseImagesFromRow(row),
    availability: stockQty > 0 ? 'in_stock' : 'out_of_stock',
    stockQty,
    featured: parseBoolean(row.featured),
    newLaunch: parseBoolean(row.newLaunch),
    bestSeller: parseBoolean(row.bestSeller),
    isVisible,
    displayOrder,
    homeDisplayOrder,
    categoryDisplayOrder,
    dimensions: row.dimensions ? String(row.dimensions) : undefined,
    material: row.material ? String(row.material) : undefined,
    color: row.color ? String(row.color) : undefined,
    warranty: row.warranty ? String(row.warranty) : undefined,
    brand: row.brand ? String(row.brand) : undefined,
    roomType: row.roomType ? String(row.roomType) : undefined,
    tags: parseTags(row.tags),
    variantGroups: buildSimpleColorVariantGroups(
      buildMattressVariantGroups(
        category,
        parsedVariantGroups,
        allowedMattressDimensions,
        allowedMattressThicknesses,
      ),
      availableColors,
    ),
  };

  if (category === 'Mattresses') {
    const parsedSpecs = parseProductDetailItems(row.mattress_specifications || row.mattress_specifications_json);
    const parsedDimensions = parseProductDetailItems(row.mattress_dimensions_json || row.mattress_dimensions);
    const parsedPolicies = parseProductDetailItems(row.mattress_policies || row.mattress_policies_json);

    baseProduct.mattressSpecifications = parsedSpecs.length ? parsedSpecs : buildDefaultMattressSpecifications(baseProduct);
    baseProduct.mattressDimensions = parsedDimensions.length ? parsedDimensions : buildDefaultMattressDimensions(baseProduct);
    baseProduct.mattressPolicies = parsedPolicies.length ? parsedPolicies : buildDefaultMattressPolicies(baseProduct);
    baseProduct.mattressPriceMatrix = Object.keys(mattressPriceMatrix).length ? mattressPriceMatrix : undefined;
  }

  return baseProduct;
}

export async function loadProductsFromSheet(): Promise<Product[]> {
  const response = await fetch(SHEET_URL);
  const text = await response.text();

  const parsed = Papa.parse<SheetRow>(text, {
    header: true,
    skipEmptyLines: true,
  });

  return (parsed.data || [])
    .map((row, index) => mapSheetRowToProduct(row, index))
    .filter(item => item.name.trim().length > 0 && item.images.length > 0);
}

export function buildCartKey(productId: string, variantSummary = 'default') {
  return `${productId}_${variantSummary || 'default'}`;
}

export function toUpiAmount(value: number) {
  return Math.max(0, value).toFixed(2);
}

export function getDistanceInKm(lat1: number, lon1: number, lat2: number, lon2: number) {
  const toRad = (value: number) => (value * Math.PI) / 180;
  const R = 6371;
  const dLat = toRad(lat2 - lat1);
  const dLon = toRad(lon2 - lon1);
  const a =
    Math.sin(dLat / 2) * Math.sin(dLat / 2) +
    Math.cos(toRad(lat1)) * Math.cos(toRad(lat2)) * Math.sin(dLon / 2) * Math.sin(dLon / 2);
  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
  return Number((R * c).toFixed(1));
}

export function buildDeliveryQuote(
  cart: CartItem[],
  distanceKm: number,
  currentHour: number,
): DeliveryQuote {
  const t = strings.en;
  const hasLarge = cart.some(item =>
    ['Wardrobes', 'Beds', 'Sofa Set', 'Dining Table Set', 'TV Units'].includes(item.category),
  );
  const sameDay = currentHour < SAME_DAY_CUTOFF_HOUR;

  if (distanceKm <= 5) {
    const fee = hasLarge ? 500 : 250;
    return {
      feeValue: fee,
      feeText: formatPrice(fee),
      timingText: sameDay ? t.sameDay : t.nextDay,
    };
  }

  if (distanceKm <= 15) {
    const fee = hasLarge ? 800 : 300;
    return {
      feeValue: fee,
      feeText: formatPrice(fee),
      timingText: t.nextDay,
    };
  }

  return {
    feeValue: hasLarge ? 1000 : 400,
    feeText: hasLarge ? `${formatPrice(1000)} - ${formatPrice(1400)}` : formatPrice(400),
    timingText: t.nextDay,
    noteText: 'Final amount may change after transport check.',
  };
}
