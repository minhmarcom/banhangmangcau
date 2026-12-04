import { 
  Order, 
  PricingTier, 
  PricingHistory, 
  SystemSettings, 
  PaymentTransaction, 
  HTXDeliverySlip, 
  HTXInvoice,
  DocumentItem,
  StaffMember,
  ActivityLog,
  Customer,
  UserRole
} from '@/types';
import { 
  DEFAULT_SETTINGS, 
  DEFAULT_PRICING_TIERS, 
  INITIAL_ORDERS,
  DEFAULT_STAFF_MEMBERS,
  DEFAULT_ACTIVITY_LOGS
} from './constants';

const STORAGE_VERSION = 'tayna_v2_clean_sync_2026';

const STORAGE_KEYS = {
  VERSION: 'tayna_version_tag',
  ORDERS: 'tayna_orders_v2',
  PRICING_TIERS: 'tayna_pricing_tiers_v2',
  PRICING_HISTORY: 'tayna_pricing_history_v2',
  SETTINGS: 'tayna_settings_v2',
  DOCUMENTS: 'tayna_documents_v2',
  STAFF: 'tayna_staff_v2',
  ACTIVITY_LOGS: 'tayna_activity_logs_v2',
  CUSTOMERS: 'tayna_customers_v2',
  HTX_INVOICES: 'tayna_htx_invoices_v1',
};

// Tự động xóa sạch bộ nhớ tạm cũ (v1) trên điện thoại và máy tính để đồng bộ dữ liệu chuẩn xác
function ensureStorageCleanVersion() {
  if (typeof window === 'undefined') return;
  try {
    const currentVer = localStorage.getItem(STORAGE_KEYS.VERSION);
    if (currentVer !== STORAGE_VERSION) {
      // Dọn sạch rác cache của bản cũ trên điện thoại
      localStorage.removeItem('tayna_orders_v1');
      localStorage.removeItem('tayna_orders_v2');
      localStorage.removeItem('tayna_pricing_tiers_v1');
      localStorage.removeItem('tayna_customers_v1');
      localStorage.removeItem('tayna_activity_logs_v1');
      localStorage.removeItem('tayna_documents_v1');
      
      // Đặt mặc định 0 đơn hàng
      localStorage.setItem(STORAGE_KEYS.ORDERS, JSON.stringify([]));
      localStorage.setItem(STORAGE_KEYS.VERSION, STORAGE_VERSION);
    }
  } catch (e) {
    // ignore
  }
}

