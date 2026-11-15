'use client';

import React, { useState } from 'react';
import { Order } from '@/types';
import { formatCurrency } from '@/lib/utils';
import { 
  X, 
  CreditCard, 
  Coins, 
  Calendar, 
  User, 
  FileText, 
  Check, 
  Loader2, 
  AlertCircle,
  Banknote,
  Package,
  RotateCcw,
  Sparkles
} from 'lucide-react';

interface PaymentRecordModalProps {
  order: Order | null;
  isOpen: boolean;
  onClose: () => void;
  onSuccess: (txData: any) => void;
}

type TxCategory = 'deposit' | 'payment' | 'extra_fee' | 'refund';

export const PaymentRecordModal: React.FC<PaymentRecordModalProps> = ({
  order,
  isOpen,
  onClose,
  onSuccess,
}) => {
  const [category, setCategory] = useState<TxCategory>('payment');
  const [amount, setAmount] = useState<number>(0);
  const [paymentMethod, setPaymentMethod] = useState<'bank_transfer' | 'cash' | 'momo' | 'other'>('bank_transfer');
  const [transactionDate, setTransactionDate] = useState<string>(new Date().toISOString().split('T')[0]);
  const [payerName, setPayerName] = useState<string>('');
  const [note, setNote] = useState<string>('');
  const [isSubmitting, setIsSubmitting] = useState<boolean>(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  if (!isOpen || !order) return null;

  const remaining = order.remainingBalance > 0 ? order.remainingBalance : 0;

  const handleQuickAmount = (val: number) => {
    setAmount(val);
  };

  const handleSelectPresetNote = (presetNote: string, presetAmount?: number) => {
    setNote(presetNote);
    if (presetAmount) {
      setAmount(presetAmount);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!amount || amount <= 0) {
      setErrorMessage('Vui lòng nhập số tiền hợp lệ lớn hơn 0');
      return;
    }

    try {
      setIsSubmitting(true);
      setErrorMessage(null);

      const isDeposit = category === 'deposit';
      const transactionType = category === 'refund' ? 'refund' : 'payment';
      const defaultNote = 
        category === 'deposit' ? 'Tiền đặt cọc đơn hàng' :
        category === 'extra_fee' ? 'Phụ thu phát sinh' :
        category === 'refund' ? 'Giảm trừ hao hụt / hoàn tiền' : 'Thanh toán tiền hàng';

      const idempotencyKey = `tx-${order.orderCode}-${category}-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;

      const res = await fetch('/api/payments', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          orderId: order.id,
          amount: amount,
          paymentMethod: paymentMethod,
          isDeposit: isDeposit,
          transactionType: transactionType,
          transactionDate: new Date(transactionDate).toISOString(),
          payerName: payerName || order.customer?.name,
          note: note || defaultNote,
          idempotencyKey: idempotencyKey,
        }),
      });

      const data = await res.json();
      if (!res.ok || !data.success) {
        throw new Error(data.error || 'Không thể ghi nhận thanh toán');
      }

      onSuccess(data);
      onClose();
    } catch (err: any) {
      console.error('Lỗi ghi nhận thanh toán:', err);
      setErrorMessage(err.message || 'Lỗi server, vui lòng thử lại');
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="fixed inset-0 z-60 flex items-center justify-center bg-black/70 backdrop-blur-sm p-3 sm:p-4 overflow-y-auto">
      <div className="relative bg-white rounded-2xl shadow-2xl max-w-md w-full border border-emerald-100 overflow-hidden animate-fade-in">
        
        {/* Header */}
        <div className="px-5 py-3.5 bg-gradient-to-r from-emerald-800 to-teal-950 text-white flex items-center justify-between">
          <div className="flex items-center gap-2">
            <div className="w-8 h-8 rounded-xl bg-white/10 flex items-center justify-center text-emerald-300">
              <Coins className="w-4 h-4" />
            </div>
            <div>
              <h3 className="font-bold text-sm leading-tight">Ghi Nhận Giao Dịch Tài Chính</h3>
              <p className="text-[11px] text-emerald-200/80">#{order.orderCode} • {order.customer?.name}</p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="p-1 rounded-full hover:bg-white/20 text-white/80 hover:text-white transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Form Body */}
        <form onSubmit={handleSubmit} className="p-4 sm:p-5 space-y-3.5 text-xs">
          
          {/* Card tóm tắt công nợ hiện tại */}
          <div className="p-3 bg-slate-50 rounded-xl border border-slate-200/80 space-y-1.5">
            <div className="flex justify-between text-slate-500">
              <span>Tổng giá trị đơn:</span>
              <span className="font-bold text-slate-900">{formatCurrency(order.totalPayableByCustomer)}</span>
            </div>
            <div className="flex justify-between text-emerald-700">
              <span>Đã thu thực tế:</span>
              <span className="font-bold">{formatCurrency(order.totalPaid)}</span>
            </div>
            <div className="flex justify-between pt-1 border-t border-slate-200 text-rose-700 font-bold text-sm">
              <span>CÒN PHẢI THU:</span>
              <span>{formatCurrency(remaining)}</span>
            </div>
          </div>

          {/* Chọn Phân Loại Thu / Chi 4 Mục Rõ Ràng */}
          <div>
            <label className="font-bold text-slate-800 block mb-1.5">Phân loại nghiệp vụ thu chi:</label>
            <div className="grid grid-cols-2 gap-2">
              <button
                type="button"
                onClick={() => {
                  setCategory('payment');
                  setNote('');
                }}
                className={`py-2 px-2.5 rounded-xl font-bold flex items-center justify-center gap-1.5 border transition-all text-xs ${
                  category === 'payment'
                    ? 'bg-emerald-800 text-white border-emerald-900 shadow-sm'
                    : 'bg-white text-slate-700 border-slate-200 hover:bg-slate-50'
                }`}
              >
                <Banknote className="w-3.5 h-3.5" />
                <span>Thanh Toán Đợt Này</span>
              </button>

              <button
                type="button"
                onClick={() => {
                  setCategory('deposit');
                  setNote('Tiền đặt cọc đơn hàng');
                }}
                className={`py-2 px-2.5 rounded-xl font-bold flex items-center justify-center gap-1.5 border transition-all text-xs ${
                  category === 'deposit'
                    ? 'bg-amber-500 text-white border-amber-600 shadow-sm'
                    : 'bg-white text-slate-700 border-slate-200 hover:bg-slate-50'
                }`}
              >
                <Coins className="w-3.5 h-3.5" />
                <span>Tiền Đặt Cọc</span>
              </button>

              <button
                type="button"
                onClick={() => {
                  setCategory('extra_fee');
                  setNote('Phụ thu thùng xốp & bảo quản');
                  if (!amount) setAmount(50000);
                }}
                className={`py-2 px-2.5 rounded-xl font-bold flex items-center justify-center gap-1.5 border transition-all text-xs ${
                  category === 'extra_fee'
                    ? 'bg-blue-700 text-white border-blue-800 shadow-sm'
                    : 'bg-white text-slate-700 border-slate-200 hover:bg-slate-50'
                }`}
              >
                <Package className="w-3.5 h-3.5" />
                <span>Phụ Thu Phát Sinh</span>
              </button>

              <button
                type="button"
                onClick={() => {
                  setCategory('refund');
                  setNote('Giảm trừ hao hụt cân nặng');
                }}
                className={`py-2 px-2.5 rounded-xl font-bold flex items-center justify-center gap-1.5 border transition-all text-xs ${
                  category === 'refund'
                    ? 'bg-rose-700 text-white border-rose-800 shadow-sm'
                    : 'bg-white text-slate-700 border-slate-200 hover:bg-slate-50'
                }`}
              >
                <RotateCcw className="w-3.5 h-3.5" />
                <span>Giảm Trừ / Hoàn Tiền</span>
              </button>
            </div>
          </div>

          {/* Gợi ý chọn nhanh cho Phụ thu phát sinh */}
          {category === 'extra_fee' && (
            <div className="p-2.5 bg-blue-50/70 rounded-xl border border-blue-200/80 space-y-1.5 animate-fade-in">
              <span className="text-[11px] font-bold text-blue-900 block">Khoản phụ thu phổ biến:</span>
              <div className="flex flex-wrap gap-1.5">
                {[
                  { label: 'Thùng xốp (+50k)', note: 'Phụ thu thùng xốp gửi xe xa', val: 50000 },
                  { label: 'Đá gel (+20k)', note: 'Phụ thu đá gel giữ lạnh', val: 20000 },
                  { label: 'Cước ship phụ (+40k)', note: 'Phụ cước xe trung chuyển', val: 40000 },
                  { label: 'Chọn quả VIP (+100k)', note: 'Phụ thu chọn trái mẫu cúng Rằm', val: 100000 },
                ].map((p, idx) => (
                  <button
                    key={idx}
                    type="button"
                    onClick={() => handleSelectPresetNote(p.note, p.val)}
                    className="px-2 py-1 bg-white hover:bg-blue-100 text-blue-800 border border-blue-300 rounded-lg text-[10.5px] font-semibold"
                  >
                    {p.label}
                  </button>
                ))}
              </div>
            </div>
          )}

          {/* Gợi ý chọn nhanh cho Giảm trừ hao hụt */}
          {category === 'refund' && (
            <div className="p-2.5 bg-rose-50/70 rounded-xl border border-rose-200/80 space-y-1.5 animate-fade-in">
              <span className="text-[11px] font-bold text-rose-900 block">Lý do giảm trừ:</span>
              <div className="flex flex-wrap gap-1.5">
                {[
                  { label: 'Hao hụt cân nặng (-50k)', note: 'Giảm trừ hao hụt cân nặng thực tế', val: 50000 },
                  { label: 'Bù trừ quả dập xe (-100k)', note: 'Giảm trừ quả dập trong quá trình vận chuyển', val: 100000 },
                  { label: 'Chiết khấu thân thiết (-50k)', note: 'Ưu đãi giảm giá khách thân thiết', val: 50000 },
                ].map((p, idx) => (
                  <button
                    key={idx}
                    type="button"
                    onClick={() => handleSelectPresetNote(p.note, p.val)}
                    className="px-2 py-1 bg-white hover:bg-rose-100 text-rose-800 border border-rose-300 rounded-lg text-[10.5px] font-semibold"
                  >
                    {p.label}
                  </button>
                ))}
              </div>
            </div>
          )}

          {/* Nhập số tiền thu */}
          <div>
            <div className="flex items-center justify-between mb-1">
              <label className="font-bold text-slate-800">
                {category === 'refund' ? 'Số tiền giảm trừ / hoàn lại (VNĐ)' : 'Số tiền thực tế (VNĐ)'} <span className="text-rose-500">*</span>:
              </label>
              {remaining > 0 && category !== 'refund' && (
                <button
                  type="button"
                  onClick={() => handleQuickAmount(remaining)}
                  className="text-[11px] text-emerald-700 font-bold hover:underline"
                >
                  Thu hết nợ ({formatCurrency(remaining)})
                </button>
              )}
            </div>
            <input
              type="number"
              min="1000"
              step="1000"
              placeholder="Ví dụ: 500000"
              value={amount || ''}
              onChange={(e) => setAmount(Number(e.target.value))}
              className="w-full px-3 py-2.5 rounded-xl border border-slate-300 text-sm font-black text-slate-900 focus:ring-2 focus:ring-emerald-700/20 focus:border-emerald-700"
              required
            />

            {/* Nút bấm chọn nhanh số tiền */}
            <div className="flex items-center gap-1.5 mt-2 overflow-x-auto no-scrollbar">
              {[50000, 100000, 200000, 500000, 1000000, 2000000].map((val) => (
                <button
                  key={val}
                  type="button"
                  onClick={() => handleQuickAmount(val)}
                  className="px-2.5 py-1 bg-slate-100 hover:bg-slate-200 active:scale-95 text-slate-700 font-bold rounded-lg text-[10.5px] whitespace-nowrap transition-all"
                >
                  +{val >= 1000000 ? `${val / 1000000}tr` : `${val / 1000}k`}
                </button>
              ))}
            </div>
          </div>

          {/* Phương thức thanh toán */}
          <div>
            <label className="font-bold text-slate-800 block mb-1.5">Hình thức:</label>
            <div className="grid grid-cols-2 gap-2">
              <button
                type="button"
                onClick={() => setPaymentMethod('bank_transfer')}
                className={`py-2 px-3 rounded-xl font-bold flex items-center justify-center gap-1.5 border transition-all ${
                  paymentMethod === 'bank_transfer'
                    ? 'bg-blue-700 text-white border-blue-800 shadow-sm'
                    : 'bg-white text-slate-700 border-slate-200 hover:bg-slate-50'
                }`}
              >
                <CreditCard className="w-3.5 h-3.5" />
                <span>Chuyển Khoản (MBBank)</span>
              </button>

              <button
                type="button"
                onClick={() => setPaymentMethod('cash')}
                className={`py-2 px-3 rounded-xl font-bold flex items-center justify-center gap-1.5 border transition-all ${
                  paymentMethod === 'cash'
                    ? 'bg-slate-800 text-white border-slate-900 shadow-sm'
                    : 'bg-white text-slate-700 border-slate-200 hover:bg-slate-50'
                }`}
              >
                <Banknote className="w-3.5 h-3.5" />
                <span>Tiền Mặt Trực Tiếp</span>
              </button>
            </div>
          </div>

          {/* Ngày thu & Người nộp */}
          <div className="grid grid-cols-2 gap-2">
            <div>
              <label className="font-bold text-slate-800 block mb-1">Ngày giao dịch:</label>
              <input
                type="date"
                value={transactionDate}
                onChange={(e) => setTransactionDate(e.target.value)}
                className="w-full px-2.5 py-2 border border-slate-300 rounded-xl font-medium"
              />
            </div>
            <div>
              <label className="font-bold text-slate-800 block mb-1">Người giao dịch:</label>
              <input
                type="text"
                placeholder={order.customer?.name || 'Tên người nộp'}
                value={payerName}
                onChange={(e) => setPayerName(e.target.value)}
                className="w-full px-2.5 py-2 border border-slate-300 rounded-xl font-medium"
              />
            </div>
          </div>

          {/* Ghi chú giao dịch */}
          <div>
            <label className="font-bold text-slate-800 block mb-1">Diễn giải / Ghi chú:</label>
            <input
              type="text"
              placeholder="Ví dụ: Phụ thu thùng xốp đóng gói, bớt hao hụt quả dập..."
              value={note}
              onChange={(e) => setNote(e.target.value)}
              className="w-full px-3 py-2 border border-slate-300 rounded-xl font-medium"
            />
          </div>

          {/* Cảnh báo lỗi nếu có */}
          {errorMessage && (
            <div className="p-2.5 bg-rose-50 border border-rose-200 text-rose-800 rounded-xl flex items-center gap-1.5 text-xs">
              <AlertCircle className="w-4 h-4 shrink-0 text-rose-600" />
              <span>{errorMessage}</span>
            </div>
          )}

          {/* Nút bấm Lưu */}
          <div className="flex items-center gap-2 pt-2 border-t border-slate-100">
            <button
              type="button"
              onClick={onClose}
              disabled={isSubmitting}
              className="py-2.5 px-4 bg-slate-100 hover:bg-slate-200 text-slate-700 font-bold rounded-xl transition-all"
            >
              Hủy
            </button>
            <button
              type="submit"
              disabled={isSubmitting}
              className="flex-1 py-2.5 bg-gradient-to-r from-emerald-800 to-teal-900 hover:from-emerald-900 hover:to-teal-950 text-white font-bold rounded-xl flex items-center justify-center gap-1.5 shadow-md shadow-emerald-900/20 active:scale-98 transition-all disabled:opacity-50"
            >
              {isSubmitting ? (
                <>
                  <Loader2 className="w-4 h-4 animate-spin" />
                  <span>Đang ghi nhận...</span>
                </>
              ) : (
                <>
                  <Check className="w-4 h-4 stroke-[3]" />
                  <span>
                    {category === 'refund' ? 'Xác Nhận Giảm Trừ' : 'Xác Nhận Thu Tiền'}
                  </span>
                </>
              )}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
