import React, { useEffect, useState } from 'react';
import {
  ArrowLeft,
  Check,
  Heart,
  Minus,
  Plus,
  ShieldCheck,
  ShoppingBag,
  ShoppingCart,
  Star,
  Truck,
} from 'lucide-react';
import {
  FREE_DELIVERY_THRESHOLD,
  buildSamePhoneGallery,
  formatBDT,
} from '../data/catalog';
import { CategoryId, Product, SiteSettings } from '../types/store';
import { ProductCard } from './ProductCard';
import { SafeImage } from './SafeImage';

interface ProductDetailsViewProps {
  product: Product;
  allProducts: Product[];
  siteSettings?: SiteSettings;
  isWishlisted: boolean;
  wishlistIds: string[];
  onBack: () => void;
  onSelectCategory: (category: CategoryId) => void;
  onToggleWishlist: (productId: string) => void;
  onAddToCart: (params: {
    product: Product;
    color: string;
    storage: string;
    unitPrice: number;
    oldUnitPrice: number;
    quantity: number;
  }) => void;
  onOrderNow: (params: {
    product: Product;
    color: string;
    storage: string;
    unitPrice: number;
    oldUnitPrice: number;
    quantity: number;
  }) => void;
  onViewDetails: (product: Product) => void;
  onQuickAdd: (product: Product) => void;
}

