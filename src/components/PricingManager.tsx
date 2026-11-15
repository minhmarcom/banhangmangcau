'use client';

import React, { useState } from 'react';
import { PricingTier, PricingHistory } from '@/types';
import { formatCurrency, formatDate, formatDateTime } from '@/lib/utils';
import { Tag, Plus, Edit2, History, Check, X, ShieldAlert } from 'lucide-react';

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
    setEditNote(tier.shippingSupportNote);
    setEditReason('Cập nhật chính sách giá mùa vụ');
  };

  const handleSaveEdit = () => {
    if (!editingTier) return;
    const updated: PricingTier = {
      ...editingTier,
      price: editPrice,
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
                <div key={h.id} className="p-2.5 bg-white rounded-lg border border-amber-100 text-xs flex justify-between items-center">
                  <div>
                    <span className="font-semibold text-gray-800">{h.productName}</span>:
                    <span className="text-gray-500 line-through ml-1">{formatCurrency(h.oldPrice)}</span>
                    <span className="text-emerald-700 font-bold ml-1">→ {formatCurrency(h.newPrice)}</span>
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
                  <span>Giá vốn: <strong className="text-gray-700">{formatCurrency(tier.defaultCostPrice)}</strong></span>
                  <span className="text-emerald-700 font-medium">Lãi gộp: ~{formatCurrency(tier.price - tier.defaultCostPrice)}</span>
                </div>
              )}
            </div>

            {isAdmin && (
              <div className="mt-2.5 pt-2 border-t border-gray-100 flex justify-end">
                <button
                  onClick={() => handleStartEdit(tier)}
                  className="px-2.5 py-1 bg-gray-50 hover:bg-emerald-50 text-gray-700 hover:text-emerald-800 border border-gray-200 rounded-md text-xs font-semibold flex items-center gap-1 transition-colors"
                >
                  <Edit2 className="w-3 h-3" /> Sửa giá
                </button>
              </div>
            )}
          </div>
        ))}
      </div>

      {/* Modal Sửa Giá Tier */}
      {editingTier && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-sm p-4">
          <div className="bg-white rounded-2xl max-w-md w-full p-6 shadow-2xl border border-emerald-100">
            <h3 className="font-bold text-base text-gray-900 mb-1">
              Chỉnh Sửa Bảng Giá: {editingTier.productName}
            </h3>
            <p className="text-xs text-gray-500 mb-4">{editingTier.packageSpec}</p>

            <div className="space-y-3">
              <div>
                <label className="block text-xs font-semibold text-gray-700 mb-1">
                  Đơn giá bán mới (VNĐ)
                </label>
                <input
                  type="number"
                  step="1000"
                  value={editPrice}
                  onChange={(e) => setEditPrice(Number(e.target.value))}
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg text-sm font-bold text-emerald-800 focus:ring-2 focus:ring-emerald-500"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-gray-700 mb-1">
                  Chính sách / Điều kiện hỗ trợ ship
                </label>
                <input
                  type="text"
                  value={editNote}
                  onChange={(e) => setEditNote(e.target.value)}
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg text-xs focus:ring-2 focus:ring-emerald-500"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-gray-700 mb-1">
                  Lý do điều chỉnh (Lưu vào lịch sử)
                </label>
                <input
                  type="text"
                  value={editReason}
                  onChange={(e) => setEditReason(e.target.value)}
                  placeholder="Ví dụ: Giảm giá trợ giá vụ rộ, kích cầu..."
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg text-xs focus:ring-2 focus:ring-emerald-500"
                />
              </div>
            </div>

            <div className="mt-6 flex justify-end gap-2">
              <button
                onClick={() => setEditingTier(null)}
                className="px-4 py-2 border border-gray-300 rounded-xl text-xs font-semibold text-gray-700 hover:bg-gray-50"
              >
                Hủy
              </button>
              <button
                onClick={handleSaveEdit}
                className="px-4 py-2 bg-emerald-700 hover:bg-emerald-800 text-white rounded-xl text-xs font-bold"
              >
                Lưu Thay Đổi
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
