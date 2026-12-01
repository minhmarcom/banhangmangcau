'use client';

import React, { useState, useMemo } from 'react';
import { Order, HTXInvoice } from '@/types';
import { formatCurrency, formatDate, getOrderStatusBadge, getPaymentStatusBadge, toVietnamDateKey } from '@/lib/utils';
import { 
  DollarSign, 
  Coins, 
  CreditCard, 
  AlertCircle, 
  Truck, 
  TrendingUp, 
  Calendar,
  Filter,
  CheckCircle2,
  Clock,
  Plus,
  Eye,
  EyeOff,
  User,
  Phone,
  AlertTriangle,
  ArrowRight,
  ShieldAlert,
  ChevronRight,
  ChevronDown,
  ChevronUp,
  Package,
  Layers,
  Percent,
  Receipt
} from 'lucide-react';

interface DashboardViewProps {
  orders: Order[];
  htxInvoices?: HTXInvoice[];
  onOpenCreateOrder: () => void;
  onOpenAddHtxInvoice?: () => void;
  onOpenHtxLedger?: () => void;
  onSelectOrder: (order: Order) => void;
  onNavigateToOrdersWithFilter?: (filterType: string) => void;
  isAdmin: boolean;
  canViewCost?: boolean;
  canViewProfit?: boolean;
}

type PeriodFilter = 'today' | 'yesterday' | 'this_week' | 'this_month' | 'last_month' | 'this_year' | 'all' | 'custom';

function matchesDatePeriod(
  dateKey: string,
  period: PeriodFilter,
  todayKey: string,
  yesterdayKey: string,
  weekStartKey: string,
  thisMonthYm: string,
  lastMonthYm: string,
  thisYear: string,
  customStart: string,
  customEnd: string
): boolean {
  if (!dateKey) return period === 'all';
  switch (period) {
    case 'today':
      return dateKey === todayKey;
    case 'yesterday':
      return dateKey === yesterdayKey;
    case 'this_week':
      return dateKey >= weekStartKey && dateKey <= todayKey;
    case 'this_month':
      return dateKey.slice(0, 7) === thisMonthYm;
    case 'last_month':
      return dateKey.slice(0, 7) === lastMonthYm;
    case 'this_year':
      return dateKey.slice(0, 4) === thisYear;
    case 'custom':
      if (customStart && customEnd) {
        return dateKey >= customStart && dateKey <= customEnd;
      }
      return true;
    default:
      return true;
  }
}

