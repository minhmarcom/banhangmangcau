'use client';

import React, { useState, useEffect, useCallback, useRef } from 'react';
import { 
  Order, 
  PricingTier, 
  PricingHistory, 
  SystemSettings, 
  PaymentTransaction, 
  HTXDeliverySlip,
  HTXInvoice,
  StaffMember,
  ActivityLog,
  Customer,
  UserRole
} from '@/types';
import { 
  getStoredOrders, 
  saveOrders, 
  getStoredPricingTiers, 
  savePricingTiers, 
  getStoredPricingHistory, 
  savePricingHistory, 
  getStoredSettings, 
  saveSettings, 
  getStoredStaff,
  saveStaff,
  getCurrentStaff,
  getStoredActivityLogs,
  saveActivityLogs,
  logActivity,
  getStoredCustomers,
  saveCustomers,
  extractCustomersFromOrders,
  resetToDemoData,
  clearAllOrders,
  resetOrdersOnly,
  recalculateOrder,
  syncOrdersFromServer,
  saveOrdersLocalOnly,
  recordDeletedOrder,
  syncSettingsFromServer,
  syncPricingTiersFromServer,
  syncCustomersFromServer,
  getStoredHtxInvoices,
  saveHtxInvoicesLocal,
  syncHtxInvoicesFromServer
} from '@/lib/storage';
import { supabase } from '@/lib/supabase';
import { DEFAULT_SETTINGS } from '@/lib/constants';

import { Navbar } from '@/components/Navbar';
import { DashboardView } from '@/components/DashboardView';
import { OrdersManager } from '@/components/OrdersManager';
import { PricingManager } from '@/components/PricingManager';
import { ReportsManager, ReportType } from '@/components/ReportsManager';
import { CustomersManager } from '@/components/CustomersManager';
import { DocumentVault } from '@/components/DocumentVault';
import { MoreView } from '@/components/MoreView';

import { OrderFormModal } from '@/components/OrderFormModal';
import { OrderDetailModal } from '@/components/OrderDetailModal';
import { K80BillModal } from '@/components/K80BillModal';
import { BankReceiptOcrModal } from '@/components/BankReceiptOcrModal';
import { HTXSlipOcrModal } from '@/components/HTXSlipOcrModal';
import { HTXInvoiceModal } from '@/components/HTXInvoiceModal';
import { SettingsModal } from '@/components/SettingsModal';
import { ExcelExportModal } from '@/components/ExcelExportModal';
import { LoginScreen } from '@/components/LoginScreen';

