'use client';

import React, { useState } from 'react';
import { Order, PaymentTransaction, HTXDeliverySlip } from '@/types';
import { formatCurrency, formatDate, formatDateTime, getOrderStatusBadge, getPaymentStatusBadge } from '@/lib/utils';
import { exportSingleOrderShippingExcel } from '@/lib/excel';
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
  FileSpreadsheet
} from 'lucide-react';

interface OrderDetailModalProps {
  order: Order | null;
  isOpen: boolean;
  onClose: () => void;
  onOpenK80Bill: (order: Order) => void;
  onOpenBankOcr: (order: Order) => void;
  onOpenHTXSlipOcr: (order: Order) => void;
  isAdmin: boolean;
}

export const OrderDetailModal: React.FC<OrderDetailModalProps> = ({
  order,
  isOpen,
  onClose,
  onOpenK80Bill,
  onOpenBankOcr,
  onOpenHTXSlipOcr,
  isAdmin,
}) => {
  const [activeTab, setActiveTab] = useState<'info' | 'payments' | 'htx'>('info');
  const [selectedImage, setSelectedImage] = useState<string | null>(null);

  if (!isOpen || !order) return null;

  const statusBadge = getOrderStatusBadge(order.status);
  const payBadge = getPaymentStatusBadge(order.paymentStatus);

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/65 backdrop-blur-sm p-2 sm:p-4 overflow-y-auto">
      <div className="bg-white rounded-xl sm:rounded-2xl shadow-2xl max-w-4xl w-full max-h-[96vh] sm:max-h-[92vh] flex flex-col border border-emerald-100 overflow-hidden">
        
        {/* Header Modal */}
        <div className="flex items-center justify-between px-3.5 sm:px-6 py-2.5 sm:py-4 bg-gradient-to-r from-emerald-800 to-emerald-950 text-white shrink-0">
          <div className="flex items-center gap-2 sm:gap-3 min-w-0">
            <div className="w-8 h-8 sm:w-10 sm:h-10 rounded-lg sm:rounded-xl bg-white/10 flex items-center justify-center font-bold font-mono text-emerald-300 text-xs sm:text-sm shrink-0">
              #{order.orderCode.slice(-3)}
            </div>
            <div className="min-w-0">
              <div className="flex items-center gap-1.5 flex-wrap">
                <h3 className="font-bold text-sm sm:text-base leading-tight">#{order.orderCode}</h3>
                <span className={`px-1.5 py-0.2 rounded-full text-[9px] font-bold border ${statusBadge.color}`}>
                  {statusBadge.label}
                </span>
                <span className={`px-1.5 py-0.2 rounded-full text-[9px] font-semibold border ${payBadge.color}`}>
                  {payBadge.label}
                </span>
              </div>
              <p className="text-[11px] text-emerald-200/80 truncate mt-0.5">
                Khách: <strong className="text-white">{order.customer.name}</strong> • {order.customer.phone}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-1.5 sm:gap-2 shrink-0">
            {/* Nút Xuất Excel Giao Vận */}
            <button
              onClick={() => exportSingleOrderShippingExcel(order)}
              className="px-2.5 sm:px-3 py-1.5 bg-emerald-900/90 hover:bg-emerald-950 text-white text-xs font-bold rounded-lg flex items-center gap-1 transition-colors border border-emerald-600/50"
              title="Xuất phiếu điều phối giao vận khách hàng ra file Excel"
            >
              <FileSpreadsheet className="w-3.5 h-3.5 text-emerald-300" /> <span className="hidden sm:inline">Excel Giao Vận</span>
            </button>

            <button
              onClick={() => onOpenK80Bill(order)}
              className="px-2.5 sm:px-3 py-1.5 bg-emerald-700 hover:bg-emerald-600 text-white text-xs font-bold rounded-lg flex items-center gap-1 transition-colors shadow-xs"
            >
              <Printer className="w-3.5 h-3.5" /> <span className="hidden sm:inline">In/Chụp Bill</span>
            </button>
            <button onClick={onClose} className="p-1 rounded-full hover:bg-white/20 transition-colors">
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        {/* Tab switcher */}
        <div className="flex items-center px-3 sm:px-6 border-b border-gray-200 bg-gray-50 text-xs font-bold overflow-x-auto">
          <button
            onClick={() => setActiveTab('info')}
            className={`py-2.5 sm:py-3 px-3 sm:px-4 border-b-2 whitespace-nowrap transition-colors ${
              activeTab === 'info'
                ? 'border-emerald-700 text-emerald-900 bg-white'
                : 'border-transparent text-gray-500 hover:text-gray-900'
            }`}
          >
            Thông Tin Đơn & Khách Hàng
          </button>

          <button
            onClick={() => setActiveTab('payments')}
            className={`py-3 px-4 border-b-2 flex items-center gap-1.5 transition-colors ${
              activeTab === 'payments'
                ? 'border-emerald-700 text-emerald-900 bg-white'
                : 'border-transparent text-gray-500 hover:text-gray-900'
            }`}
          >
            Lịch Sử Đặt Cọc & Thanh Toán ({order.payments?.length || 0})
          </button>

          {isAdmin && (
            <button
              onClick={() => setActiveTab('htx')}
              className={`py-3 px-4 border-b-2 flex items-center gap-1.5 transition-colors ${
                activeTab === 'htx'
                  ? 'border-teal-700 text-teal-900 bg-white'
                  : 'border-transparent text-gray-500 hover:text-gray-900'
              }`}
            >
              <ShieldAlert className="w-3.5 h-3.5 text-teal-600" />
              Phiếu HTX & Giá Nhập Nội Bộ ({order.htxSlips?.length || 0})
            </button>
          )}
        </div>

        {/* Modal Body */}
        <div className="flex-1 overflow-y-auto p-3.5 sm:p-6 space-y-4 sm:space-y-6">
          {activeTab === 'info' && (
            <>
              {/* Cảnh báo chế độ khách xem nếu không phải admin */}
              {!isAdmin && (
                <div className="p-3 bg-emerald-50 rounded-xl border border-emerald-200 text-xs text-emerald-900">
                  ✓ Chế độ nhân viên / khách hàng: Toàn bộ thông tin giá nhập từ HTX và tỷ suất lợi nhuận đã được ẩn an toàn.
                </div>
              )}

              {/* Grid Thông tin Khách hàng & Vận chuyển */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="p-4 bg-gray-50 rounded-xl border border-gray-200 space-y-2 text-xs">
                  <h4 className="font-bold text-gray-900 flex items-center gap-1.5 text-sm border-b pb-1.5 border-gray-200">
                    <User className="w-4 h-4 text-emerald-700" /> Thông Tin Khách Nhận
                  </h4>
                  <div className="flex justify-between">
                    <span className="text-gray-500">Tên khách:</span>
                    <span className="font-bold text-gray-900">{order.customer.name}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-gray-500">Số điện thoại:</span>
                    <span className="font-semibold text-gray-900">{order.customer.phone}</span>
                  </div>
                  <div>
                    <span className="text-gray-500 block">Địa chỉ:</span>
                    <span className="text-gray-800 font-medium">{order.customer.address}</span>
                  </div>
                  <div className="flex justify-between pt-1 border-t border-gray-200">
                    <span className="text-gray-500">Ngày đặt hàng:</span>
                    <span>{formatDateTime(order.createdAt)}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-gray-500">Ngày giao dự kiến:</span>
                    <span className="font-bold text-indigo-700">{formatDate(order.expectedDeliveryDate)}</span>
                  </div>
                </div>

                <div className="p-4 bg-gray-50 rounded-xl border border-gray-200 space-y-2 text-xs">
                  <h4 className="font-bold text-gray-900 flex items-center gap-1.5 text-sm border-b pb-1.5 border-gray-200">
                    <Truck className="w-4 h-4 text-emerald-700" /> Vận Chuyển Đơn Hàng
                  </h4>
                  <div className="flex justify-between">
                    <span className="text-gray-500">Có vận chuyển:</span>
                    <span className="font-bold">{order.shipping?.hasShipping ? 'Có' : 'Không (Nhận tại chỗ)'}</span>
                  </div>
                  {order.shipping?.hasShipping && (
                    <>
                      <div className="flex justify-between">
                        <span className="text-gray-500">Bên chịu cước:</span>
                        <span className="font-bold text-emerald-800">
                          {order.shipping.payer === 'customer' ? 'Khách hàng thanh toán' : 'TAYNA hỗ trợ cước ship'}
                        </span>
                      </div>
                      <div className="flex justify-between">
                        <span className="text-gray-500">Phí ship báo khách:</span>
                        <span className="font-bold">
                          {order.shipping.payer === 'customer' ? formatCurrency(order.shipping.customerShippingFee) : '0 đ (Miễn phí)'}
                        </span>
                      </div>
                      <div className="flex justify-between">
                        <span className="text-gray-500">Đơn vị vận chuyển:</span>
                        <span>{order.shipping.carrierName || 'Nhà xe / Shipper'}</span>
                      </div>
                      {order.shipping.trackingCode && (
                        <div className="flex justify-between">
                          <span className="text-gray-500">Mã vận đơn:</span>
                          <span className="font-mono font-bold">{order.shipping.trackingCode}</span>
                        </div>
                      )}
                      {order.shipping.note && (
                        <div className="text-[11px] text-gray-500 italic pt-1 border-t border-gray-200">
                          {order.shipping.note}
                        </div>
                      )}
                    </>
                  )}
                </div>
              </div>

              {/* Bảng Chi tiết sản phẩm */}
              <div>
                <h4 className="font-bold text-gray-900 text-sm mb-2">Chi Tiết Sản Phẩm Đơn Hàng</h4>
                <div className="border border-gray-200 rounded-xl overflow-hidden">
                  <table className="w-full text-left text-xs">
                    <thead className="bg-gray-100 text-gray-700 font-bold">
                      <tr>
                        <th className="p-3">Sản phẩm</th>
                        <th className="p-3">Quy cách</th>
                        <th className="p-3 text-center">Số lượng</th>
                        <th className="p-3 text-center">Tổng trọng lượng</th>
                        <th className="p-3 text-right">Đơn giá bán</th>
                        <th className="p-3 text-right">Thành tiền</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-gray-100">
                      {order.items.map((item, idx) => (
                        <tr key={idx}>
                          <td className="p-3 font-semibold text-gray-900">{item.productName}</td>
                          <td className="p-3 text-gray-600">{item.packageSpec}</td>
                          <td className="p-3 text-center font-bold">{item.quantity}</td>
                          <td className="p-3 text-center font-medium text-indigo-700">
                            {item.totalWeight} {item.productType === 'gift_box' ? 'hộp' : 'kg'}
                          </td>
                          <td className="p-3 text-right text-gray-700">{formatCurrency(item.unitPrice)}</td>
                          <td className="p-3 text-right font-bold text-emerald-950">{formatCurrency(item.totalPrice)}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>

              {/* TỔNG KẾT TÀI CHÍNH & LỢI NHUẬN */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {/* Cột Khách Hàng */}
                <div className="p-4 bg-emerald-50/60 rounded-xl border border-emerald-200 space-y-2 text-xs">
                  <h4 className="font-bold text-emerald-950 text-sm border-b pb-1.5 border-emerald-200">
                    Tổng Kết Thanh Toán Khách Hàng
                  </h4>
                  <div className="flex justify-between">
                    <span className="text-gray-600">Tổng tiền hàng:</span>
                    <span className="font-semibold">{formatCurrency(order.totalItemAmount)}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-gray-600">Phí vận chuyển khách chịu:</span>
                    <span className="font-semibold">
                      {order.shipping?.hasShipping && order.shipping.payer === 'customer'
                        ? formatCurrency(order.shipping.customerShippingFee)
                        : '0 đ'}
                    </span>
                  </div>
                  <div className="flex justify-between text-sm font-bold text-emerald-950 pt-1 border-t border-emerald-200">
                    <span>Tổng khách phải trả:</span>
                    <span className="text-emerald-800">{formatCurrency(order.totalPayableByCustomer)}</span>
                  </div>
                  <div className="flex justify-between text-emerald-700 font-semibold">
                    <span>- Đã thanh toán / Đặt cọc:</span>
                    <span>{formatCurrency(order.totalPaid)}</span>
                  </div>
                  <div className="flex justify-between text-sm font-black text-rose-600 pt-1 border-t border-emerald-200">
                    <span>CÒN PHẢI THU (CÔNG NỢ):</span>
                    <span>{formatCurrency(order.remainingBalance)}</span>
                  </div>
                </div>

                {/* Cột Nội Bộ Admin: Giá vốn & Lợi Nhuận */}
                {isAdmin ? (
                  <div className="p-4 bg-teal-950 text-white rounded-xl space-y-2 text-xs">
                    <h4 className="font-bold text-teal-300 text-sm border-b pb-1.5 border-teal-800 flex items-center justify-between">
                      <span>Tính Toán Lợi Nhuận Nội Bộ</span>
                      <span className="text-[10px] bg-red-500 text-white px-2 py-0.5 rounded uppercase font-mono">
                        Tuyệt Mật
                      </span>
                    </h4>
                    <div className="flex justify-between text-gray-300">
                      <span>Doanh thu bán hàng:</span>
                      <span className="font-semibold text-white">{formatCurrency(order.totalItemAmount)}</span>
                    </div>
                    <div className="flex justify-between text-gray-300">
                      <span>- Tổng giá vốn nhập (HTX):</span>
                      <span className="font-semibold text-amber-300">{formatCurrency(order.totalCostAmount)}</span>
                    </div>
                    <div className="flex justify-between text-emerald-400 font-bold pt-1 border-t border-teal-800">
                      <span>= Lợi nhuận gộp:</span>
                      <span>{formatCurrency(order.grossProfit)}</span>
                    </div>
                    <div className="flex justify-between text-gray-300">
                      <span>- Phí ship TAYNA chịu:</span>
                      <span>{formatCurrency(order.taynaShippingCost)}</span>
                    </div>
                    <div className="flex justify-between text-base font-black text-amber-400 pt-1 border-t border-teal-800">
                      <span>= LỢI NHUẬN RÒNG:</span>
                      <span>{formatCurrency(order.netProfit)}</span>
                    </div>
                    <div className="text-[10px] text-teal-300/80 italic pt-1">
                      {order.status === 'delivered' ? '✓ Đơn đã giao: Đã ghi nhận lợi nhuận chính thức' : '⏳ Đơn chưa giao: Lợi nhuận dự kiến'}
                    </div>
                  </div>
                ) : (
                  <div className="p-4 bg-gray-50 rounded-xl border border-gray-200 flex flex-col justify-center items-center text-center text-xs text-gray-500">
                    <ShieldAlert className="w-8 h-8 text-gray-400 mb-2" />
                    <p className="font-bold text-gray-700">Dữ liệu giá vốn & lợi nhuận được bảo mật</p>
                    <p className="text-[11px] mt-1">Chỉ Quản trị viên (Admin) mới có quyền truy cập module này.</p>
                  </div>
                )}
              </div>
            </>
          )}

          {/* TAB PAYMENTS: Lịch sử đặt cọc & thanh toán */}
          {activeTab === 'payments' && (
            <div className="space-y-4">
              <div className="flex items-center justify-between">
                <div>
                  <h4 className="font-bold text-gray-900 text-sm">Các Khoản Đặt Cọc & Thanh Toán</h4>
                  <p className="text-xs text-gray-500">
                    Một đơn hàng có thể thanh toán nhiều lần. Hỗ trợ AI đọc ảnh chuyển khoản ngân hàng.
                  </p>
                </div>
                <button
                  onClick={() => onOpenBankOcr(order)}
                  className="px-3.5 py-2 bg-emerald-700 hover:bg-emerald-800 text-white rounded-xl text-xs font-bold flex items-center gap-1.5 shadow transition-colors"
                >
                  <Sparkles className="w-4 h-4 text-amber-300" />
                  + Tải Ảnh Chuyển Khoản (AI OCR)
                </button>
              </div>

              {(!order.payments || order.payments.length === 0) ? (
                <div className="p-8 text-center text-gray-500 border-2 border-dashed border-gray-200 rounded-xl">
                  Chưa có giao dịch đặt cọc hoặc thanh toán nào được ghi nhận cho đơn hàng này.
                </div>
              ) : (
                <div className="space-y-3">
                  {order.payments.map((p, idx) => (
                    <div key={p.id || idx} className="p-4 bg-gray-50 rounded-xl border border-gray-200 flex flex-wrap items-center justify-between gap-4">
                      <div className="flex items-start gap-3">
                        <div className="w-10 h-10 rounded-xl bg-emerald-100 text-emerald-800 flex items-center justify-center font-bold">
                          <CreditCard className="w-5 h-5" />
                        </div>
                        <div>
                          <div className="flex items-center gap-2">
                            <span className="font-bold text-gray-900 text-sm">
                              {p.isDeposit ? 'Tiền đặt cọc' : 'Thanh toán đợt sau'}
                            </span>
                            <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-emerald-100 text-emerald-800">
                              ✓ Đã xác minh
                            </span>
                          </div>
                          <div className="text-xs text-gray-600 mt-0.5">
                            {formatDateTime(p.date)} • Người chuyển: <strong>{p.payerName || order.customer.name}</strong>
                          </div>
                          <div className="text-[11px] text-gray-500 font-mono mt-0.5">
                            Mã GD: {p.transactionCode || 'N/A'} {p.bankName ? `(${p.bankName})` : ''}
                          </div>
                          {p.content && (
                            <div className="text-[11px] text-gray-500 italic mt-0.5">
                              Nội dung: {p.content}
                            </div>
                          )}
                        </div>
                      </div>

                      <div className="flex items-center gap-3">
                        <div className="text-right">
                          <div className="text-base font-black text-emerald-800">
                            +{formatCurrency(p.amount)}
                          </div>
                          <div className="text-[10px] text-gray-400">
                            {p.paymentMethod === 'bank_transfer' ? 'Chuyển khoản' : (p.paymentMethod === 'cash' ? 'Tiền mặt' : 'Khác')}
                          </div>
                        </div>

                        {p.receiptImageUrl && (
                          <button
                            onClick={() => setSelectedImage(p.receiptImageUrl!)}
                            className="p-1.5 bg-white border border-gray-200 rounded-lg hover:border-emerald-500 transition-colors"
                            title="Xem ảnh chứng từ chuyển khoản"
                          >
                            <img src={p.receiptImageUrl} alt="Receipt" className="w-8 h-8 object-cover rounded" />
                          </button>
                        )}
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}

          {/* TAB HTX: Phiếu giao hàng HTX & Giá vốn (Nội bộ) */}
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
                <button
                  onClick={() => onOpenHTXSlipOcr(order)}
                  className="px-3.5 py-2 bg-teal-800 hover:bg-teal-900 text-white rounded-xl text-xs font-bold flex items-center gap-1.5 shadow transition-colors"
                >
                  <Layers className="w-4 h-4 text-emerald-400" />
                  + Thêm Phiếu HTX (AI OCR)
                </button>
              </div>

              {(!order.htxSlips || order.htxSlips.length === 0) ? (
                <div className="p-8 text-center text-gray-500 border-2 border-dashed border-teal-200 rounded-xl bg-teal-50/30">
                  <p className="font-medium text-teal-900">Chưa có phiếu giao hàng HTX nào được gắn vào đơn này.</p>
                  <p className="text-xs text-gray-500 mt-1">
                    Đơn hàng hiện đang tạm tính theo giá vốn tiêu chuẩn ({formatCurrency(order.totalCostAmount)}).
                  </p>
                </div>
              ) : (
                <div className="space-y-3">
                  {order.htxSlips.map((s, idx) => (
                    <div key={s.id || idx} className="p-4 bg-teal-50/50 rounded-xl border border-teal-200 space-y-2">
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <div>
                          <div className="flex items-center gap-2">
                            <span className="font-mono font-bold text-teal-950 text-xs">
                              {s.slipCode}
                            </span>
                            <span className="font-semibold text-emerald-800 text-xs">
                              • {s.supplierName}
                            </span>
                            <span className="px-2 py-0.2 rounded-full text-[10px] font-bold bg-teal-100 text-teal-800">
                              ✓ Đã duyệt
                            </span>
                          </div>
                          <div className="text-[11px] text-gray-500 mt-0.5">
                            Ngày giao: {formatDate(s.deliveryDate)} • Người nhận: {s.receiverName}
                          </div>
                        </div>

                        <div className="text-right">
                          <div className="text-base font-black text-teal-950">
                            {formatCurrency(s.totalCost)}
                          </div>
                          <div className="text-[11px] text-teal-700 font-semibold">
                            {s.quantityKg} kg x {formatCurrency(s.costPricePerKg)}/kg
                          </div>
                        </div>
                      </div>

                      {s.varianceNote && (
                        <div className="p-2 bg-amber-50 rounded-lg border border-amber-200 text-[11px] text-amber-900 flex items-center gap-1.5">
                          <AlertTriangle className="w-3.5 h-3.5 text-amber-600 shrink-0" />
                          <span>{s.varianceNote}</span>
                        </div>
                      )}

                      {s.note && (
                        <div className="text-[11px] text-gray-600 italic">
                          Ghi chú: {s.note}
                        </div>
                      )}

                      {s.slipImageUrl && (
                        <div className="pt-2">
                          <button
                            onClick={() => setSelectedImage(s.slipImageUrl!)}
                            className="text-xs text-teal-800 hover:underline flex items-center gap-1 font-semibold"
                          >
                            <ExternalLink className="w-3.5 h-3.5" /> Xem ảnh phiếu giao hàng HTX
                          </button>
                        </div>
                      )}
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}
        </div>

        {/* Footer */}
        <div className="p-4 bg-gray-50 border-t border-gray-200 flex justify-end">
          <button
            onClick={onClose}
            className="px-5 py-2 bg-gray-200 hover:bg-gray-300 text-gray-800 font-bold rounded-xl text-xs transition-colors"
          >
            Đóng
          </button>
        </div>
      </div>

      {/* Modal Zoom Xem Ảnh */}
      {selectedImage && (
        <div 
          onClick={() => setSelectedImage(null)}
          className="fixed inset-0 z-60 bg-black/80 flex items-center justify-center p-4 cursor-zoom-out"
        >
          <img src={selectedImage} alt="Zoom" className="max-w-2xl max-h-[85vh] rounded-xl object-contain shadow-2xl" />
        </div>
      )}
    </div>
  );
};
