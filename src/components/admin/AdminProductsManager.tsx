import React, { useMemo, useState } from 'react';
import {
  Check,
  Edit3,
  ImagePlus,
  Plus,
  Search,
  Star,
  Trash2,
  X,
} from 'lucide-react';
import { IMAGES, formatBDT } from '../../data/catalog';
import { compressImageFile, slugifyId } from '../../lib/imageUtils';
import { firestoreService } from '../../services/firestoreService';
import {
  CategoryMeta,
  Product,
  ProductColorOption,
  ProductGallerySlide,
  ProductSpec,
  ProductStorageOption,
} from '../../types/store';
import { SafeImage } from '../SafeImage';

interface AdminProductsManagerProps {
  products: Product[];
  categories: CategoryMeta[];
  onNotify: (msg: string) => void;
}

const STUDIO_IMAGE_PRESETS = [
  { label: 'iPhone Studio', url: IMAGES.iphone16 },
  { label: 'Samsung Studio', url: IMAGES.samsungS25 },
  { label: 'Xiaomi Studio', url: IMAGES.xiaomiRedmi },
  { label: 'Vivo / Oppo Studio', url: IMAGES.vivoOppo },
  { label: 'Accessories Kit', url: IMAGES.accessories },
  { label: 'Flagship Trio', url: IMAGES.heroFlagships },
];

interface CoreSpecFields {
  ram: string;
  rom: string;
  processor: string;
  display: string;
  camera: string;
  battery: string;
  os: string;
}

function extractCoreSpecs(specs: ProductSpec[]): {
  core: CoreSpecFields;
  extra: ProductSpec[];
} {
  const core: CoreSpecFields = {
    ram: '',
    rom: '',
    processor: '',
    display: '',
    camera: '',
    battery: '',
    os: '',
  };
  const extra: ProductSpec[] = [];

  for (const s of specs) {
    const key = s.label.toLowerCase();
    if (key === 'ram') core.ram = s.value;
    else if (key === 'rom' || key === 'storage') core.rom = s.value;
    else if (key.includes('processor') || key.includes('chip')) core.processor = s.value;
    else if (key.includes('display') || key.includes('screen')) core.display = s.value;
    else if (key.includes('rear camera') || key === 'camera') core.camera = s.value;
    else if (key.includes('battery')) core.battery = s.value;
    else if (key.includes('operating system') || key === 'os') core.os = s.value;
    else extra.push(s);
  }
  return { core, extra };
}

function buildSpecsArray(core: CoreSpecFields, extra: ProductSpec[]): ProductSpec[] {
  const list: ProductSpec[] = [];
  if (core.ram.trim()) list.push({ label: 'RAM', value: core.ram.trim() });
  if (core.rom.trim()) list.push({ label: 'ROM', value: core.rom.trim() });
  if (core.processor.trim()) list.push({ label: 'Processor', value: core.processor.trim() });
  if (core.display.trim()) list.push({ label: 'Display', value: core.display.trim() });
  if (core.camera.trim()) list.push({ label: 'Camera', value: core.camera.trim() });
  if (core.battery.trim()) list.push({ label: 'Battery', value: core.battery.trim() });
  if (core.os.trim()) list.push({ label: 'Operating System', value: core.os.trim() });
  for (const item of extra) {
    if (item.label.trim() && item.value.trim()) {
      list.push({ label: item.label.trim(), value: item.value.trim() });
    }
  }
  return list.slice(0, 20);
}

