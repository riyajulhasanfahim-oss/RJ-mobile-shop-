/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { useEffect, useMemo, useRef, useState } from 'react';
import { CheckCircle2 } from 'lucide-react';
import { AccountView } from './components/AccountView';
import { AdminPanel } from './components/admin/AdminPanel';
import { CartDrawer } from './components/CartDrawer';
import { CatalogView } from './components/CatalogView';
import { CheckoutView } from './components/CheckoutView';
import { Footer } from './components/Footer';
import { Header } from './components/Header';
import { HomeView } from './components/HomeView';
import { InstallAppBanner } from './components/InstallAppBanner';
import { MobileBottomNav } from './components/MobileBottomNav';
import { OrderTrackingView } from './components/OrderTrackingView';
import { ProductDetailsView } from './components/ProductDetailsView';
import { SupportView } from './components/SupportView';
import { WishlistView } from './components/WishlistView';
import { useAuth } from './context/AuthContext';
import { CATEGORIES as SEED_CATEGORIES, PRODUCTS as SEED_PRODUCTS } from './data/catalog';
import {
  DEFAULT_SITE_SETTINGS,
  firestoreService,
} from './services/firestoreService';
import { storeRepository } from './services/storeRepository';
import {
  ActiveTab,
  CartItem,
  CategoryId,
  CategoryMeta,
  CustomerProfile,
  Order,
  OrderCustomer,
  PaymentMethod,
  Product,
  SiteSettings,
  SupportTicket,
} from './types/store';

