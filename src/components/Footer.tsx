import React from 'react';
import {
  Clock,
  Facebook,
  Instagram,
  Mail,
  MapPin,
  MessageCircle,
  Phone,
  Youtube,
} from 'lucide-react';
import { CATEGORIES } from '../data/catalog';
import { ActiveTab, CategoryId, CategoryMeta, SiteSettings } from '../types/store';
import { BrandLogo } from './BrandLogo';

interface FooterProps {
  categories?: CategoryMeta[];
  siteSettings?: SiteSettings;
  onNavigate: (tab: ActiveTab) => void;
  onSelectCategory: (category: CategoryId) => void;
  onOpenOffers: () => void;
}

export const Footer: React.FC<FooterProps> = ({
  categories,
  siteSettings,
  onNavigate,
  onSelectCategory,
  onOpenOffers,
}) => {
  const visibleCategories = (categories && categories.length > 0 ? categories : CATEGORIES).filter(
    (c) => c.visible !== false
  );
  const storeName = siteSettings?.storeName || 'RJ Mobile Shop';
  const hotline = siteSettings?.hotline || '+880 1711-889900';
  const whatsappNumber = siteSettings?.whatsappNumber || hotline;
  const whatsappDigits = whatsappNumber.replace(/\D/g, '');
  const supportEmail = siteSettings?.supportEmail || 'support@rjmobileshop.com';
  const showroomAddress = 'Bangladesh';
  const openingHours = siteSettings?.openingHours || 'Sat – Thu: 10:00 AM – 9:30 PM';
  const storeDescription =
    siteSettings?.storeDescription ||
    'Your trusted destination for 100% authentic smartphones and mobile accessories with official warranty, honest pricing, and express nationwide delivery.';

  const socials = [
    {
      name: 'Facebook',
      href: siteSettings?.socialLinks?.facebook || 'https://facebook.com',
      icon: Facebook,
    },
    {
      name: 'Instagram',
      href: siteSettings?.socialLinks?.instagram || 'https://instagram.com',
      icon: Instagram,
    },
    {
      name: 'YouTube',
      href: siteSettings?.socialLinks?.youtube || 'https://youtube.com',
      icon: Youtube,
    },
  ].filter((s) => s.href && s.href.trim().length > 0);

  return (
    <footer className="bg-[#0F1024] text-slate-300 border-t border-violet-950/70 pb-20 md:pb-0">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12 sm:py-14">
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-12 gap-8 lg:gap-10">
          {/* Brand Column */}
          <div className="lg:col-span-4 space-y-4">
            <button
              type="button"
              onClick={() => onNavigate('home')}
              className="cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-violet-400 rounded-lg"
            >
              <BrandLogo
                inverted
                logoUrl={siteSettings?.logoUrl}
                storeName={storeName}
              />
            </button>
            <p className="text-sm text-slate-400 leading-relaxed max-w-sm">
              {storeDescription}
            </p>

            {/* Social Media Links */}
            <div className="flex items-center gap-2.5 pt-1">
              {socials.map((social) => {
                const Icon = social.icon;
                return (
                  <a
                    key={social.name}
                    href={social.href}
                    target="_blank"
                    rel="noreferrer"
                    aria-label={`${storeName} on ${social.name}`}
                    className="w-10 h-10 rounded-xl bg-white/8 hover:bg-violet-600 text-slate-200 hover:text-white flex items-center justify-center transition-colors"
                  >
                    <Icon className="w-4 h-4" />
                  </a>
                );
              })}
              {whatsappDigits.length >= 8 && (
                <a
                  href={`https://wa.me/${whatsappDigits}`}
                  target="_blank"
                  rel="noreferrer"
                  aria-label={`Chat with ${storeName} on WhatsApp`}
                  className="w-10 h-10 rounded-xl bg-white/8 hover:bg-emerald-600 text-slate-200 hover:text-white flex items-center justify-center transition-colors"
                >
                  <MessageCircle className="w-4 h-4" />
                </a>
              )}
            </div>
          </div>

          {/* Categories Column */}
          <div className="lg:col-span-3 space-y-3">
            <h3 className="font-display font-semibold text-sm text-white">
              Smartphone Brands
            </h3>
            <ul className="grid grid-cols-2 sm:grid-cols-1 gap-2 text-sm">
              {visibleCategories.map((cat) => (
                <li key={cat.id}>
                  <button
                    type="button"
                    onClick={() => onSelectCategory(cat.id)}
                    className="text-slate-400 hover:text-white transition-colors cursor-pointer"
                  >
                    {cat.name}
                  </button>
                </li>
              ))}
            </ul>
          </div>

          {/* Quick Links Column */}
          <div className="lg:col-span-2 space-y-3">
            <h3 className="font-display font-semibold text-sm text-white">
              Quick Links
            </h3>
            <ul className="space-y-2 text-sm">
              <li>
                <button
                  type="button"
                  onClick={() => onNavigate('home')}
                  className="text-slate-400 hover:text-white transition-colors cursor-pointer"
                >
                  Home
                </button>
              </li>
              <li>
                <button
                  type="button"
                  onClick={onOpenOffers}
                  className="text-slate-400 hover:text-white transition-colors cursor-pointer"
                >
                  Special Offers
                </button>
              </li>
              <li>
                <button
                  type="button"
                  onClick={() => onNavigate('wishlist')}
                  className="text-slate-400 hover:text-white transition-colors cursor-pointer"
                >
                  Saved Wishlist
                </button>
              </li>
              <li>
                <button
                  type="button"
                  onClick={() => onNavigate('tracking')}
                  className="text-slate-400 hover:text-white transition-colors cursor-pointer"
                >
                  Track My Order
                </button>
              </li>
              <li>
                <button
                  type="button"
                  onClick={() => onNavigate('support')}
                  className="text-slate-400 hover:text-white transition-colors cursor-pointer"
                >
                  Warranty & Support
                </button>
              </li>
            </ul>
          </div>

          {/* Contact Information Column */}
          <div className="lg:col-span-3 space-y-3">
            <h3 className="font-display font-semibold text-sm text-white">
              Contact {storeName}
            </h3>
            <ul className="space-y-3 text-sm text-slate-400">
              <li className="flex items-start gap-2.5">
                <MapPin className="w-4 h-4 text-violet-400 shrink-0 mt-0.5" />
                <span>{showroomAddress}</span>
              </li>
              <li className="flex items-center gap-2.5">
                <Phone className="w-4 h-4 text-blue-400 shrink-0" />
                <a
                  href={`tel:${hotline.replace(/\s+/g, '')}`}
                  className="hover:text-white transition-colors font-mono tabular-nums"
                >
                  {hotline}
                </a>
              </li>
              {whatsappNumber && (
                <li className="flex items-center gap-2.5">
                  <MessageCircle className="w-4 h-4 text-emerald-400 shrink-0" />
                  <a
                    href={`https://wa.me/${whatsappDigits}`}
                    target="_blank"
                    rel="noreferrer"
                    className="hover:text-white transition-colors font-mono tabular-nums"
                  >
                    WhatsApp: {whatsappNumber}
                  </a>
                </li>
              )}
              <li className="flex items-center gap-2.5">
                <Mail className="w-4 h-4 text-violet-400 shrink-0" />
                <a
                  href={`mailto:${supportEmail}`}
                  className="hover:text-white transition-colors"
                >
                  {supportEmail}
                </a>
              </li>
              <li className="flex items-center gap-2.5">
                <Clock className="w-4 h-4 text-blue-400 shrink-0" />
                <span>{openingHours}</span>
              </li>
            </ul>
          </div>
        </div>

        {/* Bottom Legal Line */}
        <div className="mt-10 pt-6 border-t border-white/10 flex items-center justify-center sm:justify-between text-xs text-slate-500">
          <p>© {new Date().getFullYear()} {storeName}. All rights reserved.</p>
        </div>
      </div>
    </footer>
  );
};
