'use client';

import React from 'react';
import { SystemSettings, UserRole, StaffMember } from '@/types';
import { getRoleBadge } from '@/lib/utils';
import { 
  LayoutDashboard, 
  ShoppingBag, 
  Tag, 
  FileSpreadsheet, 
  MoreHorizontal, 
  Plus, 
  LogOut
} from 'lucide-react';

interface NavbarProps {
  currentTab: string;
  onTabChange: (tab: string) => void;
  onOpenCreateOrder: () => void;
  onOpenSettings: () => void;
  onOpenExcelExport?: () => void;
  onLogout?: () => void;
  settings: SystemSettings;
  ordersCount: number;
  currentStaff?: StaffMember;
  currentRole?: UserRole | 'admin' | 'staff';
}

export const Navbar: React.FC<NavbarProps> = ({
  currentTab,
  onTabChange,
  onOpenCreateOrder,
  onOpenSettings,
  onOpenExcelExport,
  onLogout,
  settings,
  ordersCount,
  currentStaff,
  currentRole = 'owner',
}) => {
  const roleBadge = getRoleBadge(currentRole);

  const mainTabs = [
    { id: 'dashboard', label: 'Tổng Quan', icon: LayoutDashboard },
    { id: 'orders', label: `Đơn Hàng (${ordersCount})`, icon: ShoppingBag },
    { id: 'pricing', label: 'Bảng Giá', icon: Tag },
    { id: 'reports', label: 'Báo Cáo', icon: FileSpreadsheet },
    { id: 'more', label: 'Khác', icon: MoreHorizontal },
  ];

  return (
    <>
      {/* ========================================================= */}
      {/* 1. TOP HEADER: THIẾT KẾ CHUẨN GIAO DIỆN MOBILE APP        */}
      {/* ========================================================= */}
      <header className="sticky top-0 z-40 bg-white/95 backdrop-blur-md border-b border-gray-100 shadow-2xs print:hidden">
        <div className="max-w-7xl mx-auto px-3 sm:px-6">
          <div className="flex items-center justify-between h-13 sm:h-14 gap-2">
            
            {/* Logo Thương Hiệu Dạng App Icon */}
            <div 
              className="flex items-center gap-2.5 cursor-pointer active:scale-98 transition-transform" 
              onClick={() => onTabChange('dashboard')}
            >
              <div className="w-8 h-8 sm:w-9 sm:h-9 rounded-xl bg-gradient-to-br from-emerald-800 to-teal-950 text-white flex items-center justify-center font-black text-sm shadow-xs ring-2 ring-emerald-600/20">
                TN
              </div>
              <div className="flex flex-col">
                <div className="flex items-center gap-1.5 leading-none">
                  <span className="font-black text-emerald-950 tracking-tight text-sm sm:text-base">
                    TAYNA
                  </span>
                  <span className="w-2 h-2 rounded-full bg-emerald-600 inline-block shadow-xs animate-pulse" title="Hệ thống đang hoạt động" />
                </div>
                <span className="text-[10px] text-gray-400 font-medium hidden sm:block mt-0.5">
                  Mãng Cầu Núi Bà Đen • Tây Ninh
                </span>
              </div>
            </div>

            {/* Desktop Navigation Tabs (Ẩn trên điện thoại) */}
            <nav className="hidden md:flex items-center gap-1 bg-gray-100/70 p-1 rounded-xl border border-gray-200/50">
              {mainTabs.map((tab) => {
                const Icon = tab.icon;
                const isActive = currentTab === tab.id;
                return (
                  <button
                    key={tab.id}
                    onClick={() => onTabChange(tab.id)}
                    className={`px-3 py-1.5 rounded-lg text-xs font-bold flex items-center gap-1.5 transition-all ${
                      isActive
                        ? 'bg-emerald-800 text-white shadow-xs'
                        : 'text-gray-600 hover:text-emerald-950 hover:bg-white/60'
                    }`}
                  >
                    <Icon className="w-3.5 h-3.5" />
                    <span>{tab.label}</span>
                  </button>
                );
              })}
            </nav>

            {/* Right Action Bar */}
            <div className="flex items-center gap-1.5 sm:gap-2">
              {/* Nút Xuất Excel nhanh */}
              {onOpenExcelExport && (
                <button
                  onClick={onOpenExcelExport}
                  className="px-2.5 py-1.5 bg-emerald-50 hover:bg-emerald-100 text-emerald-800 border border-emerald-200/80 rounded-xl text-xs font-bold flex items-center gap-1 transition-all active:scale-95 shadow-2xs"
                  title="Xuất file Excel"
                >
                  <FileSpreadsheet className="w-3.5 h-3.5 text-emerald-700" />
                  <span className="hidden sm:inline">Xuất Excel</span>
                </button>
              )}

              {/* Badge Nhân viên */}
              <button
                onClick={() => onTabChange('more')}
                className={`px-2.5 py-1 rounded-xl text-[11px] font-bold flex items-center gap-1 transition-all border shadow-2xs ${roleBadge.color}`}
                title="Tài khoản đang đăng nhập"
              >
                <span className="truncate max-w-[90px] sm:max-w-none">
                  {currentStaff ? currentStaff.name.split(' ')[0] : 'Admin'}
                </span>
              </button>

              {/* Nút Tạo Đơn trên Topbar */}
              <button
                onClick={onOpenCreateOrder}
                className="px-2.5 sm:px-3 py-1.5 bg-emerald-700 hover:bg-emerald-800 text-white rounded-xl text-xs font-bold flex items-center gap-1 shadow-xs transition-all active:scale-95"
              >
                <Plus className="w-3.5 h-3.5 stroke-[2.5]" />
                <span className="hidden sm:inline">Tạo Đơn</span>
              </button>

              {/* Nút Đăng Xuất */}
              {onLogout && (
                <button
                  onClick={onLogout}
                  className="p-1.5 text-gray-400 hover:text-rose-600 hover:bg-rose-50 rounded-xl transition-colors"
                  title="Đăng xuất"
                >
                  <LogOut className="w-4 h-4" />
                </button>
              )}
            </div>
          </div>
        </div>
      </header>

      {/* ========================================================= */}
      {/* 2. MOBILE BOTTOM NAVIGATION: CHUẨN GIAO DIỆN APP NATIVE   */}
      {/* ========================================================= */}
      <div className="md:hidden fixed bottom-0 left-0 right-0 z-40 bg-white/95 backdrop-blur-md border-t border-gray-100 shadow-lg px-1 py-1 print:hidden safe-bottom">
        <div className="flex items-center justify-around relative">
          {/* Mục 1: Tổng quan */}
          <button
            onClick={() => onTabChange('dashboard')}
            className={`flex flex-col items-center justify-center py-1 px-1.5 rounded-xl transition-colors min-w-[50px] ${
              currentTab === 'dashboard' ? 'text-emerald-800 font-bold' : 'text-gray-400 font-medium'
            }`}
          >
            <LayoutDashboard className={`w-5 h-5 ${currentTab === 'dashboard' ? 'stroke-[2.5]' : 'stroke-[1.8]'}`} />
            <span className="text-[10px] mt-0.5">Tổng quan</span>
          </button>

          {/* Mục 2: Đơn hàng */}
          <button
            onClick={() => onTabChange('orders')}
            className={`flex flex-col items-center justify-center py-1 px-1.5 rounded-xl transition-colors min-w-[50px] relative ${
              currentTab === 'orders' ? 'text-emerald-800 font-bold' : 'text-gray-400 font-medium'
            }`}
          >
            <div className="relative">
              <ShoppingBag className={`w-5 h-5 ${currentTab === 'orders' ? 'stroke-[2.5]' : 'stroke-[1.8]'}`} />
              {ordersCount > 0 && (
                <span className="absolute -top-1 -right-2.5 bg-rose-600 text-white font-bold text-[9px] w-4 h-4 rounded-full flex items-center justify-center">
                  {ordersCount > 99 ? '99+' : ordersCount}
                </span>
              )}
            </div>
            <span className="text-[10px] mt-0.5">Đơn hàng</span>
          </button>

          {/* NÚT TẠO ĐƠN NỔI BẬT Ở GIỮA (FAB) */}
          <div className="flex items-center justify-center -mt-5">
            <button
              onClick={onOpenCreateOrder}
              className="w-12 h-12 rounded-full bg-emerald-700 hover:bg-emerald-800 text-white flex items-center justify-center shadow-lg active:scale-95 transition-transform ring-4 ring-white"
              title="Tạo đơn hàng mới nhanh 3 bước"
            >
              <Plus className="w-6 h-6 stroke-[3]" />
            </button>
          </div>

          {/* Mục 3: Bảng giá */}
          <button
            onClick={() => onTabChange('pricing')}
            className={`flex flex-col items-center justify-center py-1 px-1.5 rounded-xl transition-colors min-w-[50px] ${
              currentTab === 'pricing' ? 'text-emerald-800 font-bold' : 'text-gray-400 font-medium'
            }`}
          >
            <Tag className={`w-5 h-5 ${currentTab === 'pricing' ? 'stroke-[2.5]' : 'stroke-[1.8]'}`} />
            <span className="text-[10px] mt-0.5">Bảng giá</span>
          </button>

          {/* Mục 5: Khác */}
          <button
            onClick={() => onTabChange('more')}
            className={`flex flex-col items-center justify-center py-1 px-1.5 rounded-xl transition-colors min-w-[50px] ${
              currentTab === 'more' ? 'text-emerald-800 font-bold' : 'text-gray-400 font-medium'
            }`}
          >
            <MoreHorizontal className={`w-5 h-5 ${currentTab === 'more' ? 'stroke-[2.5]' : 'stroke-[1.8]'}`} />
            <span className="text-[10px] mt-0.5">Khác</span>
          </button>
        </div>
      </div>
    </>
  );
};
