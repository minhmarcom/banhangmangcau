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
  Banknote
} from 'lucide-react';

interface PaymentRecordModalProps {
  order: Order | null;
  isOpen: boolean;
  onClose: () => void;
  onSuccess: (txData: any) => void;
}

export const PaymentRecordModal: React.FC<PaymentRecordModalProps> = ({
  order,
  isOpen,
  onClose,
  onSuccess,
}) => {
  const [amount, setAmount] = useState<number>(0);
  const [isDeposit, setIsDeposit] = useState<boolean>(false);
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

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!amount || amount <= 0) {
      setErrorMessage('Vui lòng nhập số tiền hợp lệ lớn hơn 0');
      return;
    }

    try {
      setIsSubmitting(true);
      setErrorMessage(null);

      const idempotencyKey = `tx-${order.orderCode}-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;

      const res = await fetch('/api/payments', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          orderId: order.id,
          amount: amount,
          paymentMethod: paymentMethod,
          isDeposit: isDeposit,
          transactionDate: new Date(transactionDate).toISOString(),
          payerName: payerName || order.customer?.name,
          note: note || (isDeposit ? 'Thu tiền đặt cọc' : 'Thu tiền thanh toán'),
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
              <h3 className="font-bold text-sm leading-tight">Ghi Nhận Thu Tiền / Đặt Cọc</h3>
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
        <form onSubmit={handleSubmit} className="p-4 sm:p-5 space-y-4 text-xs">
          
          {/* Card tóm tắt công nợ hiện tại */}
          <div className="p-3 bg-slate-50 rounded-xl border border-slate-200/80 space-y-1.5">
            <div className="flex justify-between text-slate-500">
              <span>Tổng giá trị đơn:</span>
              <span className="font-bold text-slate-900">{formatCurrency(order.totalPayableByCustomer)}</span>
            </div>
            <div className="flex justify-between text-emerald-700">
              <span>Đã thu trước đó:</span>
              <span className="font-bold">{formatCurrency(order.totalPaid)}</span>
            </div>
            <div className="flex justify-between pt-1 border-t border-slate-200 text-rose-700 font-bold text-sm">
              <span>CÒN PHẢI THU:</span>
              <span>{formatCurrency(remaining)}</span>
            </div>
          </div>

          {/* Chọn Loại Giao Dịch: Đặt cọc / Thanh toán */}
          <div>
            <label className="font-bold text-slate-800 block mb-1.5">Loại giao dịch thu:</label>
            <div className="grid grid-cols-2 gap-2">
              <button
                type="button"
                onClick={() => setIsDeposit(true)}
                className={`py-2 px-3 rounded-xl font-bold flex items-center justify-center gap-1.5 border transition-all ${
                  isDeposit
                    ? 'bg-amber-500 text-white border-amber-600 shadow-sm'
                    : 'bg-white text-slate-700 border-slate-200 hover:bg-slate-50'
                }`}
              >
                <Coins className="w-3.5 h-3.5" />
                <span>Tiền Đặt Cọc</span>
              </button>

              <button
                type="button"
                onClick={() => setIsDeposit(false)}
                className={`py-2 px-3 rounded-xl font-bold flex items-center justify-center gap-1.5 border transition-all ${
                  !isDeposit
                    ? 'bg-emerald-800 text-white border-emerald-900 shadow-sm'
                    : 'bg-white text-slate-700 border-slate-200 hover:bg-slate-50'
                }`}
              >
                <Banknote className="w-3.5 h-3.5" />
                <span>Thanh Toán Đợt Này</span>
              </button>
            </div>
          </div>

          {/* Nhập số tiền thu */}
          <div>
            <div className="flex items-center justify-between mb-1">
              <label className="font-bold text-slate-800">
                Số tiền thu thực tế (VNĐ) <span className="text-rose-500">*</span>:
              </label>
              {remaining > 0 && (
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
              {[500000, 1000000, 2000000, 5000000].map((val) => (
                <button
                  key={val}
                  type="button"
                  onClick={() => handleQuickAmount(val)}
                  className="px-2.5 py-1 bg-slate-100 hover:bg-slate-200 active:scale-95 text-slate-700 font-bold rounded-lg text-[10.5px] whitespace-nowrap transition-all"
                >
                  +{val / 1000}k
                </button>
              ))}
            </div>
          </div>

          {/* Phương thức thanh toán */}
          <div>
            <label className="font-bold text-slate-800 block mb-1.5">Phương thức thanh toán:</label>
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
              <label className="font-bold text-slate-800 block mb-1">Ngày thu:</label>
              <input
                type="date"
                value={transactionDate}
                onChange={(e) => setTransactionDate(e.target.value)}
                className="w-full px-2.5 py-2 border border-slate-300 rounded-xl font-medium"
              />
            </div>
            <div>
              <label className="font-bold text-slate-800 block mb-1">Người nộp tiền:</label>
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
            <label className="font-bold text-slate-800 block mb-1">Ghi chú (nếu có):</label>
            <input
              type="text"
              placeholder="Ví dụ: Khách cọc trước 50%, chuyển khoản VCB..."
              value={note}
              onChange={(e) => setNote(e.target.value)}
              className="w-full px-3 py-2 border border-slate-300 rounded-xl"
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
                  <span>Xác Nhận Thu Tiền</span>
                </>
              )}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