// =========================================================
// 1. HÀM TÍNH TOÁN TÀI CHÍNH TỰ ĐỘNG CHUẨN XÁC
// =========================================================
export function recalculateOrder(order: Order): Order {
  if (!order) return order;

  // Đảm bảo dữ liệu khách hàng và sản phẩm luôn hợp lệ, không gây lỗi null/undefined
  const customer = {
    name: order.customer?.name || 'Khách lẻ',
    phone: order.customer?.phone || '',
    address: order.customer?.address || '',
  };
  const items = Array.isArray(order.items) ? order.items : [];
  const totalItemAmount = items.reduce((sum, item) => sum + (item.totalPrice || 0), 0);
  const discountAmount = Math.max(0, Number(order.discountAmount) || 0);
  const discountNote = order.discountNote || '';
  
  // Chi phí ship: TAYNA tính khách riêng bên ngoài, không tính vào doanh số & công nợ hệ thống
  const customerShippingFee = 0;
  const totalPayableByCustomer = Math.max(0, totalItemAmount - discountAmount);

  // Tổng tiền đã nhận từ các khoản thanh toán
  const validPayments = Array.isArray(order.payments) ? order.payments : [];
  const totalPaid = validPayments.reduce((sum, p) => sum + (p.amount || 0), 0);
  const totalDeposit = validPayments
    .filter(p => p.isDeposit)
    .reduce((sum, p) => sum + (p.amount || 0), 0);

  const remainingBalance = Math.max(0, totalPayableByCustomer - totalPaid);

  // Xác định trạng thái thanh toán
  let paymentStatus = order.paymentStatus || 'unpaid';
  if (order.status === 'refunded' || totalPaid < 0) {
    paymentStatus = 'refunded';
  } else if (totalPaid >= totalPayableByCustomer && totalPayableByCustomer > 0) {
    paymentStatus = 'fully_paid';
  } else if (totalPaid > 0) {
    if (totalDeposit > 0 && totalPaid === totalDeposit) {
      paymentStatus = 'partial_deposit';
    } else {
      paymentStatus = 'partial_paid';
    }
  } else {
    paymentStatus = 'unpaid';
  }

  // Tự động đồng bộ trạng thái đơn hàng nếu đã giao và đã trả đủ
  let status = order.status || 'pending';
  if (status === 'delivered' && paymentStatus === 'fully_paid') {
    // Giữ hoặc cho phép hiển thị là đã thanh toán đủ
  }

  // Tính giá vốn từ các phiếu HTX nếu có, hoặc từ costPrice của từng item
  let totalCostAmount = 0;
  if (order.htxSlips && order.htxSlips.length > 0) {
    totalCostAmount = order.htxSlips.reduce((sum, slip) => sum + (slip.totalCost || 0), 0);
  } else {
    totalCostAmount = items.reduce((sum, item) => sum + (item.totalCostPrice || 0), 0);
  }

  // Phí ship: Tách riêng ra ngoài hệ thống doanh số
  const taynaShippingCost = 0;

  // Lợi nhuận
  let grossProfit = 0;
  let netProfit = 0;

  if (status === 'cancelled' || status === 'refunded') {
    grossProfit = 0;
    netProfit = -(order.otherInternalCosts || 0);
  } else {
    grossProfit = totalPayableByCustomer - totalCostAmount;
    netProfit = grossProfit - (order.otherInternalCosts || 0);
  }

  return {
    ...order,
    customer,
    items,
    status,
    totalItemAmount,
    discountAmount,
    discountNote,
    totalPayableByCustomer,
    totalPaid,
    totalDeposit,
    remainingBalance,
    paymentStatus,
    totalCostAmount,
    taynaShippingCost,
    grossProfit,
    netProfit,
  };
}

// =========================================================
// 2. ORDERS STORAGE
// =========================================================
export function getStoredOrders(): Order[] {
  if (typeof window === 'undefined') return [];
  ensureStorageCleanVersion();
  try {
    const raw = localStorage.getItem(STORAGE_KEYS.ORDERS);
    if (!raw) {
      localStorage.setItem(STORAGE_KEYS.ORDERS, JSON.stringify([]));
      return [];
    }
    const orders: Order[] = JSON.parse(raw);
    return orders.map(recalculateOrder);
  } catch (err) {
    console.error('Error reading orders from localStorage', err);
    return [];
  }
}

export function getDeletedOrderCodes(): Set<string> {
  if (typeof window === 'undefined') return new Set();
  try {
    const raw = localStorage.getItem('tayna_deleted_codes_v1');
    if (raw) {
      const arr = JSON.parse(raw);
      return new Set(Array.isArray(arr) ? arr : []);
    }
  } catch {}
  return new Set();
}

export function recordDeletedOrder(orderCode: string): void {
  if (typeof window === 'undefined' || !orderCode) return;
  try {
    const clean = orderCode.replace('#', '').trim();
    const set = getDeletedOrderCodes();
    set.add(clean);
    localStorage.setItem('tayna_deleted_codes_v1', JSON.stringify(Array.from(set)));
  } catch {}
}

export function clearDeletedOrderCodes(): void {
  if (typeof window === 'undefined') return;
  localStorage.removeItem('tayna_deleted_codes_v1');
}

export function saveOrdersLocalOnly(orders: Order[]): void {
  if (typeof window === 'undefined') return;
  try {
    localStorage.setItem(STORAGE_KEYS.ORDERS, JSON.stringify(orders));
  } catch (err) {
    console.error('Error saving orders to localStorage', err);
  }
}

