import React, { useEffect, useState } from 'react';
import {
  Database,
  Globe,
  ImagePlus,
  Plus,
  RotateCcw,
  Save,
  ShieldCheck,
  Sparkles,
  Trash2,
  Truck,
} from 'lucide-react';
import {
  CATEGORIES as SEED_CATEGORIES,
  IMAGES,
  PRODUCTS as SEED_PRODUCTS,
} from '../../data/catalog';
import { compressImageFile } from '../../lib/imageUtils';
import {
  DEFAULT_PROMO_BANNERS,
  firestoreService,
} from '../../services/firestoreService';
import {
  AdminUserRecord,
  Product,
  PromoBanner,
  SiteSettings,
} from '../../types/store';
import { BrandLogo, DEFAULT_BRAND_LOGO } from '../BrandLogo';
import { SafeImage } from '../SafeImage';

interface AdminSettingsManagerProps {
  settings: SiteSettings;
  products: Product[];
  adminUsers: AdminUserRecord[];
  seeding: boolean;
  onReseedCatalog: () => void;
  onNotify: (msg: string) => void;
}

export const AdminSettingsManager: React.FC<AdminSettingsManagerProps> = ({
  settings,
  products,
  adminUsers,
  seeding,
  onReseedCatalog,
  onNotify,
}) => {
  const [form, setForm] = useState<SiteSettings>(settings);
  const [saving, setSaving] = useState(false);
  const [uploading, setUploading] = useState(false);

  useEffect(() => {
    setForm(settings);
  }, [settings]);

  const banners: PromoBanner[] =
    form.promoBanners && form.promoBanners.length > 0
      ? form.promoBanners
      : DEFAULT_PROMO_BANNERS;

  const handleLogoUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploading(true);
    try {
      const dataUrl = await compressImageFile(file, 480, 0.85);
      setForm((prev) => ({ ...prev, logoUrl: dataUrl }));
      onNotify('Logo uploaded — click Save All Settings to publish');
    } catch {
      onNotify('Could not process logo image. Please try a JPG or PNG file.');
    } finally {
      setUploading(false);
      e.target.value = '';
    }
  };

  const handleBannerImageUpload = async (
    idx: number,
    e: React.ChangeEvent<HTMLInputElement>
  ) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploading(true);
    try {
      const dataUrl = await compressImageFile(file, 960, 0.78);
      setForm((prev) => {
        const next = [...(prev.promoBanners || DEFAULT_PROMO_BANNERS)];
        next[idx] = { ...next[idx], image: dataUrl };
        return { ...prev, promoBanners: next };
      });
      onNotify('Banner image ready — click Save All Settings to publish');
    } catch {
      onNotify('Could not process banner image.');
    } finally {
      setUploading(false);
      e.target.value = '';
    }
  };

  const updateBanner = (idx: number, patch: Partial<PromoBanner>) => {
    setForm((prev) => {
      const next = [...(prev.promoBanners || DEFAULT_PROMO_BANNERS)];
      next[idx] = { ...next[idx], ...patch };
      return { ...prev, promoBanners: next };
    });
  };

  const addBanner = () => {
    if (banners.length >= 5) {
      onNotify('Maximum of 5 homepage promotional banners reached.');
      return;
    }
    const newBanner: PromoBanner = {
      id: `banner-${Date.now().toString().slice(-5)}`,
      eyebrow: 'Special Offer · RJ Mobile Shop',
      title: 'Latest Flagships at',
      accentWord: 'Best Value',
      subtitle: '100% official sealed-box smartphones with nationwide express delivery.',
      ctaLabel: 'Order Now',
      image: IMAGES.heroFlagships,
      productId: products[0]?.id || 'samsung-galaxy-s25-ultra',
      priceHighlight: 'Special Launch Offer',
    };
    setForm((prev) => ({
      ...prev,
      promoBanners: [...(prev.promoBanners || DEFAULT_PROMO_BANNERS), newBanner],
    }));
  };

  const removeBanner = (idx: number) => {
    if (banners.length <= 1) {
      onNotify('At least 1 homepage banner is required.');
      return;
    }
    setForm((prev) => ({
      ...prev,
      promoBanners: (prev.promoBanners || DEFAULT_PROMO_BANNERS).filter(
        (_, i) => i !== idx
      ),
    }));
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      await firestoreService.saveSiteSettings(form);
      onNotify('Website & delivery settings published to live store');
    } catch {
      onNotify('Failed to save site settings.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <form onSubmit={handleSave} className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
      {/* Left Column: Complete Store, Delivery, Contact & Banner Settings */}
      <div className="lg:col-span-8 space-y-6">
        {/* 1. Store Branding & Website Logo */}
        <div className="bg-white rounded-2xl border border-slate-200/90 p-5 sm:p-6 space-y-4">
          <div className="flex items-center justify-between gap-2">
            <div>
              <h2 className="font-display font-bold text-lg text-slate-900">
                Website Branding & Store Info
              </h2>
              <p className="text-xs text-slate-500">
                Manage website logo, store identity, and announcement bar
              </p>
            </div>
            <Globe className="w-5 h-5 text-violet-700 shrink-0" />
          </div>

          {/* Logo Upload Preview */}
          <div className="p-4 rounded-2xl bg-[#F8F9FC] border border-slate-200/80 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div className="space-y-1.5">
              <p className="text-xs font-semibold text-slate-700">Website Logo Preview</p>
              <div className="p-2.5 rounded-xl bg-white border border-slate-200/80 inline-flex">
                <BrandLogo logoUrl={form.logoUrl} storeName={form.storeName} />
              </div>
            </div>
            <div className="flex flex-wrap items-center gap-2">
              <label className="min-h-[40px] px-3.5 rounded-xl bg-violet-700 hover:bg-violet-800 text-white text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer">
                <ImagePlus className="w-3.5 h-3.5" />
                <span>{uploading ? 'Processing...' : 'Upload Logo'}</span>
                <input
                  type="file"
                  accept="image/*"
                  onChange={handleLogoUpload}
                  className="hidden"
                />
              </label>
              {form.logoUrl && form.logoUrl !== DEFAULT_BRAND_LOGO && (
                <button
                  type="button"
                  onClick={() => setForm({ ...form, logoUrl: DEFAULT_BRAND_LOGO })}
                  className="min-h-[40px] px-3 rounded-xl border border-slate-200 bg-white hover:bg-slate-50 text-slate-600 text-xs font-semibold inline-flex items-center gap-1 cursor-pointer"
                >
                  <RotateCcw className="w-3.5 h-3.5" />
                  <span>Use Official Logo</span>
                </button>
              )}
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">
                Store Name
              </label>
              <input
                type="text"
                required
                value={form.storeName}
                onChange={(e) => setForm({ ...form, storeName: e.target.value })}
                className="w-full h-11 px-3.5 rounded-xl border border-slate-200 text-sm focus:outline-none focus:border-violet-600"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">
                Opening Hours
              </label>
              <input
                type="text"
                value={form.openingHours || ''}
                onChange={(e) => setForm({ ...form, openingHours: e.target.value })}
                placeholder="Sat – Thu: 10:00 AM – 9:30 PM"
                className="w-full h-11 px-3.5 rounded-xl border border-slate-200 text-sm focus:outline-none focus:border-violet-600"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-medium text-slate-700 mb-1">
              Store Description (Footer & About)
            </label>
            <textarea
              rows={2}
              value={form.storeDescription || ''}
              onChange={(e) => setForm({ ...form, storeDescription: e.target.value })}
              className="w-full p-3 rounded-xl border border-slate-200 text-sm focus:outline-none focus:border-violet-600"
            />
          </div>

          <div>
            <label className="block text-xs font-medium text-slate-700 mb-1">
              Top Announcement Banner Text
            </label>
            <input
              type="text"
              value={form.announcementText}
              onChange={(e) => setForm({ ...form, announcementText: e.target.value })}
              className="w-full h-11 px-3.5 rounded-xl border border-slate-200 text-sm focus:outline-none focus:border-violet-600"
            />
          </div>

          <label className="flex items-center gap-2.5 text-sm font-medium text-slate-800 cursor-pointer">
            <input
              type="checkbox"
              checked={form.announcementEnabled}
              onChange={(e) =>
                setForm({ ...form, announcementEnabled: e.target.checked })
              }
              className="w-4 h-4 accent-violet-700"
            />
            <span>Display announcement bar on storefront</span>
          </label>
        </div>

        {/* 2. Delivery Charge Configuration */}
        <div className="bg-white rounded-2xl border border-slate-200/90 p-5 sm:p-6 space-y-4">
          <div className="flex items-center justify-between gap-2">
            <div>
              <h2 className="font-display font-bold text-lg text-slate-900">
                Delivery Charge Settings
              </h2>
              <p className="text-xs text-slate-500">
                Configure inside-city and outside-city delivery charges applied automatically at checkout
              </p>
            </div>
            <Truck className="w-5 h-5 text-blue-600 shrink-0" />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">
                Primary City Name (Inside-City Zone)
              </label>
              <input
                type="text"
                value={form.insideCityName}
                onChange={(e) => setForm({ ...form, insideCityName: e.target.value })}
                placeholder="Dhaka"
                className="w-full h-11 px-3.5 rounded-xl border border-slate-200 text-sm focus:outline-none focus:border-violet-600"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">
                Free Delivery Threshold (৳ · 0 = disabled)
              </label>
              <input
                type="number"
                min={0}
                value={form.freeDeliveryThreshold}
                onChange={(e) =>
                  setForm({ ...form, freeDeliveryThreshold: Number(e.target.value) })
                }
                className="w-full h-11 px-3.5 rounded-xl border border-slate-200 text-sm font-mono tabular-nums focus:outline-none focus:border-violet-600"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">
                Inside {form.insideCityName || 'City'} Delivery Charge (৳)
              </label>
              <input
                type="number"
                min={0}
                value={form.insideCityDeliveryCharge}
                onChange={(e) =>
                  setForm({
                    ...form,
                    insideCityDeliveryCharge: Number(e.target.value),
                  })
                }
                className="w-full h-11 px-3.5 rounded-xl border border-slate-200 text-sm font-mono tabular-nums focus:outline-none focus:border-violet-600"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">
                Outside {form.insideCityName || 'City'} Delivery Charge (৳)
              </label>
              <input
                type="number"
                min={0}
                value={form.outsideCityDeliveryCharge}
                onChange={(e) =>
                  setForm({
                    ...form,
                    outsideCityDeliveryCharge: Number(e.target.value),
                    standardDeliveryFee: Number(e.target.value),
                  })
                }
                className="w-full h-11 px-3.5 rounded-xl border border-slate-200 text-sm font-mono tabular-nums focus:outline-none focus:border-violet-600"
              />
            </div>
          </div>
        </div>

        {/* 3. Contact, WhatsApp & Social Media Links */}
        <div className="bg-white rounded-2xl border border-slate-200/90 p-5 sm:p-6 space-y-4">
          <div>
            <h2 className="font-display font-bold text-lg text-slate-900">
              Contact, WhatsApp & Social Links
            </h2>
            <p className="text-xs text-slate-500">
              Displayed across header, footer, and customer support pages
            </p>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">
                Contact Phone / Hotline
              </label>
              <input
                type="text"
                value={form.hotline}
                onChange={(e) => setForm({ ...form, hotline: e.target.value })}
                className="w-full h-11 px-3.5 rounded-xl border border-slate-200 text-sm font-mono focus:outline-none focus:border-violet-600"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">
                WhatsApp Number
              </label>
              <input
                type="text"
                value={form.whatsappNumber || ''}
                onChange={(e) => setForm({ ...form, whatsappNumber: e.target.value })}
                placeholder="+880 1711-889900"
                className="w-full h-11 px-3.5 rounded-xl border border-slate-200 text-sm font-mono focus:outline-none focus:border-violet-600"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">
                Support Email
              </label>
              <input
                type="email"
                value={form.supportEmail}
                onChange={(e) => setForm({ ...form, supportEmail: e.target.value })}
                className="w-full h-11 px-3.5 rounded-xl border border-slate-200 text-sm focus:outline-none focus:border-violet-600"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">
                Showroom Address
              </label>
              <input
                type="text"
                value={form.showroomAddress}
                onChange={(e) => setForm({ ...form, showroomAddress: e.target.value })}
                className="w-full h-11 px-3.5 rounded-xl border border-slate-200 text-sm focus:outline-none focus:border-violet-600"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3.5 pt-1">
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">
                Facebook URL
              </label>
              <input
                type="url"
                value={form.socialLinks?.facebook || ''}
                onChange={(e) =>
                  setForm({
                    ...form,
                    socialLinks: { ...form.socialLinks, facebook: e.target.value },
                  })
                }
                placeholder="https://facebook.com/..."
                className="w-full h-11 px-3.5 rounded-xl border border-slate-200 text-sm focus:outline-none focus:border-violet-600"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">
                Instagram URL
              </label>
              <input
                type="url"
                value={form.socialLinks?.instagram || ''}
                onChange={(e) =>
                  setForm({
                    ...form,
                    socialLinks: { ...form.socialLinks, instagram: e.target.value },
                  })
                }
                placeholder="https://instagram.com/..."
                className="w-full h-11 px-3.5 rounded-xl border border-slate-200 text-sm focus:outline-none focus:border-violet-600"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">
                YouTube URL
              </label>
              <input
                type="url"
                value={form.socialLinks?.youtube || ''}
                onChange={(e) =>
                  setForm({
                    ...form,
                    socialLinks: { ...form.socialLinks, youtube: e.target.value },
                  })
                }
                placeholder="https://youtube.com/..."
                className="w-full h-11 px-3.5 rounded-xl border border-slate-200 text-sm focus:outline-none focus:border-violet-600"
              />
            </div>
          </div>
        </div>

        {/* 4. Homepage Promotional Banners Editor */}
        <div className="bg-white rounded-2xl border border-slate-200/90 p-5 sm:p-6 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <Sparkles className="w-5 h-5 text-violet-700 shrink-0" />
              <div>
                <h2 className="font-display font-bold text-lg text-slate-900">
                  Homepage Promotional Banners ({banners.length}/5)
                </h2>
                <p className="text-xs text-slate-500">
                  Customize the hero promotional slides shown at the top of the storefront
                </p>
              </div>
            </div>
            <button
              type="button"
              onClick={addBanner}
              className="min-h-[38px] px-3.5 rounded-xl bg-violet-50 hover:bg-violet-100 border border-violet-200 text-violet-800 text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer"
            >
              <Plus className="w-3.5 h-3.5" />
              <span>Add Banner</span>
            </button>
          </div>

          <div className="space-y-4">
            {banners.map((banner, idx) => (
              <div
                key={banner.id || idx}
                className="p-4 rounded-2xl border border-slate-200/80 bg-[#FAFBFD] space-y-3"
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="text-xs font-bold text-violet-700">
                    Slide #{idx + 1}
                  </span>
                  <button
                    type="button"
                    onClick={() => removeBanner(idx)}
                    className="text-xs text-rose-600 hover:underline inline-flex items-center gap-1 cursor-pointer"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                    <span>Remove</span>
                  </button>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-12 gap-3.5 items-start">
                  <div className="sm:col-span-4 space-y-2">
                    <div className="aspect-[16/10] rounded-xl overflow-hidden bg-white border border-slate-200">
                      <SafeImage src={banner.image} alt={banner.title} />
                    </div>
                    <label className="w-full min-h-[36px] px-3 rounded-lg bg-white hover:bg-violet-50 border border-slate-200 text-slate-700 text-xs font-semibold inline-flex items-center justify-center gap-1.5 cursor-pointer">
                      <ImagePlus className="w-3.5 h-3.5" />
                      <span>Change Image</span>
                      <input
                        type="file"
                        accept="image/*"
                        onChange={(e) => handleBannerImageUpload(idx, e)}
                        className="hidden"
                      />
                    </label>
                  </div>

                  <div className="sm:col-span-8 space-y-2.5">
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                      <input
                        type="text"
                        value={banner.eyebrow}
                        onChange={(e) => updateBanner(idx, { eyebrow: e.target.value })}
                        placeholder="Eyebrow label"
                        className="h-10 px-3 rounded-xl bg-white border border-slate-200 text-xs focus:outline-none focus:border-violet-600"
                      />
                      <input
                        type="text"
                        value={banner.priceHighlight || ''}
                        onChange={(e) =>
                          updateBanner(idx, { priceHighlight: e.target.value })
                        }
                        placeholder="Price tag (e.g. From ৳89,999)"
                        className="h-10 px-3 rounded-xl bg-white border border-slate-200 text-xs font-mono focus:outline-none focus:border-violet-600"
                      />
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                      <input
                        type="text"
                        value={banner.title}
                        onChange={(e) => updateBanner(idx, { title: e.target.value })}
                        placeholder="Headline"
                        className="h-10 px-3 rounded-xl bg-white border border-slate-200 text-xs font-semibold focus:outline-none focus:border-violet-600"
                      />
                      <input
                        type="text"
                        value={banner.accentWord}
                        onChange={(e) => updateBanner(idx, { accentWord: e.target.value })}
                        placeholder="Highlighted phrase"
                        className="h-10 px-3 rounded-xl bg-white border border-slate-200 text-xs font-semibold text-violet-700 focus:outline-none focus:border-violet-600"
                      />
                    </div>

                    <input
                      type="text"
                      value={banner.subtitle}
                      onChange={(e) => updateBanner(idx, { subtitle: e.target.value })}
                      placeholder="Short promotional subtitle"
                      className="w-full h-10 px-3 rounded-xl bg-white border border-slate-200 text-xs focus:outline-none focus:border-violet-600"
                    />

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                      <input
                        type="text"
                        value={banner.ctaLabel}
                        onChange={(e) => updateBanner(idx, { ctaLabel: e.target.value })}
                        placeholder="Button text (Order Now)"
                        className="h-10 px-3 rounded-xl bg-white border border-slate-200 text-xs focus:outline-none focus:border-violet-600"
                      />
                      <select
                        value={banner.productId}
                        onChange={(e) => updateBanner(idx, { productId: e.target.value })}
                        className="h-10 px-3 rounded-xl bg-white border border-slate-200 text-xs focus:outline-none focus:border-violet-600"
                      >
                        {products.map((p) => (
                          <option key={p.id} value={p.id}>
                            Link: {p.name}
                          </option>
                        ))}
                      </select>
                    </div>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* Sticky / Bottom Save Action */}
        <div className="flex items-center justify-end">
          <button
            type="submit"
            disabled={saving || uploading}
            className="w-full sm:w-auto min-h-[48px] px-7 rounded-xl bg-gradient-to-r from-violet-700 to-blue-600 hover:from-violet-800 hover:to-blue-700 text-white text-sm font-semibold inline-flex items-center justify-center gap-2 shadow-md shadow-violet-700/20 disabled:opacity-60 cursor-pointer"
          >
            <Save className="w-4 h-4" />
            <span>{saving ? 'Publishing Settings...' : 'Save All Website Settings'}</span>
          </button>
        </div>
      </div>

      {/* Right Column: Authorized Admins + Catalog Seed Utility */}
      <div className="lg:col-span-4 space-y-5">
        <div className="bg-white rounded-2xl border border-slate-200/90 p-5 space-y-3.5">
          <div className="flex items-center gap-2">
            <ShieldCheck className="w-5 h-5 text-violet-700" />
            <h3 className="font-display font-bold text-base text-slate-900">
              Authorized Admin Users
            </h3>
          </div>
          <p className="text-xs text-slate-500">
            Verified accounts stored in <code className="font-mono">admin_users</code> with full dashboard permissions.
          </p>

          <div className="divide-y divide-slate-100">
            {adminUsers.map((admin) => (
              <div
                key={admin.uid}
                className="py-2.5 flex items-center justify-between gap-2 text-sm"
              >
                <div className="min-w-0">
                  <p className="font-semibold text-slate-900 truncate">
                    {admin.displayName}
                  </p>
                  <p className="text-xs font-mono text-slate-500 truncate">
                    {admin.email}
                  </p>
                </div>
                <span className="text-[11px] font-semibold px-2 py-0.5 rounded-md bg-violet-50 text-violet-700 border border-violet-200 whitespace-nowrap">
                  {admin.role === 'super_admin' ? 'Super Admin' : 'Admin'}
                </span>
              </div>
            ))}
          </div>
        </div>

        <div className="bg-white rounded-2xl border border-slate-200/90 p-5 space-y-3">
          <div className="flex items-center gap-2">
            <Database className="w-5 h-5 text-blue-600" />
            <h3 className="font-display font-bold text-base text-slate-900">
              Catalog Sync Utility
            </h3>
          </div>
          <p className="text-xs text-slate-500 leading-relaxed">
            Seed or restore all {SEED_PRODUCTS.length} default RJ Mobile Shop smartphones & accessories, {SEED_CATEGORIES.length} brand categories, and default settings into Cloud Firestore.
          </p>
          <button
            type="button"
            disabled={seeding}
            onClick={onReseedCatalog}
            className="min-h-[42px] px-4 rounded-xl border border-violet-200 bg-violet-50 hover:bg-violet-100 text-violet-800 text-xs font-semibold cursor-pointer disabled:opacity-60"
          >
            {seeding ? 'Syncing Catalog...' : 'Seed Default Products & Categories'}
          </button>
        </div>
      </div>
    </form>
  );
};
