'use client';

import React, { useState } from 'react';
import { Order, PaymentTransaction, SystemSettings } from '@/types';
import { processBankReceiptOCR, BankTransferOCRResult } from '@/lib/ocr';
import { formatCurrency } from '@/lib/utils';
import { Upload, Sparkles, Check, AlertTriangle, X, Image as ImageIcon, CreditCard } from 'lucide-react';

interface BankReceiptOcrModalProps {
  order: Order | null;
  settings: SystemSettings;
  isOpen: boolean;
  onClose: () => void;
  onConfirmPayment: (payment: PaymentTransaction) => void;
}

export const BankReceiptOcrModal: React.FC<BankReceiptOcrModalProps> = ({
  order,
  settings,
  isOpen,
  onClose,
  onConfirmPayment,
}) => {
  const [imagePreview, setImagePreview] = useState<string | null>(null);
  const [isProcessing, setIsProcessing] = useState(false);
  const [ocrResult, setOcrResult] = useState<BankTransferOCRResult | null>(null);

  // Form fields do người dùng kiểm tra và xác nhận
  const [amount, setAmount] = useState<number>(0);
  const [payerName, setPayerName] = useState<string>('');
  const [transactionCode, setTransactionCode] = useState<string>('');
  const [content, setContent] = useState<string>('');
  const [bankName, setBankName] = useState<string>('Vietcombank');
  const [isDeposit, setIsDeposit] = useState<boolean>(true);
  const [note, setNote] = useState<string>('');

  if (!isOpen || !order) return null;

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      const reader = new FileReader();
      reader.onload = async (event) => {
        const base64 = event.target?.result as string;
        setImagePreview(base64);
        setIsProcessing(true);

        try {
          const res = await processBankReceiptOCR(base64, settings.geminiApiKey || settings.openAiApiKey);
          setOcrResult(res);
          setAmount(res.amount || (order.remainingBalance > 0 ? order.remainingBalance : 500000));
          setPayerName(res.payerName || order.customer.name.toUpperCase());
          setTransactionCode(res.transactionCode || 'VCB' + Math.floor(1000000 + Math.random() * 9000000));
          setContent(res.content || `${order.orderCode} ${order.customer.name}`);
          setBankName(res.bankName || 'Vietcombank');
          // Nếu đơn đã có cọc rồi thì mặc định là thanh toán đợt sau
          setIsDeposit(order.totalPaid === 0);
        } catch (err) {
          console.error('OCR processing error', err);
        } finally {
          setIsProcessing(false);
        }
      };
      reader.readAsDataURL(file);
    }
  };

  const handleUseDemoReceipt = () => {
    // Dữ liệu ảnh mẫu chuyển khoản Vietcombank đẹp mắt
    const demoUrl = 'https://images.unsplash.com/photo-1559526324-4b87b5e36e44?w=500&auto=format&fit=crop&q=60';
    setImagePreview(demoUrl);
    setIsProcessing(true);
    setTimeout(() => {
      setIsProcessing(false);
      const res: BankTransferOCRResult = {
        payerName: order.customer.name.toUpperCase(),
        amount: order.remainingBalance > 0 ? order.remainingBalance : 1000000,
        dateTime: new Date().toISOString(),
        content: `${order.orderCode} ${order.customer.name} DAT COC`,
        transactionCode: 'VCB' + Math.floor(10000000 + Math.random() * 90000000),
        bankName: 'Vietcombank',
        confidence: 0.95,
        needsReview: true,
        warnings: ['Vui lòng kiểm tra lại số tiền trước khi ghi nhận'],
      };
      setOcrResult(res);
      setAmount(res.amount || 1000000);
      setPayerName(res.payerName || '');
      setTransactionCode(res.transactionCode || '');
      setContent(res.content || '');
      setBankName(res.bankName || 'Vietcombank');
      setIsDeposit(order.totalPaid === 0);
    }, 1000);
  };

  const handleSavePayment = () => {
    if (amount <= 0) {
      alert('Vui lòng nhập số tiền hợp lệ (> 0 đ)');
      return;
    }

    const newPayment: PaymentTransaction = {
      id: 'pay-' + Date.now(),
      orderId: order.id,
      date: new Date().toISOString(),
      amount: Number(amount),
      paymentMethod: 'bank_transfer',
      content,
      transactionCode,
      payerName,
      bankName,
      receiptImageUrl: imagePreview || undefined,
      verified: true,
      note,
      isDeposit,
    };

    onConfirmPayment(newPayment);
    onClose();
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/65 backdrop-blur-sm p-2 sm:p-4 overflow-y-auto">
      <div className="bg-white rounded-xl sm:rounded-2xl shadow-2xl max-w-2xl w-full max-h-[96vh] sm:max-h-[92vh] flex flex-col border border-emerald-100 overflow-hidden">
        {/* Header */}
        <div className="flex items-center justify-between px-4 sm:px-6 py-3 sm:py-4 bg-gradient-to-r from-emerald-800 to-emerald-950 text-white shrink-0">
          <div className="flex items-center gap-2">
            <Sparkles className="w-4 h-4 sm:w-5 sm:h-5 text-amber-300" />
            <h3 className="font-bold text-sm sm:text-base">Duyệt Ảnh Chuyển Khoản & Cọc</h3>
          </div>
          <button onClick={onClose} className="p-1 rounded-full hover:bg-white/20 transition-colors">
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="p-3.5 sm:p-6 overflow-y-auto space-y-4 sm:space-y-6">
          {/* Thông tin đơn hiện tại */}
          <div className="bg-emerald-50/70 p-3 rounded-xl border border-emerald-100 flex flex-wrap justify-between items-center text-xs">
            <div>
              <span className="font-semibold text-emerald-950">Mã đơn: </span>
              <span className="font-bold text-emerald-800">{order.orderCode}</span>
              <span className="mx-2 text-gray-300">|</span>
              <span className="font-semibold text-emerald-950">Khách: </span>
              <span>{order.customer.name} ({order.customer.phone})</span>
            </div>
            <div className="mt-1 sm:mt-0">
              <span className="text-gray-600">Còn phải thu: </span>
              <span className="font-bold text-red-600 text-sm">{formatCurrency(order.remainingBalance)}</span>
            </div>
          </div>

          {/* Khu vực upload ảnh hoặc chọn ảnh mẫu */}
          {!imagePreview ? (
            <div className="border-2 border-dashed border-gray-300 hover:border-emerald-500 rounded-2xl p-6 text-center transition-all bg-gray-50/50">
              <input
                type="file"
                id="receipt-file"
                accept="image/*"
                onChange={handleFileChange}
                className="hidden"
              />
              <label htmlFor="receipt-file" className="cursor-pointer flex flex-col items-center">
                <div className="w-14 h-14 rounded-full bg-emerald-100 text-emerald-700 flex items-center justify-center mb-3">
                  <Upload className="w-6 h-6" />
                </div>
                <p className="text-sm font-semibold text-gray-800">
                  Tải ảnh chụp chuyển khoản ngân hàng
                </p>
                <p className="text-xs text-gray-500 mt-1">
                  Hỗ trợ PNG, JPG, JPEG (Vietcombank, MBBank, Techcombank, VPBank,...)
                </p>
                <div className="mt-3 px-4 py-2 bg-emerald-700 text-white text-xs font-medium rounded-lg hover:bg-emerald-800 transition-colors">
                  Chọn ảnh từ máy
                </div>
              </label>

              <div className="mt-4 pt-4 border-t border-gray-200">
                <button
                  type="button"
                  onClick={handleUseDemoReceipt}
                  className="text-xs text-emerald-700 hover:text-emerald-800 underline font-medium"
                >
                  Hoặc sử dụng ảnh biên lai mẫu để thử nghiệm nhanh AI OCR
                </button>
              </div>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4 items-start">
              {/* Cột ảnh xem trước */}
              <div className="border border-gray-200 rounded-xl p-2 bg-gray-50">
                <div className="flex items-center justify-between pb-2 mb-2 border-b border-gray-200 text-xs font-semibold text-gray-700">
                  <span className="flex items-center gap-1">
                    <ImageIcon className="w-3.5 h-3.5 text-emerald-600" /> Ảnh chứng từ
                  </span>
                  <label htmlFor="receipt-file-change" className="text-emerald-700 hover:underline cursor-pointer">
                    Đổi ảnh khác
                  </label>
                  <input
                    type="file"
                    id="receipt-file-change"
                    accept="image/*"
                    onChange={handleFileChange}
                    className="hidden"
                  />
                </div>
                <div className="max-h-64 overflow-hidden rounded-lg flex items-center justify-center bg-black/5">
                  <img
                    src={imagePreview}
                    alt="Biên lai chuyển khoản"
                    className="max-h-64 object-contain rounded-lg"
                  />
                </div>
                {isProcessing && (
                  <div className="mt-2 text-center py-2 text-xs text-emerald-700 font-semibold animate-pulse flex items-center justify-center gap-1.5">
                    <Sparkles className="w-4 h-4 animate-spin" /> AI đang trích xuất dữ liệu hóa đơn...
                  </div>
                )}
              </div>

              {/* Cột Form xác nhận từ AI */}
              <div className="space-y-3">
                <div className="bg-amber-50 border border-amber-200 rounded-xl p-2.5 text-[11px] text-amber-900 flex items-start gap-2">
                  <AlertTriangle className="w-4 h-4 text-amber-600 shrink-0 mt-0.5" />
                  <div>
                    <span className="font-semibold">AI chỉ đề xuất dữ liệu. </span>
                    Người dùng vui lòng rà soát lại số tiền và mã giao dịch trước khi xác nhận.
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-gray-700 mb-1">
                    Số tiền thanh toán (VNĐ) <span className="text-red-500">*</span>
                  </label>
                  <input
                    type="number"
                    value={amount}
                    onChange={(e) => setAmount(Number(e.target.value))}
                    className="w-full px-3 py-2 border border-gray-300 rounded-lg text-sm font-bold text-emerald-800 focus:ring-2 focus:ring-emerald-500 focus:outline-none"
                    placeholder="Nhập số tiền..."
                  />
                  <p className="text-[11px] text-gray-500 mt-0.5">
                    Bằng chữ: <span className="font-semibold text-emerald-700">{formatCurrency(amount)}</span>
                  </p>
                </div>

                <div className="grid grid-cols-2 gap-2">
                  <div>
                    <label className="block text-xs font-semibold text-gray-700 mb-1">
                      Loại giao dịch
                    </label>
                    <select
                      value={isDeposit ? 'deposit' : 'payment'}
                      onChange={(e) => setIsDeposit(e.target.value === 'deposit')}
                      className="w-full px-3 py-1.5 border border-gray-300 rounded-lg text-xs focus:ring-2 focus:ring-emerald-500 focus:outline-none"
                    >
                      <option value="deposit">Tiền đặt cọc</option>
                      <option value="payment">Thanh toán đợt sau</option>
                    </select>
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-gray-700 mb-1">
                      Ngân hàng
                    </label>
                    <input
                      type="text"
                      value={bankName}
                      onChange={(e) => setBankName(e.target.value)}
                      className="w-full px-3 py-1.5 border border-gray-300 rounded-lg text-xs focus:ring-2 focus:ring-emerald-500"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-2">
                  <div>
                    <label className="block text-xs font-semibold text-gray-700 mb-1">
                      Người chuyển tiền
                    </label>
                    <input
                      type="text"
                      value={payerName}
                      onChange={(e) => setPayerName(e.target.value)}
                      className="w-full px-3 py-1.5 border border-gray-300 rounded-lg text-xs focus:ring-2 focus:ring-emerald-500"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-gray-700 mb-1">
                      Mã giao dịch
                    </label>
                    <input
                      type="text"
                      value={transactionCode}
                      onChange={(e) => setTransactionCode(e.target.value)}
                      className="w-full px-3 py-1.5 border border-gray-300 rounded-lg text-xs focus:ring-2 focus:ring-emerald-500"
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-gray-700 mb-1">
                    Nội dung chuyển khoản
                  </label>
                  <input
                    type="text"
                    value={content}
                    onChange={(e) => setContent(e.target.value)}
                    className="w-full px-3 py-1.5 border border-gray-300 rounded-lg text-xs focus:ring-2 focus:ring-emerald-500"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-gray-700 mb-1">
                    Ghi chú nội bộ
                  </label>
                  <input
                    type="text"
                    value={note}
                    onChange={(e) => setNote(e.target.value)}
                    placeholder="Ghi chú thêm nếu có..."
                    className="w-full px-3 py-1.5 border border-gray-300 rounded-lg text-xs focus:ring-2 focus:ring-emerald-500"
                  />
                </div>
              </div>
            </div>
          )}
        </div>

        {/* Footer */}
        <div className="p-4 bg-gray-50 border-t border-gray-200 flex justify-between items-center">
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-2 border border-gray-300 rounded-xl text-xs font-semibold text-gray-700 hover:bg-gray-100"
          >
            Hủy bỏ
          </button>

          <button
            type="button"
            disabled={!imagePreview || amount <= 0 || isProcessing}
            onClick={handleSavePayment}
            className="px-5 py-2.5 bg-emerald-700 hover:bg-emerald-800 disabled:opacity-50 text-white rounded-xl text-xs font-bold flex items-center gap-2 shadow transition-all"
          >
            <Check className="w-4 h-4" />
            XÁC NHẬN GHI NHẬN THANH TOÁN
          </button>
        </div>
      </div>
    </div>
  );
};
