import React, { useEffect, useRef, useState } from 'react';
import {
  ChevronRight,
  Menu,
  Search,
  ShoppingCart,
  User,
  X,
} from 'lucide-react';
import { CATEGORIES, formatBDT } from '../data/catalog';
import { ActiveTab, CategoryId, CategoryMeta, Product, SiteSettings } from '../types/store';
import { BrandLogo } from './BrandLogo';
import { SafeImage } from './SafeImage';

interface HeaderProps {
  activeTab: ActiveTab;
  cartCount: number;
  wishlistCount: number;
  products: Product[];
  categories?: CategoryMeta[];
  siteSettings?: SiteSettings;
  onNavigate: (tab: ActiveTab) => void;
  onSelectCategory: (category: CategoryId) => void;
  onOpenOffers: () => void;
  onOpenCart: () => void;
  onSelectProduct: (product: Product) => void;
}

export const Header: React.FC<HeaderProps> = ({
  activeTab,
  cartCount,
  wishlistCount,
  products,
  categories,
  siteSettings,
  onNavigate,
  onSelectCategory,
  onOpenOffers,
  onOpenCart,
  onSelectProduct,
}) => {
  const [searchOpen, setSearchOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const searchInputRef = useRef<HTMLInputElement>(null);

  const visibleCategories = (categories && categories.length > 0 ? categories : CATEGORIES).filter(
    (c) => c.visible !== false
  );

  useEffect(() => {
    if (searchOpen) {
      setTimeout(() => searchInputRef.current?.focus(), 60);
    }
  }, [searchOpen]);

  const filteredResults = searchQuery.trim()
    ? products
        .filter((p) => {
          const q = searchQuery.toLowerCase();
          return (
            p.name.toLowerCase().includes(q) ||
            p.brand.toLowerCase().includes(q) ||
            p.category.toLowerCase().includes(q)
          );
        })
        .slice(0, 6)
    : products.filter((p) => p.isPopular).slice(0, 4);

  return (
    <>
      {/* Main Sticky Header (56px mobile / 68px desktop) */}
      <header className="sticky top-0 z-40 bg-white/95 backdrop-blur-md border-b border-slate-200/75 shadow-[0_1px_10px_rgba(15,23,42,0.03)]">
        <div className="max-w-7xl mx-auto px-3 sm:px-6 lg:px-8 h-14 md:h-[68px] flex items-center justify-between gap-4 lg:gap-8">
          {/* Zone 1: Menu (mobile) + Brand Wordmark */}
          <div className="flex items-center gap-1.5 shrink-0">
            <button
              type="button"
              onClick={() => setMobileMenuOpen(true)}
              aria-label="Open category menu"
              className="md:hidden min-w-[44px] min-h-[44px] -ml-1.5 rounded-xl flex items-center justify-center text-slate-700 hover:bg-violet-50 hover:text-violet-700 transition-colors cursor-pointer"
            >
              <Menu className="w-5 h-5" />
            </button>
            <button
              type="button"
              onClick={() => onNavigate('home')}
              className="py-1 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-violet-600 rounded-lg cursor-pointer"
              aria-label="RJ Mobile Shop Home"
            >
              <BrandLogo
                compact
                logoUrl={siteSettings?.logoUrl}
                storeName={siteSettings?.storeName}
              />
            </button>
          </div>

          {/* Zone 2: Desktop Single-Line Navigation (5 clean items) */}
          <nav
            aria-label="Main navigation"
            className="hidden md:flex items-center gap-6 lg:gap-8 text-sm font-medium text-slate-600"
          >
            <button
              type="button"
              onClick={() => onNavigate('home')}
              className={`py-1 transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                activeTab === 'home'
                  ? 'text-violet-700 font-semibold border-b-2 border-violet-700'
                  : 'hover:text-violet-700'
              }`}
            >
              Home
            </button>
            <button
              type="button"
              onClick={() => onSelectCategory('all')}
              className={`py-1 transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                activeTab === 'categories'
                  ? 'text-violet-700 font-semibold border-b-2 border-violet-700'
                  : 'hover:text-violet-700'
              }`}
            >
              Categories
            </button>
            <button
              type="button"
              onClick={() => onNavigate('wishlist')}
              className={`py-1 transition-colors whitespace-nowrap shrink-0 cursor-pointer inline-flex items-center gap-1.5 ${
                activeTab === 'wishlist'
                  ? 'text-violet-700 font-semibold border-b-2 border-violet-700'
                  : 'hover:text-violet-700'
              }`}
            >
              <span>Wishlist</span>
              {wishlistCount > 0 && (
                <span className="text-xs font-mono text-violet-600 tabular-nums">({wishlistCount})</span>
              )}
            </button>
            <button
              type="button"
              onClick={() => onNavigate('tracking')}
              className={`py-1 transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                activeTab === 'tracking'
                  ? 'text-violet-700 font-semibold border-b-2 border-violet-700'
                  : 'hover:text-violet-700'
              }`}
            >
              Track Order
            </button>
            <button
              type="button"
              onClick={() => onNavigate('support')}
              className={`py-1 transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                activeTab === 'support'
                  ? 'text-violet-700 font-semibold border-b-2 border-violet-700'
                  : 'hover:text-violet-700'
              }`}
            >
              Support
            </button>
          </nav>

          {/* Zone 3: Search, Cart, Account Icons */}
          <div className="flex items-center gap-0.5 sm:gap-1.5 shrink-0">
            <button
              type="button"
              onClick={() => setSearchOpen((prev) => !prev)}
              aria-label="Search smartphones and accessories"
              aria-expanded={searchOpen}
              className={`min-w-[44px] min-h-[44px] rounded-xl flex items-center justify-center transition-colors cursor-pointer ${
                searchOpen
                  ? 'bg-violet-100 text-violet-700'
                  : 'text-slate-700 hover:bg-violet-50 hover:text-violet-700'
              }`}
            >
              {searchOpen ? <X className="w-5 h-5" /> : <Search className="w-5 h-5" />}
            </button>

            <button
              type="button"
              onClick={onOpenCart}
              aria-label={`Shopping cart with ${cartCount} items`}
              className="relative min-w-[44px] min-h-[44px] rounded-xl flex items-center justify-center text-slate-700 hover:bg-violet-50 hover:text-violet-700 transition-colors cursor-pointer"
            >
              <ShoppingCart className="w-5 h-5" />
              <span className="absolute top-1.5 right-1.5 min-w-[18px] h-[18px] px-1 rounded-full bg-gradient-to-r from-violet-700 to-blue-600 text-white text-[10px] font-bold font-mono tabular-nums flex items-center justify-center shadow-xs">
                {cartCount}
              </span>
            </button>

            <button
              type="button"
              onClick={() => onNavigate('account')}
              aria-label="My Account"
              className={`min-w-[44px] min-h-[44px] rounded-xl flex items-center justify-center transition-colors cursor-pointer ${
                activeTab === 'account'
                  ? 'bg-violet-100 text-violet-700'
                  : 'text-slate-700 hover:bg-violet-50 hover:text-violet-700'
              }`}
            >
              <User className="w-5 h-5" />
            </button>
          </div>
        </div>

        {/* Live Search Dropdown Bar */}
        {searchOpen && (
          <div className="border-t border-slate-200/80 bg-white shadow-xl">
            <div className="max-w-3xl mx-auto px-4 py-4">
              <div className="relative">
                <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                <input
                  ref={searchInputRef}
                  type="search"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="Search iPhone 16, Galaxy S25, Redmi Note 14, Vivo, Accessories..."
                  className="w-full h-11 pl-10 pr-10 rounded-xl bg-slate-50 border border-slate-200 text-sm text-slate-900 placeholder:text-slate-400 focus:outline-none focus:bg-white focus:border-violet-600 focus:ring-2 focus:ring-violet-100"
                />
                {searchQuery && (
                  <button
                    type="button"
                    onClick={() => setSearchQuery('')}
                    aria-label="Clear search"
                    className="absolute right-2.5 top-1/2 -translate-y-1/2 p-1.5 text-slate-400 hover:text-slate-700 cursor-pointer"
                  >
                    <X className="w-4 h-4" />
                  </button>
                )}
              </div>

              <div className="mt-3">
                <p className="text-xs font-medium text-slate-500 mb-2">
                  {searchQuery.trim()
                    ? `Matching Products (${filteredResults.length})`
                    : 'Popular Searches'}
                </p>
                {filteredResults.length === 0 ? (
                  <p className="text-sm text-slate-500 py-4 text-center">
                    No devices found for “{searchQuery}”. Try searching by brand like Samsung, iPhone, or Xiaomi.
                  </p>
                ) : (
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                    {filteredResults.map((item) => (
                      <button
                        key={item.id}
                        type="button"
                        onClick={() => {
                          onSelectProduct(item);
                          setSearchOpen(false);
                          setSearchQuery('');
                        }}
                        className="flex items-center gap-3 p-2 rounded-xl hover:bg-violet-50/70 border border-transparent hover:border-violet-100 text-left transition-colors cursor-pointer"
                      >
                        <div className="w-14 h-11 rounded-lg bg-[#F4F6FB] overflow-hidden shrink-0">
                          <SafeImage src={item.image} alt={item.name} />
                        </div>
                        <div className="min-w-0 flex-1">
                          <p className="text-sm font-semibold text-slate-900 truncate">{item.name}</p>
                          <p className="text-xs text-slate-500 flex items-center gap-2">
                            <span>{item.brand}</span>
                            <span aria-hidden="true">·</span>
                            <span className="font-mono font-semibold text-violet-700 tabular-nums">
                              {formatBDT(item.price)}
                            </span>
                          </p>
                        </div>
                      </button>
                    ))}
                  </div>
                )}
              </div>
            </div>
          </div>
        )}
      </header>

      {/* Mobile Slide-Over Category & Quick Navigation Drawer */}
      {mobileMenuOpen && (
        <div className="fixed inset-0 z-50 md:hidden flex">
          <div
            className="fixed inset-0 bg-slate-950/45 backdrop-blur-xs"
            onClick={() => setMobileMenuOpen(false)}
          />
          <aside className="relative z-10 w-[82%] max-w-xs bg-white h-full shadow-2xl flex flex-col">
            <div className="px-4 h-14 flex items-center justify-between border-b border-slate-100">
              <BrandLogo
                compact
                logoUrl={siteSettings?.logoUrl}
                storeName={siteSettings?.storeName}
              />
              <button
                type="button"
                onClick={() => setMobileMenuOpen(false)}
                aria-label="Close menu"
                className="min-w-[44px] min-h-[44px] flex items-center justify-center rounded-xl text-slate-500 hover:bg-slate-100 cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="flex-1 overflow-y-auto p-4 space-y-6">
              <div>
                <p className="text-xs font-semibold text-slate-400 mb-2 px-2">Shop by Brand</p>
                <div className="space-y-1">
                  {visibleCategories.map((cat) => (
                    <button
                      key={cat.id}
                      type="button"
                      onClick={() => {
                        onSelectCategory(cat.id);
                        setMobileMenuOpen(false);
                      }}
                      className="w-full min-h-[46px] px-3 rounded-xl flex items-center justify-between text-sm font-medium text-slate-800 hover:bg-violet-50 hover:text-violet-700 transition-colors cursor-pointer"
                    >
                      <span>{cat.name}</span>
                      <span className="text-xs text-slate-400 flex items-center gap-1">
                        {cat.tagline}
                        <ChevronRight className="w-4 h-4" />
                      </span>
                    </button>
                  ))}
                </div>
              </div>

              <div className="pt-4 border-t border-slate-100 space-y-1">
                <button
                  type="button"
                  onClick={() => {
                    onOpenOffers();
                    setMobileMenuOpen(false);
                  }}
                  className="w-full min-h-[44px] px-3 rounded-xl flex items-center justify-between text-sm font-semibold text-violet-700 bg-violet-50/70 hover:bg-violet-100 transition-colors cursor-pointer"
                >
                  <span>Special Offers & Bundles</span>
                  <ChevronRight className="w-4 h-4" />
                </button>
                <button
                  type="button"
                  onClick={() => {
                    onNavigate('tracking');
                    setMobileMenuOpen(false);
                  }}
                  className="w-full min-h-[44px] px-3 rounded-xl flex items-center justify-between text-sm font-medium text-slate-700 hover:bg-slate-50 transition-colors cursor-pointer"
                >
                  <span>Track My Order</span>
                  <ChevronRight className="w-4 h-4" />
                </button>
                <button
                  type="button"
                  onClick={() => {
                    onNavigate('support');
                    setMobileMenuOpen(false);
                  }}
                  className="w-full min-h-[44px] px-3 rounded-xl flex items-center justify-between text-sm font-medium text-slate-700 hover:bg-slate-50 transition-colors cursor-pointer"
                >
                  <span>Warranty & Support</span>
                  <ChevronRight className="w-4 h-4" />
                </button>
              </div>
            </div>

            <div className="p-4 border-t border-slate-100 bg-slate-50/70 text-xs text-slate-500">
              {siteSettings?.storeName || 'RJ Mobile Shop'} · Hotline:{' '}
              {siteSettings?.hotline || '+880 1711-889900'}
            </div>
          </aside>
        </div>
      )}
    </>
  );
};
