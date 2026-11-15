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
  Settings, 
  Plus, 
  ShieldCheck, 
  UserCheck,
  Smartphone,
  LogOut,
  Download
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
      {/* 1. TOP HEADER: TINH GỌN, CHUẨN NỘI BỘ, KHÔNG RƯỜM RÀ     */}
      {/* ========================================================= */}
      <header className="sticky top-0 z-40 bg-white/95 backdrop-blur-md border-b border-gray-200/80 shadow-xs print:hidden">
        <div className="max-w-7xl mx-auto px-3 sm:px-6">
          <div className="flex items-center justify-between h-13 sm:h-15 gap-2">
            
            {/* Logo & Tên Phần Mềm Nội Bộ */}
            <div 
              className="flex items-center gap-2 cursor-pointer active:opacity-75 transition-opacity" 
              onClick={() => onTabChange('dashboard')}
            >
              <div className="w-8 h-8 sm:w-9 sm:h-9 rounded-lg bg-emerald-800 text-white flex items-center justify-center font-black text-sm shadow-sm ring-1 ring-emerald-600/30">
                TN
              </div>
              <div className="flex flex-col">
                <div className="flex items-center gap-1.5 leading-none">
                  <span className="font-black text-emerald-950 tracking-tight text-sm sm:text-base">
                    TAYNA
                  </span>
                  <span className="text-[9px] sm:text-[10px] font-bold text-emerald-800 uppercase bg-emerald-50 px-1.5 py-0.5 rounded border border-emerald-200">
                    Nội bộ
                  </span>
                </div>
                <span className="text-[10px] text-gray-500 font-medium hidden sm:block mt-0.5">
                  bh.mangcaubaden.vn
                </span>
              </div>
            </div>

            {/* Desktop Navigation Tabs: 5 Mục Chuẩn (Ẩn trên điện thoại) */}
            <nav className="hidden md:flex items-center gap-1">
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
                        : 'text-gray-600 hover:text-emerald-900 hover:bg-emerald-50'
                    }`}
                  >
                    <Icon className="w-3.5 h-3.5" />
                    {tab.label}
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
                  className="px-2.5 py-1.5 bg-emerald-50 hover:bg-emerald-100 text-emerald-800 border border-emerald-200 rounded-lg text-xs font-bold flex items-center gap-1 transition-all active:scale-95"
                  title="Xuất tổng số đơn hàng ra Excel (Chuẩn Mobile/PC/Tablet)"
                >
                  <FileSpreadsheet className="w-3.5 h-3.5 text-emerald-700" />
                  <span className="hidden sm:inline">Xuất Excel</span>
                </button>
              )}

              {/* Badge Nhân viên & Vai trò */}
              <button
                onClick={() => onTabChange('more')}
                className={`px-2 py-1 rounded-lg text-[10px] sm:text-[11px] font-bold flex items-center gap-1 transition-all border ${roleBadge.color}`}
                title="Tài khoản đang đăng nhập"
              >
                <ShieldCheck className="w-3.5 h-3.5 text-emerald-800" />
                <span className="truncate max-w-[90px] sm:max-w-none">
                  {currentStaff ? currentStaff.name.split(' ')[0] : 'Admin'}
                </span>
              </button>

              {/* Nút Tạo Đơn trên Topbar */}
              <button
                onClick={onOpenCreateOrder}
                className="px-2.5 sm:px-3 py-1.5 bg-emerald-700 hover:bg-emerald-800 text-white rounded-lg text-xs font-bold flex items-center gap-1 shadow-sm transition-all active:scale-95"
              >
                <Plus className="w-3.5 h-3.5 stroke-[2.5]" />
                <span className="hidden sm:inline">Tạo Đơn</span>
              </button>

              {/* Nút Đăng Xuất */}
              {onLogout && (
                <button
                  onClick={onLogout}
                  className="p-1.5 text-gray-400 hover:text-rose-600 hover:bg-rose-50 rounded-lg transition-colors"
                  title="Đăng xuất khỏi hệ thống"
                >
                  <LogOut className="w-4 h-4" />
                </button>
              )}
            </div>
          </div>
        </div>
      </header>

      {/* ========================================================= */}
      {/* 2. MOBILE BOTTOM NAVIGATION: CHUẨN GIAO DIỆN ĐIỆN THOẠI   */}
      {/* 5 MỤC CHUẨN VÀ NÚT TẠO ĐƠN NỔI BẬT Ở GIỮA                */}
      {/* ========================================================= */}
      <div className="md:hidden fixed bottom-0 left-0 right-0 z-40 bg-white/95 backdrop-blur-md border-t border-gray-200 shadow-lg px-1 py-1 print:hidden safe-bottom">
        <div className="flex items-center justify-around relative">
          {/* Mục 1: Tổng quan */}
          <button
            onClick={() => onTabChange('dashboard')}
            className={`flex flex-col items-center justify-center py-1 px-1.5 rounded-lg transition-colors min-w-[50px] ${
              currentTab === 'dashboard' ? 'text-emerald-800 font-bold' : 'text-gray-500 font-medium'
            }`}
          >
            <LayoutDashboard className={`w-5 h-5 ${currentTab === 'dashboard' ? 'stroke-[2.5]' : 'stroke-[1.8]'}`} />
            <span className="text-[10px] mt-0.5">Tổng quan</span>
          </button>

          {/* Mục 2: Đơn hàng */}
          <button
            onClick={() => onTabChange('orders')}
            className={`flex flex-col items-center justify-center py-1 px-1.5 rounded-lg transition-colors min-w-[50px] relative ${
              currentTab === 'orders' ? 'text-emerald-800 font-bold' : 'text-gray-500 font-medium'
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
            className={`flex flex-col items-center justify-center py-1 px-1.5 rounded-lg transition-colors min-w-[50px] ${
              currentTab === 'pricing' ? 'text-emerald-800 font-bold' : 'text-gray-500 font-medium'
            }`}
          >
            <Tag className={`w-5 h-5 ${currentTab === 'pricing' ? 'stroke-[2.5]' : 'stroke-[1.8]'}`} />
            <span className="text-[10px] mt-0.5">Bảng giá</span>
          </button>

          {/* Mục 5: Khác (Chứng từ, Khách hàng, Nhân viên, Cài đặt, Lịch sử) */}
          <button
            onClick={() => onTabChange('more')}
            className={`flex flex-col items-center justify-center py-1 px-1.5 rounded-lg transition-colors min-w-[50px] ${
              currentTab === 'more' ? 'text-emerald-800 font-bold' : 'text-gray-500 font-medium'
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
