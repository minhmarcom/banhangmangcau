'use client';

import React, { useState } from 'react';
import { StaffMember } from '@/types';
import { Lock, User, Eye, EyeOff, AlertTriangle, ArrowRight, Loader2 } from 'lucide-react';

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
  // Ô trống hoàn toàn theo yêu cầu bảo mật, không để mặc định bất kỳ giá trị nào
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [rememberMe, setRememberMe] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    const cleanUser = username.trim();
    const cleanPass = password.trim();

    if (!cleanUser || !cleanPass) {
      setError('Vui lòng nhập đầy đủ tài khoản và mật khẩu.');
      return;
    }

    setIsLoading(true);

    try {
      // Xác thực bảo mật qua Server Route Handler (không lộ mật khẩu trong bundle client)
      const res = await fetch('/api/auth/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          username: cleanUser,
          password: cleanPass,
          staffCredentials: staffList.map((s) => ({
            id: s.id,
            name: s.name,
            email: s.email,
            phone: s.phone,
            pinCode: s.pinCode,
            role: s.role,
            isActive: s.isActive,
          })),
        }),
      });

      const data = await res.json();

      if (res.ok && data.success && data.user) {
        const session = data.user;
        if (rememberMe) {
          localStorage.setItem('tayna_auth_session', JSON.stringify(session));
        } else {
          sessionStorage.setItem('tayna_auth_session', JSON.stringify(session));
        }
        setIsLoading(false);
        onLoginSuccess(session);
      } else {
        setIsLoading(false);
        setError(data.error || 'Tài khoản hoặc mật khẩu không chính xác.');
      }
    } catch {
      setIsLoading(false);
      setError('Không thể kết nối đến máy chủ bảo mật.');
    }
  };

  return (
    <div className="min-h-screen bg-slate-950 flex flex-col justify-center items-center p-4 text-slate-100 select-none">
      <div className="w-full max-w-sm bg-slate-900 border border-slate-800 rounded-2xl shadow-2xl p-6 sm:p-8 animate-fade-in">
        
        {/* Biểu tượng bảo mật tối giản - Không lộ thương hiệu, không lộ thông tin */}
        <div className="flex justify-center mb-6">
          <div className="w-12 h-12 rounded-2xl bg-slate-800 border border-slate-700 flex items-center justify-center text-slate-300 shadow-inner">
            <Lock className="w-5 h-5 stroke-[2.2]" />
          </div>
        </div>

        {/* Thông báo lỗi nếu đăng nhập sai */}
        {error && (
          <div className="mb-4 p-3 bg-rose-950/60 border border-rose-800/80 rounded-xl text-xs text-rose-300 font-medium flex items-center gap-2 animate-shake">
            <AlertTriangle className="w-4 h-4 shrink-0 text-rose-400" />
            <span>{error}</span>
          </div>
        )}

        {/* Form đăng nhập chỉ gồm 2 ô trống và nút bấm */}
        <form onSubmit={handleSubmit} className="space-y-4">
          
          {/* Ô nhập Tài khoản */}
          <div className="relative">
            <div className="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none text-slate-500">
              <User className="w-4 h-4" />
            </div>
            <input
              type="text"
              required
              autoFocus
              disabled={isLoading}
              value={username}
              onChange={(e) => {
                setUsername(e.target.value);
                setError(null);
              }}
              placeholder="Tài khoản"
              autoComplete="username"
              className="w-full pl-10 pr-3 py-2.5 bg-slate-800/70 border border-slate-700 rounded-xl text-xs font-semibold text-slate-100 placeholder:text-slate-500 focus:bg-slate-800 focus:outline-none focus:ring-1 focus:ring-slate-400 focus:border-slate-400 transition-all"
            />
          </div>

          {/* Ô nhập Mật khẩu */}
          <div className="relative">
            <div className="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none text-slate-500">
              <Lock className="w-4 h-4" />
            </div>
            <input
              type={showPassword ? 'text' : 'password'}
              required
              disabled={isLoading}
              value={password}
              onChange={(e) => {
                setPassword(e.target.value);
                setError(null);
              }}
              placeholder="Mật khẩu"
              autoComplete="current-password"
              className="w-full pl-10 pr-10 py-2.5 bg-slate-800/70 border border-slate-700 rounded-xl text-xs font-semibold text-slate-100 placeholder:text-slate-500 focus:bg-slate-800 focus:outline-none focus:ring-1 focus:ring-slate-400 focus:border-slate-400 transition-all font-mono"
            />
            <button
              type="button"
              disabled={isLoading}
              onClick={() => setShowPassword(!showPassword)}
              className="absolute inset-y-0 right-0 pr-3.5 flex items-center text-slate-500 hover:text-slate-300 transition-colors"
            >
              {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
            </button>
          </div>

          {/* Ghi nhớ đăng nhập */}
          <div className="flex items-center text-xs pt-0.5">
            <label className="flex items-center gap-2 cursor-pointer text-slate-400 hover:text-slate-300">
              <input
                type="checkbox"
                checked={rememberMe}
                onChange={(e) => setRememberMe(e.target.checked)}
                className="w-3.5 h-3.5 rounded bg-slate-800 border-slate-700 text-slate-300 focus:ring-0"
              />
              <span className="text-[11px]">Ghi nhớ đăng nhập</span>
            </label>
          </div>

          {/* Nút Đăng nhập */}
          <button
            type="submit"
            disabled={isLoading}
            className="w-full py-2.5 px-4 bg-slate-100 hover:bg-white active:scale-[0.99] text-slate-950 rounded-xl text-xs font-black shadow-md flex items-center justify-center gap-2 transition-all mt-1 disabled:opacity-50"
          >
            {isLoading ? (
              <Loader2 className="w-4 h-4 animate-spin text-slate-900" />
            ) : (
              <>
                <span>Đăng Nhập</span>
                <ArrowRight className="w-4 h-4 stroke-[2.5]" />
              </>
            )}
          </button>
        </form>
      </div>
    </div>
  );
};