export const DashboardView: React.FC<DashboardViewProps> = ({
  orders,
  htxInvoices = [],
  onOpenCreateOrder,
  onOpenAddHtxInvoice,
  onOpenHtxLedger,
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
  const [showInternalFinancials, setShowInternalFinancials] = useState<boolean>(false);

  const now = new Date();
  const todayStr = toVietnamDateKey(now);
  const [ty, tm, td] = todayStr.split('-').map(Number);
  const vnTodayDate = new Date(Date.UTC(ty, tm - 1, td));

  const yestDate = new Date(vnTodayDate);
  yestDate.setUTCDate(yestDate.getUTCDate() - 1);
  const yesterdayStr = yestDate.toISOString().slice(0, 10);

  const dayOfWeek = vnTodayDate.getUTCDay(); // 0=CN..6=T7
  const diffToMonday = dayOfWeek === 0 ? 6 : dayOfWeek - 1;
  const mondayDate = new Date(vnTodayDate);
  mondayDate.setUTCDate(mondayDate.getUTCDate() - diffToMonday);
  const weekStartStr = mondayDate.toISOString().slice(0, 10);

  const thisMonthYm = todayStr.slice(0, 7);
  const lastMonthDate = new Date(Date.UTC(ty, tm - 2, 1));
  const lastMonthYm = lastMonthDate.toISOString().slice(0, 7);
  const thisYearStr = todayStr.slice(0, 4);

  // Lọc đơn hàng theo thời gian được chọn
  const filteredOrders = useMemo(() => {
    return orders.filter(order => {
      if (order.status === 'deleted') return false;
      const orderDateKey = toVietnamDateKey(order.createdAt || new Date());
      return matchesDatePeriod(
        orderDateKey,
        filterPeriod,
        todayStr,
        yesterdayStr,
        weekStartStr,
        thisMonthYm,
        lastMonthYm,
        thisYearStr,
        customStart,
        customEnd
      );
    });
  }, [orders, filterPeriod, customStart, customEnd, todayStr, yesterdayStr, weekStartStr, thisMonthYm, lastMonthYm, thisYearStr]);

  // Lọc Hóa đơn vốn HTX theo đúng kỳ thời gian được chọn
  const filteredHtxInvoices = useMemo(() => {
    return htxInvoices.filter(inv => {
      const invKey = toVietnamDateKey(inv.invoiceDate);
      return matchesDatePeriod(
        invKey,
        filterPeriod,
        todayStr,
        yesterdayStr,
        weekStartStr,
        thisMonthYm,
        lastMonthYm,
        thisYearStr,
        customStart,
        customEnd
      );
    });
  }, [htxInvoices, filterPeriod, customStart, customEnd, todayStr, yesterdayStr, weekStartStr, thisMonthYm, lastMonthYm, thisYearStr]);

  // =========================================================
  // TÍNH TOÁN CHỈ SỐ TÀI CHÍNH CỐT LÕI
  // =========================================================
  
  // 1. Doanh thu đã giao thành công (chỉ tính đơn delivered hoặc fully_paid)
  const deliveredOrders = filteredOrders.filter(o => o.status === 'delivered' || o.status === 'fully_paid');
  const officialRevenue = deliveredOrders.reduce((sum, o) => sum + (o.totalPayableByCustomer || 0), 0);

  // Tổng bán ra (tất cả đơn không hủy trong kỳ - đã trừ giảm giá)
  const nonCancelledOrders = filteredOrders.filter(o => o.status !== 'cancelled');
  const expectedRevenue = nonCancelledOrders.reduce((sum, o) => sum + (o.totalPayableByCustomer || 0), 0);

  // 2. Thực thu (Tổng tiền thực nhận từ thanh toán/tiền mặt/chuyển khoản)
  const totalActualReceived = filteredOrders.reduce((sum, o) => sum + (o.totalPaid || 0), 0);

  // 3. Tiền cọc (Tổng tiền cọc của các đơn đang giữ hàng)
  const totalDepositAmount = filteredOrders.reduce((sum, o) => sum + (o.totalDeposit || 0), 0);

  // 4. Công nợ khách còn thiếu (Tổng số tiền còn thiếu của các đơn chưa thanh toán đủ)
  const totalCustomerDebt = nonCancelledOrders.reduce((sum, o) => sum + (o.remainingBalance || 0), 0);

  // 5. Tổng Hóa đơn HTX thực tế (nhập theo phiếu HTX) & Giá vốn ước tính từ đơn (tham khảo)
  const totalActualHtxInvoices = filteredHtxInvoices.reduce((sum, inv) => sum + (inv.amount || 0), 0);
  const totalEstimatedOrderCost = nonCancelledOrders.reduce((sum, o) => sum + (o.totalCostAmount || 0), 0);
  const totalOtherCosts = nonCancelledOrders.reduce((sum, o) => sum + (o.otherInternalCosts || 0), 0);

  // 6. Lợi nhuận thực tế còn lại = Tổng bán ra - Tổng Hóa đơn HTX (- Chi phí ngoài nếu có)
  const totalNetProfit = expectedRevenue - totalActualHtxInvoices - totalOtherCosts;

  // =========================================================
  // DANH SÁCH 5 CÔNG VIỆC CẦN XỬ LÝ (ACTIONABLE TASKS)
  // =========================================================
  const pendingConfirmOrders = useMemo(() => orders.filter(o => o.status === 'pending'), [orders]);
  const unpaidDepositOrders = useMemo(() => orders.filter(o => o.status === 'awaiting_deposit' || (o.totalDeposit === 0 && o.status !== 'cancelled' && o.status !== 'delivered')), [orders]);
  const deliverTodayOrders = useMemo(() => orders.filter(o => {
    if (o.status === 'cancelled' || o.status === 'delivered') return false;
    const dateStr = o.expectedDeliveryDate ? o.expectedDeliveryDate.split('T')[0] : '';
    return dateStr === todayStr;
  }), [orders, todayStr]);
  const overdueOrders = useMemo(() => orders.filter(o => {
    if (o.status === 'cancelled' || o.status === 'delivered') return false;
    const dateStr = o.expectedDeliveryDate ? o.expectedDeliveryDate.split('T')[0] : '';
    return dateStr && dateStr < todayStr;
  }), [orders, todayStr]);
  const deliveredWithDebtOrders = useMemo(() => orders.filter(o => (o.status === 'delivered' || o.status === 'fully_paid') && o.remainingBalance > 0), [orders]);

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
    <div className="space-y-4 sm:space-y-6 pb-6 select-none">
      
      {/* ========================================================= */}
      {/* 1. APP HEADER THIẾT KẾ NATIVE VỚI BỘ CHỌN KỲ CHUẨN IOS     */}
      {/* ========================================================= */}
      <div className="bg-white rounded-3xl p-4 sm:p-5 shadow-sm border border-slate-100 space-y-3.5">
        <div className="flex items-center justify-between gap-3">
          <div>
            <h1 className="text-lg sm:text-xl font-black text-slate-900 tracking-tight">
              Tổng Quan Vận Hành
            </h1>
            <p className="text-xs text-slate-500 font-medium mt-0.5">
              Hôm nay: <span className="font-semibold text-slate-700">{formatDate(new Date().toISOString())}</span> • <span className="text-emerald-700 font-bold">{orders.length} đơn</span>
            </p>
          </div>

          <button
            onClick={onOpenCreateOrder}
            className="py-2 px-3.5 bg-emerald-800 hover:bg-emerald-900 active:scale-95 text-white rounded-2xl text-xs font-black flex items-center gap-1.5 shadow-md shadow-emerald-900/15 transition-all"
          >
            <Plus className="w-4 h-4 stroke-[3]" />
            <span>Tạo Đơn</span>
          </button>
        </div>

        {/* Thanh cuộn kỳ thời gian dạng Segmented Pill của Mobile App */}
        <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar py-0.5 text-xs">
          {[
            { id: 'today', label: 'Hôm nay' },
            { id: 'yesterday', label: 'Hôm qua' },
            { id: 'this_week', label: 'Tuần này' },
            { id: 'this_month', label: 'Tháng này' },
            { id: 'last_month', label: 'Tháng trước' },
            { id: 'this_year', label: 'Năm nay' },
            { id: 'all', label: 'Tất cả' },
            { id: 'custom', label: 'Tùy chọn' },
          ].map((item) => (
            <button
              key={item.id}
              onClick={() => setFilterPeriod(item.id as PeriodFilter)}
              className={`px-3 py-1.5 rounded-xl text-xs font-bold whitespace-nowrap transition-all ${
                filterPeriod === item.id
                  ? 'bg-slate-900 text-white shadow-sm'
                  : 'bg-slate-100/80 text-slate-600 hover:bg-slate-200 active:scale-95'
              }`}
            >
              {item.label}
            </button>
          ))}
        </div>

        {/* Tùy chọn ngày nếu chọn custom */}
        {filterPeriod === 'custom' && (
          <div className="flex items-center gap-2 text-xs pt-2 border-t border-slate-100 text-slate-600 animate-fade-in">
            <span>Từ:</span>
            <input
              type="date"
              value={customStart}
              onChange={(e) => setCustomStart(e.target.value)}
              className="px-2.5 py-1.5 border border-slate-200 rounded-xl text-xs bg-slate-50 font-medium"
            />
            <span>Đến:</span>
            <input
              type="date"
              value={customEnd}
              onChange={(e) => setCustomEnd(e.target.value)}
              className="px-2.5 py-1.5 border border-slate-200 rounded-xl text-xs bg-slate-50 font-medium"
            />
          </div>
        )}
      </div>

      {/* ========================================================= */}
      {/* 2. 4 CHỈ SỐ BÁN HÀNG CỐT LÕI (ƯU TIÊN HIỂN THỊ HÀNG ĐẦU)   */}
      {/* ========================================================= */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-2.5 sm:gap-4">
        
        {/* CHỈ SỐ 1: DOANH THU ĐÃ GIAO */}
        <div className="bg-white p-4 rounded-3xl border border-slate-100 shadow-sm flex flex-col justify-between">
          <div>
            <div className="flex items-center justify-between">
              <span className="text-[11px] font-bold uppercase tracking-wider text-emerald-800">
                Doanh Thu Đã Giao
              </span>
              <div className="w-7 h-7 rounded-xl bg-emerald-50 text-emerald-700 flex items-center justify-center">
                <TrendingUp className="w-4 h-4 stroke-[2.2]" />
              </div>
            </div>
            <div className="text-xl sm:text-2xl font-black text-slate-950 mt-2 tracking-tight">
              {formatCurrency(officialRevenue)}
            </div>
          </div>
          <div className="pt-2.5 mt-2.5 border-t border-slate-100 text-[11px] text-slate-500 font-medium flex items-center justify-between">
            <span>Dự kiến:</span>
            <span className="text-slate-800 font-bold">{formatCurrency(expectedRevenue)}</span>
          </div>
        </div>

        {/* CHỈ SỐ 2: THỰC THU */}
        <div className="bg-white p-4 rounded-3xl border border-slate-100 shadow-sm flex flex-col justify-between">
          <div>
            <div className="flex items-center justify-between">
              <span className="text-[11px] font-bold uppercase tracking-wider text-blue-800">
                Tiền Thực Thu
              </span>
              <div className="w-7 h-7 rounded-xl bg-blue-50 text-blue-700 flex items-center justify-center">
                <CreditCard className="w-4 h-4 stroke-[2.2]" />
              </div>
            </div>
            <div className="text-xl sm:text-2xl font-black text-slate-950 mt-2 tracking-tight">
              {formatCurrency(totalActualReceived)}
            </div>
          </div>
          <div className="pt-2.5 mt-2.5 border-t border-slate-100 text-[11px] text-slate-500 font-medium flex items-center justify-between">
            <span>Tiền đã thu về</span>
            <span className="text-blue-700 font-bold">Thực tế</span>
          </div>
        </div>

        {/* CHỈ SỐ 3: TIỀN CỌC */}
        <div className="bg-white p-4 rounded-3xl border border-slate-100 shadow-sm flex flex-col justify-between">
          <div>
            <div className="flex items-center justify-between">
              <span className="text-[11px] font-bold uppercase tracking-wider text-amber-800">
                Tiền Cọc Giữ Hàng
              </span>
              <div className="w-7 h-7 rounded-xl bg-amber-50 text-amber-700 flex items-center justify-center">
                <Coins className="w-4 h-4 stroke-[2.2]" />
              </div>
            </div>
            <div className="text-xl sm:text-2xl font-black text-slate-950 mt-2 tracking-tight">
              {formatCurrency(totalDepositAmount)}
            </div>
          </div>
          <div className="pt-2.5 mt-2.5 border-t border-slate-100 text-[11px] text-slate-500 font-medium flex items-center justify-between">
            <span>Giữ chỗ trước</span>
            <span className="text-amber-800 font-bold">Bảo đảm vụ</span>
          </div>
        </div>

        {/* CHỈ SỐ 4: CÔNG NỢ */}
        <div className="bg-white p-4 rounded-3xl border border-slate-100 shadow-sm flex flex-col justify-between">
          <div>
            <div className="flex items-center justify-between">
              <span className="text-[11px] font-bold uppercase tracking-wider text-rose-800">
                Khách Còn Nợ
              </span>
              <div className="w-7 h-7 rounded-xl bg-rose-50 text-rose-700 flex items-center justify-center">
                <AlertCircle className="w-4 h-4 stroke-[2.2]" />
              </div>
            </div>
            <div className="text-xl sm:text-2xl font-black text-rose-600 mt-2 tracking-tight">
              {formatCurrency(totalCustomerDebt)}
            </div>
          </div>
          <div className="pt-2.5 mt-2.5 border-t border-slate-100 text-[11px] text-slate-500 font-medium flex items-center justify-between">
            <span>Cần thu hồi</span>
            <span className="text-rose-600 font-bold">{nonCancelledOrders.filter(o => o.remainingBalance > 0).length} đơn</span>
          </div>
        </div>
      </div>

      {/* ========================================================= */}
      {/* 2B. KHỐI THU GỌN: GIÁ VỐN & LỢI NHUẬN NỘI BỘ (BẢO MẬT)      */}
      {/* Thu gọn mặc định để an toàn trước khách hàng, mở khi cần   */}
      {/* ========================================================= */}
      {(canViewCost || canViewProfit) && (
        <div className="bg-white rounded-3xl border border-slate-100 shadow-sm p-3 sm:p-4 transition-all">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <div className="w-8 h-8 rounded-xl bg-slate-100 text-slate-700 flex items-center justify-center">
                <DollarSign className="w-4 h-4" />
              </div>
              <div>
                <span className="text-xs font-bold text-slate-800">
                  Giá Vốn & Lợi Nhuận Nội Bộ
                </span>
                <span className="text-[10px] text-slate-400 block sm:inline sm:ml-2">
                  (Dữ liệu tài chính nội bộ)
                </span>
              </div>
            </div>

            <button
              onClick={() => setShowInternalFinancials(!showInternalFinancials)}
              className="px-3 py-1.5 rounded-xl text-xs font-bold flex items-center gap-1.5 transition-all bg-slate-50 hover:bg-slate-100 text-slate-700 border border-slate-200/80 active:scale-95"
            >
              {showInternalFinancials ? (
                <>
                  <EyeOff className="w-3.5 h-3.5 text-slate-500" />
                  <span>Thu gọn</span>
                  <ChevronUp className="w-3.5 h-3.5 text-slate-400" />
                </>
              ) : (
                <>
                  <Eye className="w-3.5 h-3.5 text-emerald-700" />
                  <span>Xem lãi lỗ & vốn</span>
                  <ChevronDown className="w-3.5 h-3.5 text-slate-400" />
                </>
              )}
            </button>
          </div>

          {/* Nội dung chi tiết Giá vốn & Lợi nhuận (Chỉ hiển thị khi mở rộng) */}
          {showInternalFinancials && (
            <div className="pt-4 mt-3 border-t border-slate-100 space-y-3 animate-fade-in">
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                {/* Tổng Hóa đơn Vốn HTX thực tế */}
                {canViewCost && (
                  <div className="p-3.5 bg-slate-50 rounded-2xl border border-slate-200/60 flex flex-col justify-between">
                    <div>
                      <div className="flex items-center justify-between text-slate-600 text-[11px] font-bold uppercase">
                        <span>Tổng Hóa Đơn HTX</span>
                        <Receipt className="w-3.5 h-3.5 text-slate-500" />
                      </div>
                      <div className="text-lg font-black text-slate-900 mt-1">
                        {formatCurrency(totalActualHtxInvoices)}
                      </div>
                      <p className="text-[10px] text-slate-500 mt-1">
                        {filteredHtxInvoices.length > 0
                          ? `Tổng ${filteredHtxInvoices.length} hóa đơn HTX đã nhập trong kỳ`
                          : `Chưa nhập hóa đơn HTX kỳ này (Ước tính đơn: ${formatCurrency(totalEstimatedOrderCost)})`}
                      </p>
                    </div>
                    <div className="flex items-center gap-1.5 mt-2.5 pt-2 border-t border-slate-200/60">
                      {onOpenAddHtxInvoice && (
                        <button
                          type="button"
                          onClick={onOpenAddHtxInvoice}
                          className="px-2.5 py-1 bg-emerald-800 hover:bg-emerald-900 text-white rounded-lg text-[11px] font-bold flex items-center gap-1 transition-colors"
                        >
                          <Plus className="w-3 h-3" />
                          <span>Nhập HĐ HTX</span>
                        </button>
                      )}
                      {onOpenHtxLedger && (
                        <button
                          type="button"
                          onClick={onOpenHtxLedger}
                          className="px-2.5 py-1 bg-white hover:bg-slate-100 text-slate-700 border border-slate-200 rounded-lg text-[11px] font-semibold transition-colors"
                        >
                          Xem sổ phiếu
                        </button>
                      )}
                    </div>
                  </div>
                )}

                {/* Lợi nhuận còn lại = Tổng bán ra - Tổng hóa đơn HTX */}
                {canViewProfit && (
                  <div className="p-3.5 bg-emerald-50/70 rounded-2xl border border-emerald-200/60">
                    <div className="flex items-center justify-between text-emerald-800 text-[11px] font-bold uppercase">
                      <span>Lợi Nhuận Còn Lại</span>
                      <TrendingUp className="w-3.5 h-3.5 text-emerald-700" />
                    </div>
                    <div className={`text-lg font-black mt-1 ${totalNetProfit >= 0 ? 'text-emerald-950' : 'text-rose-700'}`}>
                      {formatCurrency(totalNetProfit)}
                    </div>
                    <p className="text-[10px] text-emerald-800/80 mt-1 leading-relaxed">
                      = Tổng bán ({formatCurrency(expectedRevenue)}) − Hóa đơn HTX ({formatCurrency(totalActualHtxInvoices)})
                      {totalOtherCosts > 0 ? ` − CP khác (${formatCurrency(totalOtherCosts)})` : ''}
                    </p>
                  </div>
                )}

                {/* Tỷ suất biên lợi nhuận */}
                {canViewProfit && (
                  <div className="p-3.5 bg-blue-50/70 rounded-2xl border border-blue-200/60">
                    <div className="flex items-center justify-between text-blue-800 text-[11px] font-bold uppercase">
                      <span>Tỷ Suất Lợi Nhuận</span>
                      <Percent className="w-3.5 h-3.5 text-blue-700" />
                    </div>
                    <div className="text-lg font-black text-blue-950 mt-1">
                      {expectedRevenue > 0 ? `${((totalNetProfit / expectedRevenue) * 100).toFixed(1)}%` : '0.0%'}
                    </div>
                    <p className="text-[10px] text-blue-700/80 mt-1">
                      Tính trực tiếp trên Tổng bán ra ({nonCancelledOrders.length} đơn)
                    </p>
                  </div>
                )}
              </div>
            </div>
          )}
        </div>
      )}

      {/* ========================================================= */}
      {/* 3. DANH SÁCH VIỆC CẦN XỬ LÝ (ACTION CHIPS NATIVE)          */}
      {/* ========================================================= */}
      <div className="bg-white rounded-3xl p-4 sm:p-5 shadow-sm border border-slate-100 space-y-3">
        <div className="flex items-center justify-between">
          <h2 className="text-sm font-black text-slate-900 flex items-center gap-2">
            <Clock className="w-4 h-4 text-amber-600 stroke-[2.2]" />
            <span>Việc Cần Xử Lý Ngay</span>
          </h2>
          <span className="text-[11px] text-slate-400 font-medium">Chạm để lọc</span>
        </div>

        {/* Các nút tác vụ dạng thẻ App tiện chạm bằng ngón tay cái */}
        <div className="grid grid-cols-2 sm:grid-cols-5 gap-2">
          {/* Tác vụ 1: Chờ xác nhận */}
          <button
            onClick={() => setActiveTaskFilter(activeTaskFilter === 'pending' ? null : 'pending')}
            className={`p-3 rounded-2xl border text-left transition-all active:scale-95 ${
              activeTaskFilter === 'pending'
                ? 'bg-amber-100 border-amber-500 shadow-sm'
                : 'bg-amber-50/60 border-amber-200/80 hover:bg-amber-100/60'
            }`}
          >
            <div className="flex items-center justify-between">
              <span className="text-[10px] font-bold text-amber-900 uppercase">Chờ Xác Nhận</span>
              <span className="w-5 h-5 rounded-full bg-amber-600 text-white font-black text-xs flex items-center justify-center">
                {pendingConfirmOrders.length}
              </span>
            </div>
            <p className="text-[11px] text-amber-800 font-medium mt-1">Liên hệ duyệt đơn</p>
          </button>

          {/* Tác vụ 2: Chưa cọc */}
          <button
            onClick={() => setActiveTaskFilter(activeTaskFilter === 'unpaid_deposit' ? null : 'unpaid_deposit')}
            className={`p-3 rounded-2xl border text-left transition-all active:scale-95 ${
              activeTaskFilter === 'unpaid_deposit'
                ? 'bg-rose-100 border-rose-500 shadow-sm'
                : 'bg-rose-50/60 border-rose-200/80 hover:bg-rose-100/60'
            }`}
          >
            <div className="flex items-center justify-between">
              <span className="text-[10px] font-bold text-rose-900 uppercase">Chưa Cọc</span>
              <span className="w-5 h-5 rounded-full bg-rose-600 text-white font-black text-xs flex items-center justify-center">
                {unpaidDepositOrders.length}
              </span>
            </div>
            <p className="text-[11px] text-rose-800 font-medium mt-1">Nhắc chuyển cọc</p>
          </button>

          {/* Tác vụ 3: Cần giao hôm nay */}
          <button
            onClick={() => setActiveTaskFilter(activeTaskFilter === 'deliver_today' ? null : 'deliver_today')}
            className={`p-3 rounded-2xl border text-left transition-all active:scale-95 ${
              activeTaskFilter === 'deliver_today'
                ? 'bg-blue-100 border-blue-500 shadow-sm'
                : 'bg-blue-50/60 border-blue-200/80 hover:bg-blue-100/60'
            }`}
          >
            <div className="flex items-center justify-between">
              <span className="text-[10px] font-bold text-blue-900 uppercase">Giao Hôm Nay</span>
              <span className="w-5 h-5 rounded-full bg-blue-600 text-white font-black text-xs flex items-center justify-center">
                {deliverTodayOrders.length}
              </span>
            </div>
            <p className="text-[11px] text-blue-800 font-medium mt-1">Chuẩn bị xuất kho</p>
          </button>

          {/* Tác vụ 4: Giao trễ */}
          <button
            onClick={() => setActiveTaskFilter(activeTaskFilter === 'overdue' ? null : 'overdue')}
            className={`p-3 rounded-2xl border text-left transition-all active:scale-95 ${
              activeTaskFilter === 'overdue'
                ? 'bg-purple-100 border-purple-500 shadow-sm'
                : 'bg-purple-50/60 border-purple-200/80 hover:bg-purple-100/60'
            }`}
          >
            <div className="flex items-center justify-between">
              <span className="text-[10px] font-bold text-purple-900 uppercase">Giao Trễ</span>
              <span className="w-5 h-5 rounded-full bg-purple-600 text-white font-black text-xs flex items-center justify-center">
                {overdueOrders.length}
              </span>
            </div>
            <p className="text-[11px] text-purple-800 font-medium mt-1">Quá hạn giao hẹn</p>
          </button>

          {/* Tác vụ 5: Chưa thanh toán đủ */}
          <button
            onClick={() => setActiveTaskFilter(activeTaskFilter === 'delivered_debt' ? null : 'delivered_debt')}
            className={`p-3 rounded-2xl border text-left transition-all active:scale-95 ${
              activeTaskFilter === 'delivered_debt'
                ? 'bg-rose-100 border-rose-500 shadow-sm'
                : 'bg-orange-50/60 border-orange-200/80 hover:bg-orange-100/60'
            }`}
          >
            <div className="flex items-center justify-between">
              <span className="text-[10px] font-bold text-orange-900 uppercase">Còn Nợ Tiền</span>
              <span className="w-5 h-5 rounded-full bg-orange-600 text-white font-black text-xs flex items-center justify-center">
                {deliveredWithDebtOrders.length}
              </span>
            </div>
            <p className="text-[11px] text-orange-800 font-medium mt-1">Thu hồi công nợ</p>
          </button>
        </div>

        {/* Chi tiết danh sách việc khi bấm vào tác vụ */}
        {activeTaskFilter && (
          <div className="pt-3 border-t border-slate-100 space-y-2 animate-fade-in">
            <div className="flex items-center justify-between text-xs font-bold text-slate-800">
              <span>Đang lọc: {activeTaskListOrders.length} đơn</span>
              <button
                onClick={() => setActiveTaskFilter(null)}
                className="text-[11px] text-slate-400 hover:text-slate-700"
              >
                Đóng danh sách
              </button>
            </div>

            {activeTaskListOrders.length === 0 ? (
              <div className="p-4 text-center text-xs text-slate-400 bg-slate-50 rounded-2xl">
                Không có đơn hàng nào thuộc nhóm này
              </div>
            ) : (
              <div className="space-y-2 max-h-80 overflow-y-auto pr-1">
                {activeTaskListOrders.map((order) => (
                  <div
                    key={order.id}
                    onClick={() => onSelectOrder(order)}
                    className="p-3 bg-slate-50/80 hover:bg-slate-100 rounded-2xl flex items-center justify-between text-xs cursor-pointer active:scale-98 transition-all"
                  >
                    <div>
                      <div className="font-bold text-slate-900">
                        {order.customer?.name || 'Khách lẻ'} • <span className="font-mono text-emerald-800">#{order.orderCode}</span>
                      </div>
                      <div className="text-[11px] text-slate-500 mt-0.5">
                        {(order.items || []).map(i => i.productName).join(', ') || 'Nông sản'} • {formatCurrency(order.totalPayableByCustomer || 0)}
                      </div>
                    </div>
                    <ArrowRight className="w-4 h-4 text-slate-400" />
                  </div>
                ))}
              </div>
            )}
          </div>
        )}
      </div>

    </div>
  );
};
