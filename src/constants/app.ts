import {Dimensions, Platform, StatusBar} from 'react-native';
import {BannerItem} from '../types/app';

export const {width} = Dimensions.get('window');

export const TOP_SAFE_EXTRA = Platform.OS === 'android' ? (StatusBar.currentHeight ?? 0) + 10 : 10;
export const SEARCH_BAR_HEIGHT = 76;
export const FLOATING_BOTTOM_SAFE = Platform.OS === 'android' ? 24 : 34;
export const SAME_DAY_CUTOFF_HOUR = 17;
export const MAX_DELIVERY_DISTANCE_KM = 30;

export const SHOP_UPI_ID = '7974288238@okbizaxis';
export const SHOP_UPI_NAME = 'Shri Krishna Furniture and electronics';
export const GOOGLE_PAY_MERCHANT_ID = 'BCR2DN4TZCBIJKLC';
export const GOOGLE_PAY_MERCHANT_MCC = '5712';
export const SHOP_PHONE = '7974288238';
export const SHOP_WHATSAPP_NUMBER = '917974288238';
export const SHOP_ADDRESS =
  'Shri Krishna Furniture and Electronics, Near Ripta Mandir, Sandiya Road, Pipariya 461775';
export const SHOP_MAP_URL = 'https://maps.app.goo.gl/2sXExbSQdhmDd1Fh8';
export const SHOP_TIMING = '10:30 AM to 8:30 PM';
export const SHOP_LOCATION = {
  latitude: 22.764842,
  longitude: 78.35283,
};

export const SHEET_URL =
  'https://docs.google.com/spreadsheets/d/1BGBEFQcj_FhCMSBeEY4LpJiYQd97wboWo5ijWmJFkGg/export?format=csv&gid=556647524';

export const STORAGE_KEYS = {
  LANGUAGE: '@skf_language_v90',
  CUSTOMER: '@skf_customer_v90',
  CART: '@skf_cart_v90',
  WISHLIST: '@skf_wishlist_v90',
  RECENT: '@skf_recent_v90',
  PRODUCTS: '@skf_products_v92',
  BANNERS: '@skf_banners_v90',
  COUPONS: '@skf_coupons_v90',
  ORDERS: '@skf_orders_v90',
  SAVED_ADDRESSES: '@skf_saved_addresses_v90',
  REVIEWS: '@skf_reviews_v90',
  SAVED_CARTS: '@skf_saved_carts_v90',
  RECENT_SEARCHES: '@skf_recent_searches_v90',
  ANALYTICS: '@skf_analytics_v90',
  DIAGNOSTICS: '@skf_diagnostics_v90',
  PUSH_TOKEN: '@skf_push_token_v90',
  NOTIFICATIONS: '@skf_notifications_v90',
  OVERRIDE_AUDIT: '@skf_override_audit_v90',
  OFFER_LAST_SEEN: '@skf_offer_last_seen_v90',
} as const;

export const categoryConfigs = [
  {key: 'Wardrobes', en: 'Wardrobes', hi: 'अलमारी', icon: '🚪'},
  {key: 'Beds', en: 'Beds', hi: 'बेड', icon: '🛏️'},
  {key: 'Sofa Set', en: 'Sofa Set', hi: 'सोफा सेट', icon: '🛋️'},
  {key: 'Mattresses', en: 'Mattresses', hi: 'मैट्रेस', icon: '🛌'},
  {key: 'Dining Table Set', en: 'Dining Table Set', hi: 'डाइनिंग टेबल सेट', icon: '🍽️'},
  {key: 'Center Tables', en: 'Center Tables', hi: 'सेंटर टेबल', icon: '☕'},
  {key: 'Side Tables', en: 'Side Tables', hi: 'साइड टेबल', icon: '🪵'},
  {key: 'Dressing Tables', en: 'Dressing Tables', hi: 'ड्रेसिंग टेबल', icon: '🪞'},
  {key: 'Study Tables', en: 'Study Tables', hi: 'स्टडी टेबल', icon: '📚'},
  {key: 'Office Tables', en: 'Office Tables', hi: 'ऑफिस टेबल', icon: '💼'},
  {key: 'Plastic Chairs', en: 'Plastic Chairs', hi: 'प्लास्टिक कुर्सियाँ', icon: '🪑'},
  {key: 'Office Chairs', en: 'Office Chairs', hi: 'ऑफिस चेयर', icon: '💺'},
  {key: 'Shoe Racks', en: 'Shoe Racks', hi: 'जूता रैक', icon: '👟'},
  {key: 'Plastic Wardrobes', en: 'Plastic Wardrobes', hi: 'प्लास्टिक अलमारी', icon: '🗄️'},
  {key: 'Utility Items', en: 'Utility Items', hi: 'यूटिलिटी आइटम', icon: '🧺'},
  {key: 'Electronics', en: 'Electronics', hi: 'इलेक्ट्रॉनिक्स', icon: '🔌'},
  {key: 'TV Units', en: 'TV / Wall Units', hi: 'टीवी / वॉल यूनिट', icon: '📺'},
] as const;

export const menuCategoryOrder = categoryConfigs.map(item => item.key);

export const initialBanners: BannerItem[] = [
  {
    id: 'b1',
    title: 'Modern Wardrobes',
    subtitle: 'Premium storage for local homes',
    image:
      'https://images.unsplash.com/photo-1505693416388-ac5ce068fe85?auto=format&fit=crop&w=1200&q=80',
    category: 'Wardrobes',
    active: true,
    displayOrder: 1,
  },
  {
    id: 'b2',
    title: 'Comfort Mattresses',
    subtitle: 'Better sleep with quality support',
    image:
      'https://images.unsplash.com/photo-1494526585095-c41746248156?auto=format&fit=crop&w=1200&q=80',
    category: 'Mattresses',
    active: true,
    displayOrder: 2,
  },
  {
    id: 'b3',
    title: 'Stylish Sofas',
    subtitle: 'Premium comfort for your living room',
    image:
      'https://images.unsplash.com/photo-1555041469-a586c61ea9bc?auto=format&fit=crop&w=1200&q=80',
    category: 'Sofa Set',
    active: true,
    displayOrder: 3,
  },
];
