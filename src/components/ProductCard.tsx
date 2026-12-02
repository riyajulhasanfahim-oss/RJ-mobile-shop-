import React from 'react';
import { Heart, ShoppingCart, Star } from 'lucide-react';
import { formatBDT } from '../data/catalog';
import { Product } from '../types/store';
import { SafeImage } from './SafeImage';

interface ProductCardProps {
  product: Product;
  isWishlisted: boolean;
  onToggleWishlist: (productId: string) => void;
  onViewDetails: (product: Product) => void;
  onQuickAdd: (product: Product) => void;
}

export const ProductCard: React.FC<ProductCardProps> = ({
  product,
  isWishlisted,
  onToggleWishlist,
  onViewDetails,
  onQuickAdd,
}) => {
  const baseStorage = product.storageOptions[0]?.label;
  const isAvailable = product.inStock && product.stockCount > 0;

  return (
    <article className="group bg-white rounded-2xl border border-slate-200/80 shadow-[0_2px_10px_rgba(15,23,42,0.04)] hover:-translate-y-0.5 hover:shadow-[0_14px_30px_rgba(91,33,182,0.11)] hover:border-violet-200 transition-all duration-200 flex flex-col overflow-hidden">
      {/* Product Image Area (4:3 uniform studio frame) */}
      <div className="relative aspect-[4/3] bg-[#F4F6FB] overflow-hidden">
        <button
          type="button"
          onClick={() => onViewDetails(product)}
          className="w-full h-full block focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-violet-600 cursor-pointer"
          aria-label={`View details for ${product.name}`}
        >
          <SafeImage
            src={product.image}
            alt={product.name}
            fallbackTitle={product.name}
            className="w-full h-full object-cover object-center group-hover:scale-[1.05] transition-transform duration-300"
          />
        </button>

        {/* Single Crisp Discount Badge */}
        {product.discountPercent > 0 && (
          <span className="absolute top-2.5 left-2.5 px-2 py-0.5 rounded-lg bg-gradient-to-r from-violet-700 to-blue-600 text-white text-[11px] font-semibold tracking-tight shadow-xs pointer-events-none tabular-nums">
            -{product.discountPercent}%
          </span>
        )}

        {/* Wishlist Toggle Button */}
        <button
          type="button"
          onClick={() => onToggleWishlist(product.id)}
          aria-label={
            isWishlisted ? `Remove ${product.name} from wishlist` : `Save ${product.name} to wishlist`
          }
          aria-pressed={isWishlisted}
          className={`absolute top-2 right-2 min-w-[38px] min-h-[38px] rounded-full flex items-center justify-center transition-all duration-150 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-violet-600 ${
            isWishlisted
              ? 'bg-violet-600 text-white shadow-sm'
              : 'bg-white/90 text-slate-500 hover:text-violet-700 hover:bg-white shadow-xs'
          }`}
        >
          <Heart className={`w-4 h-4 ${isWishlisted ? 'fill-current' : ''}`} />
        </button>
      </div>

      {/* Product Body */}
      <div className="p-3 sm:p-4 flex flex-col flex-1">
        {/* Clean unboxed metadata row */}
        <div className="flex items-center justify-between gap-2 text-[11px] sm:text-xs text-slate-500 mb-1">
          <span className="font-medium uppercase tracking-wide text-slate-400 truncate">
            {product.brand}
          </span>
          <span className="inline-flex items-center gap-0.5 shrink-0 tabular-nums text-slate-600 font-medium">
            <Star className="w-3 h-3 fill-amber-400 text-amber-400" />
            {product.rating.toFixed(1)}
          </span>
        </div>

        {/* Product Name */}
        <h3 className="font-display font-semibold text-sm sm:text-[15px] text-slate-900 leading-snug line-clamp-1 mb-0.5">
          <button
            type="button"
            onClick={() => onViewDetails(product)}
            className="text-left hover:text-violet-700 transition-colors cursor-pointer focus-visible:outline-none focus-visible:underline"
          >
            {product.name}
          </button>
        </h3>

        {/* Subtle variant / availability cue */}
        <p className="text-[11px] text-slate-500 truncate mb-2.5">
          {baseStorage ? `${baseStorage} · ` : ''}
          <span className={isAvailable ? 'text-emerald-600 font-medium' : 'text-rose-500 font-medium'}>
            {isAvailable ? 'In Stock' : 'Out of Stock'}
          </span>
        </p>

        {/* Pricing Row (Tabular Numerals) */}
        <div className="flex items-baseline flex-wrap gap-x-2 gap-y-0.5 mb-3 mt-auto">
          <span className="font-mono font-bold text-[15px] sm:text-[17px] text-violet-700 tabular-nums">
            {formatBDT(product.price)}
          </span>
          {product.oldPrice > product.price && (
            <span className="font-mono text-[11px] sm:text-xs text-slate-400 line-through tabular-nums">
              {formatBDT(product.oldPrice)}
            </span>
          )}
        </div>

        {/* Action Row: View Details + Quick Cart */}
        <div className="flex items-center gap-1.5 sm:gap-2">
          <button
            type="button"
            onClick={() => onViewDetails(product)}
            className="flex-1 min-h-[40px] sm:min-h-[42px] px-2.5 sm:px-3 py-2 rounded-xl bg-gradient-to-r from-violet-700 to-blue-600 hover:from-violet-800 hover:to-blue-700 text-white text-xs sm:text-[13px] font-semibold whitespace-nowrap shadow-xs shadow-violet-700/15 transition-all duration-150 active:scale-[0.98] cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-violet-600 focus-visible:ring-offset-1"
          >
            View Details
          </button>
          <button
            type="button"
            disabled={!isAvailable}
            onClick={() => onQuickAdd(product)}
            aria-label={
              isAvailable
                ? `Add ${product.name} to cart`
                : `${product.name} is out of stock`
            }
            title={isAvailable ? 'Add to Cart' : 'Out of Stock'}
            className="min-w-[40px] min-h-[40px] sm:min-w-[42px] sm:min-h-[42px] rounded-xl border border-violet-200/90 bg-violet-50/70 hover:bg-violet-100 disabled:opacity-45 disabled:cursor-not-allowed text-violet-700 flex items-center justify-center transition-colors duration-150 active:scale-[0.96] cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-violet-600"
          >
            <ShoppingCart className="w-4 h-4" />
          </button>
        </div>
      </div>
    </article>
  );
};
