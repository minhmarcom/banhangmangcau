'use client';

import React, { useState, useEffect } from 'react';
import { HTXInvoice } from '@/types';
import { formatCurrency, toVietnamDateKey } from '@/lib/utils';
import { X, Receipt, Calendar, DollarSign, FileText, Image as ImageIcon, Loader2, Check, Trash2 } from 'lucide-react';

interface HTXInvoiceModalProps {
  isOpen: boolean;
  editingInvoice?: HTXInvoice | null;
  onClose: () => void;
  onSave: (invoice: Partial<HTXInvoice>) => Promise<void>;
  onDelete?: (id: string) => Promise<void>;
}

export const HTXInvoiceModal: React.FC<HTXInvoiceModalProps> = ({
  isOpen,
  editingInvoice,
  onClose,
  onSave,
  onDelete,
}) => {
  const [invoiceDate, setInvoiceDate] = useState<string>('');
  const [amountInput, setAmountInput] = useState<string>('');
  const [note, setNote] = useState<string>('');
  const [slipImageUrl, setSlipImageUrl] = useState<string | undefined>(undefined);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  useEffect(() => {
    if (isOpen) {
      if (editingInvoice) {
        setInvoiceDate(editingInvoice.invoiceDate || toVietnamDateKey(new Date()));
        setAmountInput(editingInvoice.amount ? String(editingInvoice.amount) : '');
        setNote(editingInvoice.note || '');
        setSlipImageUrl(editingInvoice.slipImageUrl);
      } else {
        setInvoiceDate(toVietnamDateKey(new Date()));
        setAmountInput('');
        setNote('');
        setSlipImageUrl(undefined);
      }
      setErrorMsg(null);
      setIsSubmitting(false);
    }
  }, [isOpen, editingInvoice]);

  if (!isOpen) return null;

  const parsedAmount = Math.max(0, Number(amountInput.replace(/[^\d]/g, '')) || 0);

  const handleImageUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    // Nén nhẹ ảnh trước khi lưu để tải nhanh trên mobile
    const reader = new FileReader();
    reader.onload = (ev) => {
      const rawUrl = ev.target?.result as string;
      const img = new Image();
      img.onload = () => {
        const maxW = 900;
        const scale = img.width > maxW ? maxW / img.width : 1;
        const canvas = document.createElement('canvas');
        canvas.width = Math.round(img.width * scale);
        canvas.height = Math.round(img.height * scale);
        const ctx = canvas.getContext('2d');
        if (ctx) {
          ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
          setSlipImageUrl(canvas.toDataURL('image/jpeg', 0.72));
        } else {
          setSlipImageUrl(rawUrl);
        }
      };
      img.src = rawUrl;
    };
    reader.readAsDataURL(file);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!invoiceDate) {
      setErrorMsg('Vui lòng chọn ngày hóa đơn HTX.');
      return;
    }
    if (parsedAmount <= 0) {
      setErrorMsg('Vui lòng nhập số tiền trên hóa đơn HTX (> 0).');
      return;
    }

    try {
      setIsSubmitting(true);
      setErrorMsg(null);
      await onSave({
        id: editingInvoice?.id,
        invoiceDate,
        amount: parsedAmount,
        note: note.trim(),
        slipImageUrl,
      });
      onClose();
    } catch (err: any) {
      setErrorMsg(err?.message || 'Không thể lưu hóa đơn HTX, vui lòng thử lại.');
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleDeleteClick = async () => {
    if (!editingInvoice?.id || !onDelete) return;
    if (!window.confirm('Bạn có chắc muốn xóa tờ hóa đơn HTX này không?')) return;
    try {
      setIsSubmitting(true);
      await onDelete(editingInvoice.id);
      onClose();
    } catch (err: any) {
      setErrorMsg(err?.message || 'Lỗi khi xóa hóa đơn');
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/65 backdrop-blur-sm p-3 sm:p-4 overflow-y-auto">
      <div className="bg-white rounded-2xl shadow-2xl max-w-md w-full overflow-hidden border border-emerald-100 animate-fade-in">
        {/* Header */}
        <div className="bg-gradient-to-r from-emerald-900 to-teal-950 text-white px-4 py-3.5 flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <div className="w-8 h-8 rounded-xl bg-white/10 border border-white/20 flex items-center justify-center">
              <Receipt className="w-4 h-4 text-emerald-300" />
            </div>
            <div>
              <h3 className="font-bold text-sm sm:text-base leading-tight">
                {editingInvoice ? 'Sửa Hóa Đơn HTX' : 'Nhập Hóa Đơn Vốn HTX'}
              </h3>
              <p className="text-[11px] text-emerald-200/80">
                Nhập trực tiếp theo phiếu HTX • Tự trừ vào tổng bán ra
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-1.5 rounded-full hover:bg-white/20 transition-colors"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-4 space-y-3.5 text-xs">
          {errorMsg && (
            <div className="p-2.5 bg-rose-50 border border-rose-200 text-rose-700 rounded-xl font-semibold">
              {errorMsg}
            </div>
          )}

          {/* Ngày hóa đơn */}
          <div>
            <label className="block font-bold text-gray-700 mb-1 flex items-center gap-1.5">
              <Calendar className="w-3.5 h-3.5 text-emerald-700" />
              <span>Ngày trên hóa đơn HTX *</span>
            </label>
            <input
              type="date"
              value={invoiceDate}
              onChange={(e) => setInvoiceDate(e.target.value)}
              className="w-full px-3 py-2 bg-slate-50 border border-gray-300 rounded-xl font-semibold text-gray-900 focus:ring-2 focus:ring-emerald-600 focus:bg-white focus:outline-none"
              required
            />
          </div>

          {/* Số tiền trên hóa đơn */}
          <div>
            <label className="block font-bold text-gray-700 mb-1 flex items-center gap-1.5">
              <DollarSign className="w-3.5 h-3.5 text-emerald-700" />
              <span>Tổng tiền trên hóa đơn HTX (VNĐ) *</span>
            </label>
            <input
              type="text"
              inputMode="numeric"
              placeholder="Ví dụ: 1440000"
              value={amountInput}
              onChange={(e) => setAmountInput(e.target.value.replace(/[^\d]/g, ''))}
              className="w-full px-3 py-2.5 bg-slate-50 border border-gray-300 rounded-xl font-black text-base text-emerald-950 focus:ring-2 focus:ring-emerald-600 focus:bg-white focus:outline-none"
              required
            />
            {parsedAmount > 0 && (
              <div className="mt-1 text-[11px] font-bold text-emerald-700">
                Số tiền: {formatCurrency(parsedAmount)}
              </div>
            )}
          </div>

          {/* Ghi chú */}
          <div>
            <label className="block font-bold text-gray-700 mb-1 flex items-center gap-1.5">
              <FileText className="w-3.5 h-3.5 text-gray-500" />
              <span>Ghi chú ngắn (tùy chọn)</span>
            </label>
            <input
              type="text"
              placeholder="Ví dụ: 20 hộp H3Q hoặc 15kg Loại 1..."
              value={note}
              onChange={(e) => setNote(e.target.value)}
              className="w-full px-3 py-2 bg-slate-50 border border-gray-300 rounded-xl text-gray-800 focus:ring-2 focus:ring-emerald-600 focus:bg-white focus:outline-none"
            />
          </div>

          {/* Tải ảnh phiếu HTX (tùy chọn) */}
          <div>
            <label className="block font-bold text-gray-700 mb-1 flex items-center gap-1.5">
              <ImageIcon className="w-3.5 h-3.5 text-gray-500" />
              <span>Ảnh phiếu giao hàng HTX (tùy chọn)</span>
            </label>
            <div className="flex items-center gap-2">
              <label className="px-3 py-2 bg-slate-100 hover:bg-slate-200 text-slate-700 rounded-xl font-semibold cursor-pointer transition-colors">
                <span>{slipImageUrl ? 'Đổi ảnh khác' : 'Chọn ảnh phiếu'}</span>
                <input
                  type="file"
                  accept="image/*"
                  onChange={handleImageUpload}
                  className="hidden"
                />
              </label>
              {slipImageUrl && (
                <button
                  type="button"
                  onClick={() => setSlipImageUrl(undefined)}
                  className="text-rose-600 font-semibold hover:underline"
                >
                  Xóa ảnh
                </button>
              )}
            </div>
            {slipImageUrl && (
              <div className="mt-2 border border-gray-200 rounded-xl overflow-hidden max-h-40 bg-gray-50 flex justify-center">
                <img src={slipImageUrl} alt="Ảnh phiếu HTX" className="max-h-40 object-contain" />
              </div>
            )}
          </div>

          {/* Action Buttons */}
          <div className="pt-2 flex items-center justify-between gap-2 border-t border-gray-100">
            {editingInvoice && onDelete ? (
              <button
                type="button"
                onClick={handleDeleteClick}
                disabled={isSubmitting}
                className="px-3 py-2 bg-rose-50 hover:bg-rose-100 text-rose-700 rounded-xl font-bold flex items-center gap-1 transition-colors"
              >
                <Trash2 className="w-3.5 h-3.5" />
                <span>Xóa</span>
              </button>
            ) : (
              <div />
            )}

            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={onClose}
                disabled={isSubmitting}
                className="px-3.5 py-2 bg-gray-100 hover:bg-gray-200 text-gray-700 rounded-xl font-semibold transition-colors"
              >
                Hủy
              </button>
              <button
                type="submit"
                disabled={isSubmitting}
                className="px-4 py-2 bg-emerald-800 hover:bg-emerald-900 text-white rounded-xl font-bold flex items-center gap-1.5 shadow-sm transition-all active:scale-95 disabled:opacity-50"
              >
                {isSubmitting ? (
                  <>
                    <Loader2 className="w-3.5 h-3.5 animate-spin" />
                    <span>Đang lưu...</span>
                  </>
                ) : (
                  <>
                    <Check className="w-3.5 h-3.5" />
                    <span>Lưu Hóa Đơn HTX</span>
                  </>
                )}
              </button>
            </div>
          </div>
        </form>
      </div>
    </div>
  );
};