export default function App() {
  const { user, isAdmin, customerProfile, refreshCustomerProfile } = useAuth();

  // Allows the signed-in admin to preview the live storefront and return cleanly via Account
  const [adminPreviewingStore, setAdminPreviewingStore] = useState<boolean>(false);

  // Live Firestore Catalog State (gracefully falls back to seed catalog until admin seeds Firestore)
  const [firestoreProducts, setFirestoreProducts] = useState<Product[]>([]);
  const [hasFirestoreProducts, setHasFirestoreProducts] = useState(false);
  const [firestoreCategories, setFirestoreCategories] = useState<CategoryMeta[]>([]);
  const [hasFirestoreCategories, setHasFirestoreCategories] = useState(false);
  const [siteSettings, setSiteSettings] = useState<SiteSettings>(DEFAULT_SITE_SETTINGS);

  const products = useMemo(
    () => (hasFirestoreProducts ? firestoreProducts : SEED_PRODUCTS),
    [hasFirestoreProducts, firestoreProducts]
  );

  const categories = useMemo(
    () => (hasFirestoreCategories ? firestoreCategories : SEED_CATEGORIES),
    [hasFirestoreCategories, firestoreCategories]
  );

  const [activeTab, setActiveTab] = useState<ActiveTab>('home');
  const [previousTab, setPreviousTab] = useState<ActiveTab>('home');
  const [selectedCategory, setSelectedCategory] = useState<CategoryId>('all');
  const [selectedProductId, setSelectedProductId] = useState<string>(SEED_PRODUCTS[0].id);

  const [cart, setCart] = useState<CartItem[]>(() => storeRepository.loadCart());
  const [wishlistIds, setWishlistIds] = useState<string[]>(() => storeRepository.loadWishlist());
  const [localOrders, setLocalOrders] = useState<Order[]>(() => storeRepository.loadOrders());
  const [cloudOrders, setCloudOrders] = useState<Order[]>([]);
  const [localProfile, setLocalProfile] = useState<CustomerProfile>(() =>
    storeRepository.loadProfile()
  );
  const [tickets, setTickets] = useState<SupportTicket[]>(() =>
    storeRepository.loadSupportTickets()
  );

  const [cartOpen, setCartOpen] = useState(false);
  const [expressCheckoutItems, setExpressCheckoutItems] = useState<CartItem[] | null>(null);
  const [trackingPrefill, setTrackingPrefill] = useState<{
    orderId: string;
    phone: string;
  }>({ orderId: '', phone: '' });
  const [toast, setToast] = useState<string | null>(null);

  const offersSectionRef = useRef<HTMLElement | null>(null);
  const toastTimerRef = useRef<number | null>(null);
  const syncedWishlistUidRef = useRef<string | null>(null);

  // Reset storefront preview flag whenever admin signs out
  useEffect(() => {
    if (!isAdmin) {
      setAdminPreviewingStore(false);
    }
  }, [isAdmin]);

  // Real-time public Firestore subscriptions for products, categories, and site settings
  useEffect(() => {
    const unsubProducts = firestoreService.subscribeProducts(
      (items, fromFirestore) => {
        setFirestoreProducts(items);
        setHasFirestoreProducts(fromFirestore);
      },
      () => {
        // Keep seed fallback cleanly if offline
      }
    );

    const unsubCategories = firestoreService.subscribeCategories(
      (items, fromFirestore) => {
        setFirestoreCategories(items);
        setHasFirestoreCategories(fromFirestore);
      },
      () => {}
    );

    const unsubSettings = firestoreService.subscribeSiteSettings(
      (settings) => setSiteSettings(settings),
      () => {}
    );

    return () => {
      unsubProducts();
      unsubCategories();
      unsubSettings();
    };
  }, []);

  // Subscribe to signed-in customer's Firestore orders
  useEffect(() => {
    if (!user || !user.emailVerified) {
      setCloudOrders([]);
      return;
    }

    const unsub = firestoreService.subscribeCustomerOrders(
      user.uid,
      (orders) => setCloudOrders(orders),
      () => {}
    );
    return () => unsub();
  }, [user]);

  // Sync wishlist with logged-in customer's Firestore profile on sign-in
  useEffect(() => {
    if (!user || !user.emailVerified || !customerProfile) {
      if (!user) syncedWishlistUidRef.current = null;
      return;
    }
    if (syncedWishlistUidRef.current === user.uid) return;
    syncedWishlistUidRef.current = user.uid;

    const remoteIds = customerProfile.wishlistIds || [];
    setWishlistIds((localIds) => {
      const merged = Array.from(new Set([...remoteIds, ...localIds])).slice(0, 60);
      if (merged.length !== remoteIds.length) {
        void firestoreService.saveCustomerWishlist(user.uid, merged).catch(() => {});
      }
      return merged;
    });
  }, [user, customerProfile]);

  useEffect(() => {
    storeRepository.saveCart(cart);
  }, [cart]);

  useEffect(() => {
    storeRepository.saveWishlist(wishlistIds);
  }, [wishlistIds]);

  const activeProfile: CustomerProfile = customerProfile || localProfile;

  // Merge cloud orders and local guest orders without duplicates
  const orders = useMemo(() => {
    if (user && cloudOrders.length > 0) {
      const seen = new Set(cloudOrders.map((o) => o.id));
      return [...cloudOrders, ...localOrders.filter((o) => !seen.has(o.id))];
    }
    return localOrders;
  }, [user, cloudOrders, localOrders]);

  const selectedProduct = useMemo(
    () => products.find((p) => p.id === selectedProductId) || products[0] || SEED_PRODUCTS[0],
    [products, selectedProductId]
  );

  const exitAdminPanel = () => {
    if (window.location.hash.startsWith('#/admin')) {
      window.location.hash = '';
    }
    if (window.location.pathname.startsWith('/admin')) {
      window.history.replaceState({}, '', '/');
    }
    setAdminPreviewingStore(true);
    setActiveTab('home');
    window.scrollTo({ top: 0 });
  };

  // Automatically display the Admin Panel ONLY when the designated admin account is authenticated
  if (isAdmin && !adminPreviewingStore) {
    return (
      <AdminPanel
        products={hasFirestoreProducts ? firestoreProducts : products}
        categories={hasFirestoreCategories ? firestoreCategories : categories}
        settings={siteSettings}
        isFirestoreSeeded={hasFirestoreProducts && hasFirestoreCategories}
        onExitAdmin={exitAdminPanel}
      />
    );
  }

  const showToast = (message: string) => {
    setToast(message);
    if (toastTimerRef.current) {
      window.clearTimeout(toastTimerRef.current);
    }
    toastTimerRef.current = window.setTimeout(() => {
      setToast(null);
    }, 2800);
  };

  const navigateTo = (tab: ActiveTab) => {
    // When the signed-in admin clicks Account while previewing the store, return directly to Admin Panel
    if (tab === 'account' && isAdmin) {
      setAdminPreviewingStore(false);
      window.scrollTo({ top: 0 });
      return;
    }
    if (tab !== 'product' && tab !== 'checkout') {
      setPreviousTab(tab);
    }
    if (tab !== 'checkout') {
      setExpressCheckoutItems(null);
    }
    setActiveTab(tab);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleOpenTracking = (orderId = '', phone = '') => {
    setTrackingPrefill({ orderId, phone });
    setPreviousTab('tracking');
    setActiveTab('tracking');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleSelectCategory = (category: CategoryId) => {
    setSelectedCategory(category);
    setPreviousTab('categories');
    setActiveTab('categories');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleOpenOffers = () => {
    if (activeTab !== 'home') {
      setActiveTab('home');
      setTimeout(() => {
        offersSectionRef.current?.scrollIntoView({ behavior: 'smooth' });
      }, 100);
    } else {
      offersSectionRef.current?.scrollIntoView({ behavior: 'smooth' });
    }
  };

  const handleViewDetails = (product: Product) => {
    if (activeTab !== 'product' && activeTab !== 'checkout') {
      setPreviousTab(activeTab);
    }
    setSelectedProductId(product.id);
    setActiveTab('product');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleToggleWishlist = (productId: string) => {
    const product = products.find((p) => p.id === productId);
    setWishlistIds((prev) => {
      const exists = prev.includes(productId);
      const next = exists
        ? prev.filter((id) => id !== productId)
        : [...prev, productId];

      if (product) {
        showToast(
          exists
            ? `Removed ${product.name} from wishlist`
            : `Saved ${product.name} to wishlist`
        );
      }

      if (user && user.emailVerified) {
        void firestoreService.saveCustomerWishlist(user.uid, next).catch(() => {});
      }

      return next;
    });
  };

  const createCartItem = (params: {
    product: Product;
    color: string;
    storage: string;
    unitPrice: number;
    oldUnitPrice: number;
    quantity: number;
  }): CartItem => ({
    key: `${params.product.id}__${params.color}__${params.storage}`,
    productId: params.product.id,
    name: params.product.name,
    brand: params.product.brand,
    image: params.product.image,
    color: params.color,
    storage: params.storage,
    unitPrice: params.unitPrice,
    oldUnitPrice: params.oldUnitPrice,
    quantity: params.quantity,
  });

  const addItemToCart = (newItem: CartItem) => {
    const liveProduct = products.find((p) => p.id === newItem.productId);
    if (liveProduct && (!liveProduct.inStock || liveProduct.stockCount <= 0)) {
      showToast(`${liveProduct.name} is currently out of stock`);
      return;
    }

    const currentQtyForProduct = cart
      .filter((i) => i.productId === newItem.productId)
      .reduce((sum, i) => sum + i.quantity, 0);

    if (liveProduct && currentQtyForProduct + newItem.quantity > liveProduct.stockCount) {
      showToast(`Only ${liveProduct.stockCount} unit(s) of ${liveProduct.name} available`);
      return;
    }

    setCart((prev) => {
      const existing = prev.find((i) => i.key === newItem.key);
      if (existing) {
        return prev.map((i) =>
          i.key === newItem.key ? { ...i, quantity: i.quantity + newItem.quantity } : i
        );
      }
      return [...prev, newItem];
    });
    showToast(`Added ${newItem.name} to cart`);
  };

  const handleQuickAdd = (product: Product) => {
    const defaultColor = product.colors[0]?.name || 'Standard';
    const defaultStorage = product.storageOptions[0]?.label || 'Standard';
    addItemToCart(
      createCartItem({
        product,
        color: defaultColor,
        storage: defaultStorage,
        unitPrice: product.price,
        oldUnitPrice: product.oldPrice,
        quantity: 1,
      })
    );
  };

  const handleQuickOrderNow = (product: Product) => {
    if (!product.inStock || product.stockCount <= 0) {
      showToast(`${product.name} is currently out of stock`);
      return;
    }
    const defaultColor = product.colors[0]?.name || 'Standard';
    const defaultStorage = product.storageOptions[0]?.label || 'Standard';
    const singleItem = createCartItem({
      product,
      color: defaultColor,
      storage: defaultStorage,
      unitPrice: product.price,
      oldUnitPrice: product.oldPrice,
      quantity: 1,
    });
    setExpressCheckoutItems([singleItem]);
    if (activeTab !== 'checkout') setPreviousTab(activeTab);
    setActiveTab('checkout');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handlePdpOrderNow = (params: {
    product: Product;
    color: string;
    storage: string;
    unitPrice: number;
    oldUnitPrice: number;
    quantity: number;
  }) => {
    if (!params.product.inStock || params.product.stockCount < params.quantity) {
      showToast(`Only ${params.product.stockCount} unit(s) available`);
      return;
    }
    setExpressCheckoutItems([createCartItem(params)]);
    setPreviousTab('product');
    setActiveTab('checkout');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleUpdateCartQty = (key: string, delta: number) => {
    if (delta > 0) {
      const target = cart.find((i) => i.key === key);
      if (target) {
        const liveProduct = products.find((p) => p.id === target.productId);
        const totalQty = cart
          .filter((i) => i.productId === target.productId)
          .reduce((sum, i) => sum + i.quantity, 0);
        if (liveProduct && totalQty + delta > liveProduct.stockCount) {
          showToast(`Maximum available stock (${liveProduct.stockCount}) reached`);
          return;
        }
      }
    }

    setCart((prev) =>
      prev
        .map((item) =>
          item.key === key ? { ...item, quantity: item.quantity + delta } : item
        )
        .filter((item) => item.quantity > 0)
    );
  };

  const handleRemoveCartItem = (key: string) => {
    setCart((prev) => prev.filter((item) => item.key !== key));
  };

  const handleProceedFromCart = () => {
    setCartOpen(false);
    setExpressCheckoutItems(null);
    if (activeTab !== 'checkout') setPreviousTab(activeTab);
    setActiveTab('checkout');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleSubmitOrder = async (params: {
    orderId: string;
    items: CartItem[];
    paymentMethod: PaymentMethod;
    customer: OrderCustomer;
  }): Promise<Order> => {
    if (!user || !user.emailVerified) {
      throw new Error('Please sign in with Google to place a verified order.');
    }

    // Authoritative transactional Firestore order creation + atomic stock deduction
    const created = await firestoreService.createOrderAtomic({
      orderId: params.orderId,
      customerId: user.uid,
      items: params.items,
      paymentMethod: params.paymentMethod,
      customer: params.customer,
    });

    // Automatically save customer's delivery info to Firestore + local profile
    const updatedProfile: CustomerProfile = {
      ...activeProfile,
      fullName: params.customer.fullName,
      phone: params.customer.phone,
      email: params.customer.email || activeProfile.email,
      city: params.customer.city,
      area: params.customer.area || activeProfile.area || '',
      address: params.customer.address,
    };

    setLocalProfile(updatedProfile);
    storeRepository.saveProfile(updatedProfile);
    try {
      await firestoreService.updateCustomerProfile(user.uid, {
        fullName: updatedProfile.fullName,
        phone: updatedProfile.phone,
        email: updatedProfile.email,
        city: updatedProfile.city,
        area: updatedProfile.area,
        address: updatedProfile.address,
      });
      refreshCustomerProfile(updatedProfile);
    } catch {
      // Non-blocking profile sync
    }

    if (!expressCheckoutItems) {
      setCart([]);
    }
    showToast(`Order #${created.id} confirmed!`);
    return created;
  };

  const handleSaveProfile = async (nextProfile: CustomerProfile) => {
    setLocalProfile(nextProfile);
    storeRepository.saveProfile(nextProfile);
    if (user && user.emailVerified) {
      try {
        await firestoreService.updateCustomerProfile(user.uid, {
          fullName: nextProfile.fullName,
          email: nextProfile.email,
          phone: nextProfile.phone,
          city: nextProfile.city,
          area: nextProfile.area || '',
          address: nextProfile.address,
        });
        refreshCustomerProfile(nextProfile);
      } catch {
        // Ignore if suspended or offline
      }
    }
    showToast('Delivery profile updated');
  };

  const handleCreateTicket = (input: Omit<SupportTicket, 'id' | 'createdAt'>): SupportTicket => {
    const localTicket = storeRepository.createSupportTicket(input);
    setTickets((prev) => [localTicket, ...prev]);
    if (user && user.emailVerified) {
      void firestoreService
        .createSupportTicket({
          customerId: user.uid,
          ...input,
        })
        .catch(() => {});
    }
    showToast(`Support ticket ${localTicket.id} submitted`);
    return localTicket;
  };

  const totalCartItems = cart.reduce((sum, item) => sum + item.quantity, 0);
  const activeCheckoutItems = expressCheckoutItems || cart;

  return (
    <div className="min-h-screen flex flex-col bg-[#F8F9FC] text-slate-900">
      <Header
        activeTab={activeTab}
        cartCount={totalCartItems}
        wishlistCount={wishlistIds.length}
        products={products}
        categories={categories}
        siteSettings={siteSettings}
        onNavigate={navigateTo}
        onSelectCategory={handleSelectCategory}
        onOpenOffers={handleOpenOffers}
        onOpenCart={() => setCartOpen(true)}
        onSelectProduct={handleViewDetails}
      />

      <main className="flex-1">
        {activeTab === 'home' && (
          <HomeView
            products={products}
            categories={categories}
            siteSettings={siteSettings}
            wishlistIds={wishlistIds}
            offersRef={offersSectionRef}
            onToggleWishlist={handleToggleWishlist}
            onSelectCategory={handleSelectCategory}
            onViewDetails={handleViewDetails}
            onQuickAdd={handleQuickAdd}
            onOrderNow={handleQuickOrderNow}
          />
        )}

        {activeTab === 'categories' && (
          <CatalogView
            products={products}
            categories={categories}
            selectedCategory={selectedCategory}
            wishlistIds={wishlistIds}
            onSelectCategory={handleSelectCategory}
            onToggleWishlist={handleToggleWishlist}
            onViewDetails={handleViewDetails}
            onQuickAdd={handleQuickAdd}
          />
        )}

        {activeTab === 'product' && (
          <ProductDetailsView
            product={selectedProduct}
            allProducts={products}
            siteSettings={siteSettings}
            isWishlisted={wishlistIds.includes(selectedProduct.id)}
            wishlistIds={wishlistIds}
            onBack={() => navigateTo(previousTab)}
            onSelectCategory={handleSelectCategory}
            onToggleWishlist={handleToggleWishlist}
            onAddToCart={(payload) => addItemToCart(createCartItem(payload))}
            onOrderNow={handlePdpOrderNow}
            onViewDetails={handleViewDetails}
            onQuickAdd={handleQuickAdd}
          />
        )}

        {activeTab === 'checkout' && (
          <CheckoutView
            items={activeCheckoutItems}
            products={products}
            profile={activeProfile}
            siteSettings={siteSettings}
            isExpressMode={Boolean(expressCheckoutItems)}
            onBack={() => {
              setExpressCheckoutItems(null);
              navigateTo(previousTab === 'checkout' ? 'home' : previousTab);
            }}
            onSubmitOrder={handleSubmitOrder}
            onTrackOrder={(orderId, phone) => handleOpenTracking(orderId, phone)}
            onViewAccountOrders={() => navigateTo('account')}
            onContinueShopping={() => handleSelectCategory('all')}
          />
        )}

        {activeTab === 'tracking' && (
          <OrderTrackingView
            initialOrderId={trackingPrefill.orderId}
            initialPhone={trackingPrefill.phone}
            recentOrders={orders}
            onBrowseShop={() => handleSelectCategory('all')}
          />
        )}

        {activeTab === 'wishlist' && (
          <WishlistView
            products={products}
            wishlistIds={wishlistIds}
            onToggleWishlist={handleToggleWishlist}
            onViewDetails={handleViewDetails}
            onQuickAdd={handleQuickAdd}
            onBrowseAll={() => handleSelectCategory('all')}
          />
        )}

        {activeTab === 'support' && (
          <SupportView
            tickets={tickets}
            siteSettings={siteSettings}
            onCreateTicket={handleCreateTicket}
            onOpenTracking={() => handleOpenTracking()}
          />
        )}

        {activeTab === 'account' && (
          <AccountView
            profile={activeProfile}
            orders={orders}
            wishlistCount={wishlistIds.length}
            onSaveProfile={handleSaveProfile}
            onOpenWishlist={() => navigateTo('wishlist')}
            onBrowseShop={() => handleSelectCategory('all')}
            onTrackOrder={(orderId, phone) => handleOpenTracking(orderId, phone)}
          />
        )}
      </main>

      <Footer
        categories={categories}
        siteSettings={siteSettings}
        onNavigate={navigateTo}
        onSelectCategory={handleSelectCategory}
        onOpenOffers={handleOpenOffers}
      />

      <InstallAppBanner
        logoUrl={siteSettings.logoUrl}
        storeName={siteSettings.storeName}
        hidden={cartOpen || activeTab === 'checkout'}
        onInstalled={() => showToast(`${siteSettings.storeName || 'RJ Mobile Shop'} installed!`)}
      />

      <MobileBottomNav
        activeTab={activeTab}
        wishlistCount={wishlistIds.length}
        onNavigate={navigateTo}
      />

      <CartDrawer
        open={cartOpen}
        items={cart}
        products={products}
        siteSettings={siteSettings}
        onClose={() => setCartOpen(false)}
        onUpdateQty={handleUpdateCartQty}
        onRemoveItem={handleRemoveCartItem}
        onCheckout={handleProceedFromCart}
        onBrowseShop={() => handleSelectCategory('all')}
      />

      {/* Non-blocking Confirmation Toast */}
      {toast && (
        <div
          role="status"
          aria-live="polite"
          className="fixed bottom-20 md:bottom-6 right-4 left-4 md:left-auto z-50 flex justify-center md:justify-end pointer-events-none"
        >
          <div className="px-4 py-3 rounded-xl bg-slate-900 text-white text-sm font-medium shadow-xl border border-white/10 inline-flex items-center gap-2.5">
            <CheckCircle2 className="w-4 h-4 text-violet-400 shrink-0" />
            <span>{toast}</span>
          </div>
        </div>
      )}
    </div>
  );
}
