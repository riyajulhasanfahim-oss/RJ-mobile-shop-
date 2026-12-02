import {
  Timestamp,
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocs,
  onSnapshot,
  orderBy,
  query,
  runTransaction,
  serverTimestamp,
  setDoc,
  updateDoc,
  where,
  writeBatch,
} from 'firebase/firestore';
import { DEFAULT_BRAND_LOGO } from '../components/BrandLogo';
import {
  CATEGORIES as SEED_CATEGORIES,
  FREE_DELIVERY_THRESHOLD,
  IMAGES,
  PRODUCTS as SEED_PRODUCTS,
  PRODUCT_IMAGE_BY_ID,
  STANDARD_DELIVERY_FEE,
  buildSamePhoneGallery,
} from '../data/catalog';
import { OperationType, db, handleFirestoreError } from '../lib/firebase';
import { slugifyId } from '../lib/imageUtils';
import {
  AdminUserRecord,
  CartItem,
  CategoryMeta,
  CustomerProfile,
  Order,
  OrderCustomer,
  OrderStatus,
  OrderTrackingRecord,
  PaymentMethod,
  Product,
  PromoBanner,
  SiteSettings,
  SupportTicket,
} from '../types/store';

export const DEFAULT_PROMO_BANNERS: PromoBanner[] = [
  {
    id: 'flagships-2026',
    eyebrow: 'RJ Mobile Shop Flagship Store',
    title: 'Authentic Smartphones at',
    accentWord: 'Honest Prices',
    subtitle:
      'Official warranty flagships from Apple, Samsung, Xiaomi, Vivo, Oppo & Realme delivered across Bangladesh.',
    ctaLabel: 'Order Now',
    productId: 'samsung-galaxy-s25-ultra',
    image: IMAGES.heroFlagships,
    priceHighlight: 'Starting from ৳27,999',
  },
  {
    id: 'iphone-16-launch',
    eyebrow: 'New Arrival · Apple Collection',
    title: 'iPhone 16 Series Now in',
    accentWord: 'Ready Stock',
    subtitle:
      'Powered by the A18 chip with Camera Control, Ceramic Shield, and official Apple international warranty.',
    ctaLabel: 'Order iPhone 16',
    productId: 'iphone-16',
    image: IMAGES.iphone16,
    priceHighlight: 'From ৳89,999',
  },
  {
    id: 'samsung-s25-promo',
    eyebrow: 'Limited Special Offer · Save ৳15,000',
    title: 'Galaxy S25 Ultra',
    accentWord: 'Titanium Edition',
    subtitle:
      '200MP ProVisual camera, Snapdragon 8 Elite power, and built-in S Pen with instant cashback discount.',
    ctaLabel: 'Claim Offer',
    productId: 'samsung-galaxy-s25-ultra',
    image: IMAGES.samsungS25,
    priceHighlight: 'Now ৳1,29,999',
  },
];

export const DEFAULT_SITE_SETTINGS: SiteSettings = {
  storeName: 'RJ Mobile Shop',
  logoUrl: DEFAULT_BRAND_LOGO,
  announcementText:
    'Official Warranty Smartphones · Free Delivery Nationwide on Orders Over ৳15,000',
  announcementEnabled: false,
  hotline: '+880 1711-889900',
  whatsappNumber: '+880 1711-889900',
  supportEmail: 'support@rjmobileshop.com',
  showroomAddress: 'Bangladesh',
  openingHours: 'Sat – Thu: 10:00 AM – 9:30 PM',
  storeDescription:
    'Your trusted destination for 100% authentic smartphones and mobile accessories with official warranty, honest pricing, and express nationwide delivery.',
  insideCityName: 'Dhaka',
  insideCityDeliveryCharge: 80,
  outsideCityDeliveryCharge: 150,
  freeDeliveryThreshold: FREE_DELIVERY_THRESHOLD,
  standardDeliveryFee: STANDARD_DELIVERY_FEE,
  socialLinks: {
    facebook: 'https://facebook.com',
    instagram: 'https://instagram.com',
    youtube: 'https://youtube.com',
  },
  promoBanners: DEFAULT_PROMO_BANNERS,
};

const SEED_CATEGORY_IMAGE_MAP: Record<string, string> = {
  iphone: IMAGES.iphone16,
  samsung: IMAGES.samsungS25,
  xiaomi: IMAGES.xiaomi15,
  redmi: IMAGES.redmi14c,
  vivo: IMAGES.vivoV50,
  oppo: IMAGES.oppoReno13,
  realme: IMAGES.realmeGt7,
  tecno: IMAGES.tecnoCamon30,
  infinix: IMAGES.infinixHot50,
  oneplus: IMAGES.oneplusNord4,
  motorola: IMAGES.motoEdge50,
  honor: IMAGES.honorX9c,
  pixel: IMAGES.googlePixel9,
  accessories: IMAGES.accessoriesGan,
};

export const BANGLADESH_DISTRICTS: string[] = [
  'Dhaka',
  'Chattogram',
  'Sylhet',
  'Rajshahi',
  'Khulna',
  'Barishal',
  'Rangpur',
  'Mymensingh',
  'Gazipur',
  'Narayanganj',
  'Cumilla',
  'Bogura',
  'Jashore',
  'Cox’s Bazar',
  'Tangail',
  'Dinajpur',
  'Faridpur',
  'Narsingdi',
  'Feni',
  'Noakhali',
  'Pabna',
  'Kushtia',
  'Brahmanbaria',
  'Savar',
];

export function normalizePhoneForTracking(phone: string): string {
  const digits = (phone || '').replace(/\D/g, '');
  // Normalize Bangladeshi country code (+8801XXXXXXXXX -> 01XXXXXXXXX)
  if (digits.startsWith('880') && digits.length >= 13) {
    return digits.slice(2);
  }
  return digits;
}

export function buildTrackingKey(orderId: string, phone: string): string {
  const cleanOrderId = orderId.trim().toUpperCase().replace(/[^A-Z0-9_-]/g, '');
  const cleanPhone = normalizePhoneForTracking(phone);
  return `${cleanOrderId}__${cleanPhone}`;
}

export function maskCustomerName(fullName: string): string {
  const parts = fullName.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return 'Customer';
  if (parts.length === 1) return parts[0].slice(0, 40);
  const first = parts[0];
  const lastInitial = parts[parts.length - 1][0]?.toUpperCase() || '';
  return `${first} ${lastInitial}.`.slice(0, 80);
}

