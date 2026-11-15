'use client';

import React, { useState } from 'react';
import { Order, Customer, StaffMember, ActivityLog, SystemSettings, UserRole } from '@/types';
import { DocumentVault } from '@/components/DocumentVault';
import { CustomersManager } from '@/components/CustomersManager';
import { StaffManager } from '@/components/StaffManager';
import { ActivityLogManager } from '@/components/ActivityLogManager';
import { exportSystemBackupJSON, restoreSystemBackupJSON } from '@/lib/storage';
import { 
  FolderGit2, 
  Users, 
  ShieldCheck, 
  Settings, 
  History, 
  ChevronRight, 
  Download, 
  Upload, 
  RotateCcw, 
  Key,
  Shield,
  Smartphone,
  CheckCircle2
} from 'lucide-react';

interface MoreViewProps {
  orders: Order[];
  customers: Customer[];
  staffList: StaffMember[];
  activityLogs: ActivityLog[];
  settings: SystemSettings;
  currentRole: UserRole | 'admin' | 'staff';
  currentStaffId?: string;
  onUpdateStaff: (staff: StaffMember[]) => void;
  onSwitchActiveStaff: (staffId: string) => void;
  onSaveSettings: (settings: SystemSettings) => void;
  onSelectCustomerForOrder: (customer: Customer) => void;
  onOpenCreateOrder: () => void;
  onResetData: () => void;
  onClearAllOrders: () => void;
  defaultSubTab?: 'vault' | 'customers' | 'staff' | 'settings' | 'logs';
}

