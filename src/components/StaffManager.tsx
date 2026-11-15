'use client';

import React, { useState } from 'react';
import { StaffMember, UserRole } from '@/types';
import { getRoleBadge, formatDate } from '@/lib/utils';
import { 
  ShieldCheck, 
  UserCheck, 
  UserX, 
  Plus, 
  Lock, 
  Key, 
  Mail, 
  Phone, 
  Eye, 
  EyeOff, 
  Check, 
  X,
  ShieldAlert,
  Smartphone
} from 'lucide-react';

interface StaffManagerProps {
  staffList: StaffMember[];
  currentRole: UserRole | 'admin' | 'staff';
  onUpdateStaff: (updated: StaffMember[]) => void;
  onSwitchActiveStaff: (staffId: string) => void;
  currentStaffId?: string;
}

export const StaffManager: React.FC<StaffManagerProps> = ({
  staffList,
  currentRole,
  onUpdateStaff,
  onSwitchActiveStaff,
  currentStaffId,
}) => {
  const isOwnerOrManager = currentRole === 'owner' || currentRole === 'manager' || currentRole === 'admin';

  // Modal thêm/sửa nhân viên
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingStaff, setEditingStaff] = useState<StaffMember | null>(null);

  // Form state
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [role, setRole] = useState<UserRole>('sales');
  const [canViewCost, setCanViewCost] = useState(false);
  const [canViewProfit, setCanViewProfit] = useState(false);
  const [canDeleteOrders, setCanDeleteOrders] = useState(false);
  const [mfaEnabled, setMfaEnabled] = useState(false);
  const [pinCode, setPinCode] = useState('123456');

  const openAddModal = () => {
    setEditingStaff(null);
    setName('');
    setEmail('');
    setPhone('');
    setRole('sales');
    setCanViewCost(false);
    setCanViewProfit(false);
    setCanDeleteOrders(false);
    setMfaEnabled(false);
    setPinCode('123456');
    setIsModalOpen(true);
  };

  const openEditModal = (staff: StaffMember) => {
    setEditingStaff(staff);
    setName(staff.name);
    setEmail(staff.email);
    setPhone(staff.phone);
    setRole(staff.role);
    setCanViewCost(staff.canViewCost);
    setCanViewProfit(staff.canViewProfit);
    setCanDeleteOrders(staff.canDeleteOrders);
    setMfaEnabled(Boolean(staff.mfaEnabled));
    setPinCode(staff.pinCode || '123456');
    setIsModalOpen(true);
  };

  const handleSaveStaff = (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim() || !email.trim()) return;

    if (editingStaff) {
      // Cập nhật
      const updated = staffList.map(s => 
        s.id === editingStaff.id 
          ? {
              ...s,
              name,
              email,
              phone,
              role,
              canViewCost,
              canViewProfit,
              canDeleteOrders,
              mfaEnabled,
              pinCode,
            }
          : s
      );
      onUpdateStaff(updated);
    } else {
      // Thêm mới
      const newMember: StaffMember = {
        id: 'staff-' + Date.now(),
        name,
        email,
        phone,
        role,
        isActive: true,
        createdAt: new Date().toISOString(),
        canViewCost,
        canViewProfit,
        canDeleteOrders,
        mfaEnabled,
        pinCode,
      };
      onUpdateStaff([...staffList, newMember]);
    }

    setIsModalOpen(false);
  };

  const toggleStaffStatus = (staffId: string) => {
    const updated = staffList.map(s => 
      s.id === staffId ? { ...s, isActive: !s.isActive } : s
    );
    onUpdateStaff(updated);
  };

  return (
    <div className="space-y-3 sm:space-y-4">
      {/* Header Quản lý Nhân sự */}
      <div className="bg-white p-3.5 sm:p-4 rounded-xl border border-gray-200/80 shadow-xs flex items-center justify-between gap-2">
        <div>
          <h2 className="text-base sm:text-lg font-black text-gray-900 tracking-tight flex items-center gap-1.5">
            <ShieldCheck className="w-5 h-5 text-emerald-700" /> Quản Lý Nhân Viên & Phân Quyền
          </h2>
          <p className="text-[11px] text-gray-500 mt-0.5">
            Phân quyền chuẩn: Owner, Manager, Sales, Delivery, Accountant
          </p>
        </div>

        {isOwnerOrManager && (
          <button
            onClick={openAddModal}
            className="px-3 py-1.5 bg-emerald-700 hover:bg-emerald-800 text-white rounded-lg text-xs font-bold flex items-center gap-1 shadow-xs active:scale-95 transition-all"
          >
            <Plus className="w-3.5 h-3.5" />
            <span>Thêm Nhân Viên</span>
          </button>
        )}
      </div>

      {/* Thông báo phân quyền bảo mật */}
      <div className="p-3 bg-emerald-50/70 border border-emerald-200 rounded-xl text-xs space-y-1 text-emerald-950">
        <div className="font-bold flex items-center gap-1">
          <ShieldAlert className="w-4 h-4 text-emerald-800" /> Quy định Bảo mật Dữ liệu Nội bộ TAYNA:
        </div>
        <ul className="list-disc list-inside text-[11px] text-emerald-900 space-y-0.5">
          <li><strong>Sales & Delivery:</strong> Tuyệt đối không được phép xem giá vốn HTX và tỷ suất lợi nhuận ròng.</li>
          <li><strong>Owner & Manager:</strong> Bắt buộc bảo vệ tài khoản bằng xác thực 2 bước (MFA).</li>
          <li><strong>Quyền xoá đơn:</strong> Chỉ Chủ doanh nghiệp (Owner) mới có quyền xoá đơn với mật khẩu bảo mật.</li>
        </ul>
      </div>

      {/* Danh sách Thẻ Nhân viên (Mobile Cards) */}
      <div className="space-y-2.5">
        {staffList.map(staff => {
          const roleBadge = getRoleBadge(staff.role);
          const isCurrent = staff.id === currentStaffId;

          return (
            <div
              key={staff.id}
              className={`bg-white p-3.5 sm:p-4 rounded-xl border transition-all ${
                isCurrent 
                  ? 'border-emerald-600 ring-2 ring-emerald-500/20 shadow-sm' 
                  : 'border-gray-200/80 shadow-xs'
              }`}
            >
              <div className="flex items-start justify-between gap-2">
                <div>
                  <div className="flex items-center gap-1.5">
                    <h3 className="font-black text-sm text-gray-950">{staff.name}</h3>
                    {isCurrent && (
                      <span className="px-1.5 py-0.5 bg-emerald-700 text-white rounded text-[9px] font-bold">
                        Đang chọn
                      </span>
                    )}
                  </div>
                  <div className="flex items-center gap-2 mt-1 text-xs text-gray-500">
                    <span className="flex items-center gap-1">
                      <Mail className="w-3 h-3 text-gray-400" /> {staff.email}
                    </span>
                    {staff.phone && (
                      <span className="flex items-center gap-1">
                        <Phone className="w-3 h-3 text-gray-400" /> {staff.phone}
                      </span>
                    )}
                  </div>
                </div>

                {/* Role badge */}
                <div className="text-right">
                  <span className={`px-2 py-0.5 rounded-full text-[10px] font-bold border ${roleBadge.color}`}>
                    {roleBadge.label}
                  </span>
                  <div className="mt-1">
                    {staff.isActive ? (
                      <span className="text-[10px] text-emerald-700 font-semibold flex items-center justify-end gap-1">
                        <span className="w-1.5 h-1.5 rounded-full bg-emerald-600 animate-pulse"></span> Hoạt động
                      </span>
                    ) : (
                      <span className="text-[10px] text-rose-600 font-semibold">Đã khóa</span>
                    )}
                  </div>
                </div>
              </div>

              {/* Chi tiết quyền hạn & MFA */}
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-1.5 pt-2 mt-2 border-t border-gray-100 text-[11px]">
                <div className={`p-1.5 rounded flex items-center gap-1 ${staff.canViewCost ? 'bg-emerald-50 text-emerald-800' : 'bg-gray-50 text-gray-400'}`}>
                  {staff.canViewCost ? <Check className="w-3 h-3 text-emerald-600" /> : <X className="w-3 h-3 text-gray-400" />}
                  <span>Xem Giá Vốn</span>
                </div>
                <div className={`p-1.5 rounded flex items-center gap-1 ${staff.canViewProfit ? 'bg-emerald-50 text-emerald-800' : 'bg-gray-50 text-gray-400'}`}>
                  {staff.canViewProfit ? <Check className="w-3 h-3 text-emerald-600" /> : <X className="w-3 h-3 text-gray-400" />}
                  <span>Xem Lợi Nhuận</span>
                </div>
                <div className={`p-1.5 rounded flex items-center gap-1 ${staff.canDeleteOrders ? 'bg-emerald-50 text-emerald-800' : 'bg-gray-50 text-gray-400'}`}>
                  {staff.canDeleteOrders ? <Check className="w-3 h-3 text-emerald-600" /> : <X className="w-3 h-3 text-gray-400" />}
                  <span>Xoá Đơn Hàng</span>
                </div>
                <div className={`p-1.5 rounded flex items-center gap-1 ${staff.mfaEnabled ? 'bg-indigo-50 text-indigo-800 font-bold' : 'bg-gray-50 text-gray-400'}`}>
                  <Smartphone className="w-3 h-3" />
                  <span>{staff.mfaEnabled ? 'MFA Bật' : 'Chưa bật MFA'}</span>
                </div>
              </div>

              {/* Action buttons */}
              {isOwnerOrManager && (
                <div className="flex items-center justify-between pt-2 mt-2 border-t border-gray-100 text-xs">
                  <button
                    onClick={() => onSwitchActiveStaff(staff.id)}
                    className="text-[11px] font-bold text-emerald-800 hover:text-emerald-900 bg-emerald-50 px-2 py-1 rounded"
                  >
                    Chuyển sang tài khoản này
                  </button>

                  <div className="flex items-center gap-1.5">
                    <button
                      onClick={() => toggleStaffStatus(staff.id)}
                      className={`px-2 py-1 rounded text-[11px] font-semibold border ${
                        staff.isActive 
                          ? 'border-rose-200 text-rose-700 hover:bg-rose-50' 
                          : 'border-emerald-200 text-emerald-700 hover:bg-emerald-50'
                      }`}
                    >
                      {staff.isActive ? 'Khóa' : 'Mở khóa'}
                    </button>
                    <button
                      onClick={() => openEditModal(staff)}
                      className="px-2 py-1 bg-gray-100 hover:bg-gray-200 rounded text-[11px] font-semibold text-gray-700"
                    >
                      Sửa Quyền
                    </button>
                  </div>
                </div>
              )}
            </div>
          );
        })}
      </div>

      {/* Modal Thêm / Sửa Nhân Viên */}
      {isModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-xs p-3">
          <div className="bg-white rounded-2xl max-w-md w-full p-4 sm:p-5 shadow-2xl border border-gray-200 space-y-4 max-h-[90vh] overflow-y-auto">
            <div className="flex items-center justify-between border-b pb-2">
              <h3 className="font-bold text-sm text-gray-900">
                {editingStaff ? 'Cập Nhật Phân Quyền Nhân Viên' : 'Thêm Nhân Viên Mới'}
              </h3>
              <button onClick={() => setIsModalOpen(false)} className="text-gray-400 hover:text-gray-600">
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleSaveStaff} className="space-y-3 text-xs">
              <div>
                <label className="font-semibold text-gray-700 block mb-1">Họ và Tên</label>
                <input
                  type="text"
                  required
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="Ví dụ: Lê Hoàng Nam"
                  className="w-full px-3 py-2 border rounded-lg focus:ring-2 focus:ring-emerald-500"
                />
              </div>

              <div>
                <label className="font-semibold text-gray-700 block mb-1">Email Đăng Nhập</label>
                <input
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="nam.sales@tayna.vn"
                  className="w-full px-3 py-2 border rounded-lg focus:ring-2 focus:ring-emerald-500"
                />
              </div>

              <div>
                <label className="font-semibold text-gray-700 block mb-1">Số Điện Thoại</label>
                <input
                  type="tel"
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                  placeholder="0912.345.678"
                  className="w-full px-3 py-2 border rounded-lg focus:ring-2 focus:ring-emerald-500"
                />
              </div>

              <div>
                <label className="font-semibold text-gray-700 block mb-1">Vai Trò (Role)</label>
                <select
                  value={role}
                  onChange={(e) => {
                    const nextRole = e.target.value as UserRole;
                    setRole(nextRole);
                    if (nextRole === 'sales' || nextRole === 'delivery') {
                      setCanViewCost(false);
                      setCanViewProfit(false);
                      setCanDeleteOrders(false);
                    } else if (nextRole === 'owner') {
                      setCanViewCost(true);
                      setCanViewProfit(true);
                      setCanDeleteOrders(true);
                      setMfaEnabled(true);
                    } else if (nextRole === 'manager') {
                      setCanViewCost(true);
                      setCanViewProfit(true);
                      setMfaEnabled(true);
                    }
                  }}
                  className="w-full px-3 py-2 border rounded-lg bg-gray-50 font-bold text-gray-900"
                >
                  <option value="owner">Chủ Doanh Nghiệp (Owner - Toàn quyền)</option>
                  <option value="manager">Quản Lý Vận Hành (Manager)</option>
                  <option value="sales">Nhân Viên Bán Hàng (Sales)</option>
                  <option value="delivery">Điều Phối Giao Vận (Delivery)</option>
                  <option value="accountant">Kế Toán Tài Chính (Accountant)</option>
                </select>
              </div>

              {/* Các switch quyền hạn */}
              <div className="p-3 bg-gray-50 rounded-xl space-y-2 border border-gray-200">
                <span className="font-bold text-gray-900 block mb-1">Chi Tiết Quyền Hạn Dữ Liệu:</span>
                
                <label className="flex items-center justify-between cursor-pointer">
                  <span className="text-gray-700">Được xem giá vốn nhập HTX</span>
                  <input
                    type="checkbox"
                    checked={canViewCost}
                    disabled={role === 'sales' || role === 'delivery'}
                    onChange={(e) => setCanViewCost(e.target.checked)}
                    className="w-4 h-4 text-emerald-600 rounded"
                  />
                </label>

                <label className="flex items-center justify-between cursor-pointer">
                  <span className="text-gray-700">Được xem báo cáo lợi nhuận tổng</span>
                  <input
                    type="checkbox"
                    checked={canViewProfit}
                    disabled={role === 'sales' || role === 'delivery'}
                    onChange={(e) => setCanViewProfit(e.target.checked)}
                    className="w-4 h-4 text-emerald-600 rounded"
                  />
                </label>

                <label className="flex items-center justify-between cursor-pointer">
                  <span className="text-gray-700">Được quyền xoá đơn hàng</span>
                  <input
                    type="checkbox"
                    checked={canDeleteOrders}
                    disabled={role !== 'owner'}
                    onChange={(e) => setCanDeleteOrders(e.target.checked)}
                    className="w-4 h-4 text-emerald-600 rounded"
                  />
                </label>

                <label className="flex items-center justify-between cursor-pointer pt-1 border-t border-gray-200">
                  <span className="text-gray-900 font-semibold">Bật xác thực 2 bước (MFA)</span>
                  <input
                    type="checkbox"
                    checked={mfaEnabled}
                    onChange={(e) => setMfaEnabled(e.target.checked)}
                    className="w-4 h-4 text-indigo-600 rounded"
                  />
                </label>
              </div>

              <div>
                <label className="font-semibold text-gray-700 block mb-1">Mã PIN Đăng Nhập Nhanh</label>
                <input
                  type="password"
                  maxLength={6}
                  value={pinCode}
                  onChange={(e) => setPinCode(e.target.value)}
                  placeholder="6 số bảo mật (vd: 123456)"
                  className="w-full px-3 py-2 border rounded-lg tracking-widest text-center font-mono text-sm"
                />
              </div>

              <div className="flex items-center justify-end gap-2 pt-2 border-t">
                <button
                  type="button"
                  onClick={() => setIsModalOpen(false)}
                  className="px-3 py-2 bg-gray-100 text-gray-700 rounded-lg font-bold"
                >
                  Hủy
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 bg-emerald-700 text-white rounded-lg font-bold hover:bg-emerald-800 active:scale-95 transition-transform"
                >
                  Lưu Nhân Viên
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