export function calculateDeliveryCharge(params: {
  subtotal: number;
  city: string;
  settings: SiteSettings;
}): {
  deliveryFee: number;
  isInsideCity: boolean;
  isFreeDelivery: boolean;
  zoneLabel: string;
} {
  const insideCityName = (params.settings.insideCityName || 'Dhaka').trim();
  const normalizedCity = (params.city || '').trim().toLowerCase();
  const isInsideCity =
    normalizedCity === insideCityName.toLowerCase() ||
    normalizedCity.includes(insideCityName.toLowerCase());

  const insideCharge = Number(params.settings.insideCityDeliveryCharge ?? 80);
  const outsideCharge = Number(params.settings.outsideCityDeliveryCharge ?? 150);
  const freeThreshold = Number(params.settings.freeDeliveryThreshold ?? FREE_DELIVERY_THRESHOLD);

  const isFreeDelivery =
    params.subtotal > 0 && freeThreshold > 0 && params.subtotal >= freeThreshold;

  const baseCharge = isInsideCity ? insideCharge : outsideCharge;
  const deliveryFee = params.subtotal <= 0 || isFreeDelivery ? 0 : baseCharge;
  const zoneLabel = isInsideCity
    ? `Inside ${insideCityName}`
    : `Outside ${insideCityName}`;

  return {
    deliveryFee,
    isInsideCity,
    isFreeDelivery,
    zoneLabel,
  };
}

function toIsoString(value: unknown): string {
  if (value instanceof Timestamp) {
    return value.toDate().toISOString();
  }
  if (typeof value === 'string') {
    return value;
  }
  return new Date().toISOString();
}

function clampString(val: unknown, maxLen: number, fallback = ''): string {
  const s = typeof val === 'string' ? val.trim() : fallback;
  return s.slice(0, maxLen);
}

function clampNumber(val: unknown, min: number, max: number, fallback = 0): number {
  const n = typeof val === 'number' && Number.isFinite(val) ? val : Number(val);
  if (!Number.isFinite(n)) return fallback;
  return Math.min(max, Math.max(min, n));
}

function sanitizeProductFields(product: Product) {
  const safeId = slugifyId(product.id || product.name);
  const regularPrice = clampNumber(product.oldPrice || product.price, 0, 10000000, 0);
  const salePrice = clampNumber(product.price, 0, 10000000, 0);
  const effectiveOldPrice = Math.max(regularPrice, salePrice);
  const computedDiscount =
    effectiveOldPrice > salePrice && effectiveOldPrice > 0
      ? Math.round(((effectiveOldPrice - salePrice) / effectiveOldPrice) * 100)
      : clampNumber(product.discountPercent, 0, 99, 0);

  const stockCount = clampNumber(product.stockCount, 0, 100000, 0);
  const inStock = Boolean(product.inStock) && stockCount > 0;

  const cleanHighlights = (product.highlights || [])
    .map((h) => clampString(h, 240))
    .filter(Boolean)
    .slice(0, 12);

  const primaryImage = clampString(product.image, 160000) || IMAGES.heroFlagships;

  const cleanGallery = (product.gallery || [])
    .filter((g) => g && g.image)
    .slice(0, 6)
    .map((g, idx) => ({
      id: clampString(g.id || `${safeId}-img-${idx + 1}`, 80),
      image: clampString(g.image, 160000),
      label: clampString(g.label || `View ${idx + 1}`, 80),
      ...(g.objectPosition ? { objectPosition: clampString(g.objectPosition, 40) } : {}),
      ...(g.scaleClass ? { scaleClass: clampString(g.scaleClass, 40) } : {}),
    }));

  if (cleanGallery.length === 0) {
    cleanGallery.push({
      id: `${safeId}-main`,
      image: primaryImage,
      label: 'Studio View',
    });
  }

  const cleanColors = (product.colors || [])
    .filter((c) => c && c.name)
    .slice(0, 12)
    .map((c) => ({
      name: clampString(c.name, 60),
      hex: clampString(c.hex || '#5B21B6', 20),
    }));

  if (cleanColors.length === 0) {
    cleanColors.push({ name: 'Standard Finish', hex: '#5B21B6' });
  }

  const cleanStorage = (product.storageOptions || [])
    .filter((s) => s && s.label)
    .slice(0, 10)
    .map((s) => ({
      label: clampString(s.label, 60),
      priceDelta: clampNumber(s.priceDelta, -500000, 500000, 0),
    }));

  if (cleanStorage.length === 0) {
    cleanStorage.push({ label: '8GB / 128GB', priceDelta: 0 });
  }

  const cleanSpecs = (product.specs || [])
    .filter((s) => s && s.label && s.value)
    .slice(0, 20)
    .map((s) => ({
      label: clampString(s.label, 60),
      value: clampString(s.value, 240),
    }));

  return {
    id: safeId,
    slug: clampString(product.slug || safeId, 140),
    name: clampString(product.name, 160) || 'Unnamed Smartphone',
    brand: clampString(product.brand, 80) || 'RJ Mobile',
    model: clampString(product.model || product.name, 120),
    category: slugifyId(product.category || 'accessories').slice(0, 64),
    price: salePrice,
    oldPrice: effectiveOldPrice,
    discountPercent: clampNumber(computedDiscount, 0, 99, 0),
    rating: clampNumber(product.rating ?? 4.8, 0, 5, 4.8),
    reviewCount: clampNumber(product.reviewCount ?? 0, 0, 1000000, 0),
    inStock,
    stockCount,
    warranty: clampString(product.warranty || '12 Months Official RJ Care Warranty', 160),
    isPopular: Boolean(product.isPopular),
    isFeatured: Boolean(product.isFeatured),
    isNewArrival: Boolean(product.isNewArrival),
    isSpecialOffer: Boolean(product.isSpecialOffer || computedDiscount >= 10),
    shortDescription:
      clampString(product.shortDescription, 2000) ||
      'Authentic smartphone available at RJ Mobile Shop with official warranty.',
    highlights: cleanHighlights,
    image: primaryImage,
    gallery: cleanGallery,
    colors: cleanColors,
    storageOptions: cleanStorage,
    specs: cleanSpecs,
  };
}

