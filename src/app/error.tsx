'use client';

import React, { useEffect } from 'react';

export default function ErrorBoundary({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  useEffect(() => {
    console.error('TAYNA Application Error Boundary caught:', error);
  }, [error]);

  const handleClearCacheAndReload = () => {
    try {
      if (typeof window !== 'undefined') {
        localStorage.clear();
        sessionStorage.clear();
      }
    } catch {}
    window.location.reload();
  };

  return (
    <div className="min-h-screen bg-slate-950 flex flex-col items-center justify-center p-4 text-white text-center">
      <div className="max-w-sm w-full bg-slate-900 border border-slate-800 rounded-2xl p-6 shadow-2xl space-y-4">
        <div className="w-12 h-12 rounded-2xl bg-amber-500/20 text-amber-400 flex items-center justify-center font-bold text-xl mx-auto">
          ⚠️
        </div>
        <h2 className="text-base font-bold text-white">
          Hệ Thống Đang Cập Nhật Dữ Liệu
        </h2>
        <p className="text-xs text-slate-400 leading-relaxed">
          Đang có phiên bản mới hoặc kết nối tạm thời bị gián đoạn. Vui lòng bấm làm mới để đồng bộ lại dữ liệu sạch.
        </p>

        <div className="pt-2 flex flex-col gap-2">
          <button
            onClick={() => reset()}
            className="w-full py-2.5 bg-emerald-700 hover:bg-emerald-800 text-white rounded-xl text-xs font-bold transition-all shadow-sm active:scale-95"
          >
            Thử Lại Ngay
          </button>
          <button
            onClick={handleClearCacheAndReload}
            className="w-full py-2.5 bg-slate-800 hover:bg-slate-700 text-slate-300 rounded-xl text-xs font-semibold transition-all active:scale-95 border border-slate-700"
          >
            Làm Mới & Đồng Bộ Lại Bộ Nhớ
          </button>
        </div>
      </div>
    </div>
  );
}
