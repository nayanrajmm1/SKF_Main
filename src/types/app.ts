export type Language = 'en' | 'hi';
export type Availability = 'in_stock' | 'out_of_stock';
export type Screen =
  | 'home'
  | 'categories'
  | 'category'
  | 'product'
  | 'wishlist'
  | 'cart'
  | 'checkout'
  | 'orderConfirmation'
  | 'orders'
  | 'settings'
  | 'contact'
  | 'admin';

export type StartupPhase = 'splash' | 'language' | 'app';
export type FulfillmentMode = 'delivery' | 'pickup';
export type HomeSectionKey = 'featured' | 'newLaunch' | 'bestSeller' | 'recent';
export type AdminTab = 'orders' | 'payments' | 'banners' | 'offers' | 'questions' | 'insights' | 'settings';

export type OrderStatus = 'pending' | 'confirmed' | 'out_for_delivery' | 'delivered' | 'cancelled';
export type PaymentStatus = 'pending' | 'submitted' | 'received' | 'rejected';

export type OrderHistoryEntry = {
  status: OrderStatus;
  at: string;
  atMs: number;
};

export type PaymentHistoryEntry = {
  status: PaymentStatus;
  at: string;
  atMs: number;
};

export type VariantOption = {
  label: string;
  price?: number;
  mrp?: number;
  image?: string;
  stockQty?: number;
  inStock?: boolean;
  groupKey?: string;
};

export type VariantGroup = {
  name: string;
  options: VariantOption[];
};

export type ProductDetailItem = {
  title: string;
  value: string;
  icon?: string;
};

export type MattressPriceEntry = {
  price?: number;
  mrp?: number;
};

export type Coupon = {
  code: string;
  type: 'flat' | 'percent';
  value: number;
  minOrderValue: number;
  description: string;
  active: boolean;
};

export type SavedAddressEntry = {
  id: string;
  name: string;
  phone: string;
  address: string;
};

export type OrderRecord = {
  id: string;
  customerName: string;
  phone: string;
  address: string;
  items: CartItem[];
  subtotal: number;
  couponCode: string | null;
  couponDiscount: number;
  deliveryFee: number;
  total: number;
  paymentMode: 'upi' | 'whatsapp';
  paymentStatus: PaymentStatus;
  paymentStatusHistory?: PaymentHistoryEntry[];
  fulfillmentMode: FulfillmentMode;
  status: OrderStatus;
  statusHistory?: OrderHistoryEntry[];
  scheduledDateLabel?: string;
  scheduledSlotLabel?: string;
  createdAt: string;
  createdAtMs: number;
};

export type OfferBroadcast = {
  id: string;
  title: string;
  body: string;
  targetType?: 'product' | 'category';
  targetValue?: string;
  showOnHome?: boolean;
  createdAt: string;
  createdAtMs: number;
  createdBy?: string;
};

export type ProductQuestion = {
  id: string;
  productId: string;
  productName: string;
  customerName: string;
  customerPhone?: string;
  question: string;
  answer?: string;
  createdAt: string;
  createdAtMs: number;
  answeredAt?: string;
  answeredAtMs?: number;
  answeredBy?: string;
};

export type NotificationRecord = {
  id: string;
  title: string;
  body: string;
  targetType?: 'product' | 'category';
  targetValue?: string;
  read: boolean;
  receivedAt: string;
  receivedAtMs: number;
};

export type SavedCartRecord = {
  id: string;
  title: string;
  items: CartItem[];
  createdAt: string;
  createdAtMs: number;
};

export type DiagnosticsSnapshot = {
  lastSyncMs: number | null;
  usingCachedProducts: boolean;
  cachedProductCount: number;
  pushEnabled: boolean;
  notificationCount: number;
};

export type AnalyticsState = {
  bannerTaps: Record<string, number>;
  couponUsage: Record<string, number>;
};

export type ProductOverrideAuditEntry = {
  id: string;
  productId: string;
  productName: string;
  field: 'featured' | 'newLaunch' | 'bestSeller' | 'isVisible' | 'sellingPrice' | 'mrp';
  value: boolean | number;
  changedAt: string;
  changedAtMs: number;
};

export type ReviewRecord = {
  id: string;
  orderId: string;
  productId: string;
  productName: string;
  customerName: string;
  rating: number;
  comment: string;
  photoUri?: string;
  createdAt: string;
  createdAtMs: number;
};

export type Product = {
  id: string;
  name: string;
  mrp: number;
  sellingPrice: number;
  offerPercent: number;
  category: string;
  description: string;
  descriptionHi?: string;
  images: string[];
  availability: Availability;
  stockQty: number;
  featured: boolean;
  newLaunch: boolean;
  bestSeller: boolean;
  isVisible: boolean;
  displayOrder: number;
  homeDisplayOrder: number;
  categoryDisplayOrder: number;
  dimensions?: string;
  material?: string;
  color?: string;
  available_colors?: string;
  warranty?: string;
  brand?: string;
  roomType?: string;
  tags: string[];
  variantGroups: VariantGroup[];
  mattressSpecifications?: ProductDetailItem[];
  mattressDimensions?: ProductDetailItem[];
  mattressPolicies?: ProductDetailItem[];
  mattressPriceMatrix?: Record<string, MattressPriceEntry>;
};

export type CartItem = Product & {
  qty: number;
  cartKey: string;
  isPrebook?: boolean;
  variantSummary?: string;
  selectedVariants?: Record<string, string>;
};

export type BannerItem = {
  id: string;
  title: string;
  subtitle: string;
  image: string;
  category: string;
  active: boolean;
  displayOrder: number;
};

export type CustomerAccount = {
  loggedIn: boolean;
  name: string;
  phone: string;
  password: string;
};

export type DeliveryQuote = {
  feeValue: number;
  feeText: string;
  timingText: string;
  noteText?: string;
};

export type SheetRow = {
  [key: string]: string | number | boolean | undefined;
  id?: string;
  name?: string;
  displayOrder?: string | number;
  homeDisplayOrder?: string | number;
  categoryDisplayOrder?: string | number;
  price?: string | number;
  MRP?: string | number;
  mrp?: string | number;
  offer?: string | number;
  category?: string;
  stockQty?: string | number;
  featured?: string | boolean;
  newLaunch?: string | boolean;
  bestSeller?: string | boolean;
  hideShow?: string;
  description?: string;
  dimensions?: string;
  material?: string;
  color?: string;
  warranty?: string;
  brand?: string;
  roomType?: string;
  tags?: string;
  inStock?: string | boolean;
  image1?: string;
  image2?: string;
  image3?: string;
  image4?: string;
  image5?: string;
  images_json?: string;
  variants_json?: string;
  mattress_specifications?: string;
  mattress_dimensions?: string;
  mattress_policies?: string;
  mattress_pricing?: string;
  mattress_available_dimensions?: string;
  mattress_available_thicknesses?: string;
  mattress_specifications_json?: string;
  mattress_dimensions_json?: string;
  mattress_policies_json?: string;
};

export type TranslationMap = {
  [key in Language]: Record<string, string>;
};
