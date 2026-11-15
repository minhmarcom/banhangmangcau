'use client';

import React, { useState } from 'react';
import { Order, HTXDeliverySlip, SystemSettings } from '@/types';
import { processHTXReceiptOCR, HTXDeliveryOCRResult } from '@/lib/ocr';
import { formatCurrency, formatDate } from '@/lib/utils';
import { Sparkles, ShieldCheck, AlertTriangle, X, Upload, Check, Scale, DollarSign, FileCheck } from 'lucide-react';

interface HTXSlipOcrModalProps {
  order: Order | null;
  settings: SystemSettings;
  isOpen: boolean;
  onClose: () => void;
  onConfirmHTXSlip: (slip: HTXDeliverySlip) => void;
}

export const HTXSlipOcrModal: React.FC<HTXSlipOcrModalProps> = ({
  order,
  settings,
  isOpen,
  onClose,
  onConfirmHTXSlip,
}) => {
  const [imagePreview, setImagePreview] = useState<string | null>(null);
  const [isProcessing, setIsProcessing] = useState(false);
  const [ocrResult, setOcrResult] = useState<HTXDeliveryOCRResult | null>(null);

  // Form Fields để người dùng kiểm tra đối chiếu
  const [slipCode, setSlipCode] = useState<string>('');
  const [supplierName, setSupplierName] = useState<string>('HTX NN Mãng Cầu Thạnh Tân');
  const [deliveryDate, setDeliveryDate] = useState<string>(new Date().toISOString().split('T')[0]);
  const [receiverName, setReceiverName] = useState<string>('');
  const [productName, setProductName] = useState<string>('Mãng Cầu Bà Đen Loại 1');
  const [quantityKg, setQuantityKg] = useState<number>(30);
  const [costPricePerKg, setCostPricePerKg] = useState<number>(60000);
  const [totalCost, setTotalCost] = useState<number>(1800000);
  const [note, setNote] = useState<string>('');

  if (!isOpen || !order) return null;

  // Tính tổng khối lượng dự kiến của đơn hàng để phát hiện sai lệch
  const expectedWeightKg = order.items.reduce((sum, item) => sum + (item.totalWeight || 0), 0);
  const expectedCostTotal = order.items.reduce((sum, item) => sum + (item.totalCostPrice || 0), 0);

  // Tính toán sai lệch
  const weightVariance = quantityKg - expectedWeightKg;
  const costVariance = totalCost - expectedCostTotal;

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      const reader = new FileReader();
      reader.onload = async (event) => {
        const base64 = event.target?.result as string;
        setImagePreview(base64);
        setIsProcessing(true);

        try {
          const res = await processHTXReceiptOCR(base64, settings.geminiApiKey || settings.openAiApiKey);
          setOcrResult(res);
          setSlipCode(res.slipCode || 'HTX-TT-' + Date.now().toString().slice(-6));
          setSupplierName(res.supplierName || 'HTX NN Mãng Cầu Thạnh Tân');
          setDeliveryDate(res.deliveryDate || new Date().toISOString().split('T')[0]);
          setReceiverName(order.customer.name);
          setProductName(res.productName || order.items[0]?.productName || 'Mãng Cầu Loại 1');
          
          const q = res.quantityKg || expectedWeightKg || 30;
          const p = res.costPricePerKg || 60000;
          setQuantityKg(q);
          setCostPricePerKg(p);
          setTotalCost(q * p);
          setNote(res.note || 'Cân thực tế sáng sớm tại HTX Thạnh Tân');
        } catch (err) {
          console.error('OCR HTX error', err);
        } finally {
          setIsProcessing(false);
        }
      };
      reader.readAsDataURL(file);
    }
  };

  const handleUseDemoSlip = () => {
    const demoUrl = 'https://images.unsplash.com/photo-1586528116311-ad8dd3c8310d?w=500&auto=format&fit=crop&q=60';
    setImagePreview(demoUrl);
    setIsProcessing(true);
    setTimeout(() => {
      setIsProcessing(false);
      const todayStr = new Date().toISOString().split('T')[0];
      const q = expectedWeightKg > 0 ? expectedWeightKg : 30;
      const p = 60000;
      setSlipCode('HTX-TT-' + todayStr.replace(/-/g, '') + '-08');
      setSupplierName('HTX NN Mãng Cầu Thạnh Tân');
      setDeliveryDate(todayStr);
      setReceiverName(order.customer.name);
      setProductName(order.items[0]?.productName || 'Mãng Cầu Bà Đen Loại 1');
      setQuantityKg(q);
      setCostPricePerKg(p);
      setTotalCost(q * p);
      setNote('Thu hoạch tại chân núi Bà Đen - Tây Ninh. Độ ngọt đạt chuẩn xuất khẩu.');
    }, 1000);
  };

  const handleQuantityChange = (newQty: number) => {
    setQuantityKg(newQty);
    setTotalCost(newQty * costPricePerKg);
  };

  const handlePriceChange = (newPrice: number) => {
    setCostPricePerKg(newPrice);
    setTotalCost(quantityKg * newPrice);
  };

  const handleSaveSlip = () => {
    let varianceMsg = '';
    if (weightVariance !== 0) {
      varianceMsg += `Lệch khối lượng: ${weightVariance > 0 ? '+' : ''}${weightVariance}kg so với đơn. `;
    }
    if (costVariance !== 0) {
      varianceMsg += `Lệch giá vốn: ${costVariance > 0 ? '+' : ''}${formatCurrency(costVariance)}.`;
    }

    const newSlip: HTXDeliverySlip = {
      id: 'htx-' + Date.now(),
      orderId: order.id,
      slipCode,
      supplierName,
      deliveryDate,
      receiverName: receiverName || order.customer.name,
      productName,
      quantityKg,
      costPricePerKg,
      totalCost,
      slipImageUrl: imagePreview || undefined,
      verified: true,
      note,
      varianceNote: varianceMsg || undefined,
    };

    onConfirmHTXSlip(newSlip);
    onClose();
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/65 backdrop-blur-sm p-2 sm:p-4 overflow-y-auto">
      <div className="bg-white rounded-xl sm:rounded-2xl shadow-2xl max-w-3xl w-full max-h-[96vh] sm:max-h-[92vh] flex flex-col border border-emerald-100 overflow-hidden">
        {/* Header với cảnh báo nội bộ */}
        <div className="flex items-center justify-between px-4 sm:px-6 py-3 sm:py-4 bg-gradient-to-r from-teal-900 to-emerald-950 text-white shrink-0">
          <div className="flex items-center gap-2">
            <ShieldCheck className="w-4 h-4 sm:w-5 sm:h-5 text-emerald-400" />
            <div>
              <h3 className="font-bold text-sm sm:text-base flex items-center gap-1.5">
                Phiếu Giao HTX & Giá Vốn
                <span className="text-[9px] bg-red-500 uppercase font-mono px-1.5 py-0.2 rounded text-white font-bold">
                  Nội Bộ
                </span>
              </h3>
              <p className="text-[10px] text-emerald-300 hidden sm:block">
                Tuyệt đối không hiển thị nhà cung cấp và giá vốn cho khách hàng
              </p>
            </div>
          </div>
          <button onClick={onClose} className="p-1 rounded-full hover:bg-white/20 transition-colors">
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="p-6 overflow-y-auto space-y-5">
          {/* Đối chiếu nhanh với đơn hàng */}
          <div className="bg-emerald-50/60 p-3.5 rounded-xl border border-emerald-200 grid grid-cols-2 sm:grid-cols-4 gap-3 text-xs">
            <div>
              <span className="text-gray-500 block">Mã đơn TAYNA:</span>
              <span className="font-bold text-emerald-900 text-sm">{order.orderCode}</span>
            </div>
            <div>
              <span className="text-gray-500 block">Khách hàng nhận:</span>
              <span className="font-semibold text-gray-800">{order.customer.name}</span>
            </div>
            <div>
              <span className="text-gray-500 block">K.Lượng dự kiến:</span>
              <span className="font-bold text-indigo-700 text-sm">{expectedWeightKg} kg / hộp</span>
            </div>
            <div>
              <span className="text-gray-500 block">Tiền bán khách trả:</span>
              <span className="font-bold text-emerald-700 text-sm">{formatCurrency(order.totalItemAmount)}</span>
            </div>
          </div>

          {!imagePreview ? (
            <div className="border-2 border-dashed border-gray-300 hover:border-emerald-500 rounded-2xl p-6 text-center transition-all bg-gray-50/50">
              <input
                type="file"
                id="htx-slip-file"
                accept="image/*,.pdf"
                onChange={handleFileChange}
                className="hidden"
              />
              <label htmlFor="htx-slip-file" className="cursor-pointer flex flex-col items-center">
                <div className="w-14 h-14 rounded-full bg-teal-100 text-teal-800 flex items-center justify-center mb-3">
                  <Upload className="w-6 h-6" />
                </div>
                <p className="text-sm font-semibold text-gray-800">
                  Tải ảnh / PDF phiếu giao hàng từ Nhà Cung Cấp HTX
                </p>
                <p className="text-xs text-gray-500 mt-1">
                  HTX NN Mãng Cầu Thạnh Tân, HTX Tây Ninh,...
                </p>
                <div className="mt-3 px-4 py-2 bg-teal-800 text-white text-xs font-medium rounded-lg hover:bg-teal-900 transition-colors">
                  Tải lên phiếu giao hàng
                </div>
              </label>

              <div className="mt-4 pt-4 border-t border-gray-200">
                <button
                  type="button"
                  onClick={handleUseDemoSlip}
                  className="text-xs text-teal-700 hover:text-teal-800 underline font-medium"
                >
                  Hoặc sử dụng phiếu HTX Thạnh Tân mẫu để kiểm thử tính toán lợi nhuận
                </button>
              </div>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-5 items-start">
              {/* Cột ảnh xem trước */}
              <div className="border border-gray-200 rounded-xl p-2.5 bg-gray-50">
                <div className="flex items-center justify-between pb-2 mb-2 border-b border-gray-200 text-xs font-semibold text-gray-700">
                  <span>Phiếu giao hàng HTX</span>
                  <label htmlFor="htx-file-change" className="text-teal-700 hover:underline cursor-pointer">
                    Đổi phiếu khác
                  </label>
                  <input
                    type="file"
                    id="htx-file-change"
                    accept="image/*"
                    onChange={handleFileChange}
                    className="hidden"
                  />
                </div>
                <div className="max-h-72 overflow-hidden rounded-lg flex items-center justify-center bg-black/5">
                  <img
                    src={imagePreview}
                    alt="Phiếu giao hàng HTX"
                    className="max-h-72 object-contain rounded-lg"
                  />
                </div>
                {isProcessing && (
                  <div className="mt-2 text-center py-2 text-xs text-teal-800 font-semibold animate-pulse flex items-center justify-center gap-1.5">
                    <Sparkles className="w-4 h-4 animate-spin text-amber-500" /> AI đang trích xuất bảng kê hàng và giá vốn HTX...
                  </div>
                )}
              </div>

              {/* Form rà soát & đối chiếu sai lệch */}
              <div className="space-y-3">
                {/* Cảnh báo đối chiếu sai lệch số lượng / đơn giá */}
                {weightVariance !== 0 && (
                  <div className="bg-amber-50 border border-amber-300 rounded-xl p-2.5 text-xs text-amber-900 flex items-start gap-2">
                    <AlertTriangle className="w-4 h-4 text-amber-600 shrink-0 mt-0.5" />
                    <div>
                      <span className="font-bold">Phát hiện chênh lệch khối lượng: </span>
                      Phiếu HTX ({quantityKg}kg) lệch {weightVariance > 0 ? `+${weightVariance}kg` : `${weightVariance}kg`} so với đơn đặt ({expectedWeightKg}kg).
                    </div>
                  </div>
                )}

                <div className="grid grid-cols-2 gap-2">
                  <div>
                    <label className="block text-xs font-semibold text-gray-700 mb-1">
                      Số phiếu HTX
                    </label>
                    <input
                      type="text"
                      value={slipCode}
                      onChange={(e) => setSlipCode(e.target.value)}
                      className="w-full px-3 py-1.5 border border-gray-300 rounded-lg text-xs font-mono"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-gray-700 mb-1">
                      Ngày giao hàng
                    </label>
                    <input
                      type="date"
                      value={deliveryDate}
                      onChange={(e) => setDeliveryDate(e.target.value)}
                      className="w-full px-3 py-1.5 border border-gray-300 rounded-lg text-xs"
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-gray-700 mb-1">
                    Nhà cung cấp HTX
                  </label>
                  <input
                    type="text"
                    value={supplierName}
                    onChange={(e) => setSupplierName(e.target.value)}
                    className="w-full px-3 py-1.5 border border-gray-300 rounded-lg text-xs font-medium text-emerald-950"
                  />
                </div>

                <div className="grid grid-cols-2 gap-2">
                  <div>
                    <label className="block text-xs font-semibold text-gray-700 mb-1">
                      Sản phẩm nhập
                    </label>
                    <input
                      type="text"
                      value={productName}
                      onChange={(e) => setProductName(e.target.value)}
                      className="w-full px-3 py-1.5 border border-gray-300 rounded-lg text-xs"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-gray-700 mb-1">
                      Người nhận hàng
                    </label>
                    <input
                      type="text"
                      value={receiverName}
                      onChange={(e) => setReceiverName(e.target.value)}
                      className="w-full px-3 py-1.5 border border-gray-300 rounded-lg text-xs"
                    />
                  </div>
                </div>

                {/* Nhập số lượng và đơn giá thực tế */}
                <div className="grid grid-cols-2 gap-2 bg-gray-50 p-2.5 rounded-xl border border-gray-200">
                  <div>
                    <label className="block text-xs font-bold text-gray-800 mb-1 flex items-center gap-1">
                      <Scale className="w-3.5 h-3.5 text-teal-700" /> Số lượng thực tế (kg)
                    </label>
                    <input
                      type="number"
                      value={quantityKg}
                      onChange={(e) => handleQuantityChange(Number(e.target.value))}
                      className="w-full px-3 py-1.5 border border-gray-300 rounded-lg text-xs font-bold text-teal-900"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-bold text-gray-800 mb-1 flex items-center gap-1">
                      <DollarSign className="w-3.5 h-3.5 text-emerald-700" /> Đơn giá nhập (VNĐ/kg)
                    </label>
                    <input
                      type="number"
                      step="1000"
                      value={costPricePerKg}
                      onChange={(e) => handlePriceChange(Number(e.target.value))}
                      className="w-full px-3 py-1.5 border border-gray-300 rounded-lg text-xs font-bold text-emerald-900"
                    />
                  </div>
                </div>

                {/* Hiển thị tổng tiền vốn nhập */}
                <div className="bg-emerald-950 text-white p-3 rounded-xl flex justify-between items-center">
                  <div>
                    <span className="text-xs text-emerald-300 block">TỔNG TIỀN VỐN NHẬP (GIÁ VỐN):</span>
                    <span className="text-xs text-gray-300">
                      {quantityKg} kg x {formatCurrency(costPricePerKg)}
                    </span>
                  </div>
                  <div className="text-lg font-bold text-emerald-400">
                    {formatCurrency(totalCost)}
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-gray-700 mb-1">
                    Ghi chú phiếu HTX
                  </label>
                  <input
                    type="text"
                    value={note}
                    onChange={(e) => setNote(e.target.value)}
                    placeholder="Ghi chú về chất lượng hoặc nhà vườn..."
                    className="w-full px-3 py-1.5 border border-gray-300 rounded-lg text-xs"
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
            disabled={!imagePreview || totalCost <= 0 || isProcessing}
            onClick={handleSaveSlip}
            className="px-5 py-2.5 bg-teal-800 hover:bg-teal-900 disabled:opacity-50 text-white rounded-xl text-xs font-bold flex items-center gap-2 shadow transition-all"
          >
            <FileCheck className="w-4 h-4 text-emerald-400" />
            XÁC NHẬN GIÁ NHẬP & GẮN VÀO ĐƠN
          </button>
        </div>
      </div>
    </div>
  );
};
