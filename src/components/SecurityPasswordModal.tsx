'use client';

import React, { useState, useEffect } from 'react';
import { Lock, Eye, EyeOff, AlertTriangle, X, Check, Trash2, RotateCcw, Loader2 } from 'lucide-react';

interface SecurityPasswordModalProps {
  isOpen: boolean;
  title?: string;
  description?: string;
  actionType?: 'delete_single' | 'delete_all' | 'reset_all';
  targetOrderCode?: string;
  onClose: () => void;
  onConfirm: () => void;
}

export const SecurityPasswordModal: React.FC<SecurityPasswordModalProps> = ({
  isOpen,
  title,
  description,
  actionType = 'delete_single',
  targetOrderCode,
  onClose,
  onConfirm,
}) => {
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(false);

  useEffect(() => {
    if (isOpen) {
      setPassword('');
      setError(null);
      setShowPassword(false);
      setIsLoading(false);
    }
  }, [isOpen]);

  if (!isOpen) return null;

  const handleSubmit = async (e?: React.FormEvent) => {
    if (e) e.preventDefault();

    if (!password.trim()) {
      setError('Vui lòng nhập mật khẩu xác nhận!');
      return;
    }

    setIsLoading(true);
    setError(null);

    try {
      const res = await fetch('/api/auth/verify-security', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ password: password.trim() }),
      });

      const data = await res.json();
      if (res.ok && data.success) {
        setIsLoading(false);
        setError(null);
        onConfirm();
        onClose();
      } else {
        setIsLoading(false);
        setError(data.error || 'Mật khẩu bảo mật không chính xác!');
      }
    } catch {
      setIsLoading(false);
      setError('Không thể kết nối đến máy chủ bảo mật.');
    }
  };

  const getActionBadge = () => {
    switch (actionType) {
      case 'delete_all':
        return {
          icon: Trash2,
          color: 'text-rose-700 bg-rose-100 border-rose-300',
          btnText: 'Xoá Sạch Toàn Bộ Đơn Hàng',
          defaultTitle: 'Xoá Tất Cả Danh Sách Đơn Hàng',
          defaultDesc: 'CẢNH BÁO: Thao tác này sẽ xoá trắng toàn bộ danh sách đơn hàng về 0 để làm mới hệ thống. Yêu cầu mật khẩu bảo mật.',
        };
      case 'reset_all':
        return {
          icon: RotateCcw,
          color: 'text-amber-700 bg-amber-50 border-amber-200',
          btnText: 'Đặt Lại Toàn Bộ Đơn Hàng',
          defaultTitle: 'Đặt Lại Danh Sách Đơn Hàng',
          defaultDesc: 'Thao tác này sẽ đặt lại danh sách đơn hàng về bộ dữ liệu mẫu chuẩn ban đầu. Yêu cầu nhập mật khẩu bảo mật.',
        };
      case 'delete_single':
      default:
        return {
          icon: Trash2,
          color: 'text-rose-600 bg-rose-50 border-rose-200',
          btnText: 'Xác Nhận Xoá Đơn',
          defaultTitle: `Xoá Đơn Hàng #${targetOrderCode || ''}`,
          defaultDesc: 'Thao tác xoá đơn hàng này sẽ không thể khôi phục lại. Vui lòng nhập mật khẩu quản trị để xác nhận.',
        };
    }
  };

  const config = getActionBadge() || {
    icon: Lock,
    color: 'text-rose-600 bg-rose-50 border-rose-200',
    btnText: 'Xác Nhận',
    defaultTitle: 'Xác Nhận Mật Khẩu',
    defaultDesc: 'Vui lòng nhập mật khẩu bảo mật để tiếp tục.',
  };
  const Icon = config.icon;

  return (
    <div className="fixed inset-0 z-60 flex items-center justify-center bg-black/75 backdrop-blur-sm p-3 sm:p-4 overflow-y-auto animate-fade-in">
      <div className="relative bg-white rounded-2xl max-w-md w-full p-5 sm:p-6 shadow-2xl border border-gray-200 flex flex-col gap-4">
        {/* Nút đóng */}
        <button
          onClick={onClose}
          className="absolute top-3.5 right-3.5 p-1 rounded-full text-gray-400 hover:text-gray-700 hover:bg-gray-100 transition-colors"
        >
          <X className="w-5 h-5" />
        </button>

        {/* Tiêu đề & Icon cảnh báo */}
        <div className="flex items-start gap-3">
          <div className={`w-11 h-11 rounded-xl flex items-center justify-center shrink-0 border ${config.color}`}>
            <Icon className="w-5 h-5 stroke-[2.2]" />
          </div>
          <div>
            <h3 className="text-base font-black text-gray-900 leading-snug">
              {title || config.defaultTitle}
            </h3>
            <p className="text-xs text-gray-500 mt-1 leading-relaxed">
              {description || config.defaultDesc}
            </p>
          </div>
        </div>

        {/* Form nhập mật khẩu */}
        <form onSubmit={handleSubmit} className="space-y-3.5 pt-1">
          <div>
            <label className="block text-xs font-bold text-gray-700 mb-1.5">
              Mật khẩu xác nhận:
            </label>

            <div className="relative">
              <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none text-gray-400">
                <Lock className="w-4 h-4" />
              </div>
              <input
                type={showPassword ? 'text' : 'password'}
                autoFocus
                disabled={isLoading}
                value={password}
                onChange={(e) => {
                  setPassword(e.target.value);
                  setError(null);
                }}
                placeholder="Nhập mật khẩu để mở khóa..."
                className={`w-full pl-9 pr-10 py-2.5 bg-gray-50 border rounded-xl text-xs font-medium focus:bg-white focus:outline-none transition-all ${
                  error
                    ? 'border-rose-400 focus:ring-2 focus:ring-rose-200 text-rose-900 bg-rose-50/30'
                    : 'border-gray-200 focus:ring-2 focus:ring-emerald-500 text-gray-900'
                }`}
              />
              <button
                type="button"
                onClick={() => setShowPassword(!showPassword)}
                className="absolute inset-y-0 right-0 pr-3 flex items-center text-gray-400 hover:text-gray-600"
              >
                {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
              </button>
            </div>

            {error && (
              <div className="flex items-center gap-1.5 mt-2 text-rose-600 text-xs font-semibold animate-shake">
                <AlertTriangle className="w-3.5 h-3.5 shrink-0" />
                <span>{error}</span>
              </div>
            )}
          </div>

          {/* Action buttons */}
          <div className="flex items-center justify-end gap-2 pt-2 border-t border-gray-100">
            <button
              type="button"
              disabled={isLoading}
              onClick={onClose}
              className="px-3.5 py-2 rounded-xl text-xs font-bold text-gray-600 bg-gray-100 hover:bg-gray-200 active:scale-95 transition-all disabled:opacity-50"
            >
              Hủy Bỏ
            </button>
            <button
              type="submit"
              disabled={isLoading}
              className="px-4 py-2 rounded-xl text-xs font-black text-white bg-rose-600 hover:bg-rose-700 active:scale-95 transition-all shadow-sm flex items-center gap-1.5 disabled:opacity-50"
            >
              {isLoading ? (
                <Loader2 className="w-4 h-4 animate-spin" />
              ) : (
                <Check className="w-4 h-4" />
              )}
              <span>{config.btnText}</span>
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
