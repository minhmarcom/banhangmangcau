'use client';

import React, { useState, useEffect } from 'react';
import { 
  Order, 
  PricingTier, 
  PricingHistory, 
  SystemSettings, 
  PaymentTransaction, 
  HTXDeliverySlip,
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
  recalculateOrder
} from '@/lib/storage';

import { Navbar } from '@/components/Navbar';
import { DashboardView } from '@/components/DashboardView';
import { OrdersManager } from '@/components/OrdersManager';
import { PricingManager } from '@/components/PricingManager';
import { ReportsManager } from '@/components/ReportsManager';
import { DocumentVault } from '@/components/DocumentVault';
import { MoreView } from '@/components/MoreView';

import { OrderFormModal } from '@/components/OrderFormModal';
import { OrderDetailModal } from '@/components/OrderDetailModal';
import { K80BillModal } from '@/components/K80BillModal';
import { BankReceiptOcrModal } from '@/components/BankReceiptOcrModal';
import { HTXSlipOcrModal } from '@/components/HTXSlipOcrModal';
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
  const [settings, setSettings] = useState<SystemSettings>(getStoredSettings());
  const [staffList, setStaffList] = useState<StaffMember[]>([]);
  const [activityLogs, setActivityLogs] = useState<ActivityLog[]>([]);
  const [customers, setCustomers] = useState<Customer[]>([]);

  // Modals state
  const [isCreateOrderOpen, setIsCreateOrderOpen] = useState(false);
  const [isExcelExportOpen, setIsExcelExportOpen] = useState(false);
  const [editingOrder, setEditingOrder] = useState<Order | null>(null);
  const [initialCustomerForOrder, setInitialCustomerForOrder] = useState<Customer | null>(null);
  
  const [selectedOrderForDetail, setSelectedOrderForDetail] = useState<Order | null>(null);
  const [selectedOrderForK80, setSelectedOrderForK80] = useState<Order | null>(null);
  const [selectedOrderForBankOcr, setSelectedOrderForBankOcr] = useState<Order | null>(null);
  const [selectedOrderForHTX, setSelectedOrderForHTX] = useState<Order | null>(null);
  const [isSettingsOpen, setIsSettingsOpen] = useState(false);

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

    // Kiểm tra phiên đăng nhập đã lưu
    if (typeof window !== 'undefined') {
      const savedSession = localStorage.getItem('tayna_auth_session') || sessionStorage.getItem('tayna_auth_session');
      if (savedSession) {
        try {
          const parsed = JSON.parse(savedSession);
          setCurrentSession(parsed);
          setIsAuthenticated(true);
        } catch {
          setIsAuthenticated(false);
        }
      } else {
        setIsAuthenticated(false);
      }
    }
  }, []);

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
  };

  const handleLogout = () => {
    if (typeof window !== 'undefined') {
      localStorage.removeItem('tayna_auth_session');
      sessionStorage.removeItem('tayna_auth_session');
    }
    setCurrentSession(null);
    setIsAuthenticated(false);
  };

  // Xác định thông tin nhân viên & phân quyền bảo mật hiện tại
  const currentStaff = (currentSession?.staffId ? staffList.find(s => s.id === currentSession.staffId) : null) || 
    staffList.find(s => s.id === settings.currentStaffId) || staffList[0] || {
    id: 'staff-owner-1',
    name: currentSession?.displayName || 'Admin TAYNA',
    role: (currentSession?.role as UserRole) || 'owner',
    canViewCost: true,
    canViewProfit: true,
    canDeleteOrders: true,
    isActive: true,
  };

  const currentRole: UserRole = (currentSession?.role as UserRole) || currentStaff.role || 'owner';
  const isAdmin = currentRole === 'owner' || currentRole === 'manager';
  const canViewCost = currentStaff.canViewCost ?? (currentRole === 'owner' || currentRole === 'manager' || currentRole === 'accountant');
  const canViewProfit = currentStaff.canViewProfit ?? (currentRole === 'owner' || currentRole === 'manager' || currentRole === 'accountant');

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
    const targetOrder = orders.find(o => o.id === orderId);
    const updated = orders.filter(o => o.id !== orderId);
    setOrders(updated);
    saveOrders(updated);

    logActivity('delete_order', 'order', `Xóa đơn hàng #${targetOrder?.orderCode || orderId}`, orderId);
    setActivityLogs(getStoredActivityLogs());

    if (selectedOrderForDetail?.id === orderId) {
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
    setPricingTiers(updatedTiers);
    savePricingTiers(updatedTiers);

    if (oldTier && oldTier.price !== updatedTier.price) {
      const historyEntry: PricingHistory = {
        id: 'hist-' + Date.now(),
        timestamp: new Date().toISOString(),
        productName: updatedTier.productName + ` (${updatedTier.packageSpec})`,
        oldPrice: oldTier.price,
        newPrice: updatedTier.price,
        updatedBy: currentStaff.name,
        reason: reason || 'Điều chỉnh giá bán',
      };
      const updatedHistory = [historyEntry, ...pricingHistory];
      setPricingHistory(updatedHistory);
      savePricingHistory(updatedHistory);

      logActivity('update_price', 'pricing', `Điều chỉnh giá ${updatedTier.productName} từ ${oldTier.price}đ -> ${updatedTier.price}đ: ${reason}`, updatedTier.id);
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
    setCustomers([]);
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
        onTabChange={setCurrentTab}
        onOpenCreateOrder={() => {
          setEditingOrder(null);
          setInitialCustomerForOrder(null);
          setIsCreateOrderOpen(true);
        }}
        onOpenSettings={() => setIsSettingsOpen(true)}
        onOpenExcelExport={() => setIsExcelExportOpen(true)}
        onLogout={handleLogout}
        settings={settings}
        ordersCount={orders.length}
        currentStaff={currentStaff}
        currentRole={currentRole}
      />

      {/* 2. MAIN CONTENT AREA: CÓ PADDING-BOTTOM ĐỂ KHÔNG BỊ BOTTOM NAV CHE MẤT */}
      <main className="flex-1 max-w-7xl w-full mx-auto px-3 sm:px-6 lg:px-8 py-3.5 sm:py-6 pb-24 md:pb-8 print:p-0 print:m-0">
        
        {/* MỤC 1: TỔNG QUAN (DASHBOARD) */}
        {currentTab === 'dashboard' && (
          <DashboardView
            orders={orders}
            onOpenCreateOrder={() => {
              setEditingOrder(null);
              setInitialCustomerForOrder(null);
              setIsCreateOrderOpen(true);
            }}
            onSelectOrder={(order) => setSelectedOrderForDetail(order)}
            onNavigateToOrdersWithFilter={(filterType) => {
              setCurrentTab('orders');
            }}
            isAdmin={isAdmin}
            canViewCost={canViewCost}
            canViewProfit={canViewProfit}
          />
        )}

        {/* MỤC 2: ĐƠN HÀNG (ORDERS) */}
        {currentTab === 'orders' && (
          <OrdersManager
            orders={orders}
            onSelectOrder={(order) => setSelectedOrderForDetail(order)}
            onEditOrder={(order) => {
              setEditingOrder(order);
              setInitialCustomerForOrder(null);
              setIsCreateOrderOpen(true);
            }}
            onDeleteOrder={handleDeleteOrder}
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

        {/* MỤC 3: BẢNG GIÁ (PRICING) */}
        {currentTab === 'pricing' && (
          <PricingManager
            tiers={pricingTiers}
            history={pricingHistory}
            onUpdateTier={handleUpdateTier}
            onAddTier={handleAddTier}
            isAdmin={isAdmin}
          />
        )}

        {/* MỤC 4: BÁO CÁO (REPORTS) */}
        {currentTab === 'reports' && (
          <ReportsManager
            orders={orders}
            isAdmin={canViewProfit}
          />
        )}

        {/* MỤC 5: KHÁC (MORE - CHỨNG TỪ, KHÁCH HÀNG, NHÂN VIÊN, CÀI ĐẶT, LỊCH SỬ) */}
        {currentTab === 'more' && (
          <MoreView
            orders={orders}
            customers={customers}
            staffList={staffList}
            activityLogs={activityLogs}
            settings={settings}
            currentRole={currentRole}
            currentStaffId={currentStaff.id}
            onUpdateStaff={handleUpdateStaff}
            onSwitchActiveStaff={handleSwitchActiveStaff}
            onSaveSettings={handleSaveSettings}
            onSelectCustomerForOrder={handleSelectCustomerForOrder}
            onOpenCreateOrder={() => {
              setEditingOrder(null);
              setInitialCustomerForOrder(null);
              setIsCreateOrderOpen(true);
            }}
            onResetData={handleResetData}
            onClearAllOrders={handleClearAllOrders}
          />
        )}
      </main>

      {/* FOOTER TINH GỌN (ẨN TRÊN MOBILE ĐỂ TRÁNH RỐI MẮT) */}
      <footer className="hidden md:block bg-white border-t border-gray-200 py-3 text-center text-[11px] text-gray-500 print:hidden">
        <div className="max-w-7xl mx-auto px-4 flex justify-between items-center">
          <div>
            <strong>TAYNA – Hệ Thống Nội Bộ</strong> • Đang đăng nhập: {currentStaff.name} ({currentRole.toUpperCase()})
          </div>
          <div className="flex items-center gap-3 text-gray-400">
            <span>Nông Sản Mãng Cầu Núi Bà Đen, Tây Ninh</span>
            <span>•</span>
            <button 
              onClick={handleLogout} 
              className="text-rose-600 hover:text-rose-800 font-semibold"
            >
              Đăng xuất
            </button>
          </div>
        </div>
      </footer>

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
        onClose={() => setSelectedOrderForDetail(null)}
        onOpenK80Bill={(o) => setSelectedOrderForK80(o)}
        onOpenBankOcr={(o) => setSelectedOrderForBankOcr(o)}
        onOpenHTXSlipOcr={(o) => setSelectedOrderForHTX(o)}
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

      {/* Modal 6: Cài Đặt Hệ Thống */}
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
