'use client';

import React, { useRef, useState } from 'react';
import html2canvas from 'html2canvas';
import { Order, SystemSettings } from '@/types';
import { formatCurrency, formatDate, formatDateTime } from '@/lib/utils';
import { exportSingleOrderShippingExcel } from '@/lib/excel';
import { 
  Printer, 
  Download, 
  Share2, 
  X, 
  Check, 
  FileText, 
  Camera, 
  MapPin, 
  Phone, 
  User, 
  Truck, 
  Calendar,
  Loader2,
  Sparkles,
  Image as ImageIcon,
  FileSpreadsheet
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
  const [showBankQr, setShowBankQr] = useState<boolean>(true);
  const printContentRef = useRef<HTMLDivElement>(null);

  if (!isOpen || !order) return null;

  // Tính toán tách cọc và thanh toán thêm
  const depositPayments = (order.payments || []).filter(p => p.isDeposit);
  const additionalPayments = (order.payments || []).filter(p => !p.isDeposit);

  const depositTotal = depositPayments.reduce((s, p) => s + (p.amount || 0), 0);
  const additionalTotal = additionalPayments.reduce((s, p) => s + (p.amount || 0), 0);
  const totalPaid = depositTotal + additionalTotal;

  const showToast = (msg: string) => {
    setToastMessage(msg);
    setTimeout(() => setToastMessage(null), 3000);
  };

  const handlePrint = () => {
    window.print();
  };

  // Chức năng Chụp ảnh màn hình & Lưu vào điện thoại
  const handleCaptureImage = async () => {
    if (!printContentRef.current) return;

    try {
      setIsCapturing(true);

      // Tạo canvas với scale 3 để đảm bảo ảnh sắc nét chuẩn Retina trên màn hình điện thoại
      const canvas = await html2canvas(printContentRef.current, {
        scale: 3,
        useCORS: true,
        backgroundColor: '#ffffff',
        logging: false,
        windowWidth: printContentRef.current.scrollWidth,
        windowHeight: printContentRef.current.scrollHeight,
      });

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
              text: `Phiếu xác nhận đơn hàng ${order.orderCode} của TAYNA Mãng Cầu Tây Ninh`,
              files: [file],
            });
            showToast('Đã mở menu chia sẻ / lưu ảnh!');
            return;
          } catch (shareErr) {
            // Người dùng hủy chia sẻ hoặc không hỗ trợ, fallback tải xuống bình thường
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
    const paymentAmount = order.remainingBalance > 0 ? order.remainingBalance : order.totalPayableByCustomer;
    const text = `🍈 TAYNA - MÃNG CẦU BÀ ĐEN TÂY NINH
Hotline: ${settings.brandHotline} | Website: ${settings.brandWebsite}
Trụ sở: ${settings.brandAddress}
----------------------------------------
${isProvisional ? '📄 HÓA ĐƠN TẠM TÍNH / BÁO GIÁ' : 'PHIẾU XÁC NHẬN ĐƠN HÀNG'}: #${order.orderCode}
👤 Khách hàng: ${order.customer?.name}
📞 SĐT: ${order.customer?.phone}
📍 Địa chỉ: ${order.customer?.address || 'Tại vườn / Tự nhận'}
🗓️ Ngày giao dự kiến: ${formatDate(order.expectedDeliveryDate)}

CHI TIẾT ĐƠN HÀNG:
${order.items.map((i, idx) => `${idx + 1}. ${i.productName} (${i.packageSpec})\n   SL: ${i.quantity} x ${formatCurrency(i.unitPrice)} = ${formatCurrency(i.totalPrice)}`).join('\n')}

TỔNG KẾT:
- Tiền hàng: ${formatCurrency(order.totalItemAmount)}
- TỔNG THANH TOÁN: ${formatCurrency(order.totalPayableByCustomer)}
- Đã thanh toán / cọc: ${formatCurrency(totalPaid)}
👉 CÒN PHẢI THANH TOÁN: ${formatCurrency(order.remainingBalance)}
${showBankQr ? `
----------------------------------------
💳 THÔNG TIN CHUYỂN KHOẢN (MBBANK):
- Ngân hàng: MBBank (Ngân Hàng Quân Đội)
- Số tài khoản: 90907215521
- Chủ tài khoản: HO KINH DOANH TAYNA
- Số tiền cần chuyển: ${formatCurrency(paymentAmount)}
- Cú pháp CK: TAYNA ${order.orderCode}` : ''}

${order.notes ? `Ghi chú: ${order.notes}\n` : ''}🌿 TAYNA xin chân thành cảm ơn Quý khách!`;

    navigator.clipboard.writeText(text);
    setCopied(true);
    showToast('Đã sao chép nội dung gửi Zalo!');
    setTimeout(() => setCopied(false), 2500);
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/65 backdrop-blur-sm p-3 md:p-4 overflow-y-auto">
      {/* Container Dialog */}
      <div className="relative bg-white rounded-2xl shadow-2xl max-w-lg w-full max-h-[94vh] flex flex-col border border-emerald-100 overflow-hidden">
        
        {/* Header Modal */}
        <div className="flex items-center justify-between px-5 py-3.5 bg-gradient-to-r from-emerald-800 to-emerald-950 text-white shrink-0 shadow-sm">
          <div className="flex items-center gap-2.5">
            <div className="w-8 h-8 rounded-lg bg-emerald-700/60 border border-emerald-500/40 flex items-center justify-center text-emerald-200">
              <FileText className="w-4 h-4" />
            </div>
            <div>
              <h3 className="font-bold text-base tracking-tight leading-tight">Phiếu Bán Hàng & In Bill</h3>
              <p className="text-[11px] text-emerald-200/80 font-sans">Chuẩn in K80 & Tối ưu chụp ảnh điện thoại</p>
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

        {/* Thanh chọn loại hóa đơn: Tạm tính (Báo giá) / Xác nhận đơn */}
        <div className="bg-emerald-900/10 px-3 sm:px-5 py-2 border-b border-emerald-100 flex items-center justify-between gap-2 shrink-0">
          <div className="flex items-center gap-1 text-xs">
            <button
              type="button"
              onClick={() => {
                setIsProvisional(true);
                setShowBankQr(true);
              }}
              className={`px-2.5 py-1.5 rounded-lg text-xs font-bold transition-all ${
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
              className={`px-2.5 py-1.5 rounded-lg text-xs font-bold transition-all ${
                !isProvisional
                  ? 'bg-emerald-800 text-white shadow-xs'
                  : 'bg-white text-gray-700 hover:bg-gray-100 border border-gray-200'
              }`}
            >
              🧾 Phiếu Xác Nhận
            </button>
          </div>

          <label className="flex items-center gap-1.5 text-[11px] font-bold text-emerald-950 cursor-pointer">
            <input
              type="checkbox"
              checked={showBankQr}
              onChange={(e) => setShowBankQr(e.target.checked)}
              className="w-3.5 h-3.5 rounded text-emerald-800 focus:ring-emerald-500"
            />
            <span className="hidden sm:inline">Hiện QR</span> MBBank
          </label>
        </div>

        {/* Thông báo Toast ngắn khi sao chép / chụp ảnh */}
        {toastMessage && (
          <div className="absolute top-16 left-1/2 -translate-x-1/2 z-50 bg-emerald-900/95 text-white text-xs font-medium px-4 py-2 rounded-full shadow-lg flex items-center gap-1.5 animate-fade-in border border-emerald-500">
            <Check className="w-3.5 h-3.5 text-emerald-400" />
            {toastMessage}
          </div>
        )}

        {/* Vùng xem trước Bill K80 */}
        <div className="flex-1 overflow-y-auto p-3 sm:p-5 bg-slate-100/90 flex justify-center items-start">
          
          {/* ========================================================= */}
          {/* VÙNG IN BILL K80 & CHỤP ẢNH                               */}
          {/* Kích thước khổ giấy 80mm, chiều dài tự động theo nội dung */}
          {/* ========================================================= */}
          <div
            id="tayna-k80-bill"
            ref={printContentRef}
            className="w-[80mm] max-w-[80mm] min-w-[80mm] bg-white px-3.5 py-4 text-gray-900 shadow-md font-sans text-[12px] leading-snug border border-gray-200 select-text rounded-sm"
            style={{ width: '80mm', maxWidth: '80mm', minWidth: '80mm', height: 'auto' }}
          >
            {/* 1. THƯƠNG HIỆU & ĐỊA CHỈ TRỤ SỞ */}
            <div className="text-center pb-2.5 border-b border-dashed border-gray-400">
              {/* Logo TAYNA cách điệu */}
              <div className="flex justify-center mb-1">
                <div className="w-10 h-10 rounded-full bg-emerald-800 text-white flex items-center justify-center font-black text-base shadow-sm ring-2 ring-emerald-200">
                  TN
                </div>
              </div>
              <h1 className="text-[14px] font-black tracking-tight text-emerald-950 uppercase leading-tight">
                {settings.brandName || 'TAYNA - MÃNG CẦU BÀ ĐEN'}
              </h1>
              <p className="text-[10px] text-emerald-800 font-semibold italic mt-0.5">
                {settings.brandTagline || 'Đặc Sản Tây Ninh Tươi Ngon'}
              </p>
              
              {/* Địa chỉ trụ sở rõ ràng, đẹp mắt */}
              <div className="mt-1.5 pt-1 border-t border-gray-100 text-[9.5px] text-gray-600 leading-tight space-y-0.5">
                <div className="flex items-center justify-center gap-1 font-medium text-gray-800">
                  <MapPin className="w-2.5 h-2.5 text-emerald-700 shrink-0 inline" />
                  <span>{settings.brandAddress}</span>
                </div>
                <div className="flex items-center justify-center gap-1 text-gray-600">
                  <Phone className="w-2.5 h-2.5 text-emerald-700 shrink-0 inline" />
                  <span>Hotline: <strong className="text-gray-900">{settings.brandHotline}</strong></span>
                  {settings.brandWebsite && (
                    <span className="text-gray-400">• {settings.brandWebsite}</span>
                  )}
                </div>
              </div>
            </div>

            {/* 2. TIÊU ĐỀ PHIẾU BÁN HÀNG */}
            <div className="text-center my-2.5">
              <h2 className="text-[13px] font-black uppercase tracking-wider text-emerald-950">
                {isProvisional ? 'HÓA ĐƠN TẠM TÍNH' : 'PHIẾU XÁC NHẬN ĐƠN HÀNG'}
              </h2>
              <div className="inline-block mt-0.5 px-2 py-0.5 bg-gray-100 rounded text-[11px] font-mono font-bold text-gray-800 border border-gray-200">
                MÃ: #{order.orderCode}
              </div>
              <div className="flex justify-between text-[9.5px] text-gray-500 px-1 mt-1 font-medium">
                <span>Đặt: {formatDate(order.createdAt)}</span>
                <span className="font-semibold text-emerald-900">Giao: {formatDate(order.expectedDeliveryDate)}</span>
              </div>
            </div>

            {/* 3. THÔNG TIN KHÁCH HÀNG & ĐỊA CHỈ NHẬN HÀNG (CĂN CHỈNH ĐẸP, RÕ RÀNG) */}
            <div className="border-t border-b border-dashed border-gray-400 py-2 text-[10.5px] space-y-1 bg-emerald-50/30 px-1.5 rounded-sm my-1.5">
              <div className="flex justify-between items-baseline">
                <span className="text-gray-600 shrink-0 font-medium">Khách hàng:</span>
                <span className="font-bold text-gray-950 text-right">{order.customer?.name}</span>
              </div>

              <div className="flex justify-between items-baseline">
                <span className="text-gray-600 shrink-0 font-medium">Điện thoại:</span>
                <span className="font-bold text-gray-900 text-right font-mono">{order.customer?.phone}</span>
              </div>

              {/* Địa chỉ giao hàng được làm nổi bật, ngắt dòng rõ nét cho nhà xe / shipper */}
              <div className="pt-0.5 border-t border-gray-200/80">
                <div className="text-gray-600 font-medium flex items-center gap-1 mb-0.5">
                  <MapPin className="w-2.5 h-2.5 text-emerald-700" />
                  <span>Địa chỉ nhận hàng:</span>
                </div>
                <div className="font-semibold text-gray-950 text-[11px] pl-3.5 leading-snug break-words">
                  {order.customer?.address || 'Nhận tại vườn / Tự nhận hàng'}
                </div>
              </div>
            </div>

            {/* 4. CHI TIẾT SẢN PHẨM */}
            <div className="py-1.5">
              {/* Header bảng */}
              <div className="grid grid-cols-12 font-bold text-[10px] pb-1 border-b border-gray-300 text-gray-700 uppercase tracking-tight">
                <span className="col-span-6">Sản phẩm / Quy cách</span>
                <span className="col-span-2 text-center">SL</span>
                <span className="col-span-4 text-right">Thành tiền</span>
              </div>

              {/* Danh sách mặt hàng */}
              <div className="divide-y divide-gray-100 py-1">
                {order.items.map((item, index) => (
                  <div key={item.id || index} className="py-1.5 text-[10.5px]">
                    <div className="font-bold text-gray-900 leading-snug">
                      {item.productName}
                    </div>
                    <div className="grid grid-cols-12 text-gray-600 text-[9.5px] items-center mt-0.5">
                      <span className="col-span-6 italic text-gray-500 truncate">
                        {item.packageSpec}
                      </span>
                      <span className="col-span-2 text-center font-bold text-gray-900 bg-gray-100 py-0.5 rounded">
                        x{item.quantity}
                      </span>
                      <span className="col-span-4 text-right font-extrabold text-gray-950">
                        {formatCurrency(item.totalPrice)}
                      </span>
                    </div>
                    <div className="text-[8.5px] text-gray-400 text-right mt-0.5">
                      ({formatCurrency(item.unitPrice)} / đơn vị)
                    </div>
                  </div>
                ))}
              </div>
            </div>

            {/* 5. TỔNG KẾT TÀI CHÍNH */}
            <div className="space-y-1 text-[10.5px] pt-1.5 pb-2 border-t border-b border-dashed border-gray-400">
              <div className="flex justify-between text-gray-700">
                <span>Tổng tiền hàng:</span>
                <span className="font-semibold text-gray-900">{formatCurrency(order.totalItemAmount)}</span>
              </div>

              <div className="flex justify-between text-[11.5px] font-bold text-emerald-950 pt-1 border-t border-gray-200">
                <span>TỔNG ĐƠN HÀNG:</span>
                <span className="text-emerald-900 font-extrabold text-[12.5px]">{formatCurrency(order.totalPayableByCustomer)}</span>
              </div>

              {depositTotal > 0 && (
                <div className="flex justify-between text-gray-600 text-[10px]">
                  <span>- Đã đặt cọc:</span>
                  <span className="font-medium text-gray-800">{formatCurrency(depositTotal)}</span>
                </div>
              )}

              {additionalTotal > 0 && (
                <div className="flex justify-between text-gray-600 text-[10px]">
                  <span>- Đã thanh toán thêm:</span>
                  <span className="font-medium text-gray-800">{formatCurrency(additionalTotal)}</span>
                </div>
              )}

              {totalPaid === 0 && (
                <div className="flex justify-between text-gray-500 text-[9.5px] italic">
                  <span>- Đã thanh toán:</span>
                  <span>0 đ</span>
                </div>
              )}

              <div className="flex justify-between text-[12.5px] font-black text-red-700 pt-1 border-t border-gray-300">
                <span>CÒN PHẢI THANH TOÁN:</span>
                <span className="text-[13px]">{formatCurrency(order.remainingBalance)}</span>
              </div>
            </div>

            {/* 6. THÔNG TIN CHUYỂN KHOẢN & MÃ QR MBBANK */}
            {showBankQr && (
              <div className="my-2 p-2.5 bg-gradient-to-b from-red-50/50 to-slate-50 rounded-lg border border-red-200/90 text-center">
                <div className="font-black text-[10.5px] text-red-900 uppercase tracking-tight flex items-center justify-center gap-1 mb-1">
                  <span>💳 THÔNG TIN CHUYỂN KHOẢN THANH TOÁN</span>
                </div>

                {/* QR Image */}
                <div className="flex justify-center my-1">
                  <div className="p-1 bg-white rounded border border-gray-300 shadow-xs inline-block">
                    <img
                      src="/tayna_mb_qr.jpg"
                      alt="VietQR MBBank TAYNA"
                      className="w-28 h-auto object-contain mx-auto rounded-xs"
                    />
                  </div>
                </div>

                <div className="text-[10px] space-y-0.5 text-gray-800 leading-snug px-0.5 mt-1.5">
                  <div className="flex justify-between">
                    <span className="text-gray-500 font-medium">Ngân hàng:</span>
                    <span className="font-bold text-gray-950">MBBank (Quân Đội)</span>
                  </div>
                  <div className="flex justify-between items-center">
                    <span className="text-gray-500 font-medium">Số tài khoản:</span>
                    <span className="font-black text-emerald-950 font-mono text-[11px] bg-emerald-50 px-1 py-0.5 rounded border border-emerald-200">
                      90907215521
                    </span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-gray-500 font-medium">Chủ tài khoản:</span>
                    <span className="font-bold text-gray-950">HO KINH DOANH TAYNA</span>
                  </div>
                  <div className="flex justify-between pt-1 border-t border-dashed border-gray-300 mt-1">
                    <span className="text-gray-700 font-semibold">Số tiền cần chuyển:</span>
                    <span className="font-black text-rose-700 text-[11px]">
                      {formatCurrency(order.remainingBalance > 0 ? order.remainingBalance : order.totalPayableByCustomer)}
                    </span>
                  </div>
                  <div className="flex justify-between items-center">
                    <span className="text-gray-700 font-semibold">Nội dung CK:</span>
                    <span className="font-black font-mono text-gray-950 bg-amber-100 px-1.5 py-0.5 rounded text-[10px] border border-amber-300">
                      TAYNA {order.orderCode}
                    </span>
                  </div>
                </div>
              </div>
            )}

            {/* 6. GHI CHÚ NẾU CÓ */}
            {order.notes && (
              <div className="my-1.5 text-[9.5px] text-gray-700 bg-amber-50/80 p-1.5 rounded border border-amber-200/60">
                <span className="font-bold text-amber-900">Ghi chú: </span>
                <span className="italic">{order.notes}</span>
              </div>
            )}

            {/* 7. LỜI CẢM ƠN & CHÂN TRANG (GỌN GÀNG, SANG TRỌNG) */}
            <div className="text-center pt-2.5 pb-1">
              <p className="font-bold text-emerald-950 text-[10.5px]">
                🌿 TAYNA XIN CHÂN THÀNH CẢM ƠN!
              </p>
              <p className="text-[9.5px] text-gray-600 italic mt-0.5 leading-snug">
                Kính chúc Quý khách ngon miệng với đặc sản Mãng Cầu Núi Bà Đen!
              </p>
              <div className="text-[8px] text-gray-400 mt-2 font-mono flex items-center justify-center gap-1">
                <span>Xuất phiếu:</span>
                <span>{formatDateTime(new Date().toISOString())}</span>
              </div>
            </div>
          </div>
        </div>

        {/* Thanh công cụ / Action Buttons */}
        <div className="p-3.5 bg-white border-t border-gray-200 flex flex-wrap gap-2 justify-between items-center shrink-0">
          <div className="text-[11px] text-emerald-800 font-medium hidden sm:block">
            ✓ Khổ K80 chuẩn • Đã bỏ thông tin STK • Tự động co giãn theo nội dung
          </div>
          
          <div className="flex items-center gap-2 w-full sm:w-auto justify-end">
            {/* Nút Chụp ảnh & Lưu vào điện thoại */}
            <button
              onClick={handleCaptureImage}
              disabled={isCapturing}
              className="px-3.5 py-2 bg-gradient-to-r from-emerald-600 to-teal-700 text-white hover:from-emerald-700 hover:to-teal-800 rounded-lg text-xs font-bold flex items-center gap-1.5 shadow-sm transition-all active:scale-95 disabled:opacity-50"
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
              className="px-3 py-2 bg-blue-50 text-blue-700 hover:bg-blue-100 border border-blue-200 rounded-lg text-xs font-semibold flex items-center gap-1.5 transition-colors"
              title="Sao chép nội dung văn bản gửi khách qua Zalo"
            >
              {copied ? <Check className="w-4 h-4 text-emerald-600" /> : <Share2 className="w-4 h-4" />}
              <span className="hidden sm:inline">{copied ? 'Đã chép' : 'Gửi Zalo'}</span>
            </button>


            {/* Nút In K80 */}
            <button
              onClick={handlePrint}
              className="px-3.5 py-2 bg-gray-800 text-white hover:bg-gray-900 rounded-lg text-xs font-semibold flex items-center gap-1.5 shadow-sm transition-colors"
              title="In ra máy in nhiệt K80"
            >
              <Printer className="w-4 h-4" />
              <span>In Bill</span>
            </button>

            {/* Nút Đóng */}
            <button
              onClick={onClose}
              className="px-3 py-2 bg-gray-100 text-gray-700 hover:bg-gray-200 rounded-lg text-xs font-semibold transition-colors"
            >
              Đóng
            </button>
          </div>
        </div>
      </div>

      {/* MODAL XEM TRƯỚC ẢNH VỪA CHỤP (CHO ĐIỆN THOẠI CHẠM GIỮ LƯU ẢNH DỄ DÀNG) */}
      {capturedImageUrl && (
        <div className="fixed inset-0 z-60 flex items-center justify-center bg-black/80 backdrop-blur-md p-4 overflow-y-auto animate-fade-in">
          <div className="relative bg-white rounded-2xl max-w-sm w-full p-4 flex flex-col items-center gap-3 shadow-2xl border border-gray-100">
            <button
              onClick={() => setCapturedImageUrl(null)}
              className="absolute top-3 right-3 p-1.5 rounded-full bg-gray-100 hover:bg-gray-200 text-gray-700 transition-colors"
            >
              <X className="w-5 h-5" />
            </button>

            <div className="flex items-center gap-2 text-emerald-800 font-bold text-sm">
              <Camera className="w-4 h-4" />
              <span>Ảnh Đơn Hàng Đã Sẵn Sàng</span>
            </div>

            <p className="text-[11px] text-gray-500 text-center">
              💡 <strong>Trên điện thoại:</strong> Chạm giữ vào ảnh bên dưới rồi chọn <em>"Lưu hình ảnh"</em> hoặc <em>"Chia sẻ"</em>.
            </p>

            {/* Ảnh xem trước chất lượng cao */}
            <div className="max-h-[60vh] overflow-y-auto border border-gray-200 rounded-lg shadow-inner p-1 bg-gray-50">
              <img
                src={capturedImageUrl}
                alt={`Bill ${order.orderCode}`}
                className="w-full h-auto rounded"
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
