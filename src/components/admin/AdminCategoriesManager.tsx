import React, { useState } from 'react';
import {
  Edit3,
  Eye,
  EyeOff,
  Plus,
  Trash2,
  Upload,
  X,
} from 'lucide-react';
import { IMAGES } from '../../data/catalog';
import { compressImageFile, slugifyId } from '../../lib/imageUtils';
import { firestoreService } from '../../services/firestoreService';
import { CategoryMeta, Product } from '../../types/store';
import { SafeImage } from '../SafeImage';

interface AdminCategoriesManagerProps {
  categories: CategoryMeta[];
  products: Product[];
  onNotify: (msg: string) => void;
}

const STUDIO_PRESETS = [
  { label: 'iPhone Studio', src: IMAGES.iphone16 },
  { label: 'Samsung Studio', src: IMAGES.samsungS25 },
  { label: 'Xiaomi Studio', src: IMAGES.xiaomiRedmi },
  { label: 'Vivo / Oppo Studio', src: IMAGES.vivoOppo },
  { label: 'Accessories Kit', src: IMAGES.accessories },
  { label: 'Flagship Banner', src: IMAGES.heroFlagships },
];

export const AdminCategoriesManager: React.FC<AdminCategoriesManagerProps> = ({
  categories,
  products,
  onNotify,
}) => {
  const [modalOpen, setModalOpen] = useState(false);
  const [isNew, setIsNew] = useState(true);
  const [saving, setSaving] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [error, setError] = useState('');

  const [form, setForm] = useState<CategoryMeta>({
    id: '',
    name: '',
    tagline: '',
    image: IMAGES.heroFlagships,
    visible: true,
    sortOrder: categories.length + 1,
    accentFrom: 'from-violet-600',
    accentTo: 'to-blue-600',
  });

  const openCreate = () => {
    setIsNew(true);
    setError('');
    setForm({
      id: '',
      name: '',
      tagline: '',
      image: IMAGES.heroFlagships,
      visible: true,
      sortOrder: categories.length + 1,
      accentFrom: 'from-violet-600',
      accentTo: 'to-blue-600',
    });
    setModalOpen(true);
  };

  const openEdit = (cat: CategoryMeta) => {
    setIsNew(false);
    setError('');
    setForm({
      ...cat,
      visible: cat.visible !== false,
      sortOrder: cat.sortOrder ?? 10,
      image: cat.image || IMAGES.heroFlagships,
    });
    setModalOpen(true);
  };

  const handleImageUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploading(true);
    setError('');
    try {
      const dataUrl = await compressImageFile(file, 640, 120000);
      setForm((prev) => ({ ...prev, image: dataUrl }));
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to process image.');
    } finally {
      setUploading(false);
      e.target.value = '';
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!form.name.trim()) {
      setError('Category name is required.');
      return;
    }
    setSaving(true);
    setError('');
    try {
      const id = isNew ? slugifyId(form.id || form.name) : form.id;
      await firestoreService.upsertCategory({ ...form, id }, isNew);
      onNotify(isNew ? `Category "${form.name}" created` : `Category "${form.name}" updated`);
      setModalOpen(false);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to save category.');
    } finally {
      setSaving(false);
    }
  };

  const handleToggleVisible = async (cat: CategoryMeta) => {
    try {
      await firestoreService.upsertCategory(
        { ...cat, visible: cat.visible === false ? true : false },
        false
      );
      onNotify(
        `${cat.name} is now ${cat.visible === false ? 'visible' : 'hidden'} on storefront`
      );
    } catch {
      onNotify('Failed to update category visibility.');
    }
  };

  const handleDelete = async (cat: CategoryMeta) => {
    try {
      await firestoreService.deleteCategory(cat.id);
      onNotify(`Deleted category "${cat.name}"`);
    } catch {
      onNotify('Failed to delete category.');
    }
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h2 className="font-display font-bold text-xl text-slate-900">
            Categories ({categories.length})
          </h2>
          <p className="text-xs sm:text-sm text-slate-500">
            Manage brand categories, upload images, and control storefront visibility
          </p>
        </div>
        <button
          type="button"
          onClick={openCreate}
          className="min-h-[44px] px-4 rounded-xl bg-gradient-to-r from-violet-700 to-blue-600 hover:from-violet-800 hover:to-blue-700 text-white text-sm font-semibold inline-flex items-center justify-center gap-2 whitespace-nowrap cursor-pointer"
        >
          <Plus className="w-4 h-4" />
          <span>Add Category</span>
        </button>
      </div>

      {categories.length === 0 ? (
        <div className="bg-white rounded-2xl border border-slate-200/90 p-10 text-center space-y-3">
          <p className="font-display font-semibold text-base text-slate-900">
            No categories stored in Firestore yet
          </p>
          <p className="text-sm text-slate-500">
            Add your first category or seed the initial catalog from the Dashboard Overview.
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {categories.map((cat) => {
            const count = products.filter((p) => p.category === cat.id).length;
            const visible = cat.visible !== false;
            return (
              <div
                key={cat.id}
                className={`bg-white rounded-2xl border p-4 flex flex-col gap-3.5 transition-colors ${
                  visible ? 'border-slate-200/90' : 'border-slate-200/60 opacity-75'
                }`}
              >
                <div className="flex items-center gap-3.5">
                  <div className="w-16 h-16 rounded-2xl bg-[#F4F6FB] border border-slate-200/70 overflow-hidden shrink-0">
                    <SafeImage src={cat.image || IMAGES.heroFlagships} alt={cat.name} />
                  </div>
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center justify-between gap-2">
                      <h3 className="font-display font-bold text-base text-slate-900 truncate">
                        {cat.name}
                      </h3>
                      <span
                        className={`text-[11px] font-semibold px-2 py-0.5 rounded-md border ${
                          visible
                            ? 'text-emerald-700 bg-emerald-50 border-emerald-200'
                            : 'text-slate-600 bg-slate-100 border-slate-200'
                        }`}
                      >
                        {visible ? 'Visible' : 'Hidden'}
                      </span>
                    </div>
                    <p className="text-xs text-slate-500 truncate mt-0.5">
                      {cat.tagline || 'Brand category'}
                    </p>
                    <p className="text-xs font-mono text-slate-500 mt-1 tabular-nums">
                      Slug: {cat.id} · {count} {count === 1 ? 'product' : 'products'} · Order #{cat.sortOrder ?? 10}
                    </p>
                  </div>
                </div>

                <div className="pt-3 border-t border-slate-100 flex items-center justify-between gap-2">
                  <button
                    type="button"
                    onClick={() => handleToggleVisible(cat)}
                    className="min-h-[38px] px-3 rounded-lg border border-slate-200 hover:bg-slate-50 text-xs font-semibold text-slate-700 inline-flex items-center gap-1.5 cursor-pointer"
                  >
                    {visible ? <EyeOff className="w-3.5 h-3.5" /> : <Eye className="w-3.5 h-3.5" />}
                    <span>{visible ? 'Hide' : 'Show'}</span>
                  </button>

                  <div className="flex items-center gap-1.5">
                    <button
                      type="button"
                      onClick={() => openEdit(cat)}
                      className="min-h-[38px] px-3 rounded-lg bg-violet-50 hover:bg-violet-100 text-violet-700 text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer"
                    >
                      <Edit3 className="w-3.5 h-3.5" />
                      <span>Edit</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => handleDelete(cat)}
                      aria-label={`Delete ${cat.name}`}
                      className="min-h-[38px] px-2.5 rounded-lg bg-rose-50 hover:bg-rose-100 text-rose-600 inline-flex items-center justify-center cursor-pointer"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Add / Edit Category Modal */}
      {modalOpen && (
        <div
          className="fixed inset-0 z-50 flex items-end sm:items-center justify-center p-0 sm:p-4"
          role="dialog"
          aria-modal="true"
          aria-label={isNew ? 'Add category' : 'Edit category'}
        >
          <div
            className="fixed inset-0 bg-slate-950/50 backdrop-blur-xs"
            onClick={() => setModalOpen(false)}
          />
          <div className="relative z-10 w-full sm:max-w-lg max-h-[90vh] bg-white rounded-t-3xl sm:rounded-3xl shadow-2xl flex flex-col overflow-hidden">
            <div className="px-5 h-14 border-b border-slate-200/80 flex items-center justify-between shrink-0">
              <h3 className="font-display font-bold text-base text-slate-900">
                {isNew ? 'Add New Category' : `Edit Category: ${form.name}`}
              </h3>
              <button
                type="button"
                onClick={() => setModalOpen(false)}
                className="w-10 h-10 rounded-xl flex items-center justify-center text-slate-500 hover:bg-slate-100 cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleSubmit} className="overflow-y-auto p-5 space-y-4">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">
                    Category Name *
                  </label>
                  <input
                    type="text"
                    required
                    value={form.name}
                    onChange={(e) =>
                      setForm((prev) => ({
                        ...prev,
                        name: e.target.value,
                        id: isNew ? slugifyId(e.target.value) : prev.id,
                      }))
                    }
                    placeholder="e.g. OnePlus"
                    className="w-full h-11 px-3.5 rounded-xl border border-slate-200 text-sm focus:outline-none focus:border-violet-600"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">
                    Slug / ID
                  </label>
                  <input
                    type="text"
                    disabled={!isNew}
                    value={form.id}
                    onChange={(e) =>
                      setForm((prev) => ({ ...prev, id: slugifyId(e.target.value) }))
                    }
                    placeholder="oneplus"
                    className="w-full h-11 px-3.5 rounded-xl border border-slate-200 text-sm font-mono bg-slate-50 disabled:text-slate-500 focus:outline-none focus:border-violet-600"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3.5">
                <div className="sm:col-span-2">
                  <label className="block text-xs font-medium text-slate-700 mb-1">
                    Short Tagline
                  </label>
                  <input
                    type="text"
                    value={form.tagline}
                    onChange={(e) => setForm((prev) => ({ ...prev, tagline: e.target.value }))}
                    placeholder="Flagship & Nord Series"
                    className="w-full h-11 px-3.5 rounded-xl border border-slate-200 text-sm focus:outline-none focus:border-violet-600"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">
                    Sort Order
                  </label>
                  <input
                    type="number"
                    min={0}
                    max={1000}
                    value={form.sortOrder ?? 10}
                    onChange={(e) =>
                      setForm((prev) => ({ ...prev, sortOrder: Number(e.target.value) }))
                    }
                    className="w-full h-11 px-3.5 rounded-xl border border-slate-200 text-sm font-mono focus:outline-none focus:border-violet-600"
                  />
                </div>
              </div>

              {/* Category Image Upload + Presets */}
              <div className="space-y-2.5">
                <label className="block text-xs font-medium text-slate-700">
                  Category Image
                </label>
                <div className="flex items-center gap-3">
                  <div className="w-16 h-16 rounded-2xl bg-[#F4F6FB] border border-slate-200 overflow-hidden shrink-0">
                    <SafeImage src={form.image || IMAGES.heroFlagships} alt="Preview" />
                  </div>
                  <div className="flex-1 space-y-2">
                    <label className="min-h-[40px] px-3.5 rounded-xl border border-violet-200 bg-violet-50/70 hover:bg-violet-100 text-violet-700 text-xs font-semibold inline-flex items-center gap-2 cursor-pointer">
                      <Upload className="w-3.5 h-3.5" />
                      <span>{uploading ? 'Compressing...' : 'Upload Image'}</span>
                      <input
                        type="file"
                        accept="image/*"
                        onChange={handleImageUpload}
                        className="sr-only"
                      />
                    </label>
                    <input
                      type="text"
                      value={form.image || ''}
                      onChange={(e) => setForm((prev) => ({ ...prev, image: e.target.value }))}
                      placeholder="Or paste image URL / asset path"
                      className="w-full h-9 px-3 rounded-lg border border-slate-200 text-xs focus:outline-none focus:border-violet-600"
                    />
                  </div>
                </div>

                <div className="flex flex-wrap gap-1.5">
                  {STUDIO_PRESETS.map((preset) => (
                    <button
                      key={preset.label}
                      type="button"
                      onClick={() => setForm((prev) => ({ ...prev, image: preset.src }))}
                      className="px-2.5 py-1 rounded-lg bg-slate-100 hover:bg-violet-100 text-[11px] font-medium text-slate-700 cursor-pointer"
                    >
                      {preset.label}
                    </button>
                  ))}
                </div>
              </div>

              <label className="flex items-center gap-2.5 text-sm font-medium text-slate-800 cursor-pointer pt-1">
                <input
                  type="checkbox"
                  checked={form.visible !== false}
                  onChange={(e) => setForm((prev) => ({ ...prev, visible: e.target.checked }))}
                  className="w-4 h-4 accent-violet-700 rounded"
                />
                <span>Visible on customer storefront</span>
              </label>

              {error && (
                <p className="text-xs font-medium text-rose-600 bg-rose-50 px-3 py-2 rounded-xl">
                  {error}
                </p>
              )}

              <div className="flex justify-end gap-2.5 pt-2">
                <button
                  type="button"
                  onClick={() => setModalOpen(false)}
                  className="min-h-[44px] px-4 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 text-sm font-semibold cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={saving || uploading}
                  className="min-h-[44px] px-5 rounded-xl bg-gradient-to-r from-violet-700 to-blue-600 text-white text-sm font-semibold disabled:opacity-60 cursor-pointer"
                >
                  {saving ? 'Saving...' : isNew ? 'Create Category' : 'Save Changes'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