function mapDocToProduct(data: Record<string, unknown>, docId: string): Product {
  const id = String(data.id || docId);
  const rawImage = typeof data.image === 'string' ? data.image.trim() : '';
  const dedicatedSeedImage = PRODUCT_IMAGE_BY_ID[id];
  // Automatically upgrade legacy shared seed image paths while keeping custom admin uploads untouched
  const shouldUpgradeLegacySeedImage =
    Boolean(dedicatedSeedImage) &&
    (!rawImage ||
      (rawImage.startsWith('/src/assets/images/') && rawImage !== dedicatedSeedImage));
  const resolvedImage = shouldUpgradeLegacySeedImage
    ? dedicatedSeedImage
    : rawImage || IMAGES.heroFlagships;

  const rawGallery = Array.isArray(data.gallery) ? (data.gallery as Product['gallery']) : [];
  // Keep admin-uploaded custom images if present; otherwise enforce strictly 3 views of this exact phone
  const customUploadedSlides = rawGallery.filter(
    (g) =>
      g &&
      typeof g.image === 'string' &&
      g.image.trim().length > 0 &&
      !g.image.startsWith('/src/assets/images/') &&
      !g.image.startsWith('/assets/phones/')
  );

  const resolvedGallery: Product['gallery'] =
    customUploadedSlides.length >= 2
      ? customUploadedSlides.slice(0, 3)
      : buildSamePhoneGallery(id, resolvedImage);

  return {
    id,
    slug: String(data.slug || docId),
    name: String(data.name || ''),
    brand: String(data.brand || ''),
    model: typeof data.model === 'string' ? data.model : String(data.name || ''),
    category: String(data.category || 'accessories'),
    price: Number(data.price || 0),
    oldPrice: Number(data.oldPrice || 0),
    discountPercent: Number(data.discountPercent || 0),
    rating: Number(data.rating ?? 4.8),
    reviewCount: Number(data.reviewCount ?? 0),
    inStock: Boolean(data.inStock),
    stockCount: Number(data.stockCount ?? 0),
    warranty: String(data.warranty || '12 Months Official Warranty'),
    isPopular: Boolean(data.isPopular),
    isFeatured: Boolean(data.isFeatured),
    isNewArrival: Boolean(data.isNewArrival),
    isSpecialOffer: Boolean(data.isSpecialOffer),
    shortDescription: String(data.shortDescription || ''),
    highlights: Array.isArray(data.highlights) ? (data.highlights as string[]) : [],
    image: resolvedImage,
    gallery: resolvedGallery,
    colors: Array.isArray(data.colors) ? (data.colors as Product['colors']) : [],
    storageOptions: Array.isArray(data.storageOptions)
      ? (data.storageOptions as Product['storageOptions'])
      : [],
    specs: Array.isArray(data.specs) ? (data.specs as Product['specs']) : [],
    lastOrderId: typeof data.lastOrderId === 'string' ? data.lastOrderId : undefined,
    createdAt: data.createdAt ? toIsoString(data.createdAt) : undefined,
    updatedAt: data.updatedAt ? toIsoString(data.updatedAt) : undefined,
  };
}

function mapDocToCategory(data: Record<string, unknown>, docId: string): CategoryMeta {
  const id = String(data.id || docId);
  return {
    id,
    name: String(data.name || id),
    tagline: String(data.tagline || ''),
    image: String(data.image || SEED_CATEGORY_IMAGE_MAP[id] || IMAGES.heroFlagships),
    visible: data.visible !== undefined ? Boolean(data.visible) : true,
    sortOrder: Number(data.sortOrder ?? 10),
    accentFrom: String(data.accentFrom || 'from-violet-600'),
    accentTo: String(data.accentTo || 'to-blue-600'),
    createdAt: data.createdAt ? toIsoString(data.createdAt) : undefined,
    updatedAt: data.updatedAt ? toIsoString(data.updatedAt) : undefined,
  };
}

function mapDocToOrder(data: Record<string, unknown>, docId: string): Order {
  return {
    id: String(data.id || docId),
    customerId: typeof data.customerId === 'string' ? data.customerId : undefined,
    trackingKey: typeof data.trackingKey === 'string' ? data.trackingKey : undefined,
    status: (data.status as OrderStatus) || 'Pending',
    items: Array.isArray(data.items) ? (data.items as CartItem[]) : [],
    subtotal: Number(data.subtotal || 0),
    deliveryFee: Number(data.deliveryFee || 0),
    total: Number(data.total || 0),
    paymentMethod: (data.paymentMethod as PaymentMethod) || 'cod',
    customer: (data.customer as OrderCustomer) || {
      fullName: 'Customer',
      phone: '',
      city: 'Dhaka',
      address: '',
    },
    createdAt: toIsoString(data.createdAt),
    updatedAt: data.updatedAt ? toIsoString(data.updatedAt) : undefined,
  };
}

function mapDocToCustomer(data: Record<string, unknown>, docId: string): CustomerProfile {
  const createdIso = toIsoString(data.createdAt);
  return {
    uid: String(data.uid || docId),
    fullName: String(data.fullName || 'Customer'),
    email: String(data.email || ''),
    phone: String(data.phone || ''),
    city: String(data.city || 'Dhaka'),
    area: typeof data.area === 'string' ? data.area : '',
    address: String(data.address || ''),
    wishlistIds: Array.isArray(data.wishlistIds)
      ? (data.wishlistIds.filter((x) => typeof x === 'string') as string[])
      : [],
    status: (data.status as 'active' | 'suspended') || 'active',
    role: 'customer',
    memberSince: new Date(createdIso).getFullYear().toString(),
    createdAt: createdIso,
    updatedAt: data.updatedAt ? toIsoString(data.updatedAt) : undefined,
  };
}

