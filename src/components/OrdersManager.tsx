'use client';

import React, { useState, useMemo } from 'react';
import { Order, OrderStatus, PaymentStatus, UserRole } from '@/types';
import { formatCurrency, formatDate, getOrderStatusBadge, getPaymentStatusBadge, toVietnamDateKey } from '@/lib/utils';
import { SecurityPasswordModal } from '@/components/SecurityPasswordModal';
import { exportShippingManifestExcel } from '@/lib/excel';
import { 
  Search, 
  Printer, 
  Sparkles, 
  Edit, 
  Trash2, 
  Eye, 
  User, 
  Truck, 
  Plus, 
  Phone, 
  MapPin, 
  Calendar, 
  Layers, 
  AlertCircle, 
  RotateCcw, 
  Lock,
  FileSpreadsheet,
  ChevronLeft,
  ChevronRight,
  ShieldAlert,
  Coins,
  X,
  CreditCard,
  Check,
  RefreshCw
} from 'lucide-react';

interface OrdersManagerProps {
  orders: Order[];
  lastSyncedAt?: string;
  isRefreshing?: boolean;
  onRefresh?: () => void;
  onSelectOrder: (order: Order) => void;
  onEditOrder: (order: Order) => void;
  onDeleteOrder: (orderId: string) => void;
  onQuickCompleteOrder?: (order: Order) => Promise<void>;
  onClearAllOrders?: () => void;
  onResetAllOrders?: () => void;
  onOpenCreateOrder: () => void;
  onOpenK80Bill: (order: Order) => void;
  onOpenBankOcr: (order: Order) => void;
  onOpenHTXSlipOcr: (order: Order) => void;
  onOpenExcelExport?: () => void;
  isAdmin: boolean;
  currentRole?: UserRole | 'admin' | 'staff';
  canViewCost?: boolean;
  canViewProfit?: boolean;
}

const PAGE_SIZE = 15;