export function saveOrders(orders: Order[]): void {
  if (typeof window === 'undefined') return;
  try {
    localStorage.setItem(STORAGE_KEYS.ORDERS, JSON.stringify(orders));
    // Đẩy lên máy chủ ngay lập tức để đồng bộ tức thời với Mobile và PC
    fetch('/api/orders', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ orders }),
    }).catch(() => {});
  } catch (err) {
    console.error('Error saving orders to localStorage', err);
  }
}

// Đồng bộ danh sách đơn hàng thực tế từ máy chủ (để mọi thiết bị PC/Mobile cùng 1 dữ liệu)
export async function syncOrdersFromServer(): Promise<Order[]> {
  if (typeof window === 'undefined') return [];
  ensureStorageCleanVersion();
  const localOrders = getStoredOrders();
  const deletedCodes = getDeletedOrderCodes();

  try {
    const res = await fetch('/api/orders', { cache: 'no-store' });
    if (res.ok) {
      const data = await res.json();
      if (data.success && Array.isArray(data.orders)) {
        // Lọc bỏ triệt để các đơn hàng đã bị xóa và sắp xếp mới nhất lên đầu
        const serverOrders = data.orders
          .map(recalculateOrder)
          .filter((o: Order) => !deletedCodes.has(o.orderCode))
          .sort((a: Order, b: Order) => new Date(b.createdAt || 0).getTime() - new Date(a.createdAt || 0).getTime());

        // Khi Supabase trả về thành công: Supabase là nguồn sự thật duy nhất (Source of Truth)
        if (data.source === 'supabase') {
          localStorage.setItem(STORAGE_KEYS.ORDERS, JSON.stringify(serverOrders));
          return serverOrders;
        }

        // Trường hợp server có dữ liệu (fallback cache)
        if (serverOrders.length > 0) {
          localStorage.setItem(STORAGE_KEYS.ORDERS, JSON.stringify(serverOrders));
          return serverOrders;
        }

        localStorage.setItem(STORAGE_KEYS.ORDERS, JSON.stringify([]));
        return [];
      }
    }
  } catch (err) {
    console.warn('Lỗi kết nối máy chủ đồng bộ, dùng dữ liệu nội bộ thiết bị', err);
  }

  // Fallback khi mất mạng hoàn toàn: loại bỏ các đơn đã bị xóa
  return localOrders.filter((o: Order) => !deletedCodes.has(o.orderCode));
}

// =========================================================
// 3. PRICING TIERS & HISTORY STORAGE
// =========================================================
export function getStoredPricingTiers(): PricingTier[] {
  if (typeof window === 'undefined') return DEFAULT_PRICING_TIERS;
  try {
    const raw = localStorage.getItem(STORAGE_KEYS.PRICING_TIERS);
    if (!raw) {
      savePricingTiers(DEFAULT_PRICING_TIERS);
      return DEFAULT_PRICING_TIERS;
    }
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed) || parsed.length < DEFAULT_PRICING_TIERS.length) {
      savePricingTiers(DEFAULT_PRICING_TIERS);
      return DEFAULT_PRICING_TIERS;
    }
    return parsed;
  } catch {
    return DEFAULT_PRICING_TIERS;
  }
}

export function savePricingTiers(tiers: PricingTier[], auditInfo?: any): void {
  if (typeof window === 'undefined') return;
  localStorage.setItem(STORAGE_KEYS.PRICING_TIERS, JSON.stringify(tiers));
  // Đồng bộ tức thời lên Supabase kèm kiểm toán audit_logs
  fetch('/api/pricing', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ pricingTiers: tiers, auditLog: auditInfo }),
  }).catch(() => {});
}

