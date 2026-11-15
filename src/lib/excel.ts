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

  // Đặt độ rộng cột cho file Excel đẹp mắt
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
    { wch: 14 }, // Trạng thái đơn
    { wch: 16 }, // Trạng thái thanh toán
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
  const actualFileName = fileName || `TAYNA-PhieuGiaoVan-${order.orderCode}-${order.customer?.name.replace(/[^a-zA-Z0-9]/g, '_')}.xlsx`;

  // Bảng thông tin vận chuyển chi tiết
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

  // Bảng chi tiết sản phẩm kiện hàng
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
// 3. XUẤT BÁO CÁO KINH DOANH TỔNG HỢP (6 SHEETS)
// =====================================================================
export function exportTaynaBusinessReportToExcel(orders: Order[], fileName = 'Bao-Cao-Kinh-Doanh-TAYNA.xlsx') {
  const wb = XLSX.utils.book_new();

  // 1. Sheet: Đơn hàng
  const ordersData = orders.map((o, idx) => ({
    'STT': idx + 1,
    'Mã đơn': o.orderCode,
    'Ngày đặt': formatDate(o.createdAt),
    'Ngày giao': formatDate(o.expectedDeliveryDate),
    'Khách hàng': o.customer?.name || '',
    'Số điện thoại': o.customer?.phone || '',
    'Địa chỉ': o.customer?.address || '',
    'Đơn vị vận chuyển': o.shipping?.carrierName || '',
    'Sản phẩm & Quy cách': o.items.map(i => `${i.productName} (${i.packageSpec}) x ${i.quantity}`).join('; '),
    'Tổng tiền hàng (VNĐ)': o.totalItemAmount,
    'Phí ship báo khách (VNĐ)': o.shipping?.hasShipping && o.shipping?.payer === 'customer' ? o.shipping.customerShippingFee : 0,
    'Tổng phải thu (VNĐ)': o.totalPayableByCustomer,
    'Đã thanh toán (VNĐ)': o.totalPaid,
    'Còn phải thu (VNĐ)': o.remainingBalance,
    'Trạng thái đơn': getStatusLabel(o.status),
    'Trạng thái thanh toán': getPaymentLabel(o.paymentStatus),
    'Ghi chú': o.notes || '',
  }));
  const wsOrders = XLSX.utils.json_to_sheet(ordersData);
  XLSX.utils.book_append_sheet(wb, wsOrders, 'Đơn hàng');

  // 2. Sheet: Thanh toán
  const paymentsData: any[] = [];
  let pIdx = 1;
  orders.forEach(o => {
    (o.payments || []).forEach(p => {
      paymentsData.push({
        'STT': pIdx++,
        'Mã đơn': o.orderCode,
        'Khách hàng': o.customer?.name || '',
        'Ngày thanh toán': formatDate(p.date),
        'Loại giao dịch': p.isDeposit ? 'Tiền đặt cọc' : 'Thanh toán đợt sau',
        'Số tiền (VNĐ)': p.amount,
        'Hình thức': p.paymentMethod === 'bank_transfer' ? 'Chuyển khoản ngân hàng' : (p.paymentMethod === 'cash' ? 'Tiền mặt' : 'Khác'),
        'Mã giao dịch / Ngân hàng': `${p.transactionCode || ''} ${p.bankName ? '(' + p.bankName + ')' : ''}`.trim(),
        'Người chuyển': p.payerName || '',
        'Nội dung chuyển khoản': p.content || '',
        'Đã xác minh': p.verified ? 'Đã duyệt' : 'Chờ xác nhận',
      });
    });
  });
  const wsPayments = XLSX.utils.json_to_sheet(paymentsData);
  XLSX.utils.book_append_sheet(wb, wsPayments, 'Thanh toán');

  // 3. Sheet: Giá nhập (Nội bộ từ HTX)
  const costData: any[] = [];
  let cIdx = 1;
  orders.forEach(o => {
    if (o.htxSlips && o.htxSlips.length > 0) {
      o.htxSlips.forEach(s => {
        costData.push({
          'STT': cIdx++,
          'Mã đơn TAYNA': o.orderCode,
          'Số phiếu HTX': s.slipCode,
          'Nhà cung cấp': s.supplierName,
          'Ngày giao': formatDate(s.deliveryDate),
          'Sản phẩm nhập': s.productName,
          'Khối lượng thực (kg)': s.quantityKg,
          'Đơn giá nhập (VNĐ/kg)': s.costPricePerKg,
          'Tổng tiền nhập (VNĐ)': s.totalCost,
          'Ghi chú': s.note || '',
        });
      });
    } else {
      o.items.forEach(item => {
        costData.push({
          'STT': cIdx++,
          'Mã đơn TAYNA': o.orderCode,
          'Số phiếu HTX': 'Theo bảng giá vốn',
          'Nhà cung cấp': 'HTX Mãng Cầu Tây Ninh',
          'Ngày giao': formatDate(o.expectedDeliveryDate),
          'Sản phẩm nhập': item.productName,
          'Khối lượng thực (kg)': item.totalWeight,
          'Đơn giá nhập (VNĐ/kg)': item.costPricePerUnit || 0,
          'Tổng tiền nhập (VNĐ)': item.totalCostPrice || 0,
          'Ghi chú': 'Giá vốn tiêu chuẩn',
        });
      });
    }
  });
  const wsCost = XLSX.utils.json_to_sheet(costData);
  XLSX.utils.book_append_sheet(wb, wsCost, 'Giá nhập');

  // 4. Sheet: Chi phí (Phí ship TAYNA chịu, phát sinh)
  const expensesData: any[] = [];
  let eIdx = 1;
  orders.forEach(o => {
    if (o.shipping?.hasShipping) {
      expensesData.push({
        'STT': eIdx++,
        'Mã đơn': o.orderCode,
        'Khách hàng': o.customer?.name || '',
        'Loại chi phí': 'Chi phí vận chuyển',
        'Đơn vị vận chuyển': o.shipping.carrierName || 'Nhà xe / Shipper',
        'Bên chịu phí': o.shipping.payer === 'tayna' ? 'TAYNA chịu cước' : (o.shipping.payer === 'customer' ? 'Khách chịu phí' : 'Freeship ưu đãi'),
        'Phí thu của khách (VNĐ)': o.shipping.payer === 'customer' ? o.shipping.customerShippingFee : 0,
        'Cước thực tế trả nhà xe (VNĐ)': o.shipping.actualShippingFee,
        'TAYNA chịu chi phí (VNĐ)': o.taynaShippingCost,
        'Ghi chú': o.shipping.note || '',
      });
    }
    if (o.otherInternalCosts && o.otherInternalCosts > 0) {
      expensesData.push({
        'STT': eIdx++,
        'Mã đơn': o.orderCode,
        'Khách hàng': o.customer?.name || '',
        'Loại chi phí': 'Chi phí đóng gói / Phát sinh khác',
        'Đơn vị vận chuyển': '-',
        'Bên chịu phí': 'TAYNA',
        'Phí thu của khách (VNĐ)': 0,
        'Cước thực tế trả nhà xe (VNĐ)': 0,
        'TAYNA chịu chi phí (VNĐ)': o.otherInternalCosts,
        'Ghi chú': 'Vật tư, thùng xốp, băng keo',
      });
    }
  });
  const wsExpenses = XLSX.utils.json_to_sheet(expensesData);
  XLSX.utils.book_append_sheet(wb, wsExpenses, 'Chi phí');

  // 5. Sheet: Doanh thu
  const revenueData = orders.map((o, idx) => ({
    'STT': idx + 1,
    'Mã đơn': o.orderCode,
    'Ngày ghi nhận': formatDate(o.deliveredDate || o.createdAt),
    'Khách hàng': o.customer?.name || '',
    'Trạng thái': o.status === 'delivered' ? 'Doanh thu chính thức' : 'Doanh thu dự kiến',
    'Doanh thu bán hàng (VNĐ)': o.totalItemAmount,
    'Thu hộ tiền ship (VNĐ)': o.shipping?.hasShipping && o.shipping?.payer === 'customer' ? o.shipping.customerShippingFee : 0,
    'Tổng doanh số ghi nhận (VNĐ)': o.totalPayableByCustomer,
    'Thực thu đã vào tài khoản (VNĐ)': o.totalPaid,
    'Công nợ chưa thu (VNĐ)': o.remainingBalance,
  }));
  const wsRevenue = XLSX.utils.json_to_sheet(revenueData);
  XLSX.utils.book_append_sheet(wb, wsRevenue, 'Doanh thu');

  // 6. Sheet: Lợi nhuận
  const profitData = orders.map((o, idx) => ({
    'STT': idx + 1,
    'Mã đơn': o.orderCode,
    'Khách hàng': o.customer?.name || '',
    'Trạng thái đơn': getStatusLabel(o.status),
    'Doanh thu tiền hàng (VNĐ)': o.totalItemAmount,
    'Giá vốn nhập HTX (VNĐ)': o.totalCostAmount,
    'Lợi nhuận gộp (VNĐ)': o.grossProfit,
    'Tỷ suất lợi nhuận gộp (%)': o.totalItemAmount > 0 ? ((o.grossProfit / o.totalItemAmount) * 100).toFixed(1) + '%' : '0%',
    'Cước ship TAYNA chịu (VNĐ)': o.taynaShippingCost,
    'Chi phí khác (VNĐ)': o.otherInternalCosts || 0,
    'Lợi nhuận sau chi phí (VNĐ)': o.netProfit,
    'Ghi chú': o.status !== 'delivered' ? 'Dự kiến (Chưa giao)' : 'Đã thực hiện xong',
  }));
  const wsProfit = XLSX.utils.json_to_sheet(profitData);
  XLSX.utils.book_append_sheet(wb, wsProfit, 'Lợi nhuận');

  // Tải file về máy tính
  XLSX.writeFile(wb, fileName);
}

function getStatusLabel(s: string) {
  switch (s) {
    case 'delivered': return 'Đã giao hàng';
    case 'shipping': return 'Đang giao';
    case 'processing': return 'Đang chuẩn bị';
    case 'pending': return 'Chờ duyệt';
    case 'cancelled': return 'Đã hủy';
    case 'refunded': return 'Đã hoàn tiền';
    default: return s;
  }
}

function getPaymentLabel(p: string) {
  switch (p) {
    case 'fully_paid': return 'Đã thanh toán đủ';
    case 'partial_deposit': return 'Đã cọc 1 phần';
    case 'partial_paid': return 'Thanh toán 1 phần';
    case 'unpaid': return 'Chưa thanh toán';
    case 'refunded': return 'Đã hoàn tiền';
    default: return p;
  }
}
