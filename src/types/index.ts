export type OrderStatus = 
  | 'pending_confirmation' // Chuẩn Phương án A: Chờ xác nhận
  | 'confirmed'            // Chuẩn Phương án A: Đã xác nhận
  | 'preparing'            // Chuẩn Phương án A: Đang chuẩn bị hàng
  | 'packing'              // Chuẩn Phương án A: Đang đóng thùng
  | 'shipping'             // Chuẩn Phương án A: Đang giao hàng
  | 'delivered'            // Chuẩn Phương án A: Đã giao hàng
  | 'cancelled'            // Chuẩn Phương án A: Đã hủy đơn
  | 'pending'              // Tương thích ngược: Chờ xác nhận
  | 'awaiting_deposit'     // Tương thích ngược: Chờ đặt cọc
  | 'deposited'            // Tương thích ngược: Đã đặt cọc
  | 'awaiting_shipment'    // Tương thích ngược: Chờ giao (đang đóng thùng)
  | 'fully_paid'           // Tương thích ngược: Đã thanh toán đủ
  | 'processing'           // Tương thích ngược: Đang chuẩn bị
  | 'refunded'             // Tương thích ngược: Hoàn tiền
  | 'deleted';             // Đã xóa (loại khỏi mọi báo cáo & doanh thu)

export type PaymentStatus = 
  | 'unpaid'            // Chưa đặt cọc / Chưa thanh toán
  | 'partially_paid'    // Đã đặt cọc hoặc thanh toán một phần (Chuẩn Phương Án A)
  | 'paid'              // Đã thanh toán đủ (Chuẩn Phương Án A)
  | 'overpaid'          // Thanh toán thừa (Chuẩn Phương Án A)
  | 'partial_deposit'   // Tương thích ngược: Đã cọc một phần
  | 'partial_paid'      // Tương thích ngược: Đã thanh toán một phần
  | 'fully_paid'        // Tương thích ngược: Đã thanh toán đủ
  | 'refunded';         // Hoàn tiền

export type ShippingPayer = 'customer' | 'tayna' | 'free_promo';

export type UserRole = 'owner' | 'manager' | 'sales' | 'delivery' | 'accountant';

export interface StaffMember {
  id: string;
  name: string;
  email: string;
  phone: string;
  role: UserRole;
  isActive: boolean;
  createdAt: string;
  lastLogin?: string;
  pinCode?: string;          // Mã PIN đăng nhập nhanh hoặc mật khẩu
  mfaEnabled?: boolean;      // Xác thực 2 bước
  mfaPin?: string;           // Mã xác thực cấp 2
  canViewCost: boolean;      // Quyền xem giá vốn
  canViewProfit: boolean;    // Quyền xem lợi nhuận
  canDeleteOrders: boolean;  // Quyền xoá đơn
}

export interface ActivityLog {
  id: string;
  timestamp: string;
  staffName: string;
  staffRole: UserRole;
  action: string;            // 'create_order' | 'update_order' | 'delete_order' | 'confirm_payment' | 'update_price' | 'update_staff' | 'backup_export' | 'backup_restore'
  entityType: 'order' | 'payment' | 'htx' | 'pricing' | 'staff' | 'system';
  entityId?: string;
  description: string;
  ipOrDevice?: string;
}

export interface OrderItem {
  id: string;
  productName: string;            // Ví dụ: Mãng Cầu Bà Đen Loại 1
  productType: 'loai_1' | 'loai_2' | 'loai_3' | 'gift_box' | 'other';
  packageSpec: string;            // Ví dụ: Thùng 5kg, Thùng 15kg, Thùng 60kg, Hộp quà tặng
  quantity: number;               // Số thùng hoặc số hộp
  weightPerUnit: number;          // kg mỗi thùng hoặc 1 đối với hộp
  totalWeight: number;            // kg hoặc hộp
  unitPrice: number;              // Đơn giá bán (VNĐ/kg hoặc VNĐ/hộp)
  totalPrice: number;             // Thành tiền bán
  costPricePerUnit?: number;      // Đơn giá nhập dự kiến hoặc thực tế (VNĐ/kg)
  totalCostPrice?: number;        // Tổng giá vốn của item
}

export interface PaymentTransaction {
  id: string;
  orderId: string;
  date: string;                   // ISO date string
  amount: number;
  paymentMethod: 'bank_transfer' | 'cash' | 'momo' | 'other';
  content?: string;               // Nội dung chuyển khoản
  transactionCode?: string;       // Mã giao dịch ngân hàng
  receiptCode?: string;           // Mã phiếu thu
  payerName?: string;             // Tên người chuyển
  bankName?: string;              // Ngân hàng
  receiptImageUrl?: string;       // Ảnh chứng từ chuyển khoản
  verified: boolean;              // Đã người dùng xác nhận hay chưa
  note?: string;
  isDeposit: boolean;             // Là tiền cọc hay thanh toán đợt sau
}

