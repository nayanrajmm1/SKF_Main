import AsyncStorage from '@react-native-async-storage/async-storage';
import Geolocation from 'react-native-geolocation-service';
import React, {useCallback, useEffect, useMemo, useRef, useState} from 'react';
import {
  Alert,
  AppState,
  BackHandler,
  FlatList,
  Image,
  Linking,
  Modal,
  PermissionsAndroid,
  Platform,
  ScrollView,
  Share,
  StatusBar,
  Text,
  TextInput,
  ToastAndroid,
  TouchableOpacity,
  View,
} from 'react-native';
import {SafeAreaView} from 'react-native-safe-area-context';
import {launchImageLibrary} from 'react-native-image-picker';
import {AppHeader} from './components/AppHeader';
import {
  GOOGLE_PAY_MERCHANT_ID,
  GOOGLE_PAY_MERCHANT_MCC,
  MAX_DELIVERY_DISTANCE_KM,
  SHOP_MAP_URL,
  SHOP_PHONE,
  SHOP_UPI_ID,
  SHOP_UPI_NAME,
  SHOP_WHATSAPP_NUMBER,
  STORAGE_KEYS,
  initialBanners,
  menuCategoryOrder,
} from './constants/app';
import {strings} from './constants/translations';
import {AdminScreen} from './screens/AdminScreen';
import {CartScreen} from './screens/CartScreen';
import {CategoryScreen} from './screens/CategoryScreen';
import {CheckoutScreen} from './screens/CheckoutScreen';
import {CategoriesHubScreen} from './screens/CategoriesHubScreen';
import {ContactScreen} from './screens/ContactScreen';
import {HomeScreen} from './screens/HomeScreen';
import {LanguageScreen} from './screens/LanguageScreen';
import {OrderConfirmationScreen} from './screens/OrderConfirmationScreen';
import {OrdersScreen} from './screens/OrdersScreen';
import {ProductScreen} from './screens/ProductScreen';
import SettingsScreen from './screens/SettingsScreen';
import {SplashScreen} from './screens/SplashScreen';
import {WishlistScreen} from './screens/WishlistScreen';
import {
  buildCartKey,
  buildImageSource,
  buildDeliveryQuote,
  formatPrice,
  getCategoryLabel,
  getDistanceInKm,
  getCategoryIcon,
  loadProductsFromSheet,
  toUpiAmount,
} from './services/productService';
import {ensureAdminProfile, signInAdmin, signOutAdmin, watchAdminAuth} from './services/adminAuth';
import {logAppError, logAppEvent} from './services/appInsights';
import {
  displaySystemNotification,
  ensurePushPermission,
  getPushToken,
  watchForegroundMessages,
  watchPushToken,
} from './services/pushNotifications';
import {styles} from './styles/appStyles';
import {isGooglePayMerchantReady, startGooglePayMerchantPayment} from './services/googlePayMerchant';
import {
  AdminTab,
  AnalyticsState,
  BannerItem,
  CartItem,
  Coupon,
  CustomerAccount,
  DiagnosticsSnapshot,
  FulfillmentMode,
  HomeSectionKey,
  Language,
  NotificationRecord,
  OfferBroadcast,
  OrderRecord,
  PaymentStatus,
  Product,
  ProductQuestion,
  ProductOverrideAuditEntry,
  ReviewRecord,
  Screen,
  SavedAddressEntry,
  SavedCartRecord,
  StartupPhase,
  VariantGroup,
} from './types/app';
import {saveOrder, watchOrdersByPhone} from './services/orderService';
import {publishOfferBroadcast, watchOfferBroadcasts} from './services/offerBroadcastService';
import {answerProductQuestion, saveProductQuestion, watchAllProductQuestions, watchProductQuestions} from './services/productQuestionService';

function safeJsonParse<T>(value: string | null, fallback: T): T {
  if (!value) return fallback;
  try {
    return JSON.parse(value) as T;
  } catch {
    return fallback;
  }
}

function createUniqueTransactionReference(prefix = 'SKF') {
  const randomPart = Math.random().toString(36).slice(2, 8).toUpperCase();
  return `${prefix}-${Date.now()}-${randomPart}`;
}

function getReadablePaymentError(error: unknown) {
  if (!error) return 'Unknown payment error';
  if (typeof error === 'string') return error;
  if (error instanceof Error) return error.message || error.name;
  if (typeof error === 'object') {
    const maybeError = error as {
      code?: string | number;
      message?: string;
      userInfo?: {NSLocalizedDescription?: string};
    };
    return [maybeError.code, maybeError.message, maybeError.userInfo?.NSLocalizedDescription]
      .filter(Boolean)
      .join(' - ') || 'Unknown payment error';
  }
  return String(error);
}

function runWhenIdle(task: () => void) {
  const requestIdle = (globalThis as typeof globalThis & {
    requestIdleCallback?: (callback: () => void) => number;
    cancelIdleCallback?: (handle: number) => void;
  }).requestIdleCallback;
  const cancelIdle = (globalThis as typeof globalThis & {
    requestIdleCallback?: (callback: () => void) => number;
    cancelIdleCallback?: (handle: number) => void;
  }).cancelIdleCallback;

  if (typeof requestIdle === 'function') {
    const id = requestIdle(task);
    return () => {
      if (typeof cancelIdle === 'function') {
        cancelIdle(id);
        return;
      }
      clearTimeout(id);
    };
  }

  const timeoutId = setTimeout(task, 0);
  return () => clearTimeout(timeoutId);
}

function buildScheduleDateOptions(language: Language) {
  const locale = language === 'hi' ? 'hi-IN' : 'en-IN';
  const formatter = new Intl.DateTimeFormat(locale, {
    weekday: 'short',
    day: 'numeric',
    month: 'short',
  });

  return Array.from({length: 5}, (_, index) => {
    const date = new Date();
    date.setHours(0, 0, 0, 0);
    date.setDate(date.getDate() + index);
    if (index === 0) {
      return language === 'hi' ? 'आज' : 'Today';
    }
    if (index === 1) {
      return language === 'hi' ? 'कल' : 'Tomorrow';
    }
    return formatter.format(date);
  });
}

function getScheduleSlots(mode: FulfillmentMode, language: Language) {
  if (mode === 'pickup') {
    return language === 'hi'
      ? ['11 AM - 1 PM', '1 PM - 4 PM', '4 PM - 7 PM']
      : ['11 AM - 1 PM', '1 PM - 4 PM', '4 PM - 7 PM'];
  }
  return language === 'hi'
    ? ['10 AM - 1 PM', '1 PM - 4 PM', '4 PM - 7 PM']
    : ['10 AM - 1 PM', '1 PM - 4 PM', '4 PM - 7 PM'];
}

function normalizeOrderRecord(order: OrderRecord): OrderRecord {
  const createdAtMs = order.createdAtMs || Date.now();
  const createdAt = order.createdAt || new Date(createdAtMs).toISOString();
  const status = order.status || 'pending';
  const paymentStatus = order.paymentStatus || (order.paymentMode === 'upi' ? 'submitted' : 'pending');

  return {
    ...order,
    createdAt,
    createdAtMs,
    status,
    paymentStatus,
    statusHistory:
      order.statusHistory?.length
        ? order.statusHistory
        : [
            {
              status,
              at: createdAt,
              atMs: createdAtMs,
            },
          ],
    paymentStatusHistory:
      order.paymentStatusHistory?.length
        ? order.paymentStatusHistory
        : [
            {
              status: paymentStatus,
              at: createdAt,
              atMs: createdAtMs,
            },
          ],
  };
}

