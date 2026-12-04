import * as XLSX from 'xlsx';
import { Order } from '@/types';
import { formatDate, formatCurrency } from './utils';

// =====================================================================
// 1. XUẤT BẢNG KÊ VẬN CHUYỂN / CHÀNH XE / SHIPPER CHO TOÀN BỘ ĐƠN HÀNG
// =====================================================================
export function exportShippingManifestExcel(
  orders: Order[],
  fileName = `TAYNA-Danh-Sach-Giao-Van-${new Date().toISOString().split('T')[0]}.xlsx`
) {
  const wb = XLSX.utils.book_new();

  const manifestData = orders.map((o, idx) => {
    const totalPackages = o.items.reduce((sum, item) => sum + (item.quantity || 0), 0);
    const totalWeightKg = o.items.reduce((sum, item) => sum + (item.totalWeight || 0), 0);
    const productSummary = o.items
      .map(i => `${i.productName} (${i.packageSpec}) x${i.quantity}`)
      .join(' | ');

    return {
      'STT': idx + 1,
      'Mã Đơn TAYNA': o.orderCode,
      'Ngày Đặt': formatDate(o.createdAt),
      'Ngày Hẹn Giao': formatDate(o.expectedDeliveryDate),
      'Người Nhận (Khách Hàng)': o.customer?.name || '',
      'Số Điện Thoại': o.customer?.phone || '',
      'Địa Chỉ Nhận Hàng': o.customer?.address || 'Tại vườn / Tự nhận',
      'Đơn Vị Vận Chuyển': o.shipping?.carrierName || 'Chành Xe Tô Châu / FUTA Express',
      'Mã Vận Đơn': o.shipping?.trackingCode || '',
      'Hàng Hóa Giao': productSummary,
      'Tổng Số Kiện (Thùng/Hộp)': totalPackages,
      'Tổng Khối Lượng (Kg)': totalWeightKg > 0 ? totalWeightKg : '-',
      'Bên Chịu Phí Cước': o.shipping?.payer === 'customer' ? 'Khách trả ship' : 'TAYNA hỗ trợ cước',
      'Phí Ship Khách Trả (VNĐ)': o.shipping?.hasShipping && o.shipping?.payer === 'customer' ? (o.shipping.customerShippingFee || 0) : 0,
      'Tổng Tiền Đơn Hàng (VNĐ)': o.totalPayableByCustomer,
      'Đã Thanh Toán/Cọc (VNĐ)': o.totalPaid,
      'TIỀN THU HỘ COD / CÒN NỢ (VNĐ)': o.remainingBalance,
      'Trạng Thái Đơn': getStatusLabel(o.status),
      'Trạng Thái Thanh Toán': getPaymentLabel(o.paymentStatus),
      'Ghi Chú Giao Hàng Cho Tài Xế': o.notes || o.shipping?.note || '',
    };
  });

  const ws = XLSX.utils.json_to_sheet(manifestData);

  ws['!cols'] = [
    { wch: 5 },  // STT
    { wch: 18 }, // Mã đơn
    { wch: 12 }, // Ngày đặt
    { wch: 12 }, // Ngày giao
    { wch: 22 }, // Khách hàng
    { wch: 14 }, // SĐT
    { wch: 35 }, // Địa chỉ
    { wch: 28 }, // Đơn vị VC
    { wch: 15 }, // Mã vận đơn
    { wch: 40 }, // Hàng hóa
    { wch: 12 }, // Số kiện
    { wch: 12 }, // Trọng lượng
    { wch: 16 }, // Bên trả ship
    { wch: 16 }, // Phí ship
    { wch: 18 }, // Tổng tiền
    { wch: 16 }, // Đã thanh toán
    { wch: 22 }, // COD CÒN NỢ
    { wch: 16 }, // Trạng thái đơn
    { wch: 18 }, // Trạng thái thanh toán
    { wch: 30 }, // Ghi chú
  ];

  XLSX.utils.book_append_sheet(wb, ws, 'Danh Sách Giao Vận');
  XLSX.writeFile(wb, fileName);
}

