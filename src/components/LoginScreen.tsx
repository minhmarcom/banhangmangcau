'use client';

import React, { useState } from 'react';
import { MASTER_LOGIN_CREDENTIALS } from '@/lib/constants';
import { StaffMember } from '@/types';
import { 
  Lock, 
  User, 
  Eye, 
  EyeOff, 
  ShieldCheck, 
  AlertTriangle, 
  ArrowRight,
  Shield,
  Smartphone,
  CheckCircle2
} from 'lucide-react';

interface LoginScreenProps {
  onLoginSuccess: (session: {
    username: string;
    displayName: string;
    role: string;
    staffId?: string;
  }) => void;
  staffList?: StaffMember[];
}

export const LoginScreen: React.FC<LoginScreenProps> = ({
  onLoginSuccess,
  staffList = [],
}) => {
  const [username, setUsername] = useState('admintayna');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [rememberMe, setRememberMe] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(false);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setIsLoading(true);

    const cleanUser = username.trim().toLowerCase();
    const cleanPass = password.trim();

    setTimeout(() => {
      // 1. Kiểm tra tài khoản Quản trị viên Master (admintayna / tayna@admin104)
      if (
        cleanUser === MASTER_LOGIN_CREDENTIALS.username.toLowerCase() &&
        cleanPass === MASTER_LOGIN_CREDENTIALS.password
      ) {
        const session = {
          username: MASTER_LOGIN_CREDENTIALS.username,
          displayName: MASTER_LOGIN_CREDENTIALS.displayName,
          role: MASTER_LOGIN_CREDENTIALS.role,
        };
        if (rememberMe) {
          localStorage.setItem('tayna_auth_session', JSON.stringify(session));
        } else {
          sessionStorage.setItem('tayna_auth_session', JSON.stringify(session));
        }
        setIsLoading(false);
        onLoginSuccess(session);
        return;
      }

      // 2. Kiểm tra tài khoản nhân viên nội bộ nếu có
      const matchedStaff = staffList.find(
        s => (s.email.toLowerCase() === cleanUser || (s.phone && s.phone === cleanUser)) && s.isActive
      );

      if (matchedStaff && (cleanPass === matchedStaff.pinCode || cleanPass === MASTER_LOGIN_CREDENTIALS.password)) {
        const session = {
          username: matchedStaff.email,
          displayName: matchedStaff.name,
          role: matchedStaff.role,
          staffId: matchedStaff.id,
        };
        if (rememberMe) {
          localStorage.setItem('tayna_auth_session', JSON.stringify(session));
        } else {
          sessionStorage.setItem('tayna_auth_session', JSON.stringify(session));
        }
        setIsLoading(false);
        onLoginSuccess(session);
        return;
      }

      // Sai tài khoản hoặc mật khẩu
      setIsLoading(false);
      setError('Tài khoản hoặc mật khẩu không chính xác! Vui lòng kiểm tra lại.');
    }, 400);
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-emerald-950 via-emerald-900 to-teal-950 flex flex-col justify-center items-center p-3 sm:p-6 text-slate-900 relative overflow-hidden">
      {/* Background Glow Effect */}
      <div className="absolute -top-32 -left-32 w-80 h-80 rounded-full bg-emerald-600/20 blur-3xl pointer-events-none" />
      <div className="absolute -bottom-32 -right-32 w-80 h-80 rounded-full bg-teal-500/20 blur-3xl pointer-events-none" />

      <div className="w-full max-w-md bg-white/98 backdrop-blur-md rounded-2xl sm:rounded-3xl shadow-2xl border border-emerald-800/20 overflow-hidden z-10 animate-fade-in">
        
        {/* Top Header Card */}
        <div className="p-5 sm:p-6 pb-4 bg-gradient-to-b from-emerald-50/70 to-white text-center border-b border-gray-100 space-y-2">
          {/* Logo Badge */}
          <div className="w-14 h-14 sm:w-16 sm:h-16 rounded-2xl bg-gradient-to-br from-emerald-800 to-teal-950 text-white flex items-center justify-center font-black text-2xl mx-auto shadow-md ring-4 ring-emerald-500/20">
            TN
          </div>

          <div className="space-y-0.5">
            <h1 className="text-lg sm:text-xl font-black text-emerald-950 tracking-tight">
              TAYNA MÃNG CẦU BÀ ĐEN
            </h1>
            <p className="text-[11px] sm:text-xs text-emerald-800 font-bold uppercase tracking-wider">
              Hệ Thống Quản Trị Bán Hàng Nội Bộ
            </p>
          </div>

          <div className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-amber-50 text-amber-900 border border-amber-200 text-[10px] font-semibold mt-1">
            <Shield className="w-3 h-3 text-amber-700" />
            <span>Khu vực bảo mật khép kín • Không đăng ký tự do</span>
          </div>
        </div>

        {/* Login Form Body */}
        <form onSubmit={handleSubmit} className="p-5 sm:p-6 space-y-4">
          
          {/* Thông báo lỗi nếu có */}
          {error && (
            <div className="p-3 bg-rose-50 border border-rose-200 rounded-xl text-xs text-rose-700 font-semibold flex items-center gap-2 animate-shake">
              <AlertTriangle className="w-4 h-4 shrink-0 text-rose-600" />
              <span>{error}</span>
            </div>
          )}

          {/* Ô nhập Tài khoản / ID */}
          <div className="space-y-1">
            <label className="block text-xs font-bold text-gray-700">
              Tên Đăng Nhập / ID
            </label>
            <div className="relative">
              <div className="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none text-gray-400">
                <User className="w-4 h-4" />
              </div>
              <input
                type="text"
                required
                autoFocus
                value={username}
                onChange={(e) => {
                  setUsername(e.target.value);
                  setError(null);
                }}
                placeholder="Ví dụ: admintayna"
                className="w-full pl-10 pr-3 py-2.5 bg-gray-50 border border-gray-200 rounded-xl text-xs font-semibold text-gray-900 focus:bg-white focus:outline-none focus:ring-2 focus:ring-emerald-600 transition-all"
              />
            </div>
          </div>

          {/* Ô nhập Mật khẩu */}
          <div className="space-y-1">
            <div className="flex items-center justify-between">
              <label className="block text-xs font-bold text-gray-700">
                Mật Khẩu Truy Cập
              </label>
              <span className="text-[10px] text-gray-400 font-medium">Mặc định: tayna@admin104</span>
            </div>

            <div className="relative">
              <div className="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none text-gray-400">
                <Lock className="w-4 h-4" />
              </div>
              <input
                type={showPassword ? 'text' : 'password'}
                required
                value={password}
                onChange={(e) => {
                  setPassword(e.target.value);
                  setError(null);
                }}
                placeholder="Nhập mật khẩu..."
                className="w-full pl-10 pr-10 py-2.5 bg-gray-50 border border-gray-200 rounded-xl text-xs font-semibold text-gray-900 focus:bg-white focus:outline-none focus:ring-2 focus:ring-emerald-600 transition-all font-mono"
              />
              <button
                type="button"
                onClick={() => setShowPassword(!showPassword)}
                className="absolute inset-y-0 right-0 pr-3.5 flex items-center text-gray-400 hover:text-gray-600 transition-colors"
                title={showPassword ? 'Ẩn mật khẩu' : 'Xem mật khẩu'}
              >
                {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
              </button>
            </div>
          </div>

          {/* Ghi nhớ đăng nhập */}
          <div className="flex items-center justify-between text-xs pt-1">
            <label className="flex items-center gap-2 cursor-pointer text-gray-600 font-medium">
              <input
                type="checkbox"
                checked={rememberMe}
                onChange={(e) => setRememberMe(e.target.checked)}
                className="w-4 h-4 text-emerald-800 rounded focus:ring-emerald-500"
              />
              <span>Ghi nhớ đăng nhập</span>
            </label>
            <span className="text-[11px] text-emerald-800 font-semibold">Tây Ninh • Việt Nam</span>
          </div>

          {/* Nút Đăng nhập kích thước lớn chuẩn ngón tay cái */}
          <button
            type="submit"
            disabled={isLoading}
            className="w-full py-3 px-4 bg-emerald-800 hover:bg-emerald-900 active:scale-98 text-white rounded-xl text-sm font-black shadow-lg shadow-emerald-900/20 flex items-center justify-center gap-2 transition-all mt-2 disabled:opacity-50"
          >
            {isLoading ? (
              <span className="inline-block w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin" />
            ) : (
              <>
                <span>Đăng Nhập Hệ Thống</span>
                <ArrowRight className="w-4 h-4 stroke-[2.5]" />
              </>
            )}
          </button>
        </form>

        {/* Footer ghi chú bảo mật */}
        <div className="p-3.5 bg-gray-50 border-t border-gray-100 text-center text-[10px] sm:text-[11px] text-gray-500 space-y-0.5">
          <div>
            Hệ Thống Nội Bộ: <strong>bh.mangcaubaden.vn</strong>
          </div>
          <div className="text-gray-400">
            Bản quyền © 2026 TAYNA Farm. Mọi quyền được bảo lưu.
          </div>
        </div>
      </div>
    </div>
  );
};
