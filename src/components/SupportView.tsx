import React, { useState } from 'react';
import {
  CheckCircle2,
  ChevronDown,
  Headphones,
  Mail,
  MapPin,
  MessageCircle,
  Package,
  Phone,
  Send,
  ShieldCheck,
} from 'lucide-react';
import { SiteSettings, SupportTicket } from '../types/store';

interface SupportViewProps {
  tickets: SupportTicket[];
  siteSettings?: SiteSettings;
  onCreateTicket: (input: Omit<SupportTicket, 'id' | 'createdAt'>) => SupportTicket;
  onOpenTracking?: () => void;
}

const FAQS = [
  {
    q: 'Are all smartphones at RJ Mobile Shop 100% authentic and official?',
    a: 'Yes. Every handset ships factory-sealed with an official IMEI number that you can verify before paying on Cash on Delivery.',
  },
  {
    q: 'How fast is delivery inside Dhaka and nationwide?',
    a: 'Orders confirmed before 3:00 PM inside Dhaka are delivered the same day. Outside Dhaka, insured courier delivery takes 24 to 48 hours nationwide.',
  },
  {
    q: 'What does the 12-Month RJ Care Warranty cover?',
    a: 'All official smartphones include 12 months of hardware warranty plus a 7-day instant replacement guarantee for any factory defect.',
  },
  {
    q: 'Can I pay with Cash on Delivery or bKash / Nagad?',
    a: 'Yes. We support Cash on Delivery nationwide, instant bKash and Nagad payments, as well as Visa, Mastercard, and 0% EMI options.',
  },
];

