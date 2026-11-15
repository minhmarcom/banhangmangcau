'use client';

import React, { useState } from 'react';
import { ActivityLog, UserRole } from '@/types';
import { formatDateTime, getRoleBadge } from '@/lib/utils';
import { 
  History, 
  Search, 
  Filter, 
  Clock, 
  User, 
  Smartphone, 
  Monitor, 
  FileText,
  DollarSign,
  ShieldAlert,
  Download
} from 'lucide-react';

interface ActivityLogManagerProps {
  logs: ActivityLog[];
  currentRole: UserRole | 'admin' | 'staff';
}

export const ActivityLogManager: React.FC<ActivityLogManagerProps> = ({
  logs,
  currentRole,
}) => {
  const [searchTerm, setSearchTerm] = useState('');
  const [filterEntity, setFilterEntity] = useState<string>('all');

  const filteredLogs = logs.filter(log => {
    const term = searchTerm.toLowerCase();
    const match = 
      log.description.toLowerCase().includes(term) ||
      log.staffName.toLowerCase().includes(term) ||
      (log.entityId && log.entityId.toLowerCase().includes(term));

    if (!match) return false;
    if (filterEntity !== 'all' && log.entityType !== filterEntity) return false;

    return true;
  });

  return (
    <div className="space-y-3 sm:space-y-4">
      {/* Header */}
      <div className="bg-white p-3.5 sm:p-4 rounded-xl border border-gray-200/80 shadow-xs space-y-3">
        <div className="flex items-center justify-between gap-2">
          <div>
            <h2 className="text-base sm:text-lg font-black text-gray-900 tracking-tight flex items-center gap-1.5">
              <History className="w-5 h-5 text-emerald-700" /> Lịch Sử Hoạt Động (Audit Trail)
            </h2>
            <p className="text-[11px] text-gray-500 mt-0.5">
              Ghi nhận và đối soát mọi thao tác nghiệp vụ quan trọng trên hệ thống
            </p>
          </div>
          <span className="text-xs font-bold bg-emerald-50 text-emerald-800 px-2.5 py-1 rounded-lg border border-emerald-200">
            {logs.length} sự kiện
          </span>
        </div>

        {/* Filter & Search */}
        <div className="space-y-2 pt-1 border-t border-gray-100">
          <div className="relative">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" />
            <input
              type="text"
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              placeholder="Tìm theo nội dung, nhân viên, mã đơn..."
              className="w-full pl-9 pr-3 py-2 bg-gray-50 border border-gray-200 rounded-lg text-xs focus:ring-2 focus:ring-emerald-500"
            />
          </div>

          <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar">
            {[
              { id: 'all', label: 'Tất cả' },
              { id: 'order', label: 'Đơn hàng' },
              { id: 'payment', label: 'Thanh toán & Cọc' },
              { id: 'pricing', label: 'Bảng giá' },
              { id: 'staff', label: 'Nhân viên' },
              { id: 'system', label: 'Hệ thống' },
            ].map(tab => (
              <button
                key={tab.id}
                onClick={() => setFilterEntity(tab.id)}
                className={`px-2.5 py-1 rounded-lg text-[11px] font-semibold whitespace-nowrap transition-colors ${
                  filterEntity === tab.id
                    ? 'bg-emerald-800 text-white shadow-xs'
                    : 'bg-gray-100 text-gray-600 hover:bg-gray-200'
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* Danh sách log */}
      <div className="space-y-2">
        {filteredLogs.length === 0 ? (
          <div className="bg-white p-8 rounded-xl border border-gray-200 text-center text-gray-400 text-xs">
            Chưa có lịch sử hoạt động nào phù hợp
          </div>
        ) : (
          filteredLogs.map(log => {
            const roleBadge = getRoleBadge(log.staffRole as any);

            return (
              <div 
                key={log.id}
                className="bg-white p-3 rounded-xl border border-gray-200/80 shadow-xs hover:border-emerald-300 transition-all space-y-1.5"
              >
                <div className="flex items-start justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <span className="font-bold text-xs text-gray-900">{log.staffName}</span>
                    <span className={`px-1.5 py-0.2 rounded text-[9px] font-bold border ${roleBadge.color}`}>
                      {roleBadge.label}
                    </span>
                  </div>

                  <span className="text-[10px] text-gray-400 flex items-center gap-1 shrink-0">
                    <Clock className="w-3 h-3" /> {formatDateTime(log.timestamp)}
                  </span>
                </div>

                <p className="text-xs text-gray-800 font-medium">
                  {log.description}
                </p>

                <div className="flex items-center justify-between text-[10px] text-gray-400 pt-1 border-t border-gray-50">
                  <span className="uppercase font-semibold tracking-wider text-emerald-800">
                    Phân hệ: {log.entityType}
                  </span>
                  <span>Thiết bị: {log.ipOrDevice || 'Web App'}</span>
                </div>
              </div>
            );
          })
        )}
      </div>
    </div>
  );
};