// =====================================================================
// 2. XUẤT PHIẾU ĐIỀU PHỐI VẬN CHUYỂN CHO RIÊNG 1 ĐƠN HÀNG CỤ THỂ
// =====================================================================
export function exportSingleOrderShippingExcel(
  order: Order,
  fileName?: string
) {
  const wb = XLSX.utils.book_new();
  const actualFileName = fileName || `TAYNA-PhieuGiaoVan-${order.orderCode}-${(order.customer?.name || '').replace(/[^a-zA-Z0-9]/g, '_')}.xlsx`;

  const shippingInfo = [
    { 'Thuộc Tính': 'MÃ ĐƠN HÀNG', 'Thông Tin Chi Tiết': order.orderCode },
    { 'Thuộc Tính': 'NGÀY ĐẶT HÀNG', 'Thông Tin Chi Tiết': formatDate(order.createdAt) },
    { 'Thuộc Tính': 'NGÀY HẸN GIAO', 'Thông Tin Chi Tiết': formatDate(order.expectedDeliveryDate) },
    { 'Thuộc Tính': 'NGƯỜI NHẬN (KHÁCH HÀNG)', 'Thông Tin Chi Tiết': order.customer?.name || '' },
    { 'Thuộc Tính': 'SỐ ĐIỆN THOẠI KHÁCH', 'Thông Tin Chi Tiết': order.customer?.phone || '' },
    { 'Thuộc Tính': 'ĐỊA CHỈ NHẬN HÀNG', 'Thông Tin Chi Tiết': order.customer?.address || 'Tại vườn / Tự lấy' },
    { 'Thuộc Tính': 'ĐƠN VỊ VẬN CHUYỂN', 'Thông Tin Chi Tiết': order.shipping?.carrierName || 'Chành Xe Tô Châu / FUTA Express' },
    { 'Thuộc Tính': 'MÃ VẬN ĐƠN / SỐ XE', 'Thông Tin Chi Tiết': order.shipping?.trackingCode || 'Chưa cập nhật' },
    { 'Thuộc Tính': 'BÊN THANH TOÁN CƯỚC', 'Thông Tin Chi Tiết': order.shipping?.payer === 'customer' ? 'Khách trả cước' : 'TAYNA hỗ trợ phí ship' },
    { 'Thuộc Tính': 'CƯỚC PHÍ SHIP BÁO KHÁCH', 'Thông Tin Chi Tiết': formatCurrency(order.shipping?.customerShippingFee || 0) },
    { 'Thuộc Tính': 'TỔNG TIỀN ĐƠN HÀNG', 'Thông Tin Chi Tiết': formatCurrency(order.totalPayableByCustomer) },
    { 'Thuộc Tính': 'ĐÃ THANH TOÁN / ĐẶT CỌC', 'Thông Tin Chi Tiết': formatCurrency(order.totalPaid) },
    { 'Thuộc Tính': 'TIỀN THU HỘ (COD / CÒN NỢ)', 'Thông Tin Chi Tiết': formatCurrency(order.remainingBalance) },
    { 'Thuộc Tính': 'TRẠNG THÁI GIAO HÀNG', 'Thông Tin Chi Tiết': getStatusLabel(order.status) },
    { 'Thuộc Tính': 'GHI CHÚ DẶN TÀI XẾ / CHÀNH XE', 'Thông Tin Chi Tiết': order.notes || order.shipping?.note || 'Hàng trái cây tươi, nhẹ tay, giao đúng hẹn.' },
  ];

  const wsInfo = XLSX.utils.json_to_sheet(shippingInfo);
  wsInfo['!cols'] = [{ wch: 30 }, { wch: 50 }];
  XLSX.utils.book_append_sheet(wb, wsInfo, 'Thông Tin Giao Hàng');

  const itemsData = order.items.map((item, idx) => ({
    'STT': idx + 1,
    'Tên Hàng Hóa': item.productName,
    'Quy Cách Đóng Gói': item.packageSpec,
    'Số Lượng Kiện': item.quantity,
    'Trọng Lượng (Kg/Đơn vị)': item.weightPerUnit,
    'Tổng Trọng Lượng (Kg)': item.totalWeight,
    'Đơn Giá (VNĐ)': item.unitPrice,
    'Thành Tiền (VNĐ)': item.totalPrice,
  }));

  const wsItems = XLSX.utils.json_to_sheet(itemsData);
  wsItems['!cols'] = [
    { wch: 6 },
    { wch: 25 },
    { wch: 20 },
    { wch: 14 },
    { wch: 18 },
    { wch: 18 },
    { wch: 15 },
    { wch: 18 },
  ];
  XLSX.utils.book_append_sheet(wb, wsItems, 'Chi Tiết Kiện Hàng');

  XLSX.writeFile(wb, actualFileName);
}

