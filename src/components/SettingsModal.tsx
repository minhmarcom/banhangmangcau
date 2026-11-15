'use client';

import React, { useState } from 'react';
import { SystemSettings } from '@/types';
import { SecurityPasswordModal } from '@/components/SecurityPasswordModal';
import { Settings, Shield, Key, Building, CreditCard, RotateCcw, Check, X, Trash2, Lock } from 'lucide-react';

interface SettingsModalProps {
  settings: SystemSettings;
  isOpen: boolean;
  onClose: () => void;
  onSaveSettings: (settings: SystemSettings) => void;
  onResetData: () => void;
  onClearAllOrders?: () => void;
}

export const SettingsModal: React.FC<SettingsModalProps> = ({
  settings,
  isOpen,
  onClose,
  onSaveSettings,
  onResetData,
  onClearAllOrders,
}) => {
  const [form, setForm] = useState<SystemSettings>({ ...settings });
  const [securityModal, setSecurityModal] = useState<{
    isOpen: boolean;
    actionType: 'delete_all' | 'reset_all';
  }>({
    isOpen: false,
    actionType: 'reset_all',
  });

  if (!isOpen) return null;

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    onSaveSettings(form);
    onClose();
  };

  const handleSecurityConfirm = () => {
    if (securityModal.actionType === 'reset_all') {
      onResetData();
      onClose();
    } else if (securityModal.actionType === 'delete_all') {
      onClearAllOrders?.();
      onClose();
    }
  };

  return (
    <>
      <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/65 backdrop-blur-sm p-2 sm:p-4 overflow-y-auto">
        <div className="bg-white rounded-xl sm:rounded-2xl shadow-2xl max-w-2xl w-full max-h-[96vh] sm:max-h-[92vh] flex flex-col border border-emerald-100 overflow-hidden">
          {/* Header */}
          <div className="flex items-center justify-between px-4 sm:px-6 py-3 sm:py-4 bg-gradient-to-r from-emerald-800 to-emerald-950 text-white shrink-0">
            <div className="flex items-center gap-2">
              <Settings className="w-4 h-4 sm:w-5 sm:h-5 text-emerald-300" />
              <h3 className="font-bold text-sm sm:text-base">Cài Đặt Hệ Thống Nội Bộ</h3>
            </div>
            <button onClick={onClose} className="p-1 rounded-full hover:bg-white/20 transition-colors">
              <X className="w-5 h-5" />
            </button>
          </div>

          {/* Body */}
          <form onSubmit={handleSubmit} className="p-3.5 sm:p-6 overflow-y-auto space-y-4 sm:space-y-5 text-xs">
            {/* PHÂN QUYỀN TRUY CẬP */}
            <div className="p-4 bg-emerald-50/70 rounded-xl border border-emerald-200 space-y-3">
              <h4 className="font-bold text-emerald-950 text-sm flex items-center gap-1.5">
                <Shield className="w-4 h-4 text-emerald-700" /> Chế Độ Truy Cập & Phân Quyền
              </h4>
              <div className="grid grid-cols-2 gap-3">
                <label
                  onClick={() => setForm({ ...form, activeRole: 'admin' })}
                  className={`p-3 rounded-xl border cursor-pointer transition-all flex flex-col justify-between ${
                    form.activeRole === 'admin'
                      ? 'bg-white border-emerald-600 shadow ring-2 ring-emerald-500/20'
                      : 'bg-white/50 border-gray-200'
                  }`}
                >
                  <div>
                    <div className="font-bold text-emerald-950 flex items-center gap-1">
                      <span>Quản Trị Viên (Admin)</span>
                      {form.activeRole === 'admin' && <Check className="w-4 h-4 text-emerald-600 inline" />}
                    </div>
                    <p className="text-[11px] text-gray-500 mt-1">
                      Toàn quyền: xem giá vốn HTX, tỷ suất lợi nhuận ròng, sửa bảng giá và quản trị đơn hàng.
                    </p>
                  </div>
                  <span className="text-[10px] font-bold text-emerald-800 mt-2">Dành cho Chủ vườn / Quản lý</span>
                </label>

                <label
                  onClick={() => setForm({ ...form, activeRole: 'staff' })}
                  className={`p-3 rounded-xl border cursor-pointer transition-all flex flex-col justify-between ${
                    form.activeRole === 'staff'
                      ? 'bg-white border-emerald-600 shadow ring-2 ring-emerald-500/20'
                      : 'bg-white/50 border-gray-200'
                  }`}
                >
                  <div>
                    <div className="font-bold text-gray-800 flex items-center gap-1">
                      <span>Nhân Viên Bán / Xuất Bill</span>
                      {form.activeRole === 'staff' && <Check className="w-4 h-4 text-emerald-600 inline" />}
                    </div>
                    <p className="text-[11px] text-gray-500 mt-1">
                      Ẩn hoàn toàn giá nhập HTX, nhà cung cấp và lợi nhuận. Chỉ thao tác tạo đơn, in bill K80 gửi khách.
                    </p>
                  </div>
                  <span className="text-[10px] font-bold text-amber-700 mt-2">An toàn khi mở trước mặt khách</span>
                </label>
              </div>
            </div>

            {/* THÔNG TIN THƯƠNG HIỆU */}
            <div className="p-4 bg-gray-50 rounded-xl border border-gray-200 space-y-3">
              <h4 className="font-bold text-gray-900 text-sm flex items-center gap-1.5">
                <Building className="w-4 h-4 text-emerald-700" /> Thông Tin Thương Hiệu & Xuất Hóa Đơn
              </h4>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                <div>
                  <label className="block text-gray-600 mb-1">Tên Thương hiệu</label>
                  <input
                    type="text"
                    value={form.brandName}
                    onChange={(e) => setForm({ ...form, brandName: e.target.value })}
                    className="w-full px-3 py-1.5 border border-gray-300 rounded-lg"
                  />
                </div>
                <div>
                  <label className="block text-gray-600 mb-1">Khẩu hiệu (Tagline)</label>
                  <input
                    type="text"
                    value={form.brandTagline}
                    onChange={(e) => setForm({ ...form, brandTagline: e.target.value })}
                    className="w-full px-3 py-1.5 border border-gray-300 rounded-lg"
                  />
                </div>
                <div>
                  <label className="block text-gray-600 mb-1">Số điện thoại Hotline</label>
                  <input
                    type="text"
                    value={form.brandHotline}
                    onChange={(e) => setForm({ ...form, brandHotline: e.target.value })}
                    className="w-full px-3 py-1.5 border border-gray-300 rounded-lg font-mono font-bold"
                  />
                </div>
                <div>
                  <label className="block text-gray-600 mb-1">Website</label>
                  <input
                    type="text"
                    value={form.brandWebsite}
                    onChange={(e) => setForm({ ...form, brandWebsite: e.target.value })}
                    className="w-full px-3 py-1.5 border border-gray-300 rounded-lg"
                  />
                </div>
                <div className="md:col-span-2">
                  <label className="block text-gray-600 mb-1">Địa chỉ trụ sở / Vườn</label>
                  <input
                    type="text"
                    value={form.brandAddress}
                    onChange={(e) => setForm({ ...form, brandAddress: e.target.value })}
                    className="w-full px-3 py-1.5 border border-gray-300 rounded-lg"
                  />
                </div>
              </div>
            </div>

            {/* TÀI KHOẢN NGÂN HÀNG NHẬN TIỀN */}
            <div className="p-4 bg-gray-50 rounded-xl border border-gray-200 space-y-3">
              <h4 className="font-bold text-gray-900 text-sm flex items-center gap-1.5">
                <CreditCard className="w-4 h-4 text-emerald-700" /> Tài Khoản Ngân Hàng Nhận Tiền
              </h4>
              <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
                <div>
                  <label className="block text-gray-600 mb-1">Tên Ngân hàng</label>
                  <input
                    type="text"
                    value={form.bankName}
                    onChange={(e) => setForm({ ...form, bankName: e.target.value })}
                    className="w-full px-3 py-1.5 border border-gray-300 rounded-lg"
                  />
                </div>
                <div>
                  <label className="block text-gray-600 mb-1">Số tài khoản (STK)</label>
                  <input
                    type="text"
                    value={form.bankAccountNumber}
                    onChange={(e) => setForm({ ...form, bankAccountNumber: e.target.value })}
                    className="w-full px-3 py-1.5 border border-gray-300 rounded-lg font-mono font-bold text-emerald-800"
                  />
                </div>
                <div>
                  <label className="block text-gray-600 mb-1">Chủ tài khoản</label>
                  <input
                    type="text"
                    value={form.bankAccountName}
                    onChange={(e) => setForm({ ...form, bankAccountName: e.target.value })}
                    className="w-full px-3 py-1.5 border border-gray-300 rounded-lg uppercase"
                  />
                </div>
              </div>
            </div>

            {/* QUẢN TRỊ DỮ LIỆU & BẢO MẬT (MẬT KHẨU Myhpro@123) */}
            <div className="p-4 bg-rose-50/50 rounded-xl border border-rose-200 space-y-2.5">
              <div className="flex items-center justify-between">
                <div>
                  <h4 className="font-bold text-rose-950 text-sm flex items-center gap-1.5">
                    <Lock className="w-4 h-4 text-rose-600" /> Quản Trị & Đặt Lại Danh Sách Đơn Hàng
                  </h4>
                  <p className="text-[11px] text-gray-500 mt-0.5">
                    Mọi thao tác xoá hoặc đặt lại đơn hàng đều yêu cầu nhập mật khẩu quản trị bảo mật.
                  </p>
                </div>
              </div>

              <div className="flex flex-wrap items-center gap-2 pt-2 border-t border-rose-100">
                {/* Đặt lại danh sách đơn */}
                <button
                  type="button"
                  onClick={() => {
                    setSecurityModal({
                      isOpen: true,
                      actionType: 'reset_all',
                    });
                  }}
                  className="px-3 py-1.5 bg-amber-50 text-amber-800 hover:bg-amber-100 border border-amber-200 rounded-lg font-semibold flex items-center gap-1.5 transition-colors"
                >
                  <RotateCcw className="w-3.5 h-3.5 text-amber-700" />
                  <span>Đặt Lại Danh Sách Mẫu</span>
                </button>

                {/* Xoá tất cả đơn */}
                <button
                  type="button"
                  onClick={() => {
                    setSecurityModal({
                      isOpen: true,
                      actionType: 'delete_all',
                    });
                  }}
                  className="px-3 py-1.5 bg-rose-600 hover:bg-rose-700 text-white rounded-lg font-semibold flex items-center gap-1.5 shadow-xs transition-colors"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                  <span>Xoá Trắng Tất Cả Đơn Hàng</span>
                </button>
              </div>
            </div>
          </form>

          {/* Footer */}
          <div className="p-3.5 sm:p-4 bg-gray-50 border-t border-gray-200 flex justify-between items-center shrink-0">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 border border-gray-300 rounded-xl text-xs font-semibold text-gray-700 hover:bg-gray-100"
            >
              Đóng
            </button>
            <button
              type="button"
              onClick={handleSubmit}
              className="px-5 py-2.5 bg-emerald-700 hover:bg-emerald-800 text-white font-bold rounded-xl text-xs flex items-center gap-1.5 shadow active:scale-95 transition-all"
            >
              <Check className="w-4 h-4" /> Lưu Cấu Hình
            </button>
          </div>
        </div>
      </div>

      {/* Modal bảo mật xác nhận mật khẩu Myhpro@123 */}
      <SecurityPasswordModal
        isOpen={securityModal.isOpen}
        actionType={securityModal.actionType}
        onClose={() => setSecurityModal({ isOpen: false, actionType: 'reset_all' })}
        onConfirm={handleSecurityConfirm}
      />
    </>
  );
};
