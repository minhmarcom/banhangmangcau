'use client';

import React, { useState, useMemo } from 'react';
import { Order } from '@/types';
import { formatCurrency, formatDate, formatDateTime, getOrderStatusBadge, getPaymentStatusBadge } from '@/lib/utils';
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
  AlertCircle 
} from 'lucide-react';

interface ReportsManagerProps {
  orders: Order[];
  isAdmin: boolean;
}

type ReportType = 
  | 'orders' 
  | 'revenue' 
  | 'deposits' 
  | 'debt' 
  | 'cost' 
  | 'shipping' 
  | 'profit' 
  | 'customers';

export const ReportsManager: React.FC<ReportsManagerProps> = ({ orders, isAdmin }) => {
  const [activeReport, setActiveReport] = useState<ReportType>('orders');
  
  // Bộ lọc
  const [filterMonth, setFilterMonth] = useState<string>('all');
  const [filterYear, setFilterYear] = useState<string>('2026');
  const [filterCustomer, setFilterCustomer] = useState<string>('all');
  const [filterProductType, setFilterProductType] = useState<string>('all');

  // Lọc dữ liệu đơn hàng
  const filteredOrders = useMemo(() => {
    return (orders || []).filter(order => {
      if (!order || order.status === 'deleted') return false;
      let date = new Date(order.createdAt || Date.now());
      if (isNaN(date.getTime())) date = new Date();
      const m = String(date.getMonth() + 1);
      const y = String(date.getFullYear());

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

  // Tổng hợp chỉ số tài chính của danh sách đơn đã lọc (Đồng bộ 100% với Dashboard & Đơn hàng)
  const totalRevenue = useMemo(() => filteredOrders.reduce((s, o) => s + (o.totalPayableByCustomer ?? o.totalItemAmount ?? 0), 0), [filteredOrders]);
  const totalCost = useMemo(() => filteredOrders.reduce((s, o) => s + (o.totalCostAmount || 0), 0), [filteredOrders]);
  const totalNetProfit = useMemo(() => filteredOrders.reduce((s, o) => s + (o.netProfit || 0), 0), [filteredOrders]);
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
          { id: 'cost', label: '5. Giá Nhập HTX', icon: Layers, adminOnly: true },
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
          <span className="text-[11px] font-semibold text-gray-500 block">Tổng Doanh Thu Hàng</span>
          <span className="text-sm sm:text-base font-black text-gray-900 block mt-0.5">{formatCurrency(totalRevenue)}</span>
          <span className="text-[10px] text-gray-400">{filteredOrders.length} đơn hàng</span>
        </div>

        {isAdmin && (
          <div className="bg-white p-3 sm:p-4 rounded-xl border border-gray-200/80 shadow-2xs">
            <span className="text-[11px] font-semibold text-gray-500 block">Tổng Giá Vốn HTX</span>
            <span className="text-sm sm:text-base font-black text-slate-800 block mt-0.5">{formatCurrency(totalCost)}</span>
            <span className="text-[10px] text-gray-400">Chi phí nhập nông sản</span>
          </div>
        )}

        {isAdmin && (
          <div className="bg-white p-3 sm:p-4 rounded-xl border border-emerald-200/80 bg-emerald-50/30 shadow-2xs">
            <div className="flex items-center justify-between">
              <span className="text-[11px] font-semibold text-emerald-900 block">Lợi Nhuận Ròng</span>
              <span className="text-[10px] bg-emerald-600 text-white px-1.5 py-0.2 rounded font-bold">{averageMargin}%</span>
            </div>
            <span className="text-sm sm:text-base font-black text-emerald-800 block mt-0.5">{formatCurrency(totalNetProfit)}</span>
            <span className="text-[10px] text-emerald-700 font-medium">Lãi thực tế bỏ túi</span>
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
                        o.status === 'delivered' ? 'bg-emerald-100 text-emerald-800' : 'bg-indigo-100 text-indigo-800'
                      }`}>
                        {o.status === 'delivered' ? '✓ Doanh thu chính thức (Đã giao)' : '⏳ Doanh thu dự kiến (Chưa giao)'}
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
                  <th className="p-3 text-right">Tiền đặt cọc</th>
                  <th className="p-3 text-right">Tỷ lệ cọc</th>
                  <th className="p-3 text-center">Trạng thái thanh toán</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100">
                {filteredOrders.map(o => {
                  const depositRatio = o.totalPayableByCustomer > 0 
                    ? ((o.totalDeposit / o.totalPayableByCustomer) * 100).toFixed(0) + '%' 
                    : '0%';
                  return (
                    <tr key={o.id} className="hover:bg-gray-50">
                      <td className="p-3 font-mono font-bold text-emerald-900">{o.orderCode}</td>
                      <td className="p-3 font-semibold">{o.customer.name}</td>
                      <td className="p-3 text-gray-700">{formatCurrency(o.totalPayableByCustomer)}</td>
                      <td className="p-3 text-right font-bold text-amber-800">{formatCurrency(o.totalDeposit)}</td>
                      <td className="p-3 text-right font-semibold text-gray-600">{depositRatio}</td>
                      <td className="p-3 text-center">
                        <span className={`px-2 py-0.5 rounded-full text-[10px] font-semibold border ${getPaymentStatusBadge(o.paymentStatus).color}`}>
                          {getPaymentStatusBadge(o.paymentStatus).label}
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

        {/* 5. BÁO CÁO GIÁ NHẬP HTX (ADMIN ONLY) */}
        {activeReport === 'cost' && isAdmin && (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="bg-teal-50 text-teal-950 font-bold border-b border-teal-200">
                <tr>
                  <th className="p-3">Mã đơn TAYNA</th>
                  <th className="p-3">Nhà cung cấp HTX</th>
                  <th className="p-3">Phiếu HTX</th>
                  <th className="p-3">Sản phẩm</th>
                  <th className="p-3 text-center">Khối lượng (kg)</th>
                  <th className="p-3 text-right">Đơn giá nhập</th>
                  <th className="p-3 text-right">Tổng tiền vốn</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100">
                {filteredOrders.map(o => {
                  const slip = o.htxSlips?.[0];
                  return (
                    <tr key={o.id} className="hover:bg-gray-50">
                      <td className="p-3 font-mono font-bold text-teal-950">{o.orderCode}</td>
                      <td className="p-3 font-semibold text-emerald-900">{slip?.supplierName || 'HTX NN Mãng Cầu Thạnh Tân'}</td>
                      <td className="p-3 font-mono text-gray-600">{slip?.slipCode || 'Ước tính tiêu chuẩn'}</td>
                      <td className="p-3">{o.items.map(i => i.productName).join(', ')}</td>
                      <td className="p-3 text-center font-bold">{slip ? slip.quantityKg : o.items.reduce((s, i) => s + i.totalWeight, 0)} kg</td>
                      <td className="p-3 text-right text-gray-700">{formatCurrency(slip ? slip.costPricePerKg : o.items[0]?.costPricePerUnit || 60000)}</td>
                      <td className="p-3 text-right font-bold text-teal-950">{formatCurrency(o.totalCostAmount)}</td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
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
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="bg-emerald-950 text-emerald-300 font-bold">
                <tr>
                  <th className="p-3">Mã đơn</th>
                  <th className="p-3">Khách hàng</th>
                  <th className="p-3 text-right">Doanh thu bán</th>
                  <th className="p-3 text-right">Giá vốn HTX</th>
                  <th className="p-3 text-right">Lợi nhuận gộp</th>
                  <th className="p-3 text-right">Cước TAYNA chịu</th>
                  <th className="p-3 text-right text-emerald-400 font-black">LỢI NHUẬN RÒNG</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100">
                {filteredOrders.map(o => (
                  <tr key={o.id} className="hover:bg-emerald-50/40">
                    <td className="p-3 font-mono font-bold text-emerald-900">{o.orderCode}</td>
                    <td className="p-3 font-semibold">{o.customer.name}</td>
                    <td className="p-3 text-right font-medium">
                      <div>{formatCurrency(o.totalItemAmount)}</div>
                      {(o.discountAmount || 0) > 0 && (
                        <div className="text-[10px] text-rose-600 font-semibold">- Giảm {formatCurrency(o.discountAmount)}</div>
                      )}
                    </td>
                    <td className="p-3 text-right text-gray-600">{formatCurrency(o.totalCostAmount)}</td>
                    <td className="p-3 text-right font-bold text-gray-900">{formatCurrency(o.grossProfit)}</td>
                    <td className="p-3 text-right text-orange-700">{formatCurrency(o.taynaShippingCost)}</td>
                    <td className="p-3 text-right font-black text-emerald-800">{formatCurrency(o.netProfit)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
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
