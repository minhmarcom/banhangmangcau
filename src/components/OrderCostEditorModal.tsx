'use client';

import React, { useState, useEffect } from 'react';
import { Order, OrderItem } from '@/types';
import { formatCurrency } from '@/lib/utils';
import { 
  X, 
  DollarSign, 
  Truck, 
  TrendingUp, 
  Package, 
  Check, 
  Loader2, 
  AlertCircle,
  Percent,
  Calculator,
  Layers
} from 'lucide-react';

interface OrderCostEditorModalProps {
  order: Order | null;
  isOpen: boolean;
  onClose: () => void;
  onSuccess: (updatedOrder: Order) => void;
}

export const OrderCostEditorModal: React.FC<OrderCostEditorModalProps> = ({
  order,
  isOpen,
  onClose,
  onSuccess,
}) => {
  // Khởi tạo state giá vốn từng item và chi phí nội bộ (luôn gọi hook vô điều kiện ở cấp component)
  const [items, setItems] = useState<OrderItem[]>([]);
  const [customTotalCost, setCustomTotalCost] = useState<number>(0);
  const [otherInternalCosts, setOtherInternalCosts] = useState<number>(0);
  const [taynaShippingCost, setTaynaShippingCost] = useState<number>(0);
  const [isSubmitting, setIsSubmitting] = useState<boolean>(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  useEffect(() => {
    if (isOpen && order) {
      const initialItems = (order.items || []).map((i) => ({
        ...i,
        costPricePerUnit: i.costPricePerUnit || 0,
        totalCostPrice: i.totalCostPrice || ((i.costPricePerUnit || 0) * (i.totalWeight || i.quantity || 1)),
      }));
      setItems(initialItems);
      setCustomTotalCost(order.totalCostAmount || initialItems.reduce((s, i) => s + (i.totalCostPrice || 0), 0));
      setOtherInternalCosts(order.otherInternalCosts || 0);
      setTaynaShippingCost(order.taynaShippingCost || 0);
      setErrorMessage(null);
      setIsSubmitting(false);
    }
  }, [isOpen, order]);

  // Khi thay đổi giá vốn của 1 item
  const handleItemCostChange = (idx: number, unitCost: number) => {
    const updated = [...items];
    const item = updated[idx];
    const weightOrQty = item.totalWeight || item.quantity || 1;
    const itemTotalCost = unitCost * weightOrQty;

    updated[idx] = {
      ...item,
      costPricePerUnit: unitCost,
      totalCostPrice: itemTotalCost,
    };
    setItems(updated);

    // Tự động tính lại tổng vốn
    const newTotal = updated.reduce((s, it) => s + (it.totalCostPrice || 0), 0);
    setCustomTotalCost(newTotal);
  };

  // Tính toán lời lỗ tức thời
  const revenue = order?.totalPayableByCustomer || 0;
  const grossProfit = revenue - customTotalCost;
  const netProfit = grossProfit - taynaShippingCost - otherInternalCosts;
  const profitMargin = revenue > 0 ? ((netProfit / revenue) * 100).toFixed(1) : '0.0';

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!order) return;

    try {
      setIsSubmitting(true);
      setErrorMessage(null);

      const res = await fetch('/api/costs', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          orderId: order.id,
          totalCostAmount: customTotalCost,
          taynaShippingCost: taynaShippingCost,
          otherInternalCosts: otherInternalCosts,
          itemsCostJson: items,
          performedBy: 'Admin TAYNA',
        }),
      });

      const data = await res.json();
      if (!res.ok || !data.success) {
        throw new Error(data.error || 'Không thể lưu giá vốn');
      }

      const updatedOrder: Order = {
        ...order,
        items: items,
        totalCostAmount: customTotalCost,
        taynaShippingCost: taynaShippingCost,
        otherInternalCosts: otherInternalCosts,
        grossProfit: grossProfit,
        netProfit: netProfit,
      };

      onSuccess(updatedOrder);
      onClose();
    } catch (err: any) {
      console.error('Lỗi lưu giá vốn:', err);
      setErrorMessage(err.message || 'Lỗi lưu thông tin');
    } finally {
      setIsSubmitting(false);
    }
  };

  if (!isOpen || !order) return null;

  return (
    <div className="fixed inset-0 z-60 flex items-center justify-center bg-black/75 backdrop-blur-sm p-3 sm:p-4 overflow-y-auto">
      <div className="relative bg-white rounded-2xl shadow-2xl max-w-lg w-full max-h-[95vh] flex flex-col border border-emerald-100 overflow-hidden animate-fade-in">
        
        {/* Header */}
        <div className="px-5 py-3.5 bg-gradient-to-r from-teal-900 to-emerald-950 text-white flex items-center justify-between shrink-0">
          <div className="flex items-center gap-2">
            <div className="w-8 h-8 rounded-xl bg-white/10 flex items-center justify-center text-teal-300">
              <Calculator className="w-4 h-4" />
            </div>
            <div>
              <h3 className="font-bold text-sm leading-tight">Cập Nhật Giá Vốn & Tính Lời Lỗ Thực Tế</h3>
              <p className="text-[11px] text-teal-200/80">#{order.orderCode} • Giá cắt vườn theo ngày</p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="p-1 rounded-full hover:bg-white/20 text-white/80 hover:text-white transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Body Form */}
        <form onSubmit={handleSubmit} className="p-4 sm:p-5 overflow-y-auto flex-1 space-y-4 text-xs">
          
          {/* 1. BẢNG TÍNH LỜI LỖ DỰ KIẾN TỨC THỜI (LIVE METRICS) */}
          <div className="p-3.5 bg-gradient-to-br from-slate-900 to-teal-950 text-white rounded-2xl shadow-sm space-y-2">
            <div className="flex items-center justify-between border-b border-teal-800/80 pb-2">
              <span className="text-[11px] font-bold text-teal-300 uppercase tracking-wider">
                Kết Quả Kinh Doanh Thực Tế
              </span>
              <span className="text-[11px] font-mono text-emerald-400 bg-emerald-950/80 px-2 py-0.5 rounded-lg border border-emerald-700/50">
                Biên lãi: {profitMargin}%
              </span>
            </div>

            <div className="grid grid-cols-2 gap-2 text-xs pt-1">
              <div>
                <span className="text-slate-400 text-[11px] block">Doanh thu bán:</span>
                <span className="font-bold text-white text-sm">{formatCurrency(revenue)}</span>
              </div>
              <div>
                <span className="text-slate-400 text-[11px] block">- Giá vốn nông sản:</span>
                <span className="font-bold text-amber-300 text-sm">{formatCurrency(customTotalCost)}</span>
              </div>
              <div className="pt-1 border-t border-slate-800">
                <span className="text-slate-400 text-[11px] block">= Lợi nhuận gộp:</span>
                <span className={`font-bold text-sm ${grossProfit >= 0 ? 'text-emerald-400' : 'text-rose-400'}`}>
                  {formatCurrency(grossProfit)}
                </span>
              </div>
              <div className="pt-1 border-t border-slate-800">
                <span className="text-teal-300 text-[11px] font-bold block">= LỢI NHUẬN RÒNG:</span>
                <span className={`font-black text-base ${netProfit >= 0 ? 'text-amber-400' : 'text-rose-400'}`}>
                  {formatCurrency(netProfit)}
                </span>
              </div>
            </div>
          </div>

          {/* 2. SỬA GIÁ VỐN TỪNG MẶT HÀNG TRONG ĐƠN */}
          <div className="space-y-2">
            <label className="font-bold text-slate-900 flex items-center justify-between">
              <span>Giá vốn nhập tại vườn của từng mặt hàng:</span>
              <span className="text-[11px] text-slate-400 font-normal">Sửa đơn giá để tự nhân</span>
            </label>

            <div className="space-y-2 border border-slate-200 rounded-xl p-2.5 bg-slate-50/60">
              {items.map((item, idx) => (
                <div key={idx} className="p-2.5 bg-white rounded-xl border border-slate-200/80 space-y-1.5 shadow-2xs">
                  <div className="flex items-center justify-between font-bold text-slate-900">
                    <span className="truncate pr-2">{item.productName}</span>
                    <span className="font-mono text-emerald-800 text-xs">
                      {item.quantity} {item.packageSpec || 'thùng'}
                    </span>
                  </div>

                  <div className="grid grid-cols-2 gap-2 items-center pt-1 border-t border-slate-100">
                    <div>
                      <span className="text-[10.5px] text-slate-500 block">Đơn giá nhập vườn (VNĐ):</span>
                      <input
                        type="number"
                        min="0"
                        step="1000"
                        value={item.costPricePerUnit || ''}
                        onChange={(e) => handleItemCostChange(idx, Number(e.target.value))}
                        placeholder="VD: 45000"
                        className="w-full px-2.5 py-1.5 border border-slate-300 rounded-lg text-xs font-bold text-slate-900 focus:ring-1 focus:ring-teal-700"
                      />
                    </div>

                    <div className="text-right">
                      <span className="text-[10.5px] text-slate-500 block">Tổng vốn mặt hàng:</span>
                      <span className="font-black text-slate-900 text-xs">
                        {formatCurrency(item.totalCostPrice)}
                      </span>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* 3. NHẬP NHANH TỔNG GIÁ VỐN NẾU MUA SỈ CẢ CHUYẾN */}
          <div>
            <div className="flex items-center justify-between mb-1">
              <label className="font-bold text-slate-900">
                Tổng giá vốn nông sản cả chuyến (VNĐ):
              </label>
              <button
                type="button"
                onClick={() => {
                  const sumItems = items.reduce((s, it) => s + (it.totalCostPrice || 0), 0);
                  setCustomTotalCost(sumItems);
                }}
                className="text-[11px] text-teal-700 font-bold hover:underline"
              >
                Tự cộng từ mặt hàng
              </button>
            </div>
            <input
              type="number"
              min="0"
              step="1000"
              value={customTotalCost || ''}
              onChange={(e) => setCustomTotalCost(Number(e.target.value))}
              placeholder="VD: 1500000"
              className="w-full px-3 py-2 border border-slate-300 rounded-xl text-sm font-black text-slate-900 focus:ring-2 focus:ring-teal-700/20 focus:border-teal-700"
            />
          </div>

          {/* 4. CÁC CHI PHÍ NỘI BỘ PHÁT SINH KHÁC */}
          <div className="grid grid-cols-2 gap-2.5">
            <div>
              <label className="font-bold text-slate-800 block mb-1">
                Chi phí phụ phát sinh (VNĐ):
              </label>
              <input
                type="number"
                min="0"
                step="1000"
                value={otherInternalCosts || ''}
                onChange={(e) => setOtherInternalCosts(Number(e.target.value))}
                placeholder="Thùng, rơm, đá gel..."
                className="w-full px-2.5 py-2 border border-slate-300 rounded-xl font-bold"
              />
              <span className="text-[10px] text-slate-400 block mt-0.5">Băng keo, đá gel, xe ôm...</span>
            </div>

            <div>
              <label className="font-bold text-slate-800 block mb-1">
                Cước ship TAYNA chịu (VNĐ):
              </label>
              <input
                type="number"
                min="0"
                step="1000"
                value={taynaShippingCost || ''}
                onChange={(e) => setTaynaShippingCost(Number(e.target.value))}
                placeholder="VD: 50000"
                className="w-full px-2.5 py-2 border border-slate-300 rounded-xl font-bold"
              />
              <span className="text-[10px] text-slate-400 block mt-0.5">Nếu shop bao ship cho khách</span>
            </div>
          </div>

          {/* Cảnh báo lỗi nếu có */}
          {errorMessage && (
            <div className="p-2.5 bg-rose-50 border border-rose-200 text-rose-800 rounded-xl flex items-center gap-1.5 text-xs">
              <AlertCircle className="w-4 h-4 shrink-0 text-rose-600" />
              <span>{errorMessage}</span>
            </div>
          )}

          {/* Nút hành động */}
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
              className="flex-1 py-2.5 bg-gradient-to-r from-teal-800 to-emerald-900 hover:from-teal-900 text-white font-bold rounded-xl flex items-center justify-center gap-1.5 shadow-md shadow-teal-900/20 active:scale-98 transition-all disabled:opacity-50"
            >
              {isSubmitting ? (
                <>
                  <Loader2 className="w-4 h-4 animate-spin" />
                  <span>Đang tính toán & lưu...</span>
                </>
              ) : (
                <>
                  <Check className="w-4 h-4 stroke-[3]" />
                  <span>Lưu Giá Vốn & Cập Nhật Lời Lỗ</span>
                </>
              )}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
