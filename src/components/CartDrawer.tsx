import React from 'react';
import {
  AlertTriangle,
  ArrowRight,
  Minus,
  Plus,
  ShoppingBag,
  Trash2,
  Truck,
  X,
} from 'lucide-react';
import { formatBDT } from '../data/catalog';
import { CartItem, Product, SiteSettings } from '../types/store';
import { SafeImage } from './SafeImage';

interface CartDrawerProps {
  open: boolean;
  items: CartItem[];
  products: Product[];
  siteSettings: SiteSettings;
  onClose: () => void;
  onUpdateQty: (key: string, delta: number) => void;
  onRemoveItem: (key: string) => void;
  onCheckout: () => void;
  onBrowseShop: () => void;
}

export const CartDrawer: React.FC<CartDrawerProps> = ({
  open,
  items,
  products,
  siteSettings,
  onClose,
  onUpdateQty,
  onRemoveItem,
  onCheckout,
  onBrowseShop,
}) => {
  if (!open) return null;

  const productMap = new Map(products.map((p) => [p.id, p]));

  // Aggregate total quantity per productId across variants so stock cap is exact
  const qtyByProduct = new Map<string, number>();
  items.forEach((item) => {
    qtyByProduct.set(item.productId, (qtyByProduct.get(item.productId) || 0) + item.quantity);
  });

  const stockIssues = items.filter((item) => {
    const live = productMap.get(item.productId);
    if (!live) return false;
    const totalForProduct = qtyByProduct.get(item.productId) || item.quantity;
    return !live.inStock || live.stockCount <= 0 || totalForProduct > live.stockCount;
  });

  const hasStockIssue = stockIssues.length > 0;

  const subtotal = items.reduce((sum, item) => sum + item.unitPrice * item.quantity, 0);
  const freeThreshold = siteSettings.freeDeliveryThreshold ?? 15000;
  const insideFee = siteSettings.insideCityDeliveryCharge ?? 80;
  const outsideFee = siteSettings.outsideCityDeliveryCharge ?? 150;
  const insideCity = siteSettings.insideCityName || 'Dhaka';
  const qualifiesFreeDelivery =
    subtotal === 0 || (freeThreshold > 0 && subtotal >= freeThreshold);
  const estimatedDeliveryFee = items.length === 0 || qualifiesFreeDelivery ? 0 : insideFee;
  const estimatedTotal = subtotal + estimatedDeliveryFee;
  const remainingForFree = Math.max(0, freeThreshold - subtotal);

  return (
    <div
      className="fixed inset-0 z-50 flex justify-end"
      role="dialog"
      aria-modal="true"
      aria-label="Shopping cart"
    >
      <div
        className="fixed inset-0 bg-slate-950/45 backdrop-blur-xs"
        onClick={onClose}
      />

      <aside className="relative z-10 w-full max-w-md bg-white h-full shadow-2xl flex flex-col">
        {/* Header */}
        <div className="px-5 h-16 border-b border-slate-200/80 flex items-center justify-between gap-3">
          <div className="flex items-center gap-2.5">
            <ShoppingBag className="w-5 h-5 text-violet-700" />
            <h2 className="font-display font-bold text-lg text-slate-900">
              Your Cart
            </h2>
            <span className="text-xs font-mono font-semibold text-violet-700 bg-violet-50 px-2 py-0.5 rounded-md tabular-nums">
              {items.reduce((acc, i) => acc + i.quantity, 0)}
            </span>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close shopping cart"
            className="min-w-[44px] min-h-[44px] -mr-2 rounded-xl flex items-center justify-center text-slate-500 hover:bg-slate-100 cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Free Delivery Indicator */}
        {items.length > 0 && freeThreshold > 0 && (
          <div className="px-5 py-3 bg-gradient-to-r from-violet-50 to-blue-50 border-b border-violet-100 flex items-center gap-2.5 text-xs font-medium text-slate-700">
            <Truck className="w-4 h-4 text-violet-700 shrink-0" />
            {qualifiesFreeDelivery ? (
              <span className="text-violet-900 font-semibold">
                Unlocked: Free Nationwide Express Delivery
              </span>
            ) : (
              <span>
                Add{' '}
                <span className="font-mono font-semibold text-violet-700 tabular-nums">
                  {formatBDT(remainingForFree)}
                </span>{' '}
                more for Free Delivery
              </span>
            )}
          </div>
        )}

        {/* Insufficient Stock Banner */}
        {hasStockIssue && (
          <div className="px-5 py-3 bg-rose-50 border-b border-rose-200 flex items-start gap-2.5 text-xs text-rose-800">
            <AlertTriangle className="w-4 h-4 text-rose-600 shrink-0 mt-0.5" />
            <span>
              Some items exceed available stock. Adjust quantities or remove out-of-stock items to proceed.
            </span>
          </div>
        )}

        {/* Items List */}
        <div className="flex-1 overflow-y-auto p-5 space-y-4">
          {items.length === 0 ? (
            <div className="h-full flex flex-col items-center justify-center text-center py-12 space-y-4">
              <div className="w-16 h-16 rounded-2xl bg-violet-50 text-violet-700 flex items-center justify-center">
                <ShoppingBag className="w-7 h-7" />
              </div>
              <div className="space-y-1">
                <p className="font-display font-bold text-lg text-slate-900">
                  Your cart is empty
                </p>
                <p className="text-sm text-slate-500 max-w-xs">
                  Explore our flagship smartphones and certified accessories at RJ Mobile Shop.
                </p>
              </div>
              <button
                type="button"
                onClick={() => {
                  onClose();
                  onBrowseShop();
                }}
                className="min-h-[44px] px-5 rounded-xl bg-gradient-to-r from-violet-700 to-blue-600 text-white text-sm font-semibold cursor-pointer"
              >
                Explore Smartphones
              </button>
            </div>
          ) : (
            items.map((item) => {
              const liveProduct = productMap.get(item.productId);
              const availableStock = liveProduct ? liveProduct.stockCount : 99;
              const isOutOfStock = liveProduct
                ? !liveProduct.inStock || liveProduct.stockCount <= 0
                : false;
              const totalForProduct = qtyByProduct.get(item.productId) || item.quantity;
              const exceedsStock = !isOutOfStock && totalForProduct > availableStock;
              const atStockLimit = isOutOfStock || totalForProduct >= availableStock;

              return (
                <div
                  key={item.key}
                  className={`flex gap-3.5 p-3 rounded-2xl border ${
                    isOutOfStock || exceedsStock
                      ? 'border-rose-200 bg-rose-50/40'
                      : 'border-slate-200/80 bg-[#FAFBFD]'
                  }`}
                >
                  <div className="w-20 h-20 rounded-xl bg-white border border-slate-100 overflow-hidden shrink-0">
                    <SafeImage src={item.image} alt={item.name} />
                  </div>

                  <div className="flex-1 min-w-0 flex flex-col justify-between">
                    <div className="flex items-start justify-between gap-2">
                      <div className="min-w-0">
                        <p className="font-display font-semibold text-sm text-slate-900 truncate">
                          {item.name}
                        </p>
                        <p className="text-xs text-slate-500 truncate mt-0.5">
                          {item.color} · {item.storage}
                        </p>
                        {isOutOfStock && (
                          <p className="text-[11px] font-semibold text-rose-600 mt-1">
                            Currently out of stock
                          </p>
                        )}
                        {exceedsStock && (
                          <p className="text-[11px] font-semibold text-rose-600 mt-1 tabular-nums">
                            Only {availableStock} left in stock
                          </p>
                        )}
                        {!isOutOfStock && !exceedsStock && liveProduct && liveProduct.stockCount <= 5 && (
                          <p className="text-[11px] font-medium text-amber-700 mt-1 tabular-nums">
                            Low stock: {liveProduct.stockCount} available
                          </p>
                        )}
                      </div>
                      <button
                        type="button"
                        onClick={() => onRemoveItem(item.key)}
                        aria-label={`Remove ${item.name}`}
                        className="p-1.5 text-slate-400 hover:text-rose-600 rounded-lg transition-colors cursor-pointer"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>

                    <div className="flex items-center justify-between gap-2 mt-2">
                      <span className="font-mono font-semibold text-sm text-violet-700 tabular-nums">
                        {formatBDT(item.unitPrice * item.quantity)}
                      </span>

                      <div className="inline-flex items-center rounded-lg border border-slate-200 bg-white">
                        <button
                          type="button"
                          onClick={() => onUpdateQty(item.key, -1)}
                          aria-label="Decrease item quantity"
                          className="w-8 h-8 flex items-center justify-center text-slate-600 hover:text-violet-700 cursor-pointer"
                        >
                          <Minus className="w-3.5 h-3.5" />
                        </button>
                        <span className="w-7 text-center font-mono text-xs font-semibold tabular-nums">
                          {item.quantity}
                        </span>
                        <button
                          type="button"
                          disabled={atStockLimit}
                          onClick={() => onUpdateQty(item.key, 1)}
                          aria-label="Increase item quantity"
                          className="w-8 h-8 flex items-center justify-center text-slate-600 hover:text-violet-700 disabled:opacity-35 disabled:cursor-not-allowed cursor-pointer"
                        >
                          <Plus className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </div>
                  </div>
                </div>
              );
            })
          )}
        </div>

        {/* Summary Footer */}
        {items.length > 0 && (
          <div className="p-5 border-t border-slate-200/80 bg-white space-y-4">
            <div className="space-y-1.5 text-sm">
              <div className="flex items-center justify-between text-slate-600">
                <span>Subtotal</span>
                <span className="font-mono font-medium text-slate-900 tabular-nums">
                  {formatBDT(subtotal)}
                </span>
              </div>
              <div className="flex items-center justify-between text-slate-600">
                <span>Delivery</span>
                {qualifiesFreeDelivery ? (
                  <span className="font-mono font-medium text-emerald-700">Free</span>
                ) : (
                  <span className="text-xs text-slate-600 font-mono tabular-nums">
                    {formatBDT(insideFee)} ({insideCity}) · {formatBDT(outsideFee)} (Outside)
                  </span>
                )}
              </div>
              <div className="flex items-center justify-between pt-2 border-t border-slate-100 text-base font-bold text-slate-950">
                <span>Estimated Total</span>
                <span className="font-mono text-violet-700 tabular-nums">
                  {formatBDT(estimatedTotal)}
                </span>
              </div>
            </div>

            <button
              type="button"
              disabled={hasStockIssue}
              onClick={onCheckout}
              className="w-full min-h-[48px] px-6 rounded-xl bg-gradient-to-r from-violet-700 to-blue-600 hover:from-violet-800 hover:to-blue-700 disabled:opacity-50 disabled:cursor-not-allowed text-white font-semibold text-sm inline-flex items-center justify-center gap-2 shadow-md shadow-violet-700/20 active:scale-[0.99] transition-all cursor-pointer"
            >
              <span>Proceed to Checkout</span>
              <ArrowRight className="w-4 h-4" />
            </button>
          </div>
        )}
      </aside>
    </div>
  );
};