function mapDocToSiteSettings(d: Record<string, unknown>): SiteSettings {
  const social = (d.socialLinks || {}) as Record<string, unknown>;
  const rawBanners = Array.isArray(d.promoBanners)
    ? (d.promoBanners as PromoBanner[]).filter((b) => b && b.title)
    : [];

  return {
    storeName: String(d.storeName || DEFAULT_SITE_SETTINGS.storeName),
    logoUrl:
      typeof d.logoUrl === 'string' && d.logoUrl.trim().length > 0
        ? d.logoUrl.trim()
        : DEFAULT_BRAND_LOGO,
    announcementText: String(
      d.announcementText ?? DEFAULT_SITE_SETTINGS.announcementText
    ),
    announcementEnabled: Boolean(d.announcementEnabled ?? true),
    hotline: String(d.hotline || DEFAULT_SITE_SETTINGS.hotline),
    whatsappNumber: String(d.whatsappNumber ?? DEFAULT_SITE_SETTINGS.whatsappNumber ?? ''),
    supportEmail: String(d.supportEmail || DEFAULT_SITE_SETTINGS.supportEmail),
    showroomAddress:
      typeof d.showroomAddress === 'string' &&
      d.showroomAddress.trim().length > 0 &&
      !d.showroomAddress.includes('Jamuna Future Park')
        ? d.showroomAddress.trim()
        : DEFAULT_SITE_SETTINGS.showroomAddress,
    openingHours: String(d.openingHours || DEFAULT_SITE_SETTINGS.openingHours),
    storeDescription: String(
      d.storeDescription || DEFAULT_SITE_SETTINGS.storeDescription
    ),
    insideCityName: String(d.insideCityName || DEFAULT_SITE_SETTINGS.insideCityName),
    insideCityDeliveryCharge: Number(
      d.insideCityDeliveryCharge ?? DEFAULT_SITE_SETTINGS.insideCityDeliveryCharge
    ),
    outsideCityDeliveryCharge: Number(
      d.outsideCityDeliveryCharge ?? DEFAULT_SITE_SETTINGS.outsideCityDeliveryCharge
    ),
    freeDeliveryThreshold: Number(
      d.freeDeliveryThreshold ?? DEFAULT_SITE_SETTINGS.freeDeliveryThreshold
    ),
    standardDeliveryFee: Number(
      d.standardDeliveryFee ?? DEFAULT_SITE_SETTINGS.standardDeliveryFee
    ),
    socialLinks: {
      facebook: String(social.facebook ?? DEFAULT_SITE_SETTINGS.socialLinks.facebook),
      instagram: String(social.instagram ?? DEFAULT_SITE_SETTINGS.socialLinks.instagram),
      youtube: String(social.youtube ?? DEFAULT_SITE_SETTINGS.socialLinks.youtube),
    },
    promoBanners: rawBanners.length > 0 ? rawBanners : DEFAULT_PROMO_BANNERS,
    updatedAt: d.updatedAt ? toIsoString(d.updatedAt) : undefined,
  };
}

function buildSettingsPayload(settings: SiteSettings) {
  const cleanBanners = (settings.promoBanners || [])
    .filter((b) => b && b.title)
    .slice(0, 5)
    .map((b, idx) => ({
      id: clampString(b.id || `banner-${idx + 1}`, 60),
      eyebrow: clampString(b.eyebrow || 'RJ Mobile Shop', 100),
      title: clampString(b.title, 120),
      accentWord: clampString(b.accentWord || '', 80),
      subtitle: clampString(b.subtitle || '', 260),
      ctaLabel: clampString(b.ctaLabel || 'Order Now', 40),
      image: clampString(b.image || IMAGES.heroFlagships, 145000),
      productId: clampString(b.productId || 'samsung-galaxy-s25-ultra', 120),
      priceHighlight: clampString(b.priceHighlight || '', 80),
    }));

  const insideCharge = clampNumber(settings.insideCityDeliveryCharge, 0, 50000, 80);
  const outsideCharge = clampNumber(settings.outsideCityDeliveryCharge, 0, 50000, 150);

  return {
    storeName: clampString(settings.storeName, 100) || 'RJ Mobile Shop',
    logoUrl: clampString(settings.logoUrl || '', 160000),
    announcementText: clampString(settings.announcementText, 240),
    announcementEnabled: Boolean(settings.announcementEnabled),
    hotline: clampString(settings.hotline, 40),
    whatsappNumber: clampString(settings.whatsappNumber || '', 40),
    supportEmail: clampString(settings.supportEmail, 160),
    showroomAddress: clampString(settings.showroomAddress, 240),
    openingHours: clampString(settings.openingHours || '', 120),
    storeDescription: clampString(settings.storeDescription || '', 500),
    insideCityName: clampString(settings.insideCityName || 'Dhaka', 80) || 'Dhaka',
    insideCityDeliveryCharge: insideCharge,
    outsideCityDeliveryCharge: outsideCharge,
    freeDeliveryThreshold: clampNumber(settings.freeDeliveryThreshold, 0, 1000000, 15000),
    standardDeliveryFee: clampNumber(
      settings.standardDeliveryFee ?? outsideCharge,
      0,
      50000,
      outsideCharge
    ),
    socialLinks: {
      facebook: clampString(settings.socialLinks?.facebook || '', 200),
      instagram: clampString(settings.socialLinks?.instagram || '', 200),
      youtube: clampString(settings.socialLinks?.youtube || '', 200),
    },
    promoBanners: cleanBanners,
  };
}

