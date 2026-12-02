import React, { useEffect, useState } from 'react';
import { ArrowRight } from 'lucide-react';
import { CATEGORIES, IMAGES } from '../data/catalog';
import { CategoryId, CategoryMeta, Product, SiteSettings } from '../types/store';
import { ProductCard } from './ProductCard';
import { SafeImage } from './SafeImage';

interface HomeViewProps {
  products: Product[];
  categories?: CategoryMeta[];
  siteSettings?: SiteSettings;
  wishlistIds: string[];
  offersRef: React.RefObject<HTMLElement | null>;
  onToggleWishlist: (productId: string) => void;
  onSelectCategory: (category: CategoryId) => void;
  onViewDetails: (product: Product) => void;
  onQuickAdd: (product: Product) => void;
  onOrderNow: (product: Product) => void;
}

interface HeroSlide {
  id: string;
  title: string;
  accentWord: string;
  subtitle: string;
  ctaLabel: string;
  productId: string;
  image: string;
  priceHighlight: string;
}

const HERO_SLIDES: HeroSlide[] = [
  {
    id: 'budget-to-flagship-2026',
    title: 'All Top Brands',
    accentWord: '৳7,999 – Flagship',
    subtitle: 'Official warranty Redmi, Samsung, Tecno, Infinix, OnePlus, Motorola, Honor & Pixel.',
    ctaLabel: 'Order Now',
    productId: 'redmi-note-14-5g',
    image: IMAGES.heroFlagships,
    priceHighlight: 'Starting ৳7,999',
  },
  {
    id: 'oneplus-moto-hot',
    title: 'OnePlus, Honor &',
    accentWord: 'Motorola 5G',
    subtitle: 'All-metal Nord 4, Ultra-Tough Honor X9c, and curved Edge 50 Fusion in stock.',
    ctaLabel: 'Order Now',
    productId: 'oneplus-nord-4-5g',
    image: IMAGES.oneplusNord4,
    priceHighlight: 'From ৳16,499',
  },
  {
    id: 'pixel-iphone-launch',
    title: 'iPhone 16 &',
    accentWord: 'Google Pixel 9',
    subtitle: 'Flagship AI cameras and sealed international warranty handsets in ready stock.',
    ctaLabel: 'Order Now',
    productId: 'google-pixel-9',
    image: IMAGES.googlePixel9,
    priceHighlight: 'From ৳38,999',
  },
];

type ShowcaseFilter = 'all' | 'under15' | '15to30' | '30to50' | 'flagships' | 'accessories';