// =====================================================================
// 3. XUẤT TỔNG SỐ ĐƠN HÀNG CHUẨN ĐA THIẾT BỊ (MASTER EXPORT)
// =====================================================================
export interface MasterExportOptions {
  fileName?: string;
  templateType?: 'full' | 'manifest' | 'accounting' | 'items';
  title?: string;
}

export function exportOrdersMasterExcel(orders: Order[], options?: MasterExportOptions) {
  const wb = XLSX.utils.book_new();
  const dateStr = new Date().toISOString().split('T')[0];
  const templateType = options?.templateType || 'full';
  const defaultFileName = `TAYNA_TONG_HOP_DON_HANG_${dateStr}.xlsx`;
  const fileName = options?.fileName || defaultFileName;

  // 1. TÍNH TOÁN THỐNG KÊ TỔNG QUAN
  const totalOrdersCount = orders.length;
  const totalItemAmountAll = orders.reduce((s, o) => s + (o.totalItemAmount || 0), 0);
  const totalPayableAll = orders.reduce((s, o) => s + (o.totalPayableByCustomer || 0), 0);
  const totalPaidAll = orders.reduce((s, o) => s + (o.totalPaid || 0), 0);
  const totalDepositAll = orders.reduce((s, o) => {
    const isDeliveredOrClosed =
      o.status === 'delivered' ||
      o.status === 'fully_paid' ||
      o.status === 'cancelled' ||
      o.status === 'deleted' ||
      o.paymentStatus === 'refunded';
    return s + (isDeliveredOrClosed ? 0 : (o.totalDeposit || 0));
  }, 0);
  const totalDebtAll = orders.reduce((s, o) => s + (o.remainingBalance || 0), 0);
  const totalPackagesAll = orders.reduce((s, o) => s + o.items.reduce((si, i) => si + (i.quantity || 0), 0), 0);
  const totalWeightKgAll = orders.reduce((s, o) => s + o.items.reduce((si, i) => si + (i.totalWeight || 0), 0), 0);

  // SHEET 1: TỔNG QUAN THỐNG KÊ
  const totalCostAll = orders.reduce((s, o) => s + (o.totalCostAmount || 0), 0);
  const totalNetProfitAll = orders.reduce((s, o) => s + (o.netProfit || 0), 0);

  const summaryData = [
    { 'CHỈ SỐ TỔNG HỢP': 'TÊN HỆ THỐNG', 'GIÁ TRỊ THỰC TẾ': 'TAYNA – MÃNG CẦU BÀ ĐEN TÂY NINH' },
    { 'CHỈ SỐ TỔNG HỢP': 'NGÀY XUẤT BÁO CÁO', 'GIÁ TRỊ THỰC TẾ': formatDate(new Date().toISOString()) },
    { 'CHỈ SỐ TỔNG HỢP': 'TỔNG SỐ ĐƠN HÀNG XUẤT', 'GIÁ TRỊ THỰC TẾ': `${totalOrdersCount} ĐƠN` },
    { 'CHỈ SỐ TỔNG HỢP': 'TỔNG SỐ KIỆN HÀNG (THÙNG/HỘP)', 'GIÁ TRỊ THỰC TẾ': `${totalPackagesAll} KIỆN` },
    { 'CHỈ SỐ TỔNG HỢP': 'TỔNG KHỐI LƯỢNG MÃNG CẦU (KG)', 'GIÁ TRỊ THỰC TẾ': `${totalWeightKgAll} KG` },
    { 'CHỈ SỐ TỔNG HỢP': 'TỔNG DOANH THU (VNĐ)', 'GIÁ TRỊ THỰC TẾ': totalItemAmountAll },
    { 'CHỈ SỐ TỔNG HỢP': 'TỔNG GIÁ VỐN HTX (VNĐ)', 'GIÁ TRỊ THỰC TẾ': totalCostAll },
    { 'CHỈ SỐ TỔNG HỢP': 'TỔNG LỢI NHUẬN (VNĐ)', 'GIÁ TRỊ THỰC TẾ': totalNetProfitAll },
    { 'CHỈ SỐ TỔNG HỢP': 'TỔNG TIỀN ĐÃ THỰC THU (VNĐ)', 'GIÁ TRỊ THỰC TẾ': totalPaidAll },
    { 'CHỈ SỐ TỔNG HỢP': 'TỔNG TIỀN CỌC ĐANG GIỮ HÀNG (VNĐ)', 'GIÁ TRỊ THỰC TẾ': totalDepositAll },
    { 'CHỈ SỐ TỔNG HỢP': 'TỔNG CÔNG NỢ CÒN PHẢI THU (VNĐ)', 'GIÁ TRỊ THỰC TẾ': totalDebtAll },
  ];
  const wsSummary = XLSX.utils.json_to_sheet(summaryData);
  wsSummary['!cols'] = [{ wch: 35 }, { wch: 35 }];
  XLSX.utils.book_append_sheet(wb, wsSummary, 'Tổng Quan Chỉ Số');

  // SHEET 2: DANH SÁCH CHI TIẾT TẤT CẢ ĐƠN HÀNG
  const detailedOrders = orders.map((o, idx) => ({
    'STT': idx + 1,
    'Mã Đơn': o.orderCode,
    'Ngày Đặt': formatDate(o.createdAt),
    'Ngày Hẹn Giao': formatDate(o.expectedDeliveryDate),
    'Khách Hàng': o.customer?.name || '',
    'Số Điện Thoại': o.customer?.phone || '',
    'Địa Chỉ Giao Hàng': o.customer?.address || '',
    'Sản Phẩm & Quy Cách': o.items.map(i => `${i.productName} (${i.packageSpec}) x${i.quantity}`).join('; '),
    'Tổng Số Kiện': o.items.reduce((s, i) => s + (i.quantity || 0), 0),
    'Tổng Khối Lượng (Kg)': o.items.reduce((s, i) => s + (i.totalWeight || 0), 0),
    'Tiền Hàng (VNĐ)': o.totalItemAmount,
    'Giảm Giá (VNĐ)': o.discountAmount || 0,
    'Lý Do Giảm': o.discountNote || '',
    'Giá Vốn HTX (VNĐ)': o.totalCostAmount || 0,
    'Lợi Nhuận (VNĐ)': o.netProfit || 0,
    'Tổng Phải Thu (VNĐ)': o.totalPayableByCustomer,
    'Đã Thanh Toán/Cọc (VNĐ)': o.totalPaid,
    'Tiền Cọc Giữ Hàng (VNĐ)':
      o.status === 'delivered' ||
      o.status === 'fully_paid' ||
      o.status === 'cancelled' ||
      o.status === 'deleted' ||
      o.paymentStatus === 'refunded'
        ? 0
        : (o.totalDeposit || 0),
    'Còn Nợ (VNĐ)': o.remainingBalance,
    'Trạng Thái Đơn': getStatusLabel(o.status),
    'Trạng Thái Thanh Toán': getPaymentLabel(o.paymentStatus),
    'Ghi Chú Đơn': o.notes || '',
  }));
  const wsOrders = XLSX.utils.json_to_sheet(detailedOrders);
  wsOrders['!cols'] = [
    { wch: 5 }, { wch: 18 }, { wch: 12 }, { wch: 12 }, { wch: 22 }, { wch: 14 },
    { wch: 35 }, { wch: 40 }, { wch: 12 }, { wch: 14 }, { wch: 16 }, { wch: 16 },
    { wch: 18 }, { wch: 18 }, { wch: 16 }, { wch: 18 }, { wch: 25 }, { wch: 18 },
    { wch: 18 }, { wch: 30 }
  ];
  XLSX.utils.book_append_sheet(wb, wsOrders, 'Danh Sách Đơn Hàng');

  // SHEET 3: CHI TIẾT TỪNG MẶT HÀNG (ITEMS LEVEL)
  const itemsBreakdown: any[] = [];
  let itemIdx = 1;
  orders.forEach(o => {
    (o.items || []).forEach(item => {
      itemsBreakdown.push({
        'STT': itemIdx++,
        'Mã Đơn': o.orderCode,
        'Khách Hàng': o.customer?.name || '',
        'Số Điện Thoại': o.customer?.phone || '',
        'Tên Sản Phẩm': item.productName,
        'Phân Loại': item.productType === 'gift_box' ? 'Hộp Quà' : item.productType.toUpperCase(),
        'Quy Cách Thùng/Hộp': item.packageSpec,
        'Số Lượng': item.quantity,
        'Trọng Lượng Đơn Vị (Kg)': item.weightPerUnit,
        'Tổng Kg': item.totalWeight,
        'Đơn Giá (VNĐ)': item.unitPrice,
        'Thành Tiền (VNĐ)': item.totalPrice,
        'Ngày Đặt': formatDate(o.createdAt),
        'Trạng Thái Đơn': getStatusLabel(o.status),
      });
    });
  });
  const wsItems = XLSX.utils.json_to_sheet(itemsBreakdown);
  wsItems['!cols'] = [
    { wch: 6 }, { wch: 18 }, { wch: 22 }, { wch: 14 }, { wch: 25 }, { wch: 14 },
    { wch: 20 }, { wch: 12 }, { wch: 16 }, { wch: 12 }, { wch: 16 }, { wch: 18 },
    { wch: 12 }, { wch: 16 }
  ];
  XLSX.utils.book_append_sheet(wb, wsItems, 'Chi Tiết Sản Lượng Kiện');

  XLSX.writeFile(wb, fileName);
}

