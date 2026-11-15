'use client';

import React from 'react';
import { 
  LayoutDashboard, 
  ShoppingBag, 
  Tag, 
  FileSpreadsheet, 
  Plus, 
  Settings, 
  LogOut,
  User,
  ShieldCheck,
  Smartphone
} from 'lucide-react';
import { UserRole, StaffMember, SystemSettings } from '@/types';
import { getRoleBadge } from '@/lib/utils';

interface NavbarProps {
  currentTab: string;
  onTabChange: (tab: string) => void;
  onOpenCreateOrder: () => void;
  onOpenSettings?: () => void;
  onOpenExcelExport?: () => void;
  onLogout?: () => void;
  settings?: SystemSettings;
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
  ];

  return (
    <>
      {/* ========================================================= */}
      {/* 1. TOP APP BAR: NATIVE MOBILE & TABLET/PC HEADER          */}
      {/* ========================================================= */}
      <header className="sticky top-0 z-40 bg-white/95 backdrop-blur-md border-b border-slate-100 shadow-2xs print:hidden select-none">
        <div className="max-w-7xl mx-auto px-3 sm:px-6">
          <div className="flex items-center justify-between h-14 sm:h-16 gap-2">
            
            {/* Logo Thương Hiệu Dạng App Icon */}
            <div 
              className="flex items-center gap-2.5 cursor-pointer active:scale-95 transition-transform" 
              onClick={() => onTabChange('dashboard')}
            >
              <div className="w-9 h-9 sm:w-10 sm:h-10 rounded-2xl bg-gradient-to-br from-emerald-800 to-teal-950 text-white flex items-center justify-center font-black text-sm shadow-md ring-2 ring-emerald-600/20">
                TN
              </div>
              <div className="flex flex-col">
                <div className="flex items-center gap-1.5 leading-none">
                  <span className="font-black text-slate-950 tracking-tight text-base sm:text-lg">
                    TAYNA
                  </span>
                  <span className="w-2 h-2 rounded-full bg-emerald-600 inline-block shadow-xs animate-pulse" />
                </div>
                <span className="text-[10px] text-slate-400 font-semibold hidden sm:block mt-0.5">
                  Quản Trị Bán Hàng & Nông Sản
                </span>
              </div>
            </div>

            {/* Desktop Navigation Tabs (Ẩn trên điện thoại) */}
            <nav className="hidden md:flex items-center gap-1 bg-slate-100/80 p-1.5 rounded-2xl border border-slate-200/60">
              {mainTabs.map((tab) => {
                const Icon = tab.icon;
                const isActive = currentTab === tab.id;
                return (
                  <button
                    key={tab.id}
                    onClick={() => onTabChange(tab.id)}
                    className={`px-3.5 py-1.5 rounded-xl text-xs font-bold flex items-center gap-1.5 transition-all ${
                      isActive
                        ? 'bg-slate-900 text-white shadow-sm'
                        : 'text-slate-600 hover:text-slate-950 hover:bg-white/60 active:scale-95'
                    }`}
                  >
                    <Icon className="w-4 h-4" />
                    <span>{tab.label}</span>
                  </button>
                );
              })}
            </nav>

            {/* Action Bar bên phải: Xuất Excel, Avatar Nhân viên, Cài đặt, Logout */}
            <div className="flex items-center gap-1.5 sm:gap-2">
              
              {/* Nút Xuất Excel */}
              {onOpenExcelExport && (
                <button
                  onClick={onOpenExcelExport}
                  className="px-2.5 sm:px-3 py-1.5 bg-emerald-50 hover:bg-emerald-100 text-emerald-800 border border-emerald-200/80 rounded-2xl text-xs font-bold flex items-center gap-1 transition-all active:scale-95 shadow-2xs"
                  title="Xuất file Excel tổng hợp"
                >
                  <FileSpreadsheet className="w-4 h-4 text-emerald-700" />
                  <span className="hidden sm:inline">Xuất Excel</span>
                </button>
              )}

              {/* Badge Nhân viên (Nhấn vào để mở Cài đặt / Thông tin tài khoản) */}
              <button
                onClick={onOpenSettings}
                className={`px-2.5 sm:px-3 py-1.5 rounded-2xl text-xs font-bold flex items-center gap-1 transition-all border shadow-2xs active:scale-95 ${roleBadge.color}`}
                title="Tài khoản đang đăng nhập & Cài đặt"
              >
                <User className="w-3.5 h-3.5 shrink-0" />
                <span className="truncate max-w-[85px] sm:max-w-none">
                  {currentStaff ? currentStaff.name.split(' ')[0] : 'Admin'}
                </span>
              </button>

              {/* Nút Tạo Đơn trên Topbar (Desktop) */}
              <button
                onClick={onOpenCreateOrder}
                className="hidden sm:flex px-3 py-1.5 bg-emerald-800 hover:bg-emerald-900 text-white rounded-2xl text-xs font-black items-center gap-1.5 shadow-md shadow-emerald-900/15 transition-all active:scale-95"
              >
                <Plus className="w-4 h-4 stroke-[3]" />
                <span>Tạo Đơn</span>
              </button>

              {/* Nút Cài đặt */}
              {onOpenSettings && (
                <button
                  onClick={onOpenSettings}
                  className="p-2 text-slate-500 hover:text-slate-900 hover:bg-slate-100 rounded-2xl transition-all active:scale-95"
                  title="Cài đặt hệ thống"
                >
                  <Settings className="w-4 h-4 sm:w-5 sm:h-5" />
                </button>
              )}

              {/* Nút Đăng Xuất */}
              {onLogout && (
                <button
                  onClick={onLogout}
                  className="p-2 text-slate-400 hover:text-rose-600 hover:bg-rose-50 rounded-2xl transition-all active:scale-95"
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
      {/* 2. MOBILE BOTTOM TAB BAR: CHUẨN GIAO DIỆN NATIVE APP      */}
      {/* ========================================================= */}
      <div className="md:hidden fixed bottom-0 left-0 right-0 z-40 bg-white/95 backdrop-blur-xl border-t border-slate-100 shadow-xl px-2 py-1 print:hidden safe-bottom select-none">
        <div className="flex items-center justify-around relative h-14">
          
          {/* Mục 1: Tổng quan */}
          <button
            onClick={() => onTabChange('dashboard')}
            className={`flex flex-col items-center justify-center py-1 px-3 rounded-2xl transition-all active:scale-90 min-w-[55px] ${
              currentTab === 'dashboard' ? 'text-emerald-800 font-black' : 'text-slate-400 font-semibold'
            }`}
          >
            <LayoutDashboard className={`w-5 h-5 ${currentTab === 'dashboard' ? 'stroke-[2.5]' : 'stroke-[1.8]'}`} />
            <span className="text-[10px] mt-1 tracking-tight">Tổng quan</span>
          </button>

          {/* Mục 2: Đơn hàng */}
          <button
            onClick={() => onTabChange('orders')}
            className={`flex flex-col items-center justify-center py-1 px-3 rounded-2xl transition-all active:scale-90 min-w-[55px] relative ${
              currentTab === 'orders' ? 'text-emerald-800 font-black' : 'text-slate-400 font-semibold'
            }`}
          >
            <div className="relative">
              <ShoppingBag className={`w-5 h-5 ${currentTab === 'orders' ? 'stroke-[2.5]' : 'stroke-[1.8]'}`} />
              {ordersCount > 0 && (
                <span className="absolute -top-1 -right-2.5 bg-rose-600 text-white font-bold text-[9px] w-4 h-4 rounded-full flex items-center justify-center shadow-xs">
                  {ordersCount > 99 ? '99+' : ordersCount}
                </span>
              )}
            </div>
            <span className="text-[10px] mt-1 tracking-tight">Đơn hàng</span>
          </button>

          {/* NÚT TẠO ĐƠN NỔI BẬT Ở GIỮA (FAB CHUẨN APP) */}
          <div className="flex items-center justify-center -mt-6">
            <button
              onClick={onOpenCreateOrder}
              className="w-13 h-13 rounded-full bg-gradient-to-tr from-emerald-900 via-emerald-800 to-teal-700 hover:from-emerald-950 text-white flex items-center justify-center shadow-lg shadow-emerald-950/25 active:scale-90 transition-transform ring-4 ring-white"
              title="Tạo đơn hàng mới"
            >
              <Plus className="w-6 h-6 stroke-[3]" />
            </button>
          </div>

          {/* Mục 3: Bảng giá */}
          <button
            onClick={() => onTabChange('pricing')}
            className={`flex flex-col items-center justify-center py-1 px-3 rounded-2xl transition-all active:scale-90 min-w-[55px] ${
              currentTab === 'pricing' ? 'text-emerald-800 font-black' : 'text-slate-400 font-semibold'
            }`}
          >
            <Tag className={`w-5 h-5 ${currentTab === 'pricing' ? 'stroke-[2.5]' : 'stroke-[1.8]'}`} />
            <span className="text-[10px] mt-1 tracking-tight">Bảng giá</span>
          </button>

          {/* Mục 4: Báo cáo */}
          <button
            onClick={() => onTabChange('reports')}
            className={`flex flex-col items-center justify-center py-1 px-3 rounded-2xl transition-all active:scale-90 min-w-[55px] ${
              currentTab === 'reports' ? 'text-emerald-800 font-black' : 'text-slate-400 font-semibold'
            }`}
          >
            <FileSpreadsheet className={`w-5 h-5 ${currentTab === 'reports' ? 'stroke-[2.5]' : 'stroke-[1.8]'}`} />
            <span className="text-[10px] mt-1 tracking-tight">Báo cáo</span>
          </button>
        </div>
      </div>
    </>
  );
};
