import React, { useMemo, useState } from 'react';
import {
  Mail,
  MapPin,
  Phone,
  Search,
  ShieldBan,
  ShieldCheck,
  Users,
  X,
} from 'lucide-react';
import { formatBDT } from '../../data/catalog';
import { firestoreService } from '../../services/firestoreService';
import { CustomerProfile, Order } from '../../types/store';

interface AdminCustomersManagerProps {
  customers: CustomerProfile[];
  orders: Order[];
  onNotify: (msg: string) => void;
}

export const AdminCustomersManager: React.FC<AdminCustomersManagerProps> = ({
  customers,
  orders,
  onNotify,
}) => {
  const [search, setSearch] = useState('');
  const [selectedCustomer, setSelectedCustomer] = useState<CustomerProfile | null>(null);
  const [updatingUid, setUpdatingUid] = useState<string | null>(null);

  const enrichedCustomers = useMemo(() => {
    return customers.map((cust) => {
      const custOrders = orders.filter((o) => o.customerId === cust.uid);
      const totalSpent = custOrders
        .filter((o) => o.status !== 'Cancelled')
        .reduce((sum, o) => sum + o.total, 0);
      return {
        ...cust,
        orderCount: custOrders.length,
        totalSpent,
        custOrders,
      };
    });
  }, [customers, orders]);

  const filtered = useMemo(() => {
    if (!search.trim()) return enrichedCustomers;
    const q = search.trim().toLowerCase();
    return enrichedCustomers.filter(
      (c) =>
        c.fullName.toLowerCase().includes(q) ||
        c.email.toLowerCase().includes(q) ||
        c.phone.toLowerCase().includes(q) ||
        c.city.toLowerCase().includes(q)
    );
  }, [enrichedCustomers, search]);

  const handleToggleAccountStatus = async (cust: CustomerProfile) => {
    if (!cust.uid) return;
    const nextStatus = cust.status === 'suspended' ? 'active' : 'suspended';
    setUpdatingUid(cust.uid);
    try {
      await firestoreService.updateCustomerProfile(cust.uid, { status: nextStatus });
      if (selectedCustomer?.uid === cust.uid) {
        setSelectedCustomer({ ...selectedCustomer, status: nextStatus });
      }
      onNotify(`${cust.fullName}'s account marked as ${nextStatus}`);
    } catch {
      onNotify('Failed to update customer status.');
    } finally {
      setUpdatingUid(null);
    }
  };

  const selectedOrders = selectedCustomer
    ? orders.filter((o) => o.customerId === selectedCustomer.uid)
    : [];

  return (
    <div className="space-y-5">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h2 className="font-display font-bold text-xl text-slate-900">
            Customer Management ({customers.length})
          </h2>
          <p className="text-xs sm:text-sm text-slate-500">
            View registered customers, inspect order history, and manage account access
          </p>
        </div>

        <div className="relative w-full sm:w-64">
          <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
          <input
            type="search"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search name, email, phone..."
            className="w-full h-11 pl-10 pr-3.5 rounded-xl bg-white border border-slate-200 text-sm focus:outline-none focus:border-violet-600"
          />
        </div>
      </div>

      {filtered.length === 0 ? (
        <div className="bg-white rounded-2xl border border-slate-200/90 p-10 text-center space-y-2">
          <Users className="w-8 h-8 text-slate-300 mx-auto" />
          <p className="font-display font-semibold text-base text-slate-900">
            No registered customers yet
          </p>
          <p className="text-sm text-slate-500">
            Customers who sign in or place orders on RJ Mobile Shop will appear here securely.
          </p>
        </div>
      ) : (
        <div className="bg-white rounded-2xl border border-slate-200/90 overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse text-sm">
              <thead>
                <tr className="bg-[#F8F9FC] border-b border-slate-200/80 text-xs font-semibold text-slate-500">
                  <th className="py-3 px-4">Customer</th>
                  <th className="py-3 px-4">Contact</th>
                  <th className="py-3 px-4">Location</th>
                  <th className="py-3 px-4 text-right">Orders</th>
                  <th className="py-3 px-4 text-right">Total Spent</th>
                  <th className="py-3 px-4">Status</th>
                  <th className="py-3 px-4 text-right">Manage</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {filtered.map((cust) => {
                  const isActive = cust.status !== 'suspended';
                  return (
                    <tr key={cust.uid || cust.email} className="hover:bg-slate-50/70 transition-colors">
                      <td className="py-3.5 px-4">
                        <p className="font-semibold text-slate-900">{cust.fullName}</p>
                        <p className="text-xs text-slate-500">Since {cust.memberSince}</p>
                      </td>
                      <td className="py-3.5 px-4">
                        <p className="text-xs text-slate-700">{cust.email || '—'}</p>
                        <p className="text-xs font-mono text-slate-500">{cust.phone || '—'}</p>
                      </td>
                      <td className="py-3.5 px-4 text-xs text-slate-600">
                        {cust.city || 'Dhaka'}
                      </td>
                      <td className="py-3.5 px-4 text-right font-mono font-semibold text-slate-900 tabular-nums">
                        {cust.orderCount}
                      </td>
                      <td className="py-3.5 px-4 text-right font-mono font-semibold text-violet-700 tabular-nums">
                        {formatBDT(cust.totalSpent)}
                      </td>
                      <td className="py-3.5 px-4">
                        <span
                          className={`inline-flex px-2.5 py-0.5 rounded-md border text-xs font-semibold ${
                            isActive
                              ? 'text-emerald-700 bg-emerald-50 border-emerald-200'
                              : 'text-rose-700 bg-rose-50 border-rose-200'
                          }`}
                        >
                          {isActive ? 'Active' : 'Suspended'}
                        </span>
                      </td>
                      <td className="py-3.5 px-4 text-right">
                        <button
                          type="button"
                          onClick={() => setSelectedCustomer(cust)}
                          className="min-h-[36px] px-3 rounded-lg bg-violet-50 hover:bg-violet-100 text-violet-700 text-xs font-semibold cursor-pointer"
                        >
                          Inspect
                        </button>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Customer Detail & Order History Modal */}
      {selectedCustomer && (
        <div
          className="fixed inset-0 z-50 flex items-end sm:items-center justify-center p-0 sm:p-4"
          role="dialog"
          aria-modal="true"
          aria-label={`Customer details for ${selectedCustomer.fullName}`}
        >
          <div
            className="fixed inset-0 bg-slate-950/50 backdrop-blur-xs"
            onClick={() => setSelectedCustomer(null)}
          />
          <div className="relative z-10 w-full sm:max-w-xl max-h-[90vh] bg-white rounded-t-3xl sm:rounded-3xl shadow-2xl flex flex-col overflow-hidden">
            <div className="px-5 h-15 border-b border-slate-200/80 flex items-center justify-between shrink-0">
              <div>
                <h3 className="font-display font-bold text-base text-slate-950">
                  {selectedCustomer.fullName}
                </h3>
                <p className="text-xs text-slate-500 font-mono">
                  UID: {selectedCustomer.uid}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setSelectedCustomer(null)}
                className="w-10 h-10 rounded-xl flex items-center justify-center text-slate-500 hover:bg-slate-100 cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="overflow-y-auto p-5 space-y-5">
              {/* Contact & Security Control */}
              <div className="p-4 rounded-2xl bg-[#F8F9FC] border border-slate-200/80 space-y-2 text-sm">
                <p className="flex items-center gap-2 text-slate-700">
                  <Mail className="w-4 h-4 text-violet-700" />
                  <span>{selectedCustomer.email || 'No email provided'}</span>
                </p>
                <p className="flex items-center gap-2 text-slate-700 font-mono text-xs">
                  <Phone className="w-4 h-4 text-blue-600" />
                  <span>{selectedCustomer.phone || 'No phone saved'}</span>
                </p>
                <p className="flex items-start gap-2 text-slate-700 text-xs">
                  <MapPin className="w-4 h-4 text-violet-700 shrink-0 mt-0.5" />
                  <span>
                    {selectedCustomer.address || 'No street address saved'},{' '}
                    {selectedCustomer.city || 'Dhaka'}
                  </span>
                </p>

                <div className="pt-3 mt-2 border-t border-slate-200/70 flex items-center justify-between gap-3">
                  <span className="text-xs font-semibold text-slate-600">
                    Account Status:{' '}
                    <span
                      className={
                        selectedCustomer.status === 'suspended'
                          ? 'text-rose-700'
                          : 'text-emerald-700'
                      }
                    >
                      {selectedCustomer.status === 'suspended' ? 'Suspended' : 'Active'}
                    </span>
                  </span>

                  <button
                    type="button"
                    disabled={updatingUid === selectedCustomer.uid}
                    onClick={() => handleToggleAccountStatus(selectedCustomer)}
                    className={`min-h-[38px] px-3.5 rounded-xl text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer ${
                      selectedCustomer.status === 'suspended'
                        ? 'bg-emerald-600 hover:bg-emerald-700 text-white'
                        : 'bg-rose-50 hover:bg-rose-100 text-rose-700 border border-rose-200'
                    }`}
                  >
                    {selectedCustomer.status === 'suspended' ? (
                      <>
                        <ShieldCheck className="w-3.5 h-3.5" />
                        <span>Reactivate Account</span>
                      </>
                    ) : (
                      <>
                        <ShieldBan className="w-3.5 h-3.5" />
                        <span>Suspend Account</span>
                      </>
                    )}
                  </button>
                </div>
              </div>

              {/* Order History */}
              <div className="space-y-2.5">
                <h4 className="font-display font-bold text-sm text-slate-900">
                  Customer Order History ({selectedOrders.length})
                </h4>

                {selectedOrders.length === 0 ? (
                  <p className="text-xs text-slate-500 p-4 rounded-xl border border-dashed border-slate-200 text-center">
                    This customer has not placed any orders yet.
                  </p>
                ) : (
                  <div className="space-y-2.5">
                    {selectedOrders.map((order) => (
                      <div
                        key={order.id}
                        className="p-3.5 rounded-xl border border-slate-200/80 bg-white flex items-center justify-between gap-3 text-sm"
                      >
                        <div className="min-w-0">
                          <p className="font-mono font-bold text-slate-900">{order.id}</p>
                          <p className="text-xs text-slate-500 truncate">
                            {order.items.map((i) => `${i.name} ×${i.quantity}`).join(', ')}
                          </p>
                          <p className="text-[11px] text-slate-400">
                            {new Date(order.createdAt).toLocaleDateString()} · {order.status}
                          </p>
                        </div>
                        <span className="font-mono font-bold text-violet-700 tabular-nums shrink-0">
                          {formatBDT(order.total)}
                        </span>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