export async function syncPricingTiersFromServer(): Promise<PricingTier[]> {
  if (typeof window === 'undefined') return DEFAULT_PRICING_TIERS;
  const local = getStoredPricingTiers();
  try {
    const res = await fetch('/api/pricing', { cache: 'no-store' });
    if (res.ok) {
      const data = await res.json();
      if (data.success && Array.isArray(data.pricingTiers) && data.pricingTiers.length > 0) {
        localStorage.setItem(STORAGE_KEYS.PRICING_TIERS, JSON.stringify(data.pricingTiers));
        return data.pricingTiers;
      }
    }
  } catch (err) {
    console.warn('Lỗi đồng bộ bảng giá từ máy chủ:', err);
  }
  return local;
}

export function getStoredPricingHistory(): PricingHistory[] {
  if (typeof window === 'undefined') return [];
  try {
    const raw = localStorage.getItem(STORAGE_KEYS.PRICING_HISTORY);
    return raw ? JSON.parse(raw) : [];
  } catch {
    return [];
  }
}

export function savePricingHistory(history: PricingHistory[]): void {
  if (typeof window === 'undefined') return;
  localStorage.setItem(STORAGE_KEYS.PRICING_HISTORY, JSON.stringify(history));
}

// =========================================================
// 4. SYSTEM SETTINGS STORAGE
// =========================================================
export function getStoredSettings(): SystemSettings {
  if (typeof window === 'undefined') return DEFAULT_SETTINGS;
  try {
    const raw = localStorage.getItem(STORAGE_KEYS.SETTINGS);
    if (!raw) {
      saveSettings(DEFAULT_SETTINGS);
      return DEFAULT_SETTINGS;
    }
    return { ...DEFAULT_SETTINGS, ...JSON.parse(raw) };
  } catch {
    return DEFAULT_SETTINGS;
  }
}

export function saveSettings(settings: SystemSettings): void {
  if (typeof window === 'undefined') return;
  localStorage.setItem(STORAGE_KEYS.SETTINGS, JSON.stringify(settings));
  // Đồng bộ tức thời lên Supabase để Mobile và PC luôn có cùng cấu hình
  fetch('/api/settings', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ settings }),
  }).catch(() => {});
}

export async function syncSettingsFromServer(): Promise<SystemSettings> {
  if (typeof window === 'undefined') return DEFAULT_SETTINGS;
  const local = getStoredSettings();
  try {
    const res = await fetch('/api/settings', { cache: 'no-store' });
    if (res.ok) {
      const data = await res.json();
      if (data.success && data.settings) {
        const merged = { ...DEFAULT_SETTINGS, ...data.settings };
        localStorage.setItem(STORAGE_KEYS.SETTINGS, JSON.stringify(merged));
        return merged;
      }
    }
  } catch (err) {
    console.warn('Lỗi đồng bộ cấu hình hệ thống từ máy chủ:', err);
  }
  return local;
}

// =========================================================
// 5. STAFF & ROLES STORAGE (PHÂN QUYỀN)
// =========================================================
export function getStoredStaff(): StaffMember[] {
  if (typeof window === 'undefined') return DEFAULT_STAFF_MEMBERS;
  try {
    const raw = localStorage.getItem(STORAGE_KEYS.STAFF);
    if (!raw) {
      saveStaff(DEFAULT_STAFF_MEMBERS);
      return DEFAULT_STAFF_MEMBERS;
    }
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) && parsed.length > 0 ? parsed : DEFAULT_STAFF_MEMBERS;
  } catch {
    return DEFAULT_STAFF_MEMBERS;
  }
}

export function saveStaff(staff: StaffMember[]): void {
  if (typeof window === 'undefined') return;
  localStorage.setItem(STORAGE_KEYS.STAFF, JSON.stringify(staff));
}

export function getCurrentStaff(): StaffMember {
  const staffList = getStoredStaff();
  const settings = getStoredSettings();
  const found = staffList.find(s => s.id === settings.currentStaffId);
  if (found) return found;

  // Fallback theo activeRole
  const roleMatch = staffList.find(s => s.role === settings.activeRole);
  if (roleMatch) return roleMatch;

  return staffList[0] || DEFAULT_STAFF_MEMBERS[0];
}

