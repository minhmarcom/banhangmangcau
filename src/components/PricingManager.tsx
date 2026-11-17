'use client';

import React, { useState, useMemo } from 'react';
import { PricingTier, PricingHistory } from '@/types';
import { formatCurrency, formatDateTime } from '@/lib/utils';
import { 
  Tag, 
  Plus, 
  Edit2, 
  History, 
  Check, 
  X, 
  Truck, 
  Gift, 
  Award, 
  Sparkles, 
  Package, 
  Info,
  Layers,
  ArrowRight
} from 'lucide-react';

interface PricingManagerProps {
  tiers: PricingTier[];
  history: PricingHistory[];
  onUpdateTier: (tier: PricingTier, reason: string) => void;
  onAddTier: (tier: PricingTier) => void;
  isAdmin: boolean;
}

// Hàm tính toán số liệu trọn gói theo kiện/thùng chuẩn xác theo bảng giá gốc NADAIBADEN
export const getTierPackageMetrics = (tier: PricingTier) => {
  if (tier.productType === 'gift_box') {
    const is10 = tier.packageSpec.toLowerCase().includes('10');
    const qty = is10 ? 10 : 5;
    const totalPrice = qty * tier.price;
    const totalCost = qty * (tier.defaultCostPrice || 0);
    const profit = totalPrice - totalCost;
    const margin = totalPrice > 0 ? Math.round((profit / totalPrice) * 100) : 0;
    return {
      specTitle: is10 ? '10 Hộp trở lên' : '5 Hộp',
      unitLabel: 'hộp',
      qty,
      totalWeight: qty,
      totalPrice,
      totalCost,
      profit,
      margin,
      packageLabel: is10 ? 'Trọn gói từ 10 Hộp' : 'Trọn gói 5 Hộp',
      formulaText: `${qty} hộp × ${formatCurrency(tier.price)}/hộp`,
      perUnitFormulaText: `${qty} hộp × ${formatCurrency(tier.defaultCostPrice || 0)}/hộp`,
    };
  }

  // loai_1, loai_2, loai_3
  let weight = 15;
  let boxCount = 1;
  let packageLabel = 'Trọn gói 1 Thùng 15kg';
  const spec = tier.packageSpec.toLowerCase();

  if (spec.includes('60kg') || spec.includes('4 thùng') || tier.productType === 'loai_3') {
    weight = 60;
    boxCount = tier.productType === 'loai_3' ? 1 : 4;
    packageLabel = tier.productType === 'loai_3' ? 'Trọn gói 1 Thùng 60kg' : 'Trọn gói 4 Thùng (60kg)';
  } else if (spec.includes('30kg') || spec.includes('2 thùng')) {
    weight = 30;
    boxCount = 2;
    packageLabel = 'Trọn gói 2 Thùng (30kg)';
  } else if (spec.includes('15kg')) {
    weight = 15;
    boxCount = 1;
    packageLabel = 'Trọn gói 1 Thùng 15kg';
  } else if (spec.includes('5kg')) {
    weight = 5;
    boxCount = 1;
    packageLabel = 'Trọn gói 1 Thùng 5kg';
  } else {
    weight = 15;
    boxCount = 1;
    packageLabel = 'Trọn gói 1 Thùng';
  }

  const totalPrice = weight * tier.price;
  const totalCost = weight * (tier.defaultCostPrice || 0);
  const profit = totalPrice - totalCost;
  const margin = totalPrice > 0 ? Math.round((profit / totalPrice) * 100) : 0;
  const perBoxPrice = boxCount > 1 ? Math.round(totalPrice / boxCount) : totalPrice;
  const perBoxCost = boxCount > 1 ? Math.round(totalCost / boxCount) : totalCost;

  return {
    specTitle: tier.packageSpec,
    unitLabel: 'kg',
    weight,
    boxCount,
    totalWeight: weight,
    totalPrice,
    totalCost,
    profit,
    margin,
    packageLabel,
    perBoxPrice,
    perBoxCost,
    formulaText: `${weight}kg × ${formatCurrency(tier.price)}/kg`,
    perUnitFormulaText: `${weight}kg × ${formatCurrency(tier.defaultCostPrice || 0)}/kg`,
  };
};

