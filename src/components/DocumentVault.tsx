'use client';

import React, { useState } from 'react';
import { Order } from '@/types';
import { formatDate, formatCurrency } from '@/lib/utils';
import { FolderGit2, Image as ImageIcon, Download, ExternalLink, Filter, Search, Eye } from 'lucide-react';

interface DocumentVaultProps {
  orders: Order[];
  isAdmin: boolean;
}

export const DocumentVault: React.FC<DocumentVaultProps> = ({ orders, isAdmin }) => {
  const [filterType, setFilterType] = useState<string>('all');
  const [zoomImage, setZoomImage] = useState<string | null>(null);

  // Tập hợp toàn bộ chứng từ từ các đơn hàng
  const allDocuments: Array<{
    id: string;
    orderCode: string;
    customerName: string;
    type: 'deposit' | 'payment' | 'htx' | 'shipping';
    title: string;
    imageUrl: string;
    date: string;
    amount?: number;
    adminOnly?: boolean;
  }> = [];

  orders.forEach(order => {
    // Chứng từ thanh toán & cọc
    (order.payments || []).forEach(p => {
      if (p.receiptImageUrl) {
        allDocuments.push({
          id: p.id,
          orderCode: order.orderCode,
          customerName: order.customer.name,
          type: p.isDeposit ? 'deposit' : 'payment',
          title: p.isDeposit ? 'Biên lai chuyển khoản cọc' : 'Biên lai thanh toán thêm',
          imageUrl: p.receiptImageUrl,
          date: p.date,
          amount: p.amount,
          adminOnly: false,
        });
      }
    });

    // Phiếu giao hàng HTX (Nội bộ)
    (order.htxSlips || []).forEach(s => {
      if (s.slipImageUrl) {
        allDocuments.push({
          id: s.id,
          orderCode: order.orderCode,
          customerName: order.customer.name,
          type: 'htx',
          title: `Phiếu giao HTX: ${s.slipCode} (${s.supplierName})`,
          imageUrl: s.slipImageUrl,
          date: s.deliveryDate,
          amount: s.totalCost,
          adminOnly: true,
        });
      }
    });
  });

  const filteredDocs = allDocuments.filter(doc => {
    if (doc.adminOnly && !isAdmin) return false;
    if (filterType !== 'all' && doc.type !== filterType) return false;
    return true;
  });

  return (
    <div className="space-y-3 sm:space-y-4">
      {/* Header Tinh Gọn */}
      <div className="bg-white p-3.5 sm:p-4 rounded-xl border border-gray-200/80 shadow-xs flex flex-wrap items-center justify-between gap-2.5">
        <div>
          <h2 className="text-base sm:text-lg font-black text-gray-900 flex items-center gap-1.5 leading-tight">
            <FolderGit2 className="w-4 h-4 text-emerald-700" /> Kho Chứng Từ & Biên Lai
          </h2>
          <p className="text-[11px] text-gray-500 mt-0.5">
            Lưu trữ ảnh biên lai chuyển khoản và phiếu giao hàng HTX
          </p>
        </div>

        {/* Filter buttons */}
        <div className="flex items-center gap-1.5 overflow-x-auto text-xs">
          {[
            { id: 'all', label: 'Tất cả' },
            { id: 'deposit', label: 'Ảnh cọc' },
            { id: 'payment', label: 'Thanh toán' },
            { id: 'htx', label: 'Phiếu HTX', adminOnly: true },
          ].map(tab => {
            if (tab.adminOnly && !isAdmin) return null;
            return (
              <button
                key={tab.id}
                onClick={() => setFilterType(tab.id)}
                className={`px-2.5 py-1 rounded-lg text-xs font-semibold whitespace-nowrap transition-colors ${
                  filterType === tab.id
                    ? 'bg-emerald-800 text-white shadow-xs'
                    : 'bg-gray-100 text-gray-700 hover:bg-gray-200'
                }`}
              >
                {tab.label}
              </button>
            );
          })}
        </div>
      </div>

      {/* Grid danh sách chứng từ */}
      {filteredDocs.length === 0 ? (
        <div className="bg-white p-12 text-center rounded-2xl border border-gray-200 text-gray-500">
          Chưa có hình ảnh chứng từ nào được lưu trữ cho mục này.
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4">
          {filteredDocs.map(doc => (
            <div
              key={doc.id}
              className="bg-white rounded-2xl border border-emerald-100 overflow-hidden shadow-sm hover:shadow-md transition-all flex flex-col justify-between"
            >
              <div>
                <div 
                  onClick={() => setZoomImage(doc.imageUrl)}
                  className="h-44 bg-gray-100 relative cursor-pointer group overflow-hidden"
                >
                  <img
                    src={doc.imageUrl}
                    alt={doc.title}
                    className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
                  />
                  <div className="absolute inset-0 bg-black/40 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center text-white gap-1.5 text-xs font-bold">
                    <Eye className="w-4 h-4" /> Xem ảnh lớn
                  </div>
                  <span className={`absolute top-2 left-2 px-2 py-0.5 rounded text-[10px] font-bold uppercase shadow ${
                    doc.type === 'deposit' ? 'bg-amber-500 text-white' :
                    doc.type === 'payment' ? 'bg-emerald-600 text-white' :
                    'bg-teal-700 text-white'
                  }`}>
                    {doc.type === 'deposit' ? 'Đặt cọc' : (doc.type === 'payment' ? 'Thanh toán' : 'Phiếu HTX')}
                  </span>
                </div>

                <div className="p-3.5 space-y-1">
                  <div className="text-xs font-bold text-gray-900 line-clamp-1">
                    {doc.title}
                  </div>
                  <div className="text-[11px] text-emerald-900 font-mono font-semibold">
                    Đơn: {doc.orderCode}
                  </div>
                  <div className="text-[11px] text-gray-500">
                    Khách: {doc.customerName}
                  </div>
                  {doc.amount !== undefined && (
                    <div className="text-xs font-bold text-emerald-800 pt-1">
                      {formatCurrency(doc.amount)}
                    </div>
                  )}
                </div>
              </div>

              <div className="p-3 pt-0 border-t border-gray-50 flex items-center justify-between text-[10px] text-gray-400">
                <span>{formatDate(doc.date)}</span>
                <a
                  href={doc.imageUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="text-emerald-700 hover:underline flex items-center gap-0.5 font-semibold"
                >
                  <ExternalLink className="w-3 h-3" /> Mở gốc
                </a>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Modal Zoom */}
      {zoomImage && (
        <div
          onClick={() => setZoomImage(null)}
          className="fixed inset-0 z-60 bg-black/80 backdrop-blur-sm flex items-center justify-center p-4 cursor-zoom-out"
        >
          <img src={zoomImage} alt="Chứng từ" className="max-w-3xl max-h-[90vh] rounded-2xl object-contain shadow-2xl" />
        </div>
      )}
    </div>
  );
};
