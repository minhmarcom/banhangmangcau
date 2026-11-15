'use client';

import React, { useState, useEffect } from 'react';
import { 
  Lock, 
  Eye, 
  EyeOff, 
  AlertTriangle, 
  X, 
  Check, 
  Trash2, 
  RotateCcw, 
  Loader2,
  Copy,
  Send,
  MessageCircle
} from 'lucide-react';
import { Order } from '@/types';
import { formatCurrency } from '@/lib/utils';

interface SecurityPasswordModalProps {
  isOpen: boolean;
  title?: string;
  description?: string;
  actionType?: 'delete_single' | 'delete_all' | 'reset_all';
  targetOrderCode?: string;
  targetOrder?: Order | null;
  onClose: () => void;
  onConfirm: () => void;
}

export const SecurityPasswordModal: React.FC<SecurityPasswordModalProps> = ({
  isOpen,
  title,
  description,
  actionType = 'delete_single',
  targetOrderCode,
  targetOrder,
  onClose,
  onConfirm,
}) => {
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(false);
  const [deleteReason, setDeleteReason] = useState('');
  const [copiedZalo, setCopiedZalo] = useState(false);

  useEffect(() => {
    if (isOpen) {
      setPassword('');
      setError(null);
      setShowPassword(false);
      setIsLoading(false);
      setDeleteReason('');
      setCopiedZalo(false);
    }
  }, [isOpen]);

  if (!isOpen) return null;

  const orderCode = targetOrder?.orderCode || targetOrderCode || '';
  const customerName = targetOrder?.customer?.name || 'Khách hàng';
  const customerPhone = targetOrder?.customer?.phone || '';
  const totalAmount = targetOrder?.totalPayableByCustomer ? formatCurrency(targetOrder.totalPayableByCustomer) : '';
  const reason = deleteReason.trim() || 'Khách yêu cầu hủy / xóa đơn';

  const getZaloMessage = () => {
    return `Chào Admin TAYNA,
Nhờ Admin hỗ trợ xóa giúp em đơn hàng này:
- Mã đơn hàng: #${orderCode}
- Khách hàng: ${customerName} (${customerPhone})
${totalAmount ? `- Tổng tiền: ${totalAmount}\n` : ''}- Lý do: ${reason}
Nhờ Admin duyệt xóa giùm em, xin cảm ơn!`;
  };

  const handleCopyZalo = () => {
    const text = getZaloMessage();
    navigator.clipboard.writeText(text);
    setCopiedZalo(true);
    setTimeout(() => setCopiedZalo(false), 3000);
  };

  const handleSendZalo = () => {
    handleCopyZalo();
    window.open('https://zalo.me/0584556556', '_blank');
  };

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

        {/* Thông tin vắn tắt về đơn hàng đang xóa */}
        {actionType === 'delete_single' && targetOrder && (
          <div className="p-3 bg-slate-50 rounded-xl border border-slate-200 text-xs space-y-1">
            <div className="flex justify-between items-center">
              <span className="text-gray-500 font-medium">Mã đơn hàng:</span>
              <span className="font-bold font-mono text-gray-900 bg-white px-2 py-0.5 rounded border border-gray-200">
                #{targetOrder.orderCode}
              </span>
            </div>
            <div className="flex justify-between items-center">
              <span className="text-gray-500 font-medium">Khách hàng:</span>
              <span className="font-bold text-gray-900">
                {targetOrder.customer?.name} ({targetOrder.customer?.phone})
              </span>
            </div>
            <div className="flex justify-between items-center">
              <span className="text-gray-500 font-medium">Tổng thanh toán:</span>
              <span className="font-extrabold text-rose-700">
                {formatCurrency(targetOrder.totalPayableByCustomer)}
              </span>
            </div>
          </div>
        )}

        {/* Form nhập mật khẩu */}
        <form onSubmit={handleSubmit} className="space-y-3.5 pt-1">
          <div>
            <label className="block text-xs font-bold text-gray-700 mb-1.5">
              Mật khẩu xác nhận xóa:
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
                placeholder="Nhập mật khẩu để xóa trực tiếp..."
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
              Đóng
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

        {/* PHẦN NHỜ ADMIN XÓA DÙM QUA ZALO NẾU KHÔNG BIẾT MẬT KHẨU */}
        {actionType === 'delete_single' && (
          <div className="pt-2 border-t border-dashed border-gray-200">
            <div className="p-3.5 bg-blue-50/80 border border-blue-200 rounded-2xl space-y-2.5">
              <div className="flex items-center gap-2">
                <div className="w-7 h-7 rounded-xl bg-blue-600 text-white flex items-center justify-center font-bold text-xs shrink-0 shadow-xs">
                  💬
                </div>
                <div className="flex-1 min-w-0">
                  <h4 className="font-bold text-blue-950 text-xs">
                    Bạn không biết mật khẩu?
                  </h4>
                  <p className="text-[11px] text-blue-800 leading-tight">
                    Nhờ Admin xóa giùm qua Zalo: <strong>0584556556</strong>
                  </p>
                </div>
              </div>

              {/* Nhập lý do (tùy chọn) */}
              <div>
                <input
                  type="text"
                  value={deleteReason}
                  onChange={(e) => setDeleteReason(e.target.value)}
                  placeholder="Lý do xóa (VD: Khách hủy đơn, trùng đơn...)"
                  className="w-full px-3 py-2 bg-white border border-blue-200 rounded-xl text-xs placeholder:text-gray-400 focus:outline-none focus:ring-2 focus:ring-blue-500/20 text-gray-900"
                />
              </div>

              {/* 2 nút: Copy Text & Mở Zalo */}
              <div className="flex items-center gap-2 pt-0.5">
                <button
                  type="button"
                  onClick={handleCopyZalo}
                  className="flex-1 py-2 px-3 bg-white hover:bg-blue-100 text-blue-800 border border-blue-300 rounded-xl text-xs font-bold flex items-center justify-center gap-1.5 transition-colors shadow-2xs active:scale-95"
                  title="Sao chép toàn bộ thông tin đơn hàng để dán vào Zalo"
                >
                  {copiedZalo ? <Check className="w-3.5 h-3.5 text-emerald-600" /> : <Copy className="w-3.5 h-3.5" />}
                  <span>{copiedZalo ? 'Đã sao chép!' : 'Copy nội dung'}</span>
                </button>

                <button
                  type="button"
                  onClick={handleSendZalo}
                  className="flex-1 py-2 px-3 bg-blue-600 hover:bg-blue-700 text-white rounded-xl text-xs font-bold flex items-center justify-center gap-1.5 transition-colors shadow-xs active:scale-95"
                  title="Sao chép nội dung và mở Zalo 0584556556"
                >
                  <Send className="w-3.5 h-3.5" />
                  <span>Gửi Zalo 0584556556</span>
                </button>
              </div>

              {copiedZalo && (
                <div className="p-2 bg-emerald-50 rounded-lg border border-emerald-200 text-emerald-800 text-[11px] font-medium text-center animate-fade-in flex items-center justify-center gap-1">
                  <Check className="w-3.5 h-3.5 text-emerald-600" />
                  <span>Đã sao chép nội dung! Bạn có thể dán vào Zalo gửi đến số <strong>0584556556</strong>.</span>
                </div>
              )}
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
