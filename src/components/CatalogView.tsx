import React, { useMemo, useState } from 'react';
import { Search, SlidersHorizontal, X } from 'lucide-react';
import { CATEGORIES } from '../data/catalog';
import { CategoryId, CategoryMeta, Product } from '../types/store';
import { ProductCard } from './ProductCard';

interface CatalogViewProps {
  products: Product[];
  categories?: CategoryMeta[];
  selectedCategory: CategoryId;
  wishlistIds: string[];
  onSelectCategory: (category: CategoryId) => void;
  onToggleWishlist: (productId: string) => void;
  onViewDetails: (product: Product) => void;
  onQuickAdd: (product: Product) => void;
}

type SortOption = 'featured' | 'price-asc' | 'price-desc' | 'discount';

export const CatalogView: React.FC<CatalogViewProps> = ({
  products,
  categories,
  selectedCategory,
  wishlistIds,
  onSelectCategory,
  onToggleWishlist,
  onViewDetails,
  onQuickAdd,
}) => {
  const [query, setQuery] = useState('');
  const [sortBy, setSortBy] = useState<SortOption>('featured');
  const [offersOnly, setOffersOnly] = useState(false);

  const visibleCategories = (categories && categories.length > 0 ? categories : CATEGORIES).filter(
    (c) => c.visible !== false
  );

  const filteredProducts = useMemo(() => {
    let list = [...products];

    if (selectedCategory !== 'all') {
      list = list.filter((p) => p.category === selectedCategory);
    }

    if (offersOnly) {
      list = list.filter((p) => p.isSpecialOffer || p.discountPercent >= 10);
    }

    if (query.trim()) {
      const q = query.trim().toLowerCase();
      list = list.filter(
        (p) =>
          p.name.toLowerCase().includes(q) ||
          p.brand.toLowerCase().includes(q) ||
          p.shortDescription.toLowerCase().includes(q)
      );
    }

    switch (sortBy) {
      case 'price-asc':
        list.sort((a, b) => a.price - b.price);
        break;
      case 'price-desc':
        list.sort((a, b) => b.price - a.price);
        break;
      case 'discount':
        list.sort((a, b) => b.discountPercent - a.discountPercent);
        break;
      case 'featured':
      default:
        list.sort((a, b) => Number(Boolean(b.isPopular)) - Number(Boolean(a.isPopular)));
        break;
    }

    return list;
  }, [products, selectedCategory, query, sortBy, offersOnly]);

  const activeCategoryName =
    selectedCategory === 'all'
      ? 'All Smartphones & Accessories'
      : visibleCategories.find((c) => c.id === selectedCategory)?.name || 'Catalog';

  return (
    <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6 sm:py-8 space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <p className="text-xs font-semibold text-violet-700 mb-1">RJ Mobile Shop Catalog</p>
          <h1 className="font-display font-bold text-2xl sm:text-3xl text-slate-900 tracking-tight">
            {activeCategoryName}
          </h1>
          <p className="text-sm text-slate-500 mt-1 tabular-nums">
            Showing {filteredProducts.length} {filteredProducts.length === 1 ? 'product' : 'products'} with official warranty
          </p>
        </div>

        {/* Search + Sort Row */}
        <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2.5 w-full sm:w-auto">
          <div className="relative flex-1 sm:w-64">
            <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="search"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Filter models..."
              className="w-full h-11 pl-10 pr-9 rounded-xl bg-white border border-slate-200 text-sm text-slate-900 placeholder:text-slate-400 focus:outline-none focus:border-violet-600 focus:ring-2 focus:ring-violet-100"
            />
            {query && (
              <button
                type="button"
                onClick={() => setQuery('')}
                aria-label="Clear filter"
                className="absolute right-2.5 top-1/2 -translate-y-1/2 p-1 text-slate-400 hover:text-slate-700 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            )}
          </div>

          <div className="flex items-center gap-2">
            <label htmlFor="catalog-sort" className="sr-only">
              Sort products
            </label>
            <div className="relative flex-1 sm:flex-none">
              <SlidersHorizontal className="w-4 h-4 text-slate-500 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
              <select
                id="catalog-sort"
                value={sortBy}
                onChange={(e) => setSortBy(e.target.value as SortOption)}
                className="w-full h-11 pl-9 pr-8 rounded-xl bg-white border border-slate-200 text-sm font-medium text-slate-700 focus:outline-none focus:border-violet-600 cursor-pointer"
              >
                <option value="featured">Sort: Popular</option>
                <option value="price-asc">Price: Low to High</option>
                <option value="price-desc">Price: High to Low</option>
                <option value="discount">Biggest Discount</option>
              </select>
            </div>

            <button
              type="button"
              onClick={() => setOffersOnly((prev) => !prev)}
              aria-pressed={offersOnly}
              className={`h-11 px-3.5 rounded-xl border text-xs sm:text-sm font-semibold whitespace-nowrap transition-colors cursor-pointer ${
                offersOnly
                  ? 'bg-violet-700 text-white border-violet-700'
                  : 'bg-white text-slate-700 border-slate-200 hover:border-violet-300'
              }`}
            >
              Deals Only
            </button>
          </div>
        </div>
      </div>

      {/* Interactive Brand Category Tabs */}
      <div className="flex items-center gap-2 overflow-x-auto no-scrollbar pb-1">
        <button
          type="button"
          onClick={() => onSelectCategory('all')}
          className={`min-h-[42px] px-4 rounded-xl text-sm font-semibold whitespace-nowrap shrink-0 transition-all cursor-pointer ${
            selectedCategory === 'all'
              ? 'bg-gradient-to-r from-violet-700 to-blue-600 text-white shadow-sm'
              : 'bg-white text-slate-700 border border-slate-200/80 hover:border-violet-300 hover:text-violet-700'
          }`}
        >
          All Brands
        </button>
        {visibleCategories.map((cat) => (
          <button
            key={cat.id}
            type="button"
            onClick={() => onSelectCategory(cat.id)}
            className={`min-h-[42px] px-4 rounded-xl text-sm font-semibold whitespace-nowrap shrink-0 transition-all cursor-pointer ${
              selectedCategory === cat.id
                ? 'bg-gradient-to-r from-violet-700 to-blue-600 text-white shadow-sm'
                : 'bg-white text-slate-700 border border-slate-200/80 hover:border-violet-300 hover:text-violet-700'
            }`}
          >
            {cat.name}
          </button>
        ))}
      </div>

      {/* Results Grid */}
      {filteredProducts.length === 0 ? (
        <div className="bg-white rounded-2xl border border-slate-200/80 p-10 text-center space-y-3">
          <p className="font-display font-bold text-lg text-slate-900">
            No matching devices found
          </p>
          <p className="text-sm text-slate-500 max-w-md mx-auto">
            Try clearing your search keyword or switching to another brand category.
          </p>
          <button
            type="button"
            onClick={() => {
              setQuery('');
              setOffersOnly(false);
              onSelectCategory('all');
            }}
            className="min-h-[44px] px-5 rounded-xl bg-violet-700 hover:bg-violet-800 text-white text-sm font-semibold transition-colors cursor-pointer"
          >
            Reset Filters
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-3.5 sm:gap-5">
          {filteredProducts.map((product) => (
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
      )}
    </section>
  );
};