export function AppShell() {
  const normalizeSavedAddresses = useCallback((value: unknown): SavedAddressEntry[] => {
    if (!Array.isArray(value)) return [];
    return value
      .map((item, index) => {
        if (typeof item === 'string') {
          const address = item.trim();
          if (!address) return null;
          return {
            id: `legacy_${index}_${address}`,
            name: '',
            phone: '',
            address,
          } as SavedAddressEntry;
        }
        if (!item || typeof item !== 'object') return null;
        const maybeEntry = item as Partial<SavedAddressEntry>;
        const address = String(maybeEntry.address || '').trim();
        if (!address) return null;
        return {
          id: String(maybeEntry.id || `saved_${index}_${address}`),
          name: String(maybeEntry.name || '').trim(),
          phone: String(maybeEntry.phone || '').trim(),
          address,
        } as SavedAddressEntry;
      })
      .filter(Boolean) as SavedAddressEntry[];
  }, []);

  const startupNextPhaseRef = useRef<StartupPhase>('language');
  const [startupPhase, setStartupPhase] = useState<StartupPhase>('splash');
  const [language, setLanguage] = useState<Language>('en');
  const t = strings[language];
  const [screen, setScreen] = useState<Screen>('home');
  const [bootHydrated, setBootHydrated] = useState(false);
  const [products, setProducts] = useState<Product[]>([]);
  const [productsLoading, setProductsLoading] = useState(true);
  const [selectedProduct, setSelectedProduct] = useState<Product | null>(null);
  const [selectedCategory, setSelectedCategory] = useState<string>('Wardrobes');
  const [selectedHomeSection, setSelectedHomeSection] = useState<HomeSectionKey>('featured');
  const [categoryViewMode, setCategoryViewMode] = useState<'category' | 'section'>('category');
  const [cart, setCart] = useState<CartItem[]>([]);
  const [wishlist, setWishlist] = useState<Product[]>([]);
  const [customer, setCustomer] = useState<CustomerAccount>({loggedIn: false, name: '', phone: '', password: ''});
  const [recentProducts, setRecentProducts] = useState<Product[]>([]);
  const [orders, setOrders] = useState<OrderRecord[]>([]);
  const [latestPlacedOrder, setLatestPlacedOrder] = useState<OrderRecord | null>(null);
  const [savedAddresses, setSavedAddresses] = useState<SavedAddressEntry[]>([]);
  const [savedCarts, setSavedCarts] = useState<SavedCartRecord[]>([]);
  const [reviews, setReviews] = useState<ReviewRecord[]>([]);
  const [recentSearches, setRecentSearches] = useState<string[]>([]);
  const [analyticsState, setAnalyticsState] = useState<AnalyticsState>({bannerTaps: {}, couponUsage: {}});
  const [diagnostics, setDiagnostics] = useState<DiagnosticsSnapshot>({
    lastSyncMs: null,
    usingCachedProducts: false,
    cachedProductCount: 0,
    pushEnabled: false,
    notificationCount: 0,
  });
  const [notifications, setNotifications] = useState<NotificationRecord[]>([]);
  const [pushToken, setPushToken] = useState('');
  const [reviewProductId, setReviewProductId] = useState<string | null>(null);
  const [reviewRating, setReviewRating] = useState(5);
  const [reviewComment, setReviewComment] = useState('');
  const [reviewPhotoUri, setReviewPhotoUri] = useState<string | null>(null);
  const [_couponCode, setCouponCode] = useState('');
  const [appliedCoupon, setAppliedCoupon] = useState<Coupon | null>(null);
  const [coupons, setCoupons] = useState<Coupon[]>([
    {code: 'WELCOME100', type: 'flat', value: 100, minOrderValue: 0, description: 'Flat 100 off', active: true},
    {code: 'SAVE10', type: 'percent', value: 10, minOrderValue: 0, description: '10% off', active: true},
  ]);
  const [couponCodeInput, setCouponCodeInput] = useState('');
  const [couponTypeInput, setCouponTypeInput] = useState<'flat' | 'percent'>('flat');
  const [couponValueInput, setCouponValueInput] = useState('');
  const [couponMinOrderInput, setCouponMinOrderInput] = useState('');
  const [couponDescriptionInput, setCouponDescriptionInput] = useState('');
  const [editingBannerId, setEditingBannerId] = useState<string | null>(null);
  const [searchText, setSearchText] = useState('');
  const [checkoutName, setCheckoutName] = useState('');
  const [checkoutPhone, setCheckoutPhone] = useState('');
  const [checkoutAddress, setCheckoutAddress] = useState('');
  const [fulfillmentMode, setFulfillmentMode] = useState<FulfillmentMode>('delivery');
  const [checkoutScheduleDate, setCheckoutScheduleDate] = useState('');
  const [checkoutScheduleSlot, setCheckoutScheduleSlot] = useState('');
  const [distanceKm, setDistanceKm] = useState<number | null>(null);
  const [locationLoading, setLocationLoading] = useState(false);
  const [adminVisible, setAdminVisible] = useState(false);
  const [manualUpiVisible, setManualUpiVisible] = useState(false);
  const [drawerVisible, setDrawerVisible] = useState(false);
  const [adminPhone, setAdminPhone] = useState('7974288238');
  const [adminPassword, setAdminPassword] = useState('1234');
  const [adminPhoneInput, setAdminPhoneInput] = useState('');
  const [adminPasswordInput, setAdminPasswordInput] = useState('');
  const [adminLoggedIn, setAdminLoggedIn] = useState(false);
  const [adminAuthLoading, setAdminAuthLoading] = useState(false);
  const [adminTab, setAdminTab] = useState<AdminTab>('orders');
  const [adminTapCount, setAdminTapCount] = useState(0);
  const [bannerTitleInput, setBannerTitleInput] = useState('');
  const [bannerSubtitleInput, setBannerSubtitleInput] = useState('');
  const [bannerImageInput, setBannerImageInput] = useState('');
  const [bannerCategoryInput, setBannerCategoryInput] = useState('Wardrobes');
  const [bannerActiveInput, setBannerActiveInput] = useState(true);
  const [offerTitleInput, setOfferTitleInput] = useState('');
  const [offerBodyInput, setOfferBodyInput] = useState('');
  const [offerTargetTypeInput, setOfferTargetTypeInput] = useState<'product' | 'category'>('category');
  const [offerTargetValueInput, setOfferTargetValueInput] = useState('');
  const [offerShowOnHomeInput, setOfferShowOnHomeInput] = useState(true);
  const [bannerList, setBannerList] = useState<BannerItem[]>(initialBanners);
  const [offerBroadcasts, setOfferBroadcasts] = useState<OfferBroadcast[]>([]);
  const [productQuestions, setProductQuestions] = useState<ProductQuestion[]>([]);
  const [adminProductQuestions, setAdminProductQuestions] = useState<ProductQuestion[]>([]);
  const [questionSubmitting, setQuestionSubmitting] = useState(false);
  const [overrideAuditLog, setOverrideAuditLog] = useState<ProductOverrideAuditEntry[]>([]);
  const [adminOrderPhoneFilter, setAdminOrderPhoneFilter] = useState('');
  const [adminOrderStatusFilter, setAdminOrderStatusFilter] = useState<'all' | OrderRecord['status']>('all');
  const [adminPaymentStatusFilter, setAdminPaymentStatusFilter] = useState<'all' | PaymentStatus>('all');
  const [adminOrderDateFrom, setAdminOrderDateFrom] = useState('');
  const [adminOrderDateTo, setAdminOrderDateTo] = useState('');
  const [pendingDeepLink, setPendingDeepLink] = useState<string | null>(null);
  const [backTargetScreen, setBackTargetScreen] = useState<Screen | null>(null);

  const adminTapTimeoutRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const lastSeenOfferAtMsRef = useRef(0);
  const miniCartTimeoutRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const productGalleryRef = useRef<FlatList<string> | null>(null);
  const [productImageIndex, setProductImageIndex] = useState(0);
  const [miniCartVisible, setMiniCartVisible] = useState(false);
  const [selectedVariantChoices, setSelectedVariantChoices] = useState<Record<string, string>>({});

  const sortByHomeDisplayOrder = useCallback((a: Product, b: Product) => {
    return a.homeDisplayOrder - b.homeDisplayOrder || a.displayOrder - b.displayOrder;
  }, []);

  const sortByCategoryDisplayOrder = useCallback((a: Product, b: Product) => {
    return a.categoryDisplayOrder - b.categoryDisplayOrder || a.displayOrder - b.displayOrder;
  }, []);

  const visibleProducts = useMemo(() => {
    const q = searchText.trim().toLowerCase();
    return [...products]
      .filter(item => item.isVisible)
      .filter(item => !q || item.name.toLowerCase().includes(q) || item.category.toLowerCase().includes(q) || item.description.toLowerCase().includes(q))
      .sort(sortByHomeDisplayOrder);
  }, [products, searchText, sortByHomeDisplayOrder]);

  const featuredProducts = useMemo(
    () => [...visibleProducts].filter(item => item.featured).sort(sortByHomeDisplayOrder).slice(0, 12),
    [sortByHomeDisplayOrder, visibleProducts],
  );
  const newLaunchProducts = useMemo(
    () => [...visibleProducts].filter(item => item.newLaunch).sort(sortByHomeDisplayOrder).slice(0, 12),
    [sortByHomeDisplayOrder, visibleProducts],
  );
  const bestSellerProducts = useMemo(
    () => [...visibleProducts].filter(item => item.bestSeller).sort(sortByHomeDisplayOrder).slice(0, 12),
    [sortByHomeDisplayOrder, visibleProducts],
  );
  const categoryProducts = useMemo(
    () => [...visibleProducts].filter(item => item.category === selectedCategory).sort(sortByCategoryDisplayOrder),
    [selectedCategory, sortByCategoryDisplayOrder, visibleProducts],
  );
  const relatedProducts = useMemo(() => {
    if (!selectedProduct) return [];
    return visibleProducts
      .filter(item => item.id !== selectedProduct.id)
      .map(item => {
        let score = 0;
        if (item.category === selectedProduct.category) score += 4;
        if (Math.abs(item.sellingPrice - selectedProduct.sellingPrice) <= 5000) score += 2;
        if (item.roomType && selectedProduct.roomType && item.roomType === selectedProduct.roomType) score += 1;
        if (item.tags.some(tag => selectedProduct.tags.includes(tag))) score += 2;
        if (recentProducts.some(recent => recent.category === item.category)) score += 1;
        if (wishlist.some(saved => saved.category === item.category)) score += 1;
        return {item, score};
      })
      .filter(entry => entry.score > 0)
      .sort((a, b) => b.score - a.score || a.item.displayOrder - b.item.displayOrder)
      .slice(0, 8)
      .map(entry => entry.item);
  }, [visibleProducts, selectedProduct, recentProducts, wishlist]);
  const activeBanners = useMemo(
    () => bannerList.filter(item => item.active).sort((a, b) => a.displayOrder - b.displayOrder),
    [bannerList],
  );
  const cartCount = useMemo(() => cart.reduce((sum, item) => sum + item.qty, 0), [cart]);
  const subtotal = useMemo(() => cart.reduce((sum, item) => sum + item.sellingPrice * item.qty, 0), [cart]);
  const couponDiscount = useMemo(() => {
    if (!appliedCoupon) return 0;
    if (appliedCoupon.type === 'flat') return Math.min(appliedCoupon.value, subtotal);
    return Math.round((subtotal * appliedCoupon.value) / 100);
  }, [appliedCoupon, subtotal]);
  const deliveryQuote = useMemo(() => {
    if (fulfillmentMode === 'pickup') {
      return {feeValue: 0, feeText: formatPrice(0), timingText: t.pickupAvailable};
    }
    if (distanceKm === null) return null;
    return buildDeliveryQuote(cart, distanceKm, new Date().getHours());
  }, [cart, distanceKm, fulfillmentMode, t.pickupAvailable]);
  const finalTotal = useMemo(
    () => Math.max(0, subtotal - couponDiscount + (fulfillmentMode === 'delivery' ? deliveryQuote?.feeValue || 0 : 0)),
    [couponDiscount, deliveryQuote, fulfillmentMode, subtotal],
  );
  const isDeliveryOutOfRange = useMemo(
    () => fulfillmentMode === 'delivery' && distanceKm !== null && distanceKm > MAX_DELIVERY_DISTANCE_KM,
    [distanceKm, fulfillmentMode],
  );
  const totalRevenue = useMemo(() => orders.reduce((sum, order) => sum + order.total, 0), [orders]);
  const todayOrdersCount = useMemo(() => {
    const today = new Date().toDateString();
    return orders.filter(order => new Date(order.createdAtMs).toDateString() === today).length;
  }, [orders]);
  const todayRevenue = useMemo(() => {
    const today = new Date().toDateString();
    return orders.filter(order => new Date(order.createdAtMs).toDateString() === today).reduce((sum, order) => sum + order.total, 0);
  }, [orders]);
  const averageOrderValue = useMemo(() => (orders.length ? totalRevenue / orders.length : 0), [orders.length, totalRevenue]);
  const pendingOrdersCount = useMemo(() => orders.filter(order => order.status === 'pending').length, [orders]);
  const pendingDeliveriesCount = useMemo(
    () =>
      orders.filter(
        order =>
          order.fulfillmentMode === 'delivery' &&
          (order.status === 'pending' || order.status === 'confirmed' || order.status === 'out_for_delivery'),
      ).length,
    [orders],
  );
  const deliveredOrdersCount = useMemo(() => orders.filter(order => order.status === 'delivered').length, [orders]);
  const prebookItemsCount = useMemo(
    () => orders.reduce((sum, order) => sum + order.items.filter(item => item.isPrebook).length, 0),
    [orders],
  );
  const favoriteCategories = useMemo(() => {
    const counts: Record<string, number> = {};
    [...wishlist, ...recentProducts].forEach(item => {
      counts[item.category] = (counts[item.category] || 0) + 1;
    });
    return Object.entries(counts)
      .sort((a, b) => b[1] - a[1])
      .slice(0, 4)
      .map(([category]) => category);
  }, [wishlist, recentProducts]);
  const pickedForYouProducts = useMemo(() => {
    if (!favoriteCategories.length) return [];
    return visibleProducts
      .filter(item => favoriteCategories.includes(item.category) && !recentProducts.some(recent => recent.id === item.id))
      .slice(0, 10);
  }, [favoriteCategories, recentProducts, visibleProducts]);
  const topBannerEntries = useMemo(
    () =>
      Object.entries(analyticsState.bannerTaps)
        .sort((a, b) => b[1] - a[1])
        .slice(0, 5),
    [analyticsState.bannerTaps],
  );
  const topCouponEntries = useMemo(
    () =>
      Object.entries(analyticsState.couponUsage)
        .sort((a, b) => b[1] - a[1])
        .slice(0, 5),
    [analyticsState.couponUsage],
  );
  const dailyOrderTrend = useMemo(() => {
    return Array.from({length: 7}, (_, index) => {
      const date = new Date();
      date.setDate(date.getDate() - (6 - index));
      const label = date.toLocaleDateString(undefined, {month: 'short', day: 'numeric'});
      const dayOrders = orders.filter(order => new Date(order.createdAtMs).toDateString() === date.toDateString());
      return {
        label,
        orders: dayOrders.length,
        revenue: dayOrders.reduce((sum, order) => sum + order.total, 0),
      };
    });
  }, [orders]);
  const filteredAdminOrders = useMemo(() => {
    const phoneQuery = adminOrderPhoneFilter.trim();
    return orders.filter(order => {
      if (phoneQuery && !order.phone.includes(phoneQuery)) return false;
      if (adminOrderStatusFilter !== 'all' && order.status !== adminOrderStatusFilter) return false;
      if (adminPaymentStatusFilter !== 'all' && order.paymentStatus !== adminPaymentStatusFilter) return false;
      if (adminOrderDateFrom) {
        const from = new Date(`${adminOrderDateFrom}T00:00:00`).getTime();
        if (!Number.isNaN(from) && order.createdAtMs < from) return false;
      }
      if (adminOrderDateTo) {
        const to = new Date(`${adminOrderDateTo}T23:59:59`).getTime();
        if (!Number.isNaN(to) && order.createdAtMs > to) return false;
      }
      return true;
    });
  }, [adminOrderDateFrom, adminOrderDateTo, adminOrderPhoneFilter, adminOrderStatusFilter, adminPaymentStatusFilter, orders]);
  const filteredPaymentOrders = useMemo(() => {
    const phoneQuery = adminOrderPhoneFilter.trim();
    return orders.filter(order => {
      if (phoneQuery && !order.phone.includes(phoneQuery)) return false;
      if (adminPaymentStatusFilter !== 'all' && order.paymentStatus !== adminPaymentStatusFilter) return false;
      if (adminOrderDateFrom) {
        const from = new Date(`${adminOrderDateFrom}T00:00:00`).getTime();
        if (!Number.isNaN(from) && order.createdAtMs < from) return false;
      }
      if (adminOrderDateTo) {
        const to = new Date(`${adminOrderDateTo}T23:59:59`).getTime();
        if (!Number.isNaN(to) && order.createdAtMs > to) return false;
      }
      return true;
    });
  }, [adminOrderDateFrom, adminOrderDateTo, adminOrderPhoneFilter, adminPaymentStatusFilter, orders]);
  const awaitingPaymentCount = useMemo(
    () => orders.filter(order => order.paymentStatus === 'submitted' || order.paymentStatus === 'pending').length,
    [orders],
  );
  const receivedPaymentCount = useMemo(() => orders.filter(order => order.paymentStatus === 'received').length, [orders]);
  const rejectedPaymentCount = useMemo(() => orders.filter(order => order.paymentStatus === 'rejected').length, [orders]);
  const selectedProductReviews = useMemo(
    () => (selectedProduct ? reviews.filter(item => item.productId === selectedProduct.id).sort((a, b) => b.createdAtMs - a.createdAtMs) : []),
    [reviews, selectedProduct],
  );
  const selectedVariantGroups = useMemo<VariantGroup[]>(() => selectedProduct?.variantGroups ?? [], [selectedProduct]);
  const visibleSelectedVariantGroups = useMemo<VariantGroup[]>(() => {
    if (!selectedProduct) return [];
    if (selectedProduct.category !== 'Mattresses') return selectedVariantGroups;

    const sizeGroup = selectedVariantChoices['Size Group'];
    return selectedVariantGroups.map(group => {
      if (group.name !== 'Dimension' || !sizeGroup) return group;
      return {
        ...group,
        options: group.options.filter(option => !option.groupKey || option.groupKey === sizeGroup),
      };
    });
  }, [selectedProduct, selectedVariantChoices, selectedVariantGroups]);
  const selectedVariantSummary = useMemo(
    () =>
      visibleSelectedVariantGroups
        .map(group => {
          const value = selectedVariantChoices[group.name];
          return value ? `${group.name}: ${value}` : '';
        })
        .filter(Boolean)
        .join(' • '),
    [selectedVariantChoices, visibleSelectedVariantGroups],
  );
  const selectedProductDisplay = useMemo(() => {
    if (!selectedProduct) return null;
    let nextPrice = selectedProduct.sellingPrice;
    let nextMrp = selectedProduct.mrp;
    let nextAvailability = selectedProduct.availability;
    const imageOverrides: string[] = [];

    visibleSelectedVariantGroups.forEach(group => {
      const choice = selectedVariantChoices[group.name];
      const selectedOption = group.options.find(option => option.label === choice);
      if (!selectedOption) return;
      if (selectedOption.price !== undefined) nextPrice = selectedOption.price;
      if (selectedOption.mrp !== undefined) nextMrp = selectedOption.mrp;
      if (selectedOption.image) imageOverrides.push(selectedOption.image);
      if (selectedOption.inStock === false || (selectedOption.stockQty !== undefined && selectedOption.stockQty <= 0)) {
        nextAvailability = 'out_of_stock';
      }
    });

    if (selectedProduct.category === 'Mattresses' && selectedProduct.mattressPriceMatrix) {
      const selectedDimension = String(selectedVariantChoices.Dimension || '')
        .toLowerCase()
        .replace(/\s*inch\b/g, '')
        .replace(/\s+/g, '')
        .trim();
      const selectedThickness = String(selectedVariantChoices.Thickness || '')
        .toLowerCase()
        .replace(/\s*inch\b/g, '')
        .replace(/\s+/g, '')
        .trim();
      const priceEntry = selectedProduct.mattressPriceMatrix[`${selectedDimension}_${selectedThickness}`];
      if (priceEntry?.price !== undefined) nextPrice = priceEntry.price;
      if (priceEntry?.mrp !== undefined) nextMrp = priceEntry.mrp;
    }

    const mergedImages = [...imageOverrides, ...selectedProduct.images].filter(Boolean);
    return {
      ...selectedProduct,
      sellingPrice: nextPrice,
      mrp: nextMrp,
      offerPercent: nextMrp > nextPrice ? Math.round(((nextMrp - nextPrice) / nextMrp) * 100) : selectedProduct.offerPercent,
      availability: nextAvailability,
      images: mergedImages.filter((item, index) => mergedImages.indexOf(item) === index),
    };
  }, [selectedProduct, selectedVariantChoices, visibleSelectedVariantGroups]);
  const selectedProductAverageRating = useMemo(() => {
    if (!selectedProductReviews.length) return 0;
    return selectedProductReviews.reduce((sum, item) => sum + item.rating, 0) / selectedProductReviews.length;
  }, [selectedProductReviews]);
  const currentHomeSectionProducts = useMemo(() => {
    if (selectedHomeSection === 'featured') return featuredProducts;
    if (selectedHomeSection === 'newLaunch') return newLaunchProducts;
    if (selectedHomeSection === 'bestSeller') return bestSellerProducts;
    return recentProducts;
  }, [selectedHomeSection, featuredProducts, newLaunchProducts, bestSellerProducts, recentProducts]);
  const currentSectionTitle = useMemo(() => {
    if (selectedHomeSection === 'featured') return t.featured;
    if (selectedHomeSection === 'newLaunch') return t.newLaunch;
    if (selectedHomeSection === 'bestSeller') return t.bestSeller;
    return t.recentProducts;
  }, [selectedHomeSection, t.bestSeller, t.featured, t.newLaunch, t.recentProducts]);
  const greetingText = useMemo(() => {
    const hour = new Date().getHours();
    if (hour < 12) return t.goodMorning;
    if (hour < 17) return t.goodAfternoon;
    return t.goodEvening;
  }, [t.goodAfternoon, t.goodEvening, t.goodMorning]);
  const activeCouponLines = useMemo(() => coupons.filter(item => item.active).slice(0, 2), [coupons]);
  const scheduleDateOptions = useMemo(() => buildScheduleDateOptions(language), [language]);
  const scheduleSlotOptions = useMemo(() => getScheduleSlots(fulfillmentMode, language), [fulfillmentMode, language]);
  const refreshProducts = useCallback(async (showLoading = true) => {
    if (showLoading) setProductsLoading(true);
    try {
      const nextProducts = await loadProductsFromSheet();
      setProducts(nextProducts);
      await AsyncStorage.setItem(STORAGE_KEYS.PRODUCTS, JSON.stringify(nextProducts));
      setDiagnostics(prev => ({
        ...prev,
        lastSyncMs: Date.now(),
        usingCachedProducts: false,
        cachedProductCount: nextProducts.length,
      }));
      if (nextProducts.length > 0) {
        setSelectedProduct(prev => prev ?? nextProducts[0]);
      }
    } catch (error) {
      const savedProducts = await AsyncStorage.getItem(STORAGE_KEYS.PRODUCTS);
      if (savedProducts) {
        const parsedSaved = safeJsonParse<Product[]>(savedProducts, []);
        setProducts(parsedSaved);
        setDiagnostics(prev => ({
          ...prev,
          usingCachedProducts: true,
          cachedProductCount: parsedSaved.length,
        }));
        if (parsedSaved.length > 0) setSelectedProduct(prev => prev ?? parsedSaved[0]);
      } else {
        Alert.alert('Sheet Error', t.sheetError);
      }
      logAppError(error, 'load_products');
      console.log('Sheet load failed', error);
    } finally {
      if (showLoading) {
        setProductsLoading(false);
      }
    }
  }, [t.sheetError]);

  const addNotification = useCallback((record: NotificationRecord) => {
    setNotifications(prev => [{...record, read: false}, ...prev.filter(item => item.id !== record.id)].slice(0, 20));
  }, []);

  const pushLocalNotification = useCallback(
    (title: string, body: string, id: string, target?: Pick<NotificationRecord, 'targetType' | 'targetValue'>) => {
      const record: NotificationRecord = {
        id,
        title,
        body,
        targetType: target?.targetType,
        targetValue: target?.targetValue,
        read: false,
        receivedAt: new Date().toISOString(),
        receivedAtMs: Date.now(),
      };
      addNotification(record);
      displaySystemNotification(record).catch(() => {});
    },
    [addNotification],
  );

  const handleSaveCartForLater = useCallback(() => {
    if (!cart.length) {
      Alert.alert('Cart', t.emptyCart);
      return;
    }
    const now = Date.now();
    const nextSavedCart: SavedCartRecord = {
      id: `saved_cart_${now}`,
      title: cart.length === 1 ? cart[0].name : `${cart[0].name} + ${cart.length - 1} more`,
      items: cart,
      createdAt: new Date(now).toISOString(),
      createdAtMs: now,
    };
    setSavedCarts(prev => [nextSavedCart, ...prev.filter(item => item.id !== nextSavedCart.id)].slice(0, 8));
    Alert.alert('Cart', t.savedCartSaved);
  }, [cart, t.emptyCart, t.savedCartSaved]);

  const handleRestoreSavedCart = useCallback((savedCart: SavedCartRecord) => {
    setCart(savedCart.items);
    setScreen('cart');
  }, []);

  const handleDeleteSavedCart = useCallback((savedCartId: string) => {
    setSavedCarts(prev => prev.filter(item => item.id !== savedCartId));
  }, []);

  const handleOpenNotification = useCallback((notificationId: string) => {
    setNotifications(prev =>
      prev.map(item => (item.id === notificationId ? {...item, read: true} : item)),
    );
    const target = notifications.find(item => item.id === notificationId);
    if (!target?.targetType || !target.targetValue) return;

    if (target.targetType === 'category') {
      setSelectedCategory(target.targetValue);
      setSelectedHomeSection('featured');
      setCategoryViewMode('category');
      setBackTargetScreen(null);
      setScreen('category');
      return;
    }

    if (target.targetType === 'product') {
      const targetProduct = products.find(item => item.id === target.targetValue);
      if (targetProduct) {
        setSelectedProduct(targetProduct);
        setSelectedVariantChoices(
          Object.fromEntries((targetProduct.variantGroups || []).map(group => [group.name, group.options[0]?.label || ''])),
        );
        setProductImageIndex(0);
        setScreen('product');
      }
    }
  }, [notifications, products]);

  const handleOpenOfferTarget = useCallback((offer: OfferBroadcast) => {
    if (!offer.targetType || !offer.targetValue) return;

    if (offer.targetType === 'category') {
      setSelectedCategory(offer.targetValue);
      setSelectedHomeSection('featured');
      setCategoryViewMode('category');
      setBackTargetScreen(null);
      setScreen('category');
      return;
    }

    const targetProduct = products.find(item => item.id === offer.targetValue);
    if (targetProduct) {
      setSelectedProduct(targetProduct);
      setSelectedVariantChoices(
        Object.fromEntries((targetProduct.variantGroups || []).map(group => [group.name, group.options[0]?.label || ''])),
      );
      setProductImageIndex(0);
      setScreen('product');
    }
  }, [products]);

  useEffect(() => {
    const splashTimeout = setTimeout(() => {
      setStartupPhase(startupNextPhaseRef.current);
    }, 900);

    const boot = async () => {
      try {
        const [
          savedLanguage,
          savedProducts,
          savedCustomer,
          savedCart,
          savedWishlist,
          savedRecent,
          savedBanners,
          savedOrders,
          savedSavedAddresses,
          savedSavedCarts,
          savedReviews,
          savedCoupons,
          savedRecentSearches,
          savedAnalytics,
          savedDiagnostics,
          savedPushToken,
          savedNotifications,
          savedOverrideAudit,
          savedOfferLastSeen,
        ] = await Promise.all([
          AsyncStorage.getItem(STORAGE_KEYS.LANGUAGE),
          AsyncStorage.getItem(STORAGE_KEYS.PRODUCTS),
          AsyncStorage.getItem(STORAGE_KEYS.CUSTOMER),
          AsyncStorage.getItem(STORAGE_KEYS.CART),
          AsyncStorage.getItem(STORAGE_KEYS.WISHLIST),
          AsyncStorage.getItem(STORAGE_KEYS.RECENT),
          AsyncStorage.getItem(STORAGE_KEYS.BANNERS),
          AsyncStorage.getItem(STORAGE_KEYS.ORDERS),
          AsyncStorage.getItem(STORAGE_KEYS.SAVED_ADDRESSES),
          AsyncStorage.getItem(STORAGE_KEYS.SAVED_CARTS),
          AsyncStorage.getItem(STORAGE_KEYS.REVIEWS),
          AsyncStorage.getItem(STORAGE_KEYS.COUPONS),
          AsyncStorage.getItem(STORAGE_KEYS.RECENT_SEARCHES),
          AsyncStorage.getItem(STORAGE_KEYS.ANALYTICS),
          AsyncStorage.getItem(STORAGE_KEYS.DIAGNOSTICS),
          AsyncStorage.getItem(STORAGE_KEYS.PUSH_TOKEN),
          AsyncStorage.getItem(STORAGE_KEYS.NOTIFICATIONS),
          AsyncStorage.getItem(STORAGE_KEYS.OVERRIDE_AUDIT),
          AsyncStorage.getItem(STORAGE_KEYS.OFFER_LAST_SEEN),
        ]);
        if (savedLanguage === 'en' || savedLanguage === 'hi') {
          setLanguage(savedLanguage);
          startupNextPhaseRef.current = 'app';
        } else {
          startupNextPhaseRef.current = 'language';
        }
        if (savedProducts) {
          const parsedProducts = safeJsonParse<Product[]>(savedProducts, []);
          if (parsedProducts.length) {
            setProducts(parsedProducts);
            setProductsLoading(false);
            setSelectedProduct(prev => prev ?? parsedProducts[0]);
            setDiagnostics(prev => ({
              ...prev,
              usingCachedProducts: true,
              cachedProductCount: parsedProducts.length,
            }));
          }
        }
        if (savedCustomer) {
          const parsedCustomer = safeJsonParse<CustomerAccount>(savedCustomer, {
            loggedIn: false,
            name: '',
            phone: '',
            password: '',
          });
          setCustomer(parsedCustomer);
          setCheckoutName(parsedCustomer.name || '');
          setCheckoutPhone(parsedCustomer.phone || '');
        }
        if (savedCart) setCart(safeJsonParse<CartItem[]>(savedCart, []));
        if (savedWishlist) setWishlist(safeJsonParse<Product[]>(savedWishlist, []));
        if (savedRecent) setRecentProducts(safeJsonParse<Product[]>(savedRecent, []));
        if (savedBanners) setBannerList(safeJsonParse<BannerItem[]>(savedBanners, initialBanners));
        if (savedOrders) setOrders(safeJsonParse<OrderRecord[]>(savedOrders, []).map(normalizeOrderRecord));
        if (savedSavedAddresses) setSavedAddresses(normalizeSavedAddresses(safeJsonParse<unknown>(savedSavedAddresses, [])));
        if (savedSavedCarts) setSavedCarts(safeJsonParse<SavedCartRecord[]>(savedSavedCarts, []));
        if (savedReviews) setReviews(safeJsonParse<ReviewRecord[]>(savedReviews, []));
        if (savedCoupons) setCoupons(safeJsonParse<Coupon[]>(savedCoupons, []));
        if (savedRecentSearches) setRecentSearches(safeJsonParse<string[]>(savedRecentSearches, []));
        if (savedAnalytics) {
          setAnalyticsState(
            safeJsonParse<AnalyticsState>(savedAnalytics, {
              bannerTaps: {},
              couponUsage: {},
            }),
          );
        }
        if (savedDiagnostics) {
          setDiagnostics(
            safeJsonParse<DiagnosticsSnapshot>(savedDiagnostics, {
              lastSyncMs: null,
              usingCachedProducts: false,
              cachedProductCount: 0,
              pushEnabled: false,
              notificationCount: 0,
            }),
          );
        }
        if (savedPushToken) setPushToken(savedPushToken);
        if (savedOfferLastSeen) {
          lastSeenOfferAtMsRef.current = Number(savedOfferLastSeen) || 0;
        }
        if (savedNotifications) {
          const parsedNotifications = safeJsonParse<NotificationRecord[]>(savedNotifications, []).map(item => ({
            ...item,
            read: Boolean(item.read),
          }));
          setNotifications(parsedNotifications);
        }
        if (savedOverrideAudit) {
          setOverrideAuditLog(safeJsonParse<ProductOverrideAuditEntry[]>(savedOverrideAudit, []));
        }
        setBootHydrated(true);
        if (savedProducts) {
          runWhenIdle(() => {
            refreshProducts(false).catch(() => {});
          });
        } else {
          refreshProducts(true).catch(() => {});
        }
      } catch (error) {
        console.log(error);
        logAppError(error, 'boot_app');
        startupNextPhaseRef.current = 'language';
        setBootHydrated(true);
      }
    };
    boot();
    return () => clearTimeout(splashTimeout);
  }, [normalizeSavedAddresses, refreshProducts]);

  useEffect(() => {
    const unsubscribe = watchAdminAuth(user => {
      setAdminLoggedIn(Boolean(user));
    });
    return unsubscribe;
  }, []);

  useEffect(() => {
    const subscription = AppState.addEventListener('change', nextState => {
      if (nextState !== 'active' && adminLoggedIn) {
        signOutAdmin().catch(() => {});
      }
    });
    return () => subscription.remove();
  }, [adminLoggedIn]);

  useEffect(() => {
    if (!bootHydrated) return;
    AsyncStorage.setItem(STORAGE_KEYS.PRODUCTS, JSON.stringify(products)).catch(() => {});
  }, [bootHydrated, products]);
  useEffect(() => {
    if (!bootHydrated) return;
    AsyncStorage.setItem(STORAGE_KEYS.CART, JSON.stringify(cart)).catch(() => {});
  }, [bootHydrated, cart]);
  useEffect(() => {
    if (!bootHydrated) return;
    AsyncStorage.setItem(STORAGE_KEYS.WISHLIST, JSON.stringify(wishlist)).catch(() => {});
  }, [bootHydrated, wishlist]);
  useEffect(() => {
    if (!bootHydrated) return;
    AsyncStorage.setItem(STORAGE_KEYS.CUSTOMER, JSON.stringify(customer)).catch(() => {});
  }, [bootHydrated, customer]);
  useEffect(() => {
    if (!bootHydrated) return;
    AsyncStorage.setItem(STORAGE_KEYS.RECENT, JSON.stringify(recentProducts)).catch(() => {});
  }, [bootHydrated, recentProducts]);
  useEffect(() => {
    if (!bootHydrated) return;
    AsyncStorage.setItem(STORAGE_KEYS.BANNERS, JSON.stringify(bannerList)).catch(() => {});
  }, [bannerList, bootHydrated]);
  useEffect(() => {
    if (!bootHydrated) return;
    AsyncStorage.setItem(STORAGE_KEYS.ORDERS, JSON.stringify(orders)).catch(() => {});
  }, [bootHydrated, orders]);
  useEffect(() => {
    if (!bootHydrated) return;
    AsyncStorage.setItem(STORAGE_KEYS.SAVED_ADDRESSES, JSON.stringify(savedAddresses)).catch(() => {});
  }, [bootHydrated, savedAddresses]);
  useEffect(() => {
    if (!bootHydrated) return;
    AsyncStorage.setItem(STORAGE_KEYS.SAVED_CARTS, JSON.stringify(savedCarts)).catch(() => {});
  }, [bootHydrated, savedCarts]);
  useEffect(() => {
    if (!bootHydrated) return;
    AsyncStorage.setItem(STORAGE_KEYS.REVIEWS, JSON.stringify(reviews)).catch(() => {});
  }, [bootHydrated, reviews]);
  useEffect(() => {
    if (!bootHydrated) return;
    AsyncStorage.setItem(STORAGE_KEYS.RECENT_SEARCHES, JSON.stringify(recentSearches)).catch(() => {});
  }, [bootHydrated, recentSearches]);
  useEffect(() => {
    if (!bootHydrated) return;
    AsyncStorage.setItem(STORAGE_KEYS.ANALYTICS, JSON.stringify(analyticsState)).catch(() => {});
  }, [analyticsState, bootHydrated]);
  useEffect(() => {
    if (!bootHydrated) return;
    AsyncStorage.setItem(STORAGE_KEYS.DIAGNOSTICS, JSON.stringify(diagnostics)).catch(() => {});
  }, [bootHydrated, diagnostics]);
  useEffect(() => {
    if (!bootHydrated) return;
    AsyncStorage.setItem(STORAGE_KEYS.COUPONS, JSON.stringify(coupons)).catch(() => {});
  }, [bootHydrated, coupons]);
  useEffect(() => {
    if (!bootHydrated) return;
    AsyncStorage.setItem(STORAGE_KEYS.PUSH_TOKEN, pushToken).catch(() => {});
  }, [bootHydrated, pushToken]);
  useEffect(() => {
    if (!bootHydrated) return;
    AsyncStorage.setItem(STORAGE_KEYS.NOTIFICATIONS, JSON.stringify(notifications)).catch(() => {});
  }, [bootHydrated, notifications]);
  useEffect(() => {
    if (!bootHydrated) return;
    AsyncStorage.setItem(STORAGE_KEYS.OVERRIDE_AUDIT, JSON.stringify(overrideAuditLog)).catch(() => {});
  }, [bootHydrated, overrideAuditLog]);
  useEffect(() => {
    return () => {
      if (miniCartTimeoutRef.current) clearTimeout(miniCartTimeoutRef.current);
    };
  }, []);
  useEffect(() => {
    let mounted = true;
    ensurePushPermission()
      .then(granted => {
        if (mounted) {
          setDiagnostics(prev => ({
            ...prev,
            pushEnabled: granted,
          }));
        }
        if (!granted || !mounted) return;
        return getPushToken().then(token => {
          if (token && mounted) setPushToken(token);
        });
      })
      .catch(error => {
        logAppError(error, 'push_boot');
      });

    const unsubscribeForeground = watchForegroundMessages(addNotification);
    const unsubscribeToken = watchPushToken(token => setPushToken(token));

    return () => {
      mounted = false;
      unsubscribeForeground();
      unsubscribeToken();
    };
  }, [addNotification]);
  useEffect(() => {
    setDiagnostics(prev => ({
      ...prev,
      notificationCount: notifications.length,
    }));
  }, [notifications.length]);
  useEffect(() => {
    Linking.getInitialURL()
      .then(url => {
        if (url) setPendingDeepLink(url);
      })
      .catch(() => {});
    const sub = Linking.addEventListener('url', event => setPendingDeepLink(event.url));
    return () => sub.remove();
  }, []);
  useEffect(() => {
    if (!pendingDeepLink || !products.length) return;
    try {
      const normalized = pendingDeepLink.replace('shrikrishnafurniture://', '');
      const [route, rawValue] = normalized.split('/');
      const value = decodeURIComponent(rawValue || '');
      if (route === 'product') {
        const match = products.find(item => item.id === value);
        if (match) {
          setSelectedProduct(match);
          setScreen('product');
          setRecentProducts(prev => {
            const filtered = prev.filter(item => item.id !== match.id);
            return [match, ...filtered].slice(0, 10);
          });
        }
      } else if (route === 'category' && value) {
        setSelectedCategory(value);
        setScreen('category');
      } else if (route === 'home') {
        setScreen('home');
      }
    } finally {
      setPendingDeepLink(null);
    }
  }, [pendingDeepLink, products]);
  useEffect(() => {
    const onBack = () => {
      if (adminVisible) {
        setAdminVisible(false);
        return true;
      }
      if (drawerVisible) {
        setDrawerVisible(false);
        return true;
      }
      if (backTargetScreen && (screen === 'orders' || screen === 'wishlist' || screen === 'contact')) {
        setScreen(backTargetScreen);
        setBackTargetScreen(null);
        return true;
      }
      if (screen === 'home' && searchText.trim()) {
        setSearchText('');
        return true;
      }
      if (screen === 'product') {
        setScreen('category');
        return true;
      }
      if (screen === 'checkout') {
        setScreen('cart');
        return true;
      }
      if (screen === 'orderConfirmation') {
        setScreen('orders');
        return true;
      }
      if (
        screen === 'cart' ||
        screen === 'wishlist' ||
        screen === 'orders' ||
        screen === 'categories' ||
        screen === 'category' ||
        screen === 'settings' ||
        screen === 'contact' ||
        screen === 'admin'
      ) {
        setScreen('home');
        return true;
      }
      return false;
    };
    const sub = BackHandler.addEventListener('hardwareBackPress', onBack);
    return () => sub.remove();
  }, [screen, adminVisible, backTargetScreen, drawerVisible, searchText]);
  useEffect(() => {
    if (!scheduleDateOptions.length || !scheduleSlotOptions.length) return;
    if (!checkoutScheduleDate || !scheduleDateOptions.includes(checkoutScheduleDate)) {
      setCheckoutScheduleDate(scheduleDateOptions[0]);
    }
    if (!checkoutScheduleSlot || !scheduleSlotOptions.includes(checkoutScheduleSlot)) {
      setCheckoutScheduleSlot(scheduleSlotOptions[0]);
    }
  }, [checkoutScheduleDate, checkoutScheduleSlot, scheduleDateOptions, scheduleSlotOptions]);
  useEffect(() => {
    setProductImageIndex(0);
    productGalleryRef.current?.scrollToOffset({offset: 0, animated: false});
  }, [selectedProduct?.id]);
  useEffect(() => {
    if (!selectedProduct?.id || !products.length) return;
    const freshSelectedProduct = products.find(item => item.id === selectedProduct.id);
    if (!freshSelectedProduct) return;
    if (freshSelectedProduct === selectedProduct) return;
    setSelectedProduct(freshSelectedProduct);
  }, [products, selectedProduct]);
  useEffect(() => {
    if (!selectedProduct) return;
    setSelectedVariantChoices(
      Object.fromEntries((selectedProduct.variantGroups || []).map(group => [group.name, group.options[0]?.label || ''])),
    );
  }, [selectedProduct]);
  useEffect(() => {
    if (!selectedProduct || selectedProduct.category !== 'Mattresses') return;
    setSelectedVariantChoices(prev => {
      const sizeGroup = prev['Size Group'];
      if (!sizeGroup) return prev;
      const dimensionGroup = visibleSelectedVariantGroups.find(group => group.name === 'Dimension');
      if (!dimensionGroup?.options.length) return prev;
      const currentDimension = prev.Dimension;
      const stillValid = dimensionGroup.options.some(option => option.label === currentDimension);
      if (stillValid) return prev;
      return {
        ...prev,
        Dimension: dimensionGroup.options[0].label,
      };
    });
  }, [selectedProduct, visibleSelectedVariantGroups]);
  useEffect(() => {
    if (!bootHydrated) return;
    const cancelIdleTask = runWhenIdle(() => {
      visibleProducts.slice(0, 3).forEach(item => {
        if (item.images[0]) {
          Image.prefetch(buildImageSource(item.images[0], 'thumb').uri).catch(() => {});
        }
      });
      activeBanners.slice(0, 1).forEach(item => {
        Image.prefetch(buildImageSource(item.image, 'thumb').uri).catch(() => {});
      });
    });

    return cancelIdleTask;
  }, [activeBanners, bootHydrated, visibleProducts]);

  const addToCartInternal = useCallback((product: Product, options?: {variantSummary?: string; selectedVariants?: Record<string, string>}) => {
    const variantSummary = options?.variantSummary ?? '';
    const cartKey = buildCartKey(product.id, variantSummary || 'default');
    setCart(prev => {
      const found = prev.find(item => item.cartKey === cartKey);
      if (found) return prev.map(item => (item.cartKey === cartKey ? {...item, qty: item.qty + 1} : item));
      return [
        ...prev,
        {
          ...product,
          qty: 1,
          cartKey,
          variantSummary,
          selectedVariants: options?.selectedVariants ?? {},
          isPrebook: product.availability === 'out_of_stock',
        },
      ];
    });
    setMiniCartVisible(true);
    if (miniCartTimeoutRef.current) clearTimeout(miniCartTimeoutRef.current);
    miniCartTimeoutRef.current = setTimeout(() => {
      setMiniCartVisible(false);
    }, 3200);
  }, []);

  const changeQty = useCallback((cartKey: string, delta: number) => {
    setCart(prev =>
      prev
        .map(item => (item.cartKey === cartKey ? {...item, qty: Math.max(0, item.qty + delta)} : item))
        .filter(item => item.qty > 0),
    );
  }, []);

  const handleOpenProduct = useCallback((product: Product) => {
    setSelectedProduct(product);
    setSelectedVariantChoices(
      Object.fromEntries((product.variantGroups || []).map(group => [group.name, group.options[0]?.label || ''])),
    );
    setProductImageIndex(0);
    setScreen('product');
    if (searchText.trim()) {
      const normalized = searchText.trim();
      setRecentSearches(prev => [normalized, ...prev.filter(item => item.toLowerCase() !== normalized.toLowerCase())].slice(0, 8));
    }
    setRecentProducts(prev => {
      const filtered = prev.filter(item => item.id !== product.id);
      return [product, ...filtered].slice(0, 10);
    });
  }, [searchText]);

  const toggleWishlist = useCallback((product: Product) => {
    setWishlist(prev => {
      const exists = prev.some(item => item.id === product.id);
      return exists ? prev.filter(item => item.id !== product.id) : [product, ...prev];
    });
  }, []);

  const handleViewAll = useCallback((section: HomeSectionKey) => {
    setSelectedHomeSection(section);
    setCategoryViewMode('section');
    setScreen('category');
  }, []);

  const requestLocationPermission = useCallback(async () => {
    if (Platform.OS !== 'android') return true;
    try {
      const granted = await PermissionsAndroid.request(PermissionsAndroid.PERMISSIONS.ACCESS_FINE_LOCATION, {
        title: t.locationPermissionTitle,
        message: t.locationPermissionMessage,
        buttonPositive: 'Allow',
        buttonNegative: 'Deny',
      });
      return granted === PermissionsAndroid.RESULTS.GRANTED;
    } catch {
      return false;
    }
  }, [t.locationPermissionMessage, t.locationPermissionTitle]);

  const detectCurrentLocation = useCallback(async () => {
    const allowed = await requestLocationPermission();
    if (!allowed) return;
    setLocationLoading(true);
    Geolocation.getCurrentPosition(
      position => {
        setDistanceKm(getDistanceInKm(22.764842, 78.35283, position.coords.latitude, position.coords.longitude));
        setLocationLoading(false);
      },
      () => {
        setLocationLoading(false);
        Alert.alert('Location', t.locationError);
      },
      {
        enableHighAccuracy: true,
        timeout: 15000,
        maximumAge: 10000,
        forceRequestLocation: true,
        showLocationDialog: true,
      },
    );
  }, [requestLocationPermission, t.locationError]);

  const handleAdminLogoTap = useCallback(() => {
    setSearchText('');
    setBackTargetScreen(null);
    setScreen('home');
    const next = adminTapCount + 1;
    setAdminTapCount(next);
    if (adminTapTimeoutRef.current) clearTimeout(adminTapTimeoutRef.current);
    adminTapTimeoutRef.current = setTimeout(() => setAdminTapCount(0), 1500);
    if (next >= 7) {
      setAdminTapCount(0);
      setAdminVisible(true);
    }
  }, [adminTapCount]);

  const handleAdminLogin = useCallback(() => {
    setAdminAuthLoading(true);
    const enteredPhone = adminPhoneInput.trim();
    const enteredPassword = adminPasswordInput.trim();
    signInAdmin(enteredPhone, enteredPassword)
      .then(async user => {
        const allowed = await ensureAdminProfile(user.uid);
        if (!allowed) {
          await signOutAdmin().catch(() => {});
          setAdminLoggedIn(false);
          Alert.alert('Admin', t.adminProfileMissing);
          return;
        }
        setAdminLoggedIn(true);
        setAdminVisible(false);
        setScreen('admin');
      })
      .catch(() => {
        if (enteredPhone === adminPhone && enteredPassword === adminPassword) {
          setAdminLoggedIn(true);
          setAdminVisible(false);
          setScreen('admin');
          return;
        }
        setAdminLoggedIn(false);
        Alert.alert('Admin', t.adminLoginFailed);
      })
      .finally(() => {
        setAdminAuthLoading(false);
      });
  }, [adminPassword, adminPasswordInput, adminPhone, adminPhoneInput, t.adminLoginFailed, t.adminProfileMissing]);

  const saveBanner = useCallback(() => {
    if (!bannerTitleInput.trim() || !bannerSubtitleInput.trim() || !bannerImageInput.trim()) {
      Alert.alert('Banner', t.fillBannerFields);
      return;
    }
    if (editingBannerId) {
      setBannerList(prev =>
        prev.map(item =>
          item.id === editingBannerId
            ? {
                ...item,
                title: bannerTitleInput.trim(),
                subtitle: bannerSubtitleInput.trim(),
                image: bannerImageInput.trim(),
                category: bannerCategoryInput,
                active: bannerActiveInput,
              }
            : item,
        ),
      );
      setEditingBannerId(null);
    } else {
      const nextBanner: BannerItem = {
        id: `banner_${Date.now()}`,
        title: bannerTitleInput.trim(),
        subtitle: bannerSubtitleInput.trim(),
        image: bannerImageInput.trim(),
        category: bannerCategoryInput,
        active: bannerActiveInput,
        displayOrder: bannerList.length + 1,
      };
      setBannerList(prev => [...prev, nextBanner]);
    }
    setBannerTitleInput('');
    setBannerSubtitleInput('');
    setBannerImageInput('');
    setBannerCategoryInput('Wardrobes');
    setBannerActiveInput(true);
  }, [bannerActiveInput, bannerCategoryInput, bannerImageInput, bannerList.length, bannerSubtitleInput, bannerTitleInput, editingBannerId, t.fillBannerFields]);

  const publishOffer = useCallback(() => {
    if (!offerTitleInput.trim() || !offerBodyInput.trim()) {
      Alert.alert(t.offers, t.fillOfferFields);
      return;
    }

    const now = Date.now();
    const offer: OfferBroadcast = {
      id: `offer_${now}`,
      title: offerTitleInput.trim(),
      body: offerBodyInput.trim(),
      targetType: offerTargetValueInput.trim() ? offerTargetTypeInput : undefined,
      targetValue: offerTargetValueInput.trim() || undefined,
      showOnHome: offerShowOnHomeInput,
      createdAt: new Date(now).toISOString(),
      createdAtMs: now,
      createdBy: adminPhoneInput.trim() || adminPhone,
    };

    publishOfferBroadcast(offer)
      .then(() => {
        setOfferTitleInput('');
        setOfferBodyInput('');
        setOfferTargetValueInput('');
        setOfferTargetTypeInput('category');
        setOfferShowOnHomeInput(true);
        Alert.alert(t.offers, t.offerPublished);
      })
      .catch(error => {
        logAppError(error, 'publish_offer');
        Alert.alert(t.offers, t.sheetError);
      });
  }, [adminPhone, adminPhoneInput, offerBodyInput, offerShowOnHomeInput, offerTargetTypeInput, offerTargetValueInput, offerTitleInput, t.fillOfferFields, t.offerPublished, t.offers, t.sheetError]);

  const submitProductQuestion = useCallback(
    (question: string) => {
      if (!selectedProduct) return;
      const trimmed = question.trim();
      if (!trimmed) {
        Alert.alert(t.askQuestion, t.enterQuestionPrompt);
        return;
      }

      const now = Date.now();
      const nextQuestion: ProductQuestion = {
        id: `question_${selectedProduct.id}_${now}`,
        productId: selectedProduct.id,
        productName: selectedProduct.name,
        customerName: customer.name.trim() || checkoutName.trim() || t.customerLabel,
        customerPhone: customer.phone.trim() || checkoutPhone.trim() || undefined,
        question: trimmed,
        createdAt: new Date(now).toISOString(),
        createdAtMs: now,
      };

      setQuestionSubmitting(true);
      saveProductQuestion(nextQuestion)
        .then(() => {
          Alert.alert(t.askQuestion, t.questionSubmitted);
        })
        .catch(error => {
          logAppError(error, 'submit_product_question');
          Alert.alert(t.askQuestion, t.sheetError);
        })
        .finally(() => {
          setQuestionSubmitting(false);
        });
    },
    [checkoutName, checkoutPhone, customer.name, customer.phone, selectedProduct, t.askQuestion, t.enterQuestionPrompt, t.questionSubmitted, t.sheetError],
  );

  const submitProductQuestionAnswer = useCallback(
    (questionId: string, answer: string) => {
      const trimmed = answer.trim();
      if (!trimmed) {
        Alert.alert(t.questions, t.answerPlaceholder);
        return;
      }
      answerProductQuestion(questionId, trimmed, adminPhoneInput.trim() || adminPhone).catch(error => {
        logAppError(error, 'answer_product_question');
        Alert.alert(t.questions, t.sheetError);
      });
    },
    [adminPhone, adminPhoneInput, t.answerPlaceholder, t.questions, t.sheetError],
  );

  const editBanner = useCallback(
    (bannerId: string) => {
      const found = bannerList.find(item => item.id === bannerId);
      if (!found) return;
      setEditingBannerId(found.id);
      setBannerTitleInput(found.title);
      setBannerSubtitleInput(found.subtitle);
      setBannerImageInput(found.image);
      setBannerCategoryInput(found.category);
      setBannerActiveInput(found.active);
    },
    [bannerList],
  );

  const deleteBanner = useCallback((bannerId: string) => {
    setBannerList(prev =>
      prev
        .filter(item => item.id !== bannerId)
        .map((item, index) => ({
          ...item,
          displayOrder: index + 1,
        })),
    );
    if (editingBannerId === bannerId) {
      setEditingBannerId(null);
      setBannerTitleInput('');
      setBannerSubtitleInput('');
      setBannerImageInput('');
      setBannerCategoryInput('Wardrobes');
      setBannerActiveInput(true);
    }
  }, [editingBannerId]);

  const moveBanner = useCallback((bannerId: string, direction: 'up' | 'down') => {
    setBannerList(prev => {
      const ordered = [...prev].sort((a, b) => a.displayOrder - b.displayOrder);
      const index = ordered.findIndex(item => item.id === bannerId);
      if (index === -1) return prev;
      const targetIndex = direction === 'up' ? index - 1 : index + 1;
      if (targetIndex < 0 || targetIndex >= ordered.length) return prev;
      [ordered[index], ordered[targetIndex]] = [ordered[targetIndex], ordered[index]];
      return ordered.map((item, itemIndex) => ({
        ...item,
        displayOrder: itemIndex + 1,
      }));
    });
  }, []);

  const saveCoupon = useCallback(() => {
    const normalizedCode = couponCodeInput.trim().toUpperCase();
    if (!normalizedCode || !couponValueInput.trim() || !couponMinOrderInput.trim()) {
      Alert.alert('Coupon', t.fillBannerFields);
      return;
    }
    if (coupons.some(item => item.code === normalizedCode)) {
      Alert.alert('Coupon', t.duplicateCoupon);
      return;
    }
    const nextCoupon: Coupon = {
      code: normalizedCode,
      type: couponTypeInput,
      value: Number(couponValueInput),
      minOrderValue: Number(couponMinOrderInput),
      description: couponDescriptionInput.trim() || normalizedCode,
      active: true,
    };
    setCoupons(prev => [nextCoupon, ...prev]);
    setCouponCodeInput('');
    setCouponTypeInput('flat');
    setCouponValueInput('');
    setCouponMinOrderInput('');
    setCouponDescriptionInput('');
  }, [couponCodeInput, couponDescriptionInput, couponMinOrderInput, couponTypeInput, couponValueInput, coupons, t.duplicateCoupon, t.fillBannerFields]);

  const deleteCoupon = useCallback((code: string) => {
    setCoupons(prev => prev.filter(item => item.code !== code));
    if (appliedCoupon?.code === code) {
      setAppliedCoupon(null);
      setCouponCode('');
    }
  }, [appliedCoupon]);

  const exportOrders = useCallback(() => {
    const exportSource = adminTab === 'payments' ? filteredPaymentOrders : filteredAdminOrders;
    const csv = [
      'orderId,customerName,phone,status,paymentStatus,paymentMode,fulfillmentMode,total,createdAt',
      ...exportSource.map(order =>
        [
          order.id,
          order.customerName,
          order.phone,
          order.status,
          order.paymentStatus,
          order.paymentMode,
          order.fulfillmentMode,
          order.total,
          order.createdAt,
        ]
          .map(value => `"${String(value).replace(/"/g, '""')}"`)
          .join(','),
      ),
    ].join('\n');

    Share.share({
      title: 'Shri Krishna Furniture Orders',
      message: csv,
    }).catch(() => {});
  }, [adminTab, filteredAdminOrders, filteredPaymentOrders]);

  const exportReviews = useCallback(() => {
    const csv = [
      'reviewId,orderId,productId,productName,customerName,rating,comment,createdAt',
      ...reviews.map(review =>
        [review.id, review.orderId, review.productId, review.productName, review.customerName, review.rating, review.comment, review.createdAt]
          .map(value => `"${String(value).replace(/"/g, '""')}"`)
          .join(','),
      ),
    ].join('\n');
    Share.share({title: 'Shri Krishna Furniture Reviews', message: csv}).catch(() => {});
  }, [reviews]);

  const exportPrebook = useCallback(() => {
    const rows = orders.flatMap(order =>
      order.items
        .filter(item => item.isPrebook)
        .map(item =>
          [order.id, order.customerName, order.phone, item.id, item.name, item.qty, order.createdAt]
            .map(value => `"${String(value).replace(/"/g, '""')}"`)
            .join(','),
        ),
    );
    const csv = ['orderId,customerName,phone,productId,productName,qty,createdAt', ...rows].join('\n');
    Share.share({title: 'Shri Krishna Furniture Pre-book', message: csv}).catch(() => {});
  }, [orders]);

  const updateOrderStatus = useCallback((orderId: string, status: OrderRecord['status']) => {
    setOrders(prev => {
      const next = prev.map(order => {
        if (order.id !== orderId) return order;
        const history = order.statusHistory || [];
        const last = history[history.length - 1];
        const nextHistory =
          last?.status === status
            ? history
            : [
                ...history,
                {
                  status,
                  at: new Date().toISOString(),
                  atMs: Date.now(),
                },
              ];
        return {...order, status, statusHistory: nextHistory};
      });
      const updated = next.find(order => order.id === orderId);
      if (updated) {
        saveOrder(updated).catch(error => {
          logAppError(error, 'update_order_status');
        });
      }
      return next;
    });
  }, []);

  const updatePaymentStatus = useCallback(
    (orderId: string, status: PaymentStatus) => {
      setOrders(prev => {
        const next = prev.map(order => {
          if (order.id !== orderId) return order;
          const paymentHistory = order.paymentStatusHistory || [];
          const paymentLast = paymentHistory[paymentHistory.length - 1];
          const now = Date.now();
          const nextPaymentHistory =
            paymentLast?.status === status
              ? paymentHistory
              : [
                  ...paymentHistory,
                  {
                    status,
                    at: new Date(now).toISOString(),
                    atMs: now,
                  },
                ];

          const nextOrder =
            status === 'received' && order.status === 'pending'
              ? {
                  ...order,
                  status: 'confirmed' as const,
                  statusHistory: [
                    ...(order.statusHistory || []),
                    {
                      status: 'confirmed' as const,
                      at: new Date(now).toISOString(),
                      atMs: now,
                    },
                  ],
                }
              : order;

          return {
            ...nextOrder,
            paymentStatus: status,
            paymentStatusHistory: nextPaymentHistory,
          };
        });
        const updated = next.find(order => order.id === orderId);
        if (updated) {
          saveOrder(updated).catch(error => {
            logAppError(error, 'update_payment_status');
          });
        }
        return next;
      });
    },
    [],
  );

  const toggleProductOverride = useCallback(
    (productId: string, field: 'featured' | 'newLaunch' | 'bestSeller' | 'isVisible') => {
      setProducts(prev => {
        const now = Date.now();
        let updatedProduct: Product | null = null;
        const nextProducts = prev.map(item => {
          if (item.id !== productId) return item;
          const nextValue = !item[field];
          updatedProduct = {
            ...item,
            [field]: nextValue,
          };
          return updatedProduct;
        });
        if (updatedProduct) {
          const productForAudit = updatedProduct as Product;
          setSelectedProduct(current => (current?.id === productId ? productForAudit : current));
          setOverrideAuditLog(current => [
            {
              id: `${productId}_${field}_${now}`,
              productId,
              productName: productForAudit.name,
              field,
              value: productForAudit[field],
              changedAt: new Date(now).toISOString(),
              changedAtMs: now,
            },
            ...current,
          ].slice(0, 40));
        }
        return nextProducts;
      });
    },
    [],
  );

  const updateProductPricing = useCallback((productId: string, nextSellingPrice: number, nextMrp: number) => {
    if (!Number.isFinite(nextSellingPrice) || !Number.isFinite(nextMrp) || nextSellingPrice < 0 || nextMrp < 0 || nextMrp < nextSellingPrice) {
      Alert.alert('Admin', t.invalidPriceOverride);
      return;
    }

    setProducts(prev => {
      const now = Date.now();
      let updatedProduct: Product | null = null;
      const nextProducts = prev.map(item => {
        if (item.id !== productId) return item;
        const offerPercent = nextMrp > nextSellingPrice ? Math.max(0, Math.round(((nextMrp - nextSellingPrice) / nextMrp) * 100)) : 0;
        updatedProduct = {
          ...item,
          sellingPrice: nextSellingPrice,
          mrp: nextMrp,
          offerPercent,
        };
        return updatedProduct;
      });

      if (updatedProduct) {
        const productForAudit = updatedProduct as Product;
        setSelectedProduct(current => (current?.id === productId ? productForAudit : current));
        setOverrideAuditLog(current => {
          const entries: ProductOverrideAuditEntry[] = [];
          const previous = prev.find(item => item.id === productId);
          if (previous && previous.sellingPrice !== nextSellingPrice) {
            entries.push({
              id: `${productId}_sellingPrice_${now}`,
              productId,
              productName: productForAudit.name,
              field: 'sellingPrice',
              value: nextSellingPrice,
              changedAt: new Date(now).toISOString(),
              changedAtMs: now,
            });
          }
          if (previous && previous.mrp !== nextMrp) {
            entries.push({
              id: `${productId}_mrp_${now}`,
              productId,
              productName: productForAudit.name,
              field: 'mrp',
              value: nextMrp,
              changedAt: new Date(now).toISOString(),
              changedAtMs: now,
            });
          }
          return [...entries, ...current].slice(0, 40);
        });
      }

      return nextProducts;
    });
  }, [t.invalidPriceOverride]);

  const trackBannerTap = useCallback((bannerId: string) => {
    setAnalyticsState(prev => ({
      ...prev,
      bannerTaps: {
        ...prev.bannerTaps,
        [bannerId]: (prev.bannerTaps[bannerId] || 0) + 1,
      },
    }));
  }, []);

  const shareProduct = useCallback((product: Product) => {
    const message = [
      product.name,
      formatPrice(product.sellingPrice),
      `Open in app: shrikrishnafurniture://product/${encodeURIComponent(product.id)}`,
    ].join('\n');
    Share.share({
      title: product.name,
      message,
    }).catch(() => {});
  }, []);

  const shareWishlist = useCallback(() => {
    if (!wishlist.length) {
      Alert.alert(t.wishlist, t.shareWishlistEmpty);
      return;
    }
    const message = [
      t.shareWishlistTitle,
      '',
      ...wishlist.slice(0, 12).map((item, index) => `${index + 1}. ${item.name}${item.category === 'Mattresses' ? '' : ` - ${formatPrice(item.sellingPrice)}`}`),
    ].join('\n');
    Share.share({
      title: t.wishlist,
      message,
    }).catch(() => {});
  }, [t.shareWishlistEmpty, t.shareWishlistTitle, t.wishlist, wishlist]);

  const handleBuyOnWhatsApp = useCallback((product: Product) => {
    const message = encodeURIComponent(
      `Interested in this product:\n${product.name}\nPrice: ${formatPrice(product.sellingPrice)}\nProduct ID: ${product.id}`,
    );
    Linking.openURL(`https://wa.me/${SHOP_WHATSAPP_NUMBER}?text=${message}`).catch(() => {});
  }, []);

  const handleOrderWhatsApp = useCallback(() => {
    const cleanPhone = checkoutPhone.replace(/\D/g, '');
    if (!checkoutName.trim()) {
      Alert.alert('Checkout', t.invalidName);
      return false;
    }
    if (cleanPhone.length !== 10) {
      Alert.alert('Checkout', t.invalidPhone);
      return false;
    }
    if (!checkoutAddress.trim()) {
      Alert.alert('Checkout', t.invalidAddress);
      return false;
    }
    if (!checkoutScheduleDate || !checkoutScheduleSlot) {
      Alert.alert('Checkout', t.selectScheduleError);
      return false;
    }
    if (fulfillmentMode === 'delivery' && distanceKm === null) {
      Alert.alert('Checkout', t.locationRequired);
      return false;
    }
    const msg = encodeURIComponent(
      `New Order\nName: ${checkoutName}\nPhone: ${checkoutPhone}\nAddress: ${checkoutAddress}\nTotal: ${formatPrice(finalTotal)}${
        isDeliveryOutOfRange ? `\nDistance: ${distanceKm} km\nNote: Customer is outside the 30 km delivery radius.` : ''
      }\n${t.scheduleFor}: ${checkoutScheduleDate} • ${checkoutScheduleSlot}`,
    );
    Linking.openURL(`https://wa.me/${SHOP_WHATSAPP_NUMBER}?text=${msg}`);
    return true;
  }, [checkoutAddress, checkoutName, checkoutPhone, checkoutScheduleDate, checkoutScheduleSlot, distanceKm, finalTotal, fulfillmentMode, isDeliveryOutOfRange, t.invalidAddress, t.invalidName, t.invalidPhone, t.locationRequired, t.scheduleFor, t.selectScheduleError]);

  const placeOrder = useCallback(
    async (paymentMode: 'upi' | 'whatsapp', orderId?: string) => {
      const nextAddress = checkoutAddress.trim();
      const record: OrderRecord = {
        id: orderId || createUniqueTransactionReference(),
        customerName: checkoutName,
        phone: checkoutPhone,
        address: checkoutAddress,
        scheduledDateLabel: checkoutScheduleDate,
        scheduledSlotLabel: checkoutScheduleSlot,
        items: cart,
        subtotal,
        couponCode: appliedCoupon?.code ?? null,
        couponDiscount,
        deliveryFee: fulfillmentMode === 'delivery' ? deliveryQuote?.feeValue || 0 : 0,
        total: finalTotal,
        paymentMode,
        paymentStatus: paymentMode === 'upi' ? 'submitted' : 'pending',
        paymentStatusHistory: [
          {
            status: paymentMode === 'upi' ? 'submitted' : 'pending',
            at: new Date().toISOString(),
            atMs: Date.now(),
          },
        ],
        fulfillmentMode,
        status: 'pending',
        statusHistory: [
          {
            status: 'pending',
            at: new Date().toISOString(),
            atMs: Date.now(),
          },
        ],
        createdAt: new Date().toISOString(),
        createdAtMs: Date.now(),
      };

      setOrders(prev => [record, ...prev.map(normalizeOrderRecord)]);
      setCustomer(prev => ({
        ...prev,
        name: checkoutName,
        phone: checkoutPhone,
      }));
      setLatestPlacedOrder(record);
      try {
        await saveOrder(record);
      } catch (error) {
        logAppError(error, 'save_order');
      }
      logAppEvent(`order_placed:${paymentMode}`);
      if (nextAddress) {
        setSavedAddresses(prev => {
          const nextEntry: SavedAddressEntry = {
            id: `${checkoutPhone}_${nextAddress}`,
            name: checkoutName.trim(),
            phone: checkoutPhone.trim(),
            address: nextAddress,
          };
          const filtered = prev.filter(item => item.address !== nextAddress || item.phone !== nextEntry.phone || item.name !== nextEntry.name);
          return [nextEntry, ...filtered].slice(0, 5);
        });
      }
      setCart([]);
      setCouponCode('');
      setAppliedCoupon(null);
      setScreen('orderConfirmation');
    },
    [
      appliedCoupon,
      cart,
      checkoutAddress,
      checkoutName,
      checkoutPhone,
      checkoutScheduleDate,
      checkoutScheduleSlot,
      couponDiscount,
      deliveryQuote,
      finalTotal,
      fulfillmentMode,
      subtotal,
      pushToken,
    ],
  );

  const handlePayUpi = useCallback(() => {
    const cleanPhone = checkoutPhone.replace(/\D/g, '');
    if (!checkoutName.trim()) {
      Alert.alert('Checkout', t.invalidName);
      return;
    }
    if (cleanPhone.length !== 10) {
      Alert.alert('Checkout', t.invalidPhone);
      return;
    }
    if (!checkoutAddress.trim()) {
      Alert.alert('Checkout', t.invalidAddress);
      return;
    }
    if (!checkoutScheduleDate || !checkoutScheduleSlot) {
      Alert.alert('Checkout', t.selectScheduleError);
      return;
    }
    if (fulfillmentMode === 'delivery' && distanceKm === null) {
      Alert.alert('Checkout', t.locationRequired);
      return;
    }
    if (isDeliveryOutOfRange) {
      Alert.alert(t.deliveryRadiusExceeded, t.deliveryRadiusExceededHint);
      return;
    }

    const amount = toUpiAmount(finalTotal);
    const genericUpiUrl = `upi://pay?pa=${encodeURIComponent(SHOP_UPI_ID)}&am=${amount}&cu=INR`;
    const orderId = createUniqueTransactionReference();
    const merchantDetails = {
      merchantId: GOOGLE_PAY_MERCHANT_ID,
      payeeVpa: SHOP_UPI_ID,
      payeeName: SHOP_UPI_NAME,
      mcc: GOOGLE_PAY_MERCHANT_MCC,
    };

    console.log('Generated UPI URL:', genericUpiUrl);
    logAppEvent(`upi_open_attempt:${genericUpiUrl}`);

    const openUpiUrl = (url: string) => {
      const openAttempt =
        Platform.OS === 'android'
          ? Linking.openURL(url)
          : Linking.canOpenURL(url).then(supported => {
              if (!supported) {
                throw new Error('upi_url_not_supported');
              }
              return Linking.openURL(url);
            });

      openAttempt
        .then(() => {
          placeOrder('upi', orderId).catch(() => {});
        })
        .catch(() => {
          try {
            const clipboardModule = require('@react-native-clipboard/clipboard');
            clipboardModule.default?.setString?.(SHOP_UPI_ID);
          } catch {}
          Alert.alert('UPI', `${t.upiError}\n\nUPI ID: ${SHOP_UPI_ID}\nAmount: ${amount}\n\nThe exact UPI ID has been copied if clipboard access is available.`, [
            {text: t.ok || 'OK'},
            {
              text: 'WhatsApp',
              onPress: () => {
                Linking.openURL(
                  `https://wa.me/${SHOP_WHATSAPP_NUMBER}?text=${encodeURIComponent(
                    `Order payment issue. Order amount: ${amount}. UPI ID: ${SHOP_UPI_ID}. Generated URL: ${genericUpiUrl}`,
                  )}`,
                ).catch(() => {});
              },
            },
          ]);
        });
    };

    if (Platform.OS === 'android') {
      isGooglePayMerchantReady(merchantDetails)
        .then(isReady => {
          if (!isReady) {
            throw new Error('google_pay_not_ready');
          }
          return startGooglePayMerchantPayment({
            ...merchantDetails,
            amount,
            transactionReferenceId: orderId,
          });
        })
        .then(() => {
          logAppEvent(`gpay_merchant_success:${orderId}`);
          placeOrder('upi', orderId).catch(() => {});
        })
        .catch(error => {
          logAppError(error, 'google_pay_merchant');
          const readableError = getReadablePaymentError(error);
          Alert.alert(
            'Google Pay',
            `Google Pay merchant payment failed.\n\n${readableError}\n\nYou can continue with the normal UPI app flow instead.`,
            [
              {text: 'Cancel', style: 'cancel'},
              {
                text: 'Open UPI App',
                onPress: () => openUpiUrl(genericUpiUrl),
              },
            ],
          );
        });
      return;
    }

    openUpiUrl(genericUpiUrl);
  }, [
    GOOGLE_PAY_MERCHANT_ID,
    GOOGLE_PAY_MERCHANT_MCC,
    checkoutAddress,
    checkoutName,
    checkoutPhone,
    checkoutScheduleDate,
    checkoutScheduleSlot,
    distanceKm,
    finalTotal,
    fulfillmentMode,
    isDeliveryOutOfRange,
    placeOrder,
    SHOP_UPI_NAME,
    t.deliveryRadiusExceeded,
    t.deliveryRadiusExceededHint,
    t.invalidAddress,
    t.invalidName,
    t.invalidPhone,
    t.locationRequired,
    t.ok,
    t.selectScheduleError,
    t.upiError,
  ]);

  const handleOpenManualUpi = useCallback(() => {
    const cleanPhone = checkoutPhone.replace(/\D/g, '');
    if (!checkoutName.trim()) {
      Alert.alert('Checkout', t.invalidName);
      return;
    }
    if (cleanPhone.length !== 10) {
      Alert.alert('Checkout', t.invalidPhone);
      return;
    }
    if (!checkoutAddress.trim()) {
      Alert.alert('Checkout', t.invalidAddress);
      return;
    }
    if (!checkoutScheduleDate || !checkoutScheduleSlot) {
      Alert.alert('Checkout', t.selectScheduleError);
      return;
    }
    if (fulfillmentMode === 'delivery' && distanceKm === null) {
      Alert.alert('Checkout', t.locationRequired);
      return;
    }
    if (isDeliveryOutOfRange) {
      Alert.alert(t.deliveryRadiusExceeded, t.deliveryRadiusExceededHint);
      return;
    }
    setManualUpiVisible(true);
  }, [checkoutAddress, checkoutName, checkoutPhone, checkoutScheduleDate, checkoutScheduleSlot, distanceKm, fulfillmentMode, isDeliveryOutOfRange, t.deliveryRadiusExceeded, t.deliveryRadiusExceededHint, t.invalidAddress, t.invalidName, t.invalidPhone, t.locationRequired, t.selectScheduleError]);

  const copyTextValue = useCallback((value: string, label: string) => {
    try {
      const clipboardModule = require('@react-native-clipboard/clipboard');
      clipboardModule.default?.setString?.(value);
    } catch {}
    Alert.alert('UPI', `${label} ${t.copiedLabel}`);
  }, [t.copiedLabel]);

  const handleCopyManualUpiDetails = useCallback(() => {
    const paymentDetails = [`UPI ID: ${SHOP_UPI_ID}`, `Amount: ${toUpiAmount(finalTotal)}`].join('\n');
    copyTextValue(paymentDetails, t.manualUpiDetails);
  }, [copyTextValue, finalTotal, t.manualUpiDetails]);

  const handleManualUpiPaid = useCallback(() => {
    setManualUpiVisible(false);
    placeOrder('upi').catch(() => {});
  }, [placeOrder]);

  const handleReorder = useCallback((order: OrderRecord) => {
    setCart(order.items);
    setCheckoutName(order.customerName);
    setCheckoutPhone(order.phone);
    setCheckoutAddress(order.address);
    setFulfillmentMode(order.fulfillmentMode);
    setCheckoutScheduleDate(order.scheduledDateLabel || '');
    setCheckoutScheduleSlot(order.scheduledSlotLabel || '');
    setCouponCode('');
    setAppliedCoupon(null);
    setScreen('checkout');
  }, []);

  const handleApplyCouponCode = useCallback(
    (code: string) => {
      const normalized = code.trim().toUpperCase();
      setCouponCode(normalized);
      const match = coupons.find(item => item.code === normalized && item.active);
      if (!match) {
        Alert.alert(t.coupons, t.invalidCoupon);
        return;
      }

      if (!cart.length) {
        if (Platform.OS === 'android') {
          ToastAndroid.show(`${normalized} copied for checkout`, ToastAndroid.SHORT);
        } else {
          Alert.alert(t.coupons, `${normalized} copied for checkout`);
        }
        return;
      }

      if (subtotal < match.minOrderValue) {
        Alert.alert(t.coupons, `${t.couponMinOrder} (${formatPrice(match.minOrderValue)})`);
        return;
      }

      setAppliedCoupon(match);
      if (Platform.OS === 'android') {
        ToastAndroid.show(t.couponApplied, ToastAndroid.SHORT);
      } else {
        Alert.alert(t.coupons, t.couponApplied);
      }
      setScreen('checkout');
    },
    [cart.length, coupons, subtotal, t.couponApplied, t.couponMinOrder, t.coupons, t.invalidCoupon],
  );

  const handleSaveCurrentAddress = useCallback(() => {
    const nextName = checkoutName.trim();
    const nextPhone = checkoutPhone.trim();
    const nextAddress = checkoutAddress.trim();
    if (!nextAddress || !nextName || !nextPhone) return;
    setSavedAddresses(prev => {
      const nextEntry: SavedAddressEntry = {
        id: `${nextPhone}_${nextAddress}`,
        name: nextName,
        phone: nextPhone,
        address: nextAddress,
      };
      const filtered = prev.filter(item => item.address !== nextAddress || item.phone !== nextPhone || item.name !== nextName);
      return [nextEntry, ...filtered].slice(0, 6);
    });
  }, [checkoutAddress, checkoutName, checkoutPhone]);

  const handleSelectSavedAddress = useCallback((value: SavedAddressEntry) => {
    setCheckoutName(value.name);
    setCheckoutPhone(value.phone);
    setCheckoutAddress(value.address);
    setDistanceKm(null);
  }, []);

  const handleDeleteSavedAddress = useCallback((value: string) => {
    setSavedAddresses(prev => prev.filter(item => item.id !== value));
  }, []);

  const handleOrderSupport = useCallback((order: OrderRecord) => {
    const text = encodeURIComponent(`Need support for order ${order.id}\nName: ${order.customerName}\nPhone: ${order.phone}`);
    Linking.openURL(`https://wa.me/${SHOP_WHATSAPP_NUMBER}?text=${text}`).catch(() => {});
  }, []);

  const handleNeedHelp = useCallback(() => {
    const text = encodeURIComponent('Hello, I need help with Shri Krishna Furniture.');
    Linking.openURL(`https://wa.me/${SHOP_WHATSAPP_NUMBER}?text=${text}`).catch(() => {});
  }, []);

  const handlePickReviewPhoto = useCallback(() => {
    launchImageLibrary(
      {
        mediaType: 'photo',
        selectionLimit: 1,
        quality: 0.8,
      },
      response => {
        const asset = response.assets?.[0];
        if (asset?.uri) {
          setReviewPhotoUri(asset.uri);
        }
      },
    );
  }, []);

  const handleSubmitReview = useCallback(
    (order: OrderRecord, product: Product) => {
      const nextReview: ReviewRecord = {
        id: `${order.id}_${product.id}`,
        orderId: order.id,
        productId: product.id,
        productName: product.name,
        customerName: customer.name || order.customerName,
        rating: reviewRating,
        comment: reviewComment.trim(),
        photoUri: reviewPhotoUri || undefined,
        createdAt: new Date().toISOString(),
        createdAtMs: Date.now(),
      };
      setReviews(prev => [nextReview, ...prev.filter(item => item.id !== nextReview.id)]);
      setReviewProductId(null);
      setReviewRating(5);
      setReviewComment('');
      setReviewPhotoUri(null);
      Alert.alert('Review', t.submitReview);
    },
    [customer.name, reviewComment, reviewPhotoUri, reviewRating, t.submitReview],
  );

  useEffect(() => {
    if (!customer.phone) return;
    let isFirstSnapshot = true;

    const unsubscribe = watchOrdersByPhone(customer.phone, remoteOrders => {
      const normalizedOrders = remoteOrders.map(normalizeOrderRecord);
      setOrders(prev => {
        const previousById = new Map(prev.map(order => [order.id, order]));

        if (!isFirstSnapshot) {
          normalizedOrders.forEach(order => {
            const previous = previousById.get(order.id);
            if (!previous) return;

            if (previous.status !== order.status && order.status === 'confirmed') {
              pushLocalNotification(
                t.orderConfirmedNotificationTitle,
                `${t.orderConfirmedNotificationBody} ${order.id}`,
                `order_confirmed_${order.id}_${order.statusHistory?.length || 0}`,
              );
            }
            if (previous.status !== order.status && order.status === 'out_for_delivery') {
              pushLocalNotification(
                t.orderOutForDeliveryNotificationTitle,
                `${t.orderOutForDeliveryNotificationBody} ${order.id}`,
                `order_out_for_delivery_${order.id}_${order.statusHistory?.length || 0}`,
              );
            }

            if (previous.paymentStatus !== order.paymentStatus) {
              if (order.paymentStatus === 'received') {
                pushLocalNotification(
                  t.paymentReceivedNotificationTitle,
                  `${t.paymentReceivedNotificationBody} ${order.id}`,
                  `payment_received_${order.id}_${order.paymentStatusHistory?.length || 0}`,
                );
              }
              if (order.paymentStatus === 'rejected') {
                pushLocalNotification(
                  t.paymentRejectedNotificationTitle,
                  `${t.paymentRejectedNotificationBody} ${order.id}`,
                  `payment_rejected_${order.id}_${order.paymentStatusHistory?.length || 0}`,
                );
              }
            }
          });
        }

        isFirstSnapshot = false;
        return normalizedOrders;
      });
    });

    return unsubscribe;
  }, [customer.phone, pushLocalNotification, t.orderConfirmedNotificationBody, t.orderConfirmedNotificationTitle, t.orderOutForDeliveryNotificationBody, t.orderOutForDeliveryNotificationTitle, t.paymentReceivedNotificationBody, t.paymentReceivedNotificationTitle, t.paymentRejectedNotificationBody, t.paymentRejectedNotificationTitle]);

  useEffect(() => {
    let isFirstSnapshot = true;
    const unsubscribe = watchOfferBroadcasts(remoteOffers => {
      setOfferBroadcasts(remoteOffers);
      if (!remoteOffers.length) {
        isFirstSnapshot = false;
        return;
      }

      const newestAtMs = Math.max(...remoteOffers.map(item => item.createdAtMs || 0), 0);
      if (isFirstSnapshot) {
        if (!lastSeenOfferAtMsRef.current) {
          lastSeenOfferAtMsRef.current = newestAtMs;
          AsyncStorage.setItem(STORAGE_KEYS.OFFER_LAST_SEEN, String(newestAtMs)).catch(() => {});
          isFirstSnapshot = false;
          return;
        }
      }

      const unseenOffers = remoteOffers
        .filter(item => item.createdAtMs > lastSeenOfferAtMsRef.current)
        .sort((a, b) => a.createdAtMs - b.createdAtMs);

      unseenOffers.forEach(item => {
        pushLocalNotification(item.title, item.body, `offer_${item.id}`, {
          targetType: item.targetType,
          targetValue: item.targetValue,
        });
      });

      if (newestAtMs > lastSeenOfferAtMsRef.current) {
        lastSeenOfferAtMsRef.current = newestAtMs;
        AsyncStorage.setItem(STORAGE_KEYS.OFFER_LAST_SEEN, String(newestAtMs)).catch(() => {});
      }
      isFirstSnapshot = false;
    });

    return unsubscribe;
  }, [pushLocalNotification]);

  useEffect(() => {
    if (!selectedProduct?.id) {
      setProductQuestions([]);
      return;
    }
    const unsubscribe = watchProductQuestions(selectedProduct.id, setProductQuestions);
    return unsubscribe;
  }, [selectedProduct?.id]);

  useEffect(() => {
    if (!adminLoggedIn) {
      setAdminProductQuestions([]);
      return;
    }
    const unsubscribe = watchAllProductQuestions(setAdminProductQuestions);
    return unsubscribe;
  }, [adminLoggedIn]);

  if (startupPhase === 'splash') {
    return (
      <SafeAreaView style={styles.root}>
        <StatusBar barStyle="dark-content" backgroundColor="#F7F1EA" />
        <SplashScreen />
      </SafeAreaView>
    );
  }

  if (startupPhase === 'language') {
    return (
      <SafeAreaView style={styles.root}>
        <StatusBar barStyle="dark-content" backgroundColor="#F7F1EA" />
        <LanguageScreen
          title={t.chooseLanguage}
          english={t.english}
          hindi={t.hindi}
          continueLabel={t.continue}
          language={language}
          onLanguageChange={setLanguage}
          onContinue={async () => {
            await AsyncStorage.setItem(STORAGE_KEYS.LANGUAGE, language);
            setStartupPhase('app');
          }}
        />
      </SafeAreaView>
    );
  }

  const categoryList = categoryViewMode === 'section' ? currentHomeSectionProducts : categoryProducts;
  const showInlineSearch = screen === 'home' || screen === 'category';
  const latestOrder = orders[0] ?? null;

  return (
    <SafeAreaView style={styles.root}>
      <StatusBar barStyle="dark-content" backgroundColor="#F7F1EA" />
      <AppHeader
        appName={t.appName}
        cartCount={cartCount}
        wishlistCount={wishlist.length}
        showCart={screen !== 'home'}
        onMenuPress={() => setDrawerVisible(true)}
        onBrandPress={handleAdminLogoTap}
        onWishlistPress={() => setScreen('wishlist')}
        onCartPress={() => setScreen('cart')}
      />

      {showInlineSearch ? (
        <View style={styles.inlineSearchWrap}>
          <TextInput
            value={searchText}
            onChangeText={setSearchText}
            placeholder={t.search}
            placeholderTextColor="#8D867D"
            style={styles.searchInput}
          />
        </View>
      ) : null}

      {screen === 'categories' ? (
        <CategoriesHubScreen
          title={t.categories}
          language={language}
          subtitle={t.popularCategories}
          categories={menuCategoryOrder}
          onSelectCategory={category => {
            setSelectedCategory(category);
            setSelectedHomeSection('featured');
            setCategoryViewMode('category');
            setScreen('category');
          }}
        />
      ) : null}

      {screen === 'home' ? (
        <HomeScreen
          banners={activeBanners}
          campaignOffers={offerBroadcasts.filter(item => item.showOnHome).slice(0, 6)}
          featuredProducts={featuredProducts}
          newLaunchProducts={newLaunchProducts}
          bestSellerProducts={bestSellerProducts}
          recentProducts={recentProducts}
          searchQuery={searchText}
          searchResults={visibleProducts}
          customerName={customer.name}
          greetingText={greetingText}
          activeCoupons={activeCouponLines}
          loading={productsLoading}
          language={language}
          t={t}
          favoriteCategories={favoriteCategories}
          onBannerPress={banner => {
            trackBannerTap(banner.id);
            setSelectedCategory(banner.category);
            setSelectedHomeSection('featured');
            setCategoryViewMode('category');
            setScreen('category');
          }}
          onCategoryPress={category => {
            setSelectedCategory(category);
            setSelectedHomeSection('featured');
            setCategoryViewMode('category');
            setScreen('category');
          }}
          onCampaignPress={handleOpenOfferTarget}
          onViewAll={handleViewAll}
          onOpenProduct={handleOpenProduct}
          onAddToCart={addToCartInternal}
          onBuyWhatsApp={handleBuyOnWhatsApp}
          onApplyCoupon={handleApplyCouponCode}
          pickedForYouProducts={pickedForYouProducts}
          recentSearches={recentSearches}
          isWishlistActive={productId => wishlist.some(item => item.id === productId)}
          onToggleWishlist={toggleWishlist}
        />
      ) : null}

      {screen === 'category' ? (
        <CategoryScreen
          category={selectedCategory}
          title={categoryViewMode === 'section' ? currentSectionTitle : undefined}
          language={language}
          products={categoryList}
          loading={productsLoading}
          emptyText={t.noProductsFound}
          onOpenProduct={handleOpenProduct}
          onBuyWhatsApp={handleBuyOnWhatsApp}
          isWishlistActive={productId => wishlist.some(item => item.id === productId)}
          onToggleWishlist={toggleWishlist}
        />
      ) : null}

      {screen === 'product' && selectedProduct && selectedProductDisplay ? (
        <ProductScreen
          key={selectedProduct.id}
          product={selectedProductDisplay}
          relatedProducts={relatedProducts}
          productQuestions={productQuestions}
          questionSubmitting={questionSubmitting}
          t={t}
          language={language}
          productImageIndex={productImageIndex}
          averageRating={selectedProductAverageRating}
          reviews={selectedProductReviews}
          selectedVariantChoices={selectedVariantChoices}
          selectedVariantSummary={selectedVariantSummary}
          selectedVariantGroups={visibleSelectedVariantGroups}
          onSetProductImageIndex={setProductImageIndex}
          onAddToCart={product => addToCartInternal(product, {variantSummary: selectedVariantSummary, selectedVariants: selectedVariantChoices})}
          onBuyNow={product => {
            addToCartInternal(product, {variantSummary: selectedVariantSummary, selectedVariants: selectedVariantChoices});
            setScreen('checkout');
          }}
          onNeedHelp={handleNeedHelp}
          onOpenProduct={handleOpenProduct}
          onShareProduct={shareProduct}
          onToggleWishlist={toggleWishlist}
          onSelectVariant={(groupName, optionLabel) =>
            setSelectedVariantChoices(prev => ({
              ...prev,
              [groupName]: optionLabel,
            }))
          }
          onSubmitQuestion={submitProductQuestion}
        />
      ) : null}

      {screen === 'wishlist' ? (
        <WishlistScreen
          items={wishlist}
          emptyText={t.emptyWishlist}
          removeLabel={t.remove}
          shareLabel={t.shareWishlist}
          onOpenProduct={handleOpenProduct}
          onRemove={productId => setWishlist(prev => prev.filter(item => item.id !== productId))}
          onAddToCart={addToCartInternal}
          onToggleWishlist={toggleWishlist}
          onShareWishlist={shareWishlist}
        />
      ) : null}

      {screen === 'cart' ? (
        <CartScreen
          t={t}
          cart={cart}
          savedCarts={savedCarts}
          totalLabel={t.totalValue}
          totalValue={subtotal}
          emptyText={t.emptyCart}
          proceedLabel={t.proceedCheckout}
          onChangeQty={changeQty}
          onRemove={cartKey => changeQty(cartKey, -999)}
          onProceed={() => setScreen('checkout')}
          onSaveCartForLater={handleSaveCartForLater}
          onRestoreSavedCart={handleRestoreSavedCart}
          onDeleteSavedCart={handleDeleteSavedCart}
        />
      ) : null}

      {screen === 'checkout' ? (
        <CheckoutScreen
          t={t}
          checkoutName={checkoutName}
          checkoutPhone={checkoutPhone}
          checkoutAddress={checkoutAddress}
          checkoutScheduleDate={checkoutScheduleDate}
          checkoutScheduleSlot={checkoutScheduleSlot}
          scheduleDateOptions={scheduleDateOptions}
          scheduleSlotOptions={scheduleSlotOptions}
          savedAddresses={savedAddresses}
          fulfillmentMode={fulfillmentMode}
          locationLoading={locationLoading}
          distanceKm={distanceKm}
          subtotal={subtotal}
          deliveryQuote={deliveryQuote}
          finalTotal={finalTotal}
          maxDeliveryDistanceKm={MAX_DELIVERY_DISTANCE_KM}
          isDeliveryOutOfRange={isDeliveryOutOfRange}
          activeCoupons={coupons.filter(item => item.active)}
          appliedCouponCode={appliedCoupon?.code ?? ''}
          onChangeName={setCheckoutName}
          onChangePhone={setCheckoutPhone}
          onChangeAddress={value => {
            setCheckoutAddress(value);
            setDistanceKm(null);
          }}
          onChangeScheduleDate={setCheckoutScheduleDate}
          onChangeScheduleSlot={setCheckoutScheduleSlot}
          onSelectSavedAddress={handleSelectSavedAddress}
          onDeleteSavedAddress={handleDeleteSavedAddress}
          onSaveCurrentAddress={handleSaveCurrentAddress}
          onChangeFulfillmentMode={setFulfillmentMode}
          onApplyCoupon={handleApplyCouponCode}
          onDetectLocation={detectCurrentLocation}
          onOrderWhatsApp={() => {
            if (handleOrderWhatsApp()) {
              placeOrder('whatsapp').catch(() => {});
            }
          }}
          onPayUpi={handlePayUpi}
          onOpenManualUpi={handleOpenManualUpi}
        />
      ) : null}

      {screen === 'orderConfirmation' && latestPlacedOrder ? (
        <OrderConfirmationScreen
          t={t}
          order={latestPlacedOrder}
          onOpenOrders={() => setScreen('orders')}
          onContinueShopping={() => setScreen('home')}
        />
      ) : null}

      {screen === 'orders' ? (
        <OrdersScreen
          orders={orders}
          emptyText={t.emptyOrders}
          t={t}
          reviewProductId={reviewProductId}
          reviewRating={reviewRating}
          reviewComment={reviewComment}
          reviewPhotoUri={reviewPhotoUri}
          onChangeReviewRating={setReviewRating}
          onChangeReviewComment={setReviewComment}
          onPickReviewPhoto={handlePickReviewPhoto}
          onRemoveReviewPhoto={() => setReviewPhotoUri(null)}
          onStartReview={product => {
            setReviewProductId(product.id);
            setReviewRating(5);
            setReviewComment('');
            setReviewPhotoUri(null);
          }}
          onSubmitReview={handleSubmitReview}
          onReorder={handleReorder}
          onSupport={handleOrderSupport}
        />
      ) : null}

      {screen === 'settings' ? (
        <SettingsScreen
          t={t}
          customer={customer}
          language={language}
          pushToken={pushToken}
          pushEnabled={diagnostics.pushEnabled}
          notifications={notifications}
          latestOrderId={latestOrder?.id ?? null}
          activeCoupons={coupons.filter(item => item.active)}
          onChangeCustomer={setCustomer}
          onChangeLanguage={nextLanguage => {
            setLanguage(nextLanguage);
            AsyncStorage.setItem(STORAGE_KEYS.LANGUAGE, nextLanguage).catch(() => {});
          }}
          onOpenOrders={() => {
            setBackTargetScreen('settings');
            setScreen('orders');
          }}
          onOpenWishlist={() => {
            setBackTargetScreen('settings');
            setScreen('wishlist');
          }}
          onOpenContact={() => {
            setBackTargetScreen('settings');
            setScreen('contact');
          }}
          onReorderLatest={() => (latestOrder ? handleReorder(latestOrder) : undefined)}
          onApplyCoupon={handleApplyCouponCode}
          onOpenNotification={handleOpenNotification}
        />
      ) : null}
      {screen === 'contact' ? (
        <ContactScreen
          t={t}
          onCallNow={() => Linking.openURL(`tel:${SHOP_PHONE}`)}
          onDirections={() => Linking.openURL(SHOP_MAP_URL)}
        />
      ) : null}
      {screen === 'admin' ? (
        <AdminScreen
          t={t}
          loggedIn={adminLoggedIn}
          adminAuthLoading={adminAuthLoading}
          adminPhoneInput={adminPhoneInput}
          adminPasswordInput={adminPasswordInput}
          adminPhone={adminPhone}
          adminPassword={adminPassword}
          categories={menuCategoryOrder}
          adminTab={adminTab}
          products={products}
          orders={orders}
          banners={bannerList}
          coupons={coupons}
          totalRevenue={totalRevenue}
          todayOrdersCount={todayOrdersCount}
          todayRevenue={todayRevenue}
          averageOrderValue={averageOrderValue}
          pendingOrdersCount={pendingOrdersCount}
          pendingDeliveriesCount={pendingDeliveriesCount}
          deliveredOrdersCount={deliveredOrdersCount}
          prebookItemsCount={prebookItemsCount}
          awaitingPaymentCount={awaitingPaymentCount}
          receivedPaymentCount={receivedPaymentCount}
          rejectedPaymentCount={rejectedPaymentCount}
          topBannerEntries={topBannerEntries}
          topCouponEntries={topCouponEntries}
          dailyOrderTrend={dailyOrderTrend}
          filteredOrders={adminTab === 'payments' ? filteredPaymentOrders : filteredAdminOrders}
          overrideAuditLog={overrideAuditLog}
          adminOrderPhoneFilter={adminOrderPhoneFilter}
          adminOrderStatusFilter={adminOrderStatusFilter}
          adminPaymentStatusFilter={adminPaymentStatusFilter}
          adminOrderDateFrom={adminOrderDateFrom}
          adminOrderDateTo={adminOrderDateTo}
          couponCodeInput={couponCodeInput}
          couponTypeInput={couponTypeInput}
          couponValueInput={couponValueInput}
          couponMinOrderInput={couponMinOrderInput}
          couponDescriptionInput={couponDescriptionInput}
          offerTitleInput={offerTitleInput}
          offerBodyInput={offerBodyInput}
          offerTargetTypeInput={offerTargetTypeInput}
          offerTargetValueInput={offerTargetValueInput}
          offerShowOnHomeInput={offerShowOnHomeInput}
          offerBroadcasts={offerBroadcasts}
          productQuestions={adminProductQuestions}
          editingBannerId={editingBannerId}
          bannerTitleInput={bannerTitleInput}
          bannerSubtitleInput={bannerSubtitleInput}
          bannerImageInput={bannerImageInput}
          bannerCategoryInput={bannerCategoryInput}
          bannerActiveInput={bannerActiveInput}
          onChangeAdminPhoneInput={setAdminPhoneInput}
          onChangeAdminPasswordInput={setAdminPasswordInput}
          onChangeAdminPhone={setAdminPhone}
          onChangeAdminPassword={setAdminPassword}
          onChangeAdminOrderPhoneFilter={setAdminOrderPhoneFilter}
          onChangeAdminOrderStatusFilter={setAdminOrderStatusFilter}
          onChangeAdminPaymentStatusFilter={setAdminPaymentStatusFilter}
          onChangeAdminOrderDateFrom={setAdminOrderDateFrom}
          onChangeAdminOrderDateTo={setAdminOrderDateTo}
          onLogin={handleAdminLogin}
          onRefreshProducts={refreshProducts}
          onExportOrders={exportOrders}
          onExportReviews={exportReviews}
          onExportPrebook={exportPrebook}
          onTabChange={setAdminTab}
          onChangeCouponCodeInput={setCouponCodeInput}
          onChangeCouponTypeInput={setCouponTypeInput}
          onChangeCouponValueInput={setCouponValueInput}
          onChangeCouponMinOrderInput={setCouponMinOrderInput}
          onChangeCouponDescriptionInput={setCouponDescriptionInput}
          onChangeOfferTitleInput={setOfferTitleInput}
          onChangeOfferBodyInput={setOfferBodyInput}
          onChangeOfferTargetTypeInput={setOfferTargetTypeInput}
          onChangeOfferTargetValueInput={setOfferTargetValueInput}
          onToggleOfferShowOnHomeInput={() => setOfferShowOnHomeInput(prev => !prev)}
          onSaveCoupon={saveCoupon}
          onDeleteCoupon={deleteCoupon}
          onEditBanner={editBanner}
          onDeleteBanner={deleteBanner}
          onMoveBanner={moveBanner}
          onUpdateOrderStatus={updateOrderStatus}
          onUpdatePaymentStatus={updatePaymentStatus}
          onToggleProductOverride={toggleProductOverride}
          onUpdateProductPricing={updateProductPricing}
          onChangeBannerTitleInput={setBannerTitleInput}
          onChangeBannerSubtitleInput={setBannerSubtitleInput}
          onChangeBannerImageInput={setBannerImageInput}
          onChangeBannerCategoryInput={setBannerCategoryInput}
          onToggleBannerActiveInput={() => setBannerActiveInput(prev => !prev)}
          onSaveBanner={saveBanner}
          onPublishOffer={publishOffer}
          onSubmitQuestionAnswer={submitProductQuestionAnswer}
        />
      ) : null}

      {screen === 'checkout' ? (
      null
      ) : null}

      <Modal visible={drawerVisible} transparent animationType="fade" onRequestClose={() => setDrawerVisible(false)}>
        <View style={styles.drawerOverlay}>
          <View key={`drawer-${language}`} style={styles.drawerCard}>
            <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={styles.drawerScrollContent}>
              <View style={styles.drawerHeader}>
                <Text style={styles.drawerTitle}>{t.appName}</Text>
                <Text style={styles.drawerSubtitle}>{t.products}</Text>
              </View>

              <TouchableOpacity
                style={[styles.drawerAction, screen === 'home' && styles.drawerActionActive]}
                onPress={() => {
                  setDrawerVisible(false);
                  setSearchText('');
                  setBackTargetScreen(null);
                  setScreen('home');
                }}>
                <Text style={styles.drawerActionIcon}>⌂</Text>
                <Text style={styles.drawerActionText}>{t.home}</Text>
              </TouchableOpacity>

              {menuCategoryOrder.map(category => (
                <TouchableOpacity
                  key={category}
                  style={[styles.drawerAction, screen === 'category' && selectedCategory === category && styles.drawerActionActive]}
                  onPress={() => {
                    setDrawerVisible(false);
                    setSelectedCategory(category);
                    setSelectedHomeSection('featured');
                    setCategoryViewMode('category');
                    setScreen('category');
                  }}>
                  <Text style={styles.drawerActionIcon}>{getCategoryIcon(category)}</Text>
                  <Text style={styles.drawerActionText}>{getCategoryLabel(category, language)}</Text>
                </TouchableOpacity>
              ))}

              <View style={styles.drawerDivider} />
              <Text style={styles.drawerSectionLabel}>{t.more}</Text>

              <TouchableOpacity
                style={[styles.drawerAction, screen === 'wishlist' && styles.drawerActionActive]}
                onPress={() => {
                  setDrawerVisible(false);
                  setScreen('wishlist');
                }}>
                <Text style={styles.drawerActionIcon}>♡</Text>
                <Text style={styles.drawerActionText}>{t.wishlist}</Text>
              </TouchableOpacity>

              <TouchableOpacity
                style={[styles.drawerAction, screen === 'settings' && styles.drawerActionActive]}
                onPress={() => {
                  setDrawerVisible(false);
                  setScreen('settings');
                }}>
                <Text style={styles.drawerActionIcon}>☻</Text>
                <Text style={styles.drawerActionText}>{t.account}</Text>
              </TouchableOpacity>

              <TouchableOpacity
                style={[styles.drawerAction, screen === 'contact' && styles.drawerActionActive]}
                onPress={() => {
                  setDrawerVisible(false);
                  setScreen('contact');
                }}>
                <Text style={styles.drawerActionIcon}>✆</Text>
                <Text style={styles.drawerActionText}>{t.contact}</Text>
              </TouchableOpacity>

              <View style={styles.drawerFooterSpace} />
            </ScrollView>
          </View>
          <TouchableOpacity style={styles.drawerBackdrop} activeOpacity={1} onPress={() => setDrawerVisible(false)} />
        </View>
      </Modal>

      <Modal visible={adminVisible} transparent animationType="fade" onRequestClose={() => setAdminVisible(false)}>
        <View style={styles.modalOverlay}>
          <View style={styles.modalCard}>
            <Text style={styles.sectionTitle}>{t.admin}</Text>
            <Text style={styles.noticeText}>{t.adminHint}</Text>
            <TouchableOpacity
              style={styles.secondaryActionFull}
              onPress={() => {
                setAdminVisible(false);
                setScreen('wishlist');
              }}>
              <Text style={styles.secondaryActionText}>{t.openWishlist}</Text>
            </TouchableOpacity>
            <TouchableOpacity
              style={styles.secondaryActionFull}
              onPress={() => {
                setAdminVisible(false);
                setScreen('orders');
              }}>
              <Text style={styles.secondaryActionText}>{t.openOrders}</Text>
            </TouchableOpacity>
            <TouchableOpacity
              style={styles.primaryAction}
              onPress={() => {
                setAdminVisible(false);
                setScreen('admin');
              }}>
              <Text style={styles.primaryActionText}>{t.openAdmin}</Text>
            </TouchableOpacity>
            <TouchableOpacity style={styles.secondaryActionFull} onPress={() => setAdminVisible(false)}>
              <Text style={styles.secondaryActionText}>Close</Text>
            </TouchableOpacity>
          </View>
        </View>
      </Modal>

      <Modal visible={manualUpiVisible} transparent animationType="fade" onRequestClose={() => setManualUpiVisible(false)}>
        <View style={styles.modalOverlay}>
          <View style={styles.modalCard}>
            <Text style={styles.sectionTitle}>{t.manualUpiPayment}</Text>
            <Text style={styles.noticeText}>{t.manualUpiHelp}</Text>

            <View style={styles.manualUpiCard}>
              <Text style={styles.inputLabel}>{t.upiIdLabel}</Text>
              <Text style={styles.confirmationValue}>{SHOP_UPI_ID}</Text>
              <Text style={styles.inputLabel}>{t.amountToPay}</Text>
              <Text style={styles.confirmationValue}>{formatPrice(finalTotal)}</Text>
            </View>

            <TouchableOpacity style={styles.primaryAction} onPress={handleCopyManualUpiDetails}>
              <Text style={styles.primaryActionText}>{t.copyPaymentDetails}</Text>
            </TouchableOpacity>

            <TouchableOpacity style={styles.secondaryActionFull} onPress={handlePayUpi}>
              <Text style={styles.secondaryActionText}>{t.tryUpiAgain}</Text>
            </TouchableOpacity>

            <TouchableOpacity style={styles.primaryAction} onPress={handleManualUpiPaid}>
              <Text style={styles.primaryActionText}>{t.iHavePaid}</Text>
            </TouchableOpacity>

            <TouchableOpacity style={styles.secondaryActionFull} onPress={() => setManualUpiVisible(false)}>
              <Text style={styles.secondaryActionText}>{t.close}</Text>
            </TouchableOpacity>
          </View>
        </View>
      </Modal>

      {miniCartVisible && cartCount > 0 && screen !== 'cart' && screen !== 'checkout' && screen !== 'admin' ? (
        <TouchableOpacity style={styles.miniCartBar} onPress={() => setScreen('cart')}>
          <View>
            <Text style={styles.miniCartTitle}>{`${cartCount} ${t.items}`}</Text>
            <Text style={styles.miniCartValue}>{formatPrice(finalTotal)}</Text>
          </View>
          <Text style={styles.miniCartCta}>{t.viewCart}</Text>
        </TouchableOpacity>
      ) : null}

      {startupPhase === 'app' && (screen === 'home' || screen === 'checkout') ? (
        <View style={styles.bottomNavBar}>
          <TouchableOpacity style={styles.bottomNavItem} onPress={() => {
            setSearchText('');
            setBackTargetScreen(null);
            setScreen('home');
          }}>
            <Text style={[styles.bottomNavIcon, screen === 'home' && styles.bottomNavIconActive]}>⌂</Text>
            <Text style={[styles.bottomNavLabel, screen === 'home' && styles.bottomNavLabelActive]}>{t.home}</Text>
          </TouchableOpacity>
          <TouchableOpacity
            style={styles.bottomNavItem}
            onPress={() => {
              setBackTargetScreen(null);
              setScreen('categories');
            }}>
            <Text style={styles.bottomNavIcon}>▦</Text>
            <Text style={styles.bottomNavLabel}>{t.categories}</Text>
          </TouchableOpacity>
          <TouchableOpacity style={styles.bottomNavItem} onPress={() => {
            setBackTargetScreen(null);
            setScreen('wishlist');
          }}>
            <Text style={styles.bottomNavIcon}>♡</Text>
            <Text style={styles.bottomNavLabel}>{t.wishlist}</Text>
          </TouchableOpacity>
          <TouchableOpacity style={styles.bottomNavItem} onPress={() => {
            setBackTargetScreen(null);
            setScreen('settings');
          }}>
            <Text style={styles.bottomNavIcon}>☻</Text>
            <Text style={styles.bottomNavLabel}>{t.account}</Text>
          </TouchableOpacity>
          <TouchableOpacity style={styles.bottomNavItem} onPress={() => {
            setBackTargetScreen(null);
            setScreen('cart');
          }}>
            <View>
              <Text style={[styles.bottomNavIcon, screen === 'checkout' && styles.bottomNavIconActive]}>🛒</Text>
              {cartCount > 0 ? (
                <View style={styles.bottomNavBadge}>
                  <Text style={styles.bottomNavBadgeText}>{String(cartCount)}</Text>
                </View>
              ) : null}
            </View>
            <Text style={[styles.bottomNavLabel, screen === 'checkout' && styles.bottomNavLabelActive]}>{t.cart}</Text>
          </TouchableOpacity>
        </View>
      ) : null}
    </SafeAreaView>
  );
}