// =========================================================
// 6. ACTIVITY LOGS (LỊCH SỬ HOẠT ĐỘNG & AUDIT)
// =========================================================
export function getStoredActivityLogs(): ActivityLog[] {
  if (typeof window === 'undefined') return DEFAULT_ACTIVITY_LOGS;
  try {
    const raw = localStorage.getItem(STORAGE_KEYS.ACTIVITY_LOGS);
    if (!raw) {
      saveActivityLogs(DEFAULT_ACTIVITY_LOGS);
      return DEFAULT_ACTIVITY_LOGS;
    }
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : DEFAULT_ACTIVITY_LOGS;
  } catch {
    return DEFAULT_ACTIVITY_LOGS;
  }
}

export function saveActivityLogs(logs: ActivityLog[]): void {
  if (typeof window === 'undefined') return;
  localStorage.setItem(STORAGE_KEYS.ACTIVITY_LOGS, JSON.stringify(logs.slice(0, 200))); // Lưu tối đa 200 logs
}

export function logActivity(
  action: string, 
  entityType: 'order' | 'payment' | 'htx' | 'pricing' | 'staff' | 'system',
  description: string,
  entityId?: string
): void {
  const currentStaff = getCurrentStaff();
  const newLog: ActivityLog = {
    id: 'log-' + Date.now(),
    timestamp: new Date().toISOString(),
    staffName: currentStaff.name,
    staffRole: currentStaff.role,
    action,
    entityType,
    entityId,
    description,
    ipOrDevice: typeof navigator !== 'undefined' ? (navigator.userAgent.includes('Mobile') ? 'Mobile Device' : 'Desktop Browser') : 'Unknown',
  };

  const currentLogs = getStoredActivityLogs();
  saveActivityLogs([newLog, ...currentLogs]);
}

// =========================================================
// 7. CUSTOMERS CRM STORAGE (TRÍCH XUẤT TỪ ĐƠN HÀNG)
// =========================================================
export function extractCustomersFromOrders(orders: Order[]): Customer[] {
  const customerMap = new Map<string, Customer>();

  (orders || []).forEach(order => {
    if (!order || order.status === 'deleted' || order.status === 'cancelled') return;
    const rawName = (order.customer?.name || 'Khách lẻ').trim();
    const rawPhone = (order.customer?.phone || '').trim();
    const phoneDigits = rawPhone.replace(/\D/g, '');
    const hasRealPhone = rawPhone !== '0' && phoneDigits.length >= 6;
    const key = hasRealPhone ? `phone:${phoneDigits}` : `name:${rawName.toLowerCase()}`;

    const existing = customerMap.get(key);
    const orderTotal = order.totalPayableByCustomer || 0;
    const orderDebt = order.remainingBalance || 0;

    if (existing) {
      existing.totalOrders += 1;
      existing.totalSpent += orderTotal;
      existing.debtAmount = (existing.debtAmount || 0) + orderDebt;
      if ((!existing.address || existing.address === '0') && order.customer?.address) {
        existing.address = order.customer.address;
      }
      let orderTime = 0;
      try {
        orderTime = new Date(order.createdAt || 0).getTime();
      } catch {}
      let lastTime = 0;
      try {
        lastTime = new Date(existing.lastOrderDate || 0).getTime();
      } catch {}
      if (orderTime > lastTime) {
        existing.lastOrderDate = order.createdAt;
      }
    } else {
      customerMap.set(key, {
        id: hasRealPhone ? `cust-${phoneDigits}` : `cust-${rawName.toLowerCase().replace(/\s+/g, '-')}`,
        name: rawName,
        phone: rawPhone,
        address: order.customer?.address || '',
        totalOrders: 1,
        totalSpent: orderTotal,
        debtAmount: orderDebt,
        lastOrderDate: order.createdAt || new Date().toISOString(),
      });
    }
  });

  // Sắp xếp khách mới giao dịch gần nhất lên đầu
  return Array.from(customerMap.values()).sort((a, b) => {
    const tb = new Date(b.lastOrderDate || 0).getTime() || 0;
    const ta = new Date(a.lastOrderDate || 0).getTime() || 0;
    if (tb !== ta) return tb - ta;
    return (b.totalSpent || 0) - (a.totalSpent || 0);
  });
}