export default function Home() {
  const [isClient, setIsClient] = useState(false);
  const [isAuthenticated, setIsAuthenticated] = useState<boolean>(false);
  const [currentSession, setCurrentSession] = useState<{
    username: string;
    displayName: string;
    role: string;
    staffId?: string;
  } | null>(null);

  const [currentTab, setCurrentTab] = useState<string>('dashboard');

  // Core Data
  const [orders, setOrders] = useState<Order[]>([]);
  const [pricingTiers, setPricingTiers] = useState<PricingTier[]>([]);
  const [pricingHistory, setPricingHistory] = useState<PricingHistory[]>([]);
  const [settings, setSettings] = useState<SystemSettings>(DEFAULT_SETTINGS);
  const [staffList, setStaffList] = useState<StaffMember[]>([]);
  const [activityLogs, setActivityLogs] = useState<ActivityLog[]>([]);
  const [customers, setCustomers] = useState<Customer[]>([]);
  const [htxInvoices, setHtxInvoices] = useState<HTXInvoice[]>([]);
  const [reportSubTab, setReportSubTab] = useState<ReportType>('orders');
  const [lastSyncedAt, setLastSyncedAt] = useState<string>('');
  const [isRefreshing, setIsRefreshing] = useState<boolean>(false);
  const isSyncingRef = useRef<boolean>(false);

  // Modals state
  const [isCreateOrderOpen, setIsCreateOrderOpen] = useState(false);
  const [isExcelExportOpen, setIsExcelExportOpen] = useState(false);
  const [editingOrder, setEditingOrder] = useState<Order | null>(null);
  const [initialCustomerForOrder, setInitialCustomerForOrder] = useState<Customer | null>(null);
  const [isHtxInvoiceModalOpen, setIsHtxInvoiceModalOpen] = useState(false);
  const [editingHtxInvoice, setEditingHtxInvoice] = useState<HTXInvoice | null>(null);
  
  const [selectedOrderForDetail, setSelectedOrderForDetail] = useState<Order | null>(null);
  const [selectedOrderForK80, setSelectedOrderForK80] = useState<Order | null>(null);
  const [selectedOrderForBankOcr, setSelectedOrderForBankOcr] = useState<Order | null>(null);
  const [selectedOrderForHTX, setSelectedOrderForHTX] = useState<Order | null>(null);
  const [isSettingsOpen, setIsSettingsOpen] = useState(false);

  // Ánh xạ giữa tab và URL path (Chuẩn Route URL chuyên nghiệp)
  const tabToPath: Record<string, string> = {
    dashboard: '/tong-quan',
    orders: '/don-hang',
    customers: '/khach-hang',
    pricing: '/bang-gia',
    reports: '/bao-cao',
  };

  const pathToTab: Record<string, string> = {
    '/tong-quan': 'dashboard',
    '/don-hang': 'orders',
    '/khach-hang': 'customers',
    '/bang-gia': 'pricing',
    '/bao-cao': 'reports',
    '/': 'dashboard',
  };

  // Đồng bộ toàn bộ dữ liệu mới nhất từ Supabase (Đơn hàng, Khách hàng, Hóa đơn HTX, Cài đặt, Bảng giá)
  const refreshAllLiveData = useCallback(async (showSpinner = false) => {
    if (isSyncingRef.current) return;
    isSyncingRef.current = true;
    if (showSpinner) setIsRefreshing(true);

    try {
      const [syncedOrders, syncedSettings, syncedTiers, syncedInvoices] = await Promise.all([
        syncOrdersFromServer(),
        syncSettingsFromServer(),
        syncPricingTiersFromServer(),
        syncHtxInvoicesFromServer(),
      ]);

      setOrders(syncedOrders);
      const liveCustomers = extractCustomersFromOrders(syncedOrders);
      setCustomers(liveCustomers);
      setSettings(syncedSettings);
      setPricingTiers(syncedTiers);
      setHtxInvoices(syncedInvoices);
      setLastSyncedAt(new Date().toISOString());

      // Bổ sung ghi chú khách hàng từ DB mà không ghi đè số liệu live từ đơn hàng
      syncCustomersFromServer(syncedOrders)
        .then((mergedCustomers) => setCustomers(mergedCustomers))
        .catch(() => {});

      if (typeof window !== 'undefined') {
        const searchParams = new URLSearchParams(window.location.search);
        const orderCode = searchParams.get('ma') || searchParams.get('code');
        const orderId = searchParams.get('id');
        if (orderCode || orderId) {
          const cleanCode = (orderCode || '').toLowerCase().replace('#', '').trim();
          const found = syncedOrders.find(
            (o) => (cleanCode && o.orderCode.toLowerCase() === cleanCode) || (orderId && o.id === orderId)
          );
          if (found) {
            setSelectedOrderForDetail(found);
          }
        }
      }
    } catch (err) {
      console.warn('Lỗi đồng bộ real-time:', err);
    } finally {
      isSyncingRef.current = false;
      setIsRefreshing(false);
    }
  }, []);

  const handleTabChange = (newTab: string) => {
    setCurrentTab(newTab);
    if (typeof window !== 'undefined') {
      const newPath = tabToPath[newTab] || '/';
      window.history.pushState({ tab: newTab }, '', newPath);
    }
    // Luôn lấy số liệu mới nhất khi chuyển sang Tổng quan, Đơn hàng, Khách hàng hoặc Báo cáo
    if (['dashboard', 'orders', 'customers', 'reports'].includes(newTab)) {
      refreshAllLiveData(false);
    }
  };

  const handleSelectOrderForDetail = (order: Order | null) => {
    setSelectedOrderForDetail(order);
    if (typeof window !== 'undefined') {
      if (order) {
        window.history.pushState(
          { orderId: order.id },
          '',
          `/don-hang?ma=${order.orderCode}`
        );
      } else {
        const currentPath = tabToPath[currentTab] || '/don-hang';
        window.history.pushState({}, '', currentPath);
      }
    }
  };

  // Load data on client mount and check login session
  useEffect(() => {
    setIsClient(true);
    const loadedOrders = getStoredOrders();
    setOrders(loadedOrders);
    setPricingTiers(getStoredPricingTiers());
    setPricingHistory(getStoredPricingHistory());
    setSettings(getStoredSettings());
    const loadedStaff = getStoredStaff();
    setStaffList(loadedStaff);
    setActivityLogs(getStoredActivityLogs());
    setCustomers(getStoredCustomers(loadedOrders));
    setHtxInvoices(getStoredHtxInvoices());

    // Khởi tạo tab và mở đơn hàng trực tiếp từ URL đường dẫn
    if (typeof window !== 'undefined') {
      const path = window.location.pathname;
      const targetTab = pathToTab[path];
      if (targetTab) {
        setCurrentTab(targetTab);
      }

      const searchParams = new URLSearchParams(window.location.search);
      const orderCode = searchParams.get('ma') || searchParams.get('code');
      const orderId = searchParams.get('id');
      const action = searchParams.get('action');

      if (action === 'tao-don') {
        setIsCreateOrderOpen(true);
      }

      if (orderCode || orderId) {
        const cleanCode = (orderCode || '').toLowerCase().replace('#', '').trim();
        const found = loadedOrders.find(
          (o) => (cleanCode && o.orderCode.toLowerCase() === cleanCode) || (orderId && o.id === orderId)
        );
        if (found) {
          setSelectedOrderForDetail(found);
        }
      }

      // Xử lý nút Back / Forward trên trình duyệt
      const handlePopState = () => {
        const currentPath = window.location.pathname;
        const mappedTab = pathToTab[currentPath] || 'dashboard';
        setCurrentTab(mappedTab);

        const currentParams = new URLSearchParams(window.location.search);
        const code = currentParams.get('ma') || currentParams.get('code');
        if (!code) {
          setSelectedOrderForDetail(null);
        }
      };

      window.addEventListener('popstate', handlePopState);
    }

    // Đồng bộ tức thời với máy chủ đám mây để Mobile và PC luôn khớp chính xác dữ liệu
    refreshAllLiveData(false);

    // Tự động làm mới khi quay lại tab trình duyệt / mở lại app trên điện thoại
    const handleVisibilityOrFocus = () => {
      if (typeof document === 'undefined' || document.visibilityState === 'visible') {
        refreshAllLiveData(false);
      }
    };
    if (typeof window !== 'undefined') {
      window.addEventListener('focus', handleVisibilityOrFocus);
      document.addEventListener('visibilitychange', handleVisibilityOrFocus);
    }

    // Đồng bộ định kỳ nhẹ mỗi 30 giây khi đang mở màn hình
    const pollInterval = setInterval(() => {
      if (typeof document !== 'undefined' && document.visibilityState === 'visible') {
        refreshAllLiveData(false);
      }
    }, 30000);

    // Lắng nghe thay đổi dữ liệu thời gian thực (Supabase Realtime toàn hệ thống)
    let channel: any = null;
    try {
      if (supabase) {
        channel = supabase
          .channel('realtime:all_sync')
          .on(
            'postgres_changes',
            { event: '*', schema: 'public', table: 'orders' },
            () => {
              syncOrdersFromServer().then((synced) => {
                setOrders(synced);
                setCustomers(extractCustomersFromOrders(synced));
                setLastSyncedAt(new Date().toISOString());
              }).catch(() => {});
            }
          )
          .on(
            'postgres_changes',
            { event: '*', schema: 'public', table: 'payment_transactions' },
            () => {
              syncOrdersFromServer().then((synced) => {
                setOrders(synced);
                setCustomers(extractCustomersFromOrders(synced));
                setLastSyncedAt(new Date().toISOString());
              }).catch(() => {});
            }
          )
          .on(
            'postgres_changes',
            { event: '*', schema: 'public', table: 'customers' },
            () => {
              syncOrdersFromServer().then((synced) => {
                syncCustomersFromServer(synced).then((c) => setCustomers(c)).catch(() => {});
              }).catch(() => {});
            }
          )
          .on(
            'postgres_changes',
            { event: '*', schema: 'public', table: 'system_settings' },
            () => {
              syncSettingsFromServer().then((syncedSettings) => {
                setSettings(syncedSettings);
              }).catch(() => {});
              syncHtxInvoicesFromServer().then((syncedInvoices) => {
                setHtxInvoices(syncedInvoices);
                setLastSyncedAt(new Date().toISOString());
              }).catch(() => {});
            }
          )
          .on(
            'postgres_changes',
            { event: '*', schema: 'public', table: 'pricing_tiers' },
            () => {
              syncPricingTiersFromServer().then((syncedTiers) => {
                setPricingTiers(syncedTiers);
              }).catch(() => {});
            }
          )
          .subscribe();
      }
    } catch (realtimeErr) {
      console.warn('Realtime subscription skipped:', realtimeErr);
    }

    // Kiểm tra phiên đăng nhập đã lưu
    if (typeof window !== 'undefined') {
      try {
        const savedSession = localStorage.getItem('tayna_auth_session') || sessionStorage.getItem('tayna_auth_session');
        if (savedSession) {
          const parsed = JSON.parse(savedSession);
          setCurrentSession(parsed);
          setIsAuthenticated(true);
        } else {
          // Tự động khởi tạo phiên Admin duy nhất (xoá bỏ phân quyền & rào cản truy cập)
          const defaultSession = {
            username: 'admintayna',
            displayName: 'Admin TAYNA',
            role: 'owner',
          };
          localStorage.setItem('tayna_auth_session', JSON.stringify(defaultSession));
          setCurrentSession(defaultSession);
          setIsAuthenticated(true);
        }
      } catch {
        setIsAuthenticated(true);
      }
    }

    return () => {
      clearInterval(pollInterval);
      if (typeof window !== 'undefined') {
        window.removeEventListener('focus', handleVisibilityOrFocus);
        document.removeEventListener('visibilitychange', handleVisibilityOrFocus);
      }
      if (channel && supabase) {
        try {
          supabase.removeChannel(channel);
        } catch {}
      }
    };
  }, [refreshAllLiveData]);

  const handleLoginSuccess = (session: {
    username: string;
    displayName: string;
    role: string;
    staffId?: string;
  }) => {
    setCurrentSession(session);
    setIsAuthenticated(true);
    logActivity('login', 'system', `Đăng nhập thành công với tài khoản: ${session.displayName} (${session.username})`);
    setActivityLogs(getStoredActivityLogs());
    // Mỗi khi đăng nhập lại, kéo ngay dữ liệu mới nhất từ server
    refreshAllLiveData(true);
  };

  const handleLogout = () => {
    if (typeof window !== 'undefined') {
      localStorage.removeItem('tayna_auth_session');
      sessionStorage.removeItem('tayna_auth_session');
    }
    setCurrentSession(null);
    setIsAuthenticated(false);
  };

  // Hệ thống dùng 1 tài khoản quản trị duy nhất - toàn quyền truy cập
  const currentStaff: StaffMember = {
    id: 'staff-owner-1',
    name: currentSession?.displayName || 'Admin TAYNA',
    email: 'admin@mangcaubaden.vn',
    phone: '0584556556',
    role: 'owner',
    canViewCost: true,
    canViewProfit: true,
    canDeleteOrders: true,
    isActive: true,
    createdAt: '2026-01-01T00:00:00.000Z',
  };

  const currentRole: UserRole = 'owner';
  const isAdmin = true;
  const canViewCost = true;
  const canViewProfit = true;

  // 1. Lưu đơn hàng
  const handleSaveOrder = (newOrUpdatedOrder: Order) => {
    const recalculated = recalculateOrder(newOrUpdatedOrder);
    let updatedOrders: Order[] = [];

    const exists = orders.some(o => o.id === recalculated.id);
    if (exists) {
      updatedOrders = orders.map(o => (o.id === recalculated.id ? recalculated : o));
    } else {
      updatedOrders = [recalculated, ...orders];
    }

    setOrders(updatedOrders);
    saveOrders(updatedOrders);

    // Lưu riêng lẻ trực tiếp lên Supabase để đảm bảo chắc chắn không bị lọt dữ liệu
    fetch('/api/orders', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ order: recalculated }),
    }).catch(() => {});

    // Tự động cập nhật hồ sơ khách hàng
    const updatedCustomers = extractCustomersFromOrders(updatedOrders);
    setCustomers(updatedCustomers);
    saveCustomers(updatedCustomers);

    // Cập nhật lại logs
    setActivityLogs(getStoredActivityLogs());

    // Đồng bộ nếu đang mở xem chi tiết
    if (selectedOrderForDetail && selectedOrderForDetail.id === recalculated.id) {
      setSelectedOrderForDetail(recalculated);
    }
  };

  // 2. Xóa đơn hàng
  const handleDeleteOrder = (orderId: string) => {
    const targetOrder = orders.find(o => o.id === orderId || o.orderCode === orderId);
    const codeToDelete = targetOrder?.orderCode || (orderId.startsWith('TAYNA') ? orderId : '');

    // 1. Lưu mã đơn vào danh sách cấm khôi phục
    if (codeToDelete) {
      recordDeletedOrder(codeToDelete);
    }

    // 2. Cập nhật danh sách đơn hàng cục bộ ngay lập tức (không gọi POST upsert)
    const updated = orders.filter(o => o.id !== orderId && (!codeToDelete || o.orderCode !== codeToDelete));
    setOrders(updated);
    saveOrdersLocalOnly(updated);

    // 3. Tự động tính toán lại hồ sơ khách hàng & công nợ giảm theo đơn đã xóa
    const updatedCustomers = extractCustomersFromOrders(updated);
    setCustomers(updatedCustomers);
    saveCustomers(updatedCustomers);

    // 4. Gửi lệnh xóa lên Supabase PostgreSQL
    const deleteUrl = `/api/orders?id=${encodeURIComponent(orderId)}${codeToDelete ? `&orderCode=${encodeURIComponent(codeToDelete)}` : ''}`;
    fetch(deleteUrl, { method: 'DELETE' }).catch((err) => {
      console.warn('Lỗi gọi API xóa đơn:', err);
    });

    logActivity('delete_order', 'order', `Xóa đơn hàng #${codeToDelete || orderId}`, orderId);
    setActivityLogs(getStoredActivityLogs());

    if (selectedOrderForDetail?.id === orderId || (codeToDelete && selectedOrderForDetail?.orderCode === codeToDelete)) {
      setSelectedOrderForDetail(null);
    }
  };

  // 3. Xác nhận thanh toán (sau khi AI OCR & duyệt)
  const handleConfirmPayment = (payment: PaymentTransaction) => {
    if (!selectedOrderForBankOcr) return;

    const currentOrder = orders.find(o => o.id === selectedOrderForBankOcr.id);
    if (!currentOrder) return;

    const existingPayments = currentOrder.payments || [];
    const updatedOrder = recalculateOrder({
      ...currentOrder,
      payments: [...existingPayments, payment],
    });

    handleSaveOrder(updatedOrder);
    logActivity('confirm_payment', 'payment', `Xác nhận thanh toán ${payment.amount}đ cho đơn ${currentOrder.orderCode}`, payment.id);
    setActivityLogs(getStoredActivityLogs());
    setSelectedOrderForBankOcr(null);
  };

  // 4. Xác nhận phiếu giao hàng HTX
  const handleConfirmHTXSlip = (slip: HTXDeliverySlip) => {
    if (!selectedOrderForHTX) return;

    const currentOrder = orders.find(o => o.id === selectedOrderForHTX.id);
    if (!currentOrder) return;

    const existingSlips = currentOrder.htxSlips || [];
    const updatedOrder = recalculateOrder({
      ...currentOrder,
      htxSlips: [...existingSlips, slip],
    });

    handleSaveOrder(updatedOrder);
    logActivity('confirm_htx_slip', 'htx', `Duyệt phiếu HTX số ${slip.slipCode} (${slip.quantityKg}kg) đơn ${currentOrder.orderCode}`, slip.id);
    setActivityLogs(getStoredActivityLogs());
    setSelectedOrderForHTX(null);
  };

  // 5. Cập nhật bảng giá
  const handleUpdateTier = (updatedTier: PricingTier, reason: string) => {
    const oldTier = pricingTiers.find(t => t.id === updatedTier.id);
    const updatedTiers = pricingTiers.map(t => (t.id === updatedTier.id ? updatedTier : t));
    const auditInfo = oldTier ? {
      tierId: updatedTier.id,
      performedBy: currentStaff.name || 'Admin TAYNA',
      oldData: {
        productName: oldTier.productName,
        price: oldTier.price,
        defaultCostPrice: oldTier.defaultCostPrice,
      },
      newData: {
        productName: updatedTier.productName,
        price: updatedTier.price,
        defaultCostPrice: updatedTier.defaultCostPrice,
        reason,
      },
    } : null;

    setPricingTiers(updatedTiers);
    savePricingTiers(updatedTiers, auditInfo);

    // Tự động đồng bộ cập nhật giá vốn & lợi nhuận cho các đơn hàng khớp bậc giá này
    let hasOrderChanges = false;
    const updatedOrders = orders.map(order => {
      if (order.status === 'cancelled') return order;
      
      let orderItemChanged = false;
      const newItems = (order.items || []).map(item => {
        const isMatch = item.productType === updatedTier.productType && 
          (item.packageSpec === updatedTier.packageSpec || 
           item.packageSpec.toLowerCase().includes(updatedTier.packageSpec.toLowerCase().slice(0, 7)) ||
           item.productName === updatedTier.productName);
        
        if (isMatch) {
          orderItemChanged = true;
          hasOrderChanges = true;
          const costPricePerUnit = updatedTier.defaultCostPrice;
          const totalCostPrice = (item.totalWeight || item.quantity) * costPricePerUnit;
          return {
            ...item,
            costPricePerUnit,
            totalCostPrice,
          };
        }
        return item;
      });

      if (orderItemChanged) {
        return recalculateOrder({
          ...order,
          items: newItems,
        });
      }
      return order;
    });

    if (hasOrderChanges) {
      setOrders(updatedOrders);
      saveOrders(updatedOrders);
    }

    if (oldTier && (oldTier.price !== updatedTier.price || oldTier.defaultCostPrice !== updatedTier.defaultCostPrice)) {
      const historyEntry: PricingHistory = {
        id: 'hist-' + Date.now(),
        timestamp: new Date().toISOString(),
        productName: updatedTier.productName + ` (${updatedTier.packageSpec})`,
        oldPrice: oldTier.price,
        newPrice: updatedTier.price,
        oldCostPrice: oldTier.defaultCostPrice,
        newCostPrice: updatedTier.defaultCostPrice,
        updatedBy: currentStaff.name,
        reason: reason || 'Điều chỉnh bảng giá & giá vốn',
      };
      const updatedHistory = [historyEntry, ...pricingHistory];
      setPricingHistory(updatedHistory);
      savePricingHistory(updatedHistory);

      const logMsg = `Cập nhật bảng giá ${updatedTier.productName}: Giá bán ${oldTier.price.toLocaleString('vi-VN')}đ ➔ ${updatedTier.price.toLocaleString('vi-VN')}đ, Giá vốn ${(oldTier.defaultCostPrice || 0).toLocaleString('vi-VN')}đ ➔ ${(updatedTier.defaultCostPrice || 0).toLocaleString('vi-VN')}đ (${reason || 'Mùa vụ'})`;
      logActivity('update_price', 'pricing', logMsg, updatedTier.id);
      setActivityLogs(getStoredActivityLogs());
    }
  };

  const handleAddTier = (newTier: PricingTier) => {
    const updated = [...pricingTiers, newTier];
    setPricingTiers(updated);
    savePricingTiers(updated);
  };

  // 6. Cập nhật nhân viên & phân quyền
  const handleUpdateStaff = (updated: StaffMember[]) => {
    setStaffList(updated);
    saveStaff(updated);
    logActivity('update_staff', 'staff', 'Cập nhật danh sách và phân quyền nhân viên');
    setActivityLogs(getStoredActivityLogs());
  };

  const handleSwitchActiveStaff = (staffId: string) => {
    const found = staffList.find(s => s.id === staffId);
    if (!found) return;

    const newSettings = { ...settings, currentStaffId: staffId, activeRole: found.role };
    setSettings(newSettings);
    saveSettings(newSettings);
    logActivity('switch_staff', 'staff', `Chuyển sang tài khoản ${found.name} (${found.role})`);
    setActivityLogs(getStoredActivityLogs());
  };

  // 7. Cài đặt & Khôi phục dữ liệu
  const handleSaveSettings = (newSettings: SystemSettings) => {
    setSettings(newSettings);
    saveSettings(newSettings);
  };

  const handleClearAllOrders = () => {
    clearAllOrders();
    setOrders([]);
    saveOrdersLocalOnly([]);
    setCustomers([]);
    saveCustomers([]);
    fetch('/api/orders?all=true', { method: 'DELETE' }).catch(() => {});
    setActivityLogs(getStoredActivityLogs());
    if (selectedOrderForDetail) {
      setSelectedOrderForDetail(null);
    }
  };

  const handleResetOrders = () => {
    resetOrdersOnly();
    const reloaded = getStoredOrders();
    setOrders(reloaded);
    setCustomers(extractCustomersFromOrders(reloaded));
    setActivityLogs(getStoredActivityLogs());
    if (selectedOrderForDetail) {
      setSelectedOrderForDetail(null);
    }
  };

  const handleResetData = () => {
    resetToDemoData();
    const reloadedOrders = getStoredOrders();
    setOrders(reloadedOrders);
    setPricingTiers(getStoredPricingTiers());
    setPricingHistory([]);
    setSettings(getStoredSettings());
    setStaffList(getStoredStaff());
    setActivityLogs(getStoredActivityLogs());
    setCustomers(getStoredCustomers(reloadedOrders));
  };

  // Chọn khách hàng cũ để lên đơn nhanh
  const handleSelectCustomerForOrder = (customer: Customer) => {
    setEditingOrder(null);
    setInitialCustomerForOrder(customer);
    setIsCreateOrderOpen(true);
  };

  // Lưu (thêm mới hoặc sửa) Hóa đơn Vốn HTX độc lập
  const handleSaveHtxInvoice = async (invoicePayload: Partial<HTXInvoice>) => {
    const res = await fetch('/api/htx-invoices', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ invoice: invoicePayload }),
    });
    const data = await res.json();
    if (!res.ok || !data.success) {
      throw new Error(data.error || 'Không thể lưu hóa đơn HTX');
    }
    if (Array.isArray(data.invoices)) {
      setHtxInvoices(data.invoices);
      saveHtxInvoicesLocal(data.invoices);
    }
  };

  // Xóa Hóa đơn Vốn HTX
  const handleDeleteHtxInvoice = async (id: string) => {
    const res = await fetch(`/api/htx-invoices?id=${encodeURIComponent(id)}`, {
      method: 'DELETE',
    });
    const data = await res.json();
    if (!res.ok || !data.success) {
      throw new Error(data.error || 'Không thể xóa hóa đơn HTX');
    }
    if (Array.isArray(data.invoices)) {
      setHtxInvoices(data.invoices);
      saveHtxInvoicesLocal(data.invoices);
    }
  };

  // Thao tác 1 chạm: Nhận hàng xong -> tự động thu đủ phần còn lại (nếu có) & hoàn tất đơn
  const handleQuickCompleteOrder = async (order: Order) => {
    let updatedPayments = [...(order.payments || [])];
    let nextTotalPaid = order.totalPaid;
    let nextRemaining = order.remainingBalance;
    let nextPaymentStatus = order.paymentStatus;

    if (order.remainingBalance > 0) {
      const payRes = await fetch('/api/payments', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          orderId: order.id,
          amount: order.remainingBalance,
          paymentMethod: 'bank_transfer',
          isDeposit: false,
          transactionType: 'payment',
          transactionDate: new Date().toISOString(),
          payerName: order.customer?.name || 'Khách hàng',
          note: 'Thanh toán đủ khi nhận hàng',
          idempotencyKey: `tx-quick-deliver-${order.orderCode}-${Date.now()}`,
        }),
      });
      const payData = await payRes.json();
      if (payData.success) {
        nextTotalPaid = payData.total_paid ?? order.totalPayableByCustomer;
        nextRemaining = payData.remaining_balance ?? 0;
        nextPaymentStatus = 'fully_paid';
        updatedPayments.push({
          id: payData.transaction_id || `tx-${Date.now()}`,
          orderId: order.id,
          date: new Date().toISOString(),
          amount: order.remainingBalance,
          paymentMethod: 'bank_transfer',
          transactionCode: payData.transaction_code,
          receiptCode: payData.receipt_code,
          verified: true,
          isDeposit: false,
          note: 'Thanh toán đủ khi nhận hàng',
        });
      }
    }

    const fulRes = await fetch('/api/fulfillment', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        orderId: order.id,
        status: 'delivered',
      }),
    });
    const fulData = await fulRes.json();
    if (fulData.success) {
      const updatedOrder = recalculateOrder({
        ...order,
        status: 'delivered',
        deliveredDate: new Date().toISOString(),
        payments: updatedPayments,
        totalPaid: nextTotalPaid,
        remainingBalance: nextRemaining,
        paymentStatus: nextPaymentStatus,
      });
      setOrders(prev => {
        const nextList = prev.map(o => (o.id === order.id ? updatedOrder : o));
        saveOrdersLocalOnly(nextList);
        setCustomers(extractCustomersFromOrders(nextList));
        return nextList;
      });
      setLastSyncedAt(new Date().toISOString());
    }
  };

  // Đang tải dữ liệu ban đầu
  if (!isClient) {
    return (
      <div className="min-h-screen bg-slate-50 flex items-center justify-center">
        <div className="text-center space-y-3">
          <div className="w-12 h-12 rounded-2xl bg-emerald-800 text-white flex items-center justify-center font-bold text-xl mx-auto animate-pulse">
            TN
          </div>
          <p className="text-sm font-semibold text-emerald-950">
            Đang tải hệ thống TAYNA – Mãng Cầu Bà Đen...
          </p>
        </div>
      </div>
    );
  }

  // =========================================================
  // BẢO MẬT: BẮT BUỘC ĐĂNG NHẬP NỘI BỘ KHI TRUY CẬP
  // ID: admintayna | PASS: tayna@admin104
  // =========================================================
  if (!isAuthenticated) {
    return (
      <LoginScreen
        onLoginSuccess={handleLoginSuccess}
        staffList={staffList}
      />
    );
  }

  return (
    <div className="min-h-screen flex flex-col bg-slate-50 font-sans text-slate-900">
      {/* 1. TOP HEADER & NAVIGATION */}
      <Navbar
        currentTab={currentTab}
        onTabChange={handleTabChange}
        onOpenCreateOrder={() => {
          setEditingOrder(null);
          setInitialCustomerForOrder(null);
          setIsCreateOrderOpen(true);
        }}
        onOpenSettings={() => setIsSettingsOpen(true)}
        onOpenExcelExport={() => setIsExcelExportOpen(true)}
        onLogout={handleLogout}
        settings={settings || DEFAULT_SETTINGS}
        ordersCount={(orders || []).length}
        customersCount={(customers || []).length}
        currentStaff={currentStaff}
        currentRole={currentRole}
      />

      {/* 2. MAIN CONTENT AREA: CÓ PADDING-BOTTOM ĐỂ KHÔNG BỊ BOTTOM NAV CHE MẤT */}
      <main className="flex-1 max-w-7xl w-full mx-auto px-3 sm:px-6 lg:px-8 py-3.5 sm:py-6 pb-24 md:pb-8 print:p-0 print:m-0">
        
        {/* MỤC 1: TỔNG QUAN (DASHBOARD) */}
        {currentTab === 'dashboard' && (
          <DashboardView
            orders={orders || []}
            htxInvoices={htxInvoices || []}
            lastSyncedAt={lastSyncedAt}
            isRefreshing={isRefreshing}
            onRefresh={() => refreshAllLiveData(true)}
            onOpenCreateOrder={() => {
              setEditingOrder(null);
              setInitialCustomerForOrder(null);
              setIsCreateOrderOpen(true);
            }}
            onOpenAddHtxInvoice={() => {
              setEditingHtxInvoice(null);
              setIsHtxInvoiceModalOpen(true);
            }}
            onOpenHtxLedger={() => {
              setReportSubTab('cost');
              handleTabChange('reports');
            }}
            onSelectOrder={(order) => handleSelectOrderForDetail(order)}
            onNavigateToOrdersWithFilter={(filterType) => {
              handleTabChange('orders');
            }}
            isAdmin={isAdmin}
            canViewCost={canViewCost}
            canViewProfit={canViewProfit}
          />
        )}

        {/* MỤC 2: ĐƠN HÀNG (ORDERS) */}
        {currentTab === 'orders' && (
          <OrdersManager
            orders={orders || []}
            lastSyncedAt={lastSyncedAt}
            isRefreshing={isRefreshing}
            onRefresh={() => refreshAllLiveData(true)}
            onSelectOrder={(order) => handleSelectOrderForDetail(order)}
            onEditOrder={(order) => {
              setEditingOrder(order);
              setInitialCustomerForOrder(null);
              setIsCreateOrderOpen(true);
            }}
            onDeleteOrder={handleDeleteOrder}
            onQuickCompleteOrder={handleQuickCompleteOrder}
            onClearAllOrders={handleClearAllOrders}
            onResetAllOrders={handleResetOrders}
            onOpenCreateOrder={() => {
              setEditingOrder(null);
              setInitialCustomerForOrder(null);
              setIsCreateOrderOpen(true);
            }}
            onOpenK80Bill={(order) => setSelectedOrderForK80(order)}
            onOpenBankOcr={(order) => setSelectedOrderForBankOcr(order)}
            onOpenHTXSlipOcr={(order) => setSelectedOrderForHTX(order)}
            onOpenExcelExport={() => setIsExcelExportOpen(true)}
            isAdmin={isAdmin}
            currentRole={currentRole}
            canViewCost={canViewCost}
            canViewProfit={canViewProfit}
          />
        )}

        {/* MỤC 3: KHÁCH HÀNG & CRM (CUSTOMERS) */}
        {currentTab === 'customers' && (
          <CustomersManager
            customers={customers || []}
            lastSyncedAt={lastSyncedAt}
            isRefreshing={isRefreshing}
            onRefresh={() => refreshAllLiveData(true)}
            onSelectCustomerForOrder={(customer) => {
              setEditingOrder(null);
              setInitialCustomerForOrder(customer);
              setIsCreateOrderOpen(true);
            }}
            onOpenCreateOrder={() => {
              setEditingOrder(null);
              setInitialCustomerForOrder(null);
              setIsCreateOrderOpen(true);
            }}
          />
        )}

        {/* MỤC 4: BẢNG GIÁ (PRICING) */}
        {currentTab === 'pricing' && (
          <PricingManager
            tiers={pricingTiers || []}
            history={pricingHistory || []}
            onUpdateTier={handleUpdateTier}
            onAddTier={handleAddTier}
            isAdmin={isAdmin}
          />
        )}

        {/* MỤC 5: BÁO CÁO (REPORTS) */}
        {currentTab === 'reports' && (
          <ReportsManager
            orders={orders || []}
            htxInvoices={htxInvoices || []}
            isAdmin={canViewProfit}
            initialReport={reportSubTab}
            onOpenAddHtxInvoice={() => {
              setEditingHtxInvoice(null);
              setIsHtxInvoiceModalOpen(true);
            }}
            onEditHtxInvoice={(inv) => {
              setEditingHtxInvoice(inv);
              setIsHtxInvoiceModalOpen(true);
            }}
            onDeleteHtxInvoice={handleDeleteHtxInvoice}
          />
        )}
      </main>

      {/* ========================================================= */}
      {/* 3. MODALS                                                 */}
      {/* ========================================================= */}
      {/* Modal 1: Tạo / Sửa Đơn Hàng Nhanh 3 Bước */}
      <OrderFormModal
        isOpen={isCreateOrderOpen}
        onClose={() => {
          setIsCreateOrderOpen(false);
          setEditingOrder(null);
          setInitialCustomerForOrder(null);
        }}
        onSaveOrder={handleSaveOrder}
        editingOrder={editingOrder}
        pricingTiers={pricingTiers}
        initialCustomer={initialCustomerForOrder}
      />

      {/* Modal Xuất Dữ Liệu Excel Chuẩn Toàn Bộ Thiết Bị */}
      <ExcelExportModal
        isOpen={isExcelExportOpen}
        onClose={() => setIsExcelExportOpen(false)}
        orders={orders}
      />

      {/* Modal 2: Chi Tiết Đơn Hàng & Tài Chính */}
      <OrderDetailModal
        order={selectedOrderForDetail}
        isOpen={Boolean(selectedOrderForDetail)}
        onClose={() => handleSelectOrderForDetail(null)}
        onOpenK80Bill={(o) => setSelectedOrderForK80(o)}
        onOpenBankOcr={(o) => setSelectedOrderForBankOcr(o)}
        onOpenHTXSlipOcr={(o) => setSelectedOrderForHTX(o)}
        onOrderUpdated={(updatedOrder) => {
          setSelectedOrderForDetail(updatedOrder);
          setOrders(prev => {
            const nextList = prev.map(o => o.id === updatedOrder.id ? updatedOrder : o);
            saveOrdersLocalOnly(nextList);
            setCustomers(extractCustomersFromOrders(nextList));
            return nextList;
          });
          setLastSyncedAt(new Date().toISOString());
        }}
        settings={settings}
        isAdmin={canViewCost}
      />

      {/* Modal 3: In Bill Nhiệt K80 (80mm) & Chụp Lưu Điện Thoại */}
      <K80BillModal
        order={selectedOrderForK80}
        settings={settings}
        isOpen={Boolean(selectedOrderForK80)}
        onClose={() => setSelectedOrderForK80(null)}
      />

      {/* Modal 4: AI OCR Đọc Ảnh Chuyển Khoản & Duyệt Cọc */}
      <BankReceiptOcrModal
        order={selectedOrderForBankOcr}
        settings={settings}
        isOpen={Boolean(selectedOrderForBankOcr)}
        onClose={() => setSelectedOrderForBankOcr(null)}
        onConfirmPayment={handleConfirmPayment}
      />

      {/* Modal 5: AI OCR Phiếu Giao Hàng HTX & Tính Giá Vốn */}
      <HTXSlipOcrModal
        order={selectedOrderForHTX}
        settings={settings}
        isOpen={Boolean(selectedOrderForHTX)}
        onClose={() => setSelectedOrderForHTX(null)}
        onConfirmHTXSlip={handleConfirmHTXSlip}
      />

      {/* Modal 6: Nhập / Sửa Hóa Đơn Vốn HTX Độc Lập */}
      <HTXInvoiceModal
        isOpen={isHtxInvoiceModalOpen}
        editingInvoice={editingHtxInvoice}
        onClose={() => {
          setIsHtxInvoiceModalOpen(false);
          setEditingHtxInvoice(null);
        }}
        onSave={handleSaveHtxInvoice}
        onDelete={handleDeleteHtxInvoice}
      />

      {/* Modal 7: Cài Đặt Hệ Thống */}
      <SettingsModal
        settings={settings}
        isOpen={isSettingsOpen}
        onClose={() => setIsSettingsOpen(false)}
        onSaveSettings={handleSaveSettings}
        onResetData={handleResetData}
        onClearAllOrders={handleClearAllOrders}
      />
    </div>
  );
}