export const SupportView: React.FC<SupportViewProps> = ({
  tickets,
  siteSettings,
  onCreateTicket,
  onOpenTracking,
}) => {
  const [openFaq, setOpenFaq] = useState<number>(0);
  const [name, setName] = useState('');
  const [phone, setPhone] = useState('');
  const [topic, setTopic] = useState('Order & Delivery');
  const [message, setMessage] = useState('');
  const [submittedTicket, setSubmittedTicket] = useState<SupportTicket | null>(null);

  const hotline = siteSettings?.hotline || '+880 1711-889900';
  const whatsappNumber = siteSettings?.whatsappNumber || hotline;
  const whatsappDigits = whatsappNumber.replace(/\D/g, '');
  const supportEmail = siteSettings?.supportEmail || 'support@rjmobileshop.com';
  const showroomAddress =
    siteSettings?.showroomAddress &&
    !siteSettings.showroomAddress.includes('Jamuna Future Park')
      ? siteSettings.showroomAddress
      : 'Bangladesh';
  const openingHours = siteSettings?.openingHours || 'Available daily · 10:00 AM – 9:30 PM';

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim() || !phone.trim() || !message.trim()) return;
    const created = onCreateTicket({
      name: name.trim(),
      phone: phone.trim(),
      topic,
      message: message.trim(),
    });
    setSubmittedTicket(created);
    setMessage('');
  };

  return (
    <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6 sm:py-8 pb-24 md:pb-12 space-y-8">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <p className="text-xs font-semibold text-violet-700 mb-1">RJ Care Help Desk</p>
          <h1 className="font-display font-bold text-2xl sm:text-3xl text-slate-900 tracking-tight">
            Customer Support & Warranty
          </h1>
          <p className="text-sm text-slate-500 mt-1 max-w-2xl">
            Speak directly with our smartphone specialists for pre-order advice, IMEI verification, warranty claims, or order updates.
          </p>
        </div>

        {onOpenTracking && (
          <button
            type="button"
            onClick={onOpenTracking}
            className="min-h-[44px] px-4 rounded-xl bg-violet-50 hover:bg-violet-100 border border-violet-200 text-violet-800 text-sm font-semibold inline-flex items-center gap-2 whitespace-nowrap shrink-0 cursor-pointer"
          >
            <Package className="w-4 h-4" />
            <span>Track Existing Order</span>
          </button>
        )}
      </div>

      {/* Contact Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-white rounded-2xl border border-slate-200/80 p-5 space-y-2">
          <div className="w-10 h-10 rounded-xl bg-violet-50 text-violet-700 flex items-center justify-center">
            <Phone className="w-5 h-5" />
          </div>
          <h2 className="font-display font-semibold text-base text-slate-900">Hotline Support</h2>
          <a
            href={`tel:${hotline.replace(/\s+/g, '')}`}
            className="block text-sm font-mono font-semibold text-violet-700 tabular-nums hover:underline"
          >
            {hotline}
          </a>
          <p className="text-xs text-slate-500">{openingHours}</p>
        </div>

        <div className="bg-white rounded-2xl border border-slate-200/80 p-5 space-y-2">
          <div className="w-10 h-10 rounded-xl bg-emerald-50 text-emerald-700 flex items-center justify-center">
            <MessageCircle className="w-5 h-5" />
          </div>
          <h2 className="font-display font-semibold text-base text-slate-900">WhatsApp Desk</h2>
          <a
            href={`https://wa.me/${whatsappDigits}`}
            target="_blank"
            rel="noreferrer"
            className="block text-sm font-mono font-semibold text-emerald-700 tabular-nums hover:underline"
          >
            {whatsappNumber}
          </a>
          <p className="text-xs text-slate-500">Fast chat & live stock confirmation</p>
        </div>

        <div className="bg-white rounded-2xl border border-slate-200/80 p-5 space-y-2">
          <div className="w-10 h-10 rounded-xl bg-blue-50 text-blue-600 flex items-center justify-center">
            <Mail className="w-5 h-5" />
          </div>
          <h2 className="font-display font-semibold text-base text-slate-900">Email Desk</h2>
          <a
            href={`mailto:${supportEmail}`}
            className="block text-sm font-semibold text-blue-700 hover:underline truncate"
          >
            {supportEmail}
          </a>
          <p className="text-xs text-slate-500">Typical response within 2 hours</p>
        </div>

        <div className="bg-white rounded-2xl border border-slate-200/80 p-5 space-y-2">
          <div className="w-10 h-10 rounded-xl bg-violet-50 text-violet-700 flex items-center justify-center">
            <MapPin className="w-5 h-5" />
          </div>
          <h2 className="font-display font-semibold text-base text-slate-900">Flagship Showroom</h2>
          <p className="text-sm font-medium text-slate-800">{showroomAddress}</p>
          <p className="text-xs text-slate-500">Walk-in pickup & live device demo</p>
        </div>
      </div>

      {/* Main Split: FAQ + Message Form */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* FAQ Accordion */}
        <div className="lg:col-span-6 bg-white rounded-3xl border border-slate-200/80 p-5 sm:p-6 space-y-4">
          <div className="flex items-center gap-2.5">
            <ShieldCheck className="w-5 h-5 text-violet-700" />
            <h2 className="font-display font-bold text-lg text-slate-900">
              Frequently Asked Questions
            </h2>
          </div>

          <div className="divide-y divide-slate-100">
            {FAQS.map((faq, idx) => {
              const isOpen = openFaq === idx;
              return (
                <div key={faq.q} className="py-3">
                  <button
                    type="button"
                    onClick={() => setOpenFaq(isOpen ? -1 : idx)}
                    aria-expanded={isOpen}
                    className="w-full min-h-[44px] flex items-center justify-between gap-3 text-left font-semibold text-sm text-slate-900 hover:text-violet-700 cursor-pointer"
                  >
                    <span>{faq.q}</span>
                    <ChevronDown
                      className={`w-4 h-4 text-slate-400 shrink-0 transition-transform duration-200 ${
                        isOpen ? 'rotate-180 text-violet-700' : ''
                      }`}
                    />
                  </button>
                  {isOpen && (
                    <p className="pt-2 pb-1 text-sm text-slate-600 leading-relaxed">
                      {faq.a}
                    </p>
                  )}
                </div>
              );
            })}
          </div>
        </div>

        {/* Contact Form */}
        <div className="lg:col-span-6 bg-white rounded-3xl border border-slate-200/80 p-5 sm:p-6 space-y-4">
          <div className="flex items-center gap-2.5">
            <Headphones className="w-5 h-5 text-blue-600" />
            <h2 className="font-display font-bold text-lg text-slate-900">
              Send Us a Message
            </h2>
          </div>

          {submittedTicket && (
            <div className="p-4 rounded-2xl bg-emerald-50 border border-emerald-200 flex items-start gap-3">
              <CheckCircle2 className="w-5 h-5 text-emerald-600 shrink-0 mt-0.5" />
              <div className="text-sm">
                <p className="font-semibold text-emerald-900">
                  Request #{submittedTicket.id} Received
                </p>
                <p className="text-emerald-800/90 mt-0.5">
                  Thank you, {submittedTicket.name}. Our RJ Care team will call you at{' '}
                  {submittedTicket.phone} shortly.
                </p>
              </div>
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-4">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
              <div>
                <label htmlFor="sup-name" className="block text-xs font-medium text-slate-700 mb-1.5">
                  Your Name *
                </label>
                <input
                  id="sup-name"
                  type="text"
                  required
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="Full name"
                  className="w-full h-11 px-3.5 rounded-xl border border-slate-200 text-sm focus:outline-none focus:border-violet-600 focus:ring-2 focus:ring-violet-100"
                />
              </div>
              <div>
                <label htmlFor="sup-phone" className="block text-xs font-medium text-slate-700 mb-1.5">
                  Phone Number *
                </label>
                <input
                  id="sup-phone"
                  type="tel"
                  required
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                  placeholder="+880 17XX-XXXXXX"
                  className="w-full h-11 px-3.5 rounded-xl border border-slate-200 text-sm font-mono focus:outline-none focus:border-violet-600 focus:ring-2 focus:ring-violet-100"
                />
              </div>
            </div>

            <div>
              <label htmlFor="sup-topic" className="block text-xs font-medium text-slate-700 mb-1.5">
                Inquiry Topic
              </label>
              <select
                id="sup-topic"
                value={topic}
                onChange={(e) => setTopic(e.target.value)}
                className="w-full h-11 px-3.5 rounded-xl border border-slate-200 text-sm bg-white focus:outline-none focus:border-violet-600"
              >
                <option value="Order & Delivery">Order & Delivery Status</option>
                <option value="Product Availability">Model Stock & Pricing</option>
                <option value="Warranty Claim">Official Warranty Support</option>
                <option value="Corporate Bulk Order">Bulk / Corporate Purchase</option>
              </select>
            </div>

            <div>
              <label htmlFor="sup-message" className="block text-xs font-medium text-slate-700 mb-1.5">
                How can we help? *
              </label>
              <textarea
                id="sup-message"
                rows={4}
                required
                value={message}
                onChange={(e) => setMessage(e.target.value)}
                placeholder="Share your order number, smartphone model, or question..."
                className="w-full p-3.5 rounded-xl border border-slate-200 text-sm focus:outline-none focus:border-violet-600 focus:ring-2 focus:ring-violet-100"
              />
            </div>

            <button
              type="submit"
              className="w-full sm:w-auto min-h-[46px] px-6 rounded-xl bg-gradient-to-r from-violet-700 to-blue-600 hover:from-violet-800 hover:to-blue-700 text-white text-sm font-semibold inline-flex items-center justify-center gap-2 cursor-pointer"
            >
              <Send className="w-4 h-4" />
              <span>Send Message</span>
            </button>
          </form>

          {tickets.length > 0 && (
            <div className="pt-4 border-t border-slate-100 space-y-2">
              <p className="text-xs font-semibold text-slate-500">Recent Requests</p>
              {tickets.slice(0, 2).map((t) => (
                <div
                  key={t.id}
                  className="text-xs p-3 rounded-xl bg-slate-50 border border-slate-100 flex items-center justify-between gap-2"
                >
                  <span className="font-medium text-slate-800 truncate">
                    {t.id} · {t.topic}
                  </span>
                  <span className="text-emerald-700 font-semibold shrink-0">Logged</span>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </section>
  );
};
