'use client';

import React, { useState, useMemo } from 'react';
import { Order, OrderStatus, PaymentStatus, UserRole } from '@/types';
import { formatCurrency, formatDate, getOrderStatusBadge, getPaymentStatusBadge } from '@/lib/utils';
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
  Coins
} from 'lucide-react';

interface OrdersManagerProps {
  orders: Order[];
  onSelectOrder: (order: Order) => void;
  onEditOrder: (order: Order) => void;
  onDeleteOrder: (orderId: string) => void;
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
  onSelectOrder,
  onEditOrder,
  onDeleteOrder,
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
  const [quickFilter, setQuickFilter] = useState<'all' | 'pending' | 'awaiting_deposit' | 'awaiting_shipment' | 'shipping' | 'delivered' | 'fully_paid' | 'debt'>('all');
  const [selectedStatus, setSelectedStatus] = useState<string>('all');
  const [currentPage, setCurrentPage] = useState<number>(1);

  // Modal Bảo mật mật khẩu Myhpro@123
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

  // Lọc tìm kiếm theo Tên khách, Số điện thoại và Mã đơn
  const filteredOrders = useMemo(() => {
    return orders.filter((order) => {
      const term = searchTerm.toLowerCase();
      const matchSearch =
        order.orderCode.toLowerCase().includes(term) ||
        order.customer.name.toLowerCase().includes(term) ||
        order.customer.phone.includes(term) ||
        (order.customer.address && order.customer.address.toLowerCase().includes(term));

      if (!matchSearch) return false;

      // Quick filter
      if (quickFilter === 'pending' && order.status !== 'pending') return false;
      if (quickFilter === 'awaiting_deposit' && order.status !== 'awaiting_deposit' && (order.paymentStatus !== 'unpaid' || order.status === 'cancelled')) return false;
      if (quickFilter === 'awaiting_shipment' && order.status !== 'awaiting_shipment' && order.status !== 'processing') return false;
      if (quickFilter === 'shipping' && order.status !== 'shipping') return false;
      if (quickFilter === 'delivered' && order.status !== 'delivered') return false;
      if (quickFilter === 'fully_paid' && order.paymentStatus !== 'fully_paid') return false;
      if (quickFilter === 'debt' && (order.remainingBalance <= 0 || order.status === 'cancelled')) return false;

      if (selectedStatus !== 'all' && order.status !== selectedStatus) return false;

      return true;
    });
  }, [orders, searchTerm, quickFilter, selectedStatus]);

  // Phân trang
  const totalPages = Math.ceil(filteredOrders.length / PAGE_SIZE) || 1;
  const paginatedOrders = useMemo(() => {
    const start = (currentPage - 1) * PAGE_SIZE;
    return filteredOrders.slice(start, start + PAGE_SIZE);
  }, [filteredOrders, currentPage]);

  const handleDeleteClick = (order: Order) => {
    // Không cho nhân viên xóa đơn đã hoàn tất (Đã giao hoặc đã thanh toán đủ)
    if (!isOwner && (order.status === 'delivered' || order.paymentStatus === 'fully_paid')) {
      alert('Chỉ Chủ doanh nghiệp (Owner) mới có quyền xoá đơn hàng đã hoàn tất!');
      return;
    }

    setSecurityModal({
      isOpen: true,
      actionType: 'delete_single',
      targetOrder: order,
    });
  };

