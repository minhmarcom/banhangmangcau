'use client';

import React, { useEffect, useState } from 'react';

export default function ErrorBoundary({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    console.error('TAYNA Application Error Boundary caught:', error);
  }, [error]);

  const handleHardReset = () => {
    try {
      if (typeof window !== 'undefined') {
        localStorage.clear();
        sessionStorage.clear();
        if ('caches' in window) {
          caches.keys().then((names) => {
            for (const name of names) caches.delete(name);
          });
        }
        if ('serviceWorker' in navigator) {
          navigator.serviceWorker.getRegistrations().then((registrations) => {
            for (const reg of registrations) reg.unregister();
          });
        }
        // Ép tải lại bỏ qua cache hoàn toàn
        window.location.href = window.location.origin + '?reload=' + Date.now();
      }
    } catch {
      window.location.reload();
    }
  };

  const handleCopyError = () => {
    const errorDetails = `Error: ${error?.message || 'Unknown'}\nStack: ${error?.stack || ''}\nDigest: ${error?.digest || ''}`;
    navigator.clipboard?.writeText(errorDetails).then(() => {
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    });
  };

  return (
    <div className="min-h-screen bg-slate-950 flex flex-col items-center justify-center p-4 text-white text-center">
      <div className="max-w-md w-full bg-slate-900 border border-slate-800 rounded-2xl p-6 shadow-2xl space-y-4">
        <div className="w-12 h-12 rounded-2xl bg-amber-500/20 text-amber-400 flex items-center justify-center font-bold text-xl mx-auto">
          ⚠️
        </div>
        <h2 className="text-base font-bold text-white">
          Hệ Thống Đang Cập Nhật Dữ Liệu
        </h2>
        <p className="text-xs text-slate-400 leading-relaxed">
          Đang có phiên bản mới hoặc kết nối tạm thời bị gián đoạn. Vui lòng bấm làm mới để đồng bộ lại dữ liệu sạch.
        </p>

        {/* Khối hiển thị chi tiết lỗi kỹ thuật để chẩn đoán chính xác */}
        {error && (
          <div className="p-3 bg-rose-950/70 border border-rose-800/80 rounded-xl text-xs text-rose-300 font-mono text-left overflow-auto max-h-36 break-words select-all">
            <div className="flex items-center justify-between pb-1 border-b border-rose-900/60 mb-1.5">
              <span className="font-bold text-[11px] text-rose-200">Chi tiết lỗi:</span>
              <button
                type="button"
                onClick={handleCopyError}
                className="text-[10px] bg-rose-900/80 hover:bg-rose-800 text-rose-100 px-2 py-0.5 rounded transition-all"
              >
                {copied ? 'Đã copy ✓' : 'Copy lỗi'}
              </button>
            </div>
            <p className="font-semibold text-rose-100">{error.message || error.toString() || 'Chưa rõ lỗi'}</p>
            {error.digest && <p className="text-[10px] text-slate-400 mt-1">Digest: {error.digest}</p>}
          </div>
        )}

        <div className="pt-2 flex flex-col gap-2">
          <button
            onClick={() => reset()}
            className="w-full py-2.5 bg-emerald-700 hover:bg-emerald-800 text-white rounded-xl text-xs font-bold transition-all shadow-sm active:scale-95"
          >
            Thử Lại Ngay
          </button>
          <button
            onClick={handleHardReset}
            className="w-full py-2.5 bg-slate-800 hover:bg-slate-700 text-slate-300 rounded-xl text-xs font-semibold transition-all active:scale-95 border border-slate-700"
          >
            Làm Mới & Đồng Bộ Lại Bộ Nhớ (Xóa Cache)
          </button>
        </div>
      </div>
    </div>
  );
}
