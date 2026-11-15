'use client';

import React, { useState } from 'react';
import { PricingTier, PricingHistory } from '@/types';
import { formatCurrency, formatDate, formatDateTime } from '@/lib/utils';
import { Tag, Plus, Edit2, History, Check, X, ShieldAlert, Calculator } from 'lucide-react';

interface PricingManagerProps {
  tiers: PricingTier[];
  history: PricingHistory[];
  onUpdateTier: (tier: PricingTier, reason: string) => void;
  onAddTier: (tier: PricingTier) => void;
  isAdmin: boolean;
}

export const PricingManager: React.FC<PricingManagerProps> = ({
  tiers,
  history,
  onUpdateTier,
  onAddTier,
  isAdmin,
}) => {
  const [editingTier, setEditingTier] = useState<PricingTier | null>(null);
  const [editPrice, setEditPrice] = useState<number>(0);
  const [editCostPrice, setEditCostPrice] = useState<number>(0);
  const [editNote, setEditNote] = useState<string>('');
  const [editReason, setEditReason] = useState<string>('Điều chỉnh giá theo thị trường');
  const [showHistory, setShowHistory] = useState<boolean>(false);

  // Thêm tier mới modal
  const [isAdding, setIsAdding] = useState(false);
  const [newProductName, setNewProductName] = useState('');
  const [newType, setNewType] = useState<'loai_1' | 'loai_2' | 'loai_3' | 'gift_box'>('loai_1');
  const [newSpec, setNewSpec] = useState('');
  const [newMinQty, setNewMinQty] = useState(1);
  const [newPrice, setNewPrice] = useState(100000);
  const [newCost, setNewCost] = useState(60000);
  const [newShipNote, setNewShipNote] = useState('');

  const handleStartEdit = (tier: PricingTier) => {
    if (!isAdmin) {
      alert('Chỉ tài khoản Quản trị viên (Admin) mới có quyền sửa bảng giá!');
      return;
    }
    setEditingTier(tier);
    setEditPrice(tier.price);
    setEditCostPrice(tier.defaultCostPrice || 0);
    setEditNote(tier.shippingSupportNote);
    setEditReason('Cập nhật chính sách giá & giá vốn mùa vụ');
  };

  const handleSaveEdit = () => {
    if (!editingTier) return;
    const updated: PricingTier = {
      ...editingTier,
      price: editPrice,
      defaultCostPrice: editCostPrice,
      shippingSupportNote: editNote,
    };
    onUpdateTier(updated, editReason);
    setEditingTier(null);
  };

  const handleSaveNew = () => {
    if (!newProductName.trim()) {
      alert('Vui lòng nhập tên sản phẩm');
      return;
    }
    const newTier: PricingTier = {
      id: 'tier-' + Date.now(),
      productName: newProductName,
      productType: newType,
      packageSpec: newSpec || 'Thùng tiêu chuẩn',
      minQuantity: newMinQty,
      unit: newType === 'gift_box' ? 'box' : 'kg',
      price: newPrice,
      defaultCostPrice: newCost,
      shippingSupportNote: newShipNote || 'Theo chính sách vận chuyển tiêu chuẩn',
    };
    onAddTier(newTier);
    setIsAdding(false);
    setNewProductName('');
  };

  return (
    <div className="space-y-3 sm:space-y-4">
      {/* Header Module Tinh Gọn */}
      <div className="flex flex-wrap items-center justify-between gap-2.5 bg-white p-3.5 sm:p-4 rounded-xl border border-gray-200/80 shadow-xs">
        <div>
          <h2 className="text-base sm:text-lg font-black text-gray-900 flex items-center gap-1.5 leading-tight">
            <Tag className="w-4 h-4 text-emerald-700" /> Bảng Giá Bán Mãng Cầu
          </h2>
          <p className="text-[11px] text-gray-500 mt-0.5">
            Bảng giá nội bộ tự động áp dụng khi tạo đơn hàng
          </p>
        </div>

        <div className="flex items-center gap-1.5">
          <button
            onClick={() => setShowHistory(!showHistory)}
            className="px-2.5 py-1.5 bg-gray-100 text-gray-700 hover:bg-gray-200 rounded-lg text-xs font-semibold flex items-center gap-1 transition-colors"
          >
            <History className="w-3.5 h-3.5 text-gray-500" />
            <span className="hidden sm:inline">{showHistory ? 'Ẩn Lịch Sử' : 'Lịch Sử Giá'}</span>
          </button>

          {isAdmin && (
            <button
              onClick={() => setIsAdding(true)}
              className="px-3 py-1.5 bg-emerald-700 hover:bg-emerald-800 text-white rounded-lg text-xs font-bold flex items-center gap-1 shadow-xs transition-colors"
            >
              <Plus className="w-3.5 h-3.5" />
              <span>Thêm Bậc Giá</span>
            </button>
          )}
        </div>
      </div>

      {/* Lịch sử thay đổi bảng giá (nếu bật) */}
      {showHistory && (
        <div className="bg-amber-50/50 p-4 rounded-2xl border border-amber-200">
          <h3 className="text-xs font-bold text-amber-900 mb-2 flex items-center gap-1.5">
            <History className="w-4 h-4 text-amber-700" /> Lịch sử điều chỉnh bảng giá
          </h3>
          {history.length === 0 ? (
            <p className="text-xs text-gray-500 italic">Chưa có lịch sử thay đổi bảng giá nào được ghi nhận.</p>
          ) : (
            <div className="space-y-2 max-h-48 overflow-y-auto">
              {history.map(h => (
                <div key={h.id} className="p-2.5 bg-white rounded-lg border border-amber-100 text-xs flex flex-wrap justify-between items-center gap-1">
                  <div>
                    <span className="font-semibold text-gray-800">{h.productName}</span>:
                    <span className="text-gray-500 line-through ml-1">{formatCurrency(h.oldPrice)}</span>
                    <span className="text-emerald-700 font-bold ml-1">→ {formatCurrency(h.newPrice)}</span>
                    {h.oldCostPrice !== undefined && h.newCostPrice !== undefined && h.oldCostPrice !== h.newCostPrice && (
                      <span className="text-amber-900 font-bold ml-1.5 bg-amber-100 px-1.5 py-0.5 rounded border border-amber-300">
                        Vốn: {formatCurrency(h.oldCostPrice)} → {formatCurrency(h.newCostPrice)}
                      </span>
                    )}
                    <span className="text-gray-500 italic ml-2">({h.reason})</span>
                  </div>
                  <div className="text-[10px] text-gray-400">
                    {formatDateTime(h.timestamp)} • Bởi: {h.updatedBy}
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* Danh sách Bảng giá chia theo Nhóm */}
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 sm:gap-3">
        {tiers.map((tier) => (
          <div
            key={tier.id}
            className="bg-white rounded-xl p-3.5 sm:p-4 border border-gray-200/80 shadow-xs flex flex-col justify-between"
          >
            <div>
              <div className="flex items-start justify-between gap-2">
                <div>
                  <span className="text-[9px] uppercase tracking-wider font-bold px-1.5 py-0.5 rounded bg-emerald-50 text-emerald-800 border border-emerald-200">
                    {tier.productType === 'gift_box' ? 'HỘP QUÀ TẶNG' : `LOẠI ${tier.productType.slice(-1)}`}
                  </span>
                  <h3 className="font-bold text-gray-900 text-sm mt-1">
                    {tier.productName}
                  </h3>
                  <p className="text-xs text-gray-500 font-medium">
                    Quy cách: <strong className="text-gray-800">{tier.packageSpec}</strong>
                  </p>
                </div>

                <div className="text-right shrink-0">
                  <div className="text-base sm:text-lg font-black text-emerald-800">
                    {formatCurrency(tier.price)}
                    <span className="text-[10px] font-normal text-gray-500">/{tier.unit === 'box' ? 'hộp' : 'kg'}</span>
                  </div>
                </div>
              </div>

              {/* Điều kiện ship */}
              <div className="mt-2.5 p-2 rounded-lg bg-gray-50 border border-gray-100 text-[11px] text-gray-700">
                <span className="font-semibold text-gray-900">Vận chuyển: </span>
                {tier.shippingSupportNote}
              </div>

              {/* Dữ liệu nội bộ (chỉ hiện với admin) */}
              {isAdmin && (
                <div className="mt-2 text-[10.5px] text-gray-500 flex items-center justify-between border-t border-gray-100 pt-1.5">
                  <span>Giá vốn HTX: <strong className="text-gray-900 font-bold">{formatCurrency(tier.defaultCostPrice)}</strong></span>
                  <span className="text-emerald-700 font-semibold">
                    Lãi gộp: ~{formatCurrency(tier.price - tier.defaultCostPrice)} ({tier.price > 0 ? Math.round(((tier.price - tier.defaultCostPrice) / tier.price) * 100) : 0}%)
                  </span>
                </div>
              )}
            </div>

            {isAdmin && (
              <div className="mt-2.5 pt-2 border-t border-gray-100 flex items-center justify-between gap-1.5">
                <span className="text-[10px] text-gray-400 italic">Áp dụng cho đơn mới</span>
                <button
                  onClick={() => handleStartEdit(tier)}
                  className="px-2.5 py-1.5 bg-emerald-50 hover:bg-emerald-100 text-emerald-800 border border-emerald-300 rounded-lg text-xs font-bold flex items-center gap-1 transition-all active:scale-95 shadow-xs"
                  title="Sửa giá bán và giá vốn nhập HTX"
                >
                  <Edit2 className="w-3 h-3 text-emerald-700" /> Sửa giá & vốn
                </button>
              </div>
            )}
          </div>
        ))}
      </div>

      {/* Modal Sửa Giá Tier & Giá Vốn */}
      {editingTier && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-sm p-3 sm:p-4 animate-fade-in">
          <div className="bg-white rounded-2xl max-w-lg w-full p-5 sm:p-6 shadow-2xl border border-emerald-100 max-h-[92vh] overflow-y-auto">
            <div className="flex items-start justify-between gap-2 mb-3">
              <div>
                <h3 className="font-bold text-base text-gray-900 leading-tight">
                  Chỉnh Sửa Giá Bán & Giá Vốn: {editingTier.productName}
                </h3>
                <p className="text-xs text-gray-500 mt-0.5">Quy cách: {editingTier.packageSpec}</p>
              </div>
              <button 
                onClick={() => setEditingTier(null)}
                className="p-1 rounded-full text-gray-400 hover:text-gray-600 hover:bg-gray-100"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="space-y-3.5">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                {/* 1. Giá bán mới */}
                <div>
                  <label className="block text-xs font-bold text-gray-800 mb-1">
                    Đơn giá bán mới (VNĐ)
                  </label>
                  <div className="relative">
                    <input
                      type="number"
                      step="1000"
                      value={editPrice}
                      onChange={(e) => setEditPrice(Number(e.target.value))}
                      className="w-full px-3 py-2 border border-emerald-300 rounded-xl text-sm font-black text-emerald-800 focus:ring-2 focus:ring-emerald-500 bg-emerald-50/30"
                    />
                    <span className="absolute right-3 top-2.5 text-xs text-gray-400 font-medium">đ/{editingTier.unit === 'box' ? 'hộp' : 'kg'}</span>
                  </div>
                </div>

                {/* 2. Giá vốn HTX mới */}
                <div>
                  <label className="block text-xs font-bold text-gray-800 mb-1 flex items-center justify-between">
                    <span>Đơn giá vốn HTX (VNĐ)</span>
                    <span className="text-[10px] bg-amber-100 text-amber-900 px-1.5 py-0.2 rounded font-bold">Nội bộ</span>
                  </label>
                  <div className="relative">
                    <input
                      type="number"
                      step="1000"
                      value={editCostPrice}
                      onChange={(e) => setEditCostPrice(Number(e.target.value))}
                      className="w-full px-3 py-2 border border-amber-300 rounded-xl text-sm font-black text-amber-900 focus:ring-2 focus:ring-amber-500 bg-amber-50/40"
                    />
                    <span className="absolute right-3 top-2.5 text-xs text-gray-400 font-medium">đ/{editingTier.unit === 'box' ? 'hộp' : 'kg'}</span>
                  </div>
                </div>
              </div>

              {/* Hộp xem trước Lợi nhuận gộp tức thời */}
              {(() => {
                const profit = editPrice - editCostPrice;
                const margin = editPrice > 0 ? Math.round((profit / editPrice) * 100) : 0;
                const isGood = margin >= 20;
                return (
                  <div className={`p-3 rounded-xl border flex items-center justify-between text-xs ${
                    isGood ? 'bg-emerald-50/80 border-emerald-200 text-emerald-950' : 'bg-amber-50/80 border-amber-200 text-amber-950'
                  }`}>
                    <div>
                      <span className="font-medium text-gray-600 block text-[11px]">Lãi gộp ước tính trên mỗi {editingTier.unit === 'box' ? 'hộp' : 'kg'}:</span>
                      <strong className="text-sm font-black text-emerald-800">{formatCurrency(profit)}</strong>
                    </div>
                    <div className="text-right">
                      <span className="text-[10px] text-gray-500 block">Biên lợi nhuận gộp</span>
                      <span className={`px-2 py-0.5 rounded-full font-black text-xs inline-block mt-0.5 ${
                        isGood ? 'bg-emerald-600 text-white' : 'bg-amber-600 text-white'
                      }`}>
                        {margin}%
                      </span>
                    </div>
                  </div>
                );
              })()}

              <div>
                <label className="block text-xs font-semibold text-gray-700 mb-1">
                  Chính sách / Điều kiện hỗ trợ ship
                </label>
                <input
                  type="text"
                  value={editNote}
                  onChange={(e) => setEditNote(e.target.value)}
                  className="w-full px-3 py-2 border border-gray-300 rounded-xl text-xs focus:ring-2 focus:ring-emerald-500"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-gray-700 mb-1">
                  Lý do điều chỉnh giá & giá vốn (Lưu nhật ký)
                </label>
                <input
                  type="text"
                  value={editReason}
                  onChange={(e) => setEditReason(e.target.value)}
                  placeholder="Ví dụ: HTX tăng giá đợt Rằm, Giảm giá kích cầu vụ rộ..."
                  className="w-full px-3 py-2 border border-gray-300 rounded-xl text-xs focus:ring-2 focus:ring-emerald-500"
                />
              </div>
            </div>

            <div className="mt-5 flex justify-end gap-2 border-t pt-3">
              <button
                onClick={() => setEditingTier(null)}
                className="px-4 py-2 border border-gray-300 rounded-xl text-xs font-semibold text-gray-700 hover:bg-gray-50 transition-colors"
              >
                Hủy
              </button>
              <button
                onClick={handleSaveEdit}
                className="px-4 py-2 bg-gradient-to-r from-emerald-700 to-teal-800 hover:from-emerald-800 hover:to-teal-900 text-white rounded-xl text-xs font-bold shadow-sm transition-all active:scale-95 flex items-center gap-1.5"
              >
                <Check className="w-4 h-4" />
                Lưu Bảng Giá & Giá Vốn
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Modal Thêm Bậc Giá Mới */}
      {isAdding && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-sm p-4">
          <div className="bg-white rounded-2xl max-w-md w-full p-6 shadow-2xl border border-emerald-100">
            <h3 className="font-bold text-base text-gray-900 mb-4">Thêm Sản Phẩm / Bậc Giá Mới</h3>

            <div className="space-y-3">
              <div>
                <label className="block text-xs font-semibold text-gray-700 mb-1">
                  Tên sản phẩm
                </label>
                <input
                  type="text"
                  value={newProductName}
                  onChange={(e) => setNewProductName(e.target.value)}
                  placeholder="Ví dụ: Mãng Cầu Bà Đen Tuyển Chọn Thùng VIP"
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg text-xs"
                />
              </div>

              <div className="grid grid-cols-2 gap-2">
                <div>
                  <label className="block text-xs font-semibold text-gray-700 mb-1">
                    Nhóm loại
                  </label>
                  <select
                    value={newType}
                    onChange={(e) => setNewType(e.target.value as any)}
                    className="w-full px-3 py-1.5 border border-gray-300 rounded-lg text-xs"
                  >
                    <option value="loai_1">Loại 1</option>
                    <option value="loai_2">Loại 2</option>
                    <option value="loai_3">Loại 3</option>
                    <option value="gift_box">Hộp Quà Tặng</option>
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-semibold text-gray-700 mb-1">
                    Quy cách
                  </label>
                  <input
                    type="text"
                    value={newSpec}
                    onChange={(e) => setNewSpec(e.target.value)}
                    placeholder="Thùng 10kg, Thùng 20kg..."
                    className="w-full px-3 py-1.5 border border-gray-300 rounded-lg text-xs"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-2">
                <div>
                  <label className="block text-xs font-semibold text-gray-700 mb-1">
                    Giá bán (VNĐ)
                  </label>
                  <input
                    type="number"
                    step="1000"
                    value={newPrice}
                    onChange={(e) => setNewPrice(Number(e.target.value))}
                    className="w-full px-3 py-1.5 border border-gray-300 rounded-lg text-xs font-bold text-emerald-800"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-gray-700 mb-1">
                    Giá vốn nội bộ (VNĐ)
                  </label>
                  <input
                    type="number"
                    step="1000"
                    value={newCost}
                    onChange={(e) => setNewCost(Number(e.target.value))}
                    className="w-full px-3 py-1.5 border border-gray-300 rounded-lg text-xs"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-gray-700 mb-1">
                  Chính sách vận chuyển
                </label>
                <input
                  type="text"
                  value={newShipNote}
                  onChange={(e) => setNewShipNote(e.target.value)}
                  placeholder="Ví dụ: Hỗ trợ 50% cước chành xe"
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg text-xs"
                />
              </div>
            </div>

            <div className="mt-6 flex justify-end gap-2">
              <button
                onClick={() => setIsAdding(false)}
                className="px-4 py-2 border border-gray-300 rounded-xl text-xs font-semibold text-gray-700 hover:bg-gray-50"
              >
                Hủy
              </button>
              <button
                onClick={handleSaveNew}
                className="px-4 py-2 bg-emerald-700 hover:bg-emerald-800 text-white rounded-xl text-xs font-bold"
              >
                Thêm Vào Bảng Giá
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
