'use client';

import React, { useState, useMemo } from 'react';
import { Customer, Order } from '@/types';
import { formatCurrency, formatDate, toVietnamDateKey } from '@/lib/utils';
import { 
  Users, 
  Search, 
  Phone, 
  MapPin, 
  ShoppingBag, 
  DollarSign, 
  AlertCircle, 
  Plus, 
  Clock,
  ArrowRight,
  RefreshCw
} from 'lucide-react';

interface CustomersManagerProps {
  customers: Customer[];
  lastSyncedAt?: string;
  isRefreshing?: boolean;
  onRefresh?: () => void;
  onSelectCustomerForOrder: (customer: Customer) => void;
  onOpenCreateOrder: () => void;
}

export const CustomersManager: React.FC<CustomersManagerProps> = ({
  customers,
  lastSyncedAt,
  isRefreshing = false,
  onRefresh,
  onSelectCustomerForOrder,
  onOpenCreateOrder,
}) => {
  const [searchTerm, setSearchTerm] = useState('');
  const [filterType, setFilterType] = useState<'all' | 'today' | 'debt' | 'vip'>('all');
  const todayKey = toVietnamDateKey(new Date());

  const todayCustomersCount = useMemo(
    () => customers.filter(c => toVietnamDateKey(c.lastOrderDate) === todayKey).length,
    [customers, todayKey]
  );

  const filteredCustomers = useMemo(() => {
    return customers
      .filter(c => {
        const term = searchTerm.toLowerCase();
        const match = 
          c.name.toLowerCase().includes(term) ||
          (c.phone || '').includes(term) ||
          (c.address && c.address.toLowerCase().includes(term));

        if (!match) return false;

        if (filterType === 'today' && toVietnamDateKey(c.lastOrderDate) !== todayKey) return false;
        if (filterType === 'debt' && (!c.debtAmount || c.debtAmount <= 0)) return false;
        if (filterType === 'vip' && c.totalSpent < 2000000) return false;

        return true;
      })
      .sort((a, b) => new Date(b.lastOrderDate || 0).getTime() - new Date(a.lastOrderDate || 0).getTime());
  }, [customers, searchTerm, filterType, todayKey]);

  const totalSpentAll = customers.reduce((sum, c) => sum + (c.totalSpent || 0), 0);
  const totalDebtAll = customers.reduce((sum, c) => sum + (c.debtAmount || 0), 0);

  return (
    <div className="space-y-3 sm:space-y-4">
      {/* Header & KPI Thống kê Khách hàng */}
      <div className="bg-white p-3 sm:p-4 rounded-xl border border-gray-200/80 shadow-xs space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <div className="flex items-center gap-2">
              <h2 className="text-base sm:text-lg font-black text-gray-900 tracking-tight flex items-center gap-1.5">
                <Users className="w-5 h-5 text-emerald-700" /> Quản Lý Khách Hàng
              </h2>
              <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-emerald-50 border border-emerald-200 text-[10px] font-bold text-emerald-800">
                <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-pulse" />
                Real-time
              </span>
            </div>
            <p className="text-[11px] text-gray-500 mt-0.5">
              Tổng {customers.length} khách • Hôm nay: <strong className="text-emerald-800">{todayCustomersCount} khách</strong>
              {lastSyncedAt && (
                <span className="ml-1.5 text-gray-400">
                  • Cập nhật {new Date(lastSyncedAt).toLocaleTimeString('vi-VN', { hour: '2-digit', minute: '2-digit', second: '2-digit' })}
                </span>
              )}
            </p>
          </div>
          <div className="flex items-center gap-1.5">
            {onRefresh && (
              <button
                type="button"
                onClick={onRefresh}
                disabled={isRefreshing}
                className="px-2.5 py-1.5 bg-slate-100 hover:bg-slate-200 text-slate-700 rounded-lg text-xs font-bold flex items-center gap-1 transition-all active:scale-95 disabled:opacity-50"
              >
                <RefreshCw className={`w-3.5 h-3.5 ${isRefreshing ? 'animate-spin text-emerald-700' : ''}`} />
                <span className="hidden sm:inline">Làm mới</span>
              </button>
            )}
            <button
              onClick={onOpenCreateOrder}
              className="px-3 py-1.5 bg-emerald-700 hover:bg-emerald-800 text-white rounded-lg text-xs font-bold flex items-center gap-1 shadow-xs active:scale-95 transition-all"
            >
              <Plus className="w-3.5 h-3.5" />
              <span>Tạo Đơn Mới</span>
            </button>
          </div>
        </div>

        {/* 2 KPI tóm tắt */}
        <div className="grid grid-cols-2 gap-2 pt-1 border-t border-gray-100">
          <div className="p-2.5 rounded-lg bg-emerald-50/60 border border-emerald-100">
            <span className="text-[10px] font-bold uppercase text-emerald-800">Tổng Chi Tiêu</span>
            <div className="text-sm sm:text-base font-black text-emerald-950 mt-0.5">
              {formatCurrency(totalSpentAll)}
            </div>
          </div>
          <div className="p-2.5 rounded-lg bg-rose-50/60 border border-rose-100">
            <span className="text-[10px] font-bold uppercase text-rose-800">Tổng Nợ Khách Chưa Trả</span>
            <div className="text-sm sm:text-base font-black text-rose-600 mt-0.5">
              {formatCurrency(totalDebtAll)}
            </div>
          </div>
        </div>

        {/* Search bar & filter chips */}
        <div className="space-y-2 pt-1">
          <div className="relative">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" />
            <input
              type="text"
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              placeholder="Tìm theo tên khách, số điện thoại, địa chỉ..."
              className="w-full pl-9 pr-3 py-2 bg-gray-50 border border-gray-200 rounded-lg text-xs focus:outline-none focus:ring-2 focus:ring-emerald-500"
            />
          </div>

          <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar">
            {[
              { id: 'all', label: `Tất cả (${customers.length})` },
              { id: 'today', label: `Hôm nay (${todayCustomersCount})` },
              { id: 'debt', label: 'Khách còn nợ', alert: totalDebtAll > 0 },
              { id: 'vip', label: 'Khách VIP (> 2 triệu)' },
            ].map(tab => (
              <button
                key={tab.id}
                onClick={() => setFilterType(tab.id as any)}
                className={`px-2.5 py-1 rounded-lg text-[11px] font-semibold whitespace-nowrap transition-colors ${
                  filterType === tab.id
                    ? 'bg-emerald-800 text-white shadow-xs'
                    : 'bg-gray-100 text-gray-600 hover:bg-gray-200'
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* Danh sách Khách Hàng dạng Mobile Cards */}
      <div className="space-y-2">
        {filteredCustomers.length === 0 ? (
          <div className="bg-white p-8 rounded-xl border border-gray-200 text-center text-gray-400 text-xs">
            Không tìm thấy khách hàng nào phù hợp
          </div>
        ) : (
          filteredCustomers.map(customer => {
            const hasDebt = (customer.debtAmount || 0) > 0;
            return (
              <div 
                key={customer.id}
                className="bg-white p-3 sm:p-4 rounded-xl border border-gray-200/80 shadow-xs hover:border-emerald-300 transition-all space-y-2.5"
              >
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <h3 className="font-bold text-sm text-gray-950 flex items-center gap-1.5">
                      <span>{customer.name}</span>
                      {toVietnamDateKey(customer.lastOrderDate) === todayKey && (
                        <span className="px-1.5 py-0.2 bg-emerald-600 text-white rounded text-[9px] font-black uppercase">
                          Hôm nay
                        </span>
                      )}
                      {customer.totalSpent >= 2000000 && (
                        <span className="px-1.5 py-0.2 bg-amber-100 text-amber-800 border border-amber-300 rounded text-[9px] font-black uppercase">
                          VIP
                        </span>
                      )}
                    </h3>
                    <div className="flex items-center gap-2 mt-1 text-xs">
                      <a 
                        href={`tel:${customer.phone}`}
                        className="inline-flex items-center gap-1 text-emerald-700 font-bold bg-emerald-50 px-2 py-0.5 rounded border border-emerald-200 hover:bg-emerald-100"
                      >
                        <Phone className="w-3 h-3" />
                        <span>{customer.phone}</span>
                      </a>
                    </div>
                  </div>

                  <div className="text-right">
                    <span className="text-[10px] text-gray-400 block">Đã mua</span>
                    <span className="text-xs font-bold text-gray-900">
                      {customer.totalOrders} đơn • {formatCurrency(customer.totalSpent)}
                    </span>
                    {hasDebt && (
                      <span className="text-[11px] font-black text-rose-600 block mt-0.5">
                        Nợ: {formatCurrency(customer.debtAmount)}
                      </span>
                    )}
                  </div>
                </div>

                {customer.address && (
                  <div className="flex items-start gap-1 text-[11px] text-gray-600 bg-gray-50 p-2 rounded-lg">
                    <MapPin className="w-3.5 h-3.5 text-gray-400 shrink-0 mt-0.5" />
                    <span className="line-clamp-2">{customer.address}</span>
                  </div>
                )}

                <div className="flex items-center justify-between pt-1 border-t border-gray-100 text-xs">
                  <span className="text-[10px] text-gray-400 flex items-center gap-1">
                    <Clock className="w-3 h-3" /> Giao dịch gần nhất: {formatDate(customer.lastOrderDate)}
                  </span>

                  <button
                    onClick={() => onSelectCustomerForOrder(customer)}
                    className="px-2.5 py-1.5 bg-emerald-50 hover:bg-emerald-100 text-emerald-800 border border-emerald-200 rounded-lg text-[11px] font-bold flex items-center gap-1 active:scale-95 transition-all"
                    title="Tạo đơn hàng mới tự động điền sẵn thông tin khách này"
                  >
                    <span>Lên Đơn Nhanh</span>
                    <ArrowRight className="w-3 h-3" />
                  </button>
                </div>
              </div>
            );
          })
        )}
      </div>
    </div>
  );
};
