'use client';

import React, { useState, useRef, useEffect } from 'react';
import { 
  LayoutDashboard, 
  ShoppingBag, 
  Tag, 
  FileSpreadsheet, 
  Plus, 
  Settings, 
  LogOut,
  ShieldCheck,
  MoreVertical,
  ChevronDown,
  Users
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
  customersCount?: number;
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
  customersCount = 0,
  currentStaff,
  currentRole = 'owner',
}) => {
  const [isMenuOpen, setIsMenuOpen] = useState(false);
  const menuRef = useRef<HTMLDivElement>(null);

  // Đóng menu khi bấm ra ngoài
  useEffect(() => {
    const handleClickOutside = (e: MouseEvent) => {
      if (menuRef.current && !menuRef.current.contains(e.target as Node)) {
        setIsMenuOpen(false);
      }
    };
    if (isMenuOpen) {
      document.addEventListener('mousedown', handleClickOutside);
    }
    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
    };
  }, [isMenuOpen]);

  const mainTabs = [
    { id: 'dashboard', label: 'Tổng Quan', icon: LayoutDashboard },
    { id: 'orders', label: `Đơn Hàng (${ordersCount})`, icon: ShoppingBag },
    { id: 'customers', label: `Khách Hàng (${customersCount})`, icon: Users },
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
              <div className="w-9 h-9 sm:w-10 sm:h-10 rounded-2xl overflow-hidden shadow-md ring-2 ring-emerald-600/25 shrink-0 bg-emerald-950 flex items-center justify-center">
                <img src="/avatar.png" alt="TAYNA bán hàng" className="w-full h-full object-cover" />
              </div>
              <div className="flex flex-col">
                <div className="flex items-center gap-1.5 leading-none">
                  <span className="font-black text-slate-950 tracking-tight text-base sm:text-lg">
                    TAYNA
                  </span>
                  <span className="w-2 h-2 rounded-full bg-emerald-600 inline-block shadow-xs animate-pulse" />
                </div>
                <span className="text-[10.5px] text-emerald-800 font-bold hidden sm:block mt-0.5">
                  TAYNA bán hàng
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

            {/* Action Bar bên phải: Tối giản, tập trung thao tác chính */}
            <div className="flex items-center gap-2">
              
              {/* Nút Tạo Đơn Nổi Bật (Ưu tiên số 1) */}
              <button
                onClick={onOpenCreateOrder}
                className="px-3.5 py-2 bg-gradient-to-r from-emerald-800 to-teal-900 hover:from-emerald-900 hover:to-teal-950 text-white rounded-xl text-xs font-black flex items-center gap-1.5 shadow-md shadow-emerald-900/15 transition-all active:scale-95 shrink-0"
              >
                <Plus className="w-4 h-4 stroke-[3]" />
                <span className="hidden sm:inline">Tạo Đơn Hàng</span>
                <span className="sm:hidden">Tạo Đơn</span>
              </button>

              {/* Menu Thao Tác Phụ (Gom gọn Xuất Excel, Cài Đặt, Đăng Xuất) */}
              <div className="relative" ref={menuRef}>
                <button
                  onClick={() => setIsMenuOpen(!isMenuOpen)}
                  className={`p-2 rounded-xl transition-all active:scale-95 flex items-center gap-1 border ${
                    isMenuOpen 
                      ? 'bg-slate-100 border-slate-300 text-slate-900' 
                      : 'border-slate-200/80 text-slate-600 hover:bg-slate-50'
                  }`}
                  title="Menu tùy chọn"
                >
                  <Settings className="w-4 h-4" />
                  <ChevronDown className="w-3 h-3 text-slate-400 hidden sm:block" />
                </button>

                {/* Dropdown Menu Tiện Ích */}
                {isMenuOpen && (
                  <div className="absolute right-0 mt-2 w-56 bg-white rounded-2xl shadow-2xl border border-slate-100 py-2 z-50 animate-fade-in text-xs font-semibold text-slate-700">
                    {/* Header menu: Thông tin quản trị */}
                    <div className="px-4 py-2 border-b border-slate-100 bg-slate-50/50 flex items-center gap-2">
                      <ShieldCheck className="w-4 h-4 text-emerald-700 shrink-0" />
                      <div>
                        <div className="font-bold text-slate-900">Admin TAYNA</div>
                        <div className="text-[10px] text-slate-400 font-normal">Quản trị toàn quyền</div>
                      </div>
                    </div>

                    {/* Mục 0: Quản lý Khách Hàng CRM */}
                    <button
                      onClick={() => {
                        setIsMenuOpen(false);
                        onTabChange('customers');
                      }}
                      className="w-full px-4 py-2.5 text-left hover:bg-slate-50 flex items-center justify-between transition-colors text-slate-700 hover:text-emerald-900 border-b border-slate-100"
                    >
                      <div className="flex items-center gap-2.5">
                        <Users className="w-4 h-4 text-emerald-700" />
                        <span className="font-bold">Khách Hàng & CRM</span>
                      </div>
                      {customersCount > 0 && (
                        <span className="text-[10px] bg-emerald-100 text-emerald-800 font-bold px-2 py-0.5 rounded-full">
                          {customersCount} khách
                        </span>
                      )}
                    </button>

                    {/* Mục 1: Cài đặt hệ thống */}
                    {onOpenSettings && (
                      <button
                        onClick={() => {
                          setIsMenuOpen(false);
                          onOpenSettings();
                        }}
                        className="w-full px-4 py-2.5 text-left hover:bg-slate-50 flex items-center gap-2.5 transition-colors text-slate-700 hover:text-emerald-900"
                      >
                        <Settings className="w-4 h-4 text-slate-500" />
                        <span>Cài đặt hệ thống (Ngân hàng, Hotline)</span>
                      </button>
                    )}

                    {/* Mục 2: Xuất file Excel */}
                    {onOpenExcelExport && (
                      <button
                        onClick={() => {
                          setIsMenuOpen(false);
                          onOpenExcelExport();
                        }}
                        className="w-full px-4 py-2.5 text-left hover:bg-slate-50 flex items-center gap-2.5 transition-colors text-slate-700 hover:text-emerald-900"
                      >
                        <FileSpreadsheet className="w-4 h-4 text-emerald-600" />
                        <span>Xuất file Excel báo cáo</span>
                      </button>
                    )}

                    {/* Mục 3: Đăng xuất */}
                    {onLogout && (
                      <div className="border-t border-slate-100 mt-1 pt-1">
                        <button
                          onClick={() => {
                            setIsMenuOpen(false);
                            onLogout();
                          }}
                          className="w-full px-4 py-2 text-left hover:bg-rose-50 flex items-center gap-2.5 transition-colors text-rose-600 font-bold"
                        >
                          <LogOut className="w-4 h-4" />
                          <span>Đăng xuất</span>
                        </button>
                      </div>
                    )}
                  </div>
                )}
              </div>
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