export const ProductDetailsView: React.FC<ProductDetailsViewProps> = ({
  product,
  allProducts,
  siteSettings,
  isWishlisted,
  wishlistIds,
  onBack,
  onSelectCategory,
  onToggleWishlist,
  onAddToCart,
  onOrderNow,
  onViewDetails,
  onQuickAdd,
}) => {
  const [selectedSlideIdx, setSelectedSlideIdx] = useState(0);
  const [selectedColorIdx, setSelectedColorIdx] = useState(0);
  const [selectedStorageIdx, setSelectedStorageIdx] = useState(0);
  const [quantity, setQuantity] = useState(1);

  useEffect(() => {
    setSelectedSlideIdx(0);
    setSelectedColorIdx(0);
    setSelectedStorageIdx(0);
    setQuantity(1);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }, [product.id]);

  const gallerySlides =
    product.gallery && product.gallery.length === 3
      ? product.gallery
      : buildSamePhoneGallery(product.id, product.image);

  const activeSlide = gallerySlides[selectedSlideIdx] || gallerySlides[0];
  const activeColor = product.colors[selectedColorIdx] || product.colors[0];
  const activeStorage = product.storageOptions[selectedStorageIdx] || product.storageOptions[0];

  const unitPrice = product.price + (activeStorage?.priceDelta || 0);
  const oldUnitPrice = product.oldPrice + (activeStorage?.priceDelta || 0);
  const savings = Math.max(0, oldUnitPrice - unitPrice);

  const relatedProducts = allProducts
    .filter((p) => p.id !== product.id)
    .sort((a, b) => Number(b.category === product.category) - Number(a.category === product.category))
    .slice(0, 4);

  const buildPayload = () => ({
    product,
    color: activeColor?.name || 'Standard',
    storage: activeStorage?.label || 'Standard',
    unitPrice,
    oldUnitPrice,
    quantity,
  });

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-5 sm:py-8 space-y-10 pb-24 md:pb-12">
      {/* Breadcrumb & Back */}
      <div className="flex items-center justify-between gap-4">
        <div className="flex items-center gap-2 text-xs sm:text-sm text-slate-500 min-w-0">
          <button
            type="button"
            onClick={onBack}
            className="inline-flex items-center gap-1.5 font-semibold text-slate-700 hover:text-violet-700 min-h-[40px] pr-2 cursor-pointer shrink-0"
          >
            <ArrowLeft className="w-4 h-4" />
            <span>Back</span>
          </button>
          <span aria-hidden="true">/</span>
          <button
            type="button"
            onClick={() => onSelectCategory(product.category)}
            className="hover:text-violet-700 capitalize cursor-pointer shrink-0"
          >
            {product.category}
          </button>
          <span aria-hidden="true">/</span>
          <span className="text-slate-900 font-medium truncate">{product.name}</span>
        </div>
      </div>

      {/* Main PDP Split Layout: Sticky Gallery Left + Contiguous Purchase Module Right */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 lg:gap-10 items-start">
        {/* Left: Interactive Image Gallery */}
        <div className="lg:col-span-6 lg:sticky lg:top-24 space-y-3.5">
          <div className="relative aspect-[4/3] rounded-3xl bg-[#F4F6FB] border border-slate-200/80 overflow-hidden shadow-xs">
            <SafeImage
              src={activeSlide.image}
              alt={`${product.name} — ${activeSlide.label}`}
              fallbackTitle={product.name}
              className={`w-full h-full object-cover transition-transform duration-300 ${
                activeSlide.objectPosition || 'object-center'
              } ${activeSlide.scaleClass || ''}`}
            />
            {product.discountPercent > 0 && (
              <span className="absolute top-4 left-4 px-3 py-1 rounded-lg bg-gradient-to-r from-violet-700 to-blue-600 text-white text-xs font-bold shadow-sm">
                Save {product.discountPercent}%
              </span>
            )}
            <span className="absolute bottom-3 left-4 text-xs font-medium text-slate-700 bg-white/90 backdrop-blur-xs px-2.5 py-1 rounded-lg border border-slate-200/70">
              {activeSlide.label}
            </span>
          </div>

          {/* 3-Image Same-Phone Thumbnail Selector */}
          <div className="grid grid-cols-3 gap-2.5 sm:gap-3">
            {gallerySlides.map((slide, idx) => (
              <button
                key={slide.id}
                type="button"
                onClick={() => setSelectedSlideIdx(idx)}
                aria-label={`View ${slide.label}`}
                aria-current={idx === selectedSlideIdx ? 'true' : undefined}
                className={`relative aspect-[4/3] rounded-xl overflow-hidden bg-[#F4F6FB] border-2 transition-all cursor-pointer ${
                  idx === selectedSlideIdx
                    ? 'border-violet-700 ring-2 ring-violet-100'
                    : 'border-slate-200/80 hover:border-violet-300 opacity-80 hover:opacity-100'
                }`}
              >
                <SafeImage
                  src={slide.image}
                  alt={`${product.name} — ${slide.label}`}
                  className={`w-full h-full object-cover ${slide.objectPosition || 'object-center'} ${
                    slide.scaleClass || ''
                  }`}
                />
              </button>
            ))}
          </div>
        </div>

        {/* Right: Contiguous Purchase Module */}
        <div className="lg:col-span-6 bg-white rounded-3xl border border-slate-200/80 p-5 sm:p-7 shadow-[0_6px_28px_rgba(15,23,42,0.04)] space-y-6">
          {/* Header Metadata + Title */}
          <div>
            <div className="flex items-center justify-between gap-3 text-xs text-slate-500 mb-2">
              <div className="flex items-center gap-2 flex-wrap">
                <span className="font-semibold text-violet-700">{product.brand}</span>
                <span aria-hidden="true">·</span>
                <span className="inline-flex items-center gap-1 text-slate-700 font-medium tabular-nums">
                  <Star className="w-3.5 h-3.5 fill-amber-400 text-amber-400" />
                  {product.rating.toFixed(1)} ({product.reviewCount} reviews)
                </span>
                <span aria-hidden="true">·</span>
                {product.inStock && product.stockCount > 0 ? (
                  <span className="text-emerald-700 font-medium">
                    In Stock ({product.stockCount} ready)
                  </span>
                ) : (
                  <span className="text-rose-600 font-semibold">Out of Stock</span>
                )}
              </div>

              <button
                type="button"
                onClick={() => onToggleWishlist(product.id)}
                aria-label={isWishlisted ? 'Remove from wishlist' : 'Add to wishlist'}
                aria-pressed={isWishlisted}
                className={`min-w-[42px] min-h-[42px] rounded-xl border flex items-center justify-center transition-colors cursor-pointer ${
                  isWishlisted
                    ? 'bg-violet-50 border-violet-300 text-violet-700'
                    : 'bg-white border-slate-200 text-slate-500 hover:text-violet-700'
                }`}
              >
                <Heart className={`w-4 h-4 ${isWishlisted ? 'fill-current' : ''}`} />
              </button>
            </div>

            <h1 className="font-display font-extrabold text-2xl sm:text-3xl text-slate-950 tracking-tight text-balance">
              {product.name}
            </h1>
            <p className="text-sm sm:text-[15px] text-slate-600 mt-2 leading-relaxed">
              {product.shortDescription}
            </p>
          </div>

          {/* Pricing Block */}
          <div className="p-4 rounded-2xl bg-[#F8F9FC] border border-slate-200/70 flex flex-wrap items-baseline justify-between gap-3">
            <div>
              <div className="flex items-baseline gap-2.5 flex-wrap">
                <span className="font-mono font-bold text-2xl sm:text-3xl text-violet-700 tabular-nums">
                  {formatBDT(unitPrice)}
                </span>
                {oldUnitPrice > unitPrice && (
                  <span className="font-mono text-sm sm:text-base text-slate-400 line-through tabular-nums">
                    {formatBDT(oldUnitPrice)}
                  </span>
                )}
              </div>
              {savings > 0 && (
                <p className="text-xs font-semibold text-blue-700 mt-1 tabular-nums">
                  You save {formatBDT(savings)} today · Cash on Delivery available
                </p>
              )}
            </div>

            <div className="text-xs text-slate-500">
              {(siteSettings?.freeDeliveryThreshold ?? FREE_DELIVERY_THRESHOLD) > 0 &&
              unitPrice >= (siteSettings?.freeDeliveryThreshold ?? FREE_DELIVERY_THRESHOLD) ? (
                <span className="font-semibold text-emerald-700">Free Nationwide Delivery</span>
              ) : (
                <span className="font-mono tabular-nums">
                  Delivery: {formatBDT(siteSettings?.insideCityDeliveryCharge ?? 80)} ({siteSettings?.insideCityName || 'Dhaka'}) / {formatBDT(siteSettings?.outsideCityDeliveryCharge ?? 150)} Outside
                </span>
              )}
            </div>
          </div>

          {/* Color Finish Selector */}
          <div className="space-y-2.5">
            <div className="flex items-center justify-between text-sm">
              <span className="font-semibold text-slate-900">Finish</span>
              <span className="text-slate-600 font-medium">{activeColor?.name}</span>
            </div>
            <div className="flex flex-wrap gap-2.5">
              {product.colors.map((color, idx) => {
                const selected = idx === selectedColorIdx;
                return (
                  <button
                    key={color.name}
                    type="button"
                    onClick={() => setSelectedColorIdx(idx)}
                    className={`min-h-[44px] px-3.5 py-2 rounded-xl border text-xs sm:text-sm font-medium inline-flex items-center gap-2 transition-all cursor-pointer ${
                      selected
                        ? 'border-violet-700 bg-violet-50/70 text-violet-900 ring-1 ring-violet-700'
                        : 'border-slate-200 bg-white text-slate-700 hover:border-slate-300'
                    }`}
                  >
                    <span
                      className="w-4 h-4 rounded-full border border-black/15 shrink-0"
                      style={{ backgroundColor: color.hex }}
                    />
                    <span>{color.name}</span>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Storage / Edition Selector */}
          <div className="space-y-2.5">
            <span className="block text-sm font-semibold text-slate-900">
              Storage & Memory
            </span>
            <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5">
              {product.storageOptions.map((option, idx) => {
                const selected = idx === selectedStorageIdx;
                const optionPrice = product.price + option.priceDelta;
                return (
                  <button
                    key={option.label}
                    type="button"
                    onClick={() => setSelectedStorageIdx(idx)}
                    className={`min-h-[52px] px-3 py-2 rounded-xl border text-left transition-all cursor-pointer ${
                      selected
                        ? 'border-violet-700 bg-violet-50/80 ring-1 ring-violet-700'
                        : 'border-slate-200 bg-white hover:border-slate-300'
                    }`}
                  >
                    <span
                      className={`block text-xs sm:text-sm font-semibold ${
                        selected ? 'text-violet-900' : 'text-slate-900'
                      }`}
                    >
                      {option.label}
                    </span>
                    <span className="block text-[11px] font-mono text-slate-500 tabular-nums mt-0.5">
                      {formatBDT(optionPrice)}
                    </span>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Quantity & Action CTAs */}
          <div className="space-y-3 pt-1">
            <div className="flex items-center justify-between gap-4">
              <span className="text-sm font-semibold text-slate-900">Quantity</span>
              <div className="inline-flex items-center rounded-xl border border-slate-200 bg-slate-50">
                <button
                  type="button"
                  onClick={() => setQuantity((q) => Math.max(1, q - 1))}
                  aria-label="Decrease quantity"
                  className="w-11 h-11 flex items-center justify-center text-slate-700 hover:text-violet-700 cursor-pointer"
                >
                  <Minus className="w-4 h-4" />
                </button>
                <span className="w-10 text-center font-mono font-semibold text-sm text-slate-900 tabular-nums">
                  {quantity}
                </span>
                <button
                  type="button"
                  onClick={() => setQuantity((q) => Math.min(product.stockCount, q + 1))}
                  aria-label="Increase quantity"
                  className="w-11 h-11 flex items-center justify-center text-slate-700 hover:text-violet-700 cursor-pointer"
                >
                  <Plus className="w-4 h-4" />
                </button>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <button
                type="button"
                disabled={!product.inStock || product.stockCount <= 0}
                onClick={() => onOrderNow(buildPayload())}
                className="min-h-[50px] px-6 rounded-xl bg-gradient-to-r from-violet-700 to-blue-600 hover:from-violet-800 hover:to-blue-700 disabled:opacity-50 disabled:cursor-not-allowed text-white font-semibold text-sm inline-flex items-center justify-center gap-2 shadow-md shadow-violet-700/20 active:scale-[0.98] transition-all cursor-pointer"
              >
                <ShoppingBag className="w-4 h-4" />
                <span>{product.inStock && product.stockCount > 0 ? 'Order Now' : 'Out of Stock'}</span>
              </button>

              <button
                type="button"
                disabled={!product.inStock || product.stockCount <= 0}
                onClick={() => onAddToCart(buildPayload())}
                className="min-h-[50px] px-6 rounded-xl bg-violet-50 hover:bg-violet-100 disabled:opacity-50 disabled:cursor-not-allowed text-violet-800 border border-violet-200 font-semibold text-sm inline-flex items-center justify-center gap-2 active:scale-[0.98] transition-colors cursor-pointer"
              >
                <ShoppingCart className="w-4 h-4" />
                <span>Add to Cart</span>
              </button>
            </div>
          </div>

          {/* Warranty & Delivery Assurances */}
          <div className="pt-4 border-t border-slate-100 grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs text-slate-600">
            <div className="flex items-start gap-2.5">
              <ShieldCheck className="w-4 h-4 text-violet-700 shrink-0 mt-0.5" />
              <div>
                <p className="font-semibold text-slate-900">{product.warranty}</p>
                <p>100% genuine IMEI verified at RJ Mobile Shop</p>
              </div>
            </div>
            <div className="flex items-start gap-2.5">
              <Truck className="w-4 h-4 text-blue-600 shrink-0 mt-0.5" />
              <div>
                <p className="font-semibold text-slate-900">Express Insured Delivery</p>
                <p>Same-day in Dhaka · 24–48 hrs nationwide</p>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Key Highlights + Technical Specifications */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 lg:gap-8">
        {/* Highlights */}
        <div className="lg:col-span-5 bg-white rounded-3xl border border-slate-200/80 p-6 space-y-4">
          <h2 className="font-display font-bold text-lg sm:text-xl text-slate-900">
            Key Highlights
          </h2>
          <ul className="space-y-3">
            {product.highlights.map((item) => (
              <li key={item} className="flex items-start gap-3 text-sm text-slate-700 leading-relaxed">
                <span className="w-5 h-5 rounded-full bg-violet-100 text-violet-700 flex items-center justify-center shrink-0 mt-0.5">
                  <Check className="w-3.5 h-3.5" />
                </span>
                <span>{item}</span>
              </li>
            ))}
          </ul>
        </div>

        {/* Technical Specifications Table */}
        <div className="lg:col-span-7 bg-white rounded-3xl border border-slate-200/80 p-6 space-y-4">
          <h2 className="font-display font-bold text-lg sm:text-xl text-slate-900">
            Technical Specifications
          </h2>
          <dl className="divide-y divide-slate-100">
            {product.specs.map((spec) => (
              <div
                key={spec.label}
                className="py-3 grid grid-cols-1 sm:grid-cols-12 gap-1 sm:gap-4 text-sm"
              >
                <dt className="sm:col-span-4 font-semibold text-slate-500">{spec.label}</dt>
                <dd className="sm:col-span-8 text-slate-900 font-medium tabular-nums">
                  {spec.value}
                </dd>
              </div>
            ))}
          </dl>
        </div>
      </div>

      {/* Related Products */}
      <section className="space-y-4">
        <h2 className="font-display font-bold text-xl sm:text-2xl text-slate-900 tracking-tight">
          Customers Also Viewed
        </h2>
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-3.5 sm:gap-5">
          {relatedProducts.map((item) => (
            <ProductCard
              key={item.id}
              product={item}
              isWishlisted={wishlistIds.includes(item.id)}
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