export function getStoredCustomers(orders?: Order[]): Customer[] {
  if (typeof window === 'undefined') return [];
  try {
    const raw = localStorage.getItem(STORAGE_KEYS.CUSTOMERS);
    if (raw) {
      return JSON.parse(raw);
    }
    const currentOrders = orders || getStoredOrders();
    const extracted = extractCustomersFromOrders(currentOrders);
    saveCustomers(extracted);
    return extracted;
  } catch {
    return [];
  }
}

export function saveCustomers(customers: Customer[]): void {
  if (typeof window === 'undefined') return;
  localStorage.setItem(STORAGE_KEYS.CUSTOMERS, JSON.stringify(customers));
}

// Đồng bộ danh bạ khách hàng thực tế từ đơn hàng live + bổ sung liên hệ từ Supabase
export async function syncCustomersFromServer(orders?: Order[]): Promise<Customer[]> {
  if (typeof window === 'undefined') return [];
  const currentOrders = orders || getStoredOrders();
  const extracted = extractCustomersFromOrders(currentOrders);

  try {
    const res = await fetch('/api/customers', { cache: 'no-store' });
    if (res.ok) {
      const data = await res.json();
      if (data.success && Array.isArray(data.customers) && data.customers.length > 0) {
        // Giữ nguyên số liệu tính real-time từ orders, chỉ bổ sung ghi chú hoặc khách chưa có đơn
        const existingKeys = new Set(
          extracted.map((c) => {
            const d = (c.phone || '').replace(/\D/g, '');
            return c.phone && c.phone !== '0' && d.length >= 6
              ? `phone:${d}`
              : `name:${c.name.trim().toLowerCase()}`;
          })
        );

        const merged = extracted.map((c) => {
          const d = (c.phone || '').replace(/\D/g, '');
          const dbMatch = data.customers.find((dbC: Customer) => {
            const dbD = (dbC.phone || '').replace(/\D/g, '');
            return (d.length >= 6 && dbD === d) || dbC.name.trim().toLowerCase() === c.name.trim().toLowerCase();
          });
          return dbMatch?.notes ? { ...c, notes: dbMatch.notes } : c;
        });

        data.customers.forEach((dbC: Customer) => {
          const dbD = (dbC.phone || '').replace(/\D/g, '');
          const key = dbC.phone && dbC.phone !== '0' && dbD.length >= 6
            ? `phone:${dbD}`
            : `name:${(dbC.name || '').trim().toLowerCase()}`;
          if (!existingKeys.has(key) && (dbC.totalOrders || 0) > 0) {
            merged.push(dbC);
          }
        });

        saveCustomers(merged);
        return merged;
      }
    }
  } catch (err) {
    console.warn('Lỗi đồng bộ khách hàng từ server:', err);
  }
  saveCustomers(extracted);
  return extracted;
}

