import { PRODUCTS } from '../data/catalog';
import {
  CartItem,
  CategoryId,
  CustomerProfile,
  Order,
  OrderCustomer,
  PaymentMethod,
  Product,
  SupportTicket,
} from '../types/store';

/**
 * Firebase-ready repository abstraction.
 * Phase 1 uses local seed data + localStorage for instant offline persistence.
 * Phase 2 can swap these methods to Firestore (collection('products'), collection('orders'), etc.)
 * and Firebase Auth without changing UI components.
 */

const STORAGE_KEYS = {
  CART: 'rj_mobile_shop_cart_v1',
  WISHLIST: 'rj_mobile_shop_wishlist_v1',
  ORDERS: 'rj_mobile_shop_orders_v1',
  PROFILE: 'rj_mobile_shop_profile_v1',
  TICKETS: 'rj_mobile_shop_tickets_v1',
} as const;

function safeRead<T>(key: string, fallback: T): T {
  try {
    const raw = window.localStorage.getItem(key);
    if (!raw) return fallback;
    return JSON.parse(raw) as T;
  } catch {
    return fallback;
  }
}

function safeWrite<T>(key: string, value: T): void {
  try {
    window.localStorage.setItem(key, JSON.stringify(value));
  } catch {
    // Ignore storage quota errors gracefully
  }
}

const DEFAULT_PROFILE: CustomerProfile = {
  fullName: 'Guest Shopper',
  phone: '+880 1711-000000',
  email: 'customer@rjmobileshop.com',
  city: 'Dhaka',
  address: 'House 24, Road 11, Banani, Dhaka 1213',
  memberSince: '2026',
};

export const storeRepository = {
  // --- Products (Phase 2: Firestore `products` collection) ---
  getProducts(): Product[] {
    return PRODUCTS;
  },

  getProductById(id: string): Product | undefined {
    return PRODUCTS.find((p) => p.id === id);
  },

  getProductsByCategory(category: CategoryId): Product[] {
    if (category === 'all') return PRODUCTS;
    return PRODUCTS.filter((p) => p.category === category);
  },

  searchProducts(query: string): Product[] {
    const normalized = query.trim().toLowerCase();
    if (!normalized) return PRODUCTS;
    return PRODUCTS.filter(
      (p) =>
        p.name.toLowerCase().includes(normalized) ||
        p.brand.toLowerCase().includes(normalized) ||
        p.category.toLowerCase().includes(normalized) ||
        p.shortDescription.toLowerCase().includes(normalized)
    );
  },

  // --- Cart (Phase 2: Firestore `users/{uid}/cart`) ---
  loadCart(): CartItem[] {
    return safeRead<CartItem[]>(STORAGE_KEYS.CART, []);
  },

  saveCart(items: CartItem[]): void {
    safeWrite(STORAGE_KEYS.CART, items);
  },

  // --- Wishlist (Phase 2: Firestore `users/{uid}/wishlist`) ---
  loadWishlist(): string[] {
    return safeRead<string[]>(STORAGE_KEYS.WISHLIST, ['samsung-galaxy-s25-ultra', 'iphone-16']);
  },

  saveWishlist(ids: string[]): void {
    safeWrite(STORAGE_KEYS.WISHLIST, ids);
  },

  // --- Orders (Phase 2: Firestore `orders` collection) ---
  loadOrders(): Order[] {
    return safeRead<Order[]>(STORAGE_KEYS.ORDERS, []);
  },

  createOrder(params: {
    items: CartItem[];
    subtotal: number;
    deliveryFee: number;
    paymentMethod: PaymentMethod;
    customer: OrderCustomer;
  }): Order {
    const orderNumber = Math.floor(1000 + Math.random() * 9000);
    const newOrder: Order = {
      id: `RJ-${orderNumber}`,
      createdAt: new Date().toISOString(),
      status: 'Confirmed',
      items: params.items,
      subtotal: params.subtotal,
      deliveryFee: params.deliveryFee,
      total: params.subtotal + params.deliveryFee,
      paymentMethod: params.paymentMethod,
      customer: params.customer,
    };

    const existing = this.loadOrders();
    safeWrite(STORAGE_KEYS.ORDERS, [newOrder, ...existing]);
    return newOrder;
  },

  // --- Profile (Phase 2: Firebase Auth + `users/{uid}`) ---
  loadProfile(): CustomerProfile {
    return safeRead<CustomerProfile>(STORAGE_KEYS.PROFILE, DEFAULT_PROFILE);
  },

  saveProfile(profile: CustomerProfile): void {
    safeWrite(STORAGE_KEYS.PROFILE, profile);
  },

  // --- Support Tickets (Phase 2: Firestore `supportTickets`) ---
  loadSupportTickets(): SupportTicket[] {
    return safeRead<SupportTicket[]>(STORAGE_KEYS.TICKETS, []);
  },

  createSupportTicket(input: Omit<SupportTicket, 'id' | 'createdAt'>): SupportTicket {
    const ticket: SupportTicket = {
      ...input,
      id: `SUP-${Math.floor(1000 + Math.random() * 9000)}`,
      createdAt: new Date().toISOString(),
    };
    const existing = this.loadSupportTickets();
    safeWrite(STORAGE_KEYS.TICKETS, [ticket, ...existing]);
    return ticket;
  },
};
