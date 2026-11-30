'use client';

import React, { useRef, useState } from 'react';
import html2canvas from 'html2canvas';
import { Order, SystemSettings } from '@/types';
import { formatCurrency, formatDate, formatDateTime, numberToWordsVietnamese } from '@/lib/utils';
import { printK80Element } from '@/lib/print';
import { 
  Printer, 
  Download, 
  Share2, 
  X, 
  Check, 
  FileText, 
  Camera, 
  Loader2,
  Banknote
} from 'lucide-react';

interface PaymentReceiptModalProps {
  order: Order | null;
  transaction: any | null; // Giao dịch thanh toán được chọn
  settings: SystemSettings;
  isOpen: boolean;
  onClose: () => void;
}

export const PaymentReceiptModal: React.FC<PaymentReceiptModalProps> = ({
  order,
  transaction,
  settings,
  isOpen,
  onClose,
}) => {
  const [copied, setCopied] = useState(false);
  const [isCapturing, setIsCapturing] = useState(false);
  const [capturedImageUrl, setCapturedImageUrl] = useState<string | null>(null);
  const [toastMessage, setToastMessage] = useState<string | null>(null);
  const printContentRef = useRef<HTMLDivElement>(null);

  if (!isOpen || !order || !transaction) return null;

  const showToast = (msg: string) => {
    setToastMessage(msg);
    setTimeout(() => setToastMessage(null), 3000);
  };

  const handlePrint = () => {
    if (printContentRef.current) {
      printK80Element(printContentRef.current, `PhieuThu-TAYNA-${receiptCode}`);
    } else {
      window.print();
    }
  };

  const amount = Number(transaction.amount) || 0;
  const receiptCode = transaction.receipt_code || transaction.receiptCode || `PT-${order.orderCode.slice(-6)}`;
  const txDate = transaction.transaction_date || transaction.date || transaction.created_at || new Date().toISOString();
  const methodLabel = transaction.payment_method === 'cash' || transaction.paymentMethod === 'cash'
    ? 'Tiền mặt'
    : 'Chuyển khoản ngân hàng (MBBank)';

  // Chụp ảnh phiếu thu nét cao HD không lệch text
  const handleCaptureImage = async () => {
    if (!printContentRef.current) return;

    try {
      setIsCapturing(true);

      const sourceElement = printContentRef.current;

      // 1. Tạo bản sao offscreen hoàn hảo tách biệt khỏi DOM tree và scroll của modal
      const clone = sourceElement.cloneNode(true) as HTMLElement;
      clone.id = 'tayna-receipt-capture-clone';
      clone.style.position = 'fixed';
      clone.style.left = '-9999px';
      clone.style.top = '0';
      clone.style.width = '390px';
      clone.style.maxWidth = '390px';
      clone.style.minWidth = '390px';
      clone.style.margin = '0';
      clone.style.padding = '24px 20px';
      clone.style.boxShadow = 'none';
      clone.style.transform = 'none';
      clone.style.zIndex = '-9999';
      clone.style.backgroundColor = '#ffffff';

      // Loại bỏ mọi thuộc tính gây cắt text trên mobile
      const allElements = clone.querySelectorAll('*');
      allElements.forEach((el) => {
        const htmlEl = el as HTMLElement;
        htmlEl.style.overflow = 'visible';
        htmlEl.style.maxHeight = 'none';
      });

      document.body.appendChild(clone);

      // Đợi font rendering hoàn tất
      if (document.fonts && document.fonts.ready) {
        await document.fonts.ready;
      }
      await new Promise((resolve) => setTimeout(resolve, 100));

      // Tạo canvas sắc nét 3x (1170px width), không dính chữ và không cắt dấu tiếng Việt
      const canvas = await html2canvas(clone, {
        scale: 3,
        useCORS: true,
        allowTaint: true,
        backgroundColor: '#ffffff',
        logging: false,
        width: 390,
        windowWidth: 420,
      });

      // Gỡ bỏ bản clone khỏi DOM
      document.body.removeChild(clone);

      const fileName = `TAYNA-PhieuThu-${receiptCode}.png`;
      const imageUrl = canvas.toDataURL('image/png', 1.0);

      setCapturedImageUrl(imageUrl);

      canvas.toBlob(async (blob) => {
        if (!blob) return;

        const file = new File([blob], fileName, { type: 'image/png' });

        if (navigator.canShare && navigator.canShare({ files: [file] })) {
          try {
            await navigator.share({
              title: `Phiếu thu ${receiptCode} - TAYNA`,
              text: `Phiếu thu tiền ${receiptCode} cho đơn hàng #${order.orderCode} - TAYNA Mãng Cầu Bà Đen`,
              files: [file],
            });
            showToast('Đã mở menu chia sẻ / lưu ảnh!');
            return;
          } catch (shareErr) {
            console.log('Share dismissed', shareErr);
          }
        }

        const downloadLink = document.createElement('a');
        downloadLink.href = imageUrl;
        downloadLink.download = fileName;
        document.body.appendChild(downloadLink);
        downloadLink.click();
        document.body.removeChild(downloadLink);

        showToast('Đã lưu ảnh phiếu thu về máy!');
      }, 'image/png', 1.0);

    } catch (err) {
      console.error('Lỗi chụp ảnh phiếu thu:', err);
      alert('Không thể chụp ảnh, vui lòng thử lại.');
    } finally {
      setIsCapturing(false);
    }
  };

  const handleShareZalo = () => {
    const text = `🧾 PHIẾU THU TIỀN: ${receiptCode}
----------------------------------------
🍈 Đơn vị: TAYNA – MÃNG CẦU BÀ ĐEN
📄 Đơn hàng liên quan: #${order.orderCode}
👤 Người nộp tiền: ${transaction.payer_name || transaction.payerName || order.customer?.name}
📞 SĐT: ${order.customer?.phone}
💵 Số tiền: ${formatCurrency(amount)}
✍️ Bằng chữ: ${numberToWordsVietnamese(amount)}
💳 Phương thức: ${methodLabel}
🗓️ Ngày thu: ${formatDateTime(txDate)}
📝 Nội dung: ${transaction.note || (transaction.is_deposit || transaction.isDeposit ? 'Đặt cọc đơn hàng' : 'Thanh toán tiền hàng')}
----------------------------------------
🌿 TAYNA xin trân trọng cảm ơn Quý khách!`;

    navigator.clipboard.writeText(text);
    setCopied(true);
    showToast('Đã sao chép nội dung phiếu thu gửi Zalo!');
    setTimeout(() => setCopied(false), 2500);
  };

  return (
    <div className="fixed inset-0 z-60 flex items-center justify-center bg-black/75 backdrop-blur-sm p-2 sm:p-4 overflow-y-auto">
      <div className="relative bg-white rounded-2xl shadow-2xl max-w-lg w-full max-h-[96vh] flex flex-col border border-emerald-100 overflow-hidden animate-fade-in">
        
        {/* Header Modal */}
        <div className="flex items-center justify-between px-4 py-3 bg-gradient-to-r from-emerald-800 to-teal-950 text-white shrink-0">
          <div className="flex items-center gap-2">
            <div className="w-8 h-8 rounded-xl bg-white/10 flex items-center justify-center text-emerald-300">
              <Banknote className="w-4 h-4" />
            </div>
            <div>
              <h3 className="font-bold text-sm sm:text-base leading-tight">Phiếu Thu Tiền Chính Thức</h3>
              <p className="text-[11px] text-emerald-200/80">Mã: {receiptCode} • Đơn #{order.orderCode}</p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="p-1.5 rounded-full hover:bg-white/20 text-white/90 hover:text-white transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Thông báo Toast */}
        {toastMessage && (
          <div className="absolute top-14 left-1/2 -translate-x-1/2 z-50 bg-emerald-900/95 text-white text-xs font-medium px-4 py-2 rounded-full shadow-lg flex items-center gap-1.5 animate-fade-in border border-emerald-500">
            <Check className="w-3.5 h-3.5 text-emerald-400" />
            {toastMessage}
          </div>
        )}

        {/* Vùng xem trước Phiếu Thu (Chuẩn K80 & Tài liệu Kế toán) */}
        <div className="flex-1 overflow-y-auto p-3 sm:p-5 bg-slate-100/90 flex justify-center items-start">
          
          <div
            id="tayna-payment-receipt"
            ref={printContentRef}
            className="bg-white text-gray-900 shadow-xl border border-gray-200 select-text rounded-md"
            style={{ 
              width: '380px', 
              maxWidth: '380px', 
              minWidth: '380px', 
              padding: '24px 20px',
              boxSizing: 'border-box',
              fontFamily: '"Segoe UI", "Helvetica Neue", Arial, sans-serif',
              lineHeight: '1.6',
              color: '#0f172a'
            }}
          >
            {/* 1. LOGO & HEADER */}
            <div style={{ textAlign: 'center', paddingBottom: '12px', borderBottom: '1.5px dashed #cbd5e1' }}>
              <img 
                src="/avatar.png" 
                alt="TAYNA Logo" 
                style={{ 
                  width: '52px', 
                  height: '52px', 
                  borderRadius: '50%', 
                  margin: '0 auto 6px auto', 
                  display: 'block',
                  border: '2px solid #059669'
                }} 
              />
              <h1 style={{ 
                fontSize: '14.5px', 
                fontWeight: '900', 
                color: '#064e3b', 
                textTransform: 'uppercase',
                margin: '0 0 2px 0',
                lineHeight: '1.5'
              }}>
                {settings.brandName || 'TAYNA – MÃNG CẦU BÀ ĐEN'}
              </h1>
              <p style={{ 
                fontSize: '11px', 
                color: '#047857', 
                fontWeight: '600', 
                margin: '0',
                lineHeight: '1.4'
              }}>
                {settings.brandTagline && !settings.brandTagline.includes('chân núi') && !settings.brandTagline.includes('Bà Đen')
                  ? settings.brandTagline 
                  : 'https://mangcaubaden.vn'}
              </p>
            </div>

            {/* 2. TIÊU ĐỀ PHIẾU THU */}
            <div style={{ 
              margin: '12px 0', 
              padding: '10px 12px', 
              backgroundColor: '#f0fdf4', 
              borderRadius: '8px', 
              border: '1.5px solid #bbf7d0',
              textAlign: 'center'
            }}>
              <div style={{ 
                fontSize: '15px', 
                fontWeight: '900', 
                textTransform: 'uppercase', 
                color: '#064e3b',
                lineHeight: '1.5'
              }}>
                PHIẾU THU TIỀN
              </div>
              <div style={{ 
                fontSize: '12px', 
                fontFamily: 'monospace', 
                fontWeight: '800', 
                color: '#1e293b', 
                marginTop: '2px'
              }}>
                MÃ: {receiptCode}
              </div>
              <div style={{ fontSize: '10.5px', color: '#64748b', marginTop: '2px' }}>
                Ngày lập phiếu: {formatDateTime(txDate)}
              </div>
            </div>

            {/* 3. THÔNG TIN NGƯỜI NỘP VÀ ĐƠN HÀNG (FLEXBOX CHỐNG CẮT DẤU TIẾNG VIỆT) */}
            <div style={{ 
              padding: '10px 0', 
              borderTop: '1px solid #e2e8f0', 
              borderBottom: '1px solid #e2e8f0',
              fontSize: '12px',
              lineHeight: '1.6'
            }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', padding: '3px 0', gap: '8px' }}>
                <span style={{ color: '#64748b', flexShrink: 0 }}>Họ tên người nộp:</span>
                <span style={{ color: '#0f172a', fontWeight: '800', textAlign: 'right', wordBreak: 'break-word', paddingBottom: '2px' }}>
                  {transaction.payer_name || transaction.payerName || order.customer?.name}
                </span>
              </div>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '3px 0', gap: '8px' }}>
                <span style={{ color: '#64748b', flexShrink: 0 }}>Số điện thoại:</span>
                <span style={{ color: '#0f172a', fontWeight: '700', fontFamily: 'monospace', textAlign: 'right', paddingBottom: '2px' }}>
                  {order.customer?.phone && order.customer.phone !== '0' ? order.customer.phone : '—'}
                </span>
              </div>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '3px 0', gap: '8px' }}>
                <span style={{ color: '#64748b', flexShrink: 0 }}>Đơn hàng liên quan:</span>
                <span style={{ color: '#047857', fontWeight: '800', fontFamily: 'monospace', textAlign: 'right', paddingBottom: '2px' }}>
                  #{order.orderCode}
                </span>
              </div>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '3px 0', gap: '8px' }}>
                <span style={{ color: '#64748b', flexShrink: 0 }}>Hình thức thu:</span>
                <span style={{ color: '#0f172a', fontWeight: '700', textAlign: 'right', paddingBottom: '2px' }}>
                  {methodLabel}
                </span>
              </div>
              {transaction.transaction_code && (
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '3px 0', gap: '8px' }}>
                  <span style={{ color: '#64748b', flexShrink: 0 }}>Mã GD ngân hàng:</span>
                  <span style={{ color: '#475569', fontWeight: '600', fontFamily: 'monospace', textAlign: 'right', paddingBottom: '2px' }}>
                    {transaction.transaction_code || transaction.transactionCode}
                  </span>
                </div>
              )}
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', padding: '3px 0', gap: '8px' }}>
                <span style={{ color: '#64748b', flexShrink: 0 }}>Lý do nộp:</span>
                <span style={{ color: '#0f172a', fontWeight: '600', textAlign: 'right', wordBreak: 'break-word', paddingBottom: '2px' }}>
                  {transaction.note || (transaction.is_deposit || transaction.isDeposit ? 'Đặt cọc đơn hàng' : 'Thanh toán tiền hàng')}
                </span>
              </div>
            </div>

            {/* 4. SỐ TIỀN THU NỔI BẬT */}
            <div style={{ 
              margin: '12px 0', 
              padding: '12px', 
              backgroundColor: '#ecfdf5', 
              border: '1.5px solid #a7f3d0', 
              borderRadius: '8px',
              textAlign: 'center'
            }}>
              <div style={{ fontSize: '11px', fontWeight: '800', color: '#065f46', textTransform: 'uppercase' }}>
                SỐ TIỀN THỰC THU
              </div>
              <div style={{ fontSize: '20px', fontWeight: '900', color: '#047857', margin: '4px 0' }}>
                {formatCurrency(amount)}
              </div>
              <div style={{ fontSize: '11px', color: '#065f46', fontStyle: 'italic', lineHeight: '1.5' }}>
                (Viết bằng chữ: <strong>{numberToWordsVietnamese(amount)}</strong>)
              </div>
            </div>

            {/* 5. ĐỐI SOÁT CÔNG NỢ ĐƠN HÀNG */}
            <div style={{ 
              padding: '8px 10px', 
              backgroundColor: '#f8fafc', 
              borderRadius: '8px', 
              border: '1px solid #e2e8f0',
              fontSize: '11px',
              lineHeight: '1.6'
            }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', color: '#475569' }}>
                <span>Tổng giá trị đơn hàng:</span>
                <span style={{ fontWeight: '700', color: '#0f172a' }}>{formatCurrency(order.totalPayableByCustomer)}</span>
              </div>
              <div style={{ display: 'flex', justifyContent: 'space-between', color: '#047857', fontWeight: '700' }}>
                <span>Tổng tiền đã thu:</span>
                <span>{formatCurrency(order.totalPaid)}</span>
              </div>
              <div style={{ display: 'flex', justifyContent: 'space-between', color: order.remainingBalance > 0 ? '#b91c1c' : '#047857', fontWeight: '800', borderTop: '1px solid #e2e8f0', paddingTop: '4px', marginTop: '4px' }}>
                <span>Công nợ còn lại:</span>
                <span>{order.remainingBalance > 0 ? formatCurrency(order.remainingBalance) : '0 đ (Đã thanh toán đủ)'}</span>
              </div>
            </div>

            {/* 6. CHỮ KÝ XÁC NHẬN */}
            <div style={{ 
              marginTop: '16px', 
              paddingTop: '8px', 
              display: 'flex', 
              justifyContent: 'space-between', 
              textAlign: 'center',
              fontSize: '11px'
            }}>
              <div style={{ width: '48%' }}>
                <strong style={{ color: '#334155', display: 'block' }}>Người nộp tiền</strong>
                <span style={{ fontSize: '9.5px', color: '#94a3b8', fontStyle: 'italic' }}>(Ký, họ tên)</span>
                <div style={{ height: '36px' }}></div>
                <span style={{ fontWeight: '700', color: '#0f172a' }}>
                  {transaction.payer_name || transaction.payerName || order.customer?.name}
                </span>
              </div>

              <div style={{ width: '48%' }}>
                <strong style={{ color: '#047857', display: 'block' }}>Người lập phiếu</strong>
                <span style={{ fontSize: '9.5px', color: '#94a3b8', fontStyle: 'italic' }}>(Ký, đóng dấu)</span>
                <div style={{ height: '36px' }}></div>
                <span style={{ fontWeight: '800', color: '#064e3b' }}>
                  {transaction.created_by || 'Admin TAYNA'}
                </span>
              </div>
            </div>

            {/* Chân trang cảm ơn */}
            <div style={{ textAlign: 'center', paddingTop: '16px', marginTop: '12px', borderTop: '1px dashed #cbd5e1' }}>
              <p style={{ fontSize: '11px', fontWeight: '800', color: '#064e3b', margin: '0' }}>
                🌿 TAYNA XIN CHÂN THÀNH CẢM ƠN QUÝ KHÁCH!
              </p>
            </div>
          </div>
        </div>

        {/* Action Buttons */}
        <div className="p-3 bg-white border-t border-gray-200 flex flex-wrap gap-2 justify-end items-center shrink-0">
          <button
            onClick={handleCaptureImage}
            disabled={isCapturing}
            className="px-3.5 py-2 bg-gradient-to-r from-emerald-700 to-teal-800 text-white hover:from-emerald-800 hover:to-teal-900 rounded-xl text-xs font-bold flex items-center gap-1.5 shadow-sm transition-all active:scale-95 disabled:opacity-50"
            title="Chụp ảnh phiếu thu nét cao gửi Zalo"
          >
            {isCapturing ? (
              <>
                <Loader2 className="w-4 h-4 animate-spin" />
                <span>Đang chụp...</span>
              </>
            ) : (
              <>
                <Camera className="w-4 h-4" />
                <span>Chụp & Lưu Ảnh</span>
              </>
            )}
          </button>

          <button
            onClick={handleShareZalo}
            className="px-3 py-2 bg-blue-50 text-blue-700 hover:bg-blue-100 border border-blue-200 rounded-xl text-xs font-semibold flex items-center gap-1.5 transition-colors"
          >
            {copied ? <Check className="w-4 h-4 text-emerald-600" /> : <Share2 className="w-4 h-4" />}
            <span>{copied ? 'Đã chép' : 'Gửi Zalo'}</span>
          </button>

          <button
            onClick={handlePrint}
            className="px-3.5 py-2 bg-gray-800 text-white hover:bg-gray-900 rounded-xl text-xs font-semibold flex items-center gap-1.5 shadow-sm transition-colors"
          >
            <Printer className="w-4 h-4" />
            <span>In Phiếu</span>
          </button>

          <button
            onClick={onClose}
            className="px-3 py-2 bg-gray-100 text-gray-700 hover:bg-gray-200 rounded-xl text-xs font-semibold transition-colors"
          >
            Đóng
          </button>
        </div>
      </div>

      {/* Modal Xem Trước Ảnh Chụp */}
      {capturedImageUrl && (
        <div className="fixed inset-0 z-70 flex items-center justify-center bg-black/85 backdrop-blur-md p-3 sm:p-4 overflow-y-auto animate-fade-in">
          <div className="relative bg-white rounded-2xl max-w-sm w-full p-4 flex flex-col items-center gap-3 shadow-2xl border border-gray-100">
            <button
              onClick={() => setCapturedImageUrl(null)}
              className="absolute top-3 right-3 p-1.5 rounded-full bg-gray-100 hover:bg-gray-200 text-gray-700 transition-colors"
            >
              <X className="w-5 h-5" />
            </button>

            <div className="flex items-center gap-2 text-emerald-800 font-bold text-sm">
              <Camera className="w-4 h-4" />
              <span>Ảnh Phiếu Thu Đã Sẵn Sàng</span>
            </div>

            <p className="text-[11px] text-gray-500 text-center">
              💡 <strong>Trên điện thoại:</strong> Chạm giữ vào ảnh bên dưới rồi chọn <em>"Lưu hình ảnh"</em> hoặc <em>"Chia sẻ"</em>.
            </p>

            <div className="max-h-[62vh] overflow-y-auto border border-gray-200 rounded-xl shadow-inner p-1.5 bg-gray-50">
              <img
                src={capturedImageUrl}
                alt={`PhieuThu ${receiptCode}`}
                className="w-full h-auto rounded-lg"
              />
            </div>

            <div className="flex items-center gap-2 w-full pt-1">
              <a
                href={capturedImageUrl}
                download={`TAYNA-PhieuThu-${receiptCode}.png`}
                className="flex-1 py-2.5 bg-emerald-700 hover:bg-emerald-800 text-white rounded-xl text-xs font-bold flex items-center justify-center gap-1.5 shadow transition-colors text-center"
              >
                <Download className="w-4 h-4" />
                Tải ảnh về máy
              </a>
              <button
                onClick={() => setCapturedImageUrl(null)}
                className="py-2.5 px-4 bg-gray-100 hover:bg-gray-200 text-gray-700 rounded-xl text-xs font-semibold transition-colors"
              >
                Đóng
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