export const OrdersManager: React.FC<OrdersManagerProps> = ({
  orders,
  lastSyncedAt,
  isRefreshing = false,
  onRefresh,
  onSelectOrder,
  onEditOrder,
  onDeleteOrder,
  onQuickCompleteOrder,
  onClearAllOrders,
  onResetAllOrders,
  onOpenCreateOrder,
  onOpenK80Bill,
  onOpenBankOcr,
  onOpenHTXSlipOcr,
  onOpenExcelExport,
  isAdmin,
  currentRole = 'owner',
  canViewCost = true,
  canViewProfit = true,
}) => {
  const [searchTerm, setSearchTerm] = useState('');
  const [quickFilter, setQuickFilter] = useState<'all' | 'today' | 'awaiting_deposit' | 'to_deliver' | 'delivered' | 'debt'>('all');
  const [selectedStatus, setSelectedStatus] = useState<string>('all');
  const [currentPage, setCurrentPage] = useState<number>(1);
  const [completingOrderId, setCompletingOrderId] = useState<string | null>(null);

  const todayKey = toVietnamDateKey(new Date());

  // Đếm nhanh số lượng đơn theo quy trình 3 bước tinh gọn + đơn hôm nay
  const counts = useMemo(() => {
    const validOrders = orders.filter(o => o.status !== 'deleted');
    return {
      all: validOrders.length,
      today: validOrders.filter(o => toVietnamDateKey(o.createdAt) === todayKey).length,
      awaiting_deposit: validOrders.filter(o =>
        o.status === 'awaiting_deposit' || o.status === 'pending' || o.status === 'pending_confirmation'
      ).length,
      to_deliver: validOrders.filter(o =>
        ['deposited', 'confirmed', 'preparing', 'packing', 'awaiting_shipment', 'processing', 'shipping'].includes(o.status)
      ).length,
      delivered: validOrders.filter(o => o.status === 'delivered' || o.status === 'fully_paid').length,
      debt: validOrders.filter(o => o.remainingBalance > 0 && o.status !== 'cancelled').length,
    };
  }, [orders, todayKey]);

  // Modal Bảo mật mật khẩu
  const [securityModal, setSecurityModal] = useState<{
    isOpen: boolean;
    actionType: 'delete_single' | 'delete_all' | 'reset_all';
    targetOrder?: Order | null;
  }>({
    isOpen: false,
    actionType: 'delete_single',
    targetOrder: null,
  });

  const isOwner = currentRole === 'owner' || currentRole === 'admin';

  const handleConfirmSecurityAction = () => {
    if (securityModal.actionType === 'delete_single' && securityModal.targetOrder) {
      onDeleteOrder(securityModal.targetOrder.id);
    } else if (securityModal.actionType === 'delete_all') {
      onClearAllOrders?.();
    } else if (securityModal.actionType === 'reset_all') {
      onResetAllOrders?.();
    }
  };

  // Lọc tìm kiếm theo Tên khách, Số điện thoại, Mã đơn và sắp xếp MỚI NHẤT lên đầu
  const filteredOrders = useMemo(() => {
    return (orders || [])
      .filter((order) => {
        if (!order || order.status === 'deleted') return false;
        const term = (searchTerm || '').toLowerCase().trim();
        const matchSearch =
          !term ||
          (order.orderCode || '').toLowerCase().includes(term) ||
          (order.customer?.name || '').toLowerCase().includes(term) ||
          (order.customer?.phone || '').includes(term);

        if (!matchSearch) return false;

        // Lọc nhanh theo hôm nay & quy trình 3 bước tinh gọn
        if (quickFilter === 'today') {
          return toVietnamDateKey(order.createdAt) === todayKey;
        }
        if (quickFilter === 'awaiting_deposit') {
          return ['awaiting_deposit', 'pending', 'pending_confirmation'].includes(order.status);
        }
        if (quickFilter === 'to_deliver') {
          return ['deposited', 'confirmed', 'preparing', 'packing', 'awaiting_shipment', 'processing', 'shipping'].includes(order.status);
        }
        if (quickFilter === 'delivered') return order.status === 'delivered' || order.status === 'fully_paid';
        if (quickFilter === 'debt') return order.remainingBalance > 0 && order.status !== 'cancelled';

        // Lọc theo dropdown chi tiết nếu có
        if (selectedStatus !== 'all' && order.status !== selectedStatus) {
          return false;
        }

        return true;
      })
      .sort((a, b) => new Date(b.createdAt || 0).getTime() - new Date(a.createdAt || 0).getTime());
  }, [orders, searchTerm, quickFilter, selectedStatus, todayKey]);

  // Phân trang
  const totalPages = Math.ceil(filteredOrders.length / PAGE_SIZE) || 1;
  const paginatedOrders = useMemo(() => {
    const start = (currentPage - 1) * PAGE_SIZE;
    return filteredOrders.slice(start, start + PAGE_SIZE);
  }, [filteredOrders, currentPage]);

  const handleDeleteClick = (order: Order) => {
    setSecurityModal({
      isOpen: true,
      actionType: 'delete_single',
      targetOrder: order,
    });
  };

  return (
    <div className="space-y-4 pb-8 select-none">
      
      {/* ========================================================= */}
      {/* 1. THANH TÌM KIẾM & BỘ LỌC CHUẨN APP MOBILE NATIVE         */}
      {/* ========================================================= */}
      <div className="bg-white rounded-3xl p-4 sm:p-5 shadow-sm border border-slate-100 space-y-3.5">
        {/* Thanh trạng thái Real-time */}
        <div className="flex flex-wrap items-center justify-between gap-2 text-[11px]">
          <div className="flex items-center gap-2">
            <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-emerald-50 border border-emerald-200 font-bold text-emerald-800">
              <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-pulse" />
              Real-time • Mới nhất lên đầu
            </span>
            {lastSyncedAt && (
              <span className="text-slate-400">
                Cập nhật {new Date(lastSyncedAt).toLocaleTimeString('vi-VN', { hour: '2-digit', minute: '2-digit', second: '2-digit' })}
              </span>
            )}
          </div>
          {onRefresh && (
            <button
              type="button"
              onClick={onRefresh}
              disabled={isRefreshing}
              className="px-2.5 py-1 bg-slate-100 hover:bg-slate-200 text-slate-700 rounded-xl font-bold flex items-center gap-1 transition-all active:scale-95 disabled:opacity-50"
            >
              <RefreshCw className={`w-3 h-3 ${isRefreshing ? 'animate-spin text-emerald-700' : ''}`} />
              <span>Làm mới</span>
            </button>
          )}
        </div>
        
        {/* Hàng 1: Search box & Nút Tạo Đơn */}
        <div className="flex items-center gap-2.5">
          <div className="relative flex-1">
            <Search className="w-4 h-4 absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400" />
            <input
              type="text"
              placeholder="Tìm tên khách, số điện thoại, mã đơn..."
              value={searchTerm}
              onChange={(e) => {
                setSearchTerm(e.target.value);
                setCurrentPage(1);
              }}
              className="w-full pl-10 pr-9 py-2.5 bg-slate-50 border border-slate-200/80 rounded-2xl text-xs font-semibold text-slate-900 placeholder:text-slate-400 focus:bg-white focus:outline-none focus:ring-2 focus:ring-emerald-700/20 focus:border-emerald-700 transition-all"
            />
            {searchTerm && (
              <button
                onClick={() => setSearchTerm('')}
                className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 p-0.5"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            )}
          </div>

          <button
            onClick={onOpenCreateOrder}
            className="py-2.5 px-3.5 bg-emerald-800 hover:bg-emerald-900 active:scale-95 text-white rounded-2xl text-xs font-black flex items-center gap-1.5 shadow-md shadow-emerald-900/15 transition-all shrink-0"
          >
            <Plus className="w-4 h-4 stroke-[3]" />
            <span className="hidden sm:inline">Tạo Đơn Mới</span>
            <span className="sm:hidden">Tạo Đơn</span>
          </button>
        </div>

        {/* Hàng 2: Bộ lọc Hôm nay + quy trình 3 bước tinh gọn */}
        <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar py-0.5 text-xs">
          {[
            { id: 'today', label: `Hôm nay (${counts.today})` },
            { id: 'all', label: `Tất cả (${counts.all})` },
            { id: 'awaiting_deposit', label: `1. Chờ cọc (${counts.awaiting_deposit})` },
            { id: 'to_deliver', label: `2. Đã cọc • Chờ giao (${counts.to_deliver})` },
            { id: 'delivered', label: `3. Đã giao & TT (${counts.delivered})` },
            ...(counts.debt > 0 ? [{ id: 'debt', label: `Còn nợ (${counts.debt})` }] : []),
          ].map((tab) => (
            <button
              key={tab.id}
              onClick={() => {
                setQuickFilter(tab.id as any);
                setCurrentPage(1);
              }}
              className={`px-3 py-1.5 rounded-xl text-xs font-bold whitespace-nowrap transition-all ${
                quickFilter === tab.id
                  ? 'bg-slate-900 text-white shadow-sm'
                  : 'bg-slate-100/80 text-slate-600 hover:bg-slate-200 active:scale-95'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>
      </div>

      {/* ========================================================= */}
      {/* 2. DANH SÁCH ĐƠN HÀNG DẠNG CARDS CHUẨN APP GIAO VẬN        */}
      {/* ========================================================= */}
      <div className="space-y-3">
        {paginatedOrders.length === 0 ? (
          <div className="bg-white rounded-3xl p-10 border border-slate-100 shadow-sm text-center space-y-3">
            <div className="w-14 h-14 rounded-3xl bg-slate-50 text-slate-400 flex items-center justify-center mx-auto shadow-inner">
              <Search className="w-6 h-6 stroke-[1.8]" />
            </div>
            <div>
              <h3 className="text-sm font-bold text-slate-800">Không tìm thấy đơn hàng nào</h3>
              <p className="text-xs text-slate-400 mt-0.5">
                {orders.length === 0
                  ? 'Hệ thống đang ở trạng thái 0 đơn. Hãy tạo đơn đầu tiên!'
                  : 'Không có đơn nào khớp với bộ lọc bạn chọn.'}
              </p>
            </div>
            {orders.length === 0 && (
              <button
                onClick={onOpenCreateOrder}
                className="mt-2 py-2 px-4 bg-emerald-800 text-white rounded-2xl text-xs font-black shadow-md inline-flex items-center gap-1.5 active:scale-95 transition-all"
              >
                <Plus className="w-4 h-4 stroke-[3]" />
                <span>Tạo Đơn Hàng Đầu Tiên</span>
              </button>
            )}
          </div>
        ) : (
          paginatedOrders.map((order) => {
            const statusBadge = getOrderStatusBadge(order.status);
            const paymentBadge = getPaymentStatusBadge(order.paymentStatus);
            const hasDebt = order.remainingBalance > 0 && order.status !== 'cancelled';

            return (
              <div
                key={order.id}
                className="bg-white rounded-3xl border border-slate-100/90 shadow-sm hover:shadow-md transition-all p-4 space-y-3 overflow-hidden"
              >
                {/* Header Card: Tên khách + Mã đơn + Trạng thái */}
                <div className="flex items-start justify-between gap-2.5">
                  <div className="flex items-center gap-3">
                    {/* Initial Avatar */}
                    <div className="w-10 h-10 rounded-2xl bg-gradient-to-br from-emerald-800 to-teal-950 text-white flex items-center justify-center font-black text-sm shrink-0 shadow-sm">
                      {order.customer?.name ? order.customer.name.trim().charAt(0).toUpperCase() : 'K'}
                    </div>

                    <div>
                      <h3
                        onClick={() => onSelectOrder(order)}
                        className="font-black text-sm text-slate-900 cursor-pointer hover:text-emerald-800 transition-colors flex items-center gap-1.5"
                      >
                        <span>{order.customer?.name || 'Khách lẻ'}</span>
                        {toVietnamDateKey(order.createdAt) === todayKey && (
                          <span className="px-1.5 py-0.5 rounded bg-emerald-600 text-white text-[9px] font-black uppercase">
                            Hôm nay
                          </span>
                        )}
                      </h3>
                      <div className="flex items-center gap-2 mt-0.5">
                        <span className="font-mono text-[10px] font-bold text-slate-500 bg-slate-100 px-2 py-0.5 rounded-lg">
                          #{order.orderCode}
                        </span>
                        {order.customer?.phone && (
                          <a
                            href={`tel:${order.customer.phone}`}
                            className="inline-flex items-center gap-1 text-[11px] font-bold text-emerald-800 bg-emerald-50 px-2 py-0.5 rounded-lg border border-emerald-100 active:scale-95 transition-all"
                          >
                            <Phone className="w-3 h-3 text-emerald-700" />
                            <span>{order.customer.phone}</span>
                          </a>
                        )}
                      </div>
                    </div>
                  </div>

                  {/* Status Pills */}
                  <div className="flex flex-col items-end gap-1 shrink-0">
                    <span className={`px-2.5 py-0.5 rounded-full text-[10px] font-bold border flex items-center gap-1 ${statusBadge.color}`}>
                      <span className="w-1.5 h-1.5 rounded-full bg-current" />
                      <span>{statusBadge.label}</span>
                    </span>
                    <span className={`px-2.5 py-0.5 rounded-full text-[10px] font-semibold border ${paymentBadge.color}`}>
                      {paymentBadge.label}
                    </span>
                  </div>
                </div>

                {/* Body Card: Chi tiết mặt hàng & Tổng tiền */}
                <div className="bg-slate-50/80 rounded-2xl p-3 space-y-1.5 text-xs">
                  <div className="flex items-center justify-between text-slate-900 font-semibold">
                    <span className="truncate pr-2">
                      {order.items.map(i => `${i.productName} (${i.packageSpec || `${i.quantity} thùng`})`).join(', ')}
                    </span>
                    <div className="text-right flex flex-col items-end shrink-0">
                      <span className="font-black text-emerald-950 text-sm whitespace-nowrap">
                        {formatCurrency(order.totalPayableByCustomer)}
                      </span>
                      {(order.discountAmount || 0) > 0 && (
                        <span className="text-[10px] font-bold text-rose-700 bg-rose-50 px-1.5 py-0.5 rounded border border-rose-200">
                          Giảm -{formatCurrency(order.discountAmount)}
                        </span>
                      )}
                    </div>
                  </div>


                  {/* Cảnh báo công nợ */}
                  {hasDebt && (
                    <div className="flex items-center justify-between text-[11px] text-rose-700 font-black pt-1 border-t border-rose-100">
                      <span>Khách còn nợ:</span>
                      <span>{formatCurrency(order.remainingBalance)}</span>
                    </div>
                  )}
                </div>

                {/* Footer Card: Thời gian & Nút bấm một chạm chuẩn ngón tay */}
                <div className="flex items-center justify-between pt-1 text-xs">
                  <span className="text-[10px] text-slate-400 font-medium flex items-center gap-1">
                    <Calendar className="w-3 h-3" /> {formatDate(order.createdAt)}
                  </span>

                  <div className="flex items-center gap-1.5">
                    {/* Nút 1 chạm: Đã giao & Thanh toán đủ */}
                    {onQuickCompleteOrder && !['delivered', 'fully_paid', 'cancelled'].includes(order.status) && (
                      <button
                        disabled={completingOrderId === order.id}
                        onClick={async () => {
                          try {
                            setCompletingOrderId(order.id);
                            await onQuickCompleteOrder(order);
                          } finally {
                            setCompletingOrderId(null);
                          }
                        }}
                        className="py-1.5 px-2.5 bg-emerald-700 hover:bg-emerald-800 active:scale-95 text-white rounded-xl text-xs font-bold flex items-center gap-1 shadow-xs transition-all disabled:opacity-50"
                        title="Xác nhận khách đã nhận hàng & thanh toán đủ"
                      >
                        <Check className="w-3.5 h-3.5 stroke-[3]" />
                        <span>{completingOrderId === order.id ? 'Đang lưu...' : 'Giao & TT'}</span>
                      </button>
                    )}

                    {/* In Bill K80 */}
                    <button
                      onClick={() => onOpenK80Bill(order)}
                      className="py-1.5 px-3 bg-emerald-50 hover:bg-emerald-100 active:scale-95 text-emerald-800 rounded-xl text-xs font-bold flex items-center gap-1 border border-emerald-200/70 transition-all"
                      title="Xem & Chụp Bill K80"
                    >
                      <Printer className="w-3.5 h-3.5 text-emerald-700" />
                      <span>In K80</span>
                    </button>

                    {/* Sửa đơn */}
                    <button
                      onClick={() => onEditOrder(order)}
                      className="p-2 text-slate-600 hover:text-slate-900 hover:bg-slate-100 active:scale-95 rounded-xl transition-all"
                      title="Chỉnh sửa đơn hàng"
                    >
                      <Edit className="w-4 h-4" />
                    </button>

                    {/* Xóa đơn */}
                    <button
                      onClick={() => handleDeleteClick(order)}
                      className="p-2 text-slate-400 hover:text-rose-600 hover:bg-rose-50 active:scale-95 rounded-xl transition-all"
                      title="Xóa đơn hàng"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                </div>
              </div>
            );
          })
        )}
      </div>

      {/* ========================================================= */}
      {/* 3. PHÂN TRANG (TỐI ƯU HIỆU NĂNG MẠNG DI ĐỘNG & CUỘN MƯỢT)  */}
      {/* ========================================================= */}
      {totalPages > 1 && (
        <div className="bg-white p-3.5 rounded-2xl border border-slate-100 shadow-sm flex items-center justify-between text-xs text-slate-600">
          <span className="text-xs font-medium">
            Trang <strong>{currentPage}</strong> / {totalPages} ({filteredOrders.length} đơn)
          </span>

          <div className="flex items-center gap-1.5">
            <button
              disabled={currentPage <= 1}
              onClick={() => setCurrentPage(p => Math.max(1, p - 1))}
              className="p-2 rounded-xl border border-slate-200 disabled:opacity-30 disabled:cursor-not-allowed hover:bg-slate-50 active:scale-95 transition-all"
            >
              <ChevronLeft className="w-4 h-4" />
            </button>
            <button
              disabled={currentPage >= totalPages}
              onClick={() => setCurrentPage(p => Math.min(totalPages, p + 1))}
              className="p-2 rounded-xl border border-slate-200 disabled:opacity-30 disabled:cursor-not-allowed hover:bg-slate-50 active:scale-95 transition-all"
            >
              <ChevronRight className="w-4 h-4" />
            </button>
          </div>
        </div>
      )}

      {/* MODAL BẢO MẬT XÁC NHẬN MẬT KHẨU */}
      <SecurityPasswordModal
        isOpen={securityModal.isOpen}
        actionType={securityModal.actionType}
        targetOrderCode={securityModal.targetOrder?.orderCode}
        targetOrder={securityModal.targetOrder}
        onClose={() => setSecurityModal({ ...securityModal, isOpen: false })}
        onConfirm={handleConfirmSecurityAction}
        title={
          securityModal.actionType === 'delete_single'
            ? `Xoá Đơn Hàng #${securityModal.targetOrder?.orderCode || ''}`
            : securityModal.actionType === 'delete_all'
            ? 'Xoá Tất Cả Danh Sách Đơn Hàng'
            : 'Đặt Lại Toàn Bộ Đơn Hàng'
        }
        description={
          securityModal.actionType === 'delete_single'
            ? `Bạn đang thao tác xoá đơn của khách hàng "${securityModal.targetOrder?.customer?.name}". Hành động này không thể hoàn tác.`
            : securityModal.actionType === 'delete_all'
            ? 'CẢNH BÁO: Toàn bộ danh sách đơn hàng sẽ bị xoá trắng hoàn toàn. Vui lòng nhập mật khẩu xác nhận.'
            : 'Toàn bộ danh sách đơn hàng sẽ được đặt lại về mặc định ban đầu.'
        }
      />
    </div>
  );
};