export const AdminProductsManager: React.FC<AdminProductsManagerProps> = ({
  products,
  categories,
  onNotify,
}) => {
  const [search, setSearch] = useState('');
  const [categoryFilter, setCategoryFilter] = useState('all');
  const [stockFilter, setStockFilter] = useState<'all' | 'in' | 'low' | 'out'>('all');

  const [modalOpen, setModalOpen] = useState(false);
  const [isNew, setIsNew] = useState(true);
  const [saving, setSaving] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [error, setError] = useState('');
  const [deleteTarget, setDeleteTarget] = useState<Product | null>(null);

  // Form fields
  const [id, setId] = useState('');
  const [name, setName] = useState('');
  const [brand, setBrand] = useState('');
  const [model, setModel] = useState('');
  const [category, setCategory] = useState(categories[0]?.id || 'samsung');
  const [shortDescription, setShortDescription] = useState('');
  const [warranty, setWarranty] = useState('12 Months Official RJ Care Warranty');
  const [oldPrice, setOldPrice] = useState<number>(0);
  const [price, setPrice] = useState<number>(0);
  const [stockCount, setStockCount] = useState<number>(10);
  const [inStock, setInStock] = useState(true);
  const [isFeatured, setIsFeatured] = useState(false);
  const [isPopular, setIsPopular] = useState(true);
  const [isNewArrival, setIsNewArrival] = useState(true);
  const [isSpecialOffer, setIsSpecialOffer] = useState(false);

  const [gallery, setGallery] = useState<ProductGallerySlide[]>([]);
  const [imageUrlInput, setImageUrlInput] = useState('');
  const [colors, setColors] = useState<ProductColorOption[]>([
    { name: 'Midnight Violet', hex: '#5B21B6' },
  ]);
  const [storageOptions, setStorageOptions] = useState<ProductStorageOption[]>([
    { label: '8GB / 256GB', priceDelta: 0 },
  ]);
  const [coreSpecs, setCoreSpecs] = useState<CoreSpecFields>({
    ram: '8GB LPDDR5X',
    rom: '256GB UFS 4.0',
    processor: '',
    display: '',
    camera: '',
    battery: '',
    os: 'Android 15',
  });
  const [extraSpecs, setExtraSpecs] = useState<ProductSpec[]>([]);
  const [highlightsText, setHighlightsText] = useState('');

  const filteredProducts = useMemo(() => {
    return products.filter((p) => {
      if (categoryFilter !== 'all' && p.category !== categoryFilter) return false;
      if (stockFilter === 'in' && (!p.inStock || p.stockCount <= 0)) return false;
      if (stockFilter === 'low' && (p.stockCount <= 0 || p.stockCount > 5)) return false;
      if (stockFilter === 'out' && p.stockCount > 0 && p.inStock) return false;
      if (search.trim()) {
        const q = search.trim().toLowerCase();
        return (
          p.name.toLowerCase().includes(q) ||
          p.brand.toLowerCase().includes(q) ||
          (p.model || '').toLowerCase().includes(q) ||
          p.category.toLowerCase().includes(q)
        );
      }
      return true;
    });
  }, [products, categoryFilter, stockFilter, search]);

  const openCreateModal = () => {
    setIsNew(true);
    setError('');
    setId('');
    setName('');
    setBrand('');
    setModel('');
    setCategory(categories[0]?.id || 'samsung');
    setShortDescription('');
    setWarranty('12 Months Official RJ Care Warranty');
    setOldPrice(0);
    setPrice(0);
    setStockCount(12);
    setInStock(true);
    setIsFeatured(false);
    setIsPopular(true);
    setIsNewArrival(true);
    setIsSpecialOffer(false);
    setGallery([
      { id: 'img-1', image: IMAGES.samsungS25, label: 'Main Studio View' },
    ]);
    setImageUrlInput('');
    setColors([
      { name: 'Titanium Violet', hex: '#5B21B6' },
      { name: 'Sapphire Blue', hex: '#2563EB' },
    ]);
    setStorageOptions([
      { label: '8GB / 256GB', priceDelta: 0 },
      { label: '12GB / 512GB', priceDelta: 8000 },
    ]);
    setCoreSpecs({
      ram: '8GB',
      rom: '256GB',
      processor: '',
      display: '',
      camera: '',
      battery: '',
      os: 'Android 15',
    });
    setExtraSpecs([]);
    setHighlightsText('');
    setModalOpen(true);
  };

  const openEditModal = (product: Product) => {
    setIsNew(false);
    setError('');
    setId(product.id);
    setName(product.name);
    setBrand(product.brand);
    setModel(product.model || product.name);
    setCategory(product.category);
    setShortDescription(product.shortDescription);
    setWarranty(product.warranty || '12 Months Official RJ Care Warranty');
    setOldPrice(product.oldPrice);
    setPrice(product.price);
    setStockCount(product.stockCount);
    setInStock(product.inStock);
    setIsFeatured(Boolean(product.isFeatured));
    setIsPopular(Boolean(product.isPopular));
    setIsNewArrival(Boolean(product.isNewArrival));
    setIsSpecialOffer(Boolean(product.isSpecialOffer));

    const existingGallery =
      product.gallery && product.gallery.length > 0
        ? product.gallery
        : [{ id: `${product.id}-1`, image: product.image, label: 'Studio View' }];
    setGallery(existingGallery);
    setImageUrlInput('');
    setColors(
      product.colors?.length > 0
        ? product.colors
        : [{ name: 'Standard', hex: '#5B21B6' }]
    );
    setStorageOptions(
      product.storageOptions?.length > 0
        ? product.storageOptions
        : [{ label: '8GB / 256GB', priceDelta: 0 }]
    );

    const { core, extra } = extractCoreSpecs(product.specs || []);
    setCoreSpecs(core);
    setExtraSpecs(extra);
    setHighlightsText((product.highlights || []).join('\n'));
    setModalOpen(true);
  };

  const handleUploadImages = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = Array.from(e.target.files || []);
    if (files.length === 0) return;

    const remainingSlots = Math.max(0, 6 - gallery.length);
    if (remainingSlots === 0) {
      setError('Maximum 6 product images allowed per device.');
      e.target.value = '';
      return;
    }

    setUploading(true);
    setError('');
    try {
      const selected = files.slice(0, remainingSlots);
      const uploaded: ProductGallerySlide[] = [];
      for (const file of selected) {
        const compressed = await compressImageFile(file, 760, 125000);
        uploaded.push({
          id: `up-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
          image: compressed,
          label: file.name.replace(/\.[^.]+$/, '').slice(0, 32) || 'Uploaded Image',
        });
      }
      setGallery((prev) => [...prev, ...uploaded].slice(0, 6));
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to upload image.');
    } finally {
      setUploading(false);
      e.target.value = '';
    }
  };

  const handleAddImageUrl = () => {
    if (!imageUrlInput.trim()) return;
    if (gallery.length >= 6) {
      setError('Maximum 6 images per product.');
      return;
    }
    setGallery((prev) => [
      ...prev,
      {
        id: `url-${Date.now()}`,
        image: imageUrlInput.trim(),
        label: `View ${prev.length + 1}`,
      },
    ]);
    setImageUrlInput('');
  };

  const handleMakePrimaryImage = (index: number) => {
    if (index === 0) return;
    setGallery((prev) => {
      const next = [...prev];
      const [chosen] = next.splice(index, 1);
      return [chosen, ...next];
    });
  };

  const handleSaveProduct = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim() || !brand.trim()) {
      setError('Product name and brand are required.');
      return;
    }
    if (price <= 0) {
      setError('Discount / selling price must be greater than 0.');
      return;
    }
    if (gallery.length === 0) {
      setError('Please upload or select at least one product image.');
      return;
    }

    setSaving(true);
    setError('');
    try {
      const safeId = isNew ? slugifyId(id || `${brand}-${name}`) : id;
      const regular = Math.max(oldPrice || price, price);
      const discountPercent =
        regular > price ? Math.round(((regular - price) / regular) * 100) : 0;

      const specs = buildSpecsArray(coreSpecs, extraSpecs);
      const highlights = highlightsText
        .split('\n')
        .map((line) => line.trim())
        .filter(Boolean)
        .slice(0, 12);

      const existing = products.find((p) => p.id === safeId);

      const payload: Product = {
        id: safeId,
        slug: safeId,
        name: name.trim(),
        brand: brand.trim(),
        model: model.trim() || name.trim(),
        category,
        price: Number(price),
        oldPrice: Number(regular),
        discountPercent,
        rating: existing?.rating ?? 4.9,
        reviewCount: existing?.reviewCount ?? 0,
        inStock: inStock && stockCount > 0,
        stockCount: Math.max(0, Number(stockCount)),
        warranty: warranty.trim() || '12 Months Official RJ Care Warranty',
        isPopular,
        isFeatured,
        isNewArrival,
        isSpecialOffer: isSpecialOffer || discountPercent >= 10,
        shortDescription:
          shortDescription.trim() ||
          `${brand.trim()} ${name.trim()} available with official warranty at RJ Mobile Shop.`,
        highlights:
          highlights.length > 0
            ? highlights
            : [
                coreSpecs.display && `Display: ${coreSpecs.display}`,
                coreSpecs.processor && `Processor: ${coreSpecs.processor}`,
                coreSpecs.camera && `Camera: ${coreSpecs.camera}`,
                coreSpecs.battery && `Battery: ${coreSpecs.battery}`,
              ].filter(Boolean) as string[],
        image: gallery[0].image,
        gallery,
        colors: colors.filter((c) => c.name.trim()),
        storageOptions: storageOptions.filter((s) => s.label.trim()),
        specs,
      };

      await firestoreService.upsertProduct(payload, isNew);
      onNotify(
        isNew
          ? `"${payload.name}" published live to RJ Mobile Shop`
          : `"${payload.name}" updated across storefront`
      );
      setModalOpen(false);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to save product.');
    } finally {
      setSaving(false);
    }
  };

  const handleQuickStockDelta = async (product: Product, delta: number) => {
    const nextStock = Math.max(0, product.stockCount + delta);
    try {
      await firestoreService.upsertProduct(
        {
          ...product,
          stockCount: nextStock,
          inStock: nextStock > 0,
        },
        false
      );
      onNotify(`${product.name} stock updated to ${nextStock}`);
    } catch {
      onNotify('Failed to update stock count.');
    }
  };

  const confirmDelete = async () => {
    if (!deleteTarget) return;
    try {
      await firestoreService.deleteProduct(deleteTarget.id);
      onNotify(`Deleted "${deleteTarget.name}"`);
    } catch {
      onNotify('Failed to delete product.');
    } finally {
      setDeleteTarget(null);
    }
  };

  const liveDiscountPreview =
    oldPrice > price && oldPrice > 0
      ? Math.round(((oldPrice - price) / oldPrice) * 100)
      : 0;

  return (
    <div className="space-y-5">
      {/* Header Row */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h2 className="font-display font-bold text-xl text-slate-900">
            Product Management ({products.length})
          </h2>
          <p className="text-xs sm:text-sm text-slate-500">
            Add, edit, or update stock — changes appear automatically on the storefront
          </p>
        </div>

        <button
          type="button"
          onClick={openCreateModal}
          className="min-h-[44px] px-4 rounded-xl bg-gradient-to-r from-violet-700 to-blue-600 hover:from-violet-800 hover:to-blue-700 text-white text-sm font-semibold inline-flex items-center justify-center gap-2 whitespace-nowrap cursor-pointer"
        >
          <Plus className="w-4 h-4" />
          <span>Add Smartphone</span>
        </button>
      </div>

      {/* Filters Toolbar */}
      <div className="flex flex-col md:flex-row gap-3">
        <div className="relative flex-1">
          <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
          <input
            type="search"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search smartphone name, brand, or model..."
            className="w-full h-11 pl-10 pr-4 rounded-xl bg-white border border-slate-200 text-sm focus:outline-none focus:border-violet-600"
          />
        </div>

        <div className="flex items-center gap-2.5">
          <select
            aria-label="Filter by category"
            value={categoryFilter}
            onChange={(e) => setCategoryFilter(e.target.value)}
            className="h-11 px-3.5 rounded-xl bg-white border border-slate-200 text-sm font-medium text-slate-700 focus:outline-none focus:border-violet-600"
          >
            <option value="all">All Categories</option>
            {categories.map((cat) => (
              <option key={cat.id} value={cat.id}>
                {cat.name}
              </option>
            ))}
          </select>

          <select
            aria-label="Filter by stock"
            value={stockFilter}
            onChange={(e) => setStockFilter(e.target.value as 'all' | 'in' | 'low' | 'out')}
            className="h-11 px-3.5 rounded-xl bg-white border border-slate-200 text-sm font-medium text-slate-700 focus:outline-none focus:border-violet-600"
          >
            <option value="all">All Stock</option>
            <option value="in">In Stock</option>
            <option value="low">Low Stock (≤5)</option>
            <option value="out">Out of Stock</option>
          </select>
        </div>
      </div>

      {/* Product Table (Desktop) + Clean Cards (Mobile) */}
      {filteredProducts.length === 0 ? (
        <div className="bg-white rounded-2xl border border-slate-200/90 p-10 text-center space-y-3">
          <p className="font-display font-semibold text-base text-slate-900">
            No products found
          </p>
          <p className="text-sm text-slate-500">
            Click “Add Smartphone” to publish your first device or clear the active filter.
          </p>
        </div>
      ) : (
        <div className="bg-white rounded-2xl border border-slate-200/90 overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse text-sm">
              <thead>
                <tr className="bg-[#F8F9FC] border-b border-slate-200/80 text-xs font-semibold text-slate-500">
                  <th className="py-3 px-4">Product</th>
                  <th className="py-3 px-4">Category</th>
                  <th className="py-3 px-4">Pricing</th>
                  <th className="py-3 px-4">Stock</th>
                  <th className="py-3 px-4">Flags</th>
                  <th className="py-3 px-4 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {filteredProducts.map((product) => (
                  <tr key={product.id} className="hover:bg-slate-50/70 transition-colors">
                    <td className="py-3 px-4">
                      <div className="flex items-center gap-3 min-w-[200px]">
                        <div className="w-12 h-12 rounded-xl bg-[#F4F6FB] border border-slate-100 overflow-hidden shrink-0">
                          <SafeImage src={product.image} alt={product.name} />
                        </div>
                        <div className="min-w-0">
                          <p className="font-semibold text-slate-900 truncate max-w-[220px]">
                            {product.name}
                          </p>
                          <p className="text-xs text-slate-500 truncate">
                            {product.brand}
                            {product.model && product.model !== product.name
                              ? ` · ${product.model}`
                              : ''}
                          </p>
                        </div>
                      </div>
                    </td>
                    <td className="py-3 px-4 capitalize text-slate-700 font-medium whitespace-nowrap">
                      {product.category}
                    </td>
                    <td className="py-3 px-4 whitespace-nowrap">
                      <p className="font-mono font-bold text-violet-700 tabular-nums">
                        {formatBDT(product.price)}
                      </p>
                      {product.oldPrice > product.price && (
                        <p className="font-mono text-xs text-slate-400 line-through tabular-nums">
                          {formatBDT(product.oldPrice)} (-{product.discountPercent}%)
                        </p>
                      )}
                    </td>
                    <td className="py-3 px-4 whitespace-nowrap">
                      <div className="inline-flex items-center gap-1.5">
                        <button
                          type="button"
                          onClick={() => handleQuickStockDelta(product, -1)}
                          aria-label={`Decrease stock for ${product.name}`}
                          className="w-7 h-7 rounded-lg border border-slate-200 hover:bg-slate-100 text-slate-700 font-bold text-xs cursor-pointer"
                        >
                          -
                        </button>
                        <span
                          className={`min-w-[44px] text-center font-mono text-xs font-semibold px-2 py-1 rounded-md border tabular-nums ${
                            product.stockCount === 0 || !product.inStock
                              ? 'text-rose-700 bg-rose-50 border-rose-200'
                              : product.stockCount <= 5
                              ? 'text-amber-700 bg-amber-50 border-amber-200'
                              : 'text-emerald-700 bg-emerald-50 border-emerald-200'
                          }`}
                        >
                          {product.stockCount}
                        </span>
                        <button
                          type="button"
                          onClick={() => handleQuickStockDelta(product, 1)}
                          aria-label={`Increase stock for ${product.name}`}
                          className="w-7 h-7 rounded-lg border border-slate-200 hover:bg-slate-100 text-slate-700 font-bold text-xs cursor-pointer"
                        >
                          +
                        </button>
                      </div>
                    </td>
                    <td className="py-3 px-4 text-xs text-slate-600 whitespace-nowrap">
                      {[
                        product.isPopular && 'Popular',
                        product.isFeatured && 'Featured',
                        product.isNewArrival && 'New',
                      ]
                        .filter(Boolean)
                        .join(' · ') || 'Standard'}
                    </td>
                    <td className="py-3 px-4 text-right whitespace-nowrap">
                      <div className="inline-flex items-center gap-1.5">
                        <button
                          type="button"
                          onClick={() => openEditModal(product)}
                          className="min-h-[36px] px-3 rounded-lg bg-violet-50 hover:bg-violet-100 text-violet-700 text-xs font-semibold inline-flex items-center gap-1 cursor-pointer"
                        >
                          <Edit3 className="w-3.5 h-3.5" />
                          <span>Edit</span>
                        </button>
                        <button
                          type="button"
                          onClick={() => setDeleteTarget(product)}
                          aria-label={`Delete ${product.name}`}
                          className="min-h-[36px] px-2.5 rounded-lg bg-rose-50 hover:bg-rose-100 text-rose-600 inline-flex items-center justify-center cursor-pointer"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Full Add / Edit Smartphone Modal */}
      {modalOpen && (
        <div
          className="fixed inset-0 z-50 flex items-end sm:items-center justify-center p-0 sm:p-4"
          role="dialog"
          aria-modal="true"
          aria-label={isNew ? 'Add smartphone' : 'Edit smartphone'}
        >
          <div
            className="fixed inset-0 bg-slate-950/55 backdrop-blur-xs"
            onClick={() => setModalOpen(false)}
          />
          <div className="relative z-10 w-full sm:max-w-4xl max-h-[94vh] bg-white rounded-t-3xl sm:rounded-3xl shadow-2xl flex flex-col overflow-hidden">
            <div className="px-5 sm:px-6 h-15 border-b border-slate-200/80 flex items-center justify-between shrink-0">
              <div>
                <h3 className="font-display font-bold text-lg text-slate-950">
                  {isNew ? 'Add New Smartphone / Product' : `Edit: ${name}`}
                </h3>
                <p className="text-xs text-slate-500">
                  Saved directly to Cloud Firestore and reflected on RJ Mobile Shop
                </p>
              </div>
              <button
                type="button"
                onClick={() => setModalOpen(false)}
                aria-label="Close product form"
                className="w-10 h-10 rounded-xl flex items-center justify-center text-slate-500 hover:bg-slate-100 cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleSaveProduct} className="flex-1 overflow-y-auto p-5 sm:p-6 space-y-6">
              {/* 1. Core Identity */}
              <div className="space-y-3.5">
                <h4 className="font-display font-bold text-sm text-slate-900 border-b border-slate-100 pb-2">
                  1. Basic Information
                </h4>
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3.5">
                  <div className="sm:col-span-2">
                    <label className="block text-xs font-medium text-slate-700 mb-1">
                      Product Name *
                    </label>
                    <input
                      type="text"
                      required
                      value={name}
                      onChange={(e) => setName(e.target.value)}
                      placeholder="e.g. Samsung Galaxy S25 Ultra"
                      className="w-full h-11 px-3.5 rounded-xl border border-slate-200 text-sm focus:outline-none focus:border-violet-600"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-slate-700 mb-1">
                      Brand *
                    </label>
                    <input
                      type="text"
                      required
                      value={brand}
                      onChange={(e) => setBrand(e.target.value)}
                      placeholder="e.g. Samsung"
                      className="w-full h-11 px-3.5 rounded-xl border border-slate-200 text-sm focus:outline-none focus:border-violet-600"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-slate-700 mb-1">
                      Model Number / Edition
                    </label>
                    <input
                      type="text"
                      value={model}
                      onChange={(e) => setModel(e.target.value)}
                      placeholder="e.g. SM-S938B 5G"
                      className="w-full h-11 px-3.5 rounded-xl border border-slate-200 text-sm focus:outline-none focus:border-violet-600"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                  <div>
                    <label className="block text-xs font-medium text-slate-700 mb-1">
                      Category *
                    </label>
                    <select
                      value={category}
                      onChange={(e) => setCategory(e.target.value)}
                      className="w-full h-11 px-3.5 rounded-xl border border-slate-200 bg-white text-sm focus:outline-none focus:border-violet-600"
                    >
                      {categories.map((cat) => (
                        <option key={cat.id} value={cat.id}>
                          {cat.name}
                        </option>
                      ))}
                    </select>
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-slate-700 mb-1">
                      Warranty Label
                    </label>
                    <input
                      type="text"
                      value={warranty}
                      onChange={(e) => setWarranty(e.target.value)}
                      placeholder="12 Months Official Warranty"
                      className="w-full h-11 px-3.5 rounded-xl border border-slate-200 text-sm focus:outline-none focus:border-violet-600"
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">
                    Product Description *
                  </label>
                  <textarea
                    rows={3}
                    required
                    value={shortDescription}
                    onChange={(e) => setShortDescription(e.target.value)}
                    placeholder="Concise summary of flagship performance, camera, display, and build..."
                    className="w-full p-3.5 rounded-xl border border-slate-200 text-sm focus:outline-none focus:border-violet-600"
                  />
                </div>
              </div>

              {/* 2. Pricing, Stock & Storefront Placement Flags */}
              <div className="space-y-3.5">
                <h4 className="font-display font-bold text-sm text-slate-900 border-b border-slate-100 pb-2">
                  2. Pricing, Inventory & Placement
                </h4>
                <div className="grid grid-cols-2 lg:grid-cols-4 gap-3.5">
                  <div>
                    <label className="block text-xs font-medium text-slate-700 mb-1">
                      Regular Price (৳) *
                    </label>
                    <input
                      type="number"
                      min={0}
                      required
                      value={oldPrice || ''}
                      onChange={(e) => setOldPrice(Number(e.target.value))}
                      placeholder="89999"
                      className="w-full h-11 px-3.5 rounded-xl border border-slate-200 text-sm font-mono tabular-nums focus:outline-none focus:border-violet-600"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-slate-700 mb-1">
                      Discount / Sale Price (৳) *
                    </label>
                    <input
                      type="number"
                      min={1}
                      required
                      value={price || ''}
                      onChange={(e) => setPrice(Number(e.target.value))}
                      placeholder="79999"
                      className="w-full h-11 px-3.5 rounded-xl border border-slate-200 text-sm font-mono tabular-nums focus:outline-none focus:border-violet-600"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-slate-700 mb-1">
                      Stock Quantity *
                    </label>
                    <input
                      type="number"
                      min={0}
                      required
                      value={stockCount}
                      onChange={(e) => setStockCount(Number(e.target.value))}
                      className="w-full h-11 px-3.5 rounded-xl border border-slate-200 text-sm font-mono tabular-nums focus:outline-none focus:border-violet-600"
                    />
                  </div>
                  <div className="flex flex-col justify-end">
                    <div className="h-11 px-3.5 rounded-xl bg-[#F8F9FC] border border-slate-200/80 flex items-center justify-between text-xs font-medium">
                      <span className="text-slate-500">Auto Discount</span>
                      <span className="font-mono font-bold text-violet-700 tabular-nums">
                        {liveDiscountPreview}% OFF
                      </span>
                    </div>
                  </div>
                </div>

                {/* Storefront Flags */}
                <div className="flex flex-wrap gap-3 pt-1">
                  {[
                    { label: 'In Stock & Available', checked: inStock, onChange: setInStock },
                    { label: 'Popular Product', checked: isPopular, onChange: setIsPopular },
                    { label: 'Featured Flagship', checked: isFeatured, onChange: setIsFeatured },
                    { label: 'New Arrival', checked: isNewArrival, onChange: setIsNewArrival },
                    { label: 'Special Offer', checked: isSpecialOffer, onChange: setIsSpecialOffer },
                  ].map((flag) => (
                    <label
                      key={flag.label}
                      className={`min-h-[40px] px-3.5 rounded-xl border text-xs font-semibold inline-flex items-center gap-2 cursor-pointer transition-colors ${
                        flag.checked
                          ? 'bg-violet-50 border-violet-300 text-violet-900'
                          : 'bg-white border-slate-200 text-slate-600'
                      }`}
                    >
                      <input
                        type="checkbox"
                        checked={flag.checked}
                        onChange={(e) => flag.onChange(e.target.checked)}
                        className="w-4 h-4 accent-violet-700"
                      />
                      <span>{flag.label}</span>
                    </label>
                  ))}
                </div>
              </div>

              {/* 3. Multiple Product Images */}
              <div className="space-y-3">
                <div className="flex items-center justify-between border-b border-slate-100 pb-2">
                  <h4 className="font-display font-bold text-sm text-slate-900">
                    3. Product Images ({gallery.length}/6)
                  </h4>
                  <label className="min-h-[36px] px-3.5 rounded-lg bg-violet-50 hover:bg-violet-100 text-violet-700 text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer">
                    <ImagePlus className="w-4 h-4" />
                    <span>{uploading ? 'Compressing...' : 'Upload Images'}</span>
                    <input
                      type="file"
                      accept="image/*"
                      multiple
                      onChange={handleUploadImages}
                      className="sr-only"
                    />
                  </label>
                </div>

                {/* Gallery Preview Grid */}
                <div className="grid grid-cols-3 sm:grid-cols-6 gap-2.5">
                  {gallery.map((slide, idx) => (
                    <div
                      key={slide.id}
                      className={`relative aspect-[4/3] rounded-xl overflow-hidden bg-[#F4F6FB] border-2 ${
                        idx === 0 ? 'border-violet-700' : 'border-slate-200'
                      }`}
                    >
                      <SafeImage src={slide.image} alt={slide.label} />
                      {idx === 0 ? (
                        <span className="absolute bottom-1 left-1 px-1.5 py-0.5 rounded bg-violet-700 text-white text-[9px] font-bold">
                          Cover
                        </span>
                      ) : (
                        <button
                          type="button"
                          onClick={() => handleMakePrimaryImage(idx)}
                          title="Set as cover image"
                          className="absolute bottom-1 left-1 px-1.5 py-0.5 rounded bg-white/90 text-slate-800 text-[9px] font-semibold cursor-pointer"
                        >
                          <Star className="w-3 h-3 inline" /> Cover
                        </button>
                      )}
                      <button
                        type="button"
                        onClick={() =>
                          setGallery((prev) => prev.filter((_, i) => i !== idx))
                        }
                        aria-label="Remove image"
                        className="absolute top-1 right-1 w-6 h-6 rounded-full bg-slate-900/75 text-white flex items-center justify-center cursor-pointer"
                      >
                        <X className="w-3 h-3" />
                      </button>
                    </div>
                  ))}
                </div>

                {/* Add by URL or Studio Presets */}
                <div className="flex flex-col sm:flex-row gap-2">
                  <input
                    type="text"
                    value={imageUrlInput}
                    onChange={(e) => setImageUrlInput(e.target.value)}
                    placeholder="Or paste an image URL / asset path..."
                    className="flex-1 h-10 px-3 rounded-xl border border-slate-200 text-xs focus:outline-none focus:border-violet-600"
                  />
                  <button
                    type="button"
                    onClick={handleAddImageUrl}
                    className="h-10 px-4 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-800 text-xs font-semibold cursor-pointer"
                  >
                    Add URL
                  </button>
                </div>

                <div className="flex flex-wrap gap-1.5">
                  {STUDIO_IMAGE_PRESETS.map((preset) => (
                    <button
                      key={preset.label}
                      type="button"
                      onClick={() => {
                        if (gallery.length >= 6) return;
                        setGallery((prev) => [
                          ...prev,
                          {
                            id: `preset-${Date.now()}-${Math.random().toString(36).slice(2, 5)}`,
                            image: preset.url,
                            label: preset.label,
                          },
                        ]);
                      }}
                      className="px-2.5 py-1 rounded-lg bg-slate-100 hover:bg-violet-100 text-[11px] font-medium text-slate-700 cursor-pointer"
                    >
                      + {preset.label}
                    </button>
                  ))}
                </div>
              </div>

              {/* 4. Specifications (RAM, ROM, Processor, Display, Camera, Battery) */}
              <div className="space-y-3.5">
                <h4 className="font-display font-bold text-sm text-slate-900 border-b border-slate-100 pb-2">
                  4. Hardware Specifications
                </h4>
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
                  <div>
                    <label className="block text-xs font-medium text-slate-700 mb-1">RAM</label>
                    <input
                      type="text"
                      value={coreSpecs.ram}
                      onChange={(e) => setCoreSpecs({ ...coreSpecs, ram: e.target.value })}
                      placeholder="e.g. 12GB LPDDR5X"
                      className="w-full h-10 px-3 rounded-xl border border-slate-200 text-sm focus:outline-none focus:border-violet-600"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-slate-700 mb-1">
                      ROM / Storage
                    </label>
                    <input
                      type="text"
                      value={coreSpecs.rom}
                      onChange={(e) => setCoreSpecs({ ...coreSpecs, rom: e.target.value })}
                      placeholder="e.g. 256GB / 512GB UFS 4.0"
                      className="w-full h-10 px-3 rounded-xl border border-slate-200 text-sm focus:outline-none focus:border-violet-600"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-slate-700 mb-1">
                      Processor / Chipset
                    </label>
                    <input
                      type="text"
                      value={coreSpecs.processor}
                      onChange={(e) =>
                        setCoreSpecs({ ...coreSpecs, processor: e.target.value })
                      }
                      placeholder="e.g. Snapdragon 8 Elite (3nm)"
                      className="w-full h-10 px-3 rounded-xl border border-slate-200 text-sm focus:outline-none focus:border-violet-600"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-slate-700 mb-1">
                      Display
                    </label>
                    <input
                      type="text"
                      value={coreSpecs.display}
                      onChange={(e) => setCoreSpecs({ ...coreSpecs, display: e.target.value })}
                      placeholder="e.g. 6.8&quot; 120Hz Dynamic AMOLED"
                      className="w-full h-10 px-3 rounded-xl border border-slate-200 text-sm focus:outline-none focus:border-violet-600"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-slate-700 mb-1">
                      Camera System
                    </label>
                    <input
                      type="text"
                      value={coreSpecs.camera}
                      onChange={(e) => setCoreSpecs({ ...coreSpecs, camera: e.target.value })}
                      placeholder="e.g. 200MP OIS + 50MP Telephoto"
                      className="w-full h-10 px-3 rounded-xl border border-slate-200 text-sm focus:outline-none focus:border-violet-600"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-slate-700 mb-1">
                      Battery & Charging
                    </label>
                    <input
                      type="text"
                      value={coreSpecs.battery}
                      onChange={(e) => setCoreSpecs({ ...coreSpecs, battery: e.target.value })}
                      placeholder="e.g. 5000mAh, 45W Fast Charge"
                      className="w-full h-10 px-3 rounded-xl border border-slate-200 text-sm focus:outline-none focus:border-violet-600"
                    />
                  </div>
                </div>
              </div>

              {/* 5. Colors & Storage Variants */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
                {/* Colors */}
                <div className="space-y-2.5">
                  <div className="flex items-center justify-between">
                    <h4 className="font-display font-bold text-sm text-slate-900">
                      5. Color Finishes
                    </h4>
                    <button
                      type="button"
                      onClick={() =>
                        setColors((prev) =>
                          prev.length < 10
                            ? [...prev, { name: 'New Color', hex: '#2563EB' }]
                            : prev
                        )
                      }
                      className="text-xs font-semibold text-violet-700 hover:underline cursor-pointer"
                    >
                      + Add Color
                    </button>
                  </div>
                  <div className="space-y-2">
                    {colors.map((c, idx) => (
                      <div key={idx} className="flex items-center gap-2">
                        <input
                          type="color"
                          value={c.hex}
                          onChange={(e) =>
                            setColors((prev) =>
                              prev.map((item, i) =>
                                i === idx ? { ...item, hex: e.target.value } : item
                              )
                            )
                          }
                          className="w-10 h-10 rounded-lg border border-slate-200 cursor-pointer shrink-0"
                        />
                        <input
                          type="text"
                          value={c.name}
                          onChange={(e) =>
                            setColors((prev) =>
                              prev.map((item, i) =>
                                i === idx ? { ...item, name: e.target.value } : item
                              )
                            )
                          }
                          placeholder="Color name"
                          className="flex-1 h-10 px-3 rounded-xl border border-slate-200 text-xs focus:outline-none focus:border-violet-600"
                        />
                        {colors.length > 1 && (
                          <button
                            type="button"
                            onClick={() =>
                              setColors((prev) => prev.filter((_, i) => i !== idx))
                            }
                            className="p-2 text-slate-400 hover:text-rose-600 cursor-pointer"
                          >
                            <X className="w-4 h-4" />
                          </button>
                        )}
                      </div>
                    ))}
                  </div>
                </div>

                {/* Storage / RAM Variants */}
                <div className="space-y-2.5">
                  <div className="flex items-center justify-between">
                    <h4 className="font-display font-bold text-sm text-slate-900">
                      6. Storage Variants
                    </h4>
                    <button
                      type="button"
                      onClick={() =>
                        setStorageOptions((prev) =>
                          prev.length < 8
                            ? [...prev, { label: '12GB / 512GB', priceDelta: 6000 }]
                            : prev
                        )
                      }
                      className="text-xs font-semibold text-violet-700 hover:underline cursor-pointer"
                    >
                      + Add Variant
                    </button>
                  </div>
                  <div className="space-y-2">
                    {storageOptions.map((opt, idx) => (
                      <div key={idx} className="flex items-center gap-2">
                        <input
                          type="text"
                          value={opt.label}
                          onChange={(e) =>
                            setStorageOptions((prev) =>
                              prev.map((item, i) =>
                                i === idx ? { ...item, label: e.target.value } : item
                              )
                            )
                          }
                          placeholder="e.g. 12GB / 256GB"
                          className="flex-1 h-10 px-3 rounded-xl border border-slate-200 text-xs focus:outline-none focus:border-violet-600"
                        />
                        <input
                          type="number"
                          value={opt.priceDelta}
                          onChange={(e) =>
                            setStorageOptions((prev) =>
                              prev.map((item, i) =>
                                i === idx
                                  ? { ...item, priceDelta: Number(e.target.value) }
                                  : item
                              )
                            )
                          }
                          placeholder="+৳ Delta"
                          className="w-28 h-10 px-3 rounded-xl border border-slate-200 text-xs font-mono tabular-nums focus:outline-none focus:border-violet-600"
                        />
                        {storageOptions.length > 1 && (
                          <button
                            type="button"
                            onClick={() =>
                              setStorageOptions((prev) => prev.filter((_, i) => i !== idx))
                            }
                            className="p-2 text-slate-400 hover:text-rose-600 cursor-pointer"
                          >
                            <X className="w-4 h-4" />
                          </button>
                        )}
                      </div>
                    ))}
                  </div>
                </div>
              </div>

              {/* Highlights */}
              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">
                  Key Highlights (one per line)
                </label>
                <textarea
                  rows={3}
                  value={highlightsText}
                  onChange={(e) => setHighlightsText(e.target.value)}
                  placeholder={'6.8" 120Hz AMOLED Display\n200MP Pro Camera\n5000mAh Fast Charging'}
                  className="w-full p-3 rounded-xl border border-slate-200 text-xs focus:outline-none focus:border-violet-600"
                />
              </div>

              {error && (
                <p
                  role="alert"
                  className="text-xs font-medium text-rose-600 bg-rose-50 px-3.5 py-2.5 rounded-xl"
                >
                  {error}
                </p>
              )}

              {/* Footer Submit */}
              <div className="pt-3 border-t border-slate-200/80 flex items-center justify-end gap-3">
                <button
                  type="button"
                  onClick={() => setModalOpen(false)}
                  className="min-h-[44px] px-5 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 text-sm font-semibold cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={saving || uploading}
                  className="min-h-[44px] px-6 rounded-xl bg-gradient-to-r from-violet-700 to-blue-600 hover:from-violet-800 hover:to-blue-700 disabled:opacity-60 text-white text-sm font-semibold inline-flex items-center gap-2 cursor-pointer"
                >
                  <Check className="w-4 h-4" />
                  <span>
                    {saving
                      ? 'Saving to Firestore...'
                      : isNew
                      ? 'Publish Product'
                      : 'Save Changes'}
                  </span>
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Delete Confirmation Modal */}
      {deleteTarget && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-4"
          role="dialog"
          aria-modal="true"
          aria-label="Confirm delete product"
        >
          <div
            className="fixed inset-0 bg-slate-950/50 backdrop-blur-xs"
            onClick={() => setDeleteTarget(null)}
          />
          <div className="relative z-10 max-w-sm w-full bg-white rounded-3xl p-6 shadow-2xl space-y-4">
            <h3 className="font-display font-bold text-lg text-slate-950">
              Delete Product?
            </h3>
            <p className="text-sm text-slate-600">
              Are you sure you want to remove{' '}
              <span className="font-semibold text-slate-900">{deleteTarget.name}</span> from RJ
              Mobile Shop? This cannot be undone.
            </p>
            <div className="flex justify-end gap-2.5 pt-2">
              <button
                type="button"
                onClick={() => setDeleteTarget(null)}
                className="min-h-[42px] px-4 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 text-sm font-semibold cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={confirmDelete}
                className="min-h-[42px] px-4 rounded-xl bg-rose-600 hover:bg-rose-700 text-white text-sm font-semibold cursor-pointer"
              >
                Delete Permanently
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