export const firestoreService = {
  // ---------------------------------------------------------------------------
  // Real-Time Storefront Subscriptions (Public Catalog)
  // ---------------------------------------------------------------------------
  subscribeProducts(
    onData: (products: Product[], fromFirestore: boolean) => void,
    onError?: (err: Error) => void
  ) {
    const colRef = collection(db, 'products');
    return onSnapshot(
      colRef,
      (snapshot) => {
        if (snapshot.empty) {
          onData([], false);
          return;
        }
        const items = snapshot.docs
          .map((d) => mapDocToProduct(d.data(), d.id))
          .sort((a, b) => (b.updatedAt || '').localeCompare(a.updatedAt || ''));
        onData(items, true);
      },
      (error) => {
        try {
          handleFirestoreError(error, OperationType.LIST, 'products');
        } catch (wrapped) {
          onError?.(wrapped as Error);
        }
      }
    );
  },

  subscribeCategories(
    onData: (categories: CategoryMeta[], fromFirestore: boolean) => void,
    onError?: (err: Error) => void
  ) {
    const colRef = collection(db, 'categories');
    return onSnapshot(
      colRef,
      (snapshot) => {
        if (snapshot.empty) {
          onData([], false);
          return;
        }
        const items = snapshot.docs
          .map((d) => mapDocToCategory(d.data(), d.id))
          .sort((a, b) => (a.sortOrder ?? 99) - (b.sortOrder ?? 99));
        onData(items, true);
      },
      (error) => {
        try {
          handleFirestoreError(error, OperationType.LIST, 'categories');
        } catch (wrapped) {
          onError?.(wrapped as Error);
        }
      }
    );
  },

  subscribeSiteSettings(
    onData: (settings: SiteSettings) => void,
    onError?: (err: Error) => void
  ) {
    const docRef = doc(db, 'site_settings', 'main');
    return onSnapshot(
      docRef,
      (snap) => {
        if (!snap.exists()) {
          onData(DEFAULT_SITE_SETTINGS);
          return;
        }
        onData(mapDocToSiteSettings(snap.data()));
      },
      (error) => {
        try {
          handleFirestoreError(error, OperationType.GET, 'site_settings/main');
        } catch (wrapped) {
          onError?.(wrapped as Error);
        }
      }
    );
  },

  // ---------------------------------------------------------------------------
  // Admin Subscriptions (Protected by Firestore Rules + Auth)
  // ---------------------------------------------------------------------------
  subscribeAllOrders(
    onData: (orders: Order[]) => void,
    onError?: (err: Error) => void
  ) {
    const q = query(collection(db, 'orders'), orderBy('createdAt', 'desc'));
    return onSnapshot(
      q,
      (snapshot) => {
        onData(snapshot.docs.map((d) => mapDocToOrder(d.data(), d.id)));
      },
      (error) => {
        try {
          handleFirestoreError(error, OperationType.LIST, 'orders');
        } catch (wrapped) {
          onError?.(wrapped as Error);
        }
      }
    );
  },

  subscribeCustomerOrders(
    uid: string,
    onData: (orders: Order[]) => void,
    onError?: (err: Error) => void
  ) {
    const q = query(collection(db, 'orders'), where('customerId', '==', uid));
    return onSnapshot(
      q,
      (snapshot) => {
        const list = snapshot.docs
          .map((d) => mapDocToOrder(d.data(), d.id))
          .sort((a, b) => b.createdAt.localeCompare(a.createdAt));
        onData(list);
      },
      (error) => {
        try {
          handleFirestoreError(error, OperationType.LIST, `orders?customerId=${uid}`);
        } catch (wrapped) {
          onError?.(wrapped as Error);
        }
      }
    );
  },

  subscribeCustomers(
    onData: (customers: CustomerProfile[]) => void,
    onError?: (err: Error) => void
  ) {
    const colRef = collection(db, 'customers');
    return onSnapshot(
      colRef,
      (snapshot) => {
        const list = snapshot.docs
          .map((d) => mapDocToCustomer(d.data(), d.id))
          .sort((a, b) => (b.createdAt || '').localeCompare(a.createdAt || ''));
        onData(list);
      },
      (error) => {
        try {
          handleFirestoreError(error, OperationType.LIST, 'customers');
        } catch (wrapped) {
          onError?.(wrapped as Error);
        }
      }
    );
  },

  subscribeAdminUsers(
    onData: (admins: AdminUserRecord[]) => void,
    onError?: (err: Error) => void
  ) {
    const colRef = collection(db, 'admin_users');
    return onSnapshot(
      colRef,
      (snapshot) => {
        onData(
          snapshot.docs.map((d) => {
            const data = d.data();
            return {
              uid: String(data.uid || d.id),
              email: String(data.email || ''),
              displayName: String(data.displayName || 'Admin'),
              role: (data.role as 'super_admin' | 'admin') || 'admin',
              active: Boolean(data.active),
              createdAt: data.createdAt ? toIsoString(data.createdAt) : undefined,
              updatedAt: data.updatedAt ? toIsoString(data.updatedAt) : undefined,
            };
          })
        );
      },
      (error) => {
        try {
          handleFirestoreError(error, OperationType.LIST, 'admin_users');
        } catch (wrapped) {
          onError?.(wrapped as Error);
        }
      }
    );
  },

  // ---------------------------------------------------------------------------
  // Product CRUD (Admin)
  // ---------------------------------------------------------------------------
  async upsertProduct(product: Product, isNew: boolean): Promise<string> {
    const clean = sanitizeProductFields(product);
    const ref = doc(db, 'products', clean.id);
    try {
      if (isNew) {
        await setDoc(ref, {
          ...clean,
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        });
      } else {
        const { id: _ignoredId, ...mutableFields } = clean;
        await updateDoc(ref, {
          ...mutableFields,
          updatedAt: serverTimestamp(),
        });
      }
      return clean.id;
    } catch (error) {
      handleFirestoreError(
        error,
        isNew ? OperationType.CREATE : OperationType.UPDATE,
        `products/${clean.id}`
      );
    }
  },

  async deleteProduct(productId: string): Promise<void> {
    const ref = doc(db, 'products', productId);
    try {
      await deleteDoc(ref);
    } catch (error) {
      handleFirestoreError(error, OperationType.DELETE, `products/${productId}`);
    }
  },

  // ---------------------------------------------------------------------------
  // Category CRUD (Admin)
  // ---------------------------------------------------------------------------
  async upsertCategory(category: CategoryMeta, isNew: boolean): Promise<string> {
    const safeId = slugifyId(category.id || category.name).slice(0, 64);
    const clean = {
      id: safeId,
      name: clampString(category.name, 80) || 'Category',
      tagline: clampString(category.tagline, 140),
      image: clampString(category.image || IMAGES.heroFlagships, 160000),
      visible: category.visible !== undefined ? Boolean(category.visible) : true,
      sortOrder: clampNumber(category.sortOrder ?? 10, 0, 1000, 10),
      accentFrom: clampString(category.accentFrom || 'from-violet-600', 64),
      accentTo: clampString(category.accentTo || 'to-blue-600', 64),
    };
    const ref = doc(db, 'categories', safeId);
    try {
      if (isNew) {
        await setDoc(ref, {
          ...clean,
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        });
      } else {
        const { id: _ignoredId, ...mutableFields } = clean;
        await updateDoc(ref, {
          ...mutableFields,
          updatedAt: serverTimestamp(),
        });
      }
      return safeId;
    } catch (error) {
      handleFirestoreError(
        error,
        isNew ? OperationType.CREATE : OperationType.UPDATE,
        `categories/${safeId}`
      );
    }
  },

  async deleteCategory(categoryId: string): Promise<void> {
    const ref = doc(db, 'categories', categoryId);
    try {
      await deleteDoc(ref);
    } catch (error) {
      handleFirestoreError(error, OperationType.DELETE, `categories/${categoryId}`);
    }
  },

  // ---------------------------------------------------------------------------
  // Transactional Atomic Order Creation (Authoritative Pricing + Stock Deduction)
  // ---------------------------------------------------------------------------
  async createOrderAtomic(params: {
    orderId?: string;
    customerId: string;
    items: CartItem[];
    paymentMethod: PaymentMethod;
    customer: OrderCustomer;
  }): Promise<Order> {
    if (!params.items || params.items.length === 0) {
      throw new Error('Your cart is empty. Please add a smartphone before checking out.');
    }

    const orderId =
      params.orderId && /^[A-Za-z0-9_-]{4,64}$/.test(params.orderId)
        ? params.orderId
        : `RJ-${Date.now().toString().slice(-6)}-${Math.floor(10 + Math.random() * 89)}`;

    const normalizedPhone = normalizePhoneForTracking(params.customer.phone);
    if (normalizedPhone.length < 7) {
      throw new Error('Please enter a valid mobile phone number.');
    }

    const trackingKey = buildTrackingKey(orderId, params.customer.phone);

    const cleanCustomer: OrderCustomer = {
      fullName: clampString(params.customer.fullName, 120) || 'Customer',
      phone: clampString(params.customer.phone, 40),
      city: clampString(params.customer.city, 80) || 'Dhaka',
      address: clampString(params.customer.address, 300),
      ...(params.customer.area?.trim()
        ? { area: clampString(params.customer.area, 100) }
        : {}),
      ...(params.customer.email?.trim()
        ? { email: clampString(params.customer.email, 160) }
        : {}),
      ...(params.customer.note?.trim()
        ? { note: clampString(params.customer.note, 300) }
        : {}),
    };

    const limitedItems = params.items.slice(0, 25);
    const uniqueProductIds = Array.from(new Set(limitedItems.map((i) => i.productId)));

    try {
      const createdOrder = await runTransaction(db, async (tx) => {
        // 1. ALL READS FIRST (Firestore transaction requirement)
        const orderRef = doc(db, 'orders', orderId);
        const trackingRef = doc(db, 'order_tracking', trackingKey);
        const settingsRef = doc(db, 'site_settings', 'main');

        const [orderSnap, settingsSnap, ...productSnaps] = await Promise.all([
          tx.get(orderRef),
          tx.get(settingsRef),
          ...uniqueProductIds.map((pid) => tx.get(doc(db, 'products', pid))),
        ]);

        // Duplicate submission idempotency check
        if (orderSnap.exists()) {
          throw new Error(
            `Order #${orderId} has already been submitted. Check your order history or tracking page.`
          );
        }

        const liveSettings = settingsSnap.exists()
          ? mapDocToSiteSettings(settingsSnap.data())
          : DEFAULT_SITE_SETTINGS;

        const productMap = new Map<string, Product>();
        productSnaps.forEach((snap, idx) => {
          if (snap.exists()) {
            productMap.set(uniqueProductIds[idx], mapDocToProduct(snap.data(), snap.id));
          }
        });

        // 2. VERIFY STOCK & COMPUTE AUTHORITATIVE PRICES FROM FIRESTORE
        const qtyPerProduct = new Map<string, number>();
        const authoritativeItems: CartItem[] = [];
        let authoritativeSubtotal = 0;

        for (const item of limitedItems) {
          const requestedQty = clampNumber(item.quantity, 1, 50, 1);
          const dbProduct = productMap.get(item.productId);

          if (!dbProduct) {
            throw new Error(
              `"${item.name}" is not synced to the store inventory yet. Please ask the store admin to seed the catalog from /admin.`
            );
          }

          const cumulativeQty = (qtyPerProduct.get(dbProduct.id) || 0) + requestedQty;
          if (!dbProduct.inStock || dbProduct.stockCount < cumulativeQty) {
            throw new Error(
              `Insufficient stock for ${dbProduct.name}. Only ${dbProduct.stockCount} unit(s) available.`
            );
          }
          qtyPerProduct.set(dbProduct.id, cumulativeQty);

          // Authoritative unit price from Firestore product + matching storage variant delta
          const matchedStorage = dbProduct.storageOptions.find(
            (s) => s.label === item.storage
          );
          const priceDelta = matchedStorage ? matchedStorage.priceDelta : 0;
          const authoritativeUnitPrice = Math.max(0, dbProduct.price + priceDelta);
          const authoritativeOldPrice = Math.max(
            authoritativeUnitPrice,
            dbProduct.oldPrice + priceDelta
          );

          authoritativeSubtotal += authoritativeUnitPrice * requestedQty;

          authoritativeItems.push({
            key: clampString(item.key, 160),
            productId: dbProduct.id,
            name: clampString(dbProduct.name, 160),
            brand: clampString(dbProduct.brand, 80),
            image: clampString(dbProduct.image, 160000),
            color: clampString(item.color || dbProduct.colors[0]?.name || 'Standard', 60),
            storage: clampString(
              matchedStorage?.label || dbProduct.storageOptions[0]?.label || 'Standard',
              60
            ),
            unitPrice: authoritativeUnitPrice,
            oldUnitPrice: authoritativeOldPrice,
            quantity: requestedQty,
          });
        }

        const deliveryCalc = calculateDeliveryCharge({
          subtotal: authoritativeSubtotal,
          city: cleanCustomer.city,
          settings: liveSettings,
        });

        const deliveryFee = deliveryCalc.deliveryFee;
        const total = authoritativeSubtotal + deliveryFee;
        const totalItemCount = authoritativeItems.reduce((sum, i) => sum + i.quantity, 0);
        const itemSummary = clampString(
          authoritativeItems.map((i) => `${i.name} ×${i.quantity}`).join(', '),
          240
        );

        // 3. ALL WRITES ATOMICALLY
        // 3a. Create order record
        tx.set(orderRef, {
          id: orderId,
          customerId: params.customerId,
          trackingKey,
          status: 'Pending',
          items: authoritativeItems,
          subtotal: authoritativeSubtotal,
          deliveryFee,
          total,
          paymentMethod: params.paymentMethod,
          customer: cleanCustomer,
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        });

        // 3b. Create public non-PII tracking projection
        tx.set(trackingRef, {
          trackingKey,
          orderId,
          customerId: params.customerId,
          status: 'Pending',
          customerLabel: maskCustomerName(cleanCustomer.fullName),
          city: cleanCustomer.city,
          ...(cleanCustomer.area ? { area: cleanCustomer.area } : {}),
          itemCount: totalItemCount,
          itemSummary,
          total,
          paymentMethod: params.paymentMethod,
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        });

        // 3c. Atomically deduct stock for every ordered product
        qtyPerProduct.forEach((deductQty, productId) => {
          const dbProduct = productMap.get(productId)!;
          const nextStock = Math.max(0, dbProduct.stockCount - deductQty);
          tx.update(doc(db, 'products', productId), {
            stockCount: nextStock,
            inStock: nextStock > 0,
            lastOrderId: orderId,
            updatedAt: serverTimestamp(),
          });
        });

        const nowIso = new Date().toISOString();
        return {
          id: orderId,
          customerId: params.customerId,
          trackingKey,
          status: 'Pending' as OrderStatus,
          items: authoritativeItems,
          subtotal: authoritativeSubtotal,
          deliveryFee,
          total,
          paymentMethod: params.paymentMethod,
          customer: cleanCustomer,
          createdAt: nowIso,
          updatedAt: nowIso,
        };
      });

      return createdOrder;
    } catch (error) {
      // Preserve clean business errors (insufficient stock, duplicate order, unseeded) directly
      if (
        error instanceof Error &&
        (error.message.includes('Insufficient stock') ||
          error.message.includes('already been submitted') ||
          error.message.includes('not synced to the store inventory'))
      ) {
        throw error;
      }
      handleFirestoreError(error, OperationType.WRITE, `orders/${orderId}`);
    }
  },

  // ---------------------------------------------------------------------------
  // Order Tracking Lookup (Public by exact Order ID + Phone)
  // ---------------------------------------------------------------------------
  async lookupOrderTracking(
    orderId: string,
    phone: string
  ): Promise<OrderTrackingRecord | null> {
    const trackingKey = buildTrackingKey(orderId, phone);
    if (!trackingKey || trackingKey.startsWith('__') || trackingKey.endsWith('__')) {
      return null;
    }
    const ref = doc(db, 'order_tracking', trackingKey);
    try {
      const snap = await getDoc(ref);
      if (!snap.exists()) {
        return null;
      }
      const d = snap.data();
      return {
        trackingKey: String(d.trackingKey || trackingKey),
        orderId: String(d.orderId || orderId),
        customerId: String(d.customerId || ''),
        status: (d.status as OrderStatus) || 'Pending',
        customerLabel: String(d.customerLabel || 'Customer'),
        city: String(d.city || ''),
        area: typeof d.area === 'string' ? d.area : undefined,
        itemCount: Number(d.itemCount || 1),
        itemSummary: String(d.itemSummary || ''),
        total: Number(d.total || 0),
        paymentMethod: (d.paymentMethod as PaymentMethod) || 'cod',
        createdAt: toIsoString(d.createdAt),
        updatedAt: toIsoString(d.updatedAt),
      };
    } catch (error) {
      handleFirestoreError(error, OperationType.GET, `order_tracking/${trackingKey}`);
    }
  },

  async updateOrderStatus(
    orderId: string,
    status: OrderStatus,
    knownTrackingKey?: string
  ): Promise<void> {
    const orderRef = doc(db, 'orders', orderId);
    try {
      let trackingKey = knownTrackingKey;
      if (!trackingKey) {
        const snap = await getDoc(orderRef);
        if (snap.exists()) {
          const data = snap.data();
          if (typeof data.trackingKey === 'string' && data.trackingKey) {
            trackingKey = data.trackingKey;
          } else if (data.customer && typeof data.customer.phone === 'string') {
            trackingKey = buildTrackingKey(orderId, data.customer.phone);
          }
        }
      }

      const batch = writeBatch(db);
      batch.update(orderRef, {
        status,
        updatedAt: serverTimestamp(),
      });

      if (trackingKey) {
        const trackingRef = doc(db, 'order_tracking', trackingKey);
        const trackingSnap = await getDoc(trackingRef);
        if (trackingSnap.exists()) {
          batch.update(trackingRef, {
            status,
            updatedAt: serverTimestamp(),
          });
        }
      }

      await batch.commit();
    } catch (error) {
      handleFirestoreError(error, OperationType.UPDATE, `orders/${orderId}`);
    }
  },

  // ---------------------------------------------------------------------------
  // Customer Profile & Wishlist Sync
  // ---------------------------------------------------------------------------
  async ensureCustomerDocument(params: {
    uid: string;
    fullName: string;
    email: string;
    phone?: string;
    city?: string;
    area?: string;
    address?: string;
  }): Promise<CustomerProfile> {
    const ref = doc(db, 'customers', params.uid);
    try {
      const snap = await getDoc(ref);
      if (snap.exists()) {
        return mapDocToCustomer(snap.data(), snap.id);
      }
      await setDoc(ref, {
        uid: params.uid,
        fullName: clampString(params.fullName || 'Customer', 120),
        email: clampString(params.email || '', 160),
        phone: clampString(params.phone || '', 40),
        city: clampString(params.city || 'Dhaka', 80),
        area: clampString(params.area || '', 100),
        address: clampString(params.address || '', 300),
        wishlistIds: [],
        status: 'active',
        role: 'customer',
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
      return {
        uid: params.uid,
        fullName: params.fullName || 'Customer',
        email: params.email || '',
        phone: params.phone || '',
        city: params.city || 'Dhaka',
        area: params.area || '',
        address: params.address || '',
        wishlistIds: [],
        status: 'active',
        role: 'customer',
        memberSince: new Date().getFullYear().toString(),
      };
    } catch (error) {
      handleFirestoreError(error, OperationType.WRITE, `customers/${params.uid}`);
    }
  },

  async updateCustomerProfile(
    uid: string,
    data: Partial<
      Pick<
        CustomerProfile,
        'fullName' | 'email' | 'phone' | 'city' | 'area' | 'address' | 'status' | 'wishlistIds'
      >
    >
  ): Promise<void> {
    const ref = doc(db, 'customers', uid);
    const payload: Record<string, unknown> = {
      updatedAt: serverTimestamp(),
    };
    if (data.fullName !== undefined) {
      payload.fullName = clampString(data.fullName, 120) || 'Customer';
    }
    if (data.email !== undefined) payload.email = clampString(data.email, 160);
    if (data.phone !== undefined) payload.phone = clampString(data.phone, 40);
    if (data.city !== undefined) payload.city = clampString(data.city, 80);
    if (data.area !== undefined) payload.area = clampString(data.area, 100);
    if (data.address !== undefined) payload.address = clampString(data.address, 300);
    if (data.status !== undefined) payload.status = data.status;
    if (data.wishlistIds !== undefined) {
      payload.wishlistIds = data.wishlistIds
        .filter((x) => typeof x === 'string' && x.trim().length > 0)
        .slice(0, 60);
    }

    try {
      await updateDoc(ref, payload);
    } catch (error) {
      handleFirestoreError(error, OperationType.UPDATE, `customers/${uid}`);
    }
  },

  async saveCustomerWishlist(uid: string, wishlistIds: string[]): Promise<void> {
    const ref = doc(db, 'customers', uid);
    const cleanIds = Array.from(
      new Set(wishlistIds.filter((x) => typeof x === 'string' && x.trim().length > 0))
    ).slice(0, 60);
    try {
      await updateDoc(ref, {
        wishlistIds: cleanIds,
        updatedAt: serverTimestamp(),
      });
    } catch (error) {
      handleFirestoreError(error, OperationType.UPDATE, `customers/${uid}`);
    }
  },

  // ---------------------------------------------------------------------------
  // Admin Users & Site Settings
  // ---------------------------------------------------------------------------
  async ensureAdminUserDocument(params: {
    uid: string;
    email: string;
    displayName: string;
    role?: 'super_admin' | 'admin';
  }): Promise<void> {
    const ref = doc(db, 'admin_users', params.uid);
    try {
      const snap = await getDoc(ref);
      if (!snap.exists()) {
        await setDoc(ref, {
          uid: params.uid,
          email: clampString(params.email, 160),
          displayName: clampString(params.displayName || 'RJ Admin', 120),
          role: params.role || 'super_admin',
          active: true,
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        });
      }
    } catch (error) {
      handleFirestoreError(error, OperationType.WRITE, `admin_users/${params.uid}`);
    }
  },

  async saveSiteSettings(settings: SiteSettings): Promise<void> {
    const ref = doc(db, 'site_settings', 'main');
    try {
      await setDoc(ref, {
        ...buildSettingsPayload(settings),
        updatedAt: serverTimestamp(),
      });
    } catch (error) {
      handleFirestoreError(error, OperationType.WRITE, 'site_settings/main');
    }
  },

  // ---------------------------------------------------------------------------
  // Support Tickets
  // ---------------------------------------------------------------------------
  async createSupportTicket(params: {
    customerId: string;
    name: string;
    phone: string;
    topic: string;
    message: string;
  }): Promise<SupportTicket> {
    const id = `SUP-${Date.now().toString().slice(-6)}`;
    const ref = doc(db, 'support_tickets', id);
    try {
      await setDoc(ref, {
        id,
        customerId: params.customerId,
        name: clampString(params.name, 120) || 'Customer',
        phone: clampString(params.phone, 40) || '00000',
        topic: clampString(params.topic, 100) || 'General',
        message: clampString(params.message, 2000) || 'Inquiry',
        status: 'Open',
        createdAt: serverTimestamp(),
      });
      return {
        id,
        customerId: params.customerId,
        name: params.name,
        phone: params.phone,
        topic: params.topic,
        message: params.message,
        status: 'Open',
        createdAt: new Date().toISOString(),
      };
    } catch (error) {
      handleFirestoreError(error, OperationType.CREATE, `support_tickets/${id}`);
    }
  },

  // ---------------------------------------------------------------------------
  // One-Time / Idempotent Initial Seed to Cloud Firestore (Admin Only)
  // ---------------------------------------------------------------------------
  async seedInitialCatalogIfEmpty(force = false): Promise<{
    productsSeeded: number;
    categoriesSeeded: number;
  }> {
    let productsSeeded = 0;
    let categoriesSeeded = 0;

    try {
      const [existingProducts, existingCategories, settingsSnap] = await Promise.all([
        getDocs(collection(db, 'products')),
        getDocs(collection(db, 'categories')),
        getDoc(doc(db, 'site_settings', 'main')),
      ]);

      const batch = writeBatch(db);

      const existingCategoryIds = new Set(existingCategories.docs.map((d) => d.id));

      if (force || existingCategories.empty) {
        SEED_CATEGORIES.forEach((cat, index) => {
          const ref = doc(db, 'categories', cat.id);
          batch.set(ref, {
            id: cat.id,
            name: cat.name,
            tagline: cat.tagline,
            image: SEED_CATEGORY_IMAGE_MAP[cat.id] || IMAGES.heroFlagships,
            visible: true,
            sortOrder: index + 1,
            accentFrom: cat.accentFrom,
            accentTo: cat.accentTo,
            createdAt: serverTimestamp(),
            updatedAt: serverTimestamp(),
          });
          categoriesSeeded += 1;
        });
      } else {
        SEED_CATEGORIES.forEach((cat, index) => {
          if (!existingCategoryIds.has(cat.id)) {
            const ref = doc(db, 'categories', cat.id);
            batch.set(ref, {
              id: cat.id,
              name: cat.name,
              tagline: cat.tagline,
              image: SEED_CATEGORY_IMAGE_MAP[cat.id] || IMAGES.heroFlagships,
              visible: true,
              sortOrder: index + 1,
              accentFrom: cat.accentFrom,
              accentTo: cat.accentTo,
              createdAt: serverTimestamp(),
              updatedAt: serverTimestamp(),
            });
            categoriesSeeded += 1;
          }
        });
      }

      const existingProductIds = new Set(existingProducts.docs.map((d) => d.id));

      if (force || existingProducts.empty) {
        SEED_PRODUCTS.forEach((prod, index) => {
          const clean = sanitizeProductFields({
            ...prod,
            model: prod.model || prod.name,
            isNewArrival: prod.isNewArrival !== undefined ? prod.isNewArrival : index < 3,
          });
          const ref = doc(db, 'products', clean.id);
          batch.set(ref, {
            ...clean,
            createdAt: serverTimestamp(),
            updatedAt: serverTimestamp(),
          });
          productsSeeded += 1;
        });
      } else {
        // Non-destructively add any new default products not yet present in Firestore
        SEED_PRODUCTS.forEach((prod, index) => {
          const safeId = slugifyId(prod.id || prod.name);
          if (!existingProductIds.has(safeId)) {
            const clean = sanitizeProductFields({
              ...prod,
              model: prod.model || prod.name,
              isNewArrival: prod.isNewArrival !== undefined ? prod.isNewArrival : index < 3,
            });
            const ref = doc(db, 'products', clean.id);
            batch.set(ref, {
              ...clean,
              createdAt: serverTimestamp(),
              updatedAt: serverTimestamp(),
            });
            productsSeeded += 1;
          }
        });
      }

      if (force || !settingsSnap.exists()) {
        batch.set(doc(db, 'site_settings', 'main'), {
          ...buildSettingsPayload(DEFAULT_SITE_SETTINGS),
          updatedAt: serverTimestamp(),
        });
      }

      if (productsSeeded > 0 || categoriesSeeded > 0 || !settingsSnap.exists() || force) {
        await batch.commit();
      }

      return { productsSeeded, categoriesSeeded };
    } catch (error) {
      handleFirestoreError(error, OperationType.WRITE, 'products,categories,site_settings');
    }
  },
};