export const HomeView: React.FC<HomeViewProps> = ({
  products,
  categories,
  siteSettings,
  wishlistIds,
  offersRef,
  onToggleWishlist,
  onSelectCategory,
  onViewDetails,
  onQuickAdd,
  onOrderNow,
}) => {
  const [activeSlide, setActiveSlide] = useState(0);
  const [showcaseFilter, setShowcaseFilter] = useState<ShowcaseFilter>('all');

  const visibleCategories = (categories && categories.length > 0 ? categories : CATEGORIES).filter(
    (c) => c.visible !== false
  );

  const slides: HeroSlide[] =
    siteSettings?.promoBanners && siteSettings.promoBanners.length > 0
      ? siteSettings.promoBanners.map((b, idx) => {
          const fallback = HERO_SLIDES[idx % HERO_SLIDES.length];
          return {
            id: b.id || fallback.id,
            title: b.title || fallback.title,
            accentWord: b.accentWord ?? fallback.accentWord,
            subtitle: b.subtitle || fallback.subtitle,
            ctaLabel: b.ctaLabel || fallback.ctaLabel,
            productId: b.productId || fallback.productId,
            image: b.image || fallback.image,
            priceHighlight: b.priceHighlight || fallback.priceHighlight,
          };
        })
      : HERO_SLIDES;

  useEffect(() => {
    setActiveSlide((prev) => (prev >= slides.length ? 0 : prev));
  }, [slides.length]);

  useEffect(() => {
    const timer = window.setInterval(() => {
      setActiveSlide((prev) => (prev + 1) % slides.length);
    }, 5500);
    return () => window.clearInterval(timer);
  }, [slides.length]);

  const currentSlide = slides[activeSlide] || slides[0];
  const heroProduct =
    products.find((p) => p.id === currentSlide.productId) || products[0];

  // Curated 12 popular phones across every brand including Tecno, Infinix, OnePlus, Moto, Honor & Pixel
  const popularProducts = (() => {
    const popular = products.filter((p) => p.isPopular);
    const preferredOrder = [
      'tecno-spark-go-1',
      'redmi-14c',
      'samsung-galaxy-a06',
      'infinix-hot-50-pro-plus',
      'moto-g85-5g',
      'oneplus-nord-ce-4-lite',
      'redmi-note-14-5g',
      'tecno-camon-30-pro-5g',
      'oneplus-nord-4-5g',
      'honor-x9c-5g',
      'google-pixel-8a',
      'oppo-reno-13-5g',
    ];
    const prioritized = preferredOrder
      .map((id) => products.find((p) => p.id === id))
      .filter((p): p is Product => Boolean(p));
    const seen = new Set(prioritized.map((p) => p.id));
    const remaining = popular.filter((p) => !seen.has(p.id));
    return [...prioritized, ...remaining].slice(0, 12);
  })();

  // Show ALL matching phones directly (no "Show More" button)
  const showcaseProducts = (() => {
    const phonesOnly = products.filter((p) => p.category !== 'accessories');
    switch (showcaseFilter) {
      case 'all':
        return [...phonesOnly].sort((a, b) => a.price - b.price);
      case 'under15':
        return phonesOnly
          .filter((p) => p.price <= 15000)
          .sort((a, b) => a.price - b.price);
      case '15to30':
        return phonesOnly
          .filter((p) => p.price > 15000 && p.price <= 30000)
          .sort((a, b) => a.price - b.price);
      case '30to50':
        return phonesOnly
          .filter((p) => p.price > 30000 && p.price <= 50000)
          .sort((a, b) => a.price - b.price);
      case 'flagships':
        return phonesOnly
          .filter((p) => p.price > 50000)
          .sort((a, b) => b.price - a.price);
      case 'accessories':
        return products.filter((p) => p.category === 'accessories');
    }
  })();

  const categoryIconMap: Record<string, string> = {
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

  return (
    <div className="space-y-6 sm:space-y-9 pb-10">
      {/* 1. COMPACT, MOBILE-FRIENDLY HERO BANNER */}
      <section className="max-w-7xl mx-auto px-3 sm:px-6 lg:px-8 pt-3 sm:pt-4">
        <div className="relative overflow-hidden rounded-2xl sm:rounded-3xl bg-gradient-to-r from-[#1D104A] via-[#3E1FA0] to-[#1D4ED8] shadow-[0_12px_32px_rgba(49,26,139,0.20)]">
          <div
            aria-hidden="true"
            className="pointer-events-none absolute -top-16 -left-12 w-44 h-44 rounded-full bg-violet-400/25 blur-2xl"
          />
          <div
            aria-hidden="true"
            className="pointer-events-none absolute -bottom-16 right-4 w-48 h-48 rounded-full bg-sky-400/25 blur-2xl"
          />

          <div className="relative grid grid-cols-12 items-center gap-2.5 sm:gap-6 px-4 py-3.5 sm:px-7 sm:py-5 lg:px-9 lg:py-6">
            {/* Left Copy Column */}
            <div className="col-span-7 sm:col-span-7 flex flex-col justify-center min-w-0">
              <h1 className="font-display font-extrabold text-[17px] sm:text-2xl lg:text-[32px] text-white leading-[1.16] tracking-tight">
                {currentSlide.title}{' '}
                <span className="bg-gradient-to-r from-sky-200 via-white to-violet-200 bg-clip-text text-transparent">
                  {currentSlide.accentWord}
                </span>
              </h1>

              <p className="hidden sm:block text-xs lg:text-sm text-indigo-100/90 leading-snug max-w-md mt-1.5 line-clamp-2">
                {currentSlide.subtitle}
              </p>

              <p className="font-mono font-semibold text-xs sm:text-sm text-sky-200 tabular-nums mt-1 sm:mt-2">
                {currentSlide.priceHighlight}
              </p>

              <div className="flex items-center gap-3 mt-2.5 sm:mt-3.5">
                <button
                  type="button"
                  onClick={() => onOrderNow(heroProduct)}
                  className="min-h-[34px] sm:min-h-[40px] px-3.5 sm:px-5 py-1.5 rounded-xl bg-white hover:bg-violet-50 text-violet-900 text-xs sm:text-sm font-bold inline-flex items-center gap-1.5 shadow-md shadow-slate-950/15 active:scale-[0.98] transition-all cursor-pointer whitespace-nowrap"
                >
                  <span>{currentSlide.ctaLabel}</span>
                  <ArrowRight className="w-3.5 h-3.5 sm:w-4 sm:h-4" />
                </button>

                {slides.length > 1 && (
                  <div
                    className="flex items-center gap-1.5"
                    role="tablist"
                    aria-label="Hero promotions"
                  >
                    {slides.map((slide, index) => (
                      <button
                        key={slide.id}
                        type="button"
                        role="tab"
                        aria-selected={index === activeSlide}
                        aria-label={`Show slide ${index + 1}: ${slide.accentWord}`}
                        onClick={() => setActiveSlide(index)}
                        className={`h-1.5 rounded-full transition-all duration-300 cursor-pointer ${
                          index === activeSlide
                            ? 'w-5 bg-white'
                            : 'w-1.5 bg-white/40 hover:bg-white/65'
                        }`}
                      />
                    ))}
                  </div>
                )}
              </div>
            </div>

            {/* Right Compact Floating Device Visual */}
            <div className="col-span-5 sm:col-span-5 flex justify-end">
              <button
                type="button"
                onClick={() => onViewDetails(heroProduct)}
                aria-label={`Inspect ${heroProduct?.name || currentSlide.title}`}
                className="group relative block w-full max-w-[155px] sm:max-w-[270px] lg:max-w-[330px] aspect-[4/3] rounded-xl sm:rounded-2xl overflow-hidden bg-white ring-1 ring-white/25 shadow-lg cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white"
              >
                <SafeImage
                  src={currentSlide.image}
                  alt={currentSlide.title}
                  fallbackTitle="RJ Mobile Shop"
                  className="w-full h-full object-cover object-center group-hover:scale-[1.04] transition-transform duration-500"
                />
              </button>
            </div>
          </div>
        </div>
      </section>

      {/* 2. SHOP BY BRAND STRIP (14 BRANDS: 2 ROWS OF 7 ON DESKTOP, SWIPEABLE ON MOBILE) */}
      <section className="max-w-7xl mx-auto px-3 sm:px-6 lg:px-8">
        <div className="flex items-end justify-between gap-4 mb-3.5">
          <h2 className="font-display font-bold text-lg sm:text-2xl text-slate-900 tracking-tight">
            Shop by Brand
          </h2>
          <button
            type="button"
            onClick={() => onSelectCategory('all')}
            className="text-xs sm:text-sm font-semibold text-violet-700 hover:text-blue-600 inline-flex items-center gap-1 whitespace-nowrap shrink-0 cursor-pointer"
          >
            <span>All Brands</span>
            <ArrowRight className="w-4 h-4" />
          </button>
        </div>

        <div className="flex lg:grid lg:grid-cols-7 gap-2.5 sm:gap-3 overflow-x-auto no-scrollbar snap-x pb-1">
          {visibleCategories.map((category) => {
            const count = products.filter((p) => p.category === category.id).length;
            return (
              <button
                key={category.id}
                type="button"
                onClick={() => onSelectCategory(category.id)}
                className="group snap-start shrink-0 w-[96px] sm:w-[118px] lg:w-auto p-2.5 sm:p-3 rounded-2xl bg-white hover:bg-violet-50/40 border border-slate-200/80 hover:border-violet-300 shadow-[0_2px_10px_rgba(15,23,42,0.03)] hover:shadow-[0_10px_24px_rgba(91,33,182,0.09)] hover:-translate-y-0.5 flex flex-col items-center text-center transition-all duration-200 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-violet-600"
              >
                <div className="w-12 h-12 sm:w-14 sm:h-14 rounded-xl sm:rounded-2xl bg-[#F4F6FB] border border-slate-100 overflow-hidden mb-2 flex items-center justify-center group-hover:scale-105 transition-transform duration-200">
                  <SafeImage
                    src={category.image || categoryIconMap[category.id] || IMAGES.heroFlagships}
                    alt={category.name}
                    fallbackTitle={category.name}
                    className="w-full h-full object-cover"
                  />
                </div>
                <span className="font-display font-semibold text-xs sm:text-sm text-slate-900 group-hover:text-violet-700 transition-colors whitespace-nowrap">
                  {category.name}
                </span>
                <span className="text-[10px] sm:text-[11px] text-slate-500 mt-0.5 tabular-nums">
                  {count} {count === 1 ? 'model' : 'models'}
                </span>
              </button>
            );
          })}
        </div>
      </section>

      {/* 3. POPULAR SMARTPHONES SECTION (12 TOP MODELS) */}
      <section className="max-w-7xl mx-auto px-3 sm:px-6 lg:px-8">
        <div className="flex items-end justify-between gap-4 mb-4">
          <div>
            <h2 className="font-display font-bold text-lg sm:text-2xl text-slate-900 tracking-tight">
              Popular Smartphones
            </h2>
            <p className="text-xs sm:text-sm text-slate-500 mt-0.5">
              Top-selling authentic smartphones at RJ Mobile Shop
            </p>
          </div>
          <button
            type="button"
            onClick={() => onSelectCategory('all')}
            className="text-xs sm:text-sm font-semibold text-violet-700 hover:text-blue-600 inline-flex items-center gap-1 whitespace-nowrap shrink-0 cursor-pointer"
          >
            <span>View All</span>
            <ArrowRight className="w-4 h-4" />
          </button>
        </div>

        <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-3 sm:gap-5">
          {popularProducts.map((product) => (
            <ProductCard
              key={product.id}
              product={product}
              isWishlisted={wishlistIds.includes(product.id)}
              onToggleWishlist={onToggleWishlist}
              onViewDetails={onViewDetails}
              onQuickAdd={onQuickAdd}
            />
          ))}
        </div>
      </section>

      {/* 4. ALL SMARTPHONES BY BUDGET (EVERY PHONE VISIBLE DIRECTLY) */}
      <section
        ref={offersRef}
        id="special-offers"
        className="max-w-7xl mx-auto px-3 sm:px-6 lg:px-8 scroll-mt-20"
      >
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3.5 mb-4">
          <div>
            <h2 className="font-display font-bold text-lg sm:text-2xl text-slate-900 tracking-tight">
              All Smartphones
            </h2>
            <p className="text-xs sm:text-sm text-slate-500 mt-0.5">
              Browse all official smartphones from ৳7,999 to flagship models
            </p>
          </div>

          {/* Interactive Price-Tier Segmented Control */}
          <div className="flex items-center gap-1 p-1 bg-white border border-slate-200/80 rounded-xl shadow-2xs overflow-x-auto no-scrollbar shrink-0">
            {(
              [
                { id: 'all', label: 'All Phones' },
                { id: 'under15', label: '৳7K – ৳15K' },
                { id: '15to30', label: '৳15K – ৳30K' },
                { id: '30to50', label: '৳30K – ৳50K' },
                { id: 'flagships', label: 'Flagships' },
                { id: 'accessories', label: 'Accessories' },
              ] as const
            ).map((tab) => (
              <button
                key={tab.id}
                type="button"
                onClick={() => setShowcaseFilter(tab.id)}
                className={`px-3 py-1.5 sm:px-3.5 sm:py-2 rounded-lg text-xs font-semibold whitespace-nowrap shrink-0 transition-all cursor-pointer tabular-nums ${
                  showcaseFilter === tab.id
                    ? 'bg-gradient-to-r from-violet-700 to-blue-600 text-white shadow-xs'
                    : 'text-slate-600 hover:text-slate-900 hover:bg-slate-50'
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>
        </div>

        <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-3 sm:gap-5">
          {showcaseProducts.map((product) => (
            <ProductCard
              key={product.id}
              product={product}
              isWishlisted={wishlistIds.includes(product.id)}
              onToggleWishlist={onToggleWishlist}
              onViewDetails={onViewDetails}
              onQuickAdd={onQuickAdd}
            />
          ))}
        </div>
      </section>
    </div>
  );
};
