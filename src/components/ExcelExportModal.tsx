'use client';

import React, { useState, useMemo } from 'react';
import { Order, OrderStatus } from '@/types';
import { formatCurrency, formatDate } from '@/lib/utils';
import { 
  exportOrdersMasterExcel, 
  exportShippingManifestExcel 
} from '@/lib/excel';
import { 
  FileSpreadsheet, 
  X, 
  Download, 
  Calendar, 
  Filter, 
  CheckCircle2, 
  Layers, 
  Truck, 
  DollarSign, 
  AlertCircle,
  Package,
  Sparkles,
  Smartphone,
  Laptop
} from 'lucide-react';

interface ExcelExportModalProps {
  isOpen: boolean;
  onClose: () => void;
  orders: Order[];
}

type PeriodFilter = 'today' | 'yesterday' | '7days' | 'this_month' | 'this_year' | 'all' | 'custom';
type ExportTemplate = 'full' | 'manifest' | 'accounting' | 'items';

export const ExcelExportModal: React.FC<ExcelExportModalProps> = ({
  isOpen,
  onClose,
  orders,
}) => {
  const [filterPeriod, setFilterPeriod] = useState<PeriodFilter>('this_month');
  const [customStart, setCustomStart] = useState<string>('');
  const [customEnd, setCustomEnd] = useState<string>('');
  const [statusFilter, setStatusFilter] = useState<string>('all');
  const [selectedTemplate, setSelectedTemplate] = useState<ExportTemplate>('full');
  const [customFileName, setCustomFileName] = useState<string>('');
  const [isExporting, setIsExporting] = useState<boolean>(false);
  const [exportSuccess, setExportSuccess] = useState<boolean>(false);

  const now = new Date();
  const todayStr = now.toISOString().split('T')[0];

  // Lọc danh sách đơn hàng theo điều kiện chọn
  const filteredOrders = useMemo(() => {
    return orders.filter(order => {
      let orderDate = new Date(order.createdAt || Date.now());
      if (isNaN(orderDate.getTime())) {
        orderDate = new Date();
      }
      const orderDateStr = orderDate.toISOString().split('T')[0];

      // Lọc thời gian
      if (filterPeriod === 'today') {
        if (orderDateStr !== todayStr) return false;
      } else if (filterPeriod === 'yesterday') {
        const yest = new Date(now);
        yest.setDate(yest.getDate() - 1);
        if (orderDateStr !== yest.toISOString().split('T')[0]) return false;
      } else if (filterPeriod === '7days') {
        const sevenDaysAgo = new Date(now);
        sevenDaysAgo.setDate(sevenDaysAgo.getDate() - 7);
        if (orderDate < sevenDaysAgo) return false;
      } else if (filterPeriod === 'this_month') {
        if (orderDate.getMonth() !== now.getMonth() || orderDate.getFullYear() !== now.getFullYear()) return false;
      } else if (filterPeriod === 'this_year') {
        if (orderDate.getFullYear() !== now.getFullYear()) return false;
      } else if (filterPeriod === 'custom') {
        if (customStart && orderDateStr < customStart) return false;
        if (customEnd && orderDateStr > customEnd) return false;
      }

      // Lọc trạng thái
      if (statusFilter === 'delivered' && order.status !== 'delivered') return false;
      if (statusFilter === 'shipping' && order.status !== 'shipping') return false;
      if (statusFilter === 'pending' && order.status !== 'pending' && order.status !== 'awaiting_deposit') return false;
      if (statusFilter === 'debt' && (order.remainingBalance <= 0 || order.status === 'cancelled')) return false;

      return true;
    });
  }, [orders, filterPeriod, customStart, customEnd, statusFilter, todayStr]);

  // Tính toán nhanh số liệu xuất
  const totalCount = filteredOrders.length;
  const totalItemAmount = filteredOrders.reduce((s, o) => s + (o.totalItemAmount || 0), 0);
  const totalPayable = filteredOrders.reduce((s, o) => s + (o.totalPayableByCustomer || 0), 0);
  const totalPaid = filteredOrders.reduce((s, o) => s + (o.totalPaid || 0), 0);
  const totalDebt = filteredOrders.reduce((s, o) => s + (o.remainingBalance || 0), 0);
  const totalPackages = filteredOrders.reduce((s, o) => s + o.items.reduce((si, i) => si + (i.quantity || 0), 0), 0);
  const totalWeightKg = filteredOrders.reduce((s, o) => s + o.items.reduce((si, i) => si + (i.totalWeight || 0), 0), 0);

  if (!isOpen) return null;

  const handleDownload = () => {
    if (filteredOrders.length === 0) {
      alert('Không có đơn hàng nào phù hợp với bộ lọc để xuất!');
      return;
    }

    setIsExporting(true);

    const defaultName = `TAYNA_XUAT_DON_HANG_${todayStr}.xlsx`;
    const fileName = customFileName.trim() ? (customFileName.endsWith('.xlsx') ? customFileName : `${customFileName}.xlsx`) : defaultName;

    setTimeout(() => {
      try {
        if (selectedTemplate === 'manifest') {
          exportShippingManifestExcel(filteredOrders, fileName);
        } else {
          exportOrdersMasterExcel(filteredOrders, {
            fileName,
            templateType: selectedTemplate,
          });
        }
        setIsExporting(false);
        setExportSuccess(true);
        setTimeout(() => setExportSuccess(false), 3000);
      } catch (err) {
        console.error('Lỗi khi xuất excel:', err);
        setIsExporting(false);
        alert('Có lỗi xảy ra khi tạo file Excel. Vui lòng thử lại!');
      }
    }, 300);
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 backdrop-blur-xs p-2 sm:p-4 overflow-y-auto animate-fade-in">
      <div className="bg-white rounded-2xl sm:rounded-3xl shadow-2xl max-w-4xl w-full max-h-[96vh] sm:max-h-[92vh] flex flex-col border border-emerald-100 overflow-hidden">
        
        {/* ========================================================= */}
        {/* 1. HEADER MODAL: CHUẨN NỘI BỘ, SANG TRỌNG                 */}
        {/* ========================================================= */}
        <div className="flex items-center justify-between px-4 sm:px-6 py-3 sm:py-4 bg-gradient-to-r from-emerald-800 via-emerald-900 to-teal-950 text-white shrink-0">
          <div className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-xl bg-white/10 flex items-center justify-center ring-1 ring-white/20">
              <FileSpreadsheet className="w-5 h-5 text-emerald-300" />
            </div>
            <div>
              <h3 className="font-black text-sm sm:text-base leading-tight">
                Trung Tâm Xuất Dữ Liệu Đơn Hàng (Excel)
              </h3>
              <p className="text-[10.5px] sm:text-xs text-emerald-200 mt-0.5">
                Chuẩn hóa xuất dữ liệu cho Mobile, Máy Tính Bảng & PC
              </p>
            </div>
          </div>

          <button 
            onClick={onClose} 
            className="p-1.5 rounded-full hover:bg-white/20 transition-colors text-white/80 hover:text-white"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* ========================================================= */}
        {/* 2. BODY CHÍNH: RESPONSIVE 2 CỘT TRÊN PC/TABLET           */}
        {/* ========================================================= */}
        <div className="flex-1 overflow-y-auto p-3.5 sm:p-6 space-y-4 sm:space-y-5 text-xs text-gray-800">
          
          {/* BANNER THỐNG KÊ NHANH (REAL-TIME METRICS PREVIEW) */}
          <div className="bg-gradient-to-br from-emerald-50 to-teal-50/50 p-3 sm:p-4 rounded-2xl border border-emerald-200 shadow-xs">
            <div className="flex items-center justify-between mb-2 pb-1.5 border-b border-emerald-200/60">
              <span className="font-black text-emerald-950 text-xs sm:text-sm flex items-center gap-1.5">
                <Sparkles className="w-4 h-4 text-emerald-700" /> Xem Trước Dữ Liệu Sẽ Xuất:
              </span>
              <span className="px-2.5 py-0.5 bg-emerald-800 text-white rounded-full font-black text-[11px]">
                {totalCount} Đơn Hàng
              </span>
            </div>

            {/* Grid 4 chỉ số cốt lõi */}
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 text-center sm:text-left">
              <div className="bg-white p-2.5 rounded-xl border border-emerald-100 shadow-2xs">
                <span className="text-[10px] text-gray-500 uppercase font-bold block">Tổng Tiền Đơn</span>
                <span className="text-xs sm:text-sm font-black text-emerald-950 block mt-0.5">
                  {formatCurrency(totalPayable)}
                </span>
              </div>

              <div className="bg-white p-2.5 rounded-xl border border-emerald-100 shadow-2xs">
                <span className="text-[10px] text-gray-500 uppercase font-bold block">Đã Thu & Cọc</span>
                <span className="text-xs sm:text-sm font-black text-teal-800 block mt-0.5">
                  {formatCurrency(totalPaid)}
                </span>
              </div>

              <div className="bg-white p-2.5 rounded-xl border border-rose-100 shadow-2xs">
                <span className="text-[10px] text-rose-600 uppercase font-bold block">Cần Thu (Nợ/COD)</span>
                <span className="text-xs sm:text-sm font-black text-rose-600 block mt-0.5">
                  {formatCurrency(totalDebt)}
                </span>
              </div>

              <div className="bg-white p-2.5 rounded-xl border border-emerald-100 shadow-2xs">
                <span className="text-[10px] text-gray-500 uppercase font-bold block">Sản Lượng Kiện</span>
                <span className="text-xs sm:text-sm font-black text-indigo-950 block mt-0.5">
                  {totalPackages} kiện • {totalWeightKg} kg
                </span>
              </div>
            </div>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
            
            {/* CỘT TRÁI: BỘ LỌC THỜI GIAN & TRẠNG THÁI */}
            <div className="space-y-3.5 bg-gray-50/70 p-3.5 sm:p-4 rounded-2xl border border-gray-200">
              <h4 className="font-black text-xs uppercase tracking-tight text-gray-900 flex items-center gap-1.5">
                <Filter className="w-4 h-4 text-emerald-700" /> 1. Phạm Vi Thời Gian Xuất
              </h4>

              {/* Chips thời gian cuộn mượt mà trên mobile */}
              <div className="grid grid-cols-3 sm:grid-cols-3 gap-1.5">
                {[
                  { id: 'today', label: 'Hôm nay' },
                  { id: 'yesterday', label: 'Hôm qua' },
                  { id: '7days', label: '7 ngày qua' },
                  { id: 'this_month', label: 'Tháng này' },
                  { id: 'this_year', label: 'Năm nay' },
                  { id: 'all', label: 'Toàn bộ' },
                ].map(t => (
                  <button
                    key={t.id}
                    type="button"
                    onClick={() => setFilterPeriod(t.id as any)}
                    className={`py-2 px-1 text-[11px] font-bold rounded-xl border transition-all ${
                      filterPeriod === t.id
                        ? 'bg-emerald-800 text-white border-emerald-900 shadow-xs ring-2 ring-emerald-500/20'
                        : 'bg-white text-gray-700 border-gray-200 hover:bg-gray-100'
                    }`}
                  >
                    {t.label}
                  </button>
                ))}
              </div>

              {/* Tùy chọn ngày */}
              <div className="pt-2 border-t border-gray-200">
                <label 
                  onClick={() => setFilterPeriod('custom')}
                  className="font-bold text-[11px] text-gray-700 flex items-center gap-1 mb-1.5 cursor-pointer"
                >
                  <input
                    type="radio"
                    name="period"
                    checked={filterPeriod === 'custom'}
                    onChange={() => setFilterPeriod('custom')}
                    className="w-3.5 h-3.5 text-emerald-800"
                  />
                  <span>Hoặc chọn khoảng ngày tùy chỉnh:</span>
                </label>

                {filterPeriod === 'custom' && (
                  <div className="grid grid-cols-2 gap-2 text-[11px]">
                    <div>
                      <span className="text-gray-500 block mb-0.5">Từ ngày:</span>
                      <input
                        type="date"
                        value={customStart}
                        onChange={(e) => setCustomStart(e.target.value)}
                        className="w-full px-2.5 py-1.5 border rounded-lg bg-white font-bold"
                      />
                    </div>
                    <div>
                      <span className="text-gray-500 block mb-0.5">Đến ngày:</span>
                      <input
                        type="date"
                        value={customEnd}
                        onChange={(e) => setCustomEnd(e.target.value)}
                        className="w-full px-2.5 py-1.5 border rounded-lg bg-white font-bold"
                      />
                    </div>
                  </div>
                )}
              </div>

              {/* Lọc Trạng Thái Đơn Hàng */}
              <div className="pt-2 border-t border-gray-200 space-y-1.5">
                <span className="font-bold text-[11px] text-gray-700 block">
                  Lọc Theo Trạng Thái:
                </span>
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-1.5 text-[11px]">
                  {[
                    { id: 'all', label: 'Tất cả trạng thái' },
                    { id: 'delivered', label: 'Đã giao thành công' },
                    { id: 'shipping', label: 'Đang vận chuyển' },
                    { id: 'debt', label: 'Đơn còn công nợ' },
                  ].map(s => (
                    <button
                      key={s.id}
                      type="button"
                      onClick={() => setStatusFilter(s.id)}
                      className={`p-2 rounded-xl text-[10.5px] font-bold border transition-all text-center ${
                        statusFilter === s.id
                          ? 'bg-emerald-800 text-white border-emerald-900 shadow-xs'
                          : 'bg-white text-gray-700 border-gray-200 hover:bg-gray-100'
                      }`}
                    >
                      {s.label}
                    </button>
                  ))}
                </div>
              </div>
            </div>

            {/* CỘT PHẢI: MẪU FILE EXCEL ĐƯỢC CHỌN */}
            <div className="space-y-3.5 bg-gray-50/70 p-3.5 sm:p-4 rounded-2xl border border-gray-200 flex flex-col justify-between">
              <div>
                <h4 className="font-black text-xs uppercase tracking-tight text-gray-900 flex items-center gap-1.5 mb-2.5">
                  <Layers className="w-4 h-4 text-emerald-700" /> 2. Chọn Định Dạng Mẫu File Excel
                </h4>

                <div className="space-y-2">
                  {/* Mẫu 1: Toàn diện Multi-Sheet */}
                  <label
                    onClick={() => setSelectedTemplate('full')}
                    className={`p-3 rounded-xl border cursor-pointer transition-all flex items-start gap-2.5 ${
                      selectedTemplate === 'full'
                        ? 'bg-white border-emerald-600 shadow ring-2 ring-emerald-500/20'
                        : 'bg-white/60 border-gray-200 hover:bg-white'
                    }`}
                  >
                    <input
                      type="radio"
                      name="template"
                      checked={selectedTemplate === 'full'}
                      onChange={() => setSelectedTemplate('full')}
                      className="mt-1 text-emerald-800"
                    />
                    <div>
                      <div className="font-bold text-xs text-emerald-950 flex items-center gap-1.5">
                        <span>Bản Tổng Hợp Toàn Diện (Full Workbook)</span>
                        <span className="px-1.5 py-0.2 bg-emerald-100 text-emerald-800 text-[9px] font-black rounded uppercase">
                          Khuyên dùng
                        </span>
                      </div>
                      <p className="text-[10.5px] text-gray-500 mt-0.5">
                        Bao gồm 3 sheet: Tổng quan KPI, Danh sách toàn bộ đơn hàng chi tiết và Sản lượng từng kiện hàng.
                      </p>
                    </div>
                  </label>

                  {/* Mẫu 2: Bảng kê giao vận */}
                  <label
                    onClick={() => setSelectedTemplate('manifest')}
                    className={`p-3 rounded-xl border cursor-pointer transition-all flex items-start gap-2.5 ${
                      selectedTemplate === 'manifest'
                        ? 'bg-white border-emerald-600 shadow ring-2 ring-emerald-500/20'
                        : 'bg-white/60 border-gray-200 hover:bg-white'
                    }`}
                  >
                    <input
                      type="radio"
                      name="template"
                      checked={selectedTemplate === 'manifest'}
                      onChange={() => setSelectedTemplate('manifest')}
                      className="mt-1 text-emerald-800"
                    />
                    <div>
                      <div className="font-bold text-xs text-gray-950">
                        Bảng Kê Giao Vận & Tiền Thu Hộ COD (Nhà Xe / Shipper)
                      </div>
                      <p className="text-[10.5px] text-gray-500 mt-0.5">
                        Tối ưu cho Chành xe Tô Châu, FUTA, Viettel Post: Người nhận, SĐT, Địa chỉ, Tiền thu COD, Số kiện.
                      </p>
                    </div>
                  </label>
                </div>

                {/* Tên file tùy chọn */}
                <div className="mt-3 pt-3 border-t border-gray-200">
                  <label className="font-bold text-[11px] text-gray-700 block mb-1">
                    Tên File Excel (Tùy Chỉnh)
                  </label>
                  <input
                    type="text"
                    value={customFileName}
                    onChange={(e) => setCustomFileName(e.target.value)}
                    placeholder={`TAYNA_TONG_HOP_DON_HANG_${todayStr}.xlsx`}
                    className="w-full px-3 py-2 bg-white border border-gray-200 rounded-xl text-xs font-mono text-gray-800 focus:ring-2 focus:ring-emerald-500 focus:outline-none"
                  />
                </div>
              </div>

              {exportSuccess && (
                <div className="p-2.5 rounded-xl bg-emerald-50 text-emerald-800 font-bold text-xs border border-emerald-200 flex items-center gap-1.5 animate-fadeIn">
                  <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
                  <span>Đã tải file Excel thành công về máy của bạn!</span>
                </div>
              )}
            </div>
          </div>
        </div>

        {/* ========================================================= */}
        {/* 3. FOOTER MODAL & NÚT TẢI VỀ KÍCH THƯỚC LỚN               */}
        {/* ========================================================= */}
        <div className="px-4 sm:px-6 py-3 sm:py-4 bg-gray-50 border-t border-gray-200 flex items-center justify-between gap-3 shrink-0">
          <div className="text-[11px] text-gray-500 hidden sm:block">
            Định dạng: <strong>.XLSX</strong> tương thích 100% Microsoft Excel, Google Sheets, Apple Numbers.
          </div>

          <div className="flex items-center gap-2 w-full sm:w-auto justify-end">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2.5 rounded-xl text-xs font-bold text-gray-600 bg-white border border-gray-200 hover:bg-gray-100 active:scale-95 transition-all"
            >
              Đóng Lại
            </button>

            <button
              type="button"
              disabled={isExporting || totalCount === 0}
              onClick={handleDownload}
              className="flex-1 sm:flex-none px-6 py-2.5 bg-emerald-800 hover:bg-emerald-900 active:scale-95 text-white rounded-xl text-xs font-black shadow-md flex items-center justify-center gap-2 transition-all disabled:opacity-40 disabled:cursor-not-allowed"
            >
              {isExporting ? (
                <span className="inline-block w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin" />
              ) : (
                <>
                  <Download className="w-4 h-4 stroke-[2.5]" />
                  <span>Tải Xuất Excel Ngay ({totalCount} Đơn)</span>
                </>
              )}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