// =====================================================================
// 4. XUẤT BÁO CÁO KINH DOANH TỔNG HỢP ĐA SHEET
// =====================================================================
export function exportTaynaBusinessReportToExcel(orders: Order[], fileName = 'Bao-Cao-Kinh-Doanh-TAYNA.xlsx') {
  exportOrdersMasterExcel(orders, { fileName });
}

export function getStatusLabel(s: string) {
  switch (s) {
    case 'pending': return 'Chờ xác nhận';
    case 'awaiting_deposit': return 'Chờ đặt cọc';
    case 'deposited': return 'Đã đặt cọc';
    case 'awaiting_shipment':
    case 'processing': return 'Chờ giao (đóng thùng)';
    case 'shipping': return 'Đang giao hàng';
    case 'delivered': return 'Đã giao hàng';
    case 'fully_paid': return 'Đã thanh toán đủ';
    case 'cancelled': return 'Đã hủy';
    case 'refunded': return 'Đã hoàn tiền';
    default: return s;
  }
}

export function getPaymentLabel(p: string) {
  switch (p) {
    case 'fully_paid': return 'Đã thanh toán đủ';
    case 'partial_deposit': return 'Đã cọc 1 phần';
    case 'partial_paid': return 'Thanh toán 1 phần';
    case 'unpaid': return 'Chưa thanh toán / Chưa cọc';
    case 'refunded': return 'Đã hoàn tiền';
    default: return p;
  }
}
