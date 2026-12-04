'use client';

import React, { useState } from 'react';
import { Order, PaymentTransaction, HTXDeliverySlip, SystemSettings } from '@/types';
import { 
  formatCurrency, 
  formatDate, 
  formatDateTime, 
  getOrderStatusBadge, 
  getPaymentStatusBadge,
  getFulfillmentBadge 
} from '@/lib/utils';
import { PaymentRecordModal } from '@/components/PaymentRecordModal';
import { PaymentReceiptModal } from '@/components/PaymentReceiptModal';
import { OrderCostEditorModal } from '@/components/OrderCostEditorModal';
import { 
  X, 
  Printer, 
  Sparkles, 
  ShieldAlert, 
  Layers, 
  CreditCard, 
  User, 
  Truck, 
  Calendar, 
  DollarSign, 
  CheckCircle2, 
  AlertTriangle,
  FileText,
  ExternalLink,
  Plus,
  Coins,
  Banknote,
  ChevronDown,
  Trash2,
  PackageCheck,
  Clock,
  Calculator,
  Edit
} from 'lucide-react';

interface OrderDetailModalProps {
  order: Order | null;
  settings?: SystemSettings;
  isOpen: boolean;
  onClose: () => void;
  onOpenK80Bill: (order: Order) => void;
  onOpenBankOcr: (order: Order) => void;
  onOpenHTXSlipOcr: (order: Order) => void;
  onOrderUpdated?: (updatedOrder: Order) => void;
  isAdmin: boolean;
}

