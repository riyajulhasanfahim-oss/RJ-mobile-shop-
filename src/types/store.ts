export type CategoryId = string;

export interface CategoryMeta {
  id: string;
  name: string;
  tagline: string;
  image?: string;
  visible?: boolean;
  sortOrder?: number;
  accentFrom: string;
  accentTo: string;
  createdAt?: string;
  updatedAt?: string;
}

export interface ProductColorOption {
  name: string;
  hex: string;
}

export interface ProductStorageOption {
  label: string;
  priceDelta: number;
}

export interface ProductGallerySlide {
  id: string;
  image: string;
  label: string;
  objectPosition?: string;
  scaleClass?: string;
}

export interface ProductSpec {
  label: string;
  value: string;
}

export interface Product {
  id: string;
  slug: string;
  name: string;
  brand: string;
  model?: string;
  category: string;
  price: number;
  oldPrice: number;
  discountPercent: number;
  rating: number;
  reviewCount: number;
  inStock: boolean;
  stockCount: number;
  warranty: string;
  isPopular?: boolean;
  isFeatured?: boolean;
  isNewArrival?: boolean;
  isSpecialOffer?: boolean;
  shortDescription: string;
  highlights: string[];
  image: string;
  gallery: ProductGallerySlide[];
  colors: ProductColorOption[];
  storageOptions: ProductStorageOption[];
  specs: ProductSpec[];
  lastOrderId?: string;
  createdAt?: string;
  updatedAt?: string;
}

export interface CartItem {
  key: string; // `${productId}__${color}__${storage}`
  productId: string;
  name: string;
  brand: string;
  image: string;
  color: string;
  storage: string;
  unitPrice: number;
  oldUnitPrice: number;
  quantity: number;
}

export type PaymentMethod = 'cod' | 'bkash' | 'nagad' | 'card';

export type OrderStatus =
  | 'Pending'
  | 'Confirmed'
  | 'Processing'
  | 'Shipped'
  | 'Delivered'
  | 'Cancelled';

export interface OrderCustomer {
  fullName: string;
  phone: string;
  email?: string;
  city: string;
  area?: string;
  address: string;
  note?: string;
}

export interface Order {
  id: string;
  customerId?: string;
  trackingKey?: string;
  createdAt: string;
  updatedAt?: string;
  status: OrderStatus;
  items: CartItem[];
  subtotal: number;
  deliveryFee: number;
  total: number;
  paymentMethod: PaymentMethod;
  customer: OrderCustomer;
}

export interface OrderTrackingRecord {
  trackingKey: string;
  orderId: string;
  customerId: string;
  status: OrderStatus;
  customerLabel: string;
  city: string;
  area?: string;
  itemCount: number;
  itemSummary: string;
  total: number;
  paymentMethod: PaymentMethod;
  createdAt: string;
  updatedAt: string;
}

export interface CustomerProfile {
  uid?: string;
  fullName: string;
  phone: string;
  email: string;
  city: string;
  area?: string;
  address: string;
  wishlistIds?: string[];
  status?: 'active' | 'suspended';
  role?: 'customer';
  memberSince: string;
  createdAt?: string;
  updatedAt?: string;
}

export interface AdminUserRecord {
  uid: string;
  email: string;
  displayName: string;
  role: 'super_admin' | 'admin';
  active: boolean;
  createdAt?: string;
  updatedAt?: string;
}

export interface SocialLinks {
  facebook: string;
  instagram: string;
  youtube: string;
}

export interface PromoBanner {
  id: string;
  eyebrow: string;
  title: string;
  accentWord: string;
  subtitle: string;
  ctaLabel: string;
  image: string;
  productId: string;
  priceHighlight?: string;
}

export interface SiteSettings {
  storeName: string;
  logoUrl?: string;
  announcementText: string;
  announcementEnabled: boolean;
  hotline: string;
  whatsappNumber?: string;
  supportEmail: string;
  showroomAddress: string;
  openingHours?: string;
  storeDescription?: string;
  insideCityName: string;
  insideCityDeliveryCharge: number;
  outsideCityDeliveryCharge: number;
  freeDeliveryThreshold: number;
  standardDeliveryFee: number;
  socialLinks: SocialLinks;
  promoBanners?: PromoBanner[];
  updatedAt?: string;
}

export interface SupportTicket {
  id: string;
  customerId?: string;
  name: string;
  phone: string;
  topic: string;
  message: string;
  status?: 'Open' | 'Resolved';
  createdAt: string;
}

export type ActiveTab =
  | 'home'
  | 'categories'
  | 'product'
  | 'wishlist'
  | 'support'
  | 'account'
  | 'checkout'
  | 'tracking';
