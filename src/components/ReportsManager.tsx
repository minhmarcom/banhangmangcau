'use client';

import React, { useState, useMemo, useEffect } from 'react';
import { Order, HTXInvoice } from '@/types';
import { formatCurrency, formatDate, formatDateTime, getOrderStatusBadge, getPaymentStatusBadge, toVietnamDateKey } from '@/lib/utils';
import { exportTaynaBusinessReportToExcel } from '@/lib/excel';
import { 
  FileSpreadsheet, 
  Printer, 
  Download, 
  Filter, 
  BarChart3, 
  Calendar, 
  User, 
  Package, 
  DollarSign, 
  TrendingUp, 
  Layers, 
  Truck, 
  Coins, 
  AlertCircle,
  Plus,
  Pencil,
  Trash2,
  Receipt
} from 'lucide-react';

interface ReportsManagerProps {
  orders: Order[];
  htxInvoices?: HTXInvoice[];
  isAdmin: boolean;
  initialReport?: ReportType;
  onOpenAddHtxInvoice?: () => void;
  onEditHtxInvoice?: (invoice: HTXInvoice) => void;
  onDeleteHtxInvoice?: (id: string) => void;
}

export type ReportType = 
  | 'orders' 
  | 'revenue' 
  | 'deposits' 
  | 'debt' 
  | 'cost' 
  | 'shipping' 
  | 'profit' 
  | 'customers';