export const OrderDetailModal: React.FC<OrderDetailModalProps> = ({
  order,
  settings,
  isOpen,
  onClose,
  onOpenK80Bill,
  onOpenBankOcr,
  onOpenHTXSlipOcr,
  onOrderUpdated,
  isAdmin,
}) => {
  const [activeTab, setActiveTab] = useState<'info' | 'payments' | 'htx'>('info');
  const [selectedImage, setSelectedImage] = useState<string | null>(null);
  
  // Modal ghi nhận thanh toán & in phiếu thu
  const [isRecordPaymentOpen, setIsRecordPaymentOpen] = useState(false);
  const [selectedTxForReceipt, setSelectedTxForReceipt] = useState<any | null>(null);
  const [isCostEditorOpen, setIsCostEditorOpen] = useState(false);
  const [isUpdatingStatus, setIsUpdatingStatus] = useState(false);

  if (!isOpen || !order) return null;

  // Tính toán hai trạng thái độc lập
  const fulfillmentBadge = getFulfillmentBadge(order.status);
  const payBadge = getPaymentStatusBadge(order.paymentStatus);
  const isFullyDelivered = order.status === 'delivered';
  const isPaidInFull = order.remainingBalance <= 0 && order.totalPaid > 0;
  const isOrderCompleted = isFullyDelivered && isPaidInFull;

  // Cập nhật tiến độ 3 bước tinh gọn (khi chọn "3. Đã giao & Thanh toán" tự động thu nốt công nợ nếu còn)
  const handleUpdateFulfillment = async (newStatus: string) => {
    try {
      setIsUpdatingStatus(true);

      let updatedPayments = [...(order.payments || [])];
      let nextTotalPaid = order.totalPaid;
      let nextRemaining = order.remainingBalance;
      let nextPaymentStatus = order.paymentStatus;

      // Quy trình: Nhận hàng = Đã thanh toán đủ
      if (newStatus === 'delivered' && order.remainingBalance > 0) {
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
            idempotencyKey: `tx-deliver-${order.orderCode}-${Date.now()}`,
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

      const res = await fetch('/api/fulfillment', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          orderId: order.id,
          status: newStatus,
        }),
      });
      const data = await res.json();
      if (data.success && onOrderUpdated) {
        onOrderUpdated({
          ...order,
          status: newStatus as any,
          deliveredDate: newStatus === 'delivered' ? new Date().toISOString() : undefined,
          payments: updatedPayments,
          totalPaid: nextTotalPaid,
          remainingBalance: nextRemaining,
          paymentStatus: nextPaymentStatus,
        });
      }
    } catch (err) {
      console.error('Lỗi cập nhật giao hàng:', err);
    } finally {
      setIsUpdatingStatus(false);
    }
  };

  // Khi ghi nhận thanh toán thành công
  const handlePaymentSuccess = (txResult: any) => {
    if (onOrderUpdated) {
      const newTotalPaid = txResult.total_paid ?? order.totalPaid;
      const newRemaining = txResult.remaining_balance ?? Math.max(0, order.totalPayableByCustomer - newTotalPaid);
      const newPaymentStatus = txResult.payment_status ?? (newRemaining <= 0 ? 'fully_paid' : 'partially_paid');

      const updatedPayments = [
        ...(order.payments || []),
        {
          id: txResult.transaction_id || `tx-${Date.now()}`,
          orderId: order.id,
          date: new Date().toISOString(),
          amount: txResult.amount || 0,
          paymentMethod: 'bank_transfer' as const,
          transactionCode: txResult.transaction_code,
          receiptCode: txResult.receipt_code,
          verified: true,
          isDeposit: false,
        },
      ];

      const updated = {
        ...order,
        totalPaid: newTotalPaid,
        remainingBalance: newRemaining,
        paymentStatus: newPaymentStatus as any,
        payments: updatedPayments,
      };

      onOrderUpdated(updated);

      // Tự động mở xem Phiếu Thu vừa lập
      if (txResult.receipt_code) {
        setSelectedTxForReceipt({
          receipt_code: txResult.receipt_code,
          transaction_code: txResult.transaction_code,
          amount: txResult.amount,
          payment_method: 'bank_transfer',
          transaction_date: new Date().toISOString(),
          payer_name: order.customer.name,
          note: 'Thu tiền thanh toán đơn hàng',
        });
      }
    }
  };

  // Hủy giao dịch thanh toán do nhập nhầm
  const handleVoidPayment = async (txId: string) => {
    const reason = prompt('Nhập lý do hủy giao dịch (vd: Nhân viên nhập nhầm số tiền):');
    if (!reason) return;

    try {
      const res = await fetch(`/api/payments?id=${txId}&reason=${encodeURIComponent(reason)}`, {
        method: 'DELETE',
      });
      const data = await res.json();
      if (data.success && onOrderUpdated) {
        const remainingPayments = (order.payments || []).filter((p) => p.id !== txId);
        onOrderUpdated({
          ...order,
          totalPaid: data.total_paid,
          remainingBalance: data.remaining_balance,
          paymentStatus: data.payment_status,
          payments: remainingPayments,
        });
        alert('Đã hủy giao dịch thành công!');
      }
    } catch (err) {
      alert('Không thể hủy giao dịch');
    }
  };

  return (
    <>
      <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/65 backdrop-blur-sm p-2 sm:p-4 overflow-y-auto">
        <div className="bg-white rounded-2xl shadow-2xl max-w-4xl w-full max-h-[96vh] sm:max-h-[92vh] flex flex-col border border-emerald-100 overflow-hidden animate-fade-in">
          
          {/* Header Modal */}
          <div className="flex items-center justify-between px-3.5 sm:px-6 py-3 bg-gradient-to-r from-emerald-800 to-teal-950 text-white shrink-0">
            <div className="flex items-center gap-2 sm:gap-3 min-w-0">
              <div className="w-9 h-9 sm:w-11 sm:h-11 rounded-xl bg-white/10 flex items-center justify-center font-black font-mono text-emerald-300 text-xs sm:text-sm shrink-0 border border-emerald-500/30">
                #{order.orderCode.slice(-4)}
              </div>
              <div className="min-w-0">
                <div className="flex items-center gap-1.5 flex-wrap">
                  <h3 className="font-black text-sm sm:text-base leading-tight">#{order.orderCode}</h3>

                  {/* Trạng thái Hoàn Tất tổng hợp */}
                  {isOrderCompleted ? (
                    <span className="px-2 py-0.5 rounded-full text-[10px] font-black bg-emerald-500 text-white border border-emerald-400 flex items-center gap-1 shadow-xs">
                      <PackageCheck className="w-3 h-3" />
                      <span>HOÀN TẤT</span>
                    </span>
                  ) : (
                    <>
                      {/* Trạng thái Giao hàng */}
                      <span className={`px-2 py-0.5 rounded-full text-[10px] font-bold border flex items-center gap-1 ${fulfillmentBadge.color}`}>
                        <Truck className="w-3 h-3" />
                        <span>{fulfillmentBadge.label}</span>
                      </span>

                      {/* Trạng thái Thanh toán */}
                      <span className={`px-2 py-0.5 rounded-full text-[10px] font-bold border flex items-center gap-1 ${payBadge.color}`}>
                        <Banknote className="w-3 h-3" />
                        <span>{payBadge.label}</span>
                      </span>
                    </>
                  )}
                </div>
                <p className="text-[11px] text-emerald-200/80 truncate mt-0.5">
                  Khách: <strong className="text-white">{order.customer?.name || 'Khách lẻ'}</strong> • {order.customer?.phone || '—'}
                </p>
              </div>
            </div>

            {/* Quick Action Top Buttons */}
            <div className="flex items-center gap-1.5 sm:gap-2 shrink-0">
              <button
                onClick={() => setIsRecordPaymentOpen(true)}
                className="px-2.5 sm:px-3 py-1.5 bg-gradient-to-r from-amber-500 to-amber-600 hover:from-amber-600 hover:to-amber-700 text-white text-xs font-bold rounded-xl flex items-center gap-1 transition-all shadow-xs active:scale-95"
                title="Ghi nhận thu tiền hoặc đặt cọc thêm"
              >
                <Plus className="w-3.5 h-3.5 stroke-[3]" />
                <span className="hidden sm:inline">Thu Tiền</span>
                <span className="sm:hidden">Thu</span>
              </button>

              <button
                onClick={() => onOpenK80Bill(order)}
                className="px-2.5 sm:px-3 py-1.5 bg-emerald-700/80 hover:bg-emerald-600 text-white text-xs font-bold rounded-xl flex items-center gap-1 transition-colors shadow-xs"
                title="Xem Hóa Đơn Tạm Tính K80"
              >
                <Printer className="w-3.5 h-3.5" /> 
                <span className="hidden sm:inline">Phiếu Tạm Tính</span>
              </button>

              <button onClick={onClose} className="p-1 rounded-full hover:bg-white/20 transition-colors">
                <X className="w-5 h-5" />
              </button>
            </div>
          </div>

          {/* Thanh chuyển trạng thái 3 bước tinh gọn: Lên đơn -> Đã cọc -> Giao & Thanh toán */}
          <div className="bg-slate-50 px-3.5 sm:px-6 py-2.5 border-b border-slate-200 flex flex-wrap items-center justify-between gap-2 text-xs">
            <div className="flex items-center gap-1.5 text-slate-600 font-bold">
              <Truck className="w-4 h-4 text-emerald-700" />
              <span>Quy trình đơn:</span>
            </div>

            <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar py-0.5">
              {[
                {
                  id: 'pending_confirmation',
                  label: '1. Chờ cọc',
                  match: ['pending_confirmation', 'pending', 'awaiting_deposit'],
                },
                {
                  id: 'confirmed',
                  label: '2. Đã cọc • Chờ giao',
                  match: ['confirmed', 'deposited', 'preparing', 'packing', 'awaiting_shipment', 'processing', 'shipping'],
                },
                {
                  id: 'delivered',
                  label: order.remainingBalance > 0
                    ? `3. Giao & Thu đủ (${formatCurrency(order.remainingBalance)})`
                    : '3. Đã giao & Thanh toán',
                  match: ['delivered', 'fully_paid'],
                },
              ].map((step) => {
                const isCurrent = step.match.includes(order.status);
                return (
                  <button
                    key={step.id}
                    disabled={isUpdatingStatus}
                    onClick={() => handleUpdateFulfillment(step.id)}
                    className={`px-3 py-1.5 rounded-xl text-[11px] font-bold whitespace-nowrap transition-all ${
                      isCurrent
                        ? 'bg-emerald-800 text-white shadow-xs'
                        : step.id === 'delivered'
                          ? 'bg-emerald-50 text-emerald-900 hover:bg-emerald-100 border border-emerald-300'
                          : 'bg-white text-slate-600 hover:bg-slate-100 border border-slate-200/80'
                    }`}
                  >
                    {step.label}
                  </button>
                );
              })}
            </div>
          </div>

          {/* Tab switcher */}
          <div className="flex items-center px-3 sm:px-6 border-b border-gray-200 bg-white text-xs font-bold overflow-x-auto">
            <button
              onClick={() => setActiveTab('info')}
              className={`py-3 px-4 border-b-2 whitespace-nowrap transition-colors ${
                activeTab === 'info'
                  ? 'border-emerald-800 text-emerald-950 font-black'
                  : 'border-transparent text-gray-500 hover:text-gray-900 font-semibold'
              }`}
            >
              Thông Tin Đơn & Sản Phẩm
            </button>

            <button
              onClick={() => setActiveTab('payments')}
              className={`py-3 px-4 border-b-2 flex items-center gap-1.5 transition-colors ${
                activeTab === 'payments'
                  ? 'border-emerald-800 text-emerald-950 font-black'
                  : 'border-transparent text-gray-500 hover:text-gray-900 font-semibold'
              }`}
            >
              <Coins className="w-4 h-4 text-emerald-700" />
              Lịch Sử Đặt Cọc & Thu Tiền ({order.payments?.length || 0})
            </button>

            {isAdmin && (
              <button
                onClick={() => setActiveTab('htx')}
                className={`py-3 px-4 border-b-2 flex items-center gap-1.5 transition-colors ${
                  activeTab === 'htx'
                    ? 'border-teal-700 text-teal-900 font-black'
                    : 'border-transparent text-gray-500 hover:text-gray-900 font-semibold'
                }`}
              >
                <ShieldAlert className="w-3.5 h-3.5 text-teal-600" />
                Phiếu HTX & Giá Vốn ({order.htxSlips?.length || 0})
              </button>
            )}
          </div>

          {/* Modal Body */}
          <div className="flex-1 overflow-y-auto p-3.5 sm:p-6 space-y-4 sm:space-y-6">
            {activeTab === 'info' && (
              <>
                {/* Thông tin Khách hàng */}
                <div className="p-4 bg-slate-50/80 rounded-2xl border border-slate-200/80 space-y-2 text-xs">
                  <h4 className="font-bold text-gray-900 flex items-center gap-1.5 text-sm border-b pb-1.5 border-gray-200">
                    <User className="w-4 h-4 text-emerald-700" /> Thông Tin Khách Hàng
                  </h4>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-x-4 gap-y-2">
                    <div className="flex justify-between">
                      <span className="text-gray-500">Tên khách:</span>
                      <span className="font-bold text-gray-900">{order.customer?.name || 'Khách lẻ'}</span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-gray-500">Số điện thoại:</span>
                      {order.customer?.phone ? (
                        <a href={`tel:${order.customer.phone}`} className="font-bold text-emerald-800 hover:underline">
                          {order.customer.phone}
                        </a>
                      ) : (
                        <span className="text-gray-400">—</span>
                      )}
                    </div>
                    <div className="sm:col-span-2">
                      <span className="text-gray-500 block">Địa chỉ nhận hàng:</span>
                      <span className="text-gray-800 font-medium">{order.customer?.address || 'Tại vườn / Tự nhận'}</span>
                    </div>
                    <div className="flex justify-between pt-1 border-t border-gray-200">
                      <span className="text-gray-500">Ngày đặt hàng:</span>
                      <span>{formatDateTime(order.createdAt)}</span>
                    </div>
                    <div className="flex justify-between pt-1 border-t border-gray-200">
                      <span className="text-gray-500">Ngày giao dự kiến:</span>
                      <span className="font-bold text-emerald-800">{formatDate(order.expectedDeliveryDate)}</span>
                    </div>
                  </div>
                </div>

                {/* Bảng Chi tiết sản phẩm */}
                <div>
                  <h4 className="font-bold text-gray-900 text-sm mb-2">Chi Tiết Sản Phẩm Đơn Hàng</h4>
                  <div className="border border-gray-200 rounded-2xl overflow-hidden shadow-2xs">
                    <table className="w-full text-left text-xs">
                      <thead className="bg-slate-100 text-slate-700 font-bold">
                        <tr>
                          <th className="p-3">Sản phẩm</th>
                          <th className="p-3">Quy cách</th>
                          <th className="p-3 text-center">Số lượng</th>
                          <th className="p-3 text-right">Đơn giá</th>
                          <th className="p-3 text-right">Thành tiền</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-gray-100">
                        {order.items.map((item, idx) => (
                          <tr key={idx}>
                            <td className="p-3 font-semibold text-gray-900">{item.productName}</td>
                            <td className="p-3 text-gray-600">{item.packageSpec}</td>
                            <td className="p-3 text-center font-bold">
                              {item.productType === 'gift_box' 
                                ? `${item.quantity} hộp` 
                                : item.productType === 'other'
                                  ? `${item.quantity} ${item.packageSpec || 'món'}${item.totalWeight > 0 ? ` (${item.totalWeight}kg)` : ''}`
                                  : `${item.quantity} thùng (${item.totalWeight || item.quantity * (item.weightPerUnit || 15)}kg)`}
                            </td>
                            <td className="p-3 text-right text-gray-700">
                              {formatCurrency(item.unitPrice)}{item.productType === 'gift_box' ? '/hộp' : item.productType === 'other' ? '' : '/kg'}
                            </td>
                            <td className="p-3 text-right font-black text-emerald-950">{formatCurrency(item.totalPrice)}</td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </div>

                {/* TỔNG KẾT TÀI CHÍNH */}
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  {/* Cột Khách Hàng */}
                  <div className="p-4 bg-emerald-50/70 rounded-2xl border border-emerald-200/80 space-y-2 text-xs">
                    <div className="flex items-center justify-between border-b pb-1.5 border-emerald-200">
                      <h4 className="font-bold text-emerald-950 text-sm">
                        Tổng Kết Thanh Toán
                      </h4>
                      <button
                        onClick={() => setIsRecordPaymentOpen(true)}
                        className="px-2.5 py-1 bg-emerald-800 hover:bg-emerald-900 text-white rounded-lg text-[11px] font-bold flex items-center gap-1 shadow-xs"
                      >
                        <Plus className="w-3 h-3 stroke-[3]" /> Thu tiền
                      </button>
                    </div>

                    <div className="flex justify-between">
                      <span className="text-slate-600">Tổng tiền hàng:</span>
                      <span className="font-semibold">{formatCurrency(order.totalItemAmount)}</span>
                    </div>

                    {(order.discountAmount || 0) > 0 && (
                      <div className="flex justify-between text-rose-600 font-semibold">
                        <span>- Giảm giá / Chiết khấu {order.discountNote ? `(${order.discountNote})` : ''}:</span>
                        <span className="font-bold">-{formatCurrency(order.discountAmount)}</span>
                      </div>
                    )}

                    {order.shipping?.hasShipping && (
                      <div className="flex justify-between">
                        <span className="text-slate-600">Phí giao hàng ({order.shipping.payer}):</span>
                        <span className="font-semibold">{formatCurrency(order.shipping.customerShippingFee)}</span>
                      </div>
                    )}

                    <div className="flex justify-between text-sm font-bold text-emerald-950 pt-1 border-t border-emerald-200">
                      <span>Tổng khách phải trả:</span>
                      <span className="text-emerald-900 font-black">{formatCurrency(order.totalPayableByCustomer)}</span>
                    </div>

                    <div className="flex justify-between text-emerald-700 font-semibold">
                      <span>- Đã thanh toán / cọc:</span>
                      <span className="font-bold">{formatCurrency(order.totalPaid)}</span>
                    </div>

                    <div className="flex justify-between text-sm font-black text-rose-600 pt-1 border-t border-emerald-200">
                      <span>CÒN PHẢI THU (CÔNG NỢ):</span>
                      <span className="text-base">{formatCurrency(order.remainingBalance)}</span>
                    </div>
                  </div>

                  {/* Cột Nội Bộ: Giá vốn & Lợi Nhuận */}
                  {isAdmin ? (
                    <div className="p-4 bg-teal-950 text-white rounded-2xl space-y-2 text-xs">
                      <div className="flex items-center justify-between border-b pb-1.5 border-teal-800">
                        <div className="flex items-center gap-1.5">
                          <h4 className="font-bold text-teal-300 text-sm">
                            Lợi Nhuận & Giá Vốn
                          </h4>
                          <span className="text-[9px] bg-red-500 text-white px-1.5 py-0.2 rounded uppercase font-mono">
                            Nội Bộ
                          </span>
                        </div>
                        <button
                          onClick={() => setIsCostEditorOpen(true)}
                          className="px-2.5 py-1 bg-amber-400 hover:bg-amber-300 active:scale-95 text-teal-950 rounded-lg text-[11px] font-black flex items-center gap-1 shadow-xs transition-all"
                          title="Sửa giá vốn thực tế & chi phí chuyến hàng"
                        >
                          <Edit className="w-3 h-3 stroke-[2.5]" />
                          <span>Sửa giá vốn</span>
                        </button>
                      </div>
                      <div className="flex justify-between text-gray-300">
                        <span>Doanh thu đơn hàng:</span>
                        <span className="font-semibold text-white">{formatCurrency(order.totalPayableByCustomer)}</span>
                      </div>
                      <div className="flex justify-between text-gray-300">
                        <span>- Giá vốn nông sản HTX:</span>
                        <span className="font-semibold text-amber-300">{formatCurrency(order.totalCostAmount)}</span>
                      </div>
                      <div className="flex justify-between text-emerald-400 font-bold pt-1 border-t border-teal-800">
                        <span>= Lợi nhuận (chưa trừ vận chuyển):</span>
                        <span>{formatCurrency(order.grossProfit)}</span>
                      </div>
                      <div className="flex justify-between text-base font-black text-amber-400 pt-1 border-t border-teal-800">
                        <span>= LỢI NHUẬN:</span>
                        <span>{formatCurrency(order.netProfit)}</span>
                      </div>
                      <div className="text-[10px] text-teal-300/80 italic pt-1">
                        {isFullyDelivered ? '✓ Đơn đã giao thành công: Đã ghi nhận Lợi Nhuận' : '⏳ Đơn chưa giao: Lợi Nhuận ước tính'}
                      </div>
                    </div>
                  ) : (
                    <div className="p-4 bg-gray-50 rounded-2xl border border-gray-200 flex flex-col justify-center items-center text-center text-xs text-gray-500">
                      <ShieldAlert className="w-8 h-8 text-gray-400 mb-2" />
                      <p className="font-bold text-gray-700">Dữ liệu giá vốn & lợi nhuận được bảo mật</p>
                    </div>
                  )}
                </div>
              </>
            )}

            {/* TAB PAYMENTS: Lịch sử đặt cọc & thanh toán độc lập */}
            {activeTab === 'payments' && (
              <div className="space-y-4">
                
                {/* Header thanh toán & nút Thu tiền */}
                <div className="flex flex-wrap items-center justify-between gap-2 p-3 bg-slate-50 rounded-2xl border border-slate-200">
                  <div>
                    <h4 className="font-bold text-slate-900 text-sm">Lịch Sử Giao Dịch Đặt Cọc & Thu Tiền</h4>
                    <p className="text-[11px] text-slate-500">
                      Ghi nhận từng lần đặt cọc, thanh toán thêm hoặc thu tiền khi giao hàng.
                    </p>
                  </div>
                  
                  <div className="flex items-center gap-2">
                    <button
                      onClick={() => setIsRecordPaymentOpen(true)}
                      className="px-3.5 py-2 bg-gradient-to-r from-emerald-800 to-teal-900 hover:from-emerald-900 text-white rounded-xl text-xs font-bold flex items-center gap-1.5 shadow-sm active:scale-95 transition-all"
                    >
                      <Plus className="w-4 h-4 stroke-[3]" />
                      <span>Ghi Nhận Thu Tiền</span>
                    </button>

                    <button
                      onClick={() => onOpenBankOcr(order)}
                      className="px-3 py-2 bg-blue-50 text-blue-700 hover:bg-blue-100 border border-blue-200 rounded-xl text-xs font-bold flex items-center gap-1 transition-colors"
                      title="Quét ảnh chuyển khoản bằng AI"
                    >
                      <Sparkles className="w-3.5 h-3.5 text-blue-600" />
                      <span>Quét Bill AI</span>
                    </button>
                  </div>
                </div>

                {/* Danh sách giao dịch */}
                {(!order.payments || order.payments.length === 0) ? (
                  <div className="p-8 text-center text-gray-500 border-2 border-dashed border-gray-200 rounded-2xl bg-slate-50/50">
                    <Coins className="w-8 h-8 text-slate-400 mx-auto mb-2" />
                    <p className="font-bold text-slate-700">Chưa có giao dịch thu tiền nào</p>
                    <p className="text-xs text-slate-400 mt-0.5">Bấm nút "Ghi Nhận Thu Tiền" để tạo phiếu thu hoặc ghi nhận cọc.</p>
                  </div>
                ) : (
                  <div className="space-y-2.5">
                    {order.payments.map((p, idx) => {
                      const receiptCode = (p as any).receipt_code || (p as any).receiptCode || `PT-${order.orderCode.slice(-4)}-${idx + 1}`;

                      return (
                        <div key={p.id || idx} className="p-4 bg-white rounded-2xl border border-slate-200/90 shadow-2xs flex flex-wrap items-center justify-between gap-3">
                          <div className="flex items-start gap-3">
                            <div className="w-10 h-10 rounded-xl bg-emerald-50 text-emerald-800 flex items-center justify-center font-bold border border-emerald-100">
                              <Coins className="w-5 h-5" />
                            </div>
                            <div>
                              <div className="flex items-center gap-2">
                                <span className="font-black text-slate-900 text-sm">
                                  {p.isDeposit ? 'Tiền đặt cọc' : 'Thu tiền thanh toán'}
                                </span>
                                <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-emerald-100 text-emerald-800">
                                  {receiptCode}
                                </span>
                              </div>
                              <div className="text-xs text-slate-600 mt-0.5">
                                {formatDateTime(p.date)} • Người nộp: <strong>{p.payerName || order.customer.name}</strong>
                              </div>
                              {p.note && (
                                <div className="text-[11px] text-slate-500 italic mt-0.5">
                                  Ghi chú: {p.note}
                                </div>
                              )}
                            </div>
                          </div>

                          <div className="flex items-center gap-3">
                            <div className="text-right">
                              <div className="text-base font-black text-emerald-800">
                                +{formatCurrency(p.amount)}
                              </div>
                              <div className="text-[10px] text-slate-400 font-medium">
                                {p.paymentMethod === 'bank_transfer' ? 'Chuyển khoản (MBBank)' : (p.paymentMethod === 'cash' ? 'Tiền mặt' : 'Khác')}
                              </div>
                            </div>

                            {/* Nút Xem / In Phiếu Thu */}
                            <button
                              onClick={() => {
                                setSelectedTxForReceipt({
                                  receipt_code: receiptCode,
                                  transaction_code: p.transactionCode,
                                  amount: p.amount,
                                  payment_method: p.paymentMethod,
                                  transaction_date: p.date,
                                  payer_name: p.payerName || order.customer.name,
                                  note: p.note,
                                  created_by: 'Admin TAYNA',
                                });
                              }}
                              className="px-2.5 py-1.5 bg-emerald-50 hover:bg-emerald-100 text-emerald-800 border border-emerald-200 rounded-xl text-xs font-bold flex items-center gap-1 transition-colors"
                              title="In hoặc gửi Phiếu Thu tiền cho khách"
                            >
                              <Printer className="w-3.5 h-3.5" />
                              <span>Phiếu Thu</span>
                            </button>

                            {/* Nút Hủy nếu nhân viên nhập nhầm */}
                            {isAdmin && p.id && (
                              <button
                                onClick={() => handleVoidPayment(p.id)}
                                className="p-1.5 text-slate-400 hover:text-rose-600 hover:bg-rose-50 rounded-lg transition-colors"
                                title="Hủy giao dịch này nếu nhập nhầm"
                              >
                                <Trash2 className="w-3.5 h-3.5" />
                              </button>
                            )}
                          </div>
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>
            )}

            {/* TAB HTX: Phiếu giao hàng HTX */}
            {activeTab === 'htx' && isAdmin && (
              <div className="space-y-4">
                <div className="flex items-center justify-between">
                  <div>
                    <h4 className="font-bold text-teal-950 text-sm flex items-center gap-1.5">
                      <ShieldAlert className="w-4 h-4 text-teal-700" />
                      Phiếu Giao Hàng & Giá Nhập Từ Nhà Cung Cấp HTX
                    </h4>
                    <p className="text-xs text-gray-500">
                      Đối chiếu khối lượng cân thực tế và đơn giá nhập tại vườn Thạnh Tân / Tây Ninh
                    </p>
                  </div>
                  <div className="flex items-center gap-2">
                    <button
                      onClick={() => setIsCostEditorOpen(true)}
                      className="px-3 py-2 bg-amber-400 hover:bg-amber-300 text-teal-950 rounded-xl text-xs font-black flex items-center gap-1.5 shadow-xs transition-all active:scale-95"
                    >
                      <Calculator className="w-4 h-4 stroke-[2.5]" />
                      <span>Sửa Giá Vốn</span>
                    </button>

                    <button
                      onClick={() => onOpenHTXSlipOcr(order)}
                      className="px-3.5 py-2 bg-teal-800 hover:bg-teal-900 text-white rounded-xl text-xs font-bold flex items-center gap-1.5 shadow transition-colors"
                    >
                      <Layers className="w-4 h-4 text-emerald-400" />
                      + Thêm Phiếu HTX
                    </button>
                  </div>
                </div>

                {(!order.htxSlips || order.htxSlips.length === 0) ? (
                  <div className="p-8 text-center text-gray-500 border-2 border-dashed border-teal-200 rounded-xl bg-teal-50/30">
                    <p className="font-medium text-teal-900">Chưa có phiếu giao hàng HTX nào được gắn vào đơn này.</p>
                  </div>
                ) : (
                  <div className="space-y-3">
                    {order.htxSlips.map((s, idx) => (
                      <div key={s.id || idx} className="p-4 bg-teal-50/50 rounded-xl border border-teal-200 space-y-2">
                        <div className="flex flex-wrap items-center justify-between gap-2">
                          <div>
                            <span className="font-mono font-bold text-teal-950 text-xs">{s.slipCode}</span>
                            <span className="font-semibold text-emerald-800 text-xs"> • {s.supplierName}</span>
                          </div>
                          <div className="text-base font-black text-teal-950">
                            {formatCurrency(s.totalCost)}
                          </div>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            )}
          </div>

          {/* Footer */}
          <div className="p-3.5 bg-gray-50 border-t border-gray-200 flex justify-end">
            <button
              onClick={onClose}
              className="px-5 py-2 bg-slate-200 hover:bg-slate-300 text-slate-800 font-bold rounded-xl text-xs transition-colors"
            >
              Đóng
            </button>
          </div>
        </div>
      </div>

      {/* Modal Ghi Nhận Thu Tiền / Đặt Cọc */}
      {isRecordPaymentOpen && (
        <PaymentRecordModal
          order={order}
          isOpen={isRecordPaymentOpen}
          onClose={() => setIsRecordPaymentOpen(false)}
          onSuccess={handlePaymentSuccess}
        />
      )}

      {/* Modal In & Chia Sẻ Phiếu Thu */}
      {selectedTxForReceipt && (
        <PaymentReceiptModal
          order={order}
          transaction={selectedTxForReceipt}
          settings={settings || {
            brandName: 'TAYNA – MÃNG CẦU BÀ ĐEN',
            brandTagline: 'https://mangcaubaden.vn',
            brandWebsite: 'mangcaubaden.vn',
            brandHotline: '0979.888.999',
            brandAddress: 'Tây Ninh',
            bankAccountName: 'HO KINH DOANH TAYNA',
            bankAccountNumber: '90907215521',
            bankName: 'MBBank',
            activeRole: 'admin',
          }}
          isOpen={Boolean(selectedTxForReceipt)}
          onClose={() => setSelectedTxForReceipt(null)}
        />
      )}
      {/* Modal Sửa Giá Vốn & Tính Lời Lỗ Thực Tế */}
      {isCostEditorOpen && (
        <OrderCostEditorModal
          order={order}
          isOpen={isCostEditorOpen}
          onClose={() => setIsCostEditorOpen(false)}
          onSuccess={(updatedOrder) => {
            if (onOrderUpdated) {
              onOrderUpdated(updatedOrder);
            }
          }}
        />
      )}
    </>
  );
};