export const PricingManager: React.FC<PricingManagerProps> = ({
  tiers,
  history,
  onUpdateTier,
  onAddTier,
  isAdmin,
}) => {
  const [activeTab, setActiveTab] = useState<'all' | 'gift_box' | 'loai_1' | 'loai_2' | 'loai_3'>('all');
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

  // Phân chia 4 nhóm bảng giá theo đúng Poster gốc NADAIBADEN
  const groupedSections = useMemo(() => {
    const giftTiers = tiers.filter(t => t.productType === 'gift_box');
    const loai1Tiers = tiers.filter(t => t.productType === 'loai_1');
    const loai2Tiers = tiers.filter(t => t.productType === 'loai_2');
    const loai3Tiers = tiers.filter(t => t.productType === 'loai_3');

    return [
      {
        id: 'gift_box' as const,
        sectionNumber: '1',
        title: 'HỘP QUÀ TẶNG CAO CẤP',
        subtitle: '5 Hộp (+ship 10k/hộp) • 10 Hộp trở lên (FREESHIP TÂY NINH)',
        badge: 'OCOP 5 Sao • Quà Biếu Sang Trọng',
        icon: Gift,
        headerBg: 'bg-gradient-to-r from-amber-700 via-amber-800 to-amber-950 text-white',
        borderAccent: 'border-amber-200',
        cardBg: 'hover:border-amber-400',
        badgeBg: 'bg-amber-100 text-amber-900 border-amber-300',
        highlightColor: 'text-amber-900',
        packageBg: 'bg-amber-50/80 border-amber-200',
        tiers: giftTiers,
      },
      {
        id: 'loai_1' as const,
        sectionNumber: '2',
        title: 'MÃNG CẦU LOẠI 1 (VIP)',
        subtitle: 'Thùng 5kg & 15kg (100k/kg) • 2 Thùng 15kg (80k/kg) • 4 Thùng 15kg trở lên (70k/kg)',
        badge: 'Trái Lớn Đều Đẹp • Mắt Nở Đều • Chuẩn Vị Tây Ninh',
        icon: Award,
        headerBg: 'bg-gradient-to-r from-emerald-800 via-emerald-900 to-emerald-950 text-white',
        borderAccent: 'border-emerald-200',
        cardBg: 'hover:border-emerald-500',
        badgeBg: 'bg-emerald-100 text-emerald-900 border-emerald-300',
        highlightColor: 'text-emerald-900',
        packageBg: 'bg-emerald-50/80 border-emerald-200',
        tiers: loai1Tiers,
      },
      {
        id: 'loai_2' as const,
        sectionNumber: '3',
        title: 'MÃNG CẦU LOẠI 2 (CHẤT LƯỢNG CAO)',
        subtitle: 'Thùng 5kg & 15kg (80k/kg) • 2 Thùng 15kg (70k/kg) • 4 Thùng 15kg trở lên (60k/kg)',
        badge: 'Trái Vừa Đều • Ngọt Đậm Đà • Cơm Dày Ít Hạt',
        icon: Sparkles,
        headerBg: 'bg-gradient-to-r from-teal-800 via-teal-900 to-cyan-950 text-white',
        borderAccent: 'border-teal-200',
        cardBg: 'hover:border-teal-500',
        badgeBg: 'bg-teal-100 text-teal-900 border-teal-300',
        highlightColor: 'text-teal-900',
        packageBg: 'bg-teal-50/80 border-teal-200',
        tiers: loai2Tiers,
      },
      {
        id: 'loai_3' as const,
        sectionNumber: '4',
        title: 'MÃNG CẦU LOẠI 3 (SỈ THÙNG LỚN)',
        subtitle: 'Thùng 60kg (40k/kg) • Chỉ nhận thùng 60kg tại vườn hoặc gửi chành xe',
        badge: 'Sỉ Số Lượng Lớn • Làm Sinh Tố / Chế Biến / Quán Ăn',
        icon: Package,
        headerBg: 'bg-gradient-to-r from-slate-800 via-slate-900 to-zinc-950 text-white',
        borderAccent: 'border-slate-200',
        cardBg: 'hover:border-slate-500',
        badgeBg: 'bg-slate-100 text-slate-800 border-slate-300',
        highlightColor: 'text-slate-900',
        packageBg: 'bg-slate-50/80 border-slate-200',
        tiers: loai3Tiers,
      },
    ];
  }, [tiers]);

  // Bộ lọc theo tab
  const visibleSections = useMemo(() => {
    if (activeTab === 'all') return groupedSections;
    return groupedSections.filter(s => s.id === activeTab);
  }, [activeTab, groupedSections]);

  return (
    <div className="space-y-4">
      {/* 1. HEADER CHÍNH: THEO BẢNG GIÁ CHUẨN NADAIBADEN */}
      <div className="bg-gradient-to-r from-emerald-950 via-emerald-900 to-teal-950 text-white p-4 sm:p-5 rounded-2xl border border-emerald-800 shadow-md">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <div className="flex items-center gap-2">
              <span className="px-2 py-0.5 rounded-full bg-amber-400 text-gray-950 text-[10px] font-black uppercase tracking-wider">
                NADAIBADEN
              </span>
              <span className="text-emerald-300 text-xs font-semibold">
                Mãng Cầu Sạch • Ngọt Thanh Tự Nhiên • Chuẩn Vị Tây Ninh
              </span>
            </div>
            <h1 className="text-lg sm:text-2xl font-black text-white tracking-tight mt-1">
              Bảng Giá Bán Mãng Cầu Bà Đen
            </h1>
            <p className="text-xs text-emerald-200/90 mt-0.5">
              Phân loại 4 nhóm chuẩn theo áp phích chính thức • Tự động tính giá trọn gói thùng & đơn vị kg/hộp
            </p>
          </div>

          <div className="flex items-center gap-2">
            <button
              onClick={() => setShowHistory(!showHistory)}
              className="px-3 py-2 bg-white/10 hover:bg-white/20 text-white rounded-xl text-xs font-bold flex items-center gap-1.5 transition-colors border border-white/10 shadow-xs"
            >
              <History className="w-4 h-4 text-emerald-300" />
              <span>{showHistory ? 'Ẩn Lịch Sử Giá' : 'Lịch Sử Thay Giá'}</span>
            </button>

            {isAdmin && (
              <button
                onClick={() => setIsAdding(true)}
                className="px-3.5 py-2 bg-gradient-to-r from-amber-500 to-amber-600 hover:from-amber-600 hover:to-amber-700 text-gray-950 rounded-xl text-xs font-black flex items-center gap-1.5 shadow-sm transition-all active:scale-95"
              >
                <Plus className="w-4 h-4 stroke-[3]" />
                <span>Thêm Bậc Giá Mới</span>
              </button>
            )}
          </div>
        </div>

        {/* TAB BỘ LỌC 4 PHÂN LOẠI CỦA POSTER */}
        <div className="mt-4 pt-3 border-t border-emerald-800/80 flex items-center gap-1.5 overflow-x-auto no-scrollbar">
          {[
            { id: 'all', label: 'Tất Cả (4 Mục Poster)', count: tiers.length },
            { id: 'gift_box', label: '1. Hộp Quà Tặng', count: tiers.filter(t => t.productType === 'gift_box').length },
            { id: 'loai_1', label: '2. Mãng Cầu Loại 1', count: tiers.filter(t => t.productType === 'loai_1').length },
            { id: 'loai_2', label: '3. Mãng Cầu Loại 2', count: tiers.filter(t => t.productType === 'loai_2').length },
            { id: 'loai_3', label: '4. Mãng Cầu Loại 3', count: tiers.filter(t => t.productType === 'loai_3').length },
          ].map(tab => (
            <button
              key={tab.id}
              onClick={() => setActiveTab(tab.id as any)}
              className={`px-3 py-1.5 rounded-xl text-xs font-bold whitespace-nowrap transition-all flex items-center gap-1.5 ${
                activeTab === tab.id
                  ? 'bg-amber-400 text-gray-950 shadow-sm'
                  : 'bg-white/10 text-emerald-100 hover:bg-white/20'
              }`}
            >
              <span>{tab.label}</span>
              <span className={`px-1.5 py-0.2 rounded-full text-[10px] font-black ${
                activeTab === tab.id ? 'bg-black/20 text-gray-950' : 'bg-black/30 text-emerald-200'
              }`}>
                {tab.count}
              </span>
            </button>
          ))}
        </div>
      </div>

      {/* LỊCH SỬ THAY ĐỔI BẢNG GIÁ (NẾU BẬT) */}
      {showHistory && (
        <div className="bg-amber-50/70 p-4 rounded-2xl border border-amber-200 animate-fadeIn">
          <h3 className="text-xs font-bold text-amber-950 mb-2.5 flex items-center gap-1.5">
            <History className="w-4 h-4 text-amber-700" /> Lịch sử điều chỉnh bảng giá & giá vốn HTX
          </h3>
          {history.length === 0 ? (
            <p className="text-xs text-gray-500 italic">Chưa có lịch sử thay đổi bảng giá nào được ghi nhận.</p>
          ) : (
            <div className="space-y-2 max-h-56 overflow-y-auto pr-1 divide-y divide-amber-100">
              {history.map(h => (
                <div key={h.id} className="pt-2 p-2 bg-white rounded-xl border border-amber-100 text-xs flex flex-wrap justify-between items-center gap-2">
                  <div>
                    <span className="font-bold text-gray-900">{h.productName}</span>:
                    <span className="text-gray-400 line-through ml-1.5">{formatCurrency(h.oldPrice)}</span>
                    <span className="text-emerald-700 font-black ml-1">→ {formatCurrency(h.newPrice)}</span>
                    {h.oldCostPrice !== undefined && h.newCostPrice !== undefined && h.oldCostPrice !== h.newCostPrice && (
                      <span className="text-amber-900 font-bold ml-2 bg-amber-100 px-2 py-0.5 rounded border border-amber-300">
                        Vốn HTX: {formatCurrency(h.oldCostPrice)} → {formatCurrency(h.newCostPrice)}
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

      {/* 2. HIỂN THỊ CÁC NHÓM BẢNG GIÁ THEO 4 PHẦN CHUẨN POSTER */}
      <div className="space-y-5">
        {visibleSections.map(section => {
          const Icon = section.icon;
          return (
            <div 
              key={section.id} 
              className="bg-white rounded-2xl border border-gray-200/90 shadow-xs overflow-hidden transition-all"
            >
              {/* Tiêu đề mục theo chuẩn poster */}
              <div className={`px-4 py-3 sm:px-5 sm:py-3.5 flex flex-wrap items-center justify-between gap-2.5 ${section.headerBg}`}>
                <div className="flex items-center gap-2.5">
                  <div className="w-8 h-8 rounded-xl bg-white/20 backdrop-blur-xs flex items-center justify-center text-white shrink-0 shadow-xs">
                    <Icon className="w-4 h-4" />
                  </div>
                  <div>
                    <div className="flex items-center gap-2">
                      <span className="font-black text-xs uppercase tracking-wider text-amber-300">
                        MỤC {section.sectionNumber}
                      </span>
                      <span className="text-white font-black text-sm sm:text-base">
                        {section.title}
                      </span>
                    </div>
                    <p className="text-[11px] text-white/80 mt-0.5 font-medium">
                      {section.subtitle}
                    </p>
                  </div>
                </div>

                <span className="px-2.5 py-1 rounded-full bg-white/15 text-[10.5px] font-semibold border border-white/20 text-white hidden md:inline-block">
                  {section.badge}
                </span>
              </div>

              {/* Danh sách thẻ bậc giá bên trong nhóm */}
              <div className="p-3.5 sm:p-5 grid grid-cols-1 md:grid-cols-2 gap-3.5">
                {section.tiers.map(tier => {
                  const metrics = getTierPackageMetrics(tier);
                  const isFreeship = tier.shippingSupportNote?.toLowerCase().includes('freeship');
                  const isShipSupport = tier.shippingSupportNote?.toLowerCase().includes('hỗ trợ');
                  const isPerBoxShip = tier.shippingSupportNote?.toLowerCase().includes('10.000');

                  return (
                    <div
                      key={tier.id}
                      className={`bg-white rounded-xl p-4 border border-gray-200 shadow-xs flex flex-col justify-between transition-all hover:shadow-md ${section.cardBg}`}
                    >
                      <div>
                        {/* Tiêu đề & Đơn vị cơ sở */}
                        <div className="flex items-start justify-between gap-2">
                          <div>
                            <span className={`text-[10px] font-black uppercase tracking-wider px-2 py-0.5 rounded-md border ${section.badgeBg}`}>
                              {tier.packageSpec}
                            </span>
                            <h3 className="font-black text-gray-950 text-sm mt-1.5">
                              {tier.productName}
                            </h3>
                          </div>

                          {/* ĐƠN GIÁ CƠ SỞ (Đ/KG HOẶC Đ/HỘP) */}
                          <div className="text-right shrink-0">
                            <span className="text-[10px] text-gray-400 font-semibold block">Đơn giá bán:</span>
                            <div className="text-base sm:text-lg font-black text-emerald-800">
                              {formatCurrency(tier.price)}
                              <span className="text-xs font-medium text-gray-500">/{tier.unit === 'box' ? 'hộp' : 'kg'}</span>
                            </div>
                          </div>
                        </div>

                        {/* THÀNH TIỀN TRỌN GÓI THEO KIỆN/THÙNG - GIẢI QUYẾT TRIỆT ĐỂ SỰ NHẦM LẪN */}
                        <div className={`mt-3 p-3 rounded-xl border flex items-center justify-between ${metrics.packageLabel.includes('4 Thùng') || metrics.packageLabel.includes('2 Thùng') ? 'bg-amber-50/70 border-amber-300' : section.packageBg}`}>
                          <div>
                            <span className="text-[10.5px] font-bold text-gray-700 block">
                              {metrics.packageLabel}:
                            </span>
                            <span className="text-xs text-gray-500 font-medium">
                              ({metrics.formulaText})
                            </span>
                          </div>

                          <div className="text-right">
                            <span className="text-sm sm:text-base font-black text-emerald-950">
                              = {formatCurrency(metrics.totalPrice)}
                            </span>
                            {metrics.boxCount && metrics.boxCount > 1 && (
                              <span className="text-[10px] text-emerald-700 font-bold block">
                                (~{formatCurrency(metrics.perBoxPrice)}/thùng)
                              </span>
                            )}
                          </div>
                        </div>

                        {/* CHÍNH SÁCH VẬN CHUYỂN RÕ RÀNG */}
                        <div className="mt-2.5 flex items-center justify-between gap-2 text-xs">
                          <div className={`px-2.5 py-1.5 rounded-lg border flex items-center gap-1.5 w-full ${
                            isFreeship
                              ? 'bg-emerald-50 text-emerald-900 border-emerald-300 font-bold'
                              : isShipSupport
                              ? 'bg-blue-50 text-blue-900 border-blue-300 font-bold'
                              : isPerBoxShip
                              ? 'bg-amber-50 text-amber-900 border-amber-300 font-medium'
                              : 'bg-gray-50 text-gray-700 border-gray-200 font-medium'
                          }`}>
                            <Truck className="w-3.5 h-3.5 shrink-0 text-emerald-700" />
                            <span className="text-[11px] leading-tight">
                              <strong>Vận chuyển:</strong> {tier.shippingSupportNote || 'Theo cước chành xe'}
                            </span>
                          </div>
                        </div>

                        {/* THÔNG TIN NỘI BỘ DÀNH CHO ADMIN: GIÁ VỐN & LỢI NHUẬN GỘP */}
                        {isAdmin && (
                          <div className="mt-2.5 p-2 rounded-lg bg-slate-50 border border-slate-200 text-[11px] space-y-1">
                            <div className="flex items-center justify-between text-slate-600">
                              <span>Giá vốn HTX:</span>
                              <strong className="text-slate-900 font-bold">
                                {formatCurrency(tier.defaultCostPrice)}/{tier.unit === 'box' ? 'hộp' : 'kg'}
                                <span className="text-slate-500 font-normal ml-1">
                                  (= {formatCurrency(metrics.totalCost)} trọn gói)
                                </span>
                              </strong>
                            </div>
                            <div className="flex items-center justify-between text-emerald-800 font-semibold border-t border-slate-200/80 pt-1">
                              <span>Lãi gộp ước tính:</span>
                              <span className="font-black text-emerald-900">
                                ~{formatCurrency(metrics.profit)} ({metrics.margin}%)
                              </span>
                            </div>
                          </div>
                        )}
                      </div>

                      {/* NÚT THAO TÁC CỦA ADMIN */}
                      {isAdmin && (
                        <div className="mt-3 pt-2.5 border-t border-gray-100 flex items-center justify-between gap-2">
                          <span className="text-[10px] text-gray-400 italic">Áp dụng cho mọi đơn mới</span>
                          <button
                            onClick={() => handleStartEdit(tier)}
                            className="px-3 py-1.5 bg-emerald-50 hover:bg-emerald-100 text-emerald-900 border border-emerald-300 rounded-lg text-xs font-bold flex items-center gap-1.5 transition-all active:scale-95 shadow-xs"
                            title="Sửa giá bán và giá vốn HTX"
                          >
                            <Edit2 className="w-3.5 h-3.5 text-emerald-700" />
                            <span>Sửa Giá & Giá Vốn</span>
                          </button>
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            </div>
          );
        })}
      </div>

      {/* FOOTER GHI CHÚ CHUẨN ÁP PHÍCH NADAIBADEN */}
      <div className="p-3.5 rounded-xl bg-gray-100/90 border border-gray-200 text-center text-xs text-gray-600 flex flex-wrap items-center justify-center gap-4">
        <span className="flex items-center gap-1">
          🍃 <strong>Lưu ý:</strong> Giá có thể thay đổi theo mùa và tình hình hàng tại vườn
        </span>
        <span className="hidden sm:inline text-gray-300">•</span>
        <span className="flex items-center gap-1 font-semibold text-emerald-800">
          🚚 Giao hàng nhanh chóng
        </span>
        <span className="hidden sm:inline text-gray-300">•</span>
        <span className="flex items-center gap-1 font-semibold text-emerald-800">
          🛡️ Chuẩn vị Tây Ninh - Uy tín & Tận tâm
        </span>
      </div>

      {/* 3. MODAL CHỈNH SỬA GIÁ BÁN & GIÁ VỐN HTX */}
      {editingTier && (() => {
        // Trọng lượng hoặc số lượng gói của tier đang sửa
        const isGift = editingTier.productType === 'gift_box';
        const spec = editingTier.packageSpec.toLowerCase();
        let weight = 15;
        if (isGift) {
          weight = spec.includes('10') ? 10 : 5;
        } else {
          if (spec.includes('60kg') || spec.includes('4 thùng') || editingTier.productType === 'loai_3') {
            weight = 60;
          } else if (spec.includes('30kg') || spec.includes('2 thùng')) {
            weight = 30;
          } else if (spec.includes('15kg')) {
            weight = 15;
          } else if (spec.includes('5kg')) {
            weight = 5;
          }
        }

        const totalRevenuePreview = weight * editPrice;
        const totalCostPreview = weight * editCostPrice;
        const totalProfitPreview = totalRevenuePreview - totalCostPreview;
        const marginPreview = totalRevenuePreview > 0 ? Math.round((totalProfitPreview / totalRevenuePreview) * 100) : 0;
        const isGoodMargin = marginPreview >= 20;

        return (
          <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/65 backdrop-blur-xs p-3 sm:p-4 animate-fade-in">
            <div className="bg-white rounded-2xl max-w-lg w-full p-5 sm:p-6 shadow-2xl border border-emerald-100 max-h-[94vh] overflow-y-auto">
              <div className="flex items-start justify-between gap-2 mb-3.5 pb-2.5 border-b border-gray-100">
                <div>
                  <span className="text-[10px] font-bold uppercase tracking-wider px-2 py-0.5 rounded bg-emerald-100 text-emerald-900 border border-emerald-300">
                    {editingTier.productName}
                  </span>
                  <h3 className="font-black text-base text-gray-950 mt-1 leading-tight">
                    Chỉnh Sửa Giá Bán & Giá Vốn: {editingTier.packageSpec}
                  </h3>
                </div>
                <button 
                  onClick={() => setEditingTier(null)}
                  className="p-1 rounded-full text-gray-400 hover:text-gray-600 hover:bg-gray-100"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>

              <div className="space-y-4">
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                  {/* Đơn giá bán mới */}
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
                        className="w-full px-3 py-2 border border-emerald-400 rounded-xl text-sm font-black text-emerald-900 focus:ring-2 focus:ring-emerald-500 bg-emerald-50/40"
                      />
                      <span className="absolute right-3 top-2.5 text-xs text-gray-400 font-medium">
                        đ/{isGift ? 'hộp' : 'kg'}
                      </span>
                    </div>
                  </div>

                  {/* Đơn giá vốn HTX */}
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
                        className="w-full px-3 py-2 border border-amber-300 rounded-xl text-sm font-black text-amber-950 focus:ring-2 focus:ring-amber-500 bg-amber-50/50"
                      />
                      <span className="absolute right-3 top-2.5 text-xs text-gray-400 font-medium">
                        đ/{isGift ? 'hộp' : 'kg'}
                      </span>
                    </div>
                  </div>
                </div>

                {/* HỘP TÍNH TOÁN TRỌN GÓI THỰC TẾ TRỰC TIẾP (GIẢI QUYẾT TRIỆT ĐỂ: PHẢI LỜI 600K NHƯNG TỔNG KẾT BỊ SAI) */}
                <div className="p-3.5 rounded-xl border border-emerald-200 bg-emerald-50/60 space-y-2 text-xs">
                  <div className="font-bold text-emerald-950 flex items-center justify-between">
                    <span>Tính toán trọn gói cho: <strong className="underline">{editingTier.packageSpec} ({weight} {isGift ? 'hộp' : 'kg'})</strong></span>
                    <span className={`px-2 py-0.5 rounded-full font-black text-[10px] ${isGoodMargin ? 'bg-emerald-700 text-white' : 'bg-amber-600 text-white'}`}>
                      Biên lãi: {marginPreview}%
                    </span>
                  </div>

                  <div className="grid grid-cols-3 gap-2 pt-1 border-t border-emerald-200/80 text-center">
                    <div className="p-2 bg-white rounded-lg border border-emerald-100">
                      <span className="text-[10px] text-gray-500 block">Doanh thu bán:</span>
                      <strong className="text-xs font-black text-emerald-900">{formatCurrency(totalRevenuePreview)}</strong>
                    </div>

                    <div className="p-2 bg-white rounded-lg border border-amber-100">
                      <span className="text-[10px] text-gray-500 block">Giá vốn HTX:</span>
                      <strong className="text-xs font-black text-amber-950">{formatCurrency(totalCostPreview)}</strong>
                    </div>

                    <div className="p-2 bg-white rounded-lg border border-emerald-200">
                      <span className="text-[10px] text-gray-500 block">Lợi nhuận gộp:</span>
                      <strong className="text-xs font-black text-emerald-700">+{formatCurrency(totalProfitPreview)}</strong>
                    </div>
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-gray-700 mb-1">
                    Chính sách / Điều kiện vận chuyển
                  </label>
                  <input
                    type="text"
                    value={editNote}
                    onChange={(e) => setEditNote(e.target.value)}
                    placeholder="Ví dụ: HỖ TRỢ PHÍ SHIP, FREESHIP TÂY NINH..."
                    className="w-full px-3 py-2 border border-gray-300 rounded-xl text-xs focus:ring-2 focus:ring-emerald-500"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-gray-700 mb-1">
                    Lý do điều chỉnh giá & giá vốn (Lưu vào Nhật ký)
                  </label>
                  <input
                    type="text"
                    value={editReason}
                    onChange={(e) => setEditReason(e.target.value)}
                    placeholder="Ví dụ: HTX điều chỉnh giá rằm, Kích cầu sản lượng..."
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
                  className="px-4 py-2 bg-emerald-800 hover:bg-emerald-900 text-white rounded-xl text-xs font-bold shadow-sm transition-all active:scale-95 flex items-center gap-1.5"
                >
                  <Check className="w-4 h-4 stroke-[3]" />
                  <span>Lưu Bảng Giá & Giá Vốn</span>
                </button>
              </div>
            </div>
          </div>
        );
      })()}

      {/* 4. MODAL THÊM BẬC GIÁ MỚI */}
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
                    <option value="loai_1">2. Loại 1</option>
                    <option value="loai_2">3. Loại 2</option>
                    <option value="loai_3">4. Loại 3</option>
                    <option value="gift_box">1. Hộp Quà Tặng</option>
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
                  placeholder="Ví dụ: Hỗ trợ phí ship, Freeship Tây Ninh..."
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
                className="px-4 py-2 bg-emerald-800 hover:bg-emerald-900 text-white rounded-xl text-xs font-bold"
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