export interface HTXDeliverySlip {
  id: string;
  orderId?: string;               // Đơn hàng liên kết
  slipCode: string;               // Số phiếu giao hàng HTX
  supplierName: string;           // Tên nhà cung cấp (vd: HTX NN Mãng Cầu Thạnh Tân)
  deliveryDate: string;           // Ngày giao
  receiverName: string;           // Khách nhận / Người nhận
  productName: string;            // Tên sản phẩm
  quantityKg: number;             // Số lượng kg thực tế
  costPricePerKg: number;         // Đơn giá nhập thực tế (VNĐ/kg)
  totalCost: number;              // Tổng tiền nhập thực tế (VNĐ)
  note?: string;
  slipImageUrl?: string;          // Ảnh phiếu HTX
  verified: boolean;              // Đã duyệt
  varianceNote?: string;          // Ghi chú chênh lệch nếu có
}

export interface HTXInvoice {
  id: string;
  invoiceDate: string;            // YYYY-MM-DD (Ngày trên hóa đơn / phiếu giao HTX)
  amount: number;                 // Tổng tiền trên hóa đơn HTX (VNĐ)
  note?: string;                  // Ghi chú ngắn (tùy chọn)
  slipImageUrl?: string;          // Ảnh phiếu HTX đính kèm (tùy chọn)
  createdAt: string;
  updatedAt?: string;
}

export interface ShippingInfo {
  hasShipping: boolean;
  customerShippingFee: number;    // Phí ship báo khách thu
  actualShippingFee: number;      // Phí ship thực tế trả cho đơn vị vận chuyển
  payer: ShippingPayer;           // Bên chịu phí: 'customer' | 'tayna' | 'free_promo'
  carrierName?: string;           // Đơn vị vận chuyển (Viettel Post, GHTK, Xe Tây Ninh, FUTA, Tô Châu...)
  trackingCode?: string;
  note?: string;
}

export interface Customer {
  id: string;
  name: string;
  phone: string;
  address: string;
  province?: string;
  district?: string;
  totalOrders: number;
  totalSpent: number;
  debtAmount?: number;
  notes?: string;
  lastOrderDate?: string;
}

export interface Order {
  id: string;
  orderCode: string;              // Mã đơn hàng tự động: TAYNA-YYMMDD-XXX
  createdAt: string;              // Ngày đặt
  expectedDeliveryDate: string;   // Ngày giao dự kiến
  deliveredDate?: string;         // Ngày giao thực tế

  customer: {
    id?: string;
    name: string;
    phone: string;
    address: string;
  };

  items: OrderItem[];
  totalItemAmount: number;        // Tổng tiền hàng
  discountAmount?: number;        // Giảm giá / Chiết khấu cho khách (VNĐ)
  discountNote?: string;          // Lý do giảm giá (Khách quen, Ưu đãi, Bớt số lẻ,...)

  shipping: ShippingInfo;

  // Tổng hợp tài chính
  totalPayableByCustomer: number; // Tổng khách phải trả = totalItemAmount + (shipping.payer === 'customer' ? customerShippingFee : 0)
  totalPaid: number;              // Tổng tiền đã thanh toán (gồm cả cọc)
  totalDeposit: number;           // Tiền cọc
  remainingBalance: number;       // Còn phải thu = totalPayableByCustomer - totalPaid

  status: OrderStatus;
  paymentStatus: PaymentStatus;

  // Dữ liệu nội bộ (tuyệt đối không lộ ra bill khách)
  totalCostAmount: number;        // Tổng giá vốn nhập từ HTX
  taynaShippingCost: number;      // Phí ship TAYNA chịu
  otherInternalCosts: number;     // Chi phí phát sinh khác
  grossProfit: number;            // Lợi nhuận gộp
  netProfit: number;              // Lợi nhuận sau chi phí

  // Chứng từ & liên kết
  payments: PaymentTransaction[];
  htxSlips: HTXDeliverySlip[];
  notes?: string;
  createdBy?: string;             // Nhân viên tạo đơn
}

export interface PricingTier {
  id: string;
  productType: 'loai_1' | 'loai_2' | 'loai_3' | 'gift_box';
  productName: string;
  packageSpec: string;
  minQuantity: number;            // Số lượng tối thiểu (thùng hoặc hộp)
  unit: 'kg' | 'box' | 'barrel';
  price: number;                  // Giá bán (VNĐ)
  shippingSupportNote: string;    // Điều kiện hỗ trợ ship (vd: Freeship Tây Ninh, Hỗ trợ phí ship)
  defaultCostPrice: number;       // Giá vốn ước tính nội bộ
}

export interface PricingHistory {
  id: string;
  timestamp: string;
  productName: string;
  oldPrice: number;
  newPrice: number;
  oldCostPrice?: number;
  newCostPrice?: number;
  updatedBy: string;
  reason: string;
}

export interface SystemSettings {
  brandName: string;
  brandTagline: string;
  brandWebsite: string;
  brandHotline: string;
  brandAddress: string;
  bankAccountName: string;
  bankAccountNumber: string;
  bankName: string;
  qrCodeUrl?: string;
  openAiApiKey?: string;
  geminiApiKey?: string;
  supabaseUrl?: string;
  supabaseAnonKey?: string;
  activeRole: 'admin' | 'staff' | UserRole; // Hỗ trợ vai trò nâng cao
  currentStaffId?: string;
}

export interface DocumentItem {
  id: string;
  orderId: string;
  orderCode: string;
  customerName: string;
  type: 'deposit_receipt' | 'payment_receipt' | 'htx_slip' | 'delivery_proof' | 'other';
  title: string;
  imageUrl: string;
  uploadedAt: string;
  amount?: number;
  verified: boolean;
}