  return (
    <div className="space-y-3 sm:space-y-4">
      {/* ========================================================= */}
      {/* 1. THANH TÌM KIẾM, BỘ LỌC & THAO TÁC QUẢN TRỊ DANH SÁCH   */}
      {/* ========================================================= */}
      <div className="bg-white p-3 rounded-xl border border-gray-200/80 shadow-xs space-y-2.5">
        <div className="flex flex-wrap items-center justify-between gap-2">
          {/* Ô tìm kiếm theo tên khách, SĐT và mã đơn */}
          <div className="relative flex-1 min-w-[200px]">
            <Search className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" />
            <input
              type="text"
              placeholder="Tìm theo tên khách, SĐT, mã đơn..."
              value={searchTerm}
              onChange={(e) => {
                setSearchTerm(e.target.value);
                setCurrentPage(1);
              }}
              className="w-full pl-9 pr-3 py-2 bg-gray-50 border border-gray-200 rounded-lg text-xs focus:bg-white focus:ring-2 focus:ring-emerald-600 focus:outline-none transition-all placeholder:text-gray-400"
            />
          </div>

          {/* Các nút thao tác */}
          <div className="flex items-center gap-1.5 shrink-0 flex-wrap">
            <button
              onClick={() => onOpenExcelExport ? onOpenExcelExport() : exportShippingManifestExcel(filteredOrders)}
              className="px-2.5 py-1.5 bg-emerald-700 hover:bg-emerald-800 text-white rounded-lg text-xs font-bold flex items-center gap-1 shadow-xs transition-colors"
              title="Xuất tổng số đơn hàng ra Excel (Chuẩn Mobile, Tablet & PC)"
            >
              <FileSpreadsheet className="w-3.5 h-3.5" />
              <span>Xuất Excel</span>
            </button>

            {isOwner && (
              <>
                <button
                  onClick={() => {
                    setSecurityModal({
                      isOpen: true,
                      actionType: 'reset_all',
                      targetOrder: null,
                    });
                  }}
                  className="px-2 py-1.5 bg-amber-50 hover:bg-amber-100 text-amber-800 border border-amber-200 rounded-lg text-xs font-semibold flex items-center gap-1 transition-colors"
                  title="Đặt lại toàn bộ đơn hàng (Mật khẩu Myhpro@123)"
                >
                  <RotateCcw className="w-3.5 h-3.5 text-amber-700" />
                  <span className="hidden sm:inline">Đặt lại</span>
                  <Lock className="w-2.5 h-2.5 text-amber-600" />
                </button>

                <button
                  onClick={() => {
                    setSecurityModal({
                      isOpen: true,
                      actionType: 'delete_all',
                      targetOrder: null,
                    });
                  }}
                  className="px-2 py-1.5 bg-rose-50 hover:bg-rose-100 text-rose-700 border border-rose-200 rounded-lg text-xs font-semibold flex items-center gap-1 transition-colors"
                  title="Xoá tất cả đơn hàng (Mật khẩu Myhpro@123)"
                >
                  <Trash2 className="w-3.5 h-3.5 text-rose-600" />
                  <span className="hidden sm:inline">Xóa hết</span>
                  <Lock className="w-2.5 h-2.5 text-rose-600" />
                </button>
              </>
            )}

            <button
              onClick={onOpenCreateOrder}
              className="px-3 py-1.5 bg-emerald-800 hover:bg-emerald-900 text-white rounded-lg text-xs font-bold flex items-center gap-1 shadow-xs active:scale-95 transition-all"
            >
              <Plus className="w-3.5 h-3.5" />
              <span>Tạo Đơn</span>
            </button>
          </div>
        </div>

        {/* BỘ LỌC TRẠNG THÁI CHUẨN 8 TRẠNG THÁI (CUỘN NGANG DỄ BẤM BẰNG NGÓN TAY CÁI) */}
        <div className="flex items-center gap-1.5 overflow-x-auto pb-0.5 no-scrollbar text-xs border-t border-gray-100 pt-2">
          {[
            { id: 'all', label: `Tất cả (${orders.length})` },
            { id: 'pending', label: 'Chờ xác nhận' },
            { id: 'awaiting_deposit', label: 'Chờ cọc' },
            { id: 'awaiting_shipment', label: 'Chờ giao' },
            { id: 'shipping', label: 'Đang giao' },
            { id: 'delivered', label: 'Đã giao' },
            { id: 'fully_paid', label: 'Đã trả đủ' },
            { id: 'debt', label: 'Còn nợ' },
          ].map((tab) => (
            <button
              key={tab.id}
              onClick={() => {
                setQuickFilter(tab.id as any);
                setCurrentPage(1);
              }}
              className={`px-2.5 py-1 rounded-lg text-[11px] font-bold whitespace-nowrap transition-colors ${
                quickFilter === tab.id
                  ? 'bg-emerald-800 text-white shadow-xs'
                  : 'bg-gray-100 text-gray-700 hover:bg-gray-200'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>
      </div>

      {/* ========================================================= */}
      {/* 2. DANH SÁCH ĐƠN HÀNG DẠNG MOBILE CARDS (KHÔNG TRÀN NGANG) */}
      {/* ========================================================= */}
      <div className="space-y-2.5">
        {paginatedOrders.length === 0 ? (
          <div className="bg-white p-8 rounded-xl border border-gray-200 text-center text-gray-400 text-xs">
            Không tìm thấy đơn hàng nào phù hợp với bộ lọc
          </div>
        ) : (
          paginatedOrders.map((order) => {
            const statusBadge = getOrderStatusBadge(order.status);
            const paymentBadge = getPaymentStatusBadge(order.paymentStatus);
            const hasDebt = order.remainingBalance > 0 && order.status !== 'cancelled';

            return (
              <div
                key={order.id}
                className="bg-white rounded-xl border border-gray-200/80 shadow-xs hover:border-emerald-300 transition-all p-3 sm:p-4 space-y-2.5"
              >
                {/* Dòng 1: Tên khách, Mã đơn, Badge trạng thái */}
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <div className="flex items-center gap-1.5 flex-wrap">
                      <h3 
                        onClick={() => onSelectOrder(order)}
                        className="font-black text-sm text-gray-950 cursor-pointer hover:text-emerald-800 transition-colors"
                      >
                        {order.customer.name}
                      </h3>
                      <span className="font-bold text-[10px] text-emerald-800 bg-emerald-50 px-2 py-0.5 rounded border border-emerald-100">
                        {order.orderCode}
                      </span>
                    </div>

                    <div className="flex items-center gap-2 mt-1">
                      <a
                        href={`tel:${order.customer.phone}`}
                        className="inline-flex items-center gap-1 text-[11px] font-bold text-emerald-800 bg-emerald-50 px-2 py-0.5 rounded border border-emerald-200 hover:bg-emerald-100"
                      >
                        <Phone className="w-3 h-3 text-emerald-700" />
                        <span>{order.customer.phone}</span>
                      </a>
                    </div>
                  </div>

                  {/* Badges trạng thái */}
                  <div className="flex flex-col items-end gap-1 shrink-0">
                    <span className={`px-2 py-0.5 rounded text-[10px] font-bold border ${statusBadge.color}`}>
                      {statusBadge.label}
                    </span>
                    <span className={`px-2 py-0.5 rounded text-[10px] font-semibold border ${paymentBadge.color}`}>
                      {paymentBadge.label}
                    </span>
                  </div>
                </div>

                {/* Dòng 2: Danh sách mặt hàng & Đơn vị vận chuyển */}
                <div className="bg-gray-50/70 p-2.5 rounded-lg space-y-1 text-xs">
                  <div className="font-semibold text-gray-800 flex items-center justify-between">
                    <span>
                      {order.items.map(i => `${i.productName} (${i.packageSpec || `${i.quantity} thùng`})`).join(', ')}
                    </span>
                    <span className="font-black text-emerald-950 ml-2">
                      {formatCurrency(order.totalPayableByCustomer)}
                    </span>
                  </div>

                  {order.shipping?.hasShipping && (
                    <div className="flex items-center justify-between text-[11px] text-gray-500 pt-1 border-t border-gray-100">
                      <span className="flex items-center gap-1">
                        <Truck className="w-3 h-3 text-gray-400" />
                        <span>{order.shipping.carrierName || 'Giao vận'}</span>
                      </span>
                      <span>
                        Ship: {order.shipping.payer === 'customer' ? formatCurrency(order.shipping.customerShippingFee) : 'Freeship'}
                      </span>
                    </div>
                  )}

                  {/* Công nợ nổi bật */}
                  {hasDebt && (
                    <div className="flex items-center justify-between text-[11px] text-rose-700 font-bold pt-1 border-t border-rose-100">
                      <span>Cần thu còn lại:</span>
                      <span>{formatCurrency(order.remainingBalance)}</span>
                    </div>
                  )}
                </div>

                {/* Dòng 3: Nút thao tác một chạm (Bấm gọi, In K80, Sửa, Xóa) */}
                <div className="flex items-center justify-between pt-1 border-t border-gray-100 text-xs">
                  <span className="text-[10px] text-gray-400 flex items-center gap-1">
                    <Calendar className="w-3 h-3" /> {formatDate(order.createdAt)}
                  </span>

                  <div className="flex items-center gap-1.5">
                    {/* In / Xem Bill K80 */}
                    <button
                      onClick={() => onOpenK80Bill(order)}
                      className="px-2.5 py-1.5 bg-emerald-50 hover:bg-emerald-100 text-emerald-800 rounded-lg text-[11px] font-bold flex items-center gap-1 transition-colors border border-emerald-200"
                      title="Xem & Chụp Bill K80"
                    >
                      <Printer className="w-3.5 h-3.5 text-emerald-700" />
                      <span>In K80</span>
                    </button>

                    {/* Sửa đơn */}
                    <button
                      onClick={() => onEditOrder(order)}
                      className="p-1.5 text-gray-600 hover:text-gray-900 hover:bg-gray-100 rounded-lg transition-colors"
                      title="Chỉnh sửa đơn hàng"
                    >
                      <Edit className="w-3.5 h-3.5" />
                    </button>

                    {/* Xóa đơn (bảo vệ bằng mật khẩu Myhpro@123) */}
                    <button
                      onClick={() => handleDeleteClick(order)}
                      className="p-1.5 text-gray-400 hover:text-rose-600 hover:bg-rose-50 rounded-lg transition-colors"
                      title="Xóa đơn hàng (Cần mật khẩu bảo mật)"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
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
        <div className="bg-white p-3 rounded-xl border border-gray-200 flex items-center justify-between text-xs text-gray-600">
          <span className="text-[11px]">
            Trang <strong>{currentPage}</strong> / {totalPages} ({filteredOrders.length} đơn)
          </span>

          <div className="flex items-center gap-1.5">
            <button
              disabled={currentPage <= 1}
              onClick={() => setCurrentPage(p => Math.max(1, p - 1))}
              className="p-1.5 rounded-lg border border-gray-200 disabled:opacity-30 disabled:cursor-not-allowed hover:bg-gray-50"
            >
              <ChevronLeft className="w-4 h-4" />
            </button>
            <button
              disabled={currentPage >= totalPages}
              onClick={() => setCurrentPage(p => Math.min(totalPages, p + 1))}
              className="p-1.5 rounded-lg border border-gray-200 disabled:opacity-30 disabled:cursor-not-allowed hover:bg-gray-50"
            >
              <ChevronRight className="w-4 h-4" />
            </button>
          </div>
        </div>
      )}

      {/* MODAL BẢO MẬT XÁC NHẬN MẬT KHẨU MYHPRO@123 */}
      <SecurityPasswordModal
        isOpen={securityModal.isOpen}
        actionType={securityModal.actionType}
        targetOrderCode={securityModal.targetOrder?.orderCode}
        onClose={() => setSecurityModal({ ...securityModal, isOpen: false })}
        onConfirm={handleConfirmSecurityAction}
        title={
          securityModal.actionType === 'delete_single'
            ? `Xác Nhận Xoá Đơn #${securityModal.targetOrder?.orderCode}`
            : securityModal.actionType === 'delete_all'
            ? 'Xác Nhận XOÁ TOÀN BỘ ĐƠN HÀNG'
            : 'Xác Nhận ĐẶT LẠI TOÀN BỘ ĐƠN HÀNG'
        }
        description={
          securityModal.actionType === 'delete_single'
            ? `Bạn đang thao tác xoá đơn của khách hàng "${securityModal.targetOrder?.customer?.name}". Hành động này không thể hoàn tác.`
            : securityModal.actionType === 'delete_all'
            ? 'CẢNH BÁO: Toàn bộ danh sách đơn hàng sẽ bị xoá vĩnh viễn khỏi thiết bị!'
            : 'Toàn bộ danh sách đơn hàng hiện tại sẽ được thay thế bằng danh sách mẫu ban đầu.'
        }
      />
    </div>
  );
};
