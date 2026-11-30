'use client';

import React, { useRef, useState } from 'react';
import html2canvas from 'html2canvas';
import { Order, SystemSettings } from '@/types';
import { formatCurrency, formatDate, formatDateTime } from '@/lib/utils';
import { printK80Element } from '@/lib/print';
import { 
  Printer, 
  Download, 
  Share2, 
  X, 
  Check, 
  FileText, 
  Camera, 
  Loader2
} from 'lucide-react';

interface K80BillModalProps {
  order: Order | null;
  settings: SystemSettings;
  isOpen: boolean;
  onClose: () => void;
}

export const K80BillModal: React.FC<K80BillModalProps> = ({
  order,
  settings,
  isOpen,
  onClose,
}) => {
  const [copied, setCopied] = useState(false);
  const [isCapturing, setIsCapturing] = useState(false);
  const [capturedImageUrl, setCapturedImageUrl] = useState<string | null>(null);
  const [toastMessage, setToastMessage] = useState<string | null>(null);
  const [isProvisional, setIsProvisional] = useState<boolean>(true);
  const [showQrCode, setShowQrCode] = useState<boolean>(false);
  const printContentRef = useRef<HTMLDivElement>(null);

  if (!isOpen || !order) return null;

  // Tính toán tách cọc và thanh toán thêm
  const depositPayments = (order.payments || []).filter(p => p.isDeposit);
  const additionalPayments = (order.payments || []).filter(p => !p.isDeposit);

  const depositTotal = depositPayments.reduce((s, p) => s + (p.amount || 0), 0);
  const additionalTotal = additionalPayments.reduce((s, p) => s + (p.amount || 0), 0);
  const totalPaid = depositTotal + additionalTotal;
  const actualRemaining = Math.max(0, order.totalPayableByCustomer - totalPaid);
  const isFullyPaid = (totalPaid >= order.totalPayableByCustomer && order.totalPayableByCustomer > 0) || order.paymentStatus === 'paid' || order.paymentStatus === 'fully_paid';
  const remainingDue = isFullyPaid ? 0 : actualRemaining;
  const paymentAmount = isFullyPaid ? 0 : remainingDue;
  const transferMemo = order.orderCode.startsWith('TAYNA') ? order.orderCode : `TAYNA ${order.orderCode}`;

  const showToast = (msg: string) => {
    setToastMessage(msg);
    setTimeout(() => setToastMessage(null), 3000);
  };

  const handlePrint = () => {
    if (printContentRef.current) {
      printK80Element(printContentRef.current, `HoaDon-TAYNA-${order.orderCode}`);
    } else {
      window.print();
    }
  };

  // Chức năng Chụp ảnh màn hình & Lưu vào điện thoại chuẩn HD không lệch text
  const handleCaptureImage = async () => {
    if (!printContentRef.current) return;

    try {
      setIsCapturing(true);

      const sourceElement = printContentRef.current;

      // 1. Tạo bản sao offscreen hoàn hảo tách biệt khỏi DOM tree và scroll của modal
      const clone = sourceElement.cloneNode(true) as HTMLElement;
      clone.id = 'tayna-k80-bill-capture-clone';
      clone.style.position = 'fixed';
      clone.style.left = '-9999px';
      clone.style.top = '0';
      clone.style.width = '380px';
      clone.style.maxWidth = '380px';
      clone.style.minWidth = '380px';
      clone.style.margin = '0';
      clone.style.padding = '14px 16px';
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

      const fileName = `TAYNA-DonHang-${order.orderCode}.png`;
      const imageUrl = canvas.toDataURL('image/png', 1.0);

      // Mở modal xem trước ảnh để người dùng điện thoại có thể chạm giữ lưu vào Album
      setCapturedImageUrl(imageUrl);

      // Thử dùng Web Share API (hỗ trợ trực tiếp lưu vào Ảnh trên iOS Safari & Android Chrome)
      canvas.toBlob(async (blob) => {
        if (!blob) return;

        const file = new File([blob], fileName, { type: 'image/png' });

        if (navigator.canShare && navigator.canShare({ files: [file] })) {
          try {
            await navigator.share({
              title: `Đơn hàng ${order.orderCode} - TAYNA`,
              text: `Phiếu bán hàng ${order.orderCode} - TAYNA Mãng Cầu Bà Đen`,
              files: [file],
            });
            showToast('Đã mở menu chia sẻ / lưu ảnh!');
            return;
          } catch (shareErr) {
            console.log('Share dismissed or not supported', shareErr);
          }
        }

        // Tự động kích hoạt tải xuống file ảnh
        const downloadLink = document.createElement('a');
        downloadLink.href = imageUrl;
        downloadLink.download = fileName;
        document.body.appendChild(downloadLink);
        downloadLink.click();
        document.body.removeChild(downloadLink);

        showToast('Đã chụp và tải ảnh thành công!');
      }, 'image/png', 1.0);

    } catch (err) {
      console.error('Lỗi chụp ảnh bill:', err);
      alert('Không thể chụp ảnh, vui lòng thử lại.');
    } finally {
      setIsCapturing(false);
    }
  };

  const handleShareZalo = () => {
    const text = `🍈 TAYNA – MÃNG CẦU BÀ ĐEN
----------------------------------------
${isProvisional ? '📄 HÓA ĐƠN TẠM TÍNH' : 'PHIẾU XÁC NHẬN ĐƠN HÀNG'}: #${order.orderCode}
👤 Khách hàng: ${order.customer?.name}
📞 SĐT: ${order.customer?.phone}
📍 Địa chỉ: ${order.customer?.address || 'Tại vườn / Tự nhận'}
🗓️ Ngày giao dự kiến: ${formatDate(order.expectedDeliveryDate)}

CHI TIẾT ĐƠN HÀNG:
${order.items.map((i, idx) => {
  const specText = i.packageSpec ? ` (${i.packageSpec})` : '';
  const qtyDetail = i.productType === 'gift_box'
    ? `${i.quantity} hộp x ${formatCurrency(i.unitPrice)}/hộp`
    : `${i.quantity} thùng (${i.totalWeight || (i.quantity * (i.weightPerUnit || 15))}kg) x ${formatCurrency(i.unitPrice)}/kg`;
  return `${idx + 1}. ${i.productName}${specText}\n   SL: ${qtyDetail} = ${formatCurrency(i.totalPrice)}`;
}).join('\n')}

TỔNG KẾT:
- Tiền hàng: ${formatCurrency(order.totalItemAmount)}
${(order.discountAmount || 0) > 0 ? `- Giảm giá / Chiết khấu ${order.discountNote ? `(${order.discountNote})` : ''}: -${formatCurrency(order.discountAmount)}\n` : ''}- TỔNG THANH TOÁN: ${formatCurrency(order.totalPayableByCustomer)}
${totalPaid > 0 ? `- Đã thanh toán / cọc: ${formatCurrency(totalPaid)}\n` : ''}${isFullyPaid ? '👉 ĐÃ THANH TOÁN ĐỦ (0 đ)\n' : `👉 CÒN PHẢI THANH TOÁN: ${formatCurrency(remainingDue)}\n`}
${!isFullyPaid && remainingDue > 0 ? `----------------------------------------
💳 THÔNG TIN CHUYỂN KHOẢN (${settings.bankName?.includes('MB') ? 'MBBANK' : settings.bankName || 'MBBANK'}):
- Ngân hàng: ${settings.bankName || 'MBBank (Quân Đội)'}
- Số tài khoản: ${settings.bankAccountNumber || '90907215521'}
- Chủ tài khoản: ${settings.bankAccountName || 'HO KINH DOANH TAYNA'}
- Số tiền: ${formatCurrency(remainingDue)}
- Nội dung CK: ${transferMemo}
` : ''}
${order.notes ? `Ghi chú: ${order.notes}\n` : ''}🌿 TAYNA xin chân thành cảm ơn Quý khách!`;

    navigator.clipboard.writeText(text);
    setCopied(true);
    showToast('Đã sao chép nội dung gửi Zalo!');
    setTimeout(() => setCopied(false), 2500);
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 backdrop-blur-sm p-2 sm:p-4 overflow-y-auto">
      {/* Container Dialog */}
      <div className="relative bg-white rounded-2xl shadow-2xl max-w-lg w-full max-h-[96vh] flex flex-col border border-emerald-100 overflow-hidden">
        
        {/* Header Modal */}
        <div className="flex items-center justify-between px-4 py-3 bg-gradient-to-r from-emerald-800 to-teal-950 text-white shrink-0 shadow-sm">
          <div className="flex items-center gap-2.5">
            <div className="w-8 h-8 rounded-xl bg-emerald-700/60 border border-emerald-500/40 flex items-center justify-center text-emerald-200">
              <FileText className="w-4 h-4" />
            </div>
            <div>
              <h3 className="font-bold text-sm sm:text-base tracking-tight leading-tight">Phiếu Bán Hàng & Hóa Đơn</h3>
              <p className="text-[11px] text-emerald-200/80">Thiết kế chuyên nghiệp • Chuẩn K80 • Không lệch text</p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="p-1.5 rounded-full hover:bg-white/20 transition-colors text-white/90 hover:text-white"
            title="Đóng"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Thanh chọn loại hóa đơn: Tạm tính / Xác nhận đơn & Bật/Tắt QR */}
        <div className="bg-slate-50 px-4 py-2 border-b border-gray-200 flex flex-wrap items-center justify-between gap-2 shrink-0">
          <div className="flex flex-wrap items-center gap-1.5">
            <button
              type="button"
              onClick={() => setIsProvisional(true)}
              className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-all ${
                isProvisional
                  ? 'bg-emerald-800 text-white shadow-xs'
                  : 'bg-white text-gray-700 hover:bg-gray-100 border border-gray-200'
              }`}
            >
              📄 Hóa Đơn Tạm Tính
            </button>
            <button
              type="button"
              onClick={() => setIsProvisional(false)}
              className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-all ${
                !isProvisional
                  ? 'bg-emerald-800 text-white shadow-xs'
                  : 'bg-white text-gray-700 hover:bg-gray-100 border border-gray-200'
              }`}
            >
              🧾 Phiếu Xác Nhận
            </button>
            <button
              type="button"
              onClick={() => setShowQrCode(!showQrCode)}
              className={`px-2.5 py-1.5 rounded-lg text-xs font-bold transition-all flex items-center gap-1 ${
                showQrCode
                  ? 'bg-blue-700 text-white shadow-xs'
                  : 'bg-white text-blue-700 hover:bg-blue-50 border border-blue-200'
              }`}
              title="Bật hoặc tắt mã QR VietQR MBBank trên hóa đơn"
            >
              <span>{showQrCode ? '✓ Đang hiện QR' : '+ Hiện mã QR'}</span>
            </button>
          </div>
          <span className="text-[11px] text-emerald-900 font-semibold hidden sm:inline">Khổ in K80</span>
        </div>

        {/* Thông báo Toast ngắn */}
        {toastMessage && (
          <div className="absolute top-14 left-1/2 -translate-x-1/2 z-50 bg-emerald-900/95 text-white text-xs font-medium px-4 py-2 rounded-full shadow-lg flex items-center gap-1.5 animate-fade-in border border-emerald-500">
            <Check className="w-3.5 h-3.5 text-emerald-400" />
            {toastMessage}
          </div>
        )}

        {/* Vùng xem trước Bill K80 */}
        <div className="flex-1 overflow-y-auto p-3 sm:p-5 bg-slate-100/90 flex justify-center items-start">
          
          {/* ========================================================= */}
          {/* VÙNG IN BILL K80 & CHỤP ẢNH                               */}
          {/* Cố định kích thước 390px chuẩn mực, không dùng truncate   */}
          {/* Flexbox cấu trúc hiện đại không dính chữ, không cắt text   */}
          {/* ========================================================= */}
          <div
            id="tayna-k80-bill"
            ref={printContentRef}
            className="bg-white text-gray-900 shadow-xl border border-gray-200 select-text rounded-md"
            style={{ 
              width: '380px', 
              maxWidth: '380px', 
              minWidth: '380px', 
              padding: '14px 16px',
              boxSizing: 'border-box',
              fontFamily: '"Segoe UI", Roboto, "Helvetica Neue", Arial, sans-serif',
              lineHeight: '1.45',
              color: '#0f172a'
            }}
          >
            {/* 1. LOGO & THƯƠNG HIỆU (GỌN GÀNG, TIẾT KIỆM GIẤY) */}
            <div style={{ textAlign: 'center', paddingBottom: '8px', borderBottom: '1px dashed #cbd5e1' }}>
              <img 
                src="/avatar.png" 
                alt="TAYNA Logo" 
                style={{ 
                  width: '38px', 
                  height: '38px', 
                  borderRadius: '50%', 
                  margin: '0 auto 4px auto', 
                  display: 'block',
                  border: '1.5px solid #059669',
                }} 
              />
              <h1 style={{ 
                fontSize: '14px', 
                fontWeight: '900', 
                color: '#064e3b', 
                textTransform: 'uppercase', 
                margin: '0 0 2px 0',
                lineHeight: '1.3',
                letterSpacing: '0.3px'
              }}>
                {settings.brandName || 'TAYNA – MÃNG CẦU BÀ ĐEN'}
              </h1>
              <p style={{ 
                fontSize: '10.5px', 
                color: '#047857', 
                fontWeight: '600', 
                fontStyle: 'italic',
                margin: '0',
                lineHeight: '1.3'
              }}>
                {settings.brandTagline || 'Đặc Sản Núi Bà Đen – Tây Ninh'}
              </p>
            </div>

            {/* 2. TIÊU ĐỀ HÓA ĐƠN & MÃ ĐƠN (GỌN GÀNG, TIẾT KIỆM GIẤY) */}
            <div style={{ 
              margin: '8px 0 6px 0', 
              padding: '6px 10px', 
              backgroundColor: '#f0fdf4', 
              borderRadius: '6px', 
              border: '1px solid #bbf7d0',
              textAlign: 'center'
            }}>
              <div style={{ 
                fontSize: '13px', 
                fontWeight: '900', 
                textTransform: 'uppercase', 
                color: '#064e3b',
                lineHeight: '1.3',
                letterSpacing: '0.4px'
              }}>
                {isProvisional ? 'HÓA ĐƠN TẠM TÍNH' : 'PHIẾU BÁN HÀNG & GIAO NHẬN'}
              </div>
              <div style={{ 
                fontSize: '12px', 
                fontFamily: 'monospace', 
                fontWeight: '800', 
                color: '#1e293b', 
                marginTop: '2px',
                lineHeight: '1.3'
              }}>
                #{order.orderCode}
              </div>
            </div>

            {/* 3. THÔNG TIN KHÁCH HÀNG & NGÀY GIAO (GỌN GÀNG, TIẾT KIỆM GIẤY) */}
            <div style={{ 
              padding: '5px 0', 
              borderTop: '1px solid #e2e8f0', 
              borderBottom: '1px solid #e2e8f0',
              fontSize: '11px',
              lineHeight: '1.4'
            }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', padding: '1.5px 0', gap: '8px' }}>
                <span style={{ color: '#64748b', flexShrink: 0 }}>Khách hàng:</span>
                <span style={{ color: '#0f172a', fontWeight: '800', textAlign: 'right', wordBreak: 'break-word' }}>
                  {order.customer?.name || 'Khách lẻ'}
                </span>
              </div>
              {order.customer?.phone && order.customer.phone !== '0' && (
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '1.5px 0', gap: '8px' }}>
                  <span style={{ color: '#64748b', flexShrink: 0 }}>Điện thoại:</span>
                  <span style={{ color: '#0f172a', fontWeight: '700', fontFamily: 'monospace', textAlign: 'right' }}>
                    {order.customer.phone}
                  </span>
                </div>
              )}
              {order.customer?.address && order.customer.address !== '0' && (
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', padding: '1.5px 0', gap: '8px' }}>
                  <span style={{ color: '#64748b', flexShrink: 0 }}>Địa chỉ:</span>
                  <span style={{ color: '#0f172a', fontWeight: '600', textAlign: 'right', wordBreak: 'break-word' }}>
                    {order.customer.address}
                  </span>
                </div>
              )}
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '1.5px 0', gap: '8px' }}>
                <span style={{ color: '#64748b', flexShrink: 0 }}>Ngày đặt:</span>
                <span style={{ color: '#334155', fontWeight: '600', textAlign: 'right' }}>
                  {formatDate(order.createdAt)}
                </span>
              </div>
              {order.expectedDeliveryDate && (
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '1.5px 0', gap: '8px' }}>
                  <span style={{ color: '#047857', fontWeight: '700', flexShrink: 0 }}>Ngày giao:</span>
                  <span style={{ color: '#047857', fontWeight: '800', textAlign: 'right' }}>
                    {formatDate(order.expectedDeliveryDate)}
                  </span>
                </div>
              )}
            </div>

            {/* 4. DANH SÁCH CHI TIẾT SẢN PHẨM (TIẾT KIỆM GIẤY) */}
            <div style={{ padding: '5px 0' }}>
              <div style={{ 
                display: 'flex', 
                justifyContent: 'space-between', 
                alignItems: 'center',
                paddingBottom: '3px', 
                borderBottom: '1.5px solid #0f172a',
                fontSize: '10px',
                fontWeight: '800',
                color: '#334155',
                letterSpacing: '0.3px',
                textTransform: 'uppercase'
              }}>
                <span>Sản phẩm / Quy cách</span>
                <span>Thành tiền</span>
              </div>

              <div style={{ display: 'flex', flexDirection: 'column' }}>
                {order.items.map((item, index) => (
                  <div 
                    key={item.id || index} 
                    style={{ 
                      padding: '5px 0', 
                      borderBottom: '1px dashed #e2e8f0',
                      display: 'flex',
                      justifyContent: 'space-between',
                      alignItems: 'flex-start',
                      gap: '8px'
                    }}
                  >
                    <div style={{ flex: 1, paddingRight: '8px' }}>
                      <div style={{ fontWeight: '800', color: '#0f172a', fontSize: '11.5px', lineHeight: '1.35' }}>
                        {item.productName}
                      </div>
                      {item.packageSpec && (
                        <div style={{ fontSize: '10px', color: '#64748b', fontStyle: 'italic', lineHeight: '1.3' }}>
                          {item.packageSpec}
                        </div>
                      )}
                      <div style={{ fontSize: '10.5px', color: '#475569', fontWeight: '600', lineHeight: '1.3', marginTop: '1px' }}>
                        {item.productType === 'gift_box' ? (
                          <>SL: <strong style={{ color: '#064e3b' }}>{item.quantity} hộp</strong> × {formatCurrency(item.unitPrice)}/hộp</>
                        ) : (
                          <>SL: <strong style={{ color: '#064e3b' }}>{item.quantity} thùng</strong> ({item.totalWeight || (item.quantity * (item.weightPerUnit || 15))}kg) × {formatCurrency(item.unitPrice)}/kg</>
                        )}
                      </div>
                    </div>
                    <div style={{ textAlign: 'right', flexShrink: 0 }}>
                      <div style={{ fontWeight: '900', color: '#0f172a', fontSize: '12.5px', lineHeight: '1.35', fontVariantNumeric: 'tabular-nums' }}>
                        {formatCurrency(item.totalPrice)}
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            </div>

            {/* 5. TỔNG KẾT TÀI CHÍNH (TIẾT KIỆM GIẤY) */}
            <div style={{ 
              padding: '6px 0', 
              borderTop: '1.5px dashed #cbd5e1', 
              fontSize: '11.5px',
              lineHeight: '1.5'
            }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', padding: '2px 0' }}>
                <span style={{ color: '#475569' }}>Tổng tiền hàng:</span>
                <span style={{ fontWeight: '700', color: '#0f172a', fontVariantNumeric: 'tabular-nums' }}>
                  {formatCurrency(order.totalItemAmount)}
                </span>
              </div>
              {((order.discountAmount || 0) > 0) && (
                <div style={{ display: 'flex', justifyContent: 'space-between', padding: '2px 0' }}>
                  <span style={{ color: '#b91c1c' }}>
                    - Giảm giá / Chiết khấu {order.discountNote ? `(${order.discountNote})` : ''}:
                  </span>
                  <span style={{ fontWeight: '700', color: '#b91c1c', fontVariantNumeric: 'tabular-nums' }}>
                    -{formatCurrency(order.discountAmount)}
                  </span>
                </div>
              )}
              {order.shipping?.hasShipping && order.shipping?.payer === 'customer' && (order.shipping?.customerShippingFee || 0) > 0 && (
                <div style={{ display: 'flex', justifyContent: 'space-between', padding: '2px 0' }}>
                  <span style={{ color: '#475569' }}>+ Phí vận chuyển:</span>
                  <span style={{ fontWeight: '700', color: '#0f172a', fontVariantNumeric: 'tabular-nums' }}>
                    +{formatCurrency(order.shipping.customerShippingFee)}
                  </span>
                </div>
              )}
              
              <div style={{ 
                display: 'flex', 
                justifyContent: 'space-between', 
                padding: '4px 0', 
                borderTop: '1px solid #e2e8f0', 
                marginTop: '4px',
                fontSize: '13px',
                fontWeight: '900',
                color: '#064e3b'
              }}>
                <span>TỔNG CỘNG:</span>
                <span style={{ fontSize: '14px', fontVariantNumeric: 'tabular-nums' }}>
                  {formatCurrency(order.totalPayableByCustomer)}
                </span>
              </div>

              {totalPaid > 0 && (
                <div style={{ display: 'flex', justifyContent: 'space-between', padding: '2px 0' }}>
                  <span style={{ color: '#047857' }}>- Đã thanh toán:</span>
                  <span style={{ fontWeight: '700', color: '#047857', fontVariantNumeric: 'tabular-nums' }}>
                    -{formatCurrency(totalPaid)}
                  </span>
                </div>
              )}

              {/* TRẠNG THÁI THANH TOÁN (GỌN GÀNG, BỎ HỘP 0Đ CỒNG KỀNH) */}
              {isFullyPaid ? (
                <div style={{ 
                  marginTop: '5px', 
                  padding: '4px 8px', 
                  backgroundColor: '#f0fdf4', 
                  border: '1px solid #86efac', 
                  borderRadius: '4px',
                  display: 'flex',
                  justifyContent: 'space-between',
                  alignItems: 'center'
                }}>
                  <span style={{ fontSize: '11px', fontWeight: '800', color: '#166534' }}>
                    ✓ TRẠNG THÁI:
                  </span>
                  <span style={{ fontSize: '11.5px', fontWeight: '900', color: '#15803d' }}>
                    ĐÃ THANH TOÁN ĐỦ (0 đ)
                  </span>
                </div>
              ) : (
                <div style={{ 
                  marginTop: '5px', 
                  padding: '5px 8px', 
                  backgroundColor: '#fef2f2', 
                  border: '1px solid #fecaca', 
                  borderRadius: '6px',
                  display: 'flex',
                  justifyContent: 'space-between',
                  alignItems: 'center'
                }}>
                  <span style={{ fontSize: '11px', fontWeight: '800', color: '#991b1b', textTransform: 'uppercase' }}>
                    CÒN PHẢI THANH TOÁN:
                  </span>
                  <span style={{ fontSize: '14px', fontWeight: '900', color: '#b91c1c', fontVariantNumeric: 'tabular-nums' }}>
                    {formatCurrency(remainingDue)}
                  </span>
                </div>
              )}
            </div>

            {/* 6. THÔNG TIN CHUYỂN KHOẢN (CHỈ HIỆN KHI KHÁCH CÒN NỢ TIỀN) */}
            {!isFullyPaid && remainingDue > 0 && (
              <div style={{ 
                margin: '8px 0 6px 0', 
                padding: '8px 10px', 
                backgroundColor: '#f8fafc', 
                border: '1px dashed #cbd5e1', 
                borderRadius: '6px',
                fontSize: '11px',
                lineHeight: '1.45'
              }}>
                <div style={{ 
                  display: 'flex', 
                  justifyContent: 'space-between', 
                  alignItems: 'center',
                  paddingBottom: '4px',
                  borderBottom: '1px solid #e2e8f0',
                  marginBottom: '5px'
                }}>
                  <span style={{ fontWeight: '800', color: '#0f172a', fontSize: '10.5px', textTransform: 'uppercase' }}>
                    💳 Chuyển Khoản Thanh Toán
                  </span>
                  <span style={{ fontWeight: '900', color: '#047857', fontSize: '11px' }}>
                    {settings.bankName?.includes('MB') ? 'MBBANK' : settings.bankName || 'MBBANK'}
                  </span>
                </div>

                <div style={{ display: 'flex', justifyContent: 'space-between', padding: '2px 0', gap: '8px' }}>
                  <span style={{ color: '#64748b' }}>Số tài khoản:</span>
                  <span style={{ fontWeight: '900', fontFamily: 'monospace', fontSize: '12.5px', color: '#064e3b' }}>
                    {settings.bankAccountNumber || '90907215521'}
                  </span>
                </div>

                <div style={{ display: 'flex', justifyContent: 'space-between', padding: '2px 0', gap: '8px' }}>
                  <span style={{ color: '#64748b' }}>Chủ tài khoản:</span>
                  <span style={{ fontWeight: '700', color: '#0f172a', fontSize: '11px' }}>
                    {settings.bankAccountName || 'HO KINH DOANH TAYNA'}
                  </span>
                </div>

                <div style={{ display: 'flex', justifyContent: 'space-between', padding: '2px 0', gap: '8px' }}>
                  <span style={{ color: '#64748b' }}>Số tiền cần chuyển:</span>
                  <span style={{ fontWeight: '900', color: '#b91c1c', fontSize: '12.5px' }}>
                    {formatCurrency(remainingDue)}
                  </span>
                </div>

                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '2px 0', gap: '8px' }}>
                  <span style={{ color: '#64748b' }}>Nội dung CK:</span>
                  <span style={{ 
                    fontFamily: 'monospace', 
                    fontWeight: '800', 
                    fontSize: '11px', 
                    color: '#0f172a',
                    backgroundColor: '#fef08a',
                    border: '1px solid #fde047',
                    padding: '1px 6px',
                    borderRadius: '4px'
                  }}>
                    {transferMemo}
                  </span>
                </div>

                {/* Tùy chọn QR VietQR khi bật toggle */}
                {showQrCode && (
                  <div style={{ textAlign: 'center', marginTop: '6px', paddingTop: '6px', borderTop: '1px dashed #cbd5e1' }}>
                    <img
                      src={`https://img.vietqr.io/image/MB-${settings.bankAccountNumber || '90907215521'}-compact2.png?amount=${paymentAmount}&addInfo=${encodeURIComponent(transferMemo)}&accountName=${encodeURIComponent(settings.bankAccountName || 'HO KINH DOANH TAYNA')}`}
                      alt="VietQR MBBank"
                      crossOrigin="anonymous"
                      style={{ 
                        width: '140px', 
                        height: '140px', 
                        margin: '0 auto', 
                        display: 'block', 
                        borderRadius: '6px', 
                        border: '1px solid #e2e8f0',
                        backgroundColor: '#ffffff'
                      }}
                    />
                    <div style={{ fontSize: '9.5px', color: '#475569', marginTop: '4px', fontWeight: '600' }}>
                      Quét mã QR để chuyển khoản nhanh
                    </div>
                  </div>
                )}
              </div>
            )}

            {/* 7. GHI CHÚ NẾU CÓ */}
            {order.notes && (
              <div style={{ 
                margin: '5px 0', 
                padding: '4px 8px', 
                backgroundColor: '#fffbeb', 
                border: '1px solid #fde68a', 
                borderRadius: '4px',
                fontSize: '10px',
                color: '#78350f',
                lineHeight: '1.3'
              }}>
                <strong style={{ color: '#92400e' }}>Ghi chú: </strong>
                <span>{order.notes}</span>
              </div>
            )}

            {/* 8. LỜI CẢM ƠN & CHÂN TRANG (SIÊU TIẾT KIỆM GIẤY) */}
            <div style={{ textAlign: 'center', paddingTop: '6px', borderTop: '1px dashed #e2e8f0', marginTop: '6px', lineHeight: '1.35' }}>
              <p style={{ fontSize: '10.5px', fontWeight: '800', color: '#064e3b', margin: '0 0 2px 0' }}>
                🌿 TAYNA XIN CHÂN THÀNH CẢM ƠN!
              </p>
              <p style={{ fontSize: '9.5px', color: '#64748b', fontStyle: 'italic', margin: '0 0 3px 0' }}>
                Kính chúc Quý khách ngon miệng!
              </p>
              <div style={{ fontSize: '9px', color: '#94a3b8', fontFamily: 'monospace' }}>
                Xuất phiếu: {formatDateTime(new Date().toISOString())}
              </div>
            </div>
          </div>
        </div>

        {/* Thanh công cụ / Action Buttons */}
        <div className="p-3 bg-white border-t border-gray-200 flex flex-wrap gap-2 justify-between items-center shrink-0">
          <div className="text-[11px] text-emerald-800 font-medium hidden sm:block">
            ✓ Thiết kế chuẩn K80 • Độ phân giải cao HD • Tự động căn lề hoàn hảo
          </div>
          
          <div className="flex items-center gap-2 w-full sm:w-auto justify-end">
            {/* Nút Chụp ảnh & Lưu vào điện thoại */}
            <button
              onClick={handleCaptureImage}
              disabled={isCapturing}
              className="px-3.5 py-2 bg-gradient-to-r from-emerald-700 to-teal-800 text-white hover:from-emerald-800 hover:to-teal-900 rounded-xl text-xs font-bold flex items-center gap-1.5 shadow-sm transition-all active:scale-95 disabled:opacity-50"
              title="Chụp ảnh bill nét cao để gửi khách hoặc lưu vào Thư viện ảnh điện thoại"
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

            {/* Nút Sao chép gửi Zalo */}
            <button
              onClick={handleShareZalo}
              className="px-3 py-2 bg-blue-50 text-blue-700 hover:bg-blue-100 border border-blue-200 rounded-xl text-xs font-semibold flex items-center gap-1.5 transition-colors"
              title="Sao chép nội dung văn bản gửi khách qua Zalo"
            >
              {copied ? <Check className="w-4 h-4 text-emerald-600" /> : <Share2 className="w-4 h-4" />}
              <span className="hidden sm:inline">{copied ? 'Đã chép' : 'Gửi Zalo'}</span>
            </button>

            {/* Nút In K80 */}
            <button
              onClick={handlePrint}
              className="px-3.5 py-2 bg-gray-800 text-white hover:bg-gray-900 rounded-xl text-xs font-semibold flex items-center gap-1.5 shadow-sm transition-colors"
              title="In ra máy in nhiệt K80"
            >
              <Printer className="w-4 h-4" />
              <span>In Bill</span>
            </button>

            {/* Nút Đóng */}
            <button
              onClick={onClose}
              className="px-3 py-2 bg-gray-100 text-gray-700 hover:bg-gray-200 rounded-xl text-xs font-semibold transition-colors"
            >
              Đóng
            </button>
          </div>
        </div>
      </div>

      {/* MODAL XEM TRƯỚC ẢNH VỪA CHỤP (CHO ĐIỆN THOẠI CHẠM GIỮ LƯU ẢNH DỄ DÀNG) */}
      {capturedImageUrl && (
        <div className="fixed inset-0 z-60 flex items-center justify-center bg-black/85 backdrop-blur-md p-3 sm:p-4 overflow-y-auto animate-fade-in">
          <div className="relative bg-white rounded-2xl max-w-sm w-full p-4 flex flex-col items-center gap-3 shadow-2xl border border-gray-100">
            <button
              onClick={() => setCapturedImageUrl(null)}
              className="absolute top-3 right-3 p-1.5 rounded-full bg-gray-100 hover:bg-gray-200 text-gray-700 transition-colors"
            >
              <X className="w-5 h-5" />
            </button>

            <div className="flex items-center gap-2 text-emerald-800 font-bold text-sm">
              <Camera className="w-4 h-4" />
              <span>Ảnh Đơn Hàng Sẵn Sàng (Chuẩn HD)</span>
            </div>

            <p className="text-[11px] text-gray-500 text-center">
              💡 <strong>Trên điện thoại:</strong> Chạm giữ vào ảnh bên dưới rồi chọn <em>"Lưu hình ảnh"</em> hoặc <em>"Chia sẻ"</em>.
            </p>

            {/* Ảnh xem trước chất lượng cao */}
            <div className="max-h-[62vh] overflow-y-auto border border-gray-200 rounded-xl shadow-inner p-1.5 bg-gray-50">
              <img
                src={capturedImageUrl}
                alt={`Bill ${order.orderCode}`}
                className="w-full h-auto rounded-lg"
              />
            </div>

            <div className="flex items-center gap-2 w-full pt-1">
              <a
                href={capturedImageUrl}
                download={`TAYNA-DonHang-${order.orderCode}.png`}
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