export const ReportsManager: React.FC<ReportsManagerProps> = ({
  orders,
  htxInvoices = [],
  isAdmin,
  initialReport = 'orders',
  onOpenAddHtxInvoice,
  onEditHtxInvoice,
  onDeleteHtxInvoice,
}) => {
  const [activeReport, setActiveReport] = useState<ReportType>(initialReport);

  useEffect(() => {
    if (initialReport) {
      setActiveReport(initialReport);
    }
  }, [initialReport]);
  
  // Bộ lọc
  const [filterMonth, setFilterMonth] = useState<string>('all');
  const [filterYear, setFilterYear] = useState<string>('2026');
  const [filterCustomer, setFilterCustomer] = useState<string>('all');
  const [filterProductType, setFilterProductType] = useState<string>('all');

  // Lọc dữ liệu đơn hàng theo giờ VN (loại bỏ đơn đã xóa hoặc hủy khi tính doanh số)
  const filteredOrders = useMemo(() => {
    return (orders || []).filter(order => {
      if (!order || order.status === 'deleted' || order.status === 'cancelled') return false;
      const key = toVietnamDateKey(order.createdAt || new Date());
      const [yStr, mStr] = key ? key.split('-') : ['', ''];
      const m = mStr ? String(Number(mStr)) : '';
      const y = yStr || '';

      if (filterMonth !== 'all' && m !== filterMonth) return false;
      if (filterYear !== 'all' && y !== filterYear) return false;
      const custName = order.customer?.name || 'Khách lẻ';
      if (filterCustomer !== 'all' && custName !== filterCustomer) return false;
      if (filterProductType !== 'all') {
        const hasType = (order.items || []).some(i => i.productType === filterProductType);
        if (!hasType) return false;
      }
      return true;
    });
  }, [orders, filterMonth, filterYear, filterCustomer, filterProductType]);

  // Lọc Hóa đơn HTX theo tháng/năm đang chọn
  const filteredHtxInvoices = useMemo(() => {
    return (htxInvoices || []).filter(inv => {
      const key = toVietnamDateKey(inv.invoiceDate);
      const [yStr, mStr] = key ? key.split('-') : ['', ''];
      const m = mStr ? String(Number(mStr)) : '';
      const y = yStr || '';

      if (filterMonth !== 'all' && m !== filterMonth) return false;
      if (filterYear !== 'all' && y !== filterYear) return false;
      return true;
    });
  }, [htxInvoices, filterMonth, filterYear]);

  // Danh sách khách hàng duy nhất để lọc
  const uniqueCustomers = useMemo(() => {
    const set = new Set<string>();
    orders.forEach(o => {
      if (o.customer?.name) set.add(o.customer.name);
    });
    return Array.from(set);
  }, [orders]);

  const handleExportExcel = () => {
    const fileName = `Bao-Cao-TAYNA-${activeReport}-${new Date().toISOString().split('T')[0]}.xlsx`;
    exportTaynaBusinessReportToExcel(filteredOrders, fileName);
  };

  const handlePrintReport = () => {
    window.print();
  };

  // Thống kê tổng hợp báo cáo khách hàng
  const customerReports = useMemo(() => {
    const map = new Map<string, {
      name: string;
      phone: string;
      address: string;
      ordersCount: number;
      totalSpent: number;
      totalPaid: number;
      debt: number;
    }>();

    filteredOrders.forEach(o => {
      const key = o.customer.name;
      if (!map.has(key)) {
        map.set(key, {
          name: o.customer.name,
          phone: o.customer.phone,
          address: o.customer.address,
          ordersCount: 0,
          totalSpent: 0,
          totalPaid: 0,
          debt: 0,
        });
      }
      const c = map.get(key)!;
      c.ordersCount += 1;
      c.totalSpent += o.totalPayableByCustomer;
      c.totalPaid += o.totalPaid;
      c.debt += o.remainingBalance;
    });

    return Array.from(map.values());
  }, [filteredOrders]);

  // Tổng hợp chỉ số tài chính theo đúng nguyên tắc: Tổng bán ra - Tổng Hóa đơn HTX = Lợi nhuận còn lại
  const totalRevenue = useMemo(() => filteredOrders.reduce((s, o) => s + (o.totalPayableByCustomer ?? o.totalItemAmount ?? 0), 0), [filteredOrders]);
  const totalHtxInvoiceCost = useMemo(() => filteredHtxInvoices.reduce((s, inv) => s + (inv.amount || 0), 0), [filteredHtxInvoices]);
  const totalOtherCosts = useMemo(() => filteredOrders.reduce((s, o) => s + (o.otherInternalCosts || 0), 0), [filteredOrders]);
  const totalCost = totalHtxInvoiceCost;
  const totalNetProfit = totalRevenue - totalHtxInvoiceCost - totalOtherCosts;
  const totalPaid = useMemo(() => filteredOrders.reduce((s, o) => s + (o.totalPaid || 0), 0), [filteredOrders]);
  const totalDebt = useMemo(() => filteredOrders.reduce((s, o) => s + (o.remainingBalance || 0), 0), [filteredOrders]);
  const averageMargin = totalRevenue > 0 ? Math.round((totalNetProfit / totalRevenue) * 100) : 0;

  return (
    <div className="space-y-3 sm:space-y-4">
      {/* Header & Controls Tinh Gọn */}
      <div className="bg-white p-3.5 sm:p-4 rounded-xl border border-gray-200/80 shadow-xs flex flex-wrap items-center justify-between gap-2.5">
        <div>
          <h2 className="text-base sm:text-lg font-black text-gray-900 flex items-center gap-1.5 leading-tight">
            <FileSpreadsheet className="w-4 h-4 text-emerald-700" /> Báo Cáo & Xuất File Excel
          </h2>
          <p className="text-[11px] text-gray-500 mt-0.5">
            Dữ liệu tổng hợp kế toán, công nợ và vận hành nội bộ
          </p>
        </div>

        <div className="flex items-center gap-1.5">
          <button
            onClick={handlePrintReport}
            className="px-2.5 py-1.5 bg-gray-100 hover:bg-gray-200 text-gray-700 rounded-lg text-xs font-semibold flex items-center gap-1 transition-colors"
          >
            <Printer className="w-3.5 h-3.5" />
            <span className="hidden sm:inline">In Báo Cáo</span>
          </button>

          <button
            onClick={handleExportExcel}
            className="px-3 py-1.5 bg-emerald-700 hover:bg-emerald-800 text-white rounded-lg text-xs font-bold flex items-center gap-1 shadow-xs transition-colors"
          >
            <Download className="w-3.5 h-3.5" />
            <span>Xuất Excel (.xlsx)</span>
          </button>
        </div>
      </div>

      {/* Thanh chọn 8 loại báo cáo */}
      <div className="flex items-center gap-1.5 overflow-x-auto pb-2">
        {[
          { id: 'orders', label: '1. Đơn Hàng', icon: Package },
          { id: 'revenue', label: '2. Doanh Thu', icon: DollarSign },
          { id: 'deposits', label: '3. Tiền Đặt Cọc', icon: Coins },
          { id: 'debt', label: '4. Công Nợ', icon: AlertCircle },
          { id: 'cost', label: '5. Sổ Hóa Đơn HTX', icon: Receipt, adminOnly: true },
          { id: 'shipping', label: '6. Vận Chuyển', icon: Truck },
          { id: 'profit', label: '7. Lợi Nhuận', icon: TrendingUp, adminOnly: true },
          { id: 'customers', label: '8. Khách Hàng', icon: User },
        ].map((tab) => {
          if (tab.adminOnly && !isAdmin) return null;
          const Icon = tab.icon;
          return (
            <button
              key={tab.id}
              onClick={() => setActiveReport(tab.id as ReportType)}
              className={`px-3.5 py-2 rounded-xl text-xs font-bold whitespace-nowrap flex items-center gap-1.5 transition-all ${
                activeReport === tab.id
                  ? 'bg-emerald-800 text-white shadow'
                  : 'bg-white text-gray-600 hover:bg-emerald-50 border border-gray-200'
              }`}
            >
              <Icon className="w-3.5 h-3.5" />
              {tab.label}
            </button>
          );
        })}
      </div>

      {/* Thanh Bộ Lọc Nâng Cao */}
      <div className="bg-gray-50 p-3.5 rounded-2xl border border-gray-200 grid grid-cols-1 sm:grid-cols-4 gap-3 text-xs">
        <div>
          <label className="block text-[11px] font-semibold text-gray-600 mb-1">Tháng:</label>
          <select
            value={filterMonth}
            onChange={(e) => setFilterMonth(e.target.value)}
            className="w-full px-2.5 py-1.5 bg-white border border-gray-300 rounded-lg text-xs"
          >
            <option value="all">Tất cả các tháng</option>
            {Array.from({ length: 12 }, (_, i) => i + 1).map(m => (
              <option key={m} value={String(m)}>Tháng {m}</option>
            ))}
          </select>
        </div>

        <div>
          <label className="block text-[11px] font-semibold text-gray-600 mb-1">Năm:</label>
          <select
            value={filterYear}
            onChange={(e) => setFilterYear(e.target.value)}
            className="w-full px-2.5 py-1.5 bg-white border border-gray-300 rounded-lg text-xs"
          >
            <option value="all">Tất cả các năm</option>
            <option value="2026">Năm 2026</option>
            <option value="2025">Năm 2025</option>
          </select>
        </div>

        <div>
          <label className="block text-[11px] font-semibold text-gray-600 mb-1">Khách hàng:</label>
          <select
            value={filterCustomer}
            onChange={(e) => setFilterCustomer(e.target.value)}
            className="w-full px-2.5 py-1.5 bg-white border border-gray-300 rounded-lg text-xs"
          >
            <option value="all">Tất cả khách hàng</option>
            {uniqueCustomers.map(c => (
              <option key={c} value={c}>{c}</option>
            ))}
          </select>
        </div>

        <div>
          <label className="block text-[11px] font-semibold text-gray-600 mb-1">Loại sản phẩm:</label>
          <select
            value={filterProductType}
            onChange={(e) => setFilterProductType(e.target.value)}
            className="w-full px-2.5 py-1.5 bg-white border border-gray-300 rounded-lg text-xs"
          >
            <option value="all">Tất cả loại sản phẩm</option>
            <option value="loai_1">Mãng Cầu Loại 1</option>
            <option value="loai_2">Mãng Cầu Loại 2</option>
            <option value="loai_3">Mãng Cầu Loại 3</option>
            <option value="gift_box">Hộp Quà Tặng Cao Cấp</option>
          </select>
        </div>
      </div>

      {/* KHỐI CHỈ SỐ TÀI CHÍNH TỔNG QUAN (ĐỒNG BỘ 100% VỚI TỔNG QUAN & ĐƠN HÀNG) */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5 sm:gap-3">
        <div className="bg-white p-3 sm:p-4 rounded-xl border border-gray-200/80 shadow-2xs">
          <span className="text-[11px] font-semibold text-gray-500 block">Doanh Thu</span>
          <span className="text-sm sm:text-base font-black text-gray-900 block mt-0.5">{formatCurrency(totalRevenue)}</span>
          <span className="text-[10px] text-gray-400">{filteredOrders.length} đơn hàng</span>
        </div>

        {isAdmin && (
          <div className="bg-white p-3 sm:p-4 rounded-xl border border-gray-200/80 shadow-2xs">
            <span className="text-[11px] font-semibold text-gray-500 block">Tổng Hóa Đơn HTX</span>
            <span className="text-sm sm:text-base font-black text-slate-800 block mt-0.5">{formatCurrency(totalCost)}</span>
            <span className="text-[10px] text-gray-400">
              {filteredHtxInvoices.length > 0 ? `${filteredHtxInvoices.length} phiếu HTX thực tế` : 'Chưa nhập phiếu HTX'}
            </span>
          </div>
        )}

        {isAdmin && (
          <div className="bg-white p-3 sm:p-4 rounded-xl border border-emerald-200/80 bg-emerald-50/30 shadow-2xs">
            <div className="flex items-center justify-between">
              <span className="text-[11px] font-semibold text-emerald-900 block">Lợi Nhuận</span>
              <span className="text-[10px] bg-emerald-600 text-white px-1.5 py-0.2 rounded font-bold">{averageMargin}%</span>
            </div>
            <span className={`text-sm sm:text-base font-black block mt-0.5 ${totalNetProfit >= 0 ? 'text-emerald-800' : 'text-rose-600'}`}>
              {formatCurrency(totalNetProfit)}
            </span>
            <span className="text-[10px] text-emerald-700 font-medium">= Doanh Thu − Hóa đơn HTX</span>
          </div>
        )}

        <div className="bg-white p-3 sm:p-4 rounded-xl border border-gray-200/80 shadow-2xs">
          <span className="text-[11px] font-semibold text-gray-500 block">Khách Còn Nợ</span>
          <span className="text-sm sm:text-base font-black text-rose-600 block mt-0.5">{formatCurrency(totalDebt)}</span>
          <span className="text-[10px] text-gray-400">Đã thu: {formatCurrency(totalPaid)}</span>
        </div>
      </div>

      {/* BẢNG BÁO CÁO CHI TIẾT */}
      <div className="bg-white rounded-2xl border border-emerald-100 shadow-sm overflow-hidden">
        
        {/* 1. BÁO CÁO ĐƠN HÀNG */}
        {activeReport === 'orders' && (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="bg-emerald-50 text-emerald-950 font-bold border-b border-emerald-100">
                <tr>
                  <th className="p-3">Mã đơn</th>
                  <th className="p-3">Ngày đặt</th>
                  <th className="p-3">Khách hàng</th>
                  <th className="p-3">Sản phẩm</th>
                  <th className="p-3 text-right">Tiền hàng</th>
                  <th className="p-3 text-right">Phí ship</th>
                  <th className="p-3 text-right">Tổng phải thu</th>
                  <th className="p-3 text-center">Trạng thái</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100">
                {filteredOrders.map(o => (
                  <tr key={o.id} className="hover:bg-gray-50">
                    <td className="p-3 font-mono font-bold text-emerald-900">{o.orderCode}</td>
                    <td className="p-3 text-gray-500">{formatDate(o.createdAt)}</td>
                    <td className="p-3 font-semibold">{o.customer.name}</td>
                    <td className="p-3 text-gray-600">{o.items.map(i => `${i.productName} (${i.packageSpec})`).join(', ')}</td>
                    <td className="p-3 text-right font-medium">
                      <div>{formatCurrency(o.totalItemAmount)}</div>
                      {(o.discountAmount || 0) > 0 && (
                        <div className="text-[10px] text-rose-600 font-semibold">- Giảm {formatCurrency(o.discountAmount)}</div>
                      )}
                    </td>
                    <td className="p-3 text-right text-gray-500">
                      {o.shipping?.hasShipping && o.shipping.payer === 'customer' ? formatCurrency(o.shipping.customerShippingFee) : '0 đ'}
                    </td>
                    <td className="p-3 text-right font-bold text-emerald-950">{formatCurrency(o.totalPayableByCustomer)}</td>
                    <td className="p-3 text-center">
                      <span className={`px-2 py-0.5 rounded-full text-[10px] font-bold border ${getOrderStatusBadge(o.status).color}`}>
                        {getOrderStatusBadge(o.status).label}
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}

        {/* 2. BÁO CÁO DOANH THU */}
        {activeReport === 'revenue' && (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="bg-emerald-50 text-emerald-950 font-bold border-b border-emerald-100">
                <tr>
                  <th className="p-3">Mã đơn</th>
                  <th className="p-3">Khách hàng</th>
                  <th className="p-3">Phân loại ghi nhận</th>
                  <th className="p-3 text-right">Doanh thu bán hàng</th>
                  <th className="p-3 text-right">Tiền thực nhận</th>
                  <th className="p-3 text-right">Còn nợ</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100">
                {filteredOrders.map(o => (
                  <tr key={o.id} className="hover:bg-gray-50">
                    <td className="p-3 font-mono font-bold text-emerald-900">{o.orderCode}</td>
                    <td className="p-3 font-semibold">{o.customer.name}</td>
                    <td className="p-3">
                      <span className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${
                        (o.status === 'delivered' || o.status === 'fully_paid') ? 'bg-emerald-100 text-emerald-800' : 'bg-indigo-100 text-indigo-800'
                      }`}>
                        {(o.status === 'delivered' || o.status === 'fully_paid') ? '✓ Hoàn tất (Đã giao & TT)' : '⏳ Đã cọc / Chờ giao'}
                      </span>
                    </td>
                    <td className="p-3 text-right font-bold text-emerald-950">{formatCurrency(o.totalItemAmount)}</td>
                    <td className="p-3 text-right font-semibold text-emerald-700">{formatCurrency(o.totalPaid)}</td>
                    <td className="p-3 text-right font-bold text-rose-600">{formatCurrency(o.remainingBalance)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}

        {/* 3. BÁO CÁO TIỀN ĐẶT CỌC */}
        {activeReport === 'deposits' && (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="bg-amber-50 text-amber-950 font-bold border-b border-amber-200">
                <tr>
                  <th className="p-3">Mã đơn</th>
                  <th className="p-3">Khách hàng</th>
                  <th className="p-3">Tổng giá trị đơn</th>
                  <th className="p-3 text-right">Tiền cọc giữ hàng</th>
                  <th className="p-3 text-right">Tỷ lệ cọc</th>
                  <th className="p-3 text-center">Trạng thái</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100">
                {filteredOrders.map(o => {
                  const isDeliveredOrClosed =
                    o.status === 'delivered' ||
                    o.status === 'fully_paid' ||
                    o.status === 'cancelled' ||
                    o.status === 'deleted' ||
                    o.paymentStatus === 'refunded';
                  const activeHeldDeposit = isDeliveredOrClosed ? 0 : (o.totalDeposit || 0);
                  const depositRatio = o.totalPayableByCustomer > 0
                    ? ((activeHeldDeposit / o.totalPayableByCustomer) * 100).toFixed(0) + '%'
                    : '0%';
                  return (
                    <tr key={o.id} className="hover:bg-gray-50">
                      <td className="p-3 font-mono font-bold text-emerald-900">{o.orderCode}</td>
                      <td className="p-3 font-semibold">{o.customer.name}</td>
                      <td className="p-3 text-gray-700">{formatCurrency(o.totalPayableByCustomer)}</td>
                      <td className="p-3 text-right">
                        <span className={`font-bold ${activeHeldDeposit > 0 ? 'text-amber-800' : 'text-emerald-700'}`}>
                          {formatCurrency(activeHeldDeposit)}
                        </span>
                        {isDeliveredOrClosed && (o.totalDeposit || 0) > 0 && (
                          <span className="block text-[10px] text-emerald-600 font-medium">
                            Đã giao thành công
                          </span>
                        )}
                      </td>
                      <td className="p-3 text-right font-semibold text-gray-600">{depositRatio}</td>
                      <td className="p-3 text-center">
                        <span className={`px-2 py-0.5 rounded-full text-[10px] font-semibold border ${getPaymentStatusBadge(o.paymentStatus).color}`}>
                          {o.status === 'delivered' || o.status === 'fully_paid'
                            ? 'Đã giao thành công'
                            : getPaymentStatusBadge(o.paymentStatus).label}
                        </span>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}

        {/* 4. BÁO CÁO CÔNG NỢ */}
        {activeReport === 'debt' && (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="bg-rose-50 text-rose-950 font-bold border-b border-rose-200">
                <tr>
                  <th className="p-3">Mã đơn</th>
                  <th className="p-3">Khách hàng</th>
                  <th className="p-3">Số điện thoại</th>
                  <th className="p-3 text-right">Tổng phải thu</th>
                  <th className="p-3 text-right">Đã thanh toán</th>
                  <th className="p-3 text-right font-black text-rose-700">Công nợ còn lại</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100">
                {filteredOrders.filter(o => o.remainingBalance > 0).map(o => (
                  <tr key={o.id} className="hover:bg-gray-50">
                    <td className="p-3 font-mono font-bold text-emerald-900">{o.orderCode}</td>
                    <td className="p-3 font-semibold">{o.customer.name}</td>
                    <td className="p-3 font-mono text-gray-600">{o.customer.phone}</td>
                    <td className="p-3 text-right text-gray-700">{formatCurrency(o.totalPayableByCustomer)}</td>
                    <td className="p-3 text-right font-medium text-emerald-700">{formatCurrency(o.totalPaid)}</td>
                    <td className="p-3 text-right font-black text-rose-600">{formatCurrency(o.remainingBalance)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}

        {/* 5. SỔ HÓA ĐƠN VỐN HTX & CHỐT LỢI NHUẬN THỰC TẾ (ADMIN ONLY) */}
        {activeReport === 'cost' && isAdmin && (
          <div className="p-3 sm:p-4 space-y-4">
            {/* Thanh công cụ + Công thức chốt lời đơn giản */}
            <div className="flex flex-wrap items-center justify-between gap-3 bg-emerald-50/70 border border-emerald-200 rounded-xl p-3">
              <div className="space-y-0.5">
                <div className="text-xs font-black text-emerald-950">
                  Sổ Hóa Đơn HTX Thạnh Tân ({filteredHtxInvoices.length} phiếu)
                </div>
                <div className="text-[11px] text-emerald-800">
                  Doanh Thu: <strong>{formatCurrency(totalRevenue)}</strong> − Tổng HĐ HTX: <strong>{formatCurrency(totalHtxInvoiceCost)}</strong>
                  {totalOtherCosts > 0 ? ` − CP khác: ${formatCurrency(totalOtherCosts)}` : ''} ={' '}
                  <strong className={totalNetProfit >= 0 ? 'text-emerald-900' : 'text-rose-700'}>
                    Lợi Nhuận: {formatCurrency(totalNetProfit)}
                  </strong>
                </div>
              </div>

              {onOpenAddHtxInvoice && (
                <button
                  type="button"
                  onClick={onOpenAddHtxInvoice}
                  className="px-3.5 py-2 bg-emerald-800 hover:bg-emerald-900 text-white rounded-xl text-xs font-bold flex items-center gap-1.5 shadow-xs transition-all active:scale-95"
                >
                  <Plus className="w-3.5 h-3.5" />
                  <span>+ Nhập Hóa Đơn HTX</span>
                </button>
              )}
            </div>

            {/* Bảng các tờ Hóa đơn HTX thực tế */}
            <div className="overflow-x-auto border border-gray-200 rounded-xl">
              <table className="w-full text-left text-xs">
                <thead className="bg-teal-50 text-teal-950 font-bold border-b border-teal-200">
                  <tr>
                    <th className="p-3">Ngày phiếu HTX</th>
                    <th className="p-3">Nội dung / Ghi chú</th>
                    <th className="p-3 text-center">Ảnh phiếu</th>
                    <th className="p-3 text-right">Số tiền hóa đơn</th>
                    <th className="p-3 text-right">Thao tác</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-100">
                  {filteredHtxInvoices.length === 0 ? (
                    <tr>
                      <td colSpan={5} className="p-6 text-center text-gray-500">
                        Chưa có hóa đơn HTX nào trong kỳ này. Bấm <strong>"+ Nhập Hóa Đơn HTX"</strong> để thêm phiếu thực tế.
                      </td>
                    </tr>
                  ) : (
                    filteredHtxInvoices.map((inv) => (
                      <tr key={inv.id} className="hover:bg-gray-50">
                        <td className="p-3 font-mono font-bold text-teal-950 whitespace-nowrap">
                          {formatDate(inv.invoiceDate)}
                        </td>
                        <td className="p-3 text-gray-700">
                          {inv.note || <span className="text-gray-400 italic">Không có ghi chú</span>}
                        </td>
                        <td className="p-3 text-center">
                          {inv.slipImageUrl ? (
                            <a
                              href={inv.slipImageUrl}
                              target="_blank"
                              rel="noreferrer"
                              className="inline-block px-2 py-0.5 bg-blue-50 text-blue-700 border border-blue-200 rounded text-[11px] font-semibold hover:bg-blue-100"
                            >
                              Xem ảnh
                            </a>
                          ) : (
                            <span className="text-gray-400">—</span>
                          )}
                        </td>
                        <td className="p-3 text-right font-black text-teal-950 whitespace-nowrap">
                          {formatCurrency(inv.amount)}
                        </td>
                        <td className="p-3 text-right whitespace-nowrap">
                          <div className="inline-flex items-center gap-1">
                            {onEditHtxInvoice && (
                              <button
                                type="button"
                                onClick={() => onEditHtxInvoice(inv)}
                                className="p-1.5 text-slate-600 hover:text-emerald-800 hover:bg-emerald-50 rounded-lg transition-colors"
                                title="Sửa hóa đơn HTX"
                              >
                                <Pencil className="w-3.5 h-3.5" />
                              </button>
                            )}
                            {onDeleteHtxInvoice && (
                              <button
                                type="button"
                                onClick={() => {
                                  if (window.confirm(`Xóa hóa đơn HTX ngày ${formatDate(inv.invoiceDate)} (${formatCurrency(inv.amount)})?`)) {
                                    onDeleteHtxInvoice(inv.id);
                                  }
                                }}
                                className="p-1.5 text-slate-500 hover:text-rose-700 hover:bg-rose-50 rounded-lg transition-colors"
                                title="Xóa hóa đơn HTX"
                              >
                                <Trash2 className="w-3.5 h-3.5" />
                              </button>
                            )}
                          </div>
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
                {filteredHtxInvoices.length > 0 && (
                  <tfoot className="bg-slate-50 border-t-2 border-teal-200 font-black text-teal-950">
                    <tr>
                      <td colSpan={3} className="p-3 text-right">TỔNG CỘNG HÓA ĐƠN HTX:</td>
                      <td className="p-3 text-right text-sm">{formatCurrency(totalHtxInvoiceCost)}</td>
                      <td className="p-3"></td>
                    </tr>
                  </tfoot>
                )}
              </table>
            </div>
          </div>
        )}

        {/* 6. BÁO CÁO VẬN CHUYỂN */}
        {activeReport === 'shipping' && (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="bg-gray-100 text-gray-800 font-bold border-b border-gray-200">
                <tr>
                  <th className="p-3">Mã đơn</th>
                  <th className="p-3">Đơn vị vận chuyển</th>
                  <th className="p-3">Bên chịu phí</th>
                  <th className="p-3 text-right">Phí báo khách</th>
                  <th className="p-3 text-right">Cước trả nhà xe</th>
                  <th className="p-3 text-right">TAYNA chịu cước</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100">
                {filteredOrders.filter(o => o.shipping?.hasShipping).map(o => (
                  <tr key={o.id} className="hover:bg-gray-50">
                    <td className="p-3 font-mono font-bold text-emerald-900">{o.orderCode}</td>
                    <td className="p-3 font-medium">{o.shipping.carrierName || 'Shipper'}</td>
                    <td className="p-3 font-semibold text-emerald-800">
                      {o.shipping.payer === 'customer' ? 'Khách chịu phí' : 'TAYNA chịu cước'}
                    </td>
                    <td className="p-3 text-right">{formatCurrency(o.shipping.payer === 'customer' ? o.shipping.customerShippingFee : 0)}</td>
                    <td className="p-3 text-right text-gray-700">{formatCurrency(o.shipping.actualShippingFee)}</td>
                    <td className="p-3 text-right font-bold text-orange-800">{formatCurrency(o.taynaShippingCost)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}

        {/* 7. BÁO CÁO LỢI NHUẬN (ADMIN ONLY) */}
        {activeReport === 'profit' && isAdmin && (
          <div className="space-y-3">
            {/* Bảng chốt lợi nhuận thực tế theo kỳ */}
            <div className="m-3 p-3.5 rounded-xl bg-emerald-950 text-white flex flex-wrap items-center justify-between gap-3">
              <div>
                <div className="text-[11px] text-emerald-300 font-bold uppercase tracking-wider">
                  Tổng Hợp Doanh Thu &amp; Lợi Nhuận
                </div>
                <div className="text-xs text-emerald-100 mt-0.5">
                  Doanh Thu ({formatCurrency(totalRevenue)}) − Tổng Hóa đơn HTX ({formatCurrency(totalHtxInvoiceCost)})
                  {totalOtherCosts > 0 ? ` − CP ngoài (${formatCurrency(totalOtherCosts)})` : ''}
                </div>
              </div>
              <div className="text-right">
                <div className="text-lg font-black text-emerald-300">{formatCurrency(totalNetProfit)}</div>
                <div className="text-[10px] text-emerald-200/80">Tỷ suất lợi nhuận: {averageMargin}%</div>
              </div>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead className="bg-emerald-900 text-emerald-100 font-bold">
                  <tr>
                    <th className="p-3">Mã đơn</th>
                    <th className="p-3">Khách hàng</th>
                    <th className="p-3 text-right">Doanh Thu</th>
                    <th className="p-3 text-right">Vốn HTX (ước tính)</th>
                    <th className="p-3 text-right">Lợi Nhuận</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-100">
                  {filteredOrders.map(o => (
                    <tr key={o.id} className="hover:bg-emerald-50/40">
                      <td className="p-3 font-mono font-bold text-emerald-900">{o.orderCode}</td>
                      <td className="p-3 font-semibold">{o.customer.name}</td>
                      <td className="p-3 text-right font-medium">
                        <div>{formatCurrency(o.totalPayableByCustomer)}</div>
                        {(o.discountAmount || 0) > 0 && (
                          <div className="text-[10px] text-rose-600 font-semibold">- Giảm {formatCurrency(o.discountAmount)}</div>
                        )}
                      </td>
                      <td className="p-3 text-right text-gray-600">{formatCurrency(o.totalCostAmount)}</td>
                      <td className="p-3 text-right font-bold text-emerald-800">{formatCurrency(o.grossProfit)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {/* 8. BÁO CÁO KHÁCH HÀNG */}
        {activeReport === 'customers' && (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="bg-emerald-50 text-emerald-950 font-bold border-b border-emerald-100">
                <tr>
                  <th className="p-3">Tên khách hàng</th>
                  <th className="p-3">Số điện thoại</th>
                  <th className="p-3">Địa chỉ</th>
                  <th className="p-3 text-center">Số đơn đã đặt</th>
                  <th className="p-3 text-right">Tổng giá trị đơn</th>
                  <th className="p-3 text-right">Đã thanh toán</th>
                  <th className="p-3 text-right">Công nợ</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100">
                {customerReports.map((c, idx) => (
                  <tr key={idx} className="hover:bg-gray-50">
                    <td className="p-3 font-bold text-gray-900">{c.name}</td>
                    <td className="p-3 font-mono text-gray-600">{c.phone}</td>
                    <td className="p-3 text-gray-500 max-w-xs truncate">{c.address}</td>
                    <td className="p-3 text-center font-bold text-indigo-700">{c.ordersCount} đơn</td>
                    <td className="p-3 text-right font-medium">{formatCurrency(c.totalSpent)}</td>
                    <td className="p-3 text-right font-semibold text-emerald-700">{formatCurrency(c.totalPaid)}</td>
                    <td className="p-3 text-right font-bold text-rose-600">{formatCurrency(c.debt)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}

      </div>
    </div>
  );
};