export const MoreView: React.FC<MoreViewProps> = ({
  orders,
  customers,
  staffList,
  activityLogs,
  settings,
  currentRole,
  currentStaffId,
  onUpdateStaff,
  onSwitchActiveStaff,
  onSaveSettings,
  onSelectCustomerForOrder,
  onOpenCreateOrder,
  onResetData,
  onClearAllOrders,
  defaultSubTab = 'customers',
}) => {
  const [activeSubTab, setActiveSubTab] = useState<'vault' | 'customers' | 'staff' | 'settings' | 'logs'>(defaultSubTab);
  const [backupStatus, setBackupStatus] = useState<string | null>(null);

  const isAdmin = currentRole === 'owner' || currentRole === 'manager' || currentRole === 'admin';

  // Xử lý sao lưu dữ liệu toàn hệ thống
  const handleExportBackup = () => {
    const jsonStr = exportSystemBackupJSON();
    const blob = new Blob([jsonStr], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `TAYNA_BACKUP_${new Date().toISOString().slice(0, 10)}.json`;
    link.click();
    URL.revokeObjectURL(url);
    setBackupStatus('✅ Đã xuất file sao lưu JSON an toàn vào máy');
    setTimeout(() => setBackupStatus(null), 4000);
  };

  // Xử lý phục hồi dữ liệu từ file JSON
  const handleImportBackup = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onload = (event) => {
      const content = event.target?.result as string;
      const res = restoreSystemBackupJSON(content);
      if (res.success) {
        alert('Phục hồi dữ liệu thành công! Ứng dụng sẽ tự động tải lại.');
        window.location.reload();
      } else {
        alert(res.message);
      }
    };
    reader.readAsText(file);
  };

  const menuItems = [
    { id: 'customers', label: 'Khách hàng', icon: Users, desc: `${customers.length} khách hàng`, badge: null },
    { id: 'vault', label: 'Chứng từ', icon: FolderGit2, desc: 'Kho biên lai & phiếu HTX', badge: null },
    { id: 'staff', label: 'Nhân viên', icon: ShieldCheck, desc: `${staffList.length} nhân sự & phân quyền`, badge: null },
    { id: 'logs', label: 'Lịch sử', icon: History, desc: 'Audit trail hệ thống', badge: null },
    { id: 'settings', label: 'Cài đặt', icon: Settings, desc: 'Cấu hình & Sao lưu dữ liệu', badge: null },
  ];

  return (
    <div className="space-y-3 sm:space-y-4">
      {/* Sub-navigation Menu Bar (Dạng Chip cuộn mượt mà trên Mobile) */}
      <div className="bg-white p-2 sm:p-3 rounded-xl border border-gray-200/80 shadow-xs">
        <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar">
          {menuItems.map(item => {
            const Icon = item.icon;
            const isActive = activeSubTab === item.id;
            return (
              <button
                key={item.id}
                onClick={() => setActiveSubTab(item.id as any)}
                className={`px-3 py-2 rounded-lg text-xs font-bold flex items-center gap-1.5 whitespace-nowrap transition-all shrink-0 ${
                  isActive
                    ? 'bg-emerald-800 text-white shadow-xs'
                    : 'bg-gray-50 text-gray-700 hover:bg-gray-100 hover:text-emerald-900'
                }`}
              >
                <Icon className={`w-4 h-4 ${isActive ? 'text-emerald-200' : 'text-gray-500'}`} />
                <span>{item.label}</span>
              </button>
            );
          })}
        </div>
      </div>

      {/* SUB-VIEW 1: KHÁCH HÀNG (CRM) */}
      {activeSubTab === 'customers' && (
        <CustomersManager
          customers={customers}
          onSelectCustomerForOrder={onSelectCustomerForOrder}
          onOpenCreateOrder={onOpenCreateOrder}
        />
      )}

      {/* SUB-VIEW 2: CHỨNG TỪ & BIÊN LAI (VAULT) */}
      {activeSubTab === 'vault' && (
        <DocumentVault
          orders={orders}
          isAdmin={isAdmin}
        />
      )}

      {/* SUB-VIEW 3: NHÂN VIÊN & PHÂN QUYỀN (STAFF) */}
      {activeSubTab === 'staff' && (
        <StaffManager
          staffList={staffList}
          currentRole={currentRole}
          onUpdateStaff={onUpdateStaff}
          onSwitchActiveStaff={onSwitchActiveStaff}
          currentStaffId={currentStaffId}
        />
      )}

      {/* SUB-VIEW 4: LỊCH SỬ HOẠT ĐỘNG (LOGS) */}
      {activeSubTab === 'logs' && (
        <ActivityLogManager
          logs={activityLogs}
          currentRole={currentRole}
        />
      )}

      {/* SUB-VIEW 5: CÀI ĐẶT & SAO LƯU HỆ THỐNG */}
      {activeSubTab === 'settings' && (
        <div className="space-y-3 sm:space-y-4">
          {/* Thẻ Cấu hình Thông tin Thương hiệu */}
          <div className="bg-white p-4 sm:p-5 rounded-xl border border-gray-200/80 shadow-xs space-y-4">
            <h3 className="font-bold text-sm sm:text-base text-gray-900 flex items-center gap-1.5">
              <Settings className="w-5 h-5 text-emerald-700" /> Thông Tin Thương Hiệu & Ngân Hàng
            </h3>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
              <div>
                <label className="font-semibold text-gray-700 block mb-1">Tên Thương Hiệu</label>
                <input
                  type="text"
                  value={settings.brandName}
                  onChange={(e) => onSaveSettings({ ...settings, brandName: e.target.value })}
                  className="w-full px-3 py-2 border rounded-lg bg-gray-50 focus:bg-white"
                />
              </div>

              <div>
                <label className="font-semibold text-gray-700 block mb-1">Hotline CSKH</label>
                <input
                  type="text"
                  value={settings.brandHotline}
                  onChange={(e) => onSaveSettings({ ...settings, brandHotline: e.target.value })}
                  className="w-full px-3 py-2 border rounded-lg bg-gray-50 focus:bg-white"
                />
              </div>

              <div>
                <label className="font-semibold text-gray-700 block mb-1">Tên Tài Khoản Ngân Hàng</label>
                <input
                  type="text"
                  value={settings.bankAccountName}
                  onChange={(e) => onSaveSettings({ ...settings, bankAccountName: e.target.value })}
                  className="w-full px-3 py-2 border rounded-lg bg-gray-50 focus:bg-white font-mono"
                />
              </div>

              <div>
                <label className="font-semibold text-gray-700 block mb-1">Số Tài Khoản (STK)</label>
                <input
                  type="text"
                  value={settings.bankAccountNumber}
                  onChange={(e) => onSaveSettings({ ...settings, bankAccountNumber: e.target.value })}
                  className="w-full px-3 py-2 border rounded-lg bg-gray-50 focus:bg-white font-mono font-bold"
                />
              </div>
            </div>
          </div>

          {/* Thẻ Sao Lưu & Phục Hồi An Toàn */}
          <div className="bg-white p-4 sm:p-5 rounded-xl border border-gray-200/80 shadow-xs space-y-3">
            <h3 className="font-bold text-sm sm:text-base text-gray-900 flex items-center gap-1.5">
              <Shield className="w-5 h-5 text-emerald-700" /> Sao Lưu & Phục Hồi Dữ Liệu
            </h3>
            <p className="text-xs text-gray-500">
              Đảm bảo an toàn 100% dữ liệu đơn hàng, khách hàng, nhân viên và bảng giá.
            </p>

            {backupStatus && (
              <div className="p-2.5 rounded-lg bg-emerald-50 text-emerald-800 text-xs font-semibold border border-emerald-200">
                {backupStatus}
              </div>
            )}

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 pt-1">
              <button
                onClick={handleExportBackup}
                className="p-3 rounded-xl bg-emerald-800 text-white font-bold text-xs flex items-center justify-center gap-2 hover:bg-emerald-900 active:scale-98 transition-all"
              >
                <Download className="w-4 h-4" />
                <span>Xuất Bản Sao Lưu (JSON)</span>
              </button>

              <label className="p-3 rounded-xl bg-gray-100 hover:bg-gray-200 text-gray-800 font-bold text-xs flex items-center justify-center gap-2 cursor-pointer transition-all border border-gray-300">
                <Upload className="w-4 h-4 text-gray-600" />
                <span>Phục Hồi Dữ Liệu Từ File</span>
                <input
                  type="file"
                  accept=".json"
                  onChange={handleImportBackup}
                  className="hidden"
                />
              </label>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
