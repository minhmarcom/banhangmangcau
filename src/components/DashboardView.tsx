'use client';

import React, { useState, useMemo } from 'react';
import { Order, UserRole } from '@/types';
import { formatCurrency, formatDate, getOrderStatusBadge, getPaymentStatusBadge } from '@/lib/utils';
import { 
  DollarSign, 
  Coins, 
  CreditCard, 
  AlertCircle, 
  Truck, 
  TrendingUp, 
  ShoppingBag, 
  Calendar,
  Filter,
  CheckCircle2,
  Clock,
  Plus,
  Eye,
  User,
  Phone,
  AlertTriangle,
  ArrowRight,
  ShieldAlert
} from 'lucide-react';

interface DashboardViewProps {
  orders: Order[];
  onOpenCreateOrder: () => void;
  onSelectOrder: (order: Order) => void;
  onNavigateToOrdersWithFilter?: (filterType: string) => void;
  isAdmin: boolean;
  canViewCost?: boolean;
  canViewProfit?: boolean;
}

type PeriodFilter = 'today' | 'yesterday' | 'this_week' | 'this_month' | 'this_year' | 'all' | 'custom';

export const DashboardView: React.FC<DashboardViewProps> = ({
  orders,
  onOpenCreateOrder,
  onSelectOrder,
  onNavigateToOrdersWithFilter,
  isAdmin,
  canViewCost = true,
  canViewProfit = true,
}) => {
  const [filterPeriod, setFilterPeriod] = useState<PeriodFilter>('this_month');
  const [customStart, setCustomStart] = useState<string>('');
  const [customEnd, setCustomEnd] = useState<string>('');
  const [activeTaskFilter, setActiveTaskFilter] = useState<string | null>(null);

  const now = new Date();
  const todayStr = now.toISOString().split('T')[0];

  // Lọc đơn hàng theo thời gian được chọn
  const filteredOrders = useMemo(() => {
    return orders.filter(order => {
      const orderDate = new Date(order.createdAt);
      const orderDateStr = orderDate.toISOString().split('T')[0];

      if (filterPeriod === 'today') {
        return orderDateStr === todayStr;
      }
      if (filterPeriod === 'yesterday') {
        const yest = new Date(now);
        yest.setDate(yest.getDate() - 1);
        return orderDateStr === yest.toISOString().split('T')[0];
      }
      if (filterPeriod === 'this_week') {
        const firstDayOfWeek = new Date(now);
        firstDayOfWeek.setDate(now.getDate() - now.getDay());
        firstDayOfWeek.setHours(0, 0, 0, 0);
        return orderDate >= firstDayOfWeek;
      }
      if (filterPeriod === 'this_month') {
        return orderDate.getMonth() === now.getMonth() && orderDate.getFullYear() === now.getFullYear();
      }
      if (filterPeriod === 'this_year') {
        return orderDate.getFullYear() === now.getFullYear();
      }
      if (filterPeriod === 'custom') {
        if (customStart && orderDateStr < customStart) return false;
        if (customEnd && orderDateStr > customEnd) return false;
        return true;
      }
      return true; // 'all'
    });
  }, [orders, filterPeriod, customStart, customEnd, todayStr]);

  // =========================================================
  // 1. TÍNH TOÁN 6 CHỈ SỐ KPI CHUẨN
  // =========================================================
  // 1.1. Doanh thu đã giao (Doanh thu thực tế chính thức)
  const deliveredOrders = filteredOrders.filter(o => o.status === 'delivered');
  const officialRevenue = deliveredOrders.reduce((sum, o) => sum + (o.totalItemAmount || 0), 0);

  // Doanh thu dự kiến (Đơn chưa giao hoặc đang chuẩn bị/giao)
  const pendingOrShippingOrders = filteredOrders.filter(
    o => o.status === 'pending' || o.status === 'awaiting_deposit' || o.status === 'deposited' || o.status === 'awaiting_shipment' || o.status === 'shipping' || o.status === 'processing'
  );
  const expectedRevenue = pendingOrShippingOrders.reduce((sum, o) => sum + (o.totalItemAmount || 0), 0);

  // 1.2. Thực thu (Tiền đã thanh toán / đã cọc vào tài khoản)
  const activeOrders = filteredOrders.filter(o => o.status !== 'cancelled' && o.status !== 'refunded');
  const totalPaid = activeOrders.reduce((sum, o) => sum + (o.totalPaid || 0), 0);

  // 1.3. Tiền cọc (Tổng các khoản cọc)
  const totalDeposit = activeOrders.reduce((sum, o) => sum + (o.totalDeposit || 0), 0);

  // 1.4. Công nợ (Khách còn thiếu)
  const customerDebt = activeOrders.reduce((sum, o) => sum + (o.remainingBalance || 0), 0);

  // 1.5. Giá vốn (Tổng giá vốn các đơn đã xuất/giao)
  const totalCost = deliveredOrders.reduce((sum, o) => sum + (o.totalCostAmount || 0), 0);

  // 1.6. Lợi nhuận (Lợi nhuận ròng)
  const totalNetProfit = deliveredOrders.reduce((sum, o) => sum + (o.netProfit || 0), 0);

  // =========================================================
  // 2. DANH SÁCH CÔNG VIỆC CẦN XỬ LÝ (ACTIONABLE TASKS)
  // =========================================================
  // a) Đơn chờ xác nhận
  const pendingConfirmOrders = orders.filter(o => o.status === 'pending');

  // b) Đơn chưa cọc
  const unpaidDepositOrders = orders.filter(
    o => o.status !== 'cancelled' && o.status !== 'refunded' && (o.totalDeposit || 0) === 0 && o.paymentStatus === 'unpaid'
  );

  // c) Đơn cần giao hôm nay
  const deliverTodayOrders = orders.filter(o => {
    if (o.status === 'delivered' || o.status === 'cancelled' || o.status === 'refunded') return false;
    const exp = o.expectedDeliveryDate ? o.expectedDeliveryDate.split('T')[0] : '';
    return exp === todayStr;
  });

  // d) Đơn giao trễ
  const overdueOrders = orders.filter(o => {
    if (o.status === 'delivered' || o.status === 'cancelled' || o.status === 'refunded') return false;
    if (!o.expectedDeliveryDate) return false;
    const exp = o.expectedDeliveryDate.split('T')[0];
    return exp < todayStr;
  });

  // e) Đơn chưa thanh toán đủ (đã giao nhưng còn nợ)
  const deliveredWithDebtOrders = orders.filter(
    o => (o.status === 'delivered' || o.status === 'shipping') && (o.remainingBalance || 0) > 0
  );

  // Danh sách công việc đang được chọn xem
  const activeTaskListOrders = useMemo(() => {
    if (activeTaskFilter === 'pending') return pendingConfirmOrders;
    if (activeTaskFilter === 'unpaid_deposit') return unpaidDepositOrders;
    if (activeTaskFilter === 'deliver_today') return deliverTodayOrders;
    if (activeTaskFilter === 'overdue') return overdueOrders;
    if (activeTaskFilter === 'delivered_debt') return deliveredWithDebtOrders;
    return [];
  }, [activeTaskFilter, pendingConfirmOrders, unpaidDepositOrders, deliverTodayOrders, overdueOrders, deliveredWithDebtOrders]);

  return (
    <div className="space-y-3 sm:space-y-4">
      {/* ========================================================= */}
      {/* 1. HEADER & BỘ LỌC THỜI GIAN NHANH                         */}
      {/* ========================================================= */}
      <div className="bg-white p-3 sm:p-4 rounded-xl border border-gray-200/80 shadow-xs space-y-2.5">
        <div className="flex items-center justify-between gap-2">
          <div>
            <h2 className="text-base sm:text-lg font-black text-gray-900 tracking-tight leading-tight">
              Tổng Quan Vận Hành
            </h2>
            <div className="flex items-center gap-1.5 text-[11px] text-gray-500 mt-0.5">
              <span>Hôm nay: <strong>{formatDate(new Date().toISOString())}</strong></span>
              <span>•</span>
              <span className="text-emerald-700 font-bold">{orders.length} đơn toàn hệ thống</span>
            </div>
          </div>

          <button
            onClick={onOpenCreateOrder}
            className="px-3 py-1.5 bg-emerald-700 hover:bg-emerald-800 text-white rounded-lg text-xs font-bold flex items-center gap-1 shadow-xs active:scale-95 transition-all"
          >
            <Plus className="w-3.5 h-3.5" />
            <span>Tạo Đơn Mới</span>
          </button>
        </div>

        {/* Bộ lọc: Ngày, Tuần, Tháng, Năm, Tùy chọn */}
        <div className="flex items-center gap-1.5 overflow-x-auto pb-0.5 no-scrollbar text-xs border-t border-gray-100 pt-2">
          <span className="text-gray-400 text-[11px] font-medium shrink-0 flex items-center gap-0.5">
            <Filter className="w-3 h-3" /> Kỳ:
          </span>
          {[
            { id: 'today', label: 'Hôm nay' },
            { id: 'yesterday', label: 'Hôm qua' },
            { id: 'this_week', label: 'Tuần này' },
            { id: 'this_month', label: 'Tháng này' },
            { id: 'this_year', label: 'Năm nay' },
            { id: 'all', label: 'Toàn bộ' },
            { id: 'custom', label: 'Tùy chọn' },
          ].map((item) => (
            <button
              key={item.id}
              onClick={() => setFilterPeriod(item.id as PeriodFilter)}
              className={`px-2.5 py-1 rounded-lg text-[11px] font-semibold whitespace-nowrap transition-colors ${
                filterPeriod === item.id
                  ? 'bg-emerald-800 text-white shadow-xs'
                  : 'bg-gray-100 text-gray-600 hover:bg-gray-200'
              }`}
            >
              {item.label}
            </button>
          ))}
        </div>

        {/* Ô chọn ngày tùy chỉnh */}
        {filterPeriod === 'custom' && (
          <div className="flex items-center gap-2 text-xs pt-1 border-t border-gray-100 text-gray-600">
            <span>Từ:</span>
            <input
              type="date"
              value={customStart}
              onChange={(e) => setCustomStart(e.target.value)}
              className="px-2 py-1 border border-gray-300 rounded text-xs bg-gray-50"
            />
            <span>Đến:</span>
            <input
              type="date"
              value={customEnd}
              onChange={(e) => setCustomEnd(e.target.value)}
              className="px-2 py-1 border border-gray-300 rounded text-xs bg-gray-50"
            />
          </div>
        )}
      </div>

      {/* ========================================================= */}
      {/* 2. HIỂN THỊ ĐÚNG 6 CHỈ SỐ KPI CHUẨN                        */}
      {/* ========================================================= */}
      <div className="grid grid-cols-2 lg:grid-cols-3 gap-2 sm:gap-3">
        {/* CHỈ SỐ 1: DOANH THU ĐÃ GIAO (Phân biệt Doanh thu dự kiến) */}
        <div className="bg-white p-3 sm:p-4 rounded-xl border border-gray-200/80 shadow-xs flex flex-col justify-between">
          <div>
            <div className="flex items-center justify-between text-gray-500">
              <span className="text-[10px] sm:text-xs font-bold uppercase tracking-tight text-emerald-900">
                1. Doanh Thu Đã Giao
              </span>
              <DollarSign className="w-4 h-4 text-emerald-700" />
            </div>
            <div className="text-base sm:text-xl font-black text-emerald-950 mt-1">
              {formatCurrency(officialRevenue)}
            </div>
          </div>
          <div className="pt-2 mt-2 border-t border-gray-100 text-[10px] text-gray-500">
            Dự kiến (đang xử lý): <strong className="text-indigo-700 font-bold">{formatCurrency(expectedRevenue)}</strong>
          </div>
        </div>

        {/* CHỈ SỐ 2: THỰC THU (Tiền thực nhận vào tài khoản/tiền mặt) */}
        <div className="bg-white p-3 sm:p-4 rounded-xl border border-gray-200/80 shadow-xs flex flex-col justify-between">
          <div>
            <div className="flex items-center justify-between text-gray-500">
              <span className="text-[10px] sm:text-xs font-bold uppercase tracking-tight text-teal-900">
                2. Thực Thu
              </span>
              <Coins className="w-4 h-4 text-teal-700" />
            </div>
            <div className="text-base sm:text-xl font-black text-teal-800 mt-1">
              {formatCurrency(totalPaid)}
            </div>
          </div>
          <div className="pt-2 mt-2 border-t border-gray-100 text-[10px] text-gray-500">
            Đã vào tài khoản / nhận tiền mặt
          </div>
        </div>

        {/* CHỈ SỐ 3: TIỀN CỌC */}
        <div className="bg-white p-3 sm:p-4 rounded-xl border border-gray-200/80 shadow-xs flex flex-col justify-between">
          <div>
            <div className="flex items-center justify-between text-gray-500">
              <span className="text-[10px] sm:text-xs font-bold uppercase tracking-tight text-indigo-900">
                3. Tiền Cọc
              </span>
              <CreditCard className="w-4 h-4 text-indigo-700" />
            </div>
            <div className="text-base sm:text-xl font-black text-indigo-900 mt-1">
              {formatCurrency(totalDeposit)}
            </div>
          </div>
          <div className="pt-2 mt-2 border-t border-gray-100 text-[10px] text-gray-500">
            Cọc đặt đơn giữ hàng
          </div>
        </div>

        {/* CHỈ SỐ 4: CÔNG NỢ (Tiền khách còn nợ) */}
        <div className="bg-white p-3 sm:p-4 rounded-xl border border-rose-200 shadow-xs bg-rose-50/20 flex flex-col justify-between">
          <div>
            <div className="flex items-center justify-between text-rose-700">
              <span className="text-[10px] sm:text-xs font-bold uppercase tracking-tight text-rose-800">
                4. Công Nợ
              </span>
              <AlertCircle className="w-4 h-4 text-rose-600" />
            </div>
            <div className="text-base sm:text-xl font-black text-rose-600 mt-1">
              {formatCurrency(customerDebt)}
            </div>
          </div>
          <div className="pt-2 mt-2 border-t border-rose-100 text-[10px] text-rose-700 font-semibold">
            Tiền khách chưa thanh toán đủ
          </div>
        </div>

        {/* CHỈ SỐ 5: GIÁ VỐN (Chỉ hiển thị nếu có quyền canViewCost) */}
        {canViewCost ? (
          <div className="bg-white p-3 sm:p-4 rounded-xl border border-gray-200/80 shadow-xs flex flex-col justify-between">
            <div>
              <div className="flex items-center justify-between text-gray-500">
                <span className="text-[10px] sm:text-xs font-bold uppercase tracking-tight text-slate-700">
                  5. Giá Vốn
                </span>
                <Truck className="w-4 h-4 text-slate-600" />
              </div>
              <div className="text-base sm:text-xl font-black text-slate-800 mt-1">
                {formatCurrency(totalCost)}
              </div>
            </div>
            <div className="pt-2 mt-2 border-t border-gray-100 text-[10px] text-gray-500">
              Tổng tiền nhập HTX các đơn đã xuất
            </div>
          </div>
        ) : (
          <div className="bg-gray-50 p-3 sm:p-4 rounded-xl border border-dashed border-gray-200 flex flex-col justify-center items-center text-center text-gray-400">
            <ShieldAlert className="w-4 h-4 mb-1" />
            <span className="text-[11px] font-semibold">Giá Vốn: Bảo Mật</span>
          </div>
        )}

        {/* CHỈ SỐ 6: LỢI NHUẬN (Chỉ hiển thị nếu có quyền canViewProfit) */}
        {canViewProfit ? (
          <div className="bg-gradient-to-br from-emerald-800 to-teal-950 text-white p-3 sm:p-4 rounded-xl shadow-xs flex flex-col justify-between">
            <div>
              <div className="flex items-center justify-between text-emerald-200">
                <span className="text-[10px] sm:text-xs font-bold uppercase tracking-tight">
                  6. Lợi Nhuận
                </span>
                <TrendingUp className="w-4 h-4 text-emerald-300" />
              </div>
              <div className="text-base sm:text-xl font-black text-emerald-200 mt-1">
                {formatCurrency(totalNetProfit)}
              </div>
            </div>
            <div className="pt-2 mt-2 border-t border-emerald-700/50 text-[10px] text-emerald-300">
              Lợi nhuận ròng sau chi phí & ship
            </div>
          </div>
        ) : (
          <div className="bg-gray-50 p-3 sm:p-4 rounded-xl border border-dashed border-gray-200 flex flex-col justify-center items-center text-center text-gray-400">
            <ShieldAlert className="w-4 h-4 mb-1" />
            <span className="text-[11px] font-semibold">Lợi Nhuận: Bảo Mật</span>
          </div>
        )}
      </div>

      {/* ========================================================= */}
      {/* 3. DANH SÁCH CÔNG VIỆC CẦN XỬ LÝ (ACTIONABLE TASKS)       */}
      {/* ========================================================= */}
      <div className="bg-white p-3 sm:p-4 rounded-xl border border-gray-200/80 shadow-xs space-y-3">
        <div className="flex items-center justify-between">
          <h3 className="font-black text-sm text-gray-900 flex items-center gap-1.5">
            <Clock className="w-4 h-4 text-amber-600" /> Công Việc Cần Xử Lý Ngay
          </h3>
          <span className="text-[10px] text-gray-400">Chạm vào mục để xem danh sách</span>
        </div>

        {/* Grid 5 tác vụ cần xử lý */}
        <div className="grid grid-cols-2 sm:grid-cols-5 gap-2">
          {/* Tác vụ 1: Đơn chờ xác nhận */}
          <button
            onClick={() => setActiveTaskFilter(activeTaskFilter === 'pending' ? null : 'pending')}
            className={`p-2.5 rounded-xl border text-left transition-all ${
              activeTaskFilter === 'pending'
                ? 'bg-amber-100 border-amber-500 shadow-sm ring-2 ring-amber-400/20'
                : 'bg-amber-50/50 border-amber-200 hover:bg-amber-50'
            }`}
          >
            <div className="flex items-center justify-between">
              <span className="text-[10px] font-bold text-amber-900 uppercase">Chờ Xác Nhận</span>
              <span className="w-5 h-5 rounded-full bg-amber-600 text-white font-bold text-xs flex items-center justify-center">
                {pendingConfirmOrders.length}
              </span>
            </div>
            <p className="text-[10px] text-amber-800 mt-1">Cần liên hệ khách duyệt</p>
          </button>

          {/* Tác vụ 2: Đơn chưa cọc */}
          <button
            onClick={() => setActiveTaskFilter(activeTaskFilter === 'unpaid_deposit' ? null : 'unpaid_deposit')}
            className={`p-2.5 rounded-xl border text-left transition-all ${
              activeTaskFilter === 'unpaid_deposit'
                ? 'bg-rose-100 border-rose-500 shadow-sm ring-2 ring-rose-400/20'
                : 'bg-rose-50/50 border-rose-200 hover:bg-rose-50'
            }`}
          >
            <div className="flex items-center justify-between">
              <span className="text-[10px] font-bold text-rose-900 uppercase">Chưa Cọc</span>
              <span className="w-5 h-5 rounded-full bg-rose-600 text-white font-bold text-xs flex items-center justify-center">
                {unpaidDepositOrders.length}
              </span>
            </div>
            <p className="text-[10px] text-rose-800 mt-1">Nhắc khách chuyển cọc</p>
          </button>

          {/* Tác vụ 3: Đơn cần giao hôm nay */}
          <button
            onClick={() => setActiveTaskFilter(activeTaskFilter === 'deliver_today' ? null : 'deliver_today')}
            className={`p-2.5 rounded-xl border text-left transition-all ${
              activeTaskFilter === 'deliver_today'
                ? 'bg-blue-100 border-blue-500 shadow-sm ring-2 ring-blue-400/20'
                : 'bg-blue-50/50 border-blue-200 hover:bg-blue-50'
            }`}
          >
            <div className="flex items-center justify-between">
              <span className="text-[10px] font-bold text-blue-900 uppercase">Giao Hôm Nay</span>
              <span className="w-5 h-5 rounded-full bg-blue-600 text-white font-bold text-xs flex items-center justify-center">
                {deliverTodayOrders.length}
              </span>
            </div>
            <p className="text-[10px] text-blue-800 mt-1">Lịch giao trong ngày</p>
          </button>

          {/* Tác vụ 4: Đơn giao trễ */}
          <button
            onClick={() => setActiveTaskFilter(activeTaskFilter === 'overdue' ? null : 'overdue')}
            className={`p-2.5 rounded-xl border text-left transition-all ${
              activeTaskFilter === 'overdue'
                ? 'bg-purple-100 border-purple-500 shadow-sm ring-2 ring-purple-400/20'
                : 'bg-purple-50/50 border-purple-200 hover:bg-purple-50'
            }`}
          >
            <div className="flex items-center justify-between">
              <span className="text-[10px] font-bold text-purple-900 uppercase">Giao Trễ</span>
              <span className="w-5 h-5 rounded-full bg-purple-700 text-white font-bold text-xs flex items-center justify-center">
                {overdueOrders.length}
              </span>
            </div>
            <p className="text-[10px] text-purple-800 mt-1">Quá ngày hẹn khách</p>
          </button>

          {/* Tác vụ 5: Đơn chưa thanh toán đủ */}
          <button
            onClick={() => setActiveTaskFilter(activeTaskFilter === 'delivered_debt' ? null : 'delivered_debt')}
            className={`p-2.5 rounded-xl border text-left transition-all ${
              activeTaskFilter === 'delivered_debt'
                ? 'bg-teal-100 border-teal-500 shadow-sm ring-2 ring-teal-400/20'
                : 'bg-teal-50/50 border-teal-200 hover:bg-teal-50'
            }`}
          >
            <div className="flex items-center justify-between">
              <span className="text-[10px] font-bold text-teal-900 uppercase">Chưa Thu Đủ</span>
              <span className="w-5 h-5 rounded-full bg-teal-700 text-white font-bold text-xs flex items-center justify-center">
                {deliveredWithDebtOrders.length}
              </span>
            </div>
            <p className="text-[10px] text-teal-800 mt-1">Còn công nợ phải thu</p>
          </button>
        </div>

        {/* Danh sách đơn hàng mở rộng khi bấm vào từng công việc */}
        {activeTaskFilter && (
          <div className="p-3 bg-gray-50 rounded-xl border border-gray-200 space-y-2 mt-2">
            <div className="flex items-center justify-between text-xs font-bold text-gray-800 pb-1 border-b border-gray-200">
              <span>
                Danh sách: {
                  activeTaskFilter === 'pending' ? 'Đơn chờ xác nhận' :
                  activeTaskFilter === 'unpaid_deposit' ? 'Đơn chưa cọc' :
                  activeTaskFilter === 'deliver_today' ? 'Đơn cần giao hôm nay' :
                  activeTaskFilter === 'overdue' ? 'Đơn giao trễ' : 'Đơn chưa thanh toán đủ'
                } ({activeTaskListOrders.length})
              </span>
              <button 
                onClick={() => setActiveTaskFilter(null)}
                className="text-[11px] text-gray-500 hover:text-gray-800"
              >
                Đóng lại
              </button>
            </div>

            {activeTaskListOrders.length === 0 ? (
              <div className="text-center py-4 text-gray-400 text-xs">
                Tuyệt vời! Không có đơn hàng nào tồn đọng trong mục này.
              </div>
            ) : (
              <div className="space-y-1.5 max-h-60 overflow-y-auto pr-1">
                {activeTaskListOrders.map(order => {
                  const statusBadge = getOrderStatusBadge(order.status);
                  return (
                    <div
                      key={order.id}
                      onClick={() => onSelectOrder(order)}
                      className="p-2.5 bg-white rounded-lg border border-gray-200 hover:border-emerald-400 cursor-pointer flex items-center justify-between transition-all"
                    >
                      <div>
                        <div className="flex items-center gap-1.5">
                          <span className="font-bold text-xs text-gray-950">{order.customer.name}</span>
                          <span className="font-bold text-[10px] text-emerald-800 bg-emerald-50 px-1.5 py-0.2 rounded border border-emerald-100">{order.orderCode}</span>
                        </div>
                        <div className="text-[11px] text-gray-500 mt-0.5">
                          {order.items.map(i => `${i.productName} (${i.quantity})`).join(', ')}
                        </div>
                      </div>

                      <div className="text-right shrink-0">
                        <span className="font-bold text-xs text-gray-900 block">
                          {formatCurrency(order.totalPayableByCustomer)}
                        </span>
                        {order.remainingBalance > 0 && (
                          <span className="text-[10px] font-bold text-rose-600">
                            Nợ: {formatCurrency(order.remainingBalance)}
                          </span>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        )}
      </div>

      {/* ========================================================= */}
      {/* 4. ĐƠN HÀNG GẦN ĐÂY                                        */}
      {/* ========================================================= */}
      <div className="bg-white p-3 sm:p-4 rounded-xl border border-gray-200/80 shadow-xs space-y-2.5">
        <div className="flex items-center justify-between">
          <h3 className="font-black text-sm text-gray-900">
            Đơn Hàng Gần Đây
          </h3>
          <span className="text-[10px] text-gray-400">5 đơn mới nhất</span>
        </div>

        <div className="space-y-2">
          {orders.slice(0, 5).map(order => {
            const statusBadge = getOrderStatusBadge(order.status);
            const paymentBadge = getPaymentStatusBadge(order.paymentStatus);

            return (
              <div
                key={order.id}
                onClick={() => onSelectOrder(order)}
                className="p-3 bg-gray-50/70 hover:bg-emerald-50/40 rounded-xl border border-gray-200 hover:border-emerald-300 transition-all cursor-pointer flex items-center justify-between gap-2"
              >
                <div className="space-y-1 min-w-0">
                  <div className="flex items-center gap-1.5 flex-wrap">
                    <span className="font-black text-xs text-gray-950 truncate max-w-[140px]">
                      {order.customer.name}
                    </span>
                    <span className="font-bold text-[10px] text-emerald-800 bg-emerald-50 px-1.5 py-0.2 rounded border border-emerald-100">
                      {order.orderCode}
                    </span>
                    <span className={`px-1.5 py-0.2 rounded text-[9px] font-bold border ${statusBadge.color}`}>
                      {statusBadge.label}
                    </span>
                  </div>

                  <div className="text-[11px] text-gray-500 truncate">
                    {order.items.map(i => `${i.productName} (${i.packageSpec || i.quantity})`).join(', ')}
                  </div>
                </div>

                <div className="text-right shrink-0">
                  <div className="text-xs font-black text-gray-950">
                    {formatCurrency(order.totalPayableByCustomer)}
                  </div>
                  <span className={`px-1.5 py-0.2 rounded text-[9px] font-semibold border inline-block mt-0.5 ${paymentBadge.color}`}>
                    {paymentBadge.label}
                  </span>
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
};