// =========================================================
// 7B. SỔ HÓA ĐƠN VỐN HTX THỰC TẾ (ĐỘC LẬP THEO KỲ)
// =========================================================
export function getStoredHtxInvoices(): HTXInvoice[] {
  if (typeof window === 'undefined') return [];
  try {
    const raw = localStorage.getItem(STORAGE_KEYS.HTX_INVOICES);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

export function saveHtxInvoicesLocal(invoices: HTXInvoice[]): void {
  if (typeof window === 'undefined') return;
  try {
    localStorage.setItem(STORAGE_KEYS.HTX_INVOICES, JSON.stringify(invoices));
  } catch (e) {
    console.warn('Lỗi lưu cache htx_invoices:', e);
  }
}

export async function syncHtxInvoicesFromServer(): Promise<HTXInvoice[]> {
  if (typeof window === 'undefined') return [];
  try {
    const res = await fetch('/api/htx-invoices', { cache: 'no-store' });
    if (res.ok) {
      const data = await res.json();
      if (data.success && Array.isArray(data.invoices)) {
        saveHtxInvoicesLocal(data.invoices);
        return data.invoices;
      }
    }
  } catch (err) {
    console.warn('Lỗi đồng bộ hóa đơn HTX từ server:', err);
  }
  return getStoredHtxInvoices();
}

// =========================================================
// 8. SAO LƯU & PHỤC HỒI DỮ LIỆU TOÀN HỆ THỐNG (BACKUP & RESTORE)
// =========================================================
export function exportSystemBackupJSON(): string {
  const backup = {
    version: '1.0.0',
    exportDate: new Date().toISOString(),
    brand: 'TAYNA',
    orders: getStoredOrders(),
    pricingTiers: getStoredPricingTiers(),
    pricingHistory: getStoredPricingHistory(),
    settings: getStoredSettings(),
    staff: getStoredStaff(),
    activityLogs: getStoredActivityLogs(),
    customers: getStoredCustomers(),
  };

  logActivity('backup_export', 'system', 'Xuất bản sao lưu dữ liệu toàn hệ thống ra file JSON');
  return JSON.stringify(backup, null, 2);
}

export function restoreSystemBackupJSON(jsonString: string): { success: boolean; message: string } {
  try {
    const data = JSON.parse(jsonString);
    if (!data.orders || !Array.isArray(data.orders)) {
      return { success: false, message: 'File sao lưu không hợp lệ (thiếu mảng orders).' };
    }

    if (data.orders) saveOrders(data.orders);
    if (data.pricingTiers) savePricingTiers(data.pricingTiers);
    if (data.pricingHistory) savePricingHistory(data.pricingHistory);
    if (data.settings) saveSettings(data.settings);
    if (data.staff) saveStaff(data.staff);
    if (data.activityLogs) saveActivityLogs(data.activityLogs);
    if (data.customers) saveCustomers(data.customers);

    logActivity('backup_restore', 'system', `Phục hồi hệ thống từ bản sao lưu ngày ${data.exportDate || 'N/A'}`);
    return { success: true, message: 'Phục hồi toàn bộ dữ liệu thành công!' };
  } catch (err: any) {
    return { success: false, message: `Lỗi đọc file sao lưu: ${err.message}` };
  }
}

// =========================================================
// 9. CÁC HÀM TIỆN ÍCH DỮ LIỆU
// =========================================================
export function resetToDemoData(): void {
  if (typeof window === 'undefined') return;
  localStorage.setItem(STORAGE_KEYS.ORDERS, JSON.stringify(INITIAL_ORDERS));
  localStorage.setItem(STORAGE_KEYS.PRICING_TIERS, JSON.stringify(DEFAULT_PRICING_TIERS));
  localStorage.setItem(STORAGE_KEYS.SETTINGS, JSON.stringify(DEFAULT_SETTINGS));
  localStorage.setItem(STORAGE_KEYS.STAFF, JSON.stringify(DEFAULT_STAFF_MEMBERS));
  localStorage.setItem(STORAGE_KEYS.ACTIVITY_LOGS, JSON.stringify(DEFAULT_ACTIVITY_LOGS));
  localStorage.removeItem(STORAGE_KEYS.PRICING_HISTORY);
  logActivity('system_reset', 'system', 'Khôi phục toàn bộ hệ thống về dữ liệu mẫu ban đầu');
}

export function clearAllOrders(): void {
  if (typeof window === 'undefined') return;
  const current = getStoredOrders();
  current.forEach(o => recordDeletedOrder(o.orderCode));
  localStorage.setItem(STORAGE_KEYS.ORDERS, JSON.stringify([]));
  logActivity('delete_all_orders', 'order', 'Đã xoá sạch toàn bộ đơn hàng trong danh sách');
}

export function resetOrdersOnly(): void {
  if (typeof window === 'undefined') return;
  localStorage.setItem(STORAGE_KEYS.ORDERS, JSON.stringify(INITIAL_ORDERS));
  logActivity('reset_orders', 'order', 'Đặt lại danh sách đơn hàng về mặc định ban đầu');
}
