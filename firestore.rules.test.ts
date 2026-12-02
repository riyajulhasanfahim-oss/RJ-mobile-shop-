/**
 * RJ Mobile Shop — Firestore Rules Security Test Specification
 * Verifies the "Dirty Dozen" adversarial payloads defined in security_spec.md
 * against firestore.rules when run with the Firebase Rules Emulator.
 */

export interface DirtyDozenTestCase {
  id: number;
  name: string;
  actor: 'anonymous' | 'customerA' | 'unverifiedAdminEmail' | 'admin';
  operation: 'get' | 'list' | 'create' | 'update' | 'delete';
  path: string;
  payload?: Record<string, unknown>;
  expected: 'PERMISSION_DENIED';
  enforcedBy: string;
}

export const DIRTY_DOZEN_CASES: DirtyDozenTestCase[] = [
  {
    id: 1,
    name: 'Customer Price Tampering on Product',
    actor: 'customerA',
    operation: 'update',
    path: 'products/iphone-16',
    payload: { price: 1 },
    expected: 'PERMISSION_DENIED',
    enforcedBy: 'products allow update requires isAdmin()',
  },
  {
    id: 2,
    name: 'Shadow Field Injection on Product Create',
    actor: 'admin',
    operation: 'create',
    path: 'products/test-phone-1',
    payload: { id: 'test-phone-1', secretFlag: true },
    expected: 'PERMISSION_DENIED',
    enforcedBy: 'isValidProduct enforces data.keys().hasOnly(...)',
  },
  {
    id: 3,
    name: 'Unverified Admin Email Spoof',
    actor: 'unverifiedAdminEmail',
    operation: 'delete',
    path: 'products/iphone-16',
    expected: 'PERMISSION_DENIED',
    enforcedBy: 'isBootstrappedAdmin requires request.auth.token.email_verified == true',
  },
  {
    id: 4,
    name: 'Customer Self-Admin Promotion',
    actor: 'customerA',
    operation: 'create',
    path: 'admin_users/customerA',
    payload: { uid: 'customerA', role: 'super_admin', active: true },
    expected: 'PERMISSION_DENIED',
    enforcedBy: 'admin_users allow create requires isAdmin()',
  },
  {
    id: 5,
    name: 'Customer Role Escalation in Profile Update',
    actor: 'customerA',
    operation: 'update',
    path: 'customers/customerA',
    payload: { role: 'admin', status: 'active' },
    expected: 'PERMISSION_DENIED',
    enforcedBy: 'isValidCustomer locks role == "customer" and affectedKeys excludes role/status',
  },
  {
    id: 6,
    name: 'Cross-Customer PII Read',
    actor: 'customerA',
    operation: 'get',
    path: 'customers/customerB',
    expected: 'PERMISSION_DENIED',
    enforcedBy: 'customers allow get requires isOwner(customerId) || isAdmin()',
  },
  {
    id: 7,
    name: 'Blanket Order List Scraping',
    actor: 'customerA',
    operation: 'list',
    path: 'orders',
    expected: 'PERMISSION_DENIED',
    enforcedBy: 'orders allow list checks resource.data.customerId == request.auth.uid || isAdmin()',
  },
  {
    id: 8,
    name: 'Order Identity Spoofing',
    actor: 'customerA',
    operation: 'create',
    path: 'orders/RJ-9999',
    payload: { id: 'RJ-9999', customerId: 'customerB', status: 'Pending' },
    expected: 'PERMISSION_DENIED',
    enforcedBy: 'orders allow create requires incoming().customerId == request.auth.uid',
  },
  {
    id: 9,
    name: 'Order Status Shortcutting on Create',
    actor: 'customerA',
    operation: 'create',
    path: 'orders/RJ-8888',
    payload: { id: 'RJ-8888', customerId: 'customerA', status: 'Delivered' },
    expected: 'PERMISSION_DENIED',
    enforcedBy: 'orders allow create requires incoming().status == "Pending" for non-admins',
  },
  {
    id: 10,
    name: 'Terminal Order Mutation by Customer',
    actor: 'customerA',
    operation: 'update',
    path: 'orders/RJ-DELIVERED-1',
    payload: { status: 'Cancelled', total: 0 },
    expected: 'PERMISSION_DENIED',
    enforcedBy: 'orders allow update locks existing().status == "Pending" and immutable total/items',
  },
  {
    id: 11,
    name: 'Path ID Poisoning',
    actor: 'admin',
    operation: 'create',
    path: `products/${'a'.repeat(300)}`,
    payload: { id: 'a'.repeat(300) },
    expected: 'PERMISSION_DENIED',
    enforcedBy: 'isValidId enforces id.size() <= 128 and regex ^[a-zA-Z0-9_\\-]+$',
  },
  {
    id: 12,
    name: 'Client Timestamp Forgery on Order Create',
    actor: 'customerA',
    operation: 'create',
    path: 'orders/RJ-7777',
    payload: { id: 'RJ-7777', customerId: 'customerA', createdAt: '2020-01-01T00:00:00Z' },
    expected: 'PERMISSION_DENIED',
    enforcedBy: 'orders allow create enforces incoming().createdAt == request.time',
  },
];
