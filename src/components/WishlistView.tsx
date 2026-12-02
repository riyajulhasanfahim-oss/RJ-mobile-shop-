import React from 'react';
import { ArrowRight, Heart } from 'lucide-react';
import { Product } from '../types/store';
import { ProductCard } from './ProductCard';

interface WishlistViewProps {
  products: Product[];
  wishlistIds: string[];
  onToggleWishlist: (productId: string) => void;
  onViewDetails: (product: Product) => void;
  onQuickAdd: (product: Product) => void;
  onBrowseAll: () => void;
}

export const WishlistView: React.FC<WishlistViewProps> = ({
  products,
  wishlistIds,
  onToggleWishlist,
  onViewDetails,
  onQuickAdd,
  onBrowseAll,
}) => {
  const savedProducts = products.filter((p) => wishlistIds.includes(p.id));

  return (
    <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6 sm:py-8 space-y-6 min-h-[60vh]">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3">
        <div>
          <p className="text-xs font-semibold text-violet-700 mb-1">Saved Devices</p>
          <h1 className="font-display font-bold text-2xl sm:text-3xl text-slate-900 tracking-tight">
            My Wishlist
          </h1>
          <p className="text-sm text-slate-500 mt-1 tabular-nums">
            {savedProducts.length} saved {savedProducts.length === 1 ? 'item' : 'items'} ready when you are
          </p>
        </div>
      </div>

      {savedProducts.length === 0 ? (
        <div className="bg-white rounded-3xl border border-slate-200/80 p-10 sm:p-14 text-center space-y-4">
          <div className="w-16 h-16 rounded-2xl bg-violet-50 text-violet-700 flex items-center justify-center mx-auto">
            <Heart className="w-7 h-7" />
          </div>
          <div className="space-y-1.5">
            <h2 className="font-display font-bold text-xl text-slate-900">
              No saved smartphones yet
            </h2>
            <p className="text-sm text-slate-500 max-w-md mx-auto">
              Tap the heart icon on any smartphone or accessory to compare prices and save favorites for later.
            </p>
          </div>
          <button
            type="button"
            onClick={onBrowseAll}
            className="min-h-[46px] px-6 rounded-xl bg-gradient-to-r from-violet-700 to-blue-600 text-white text-sm font-semibold inline-flex items-center gap-2 cursor-pointer"
          >
            <span>Browse Smartphones</span>
            <ArrowRight className="w-4 h-4" />
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-3.5 sm:gap-5">
          {savedProducts.map((product) => (
            <ProductCard
              key={product.id}
              product={product}
              isWishlisted={true}
              onToggleWishlist={onToggleWishlist}
              onViewDetails={onViewDetails}
              onQuickAdd={onQuickAdd}
            />
          ))}
        </div>
      )}
    </section>
  );
};
