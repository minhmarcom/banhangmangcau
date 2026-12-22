'use client';

import React, { useState, useEffect, useCallback, useMemo, useRef } from 'react';
import { Order, OrderItem, ShippingInfo, OrderStatus, PricingTier, Customer, PaymentTransaction } from '@/types';
import { formatCurrency } from '@/lib/utils';
import { recalculateOrder, getStoredCustomers, logActivity } from '@/lib/storage';
import { exportSingleOrderShippingExcel } from '@/lib/excel';
import { 
  X, 
  Plus, 
  Minus, 
  Trash2, 
  ShoppingCart, 
  Truck, 
  User, 
  Calendar, 
  Check, 
  Info,
  RotateCcw,
  FileSpreadsheet,
  Zap,
  Tag,
  Package,
  Search,
  CreditCard,
  ArrowRight,
  ArrowLeft,
  Coins,
  AlertCircle
} from 'lucide-react';

interface OrderFormModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSaveOrder: (order: Order) => void;
  editingOrder?: Order | null;
  pricingTiers: PricingTier[];
  initialCustomer?: Customer | null;
}

// BẢNG GIÁ CHUẨN NADAIBADEN TÂY NINH (THEO BẢNG GIÁ CHÍNH XÁC)
interface QuickPreset {
  id: string;
  category: 'all' | 'gift' | 'loai1' | 'loai2' | 'loai3';
  categoryLabel: string;
  name: string;
  spec: string;
  type: 'gift_box' | 'loai_1' | 'loai_2' | 'loai_3';
  qty: number;
  weightPerUnit: number;
  unitPrice: number;
  costPrice: number;
  priceNote: string;
  shipPolicy: string;
  color: string;
}

const QUICK_PRESETS: QuickPreset[] = [
  // 1. HỘP QUÀ TẶNG CAO CẤP
  {
    id: 'p-gift-5',
    category: 'gift',
    categoryLabel: 'Hộp Quà',
    name: 'Hộp Quà Tặng Cao Cấp',
    spec: '5 Hộp',
    type: 'gift_box',
    qty: 5,
    weightPerUnit: 1,
    unitPrice: 140000,
    costPrice: 85000,
    priceNote: '140.000 đ/hộp',
    shipPolicy: '+ ship 10.000đ/hộp',
    color: 'from-amber-600 to-amber-700',
  },
  {
    id: 'p-gift-10',
    category: 'gift',
    categoryLabel: 'Hộp Quà',
    name: 'Hộp Quà Tặng Cao Cấp',
    spec: '10 Hộp trở lên',
    type: 'gift_box',
    qty: 10,
    weightPerUnit: 1,
    unitPrice: 140000,
    costPrice: 85000,
    priceNote: '140.000 đ/hộp',
    shipPolicy: 'FREESHIP TÂY NINH',
    color: 'from-amber-700 to-amber-800',
  },

  // 2. LOẠI 1
  {
    id: 'p-l1-5kg',
    category: 'loai1',
    categoryLabel: 'Loại 1',
    name: 'Mãng Cầu Loại 1',
    spec: 'Thùng 5kg',
    type: 'loai_1',
    qty: 1,
    weightPerUnit: 5,
    unitPrice: 100000,
    costPrice: 65000,
    priceNote: '100.000 đ/kg (500k)',
    shipPolicy: 'Khách thanh toán ship',
    color: 'from-emerald-700 to-emerald-800',
  },
  {
    id: 'p-l1-15kg',
    category: 'loai1',
    categoryLabel: 'Loại 1',
    name: 'Mãng Cầu Loại 1',
    spec: 'Thùng 15kg',
    type: 'loai_1',
    qty: 1,
    weightPerUnit: 15,
    unitPrice: 100000,
    costPrice: 65000,
    priceNote: '100.000 đ/kg (1.500k)',
    shipPolicy: 'Khách thanh toán ship',
    color: 'from-emerald-700 to-emerald-800',
  },
  {
    id: 'p-l1-2thung-15kg',
    category: 'loai1',
    categoryLabel: 'Loại 1',
    name: 'Mãng Cầu Loại 1',
    spec: '2 Thùng 15kg (30kg)',
    type: 'loai_1',
    qty: 2,
    weightPerUnit: 15,
    unitPrice: 80000,
    costPrice: 60000,
    priceNote: '80.000 đ/kg (2.400k)',
    shipPolicy: 'HỖ TRỢ PHÍ SHIP 🚚',
    color: 'from-emerald-800 to-teal-800',
  },
  {
    id: 'p-l1-4thung-15kg',
    category: 'loai1',
    categoryLabel: 'Loại 1',
    name: 'Mãng Cầu Loại 1',
    spec: '4 Thùng 15kg (60kg)',
    type: 'loai_1',
    qty: 4,
    weightPerUnit: 15,
    unitPrice: 70000,
    costPrice: 55000,
    priceNote: '70.000 đ/kg (4.200k)',
    shipPolicy: 'HỖ TRỢ PHÍ SHIP 🚚',
    color: 'from-emerald-900 to-teal-900',
  },

  // 3. LOẠI 2
  {
    id: 'p-l2-5kg',
    category: 'loai2',
    categoryLabel: 'Loại 2',
    name: 'Mãng Cầu Loại 2',
    spec: 'Thùng 5kg',
    type: 'loai_2',
    qty: 1,
    weightPerUnit: 5,
    unitPrice: 80000,
    costPrice: 50000,
    priceNote: '80.000 đ/kg (400k)',
    shipPolicy: 'Khách thanh toán ship',
    color: 'from-teal-700 to-cyan-800',
  },
  {
    id: 'p-l2-15kg',
    category: 'loai2',
    categoryLabel: 'Loại 2',
    name: 'Mãng Cầu Loại 2',
    spec: 'Thùng 15kg',
    type: 'loai_2',
    qty: 1,
    weightPerUnit: 15,
    unitPrice: 80000,
    costPrice: 50000,
    priceNote: '80.000 đ/kg (1.200k)',
    shipPolicy: 'Khách thanh toán ship',
    color: 'from-teal-700 to-cyan-800',
  },
  {
    id: 'p-l2-2thung-15kg',
    category: 'loai2',
    categoryLabel: 'Loại 2',
    name: 'Mãng Cầu Loại 2',
    spec: '2 Thùng 15kg (30kg)',
    type: 'loai_2',
    qty: 2,
    weightPerUnit: 15,
    unitPrice: 70000,
    costPrice: 48000,
    priceNote: '70.000 đ/kg (2.100k)',
    shipPolicy: 'HỖ TRỢ PHÍ SHIP 🚚',
    color: 'from-teal-800 to-cyan-900',
  },
  {
    id: 'p-l2-4thung-15kg',
    category: 'loai2',
    categoryLabel: 'Loại 2',
    name: 'Mãng Cầu Loại 2',
    spec: '4 Thùng 15kg (60kg)',
    type: 'loai_2',
    qty: 4,
    weightPerUnit: 15,
    unitPrice: 60000,
    costPrice: 45000,
    priceNote: '60.000 đ/kg (3.600k)',
    shipPolicy: 'HỖ TRỢ PHÍ SHIP 🚚',
    color: 'from-teal-900 to-slate-800',
  },

  // 4. LOẠI 3
  {
    id: 'p-l3-60kg',
    category: 'loai3',
    categoryLabel: 'Loại 3',
    name: 'Mãng Cầu Loại 3',
    spec: 'Thùng 60kg',
    type: 'loai_3',
    qty: 1,
    weightPerUnit: 60,
    unitPrice: 40000,
    costPrice: 28000,
    priceNote: '40.000 đ/kg (2.400k)',
    shipPolicy: 'Chỉ nhận thùng 60kg',
    color: 'from-slate-700 to-gray-800',
  },
];

export const OrderFormModal: React.FC<OrderFormModalProps> = ({
  isOpen,
  onClose,
  onSaveOrder,
  editingOrder,
  pricingTiers,
  initialCustomer,
}) => {
  // Wizard Step: 1 (Khách hàng) -> 2 (Sản phẩm) -> 3 (Thanh toán & Vận chuyển)
  const [currentStep, setCurrentStep] = useState<1 | 2 | 3>(1);

  // Form State
  const [orderCode, setOrderCode] = useState<string>('');
  const [createdAt, setCreatedAt] = useState<string>(new Date().toISOString());
  const [expectedDeliveryDate, setExpectedDeliveryDate] = useState<string>(
    new Date().toISOString().split('T')[0]
  );
  const [status, setStatus] = useState<OrderStatus>('pending');
  const [notes, setNotes] = useState<string>('');

  // Customer State
  const [customerName, setCustomerName] = useState<string>('');
  const [customerPhone, setCustomerPhone] = useState<string>('');
  const [customerAddress, setCustomerAddress] = useState<string>('');
  const [customerSearchQuery, setCustomerSearchQuery] = useState<string>('');
  const [showCustomerSuggestions, setShowCustomerSuggestions] = useState<boolean>(false);

  // Items State
  const [items, setItems] = useState<OrderItem[]>([]);

  // Shipping & Deposit State
  const [shipping, setShipping] = useState<ShippingInfo>({
    hasShipping: true,
    customerShippingFee: 0,
    actualShippingFee: 0,
    payer: 'customer',
    carrierName: 'Chành Xe Tô Châu / FUTA Express',
    trackingCode: '',
    note: '',
  });

  const [depositAmount, setDepositAmount] = useState<number>(0);
  const [paymentMethod, setPaymentMethod] = useState<'bank_transfer' | 'cash' | 'momo'>('bank_transfer');

  // Giảm giá / Chiết khấu cho khách
  const [discountAmount, setDiscountAmount] = useState<number>(0);
  const [discountNote, setDiscountNote] = useState<string>('');

  // Tùy chọn tự động xuất file Excel giao vận
  const [autoExportExcel, setAutoExportExcel] = useState<boolean>(true);

  // Bộ lọc danh mục chọn nhanh sản phẩm
  const [selectedQuickCategory, setSelectedQuickCategory] = useState<'all' | 'gift' | 'loai1' | 'loai2' | 'loai3' | 'other'>('all');

  // State cho mục Thu Khác / Bán Giá Tự Nhập (Không theo bảng giá, Vốn HTX mặc định 0đ)
  const [customItemName, setCustomItemName] = useState<string>('Bán ngoài hệ thống / Thu khác');
  const [customItemSpec, setCustomItemSpec] = useState<string>('Đơn tùy chỉnh');
  const [customItemQty, setCustomItemQty] = useState<number>(1);
  const [customItemPrice, setCustomItemPrice] = useState<string>('');
  const [customItemCost, setCustomItemCost] = useState<string>('0');
  const [customItemWeightKg, setCustomItemWeightKg] = useState<string>('0');

  // Danh sách khách hàng cũ để hỗ trợ tìm kiếm & tái tạo đơn nhanh
  const [storedCustomers, setStoredCustomers] = useState<Customer[]>([]);

  useEffect(() => {
    if (isOpen) {
      setStoredCustomers(getStoredCustomers());
    }
  }, [isOpen]);

  // Gợi ý khách hàng cũ khi gõ SĐT hoặc tên
  const customerSuggestions = useMemo(() => {
    if (!customerSearchQuery.trim()) return [];
    const q = customerSearchQuery.toLowerCase();
    return storedCustomers.filter(c => 
      c.name.toLowerCase().includes(q) || c.phone.includes(q)
    ).slice(0, 5);
  }, [customerSearchQuery, storedCustomers]);

  const handleSelectOldCustomer = (c: Customer) => {
    setCustomerName(c.name);
    setCustomerPhone(c.phone);
    setCustomerAddress(c.address || '');
    setCustomerSearchQuery('');
    setShowCustomerSuggestions(false);
  };

  const DRAFT_KEY = 'tayna_active_order_draft_v1';
  const pricingTiersRef = useRef<PricingTier[]>(pricingTiers);
  const initialCustomerRef = useRef<Customer | null | undefined>(initialCustomer);
  const wasOpenRef = useRef<boolean>(false);
  const lastEditingOrderIdRef = useRef<string | null>(null);
  const isDraftReadyRef = useRef<boolean>(false);

  useEffect(() => {
    pricingTiersRef.current = pricingTiers;
  }, [pricingTiers]);

  useEffect(() => {
    initialCustomerRef.current = initialCustomer;
  }, [initialCustomer]);

  const clearSavedDraft = useCallback(() => {
    if (typeof window !== 'undefined') {
      try {
        localStorage.removeItem(DRAFT_KEY);
      } catch {}
    }
  }, []);

  // =========================================================================
  // KHỞI TẠO FORM SẠCH KHI MỞ MODAL TẠO ĐƠN MỚI (KHÔNG TỰ XOÁ KHI ĐANG NHẬP)
  // =========================================================================
  const resetCleanNewOrder = useCallback(() => {
    const now = new Date();
    const yy = String(now.getFullYear()).slice(-2);
    const mm = String(now.getMonth() + 1).padStart(2, '0');
    const dd = String(now.getDate()).padStart(2, '0');
    const randomSeq = String(Math.floor(1000 + Math.random() * 9000));
    const newCode = `TAYNA-${yy}${mm}${dd}-${randomSeq}`;

    setOrderCode(newCode);
    setCreatedAt(now.toISOString());
    setExpectedDeliveryDate(now.toISOString().split('T')[0]);
    setStatus('pending');
    setNotes('');

    const initCust = initialCustomerRef.current;
    setCustomerName(initCust?.name || '');
    setCustomerPhone(initCust?.phone || '');
    setCustomerAddress(initCust?.address || '');
    setCustomerSearchQuery('');

    const tiers = pricingTiersRef.current;
    const defaultTier = tiers?.find(t => t.productType === 'loai_1' && t.packageSpec.includes('15kg'))
      || tiers?.find(t => t.productType === 'loai_1');
    const defaultCost = defaultTier?.defaultCostPrice ?? 60000;
    const defaultPrice = defaultTier?.price ?? 100000;

    setItems([
      {
        id: 'item-' + Date.now(),
        productName: 'Mãng Cầu Loại 1',
        productType: 'loai_1',
        packageSpec: 'Thùng 15kg',
        quantity: 1,
        weightPerUnit: 15,
        totalWeight: 15,
        unitPrice: defaultPrice,
        totalPrice: 15 * defaultPrice,
        costPricePerUnit: defaultCost,
        totalCostPrice: 15 * defaultCost,
      }
    ]);

    setShipping({
      hasShipping: true,
      customerShippingFee: 50000,
      actualShippingFee: 50000,
      payer: 'customer',
      carrierName: 'Chành Xe Tô Châu / FUTA Express',
      trackingCode: '',
      note: '',
    });

    setDiscountAmount(0);
    setDiscountNote('');
    setDepositAmount(0);
    setPaymentMethod('bank_transfer');
    setSelectedQuickCategory('all');
    setCustomItemName('Bán ngoài hệ thống / Thu khác');
    setCustomItemSpec('Đơn tùy chỉnh');
    setCustomItemQty(1);
    setCustomItemPrice('');
    setCustomItemCost('0');
    setCustomItemWeightKg('0');
    setCurrentStep(1);
  }, []);

  useEffect(() => {
    if (!isOpen) {
      wasOpenRef.current = false;
      lastEditingOrderIdRef.current = null;
      isDraftReadyRef.current = false;
      return;
    }

    const currentOrderId = editingOrder ? editingOrder.id : null;
    const justOpened = !wasOpenRef.current;
    const switchedOrder = currentOrderId !== lastEditingOrderIdRef.current;

    // Tuyệt đối không reset form khi modal đang mở và người dùng đang điền dở
    if (!justOpened && !switchedOrder) {
      return;
    }

    wasOpenRef.current = true;
    lastEditingOrderIdRef.current = currentOrderId;

    if (editingOrder) {
      isDraftReadyRef.current = false;
      setOrderCode(editingOrder.orderCode);
      setCreatedAt(editingOrder.createdAt);
      setExpectedDeliveryDate(editingOrder.expectedDeliveryDate);
      // Quy chuẩn trạng thái cũ về 3 bước tinh gọn
      const rawStatus = editingOrder.status as string;
      let normalizedStatus: OrderStatus = editingOrder.status;
      if (rawStatus === 'awaiting_deposit' || rawStatus === 'pending_confirmation') {
        normalizedStatus = 'pending';
      } else if (
        rawStatus === 'confirmed' ||
        rawStatus === 'preparing' ||
        rawStatus === 'packing' ||
        rawStatus === 'awaiting_shipment' ||
        rawStatus === 'processing' ||
        rawStatus === 'shipping'
      ) {
        normalizedStatus = 'deposited';
      } else if (rawStatus === 'fully_paid') {
        normalizedStatus = 'delivered';
      }
      setStatus(normalizedStatus);
      setNotes(editingOrder.notes || '');
      setCustomerName(editingOrder.customer.name);
      setCustomerPhone(editingOrder.customer.phone);
      setCustomerAddress(editingOrder.customer.address);
      setItems(editingOrder.items || []);
      setShipping(editingOrder.shipping || {
        hasShipping: false,
        customerShippingFee: 0,
        actualShippingFee: 0,
        payer: 'customer',
        carrierName: 'Chành Xe Tô Châu / FUTA Express',
        trackingCode: '',
        note: '',
      });
      setDiscountAmount(editingOrder.discountAmount || 0);
      setDiscountNote(editingOrder.discountNote || '');
      setDepositAmount(editingOrder.totalDeposit || 0);
      setCurrentStep(1);
    } else {
      // Khôi phục bản nháp đang điền dở nếu không phải tạo nhanh từ khách hàng cụ thể
      let restored = false;
      if (!initialCustomerRef.current && typeof window !== 'undefined') {
        try {
          const rawDraft = localStorage.getItem(DRAFT_KEY);
          if (rawDraft) {
            const d = JSON.parse(rawDraft);
            const hasContent = Boolean(
              d?.customerName ||
              d?.customerPhone ||
              d?.customerAddress ||
              d?.notes ||
              (Array.isArray(d?.items) && d.items.length > 0 && (d.items.length > 1 || d.customerName || d.customerPhone))
            );
            if (hasContent) {
              if (d.orderCode) setOrderCode(d.orderCode);
              if (d.createdAt) setCreatedAt(d.createdAt);
              if (d.expectedDeliveryDate) setExpectedDeliveryDate(d.expectedDeliveryDate);
              if (d.status) setStatus(d.status);
              setNotes(d.notes || '');
              setCustomerName(d.customerName || '');
              setCustomerPhone(d.customerPhone || '');
              setCustomerAddress(d.customerAddress || '');
              if (Array.isArray(d.items) && d.items.length > 0) setItems(d.items);
              if (d.shipping) setShipping(d.shipping);
              setDiscountAmount(Number(d.discountAmount) || 0);
              setDiscountNote(d.discountNote || '');
              setDepositAmount(Number(d.depositAmount) || 0);
              if (d.paymentMethod) setPaymentMethod(d.paymentMethod);
              if (d.currentStep) setCurrentStep(d.currentStep);
              restored = true;
            }
          }
        } catch {}
      }
      if (!restored) {
        resetCleanNewOrder();
      }
      isDraftReadyRef.current = true;
    }
  }, [isOpen, editingOrder, resetCleanNewOrder]);

  // Tự động lưu nháp đơn hàng mới khi đang nhập (chống mất thông tin nếu chuyển app / tải lại trang)
  useEffect(() => {
    if (!isOpen || editingOrder || !isDraftReadyRef.current || typeof window === 'undefined') {
      return;
    }
    try {
      const payload = {
        orderCode,
        createdAt,
        expectedDeliveryDate,
        status,
        notes,
        customerName,
        customerPhone,
        customerAddress,
        items,
        shipping,
        discountAmount,
        discountNote,
        depositAmount,
        paymentMethod,
        currentStep,
        updatedAt: Date.now(),
      };
      localStorage.setItem(DRAFT_KEY, JSON.stringify(payload));
    } catch {}
  }, [
    isOpen,
    editingOrder,
    orderCode,
    createdAt,
    expectedDeliveryDate,
    status,
    notes,
    customerName,
    customerPhone,
    customerAddress,
    items,
    shipping,
    discountAmount,
    discountNote,
    depositAmount,
    paymentMethod,
    currentStep,
  ]);

  // Tính toán tài chính thời gian thực (vận chuyển tính riêng, không tính vào doanh số & công nợ)
  const totalItemAmount = items.reduce((s, i) => s + (i.totalPrice || 0), 0);
  const totalPayableByCustomer = Math.max(0, totalItemAmount - (discountAmount || 0));
  const remainingBalance = Math.max(0, totalPayableByCustomer - depositAmount);

  // Hàm tra cứu Giá Bán và Giá Vốn cập nhật nhất từ Bảng Giá
  const getDynamicTierPrice = useCallback((preset: QuickPreset) => {
    if (!pricingTiers || pricingTiers.length === 0) {
      return { unitPrice: preset.unitPrice, costPrice: preset.costPrice };
    }
    const matched = pricingTiers.find(t => {
      if (t.productType !== preset.type) return false;
      if (preset.id === 'p-gift-5') return t.packageSpec.includes('5');
      if (preset.id === 'p-gift-10') return t.packageSpec.includes('10');
      if (preset.id === 'p-l1-5kg' || preset.id === 'p-l2-5kg') return t.packageSpec.includes('5kg') && !t.packageSpec.includes('15kg');
      if (preset.id === 'p-l1-2thung-15kg' || preset.id === 'p-l2-2thung-15kg') return t.packageSpec.includes('2 Thùng') || t.packageSpec.includes('30kg');
      if (preset.id === 'p-l1-4thung-15kg' || preset.id === 'p-l2-4thung-15kg') return t.packageSpec.includes('4 Thùng') || t.packageSpec.includes('60kg');
      if (preset.id === 'p-l1-15kg' || preset.id === 'p-l2-15kg') return t.packageSpec.includes('15kg') && !t.packageSpec.includes('2 Thùng') && !t.packageSpec.includes('4 Thùng');
      if (preset.id === 'p-l3-60kg') return true;
      return t.packageSpec === preset.spec;
    }) || pricingTiers.find(t => t.productType === preset.type);

    return {
      unitPrice: matched ? matched.price : preset.unitPrice,
      costPrice: matched ? (matched.defaultCostPrice ?? preset.costPrice) : preset.costPrice,
    };
  }, [pricingTiers]);

  // Chọn nhanh sản phẩm từ bảng giá (tự động ăn theo giá bán & giá vốn cập nhật)
  const handleQuickSelect = (preset: QuickPreset) => {
    const { unitPrice, costPrice } = getDynamicTierPrice(preset);
    const totalWeight = preset.type === 'gift_box' ? preset.qty : preset.qty * preset.weightPerUnit;
    const totalPrice = totalWeight * unitPrice;
    const totalCostPrice = totalWeight * costPrice;

    const newItem: OrderItem = {
      id: 'item-' + Date.now() + '-' + Math.floor(Math.random() * 1000),
      productName: preset.name,
      productType: preset.type,
      packageSpec: preset.spec,
      quantity: preset.qty,
      weightPerUnit: preset.weightPerUnit,
      totalWeight,
      unitPrice,
      totalPrice,
      costPricePerUnit: costPrice,
      totalCostPrice,
    };

    const isFirstDefault = items.length === 1 && items[0].quantity === 1 && items[0].totalPrice === 1500000;
    if (isFirstDefault) {
      setItems([newItem]);
    } else {
      setItems([...items, newItem]);
    }

    // Tự động cập nhật gợi ý vận chuyển theo bảng giá
    if (preset.shipPolicy.includes('FREESHIP')) {
      setShipping(prev => ({
        ...prev,
        hasShipping: true,
        payer: 'free_promo',
        customerShippingFee: 0,
        note: 'Freeship Tây Ninh theo bảng giá',
      }));
    } else if (preset.shipPolicy.includes('10.000đ/hộp')) {
      setShipping(prev => ({
        ...prev,
        hasShipping: true,
        payer: 'customer',
        customerShippingFee: preset.qty * 10000,
        note: 'Phí ship 10k/hộp',
      }));
    } else if (preset.shipPolicy.includes('HỖ TRỢ')) {
      setShipping(prev => ({
        ...prev,
        hasShipping: true,
        payer: 'customer',
        customerShippingFee: 30000,
        note: 'Đã hỗ trợ cước ship theo bảng giá',
      }));
    }
  };

  // Thêm sản phẩm / khoản thu tùy chỉnh (không theo bảng giá, giá vốn HTX = 0đ hoặc tự nhập)
  const handleAddCustomItem = (goToPaymentAfter = false) => {
    const unitPriceNum = Math.max(0, Number(customItemPrice.replace(/[^\d]/g, '')) || 0);
    if (unitPriceNum <= 0) {
      alert('Vui lòng nhập giá bán thu của khách (> 0 đ)');
      return;
    }
    const qty = Math.max(1, Number(customItemQty) || 1);
    const totalCostNum = Math.max(0, Number(customItemCost.replace(/[^\d]/g, '')) || 0);
    const totalKgNum = Math.max(0, Number(customItemWeightKg) || 0);

    const customItem: OrderItem = {
      id: 'item-custom-' + Date.now() + '-' + Math.floor(Math.random() * 1000),
      productName: customItemName.trim() || 'Bán ngoài hệ thống / Thu khác',
      productType: 'other',
      packageSpec: customItemSpec.trim() || 'Đơn tùy chỉnh',
      quantity: qty,
      weightPerUnit: totalKgNum > 0 ? Number((totalKgNum / qty).toFixed(2)) : 0,
      totalWeight: totalKgNum,
      unitPrice: unitPriceNum,
      totalPrice: qty * unitPriceNum,
      costPricePerUnit: qty > 0 ? Math.round(totalCostNum / qty) : 0,
      totalCostPrice: totalCostNum,
    };

    const isFirstDefault = items.length === 1 && items[0].quantity === 1 && items[0].totalPrice === 1500000 && items[0].productType === 'loai_1';
    if (isFirstDefault) {
      setItems([customItem]);
    } else {
      setItems([...items, customItem]);
    }

    setCustomItemPrice('');
    setCustomItemCost('0');
    setCustomItemWeightKg('0');
    if (goToPaymentAfter) {
      setCurrentStep(3);
    }
  };

  const handleStepQuantity = (index: number, delta: number) => {
    const updated = [...items];
    const current = { ...updated[index] };
    const newQty = Math.max(1, (current.quantity || 1) + delta);
    current.quantity = newQty;

    if (current.productType === 'other') {
      const prevQty = Math.max(1, updated[index].quantity || 1);
      const weightRatio = (current.totalWeight || 0) / prevQty;
      current.totalWeight = Number((newQty * weightRatio).toFixed(2));
      current.totalPrice = newQty * (current.unitPrice || 0);
      const prevTotalCost = updated[index].totalCostPrice || 0;
      current.totalCostPrice = Math.round((newQty / prevQty) * prevTotalCost);
    } else if (current.productType === 'gift_box') {
      current.totalWeight = newQty;
      const matchedTier = pricingTiers?.find(t => 
        t.productType === 'gift_box' && (newQty >= 10 ? t.packageSpec.includes('10') : t.packageSpec.includes('5'))
      ) || pricingTiers?.find(t => t.productType === 'gift_box');

      const unitPrice = matchedTier ? matchedTier.price : 140000;
      const costPrice = matchedTier ? (matchedTier.defaultCostPrice ?? 85000) : (current.costPricePerUnit || 85000);
      current.unitPrice = unitPrice;
      current.costPricePerUnit = costPrice;
      current.totalPrice = newQty * unitPrice;
      current.totalCostPrice = newQty * costPrice;
      current.packageSpec = newQty >= 10 ? '10 Hộp trở lên' : `${newQty} Hộp`;
    } else {
      current.totalWeight = newQty * (current.weightPerUnit || 15);
      const totalKg = current.totalWeight;

      // Tìm bậc giá tương ứng theo số lượng và loại
      let matchedTier: PricingTier | undefined;
      if (current.productType === 'loai_1') {
        if (current.weightPerUnit === 5) {
          matchedTier = pricingTiers?.find(t => t.productType === 'loai_1' && t.packageSpec.includes('5kg') && !t.packageSpec.includes('15kg'));
        } else {
          if (newQty >= 4 || totalKg >= 60) {
            matchedTier = pricingTiers?.find(t => t.productType === 'loai_1' && (t.packageSpec.includes('4 Thùng') || t.packageSpec.includes('60kg')));
          } else if (newQty >= 2 || totalKg >= 30) {
            matchedTier = pricingTiers?.find(t => t.productType === 'loai_1' && (t.packageSpec.includes('2 Thùng') || t.packageSpec.includes('30kg')));
          } else {
            matchedTier = pricingTiers?.find(t => t.productType === 'loai_1' && t.packageSpec.includes('15kg') && !t.packageSpec.includes('2 Thùng') && !t.packageSpec.includes('4 Thùng'));
          }
        }
      } else if (current.productType === 'loai_2') {
        if (current.weightPerUnit === 5) {
          matchedTier = pricingTiers?.find(t => t.productType === 'loai_2' && t.packageSpec.includes('5kg') && !t.packageSpec.includes('15kg'));
        } else {
          if (newQty >= 4 || totalKg >= 60) {
            matchedTier = pricingTiers?.find(t => t.productType === 'loai_2' && (t.packageSpec.includes('4 Thùng') || t.packageSpec.includes('60kg')));
          } else if (newQty >= 2 || totalKg >= 30) {
            matchedTier = pricingTiers?.find(t => t.productType === 'loai_2' && (t.packageSpec.includes('2 Thùng') || t.packageSpec.includes('30kg')));
          } else {
            matchedTier = pricingTiers?.find(t => t.productType === 'loai_2' && t.packageSpec.includes('15kg') && !t.packageSpec.includes('2 Thùng') && !t.packageSpec.includes('4 Thùng'));
          }
        }
      } else if (current.productType === 'loai_3') {
        matchedTier = pricingTiers?.find(t => t.productType === 'loai_3');
      }

      if (matchedTier) {
        current.unitPrice = matchedTier.price;
        current.costPricePerUnit = matchedTier.defaultCostPrice;
        if (matchedTier.packageSpec) {
          current.packageSpec = matchedTier.packageSpec;
        }
      } else {
        // Dự phòng mặc định nếu chưa kịp load tiers
        if (current.productType === 'loai_1') {
          if (newQty >= 4 || totalKg >= 60) current.unitPrice = 70000;
          else if (newQty >= 2 || totalKg >= 30) current.unitPrice = 80000;
          else current.unitPrice = 100000;
        } else if (current.productType === 'loai_2') {
          if (newQty >= 4 || totalKg >= 60) current.unitPrice = 60000;
          else if (newQty >= 2 || totalKg >= 30) current.unitPrice = 70000;
          else current.unitPrice = 80000;
        } else if (current.productType === 'loai_3') {
          current.unitPrice = 40000;
        }
      }

      current.totalPrice = current.totalWeight * current.unitPrice;
      current.totalCostPrice = current.totalWeight * (current.costPricePerUnit || 60000);
    }

    updated[index] = current;
    setItems(updated);
  };

  const handleRemoveItem = (index: number) => {
    if (items.length <= 1) {
      alert('Đơn hàng cần có ít nhất một sản phẩm!');
      return;
    }
    setItems(items.filter((_, i) => i !== index));
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();

    if (!customerName.trim()) {
      setCurrentStep(1);
      alert('Vui lòng nhập tên khách hàng');
      return;
    }
    if (!customerPhone.trim()) {
      setCurrentStep(1);
      alert('Vui lòng nhập số điện thoại');
      return;
    }
    if (items.length === 0) {
      setCurrentStep(2);
      alert('Đơn hàng cần có ít nhất một sản phẩm');
      return;
    }

    // Tạo thanh toán cọc hoặc phần thu thêm nếu số tiền nhận > đã ghi nhận trước đó
    let payments: PaymentTransaction[] = editingOrder?.payments ? [...editingOrder.payments] : [];
    const existingPaidTotal = payments.reduce((sum, p) => sum + (p.amount || 0), 0);
    if (depositAmount > existingPaidTotal) {
      const diffAmount = depositAmount - existingPaidTotal;
      payments.push({
        id: 'pay-' + Date.now(),
        orderId: editingOrder ? editingOrder.id : 'ord-' + Date.now(),
        date: new Date().toISOString(),
        amount: diffAmount,
        paymentMethod,
        content: existingPaidTotal === 0
          ? `Cọc đơn ${orderCode} - ${customerName}`
          : `Thanh toán đủ khi nhận hàng ${orderCode} - ${customerName}`,
        payerName: customerName,
        verified: true,
        isDeposit: existingPaidTotal === 0,
      });
    }

    let calculatedStatus = status;
    if (calculatedStatus === 'pending' && depositAmount > 0) {
      calculatedStatus = 'deposited';
    }
    if (calculatedStatus === 'delivered' && depositAmount >= totalPayableByCustomer && totalPayableByCustomer > 0) {
      calculatedStatus = 'delivered';
    }

    const baseOrder: Order = {
      id: editingOrder ? editingOrder.id : 'ord-' + Date.now(),
      orderCode,
      createdAt,
      expectedDeliveryDate,
      customer: {
        id: editingOrder?.customer?.id,
        name: customerName.trim(),
        phone: customerPhone.trim(),
        address: customerAddress.trim(),
      },
      items,
      totalItemAmount,
      discountAmount,
      discountNote,
      shipping: {
        hasShipping: false,
        customerShippingFee: 0,
        actualShippingFee: 0,
        payer: 'customer',
        carrierName: '',
        trackingCode: '',
        note: '',
      },
      totalPayableByCustomer,
      totalPaid: depositAmount,
      totalDeposit: depositAmount,
      remainingBalance,
      status: calculatedStatus,
      paymentStatus: depositAmount >= totalPayableByCustomer ? 'fully_paid' : depositAmount > 0 ? 'partial_deposit' : 'unpaid',
      totalCostAmount: items.reduce((s, i) => s + (i.totalCostPrice || 0), 0),
      taynaShippingCost: 0,
      otherInternalCosts: editingOrder ? editingOrder.otherInternalCosts : 0,
      grossProfit: 0,
      netProfit: 0,
      notes,
      payments,
      htxSlips: editingOrder ? editingOrder.htxSlips : [],
    };

    const finalOrder = recalculateOrder(baseOrder);
    onSaveOrder(finalOrder);

    logActivity(
      editingOrder ? 'update_order' : 'create_order',
      'order',
      `${editingOrder ? 'Cập nhật' : 'Tạo mới'} đơn hàng ${finalOrder.orderCode} cho ${finalOrder.customer.name}`,
      finalOrder.id
    );

    clearSavedDraft();
    resetCleanNewOrder();
    onClose();
  };

  const dynamicPresets = useMemo(() => {
    return QUICK_PRESETS.map(preset => {
      const { unitPrice, costPrice } = getDynamicTierPrice(preset);
      const totalWeight = preset.type === 'gift_box' ? preset.qty : preset.qty * preset.weightPerUnit;
      const packageTotal = totalWeight * unitPrice;
      return {
        ...preset,
        unitPrice,
        costPrice,
        packageTotal,
        totalWeight,
        priceNote: preset.type === 'gift_box' 
          ? `${formatCurrency(unitPrice)}/hộp`
          : `${formatCurrency(unitPrice)}/kg`,
        packageTotalNote: `= ${formatCurrency(packageTotal)}`,
      };
    });
  }, [getDynamicTierPrice]);

  const filteredPresets = dynamicPresets.filter(p => 
    selectedQuickCategory === 'all' || p.category === selectedQuickCategory
  );

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/65 backdrop-blur-xs p-2 sm:p-4 overflow-y-auto">
      <div className="bg-white rounded-2xl shadow-2xl max-w-4xl w-full max-h-[96vh] sm:max-h-[92vh] flex flex-col border border-emerald-100 overflow-hidden">
        {/* Header */}
        <div className="flex items-center justify-between px-3 sm:px-6 py-3 bg-gradient-to-r from-emerald-800 to-emerald-950 text-white shrink-0">
          <div className="flex items-center gap-2">
            <ShoppingCart className="w-5 h-5 text-emerald-300" />
            <h3 className="font-black text-sm sm:text-base">
              {editingOrder ? `Sửa Đơn: #${editingOrder.orderCode}` : 'Tạo Đơn Hàng Nhanh 3 Bước'}
            </h3>
          </div>

          <div className="flex items-center gap-2">
            {!editingOrder && (
              <button
                type="button"
                onClick={() => {
                  clearSavedDraft();
                  resetCleanNewOrder();
                }}
                className="px-2.5 py-1 rounded-lg bg-white/10 hover:bg-white/20 text-[11px] font-bold text-emerald-100 flex items-center gap-1 transition-colors"
                title="Xóa nháp hiện tại để nhập đơn trống mới"
              >
                <RotateCcw className="w-3.5 h-3.5" />
                <span className="hidden sm:inline">Đơn mới trống</span>
              </button>
            )}
            <button type="button" onClick={onClose} className="p-1 rounded-full hover:bg-white/20 transition-colors">
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        {/* STEP WIZARD NAVIGATION BAR: 3 BƯỚC THAO TÁC RÕ RÀNG */}
        <div className="bg-emerald-900/10 border-b border-emerald-100 px-3 sm:px-6 py-2 shrink-0">
          <div className="grid grid-cols-3 gap-1.5 sm:gap-3 text-center">
            {/* Bước 1 */}
            <button
              type="button"
              onClick={() => setCurrentStep(1)}
              className={`py-1.5 px-2 rounded-xl text-xs font-black flex items-center justify-center gap-1.5 transition-all ${
                currentStep === 1
                  ? 'bg-emerald-800 text-white shadow-xs'
                  : 'bg-white text-gray-600 hover:bg-emerald-50'
              }`}
            >
              <span className="w-4 h-4 rounded-full bg-emerald-700 text-white text-[10px] flex items-center justify-center">1</span>
              <span className="truncate">1. Khách Hàng</span>
            </button>

            {/* Bước 2 */}
            <button
              type="button"
              onClick={() => setCurrentStep(2)}
              className={`py-1.5 px-2 rounded-xl text-xs font-black flex items-center justify-center gap-1.5 transition-all ${
                currentStep === 2
                  ? 'bg-emerald-800 text-white shadow-xs'
                  : 'bg-white text-gray-600 hover:bg-emerald-50'
              }`}
            >
              <span className="w-4 h-4 rounded-full bg-emerald-700 text-white text-[10px] flex items-center justify-center">2</span>
              <span className="truncate">2. Sản Phẩm ({items.length})</span>
            </button>

            {/* Bước 3 */}
            <button
              type="button"
              onClick={() => setCurrentStep(3)}
              className={`py-1.5 px-2 rounded-xl text-xs font-black flex items-center justify-center gap-1.5 transition-all ${
                currentStep === 3
                  ? 'bg-emerald-800 text-white shadow-xs'
                  : 'bg-white text-gray-600 hover:bg-emerald-50'
              }`}
            >
              <span className="w-4 h-4 rounded-full bg-emerald-700 text-white text-[10px] flex items-center justify-center">3</span>
              <span className="truncate">3. Thanh Toán</span>
            </button>
          </div>
        </div>

        {/* Form Body */}
        <form
          onSubmit={handleSubmit}
          onKeyDown={(e) => {
            // Ngăn phím Enter / Done trên bàn phím nộp nhầm form khi đang nhập liệu
            if (e.key === 'Enter' && (e.target as HTMLElement)?.tagName === 'INPUT') {
              e.preventDefault();
            }
          }}
          className="flex-1 overflow-y-auto p-3.5 sm:p-5 space-y-4"
        >
          
          {/* ========================================================= */}
          {/* BƯỚC 1: THÔNG TIN KHÁCH HÀNG & TÌM KIẾM KHÁCH CŨ           */}
          {/* ========================================================= */}
          {currentStep === 1 && (
            <div className="space-y-3.5 animate-fadeIn">
              {/* Box Tìm kiếm & Tái tạo đơn từ khách hàng cũ */}
              <div className="bg-emerald-50/80 p-3 sm:p-4 rounded-xl border border-emerald-200 relative">
                <div className="flex items-center justify-between mb-1.5">
                  <span className="font-black text-xs text-emerald-950 flex items-center gap-1">
                    <Search className="w-3.5 h-3.5 text-emerald-700" /> Lên đơn nhanh từ Khách Hàng Cũ:
                  </span>
                  <span className="text-[10px] text-emerald-800 font-semibold">Tự động điền 1-chạm</span>
                </div>

                <div className="relative">
                  <input
                    type="text"
                    value={customerSearchQuery}
                    onChange={(e) => {
                      setCustomerSearchQuery(e.target.value);
                      setShowCustomerSuggestions(true);
                    }}
                    onFocus={() => setShowCustomerSuggestions(true)}
                    placeholder="Gõ tên hoặc số điện thoại khách đã từng mua..."
                    className="w-full px-3 py-2 bg-white border border-emerald-300 rounded-lg text-xs focus:ring-2 focus:ring-emerald-500"
                  />

                  {showCustomerSuggestions && customerSuggestions.length > 0 && (
                    <div className="absolute top-full left-0 right-0 mt-1 bg-white border border-gray-200 rounded-xl shadow-xl z-30 max-h-48 overflow-y-auto divide-y divide-gray-100">
                      {customerSuggestions.map(c => (
                        <div
                          key={c.id}
                          onClick={() => handleSelectOldCustomer(c)}
                          className="p-2.5 hover:bg-emerald-50 cursor-pointer flex items-center justify-between text-xs transition-colors"
                        >
                          <div>
                            <span className="font-bold text-gray-950">{c.name}</span>
                            <span className="text-gray-400 text-[11px] block">{c.phone} • {c.address}</span>
                          </div>
                          <span className="text-[10px] font-bold text-emerald-800 bg-emerald-50 px-2 py-0.5 rounded border border-emerald-200">
                            Chọn Khách Này
                          </span>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              </div>

              {/* Nhập liệu chi tiết khách hàng */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
                <div>
                  <label className="font-bold text-gray-800 block mb-1">
                    Họ và Tên Khách Hàng <span className="text-rose-500">*</span>
                  </label>
                  <input
                    type="text"
                    required
                    value={customerName}
                    onChange={(e) => setCustomerName(e.target.value)}
                    placeholder="Ví dụ: Chị Mai Huỳnh"
                    className="w-full px-3 py-2.5 border rounded-xl bg-gray-50 focus:bg-white text-xs font-semibold focus:ring-2 focus:ring-emerald-500"
                  />
                </div>

                <div>
                  <label className="font-bold text-gray-800 block mb-1">
                    Số Điện Thoại Nhận Hàng <span className="text-rose-500">*</span>
                  </label>
                  <input
                    type="tel"
                    required
                    value={customerPhone}
                    onChange={(e) => setCustomerPhone(e.target.value)}
                    placeholder="0988.123.456"
                    className="w-full px-3 py-2.5 border rounded-xl bg-gray-50 focus:bg-white text-xs font-semibold font-mono focus:ring-2 focus:ring-emerald-500"
                  />
                </div>

                <div className="sm:col-span-2">
                  <label className="font-bold text-gray-800 block mb-1">
                    Địa Chỉ Giao Hàng & Nhận Tại Chành Xe
                  </label>
                  <input
                    type="text"
                    value={customerAddress}
                    onChange={(e) => setCustomerAddress(e.target.value)}
                    placeholder="Số nhà, đường, phường xã, TP hoặc Chành xe Tô Châu Q.5..."
                    className="w-full px-3 py-2.5 border rounded-xl bg-gray-50 focus:bg-white text-xs focus:ring-2 focus:ring-emerald-500"
                  />
                </div>

                <div>
                  <label className="font-bold text-gray-800 block mb-1">Ngày Giao Dự Kiến</label>
                  <input
                    type="date"
                    value={expectedDeliveryDate}
                    onChange={(e) => setExpectedDeliveryDate(e.target.value)}
                    className="w-full px-3 py-2.5 border rounded-xl bg-gray-50 focus:bg-white text-xs font-bold"
                  />
                </div>

                <div>
                  <label className="font-bold text-gray-800 block mb-1">Ghi Chú Đơn Hàng</label>
                  <input
                    type="text"
                    value={notes}
                    onChange={(e) => setNotes(e.target.value)}
                    placeholder="Giao chín ăn liền hoặc giao hàng xanh gửi biếu..."
                    className="w-full px-3 py-2.5 border rounded-xl bg-gray-50 focus:bg-white text-xs"
                  />
                </div>
              </div>

              {/* Nút chuyển sang Bước 2 */}
              <div className="pt-2 flex justify-end">
                <button
                  type="button"
                  onClick={() => {
                    if (!customerName.trim() || !customerPhone.trim()) {
                      alert('Vui lòng nhập Tên và Số điện thoại khách trước khi sang bước chọn sản phẩm');
                      return;
                    }
                    setCurrentStep(2);
                  }}
                  className="px-5 py-2.5 bg-emerald-800 text-white rounded-xl text-xs font-black flex items-center gap-2 hover:bg-emerald-900 active:scale-95 transition-all shadow-sm"
                >
                  <span>Tiếp theo: Chọn Sản Phẩm</span>
                  <ArrowRight className="w-4 h-4" />
                </button>
              </div>
            </div>
          )}

          {/* ========================================================= */}
          {/* BƯỚC 2: CHỌN SẢN PHẨM & BẢNG GIÁ 1 CHẠM                   */}
          {/* ========================================================= */}
          {currentStep === 2 && (
            <div className="space-y-3.5 animate-fadeIn">
              {/* Box Bảng Giá NADAIBADEN 1 Chạm */}
              <div className="bg-gradient-to-br from-emerald-900 to-teal-950 text-white p-3 sm:p-4 rounded-xl shadow-sm space-y-2.5">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-1.5">
                    <Zap className="w-4 h-4 text-amber-400 fill-amber-400" />
                    <h4 className="font-black text-xs uppercase tracking-tight text-emerald-100">
                      Bảng Giá NADAIBADEN (Chạm để thêm nhanh)
                    </h4>
                  </div>
                  <span className="text-[10px] text-emerald-300">Tự động khớp giá theo số lượng</span>
                </div>

                {/* Tabs danh mục */}
                <div className="flex items-center gap-1 overflow-x-auto pb-0.5 no-scrollbar text-xs">
                  {[
                    { id: 'all', label: 'Tất cả (11 mức giá)' },
                    { id: 'gift', label: '1. Hộp Quà' },
                    { id: 'loai1', label: '2. Loại 1' },
                    { id: 'loai2', label: '3. Loại 2' },
                    { id: 'loai3', label: '4. Loại 3' },
                    { id: 'other', label: '5. Thu Khác (Tự nhập)' },
                  ].map(cat => (
                    <button
                      key={cat.id}
                      type="button"
                      onClick={() => setSelectedQuickCategory(cat.id as any)}
                      className={`px-2.5 py-1 rounded-lg text-[11px] font-bold whitespace-nowrap transition-colors ${
                        selectedQuickCategory === cat.id
                          ? 'bg-amber-400 text-gray-950 shadow-xs'
                          : cat.id === 'other'
                            ? 'bg-amber-500/20 text-amber-200 hover:bg-amber-500/30 border border-amber-400/40'
                            : 'bg-white/10 text-white hover:bg-white/20'
                      }`}
                    >
                      {cat.label}
                    </button>
                  ))}
                </div>

                {/* Form Thu Khác / Bán Giá Tự Nhập (Không vốn HTX = 0đ) */}
                {selectedQuickCategory === 'other' ? (
                  <div className="bg-white/10 border border-amber-400/40 rounded-xl p-3 space-y-2.5 text-xs">
                    <div className="text-[11px] text-amber-200 font-semibold">
                      💡 Dùng cho đơn bán ngoài bảng giá / thu khác / không nhập qua HTX (Vốn mặc định 0 đ → hưởng trọn 100% doanh thu &amp; lợi nhuận).
                    </div>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                      <div>
                        <label className="block text-[10px] text-emerald-200 font-bold mb-1">Tên món / Nội dung thu *</label>
                        <input
                          type="text"
                          value={customItemName}
                          onChange={(e) => setCustomItemName(e.target.value)}
                          placeholder="VD: Bán ngoài hệ thống / Thu khác"
                          className="w-full px-2.5 py-1.5 rounded-lg bg-white text-gray-900 font-semibold text-xs"
                        />
                      </div>
                      <div>
                        <label className="block text-[10px] text-emerald-200 font-bold mb-1">Quy cách / Đơn vị</label>
                        <input
                          type="text"
                          value={customItemSpec}
                          onChange={(e) => setCustomItemSpec(e.target.value)}
                          placeholder="VD: Đơn tùy chỉnh, Gói, Phần..."
                          className="w-full px-2.5 py-1.5 rounded-lg bg-white text-gray-900 font-medium text-xs"
                        />
                      </div>
                      <div>
                        <label className="block text-[10px] text-amber-300 font-bold mb-1">Giá bán thu của khách (VNĐ) *</label>
                        <input
                          type="text"
                          inputMode="numeric"
                          value={customItemPrice}
                          onChange={(e) => setCustomItemPrice(e.target.value.replace(/[^\d]/g, ''))}
                          placeholder="VD: 400000"
                          className="w-full px-2.5 py-1.5 rounded-lg bg-white text-emerald-950 font-black text-xs"
                        />
                      </div>
                      <div>
                        <label className="block text-[10px] text-emerald-200 font-bold mb-1">Giá vốn HTX (để 0 nếu hưởng trọn)</label>
                        <input
                          type="text"
                          inputMode="numeric"
                          value={customItemCost}
                          onChange={(e) => setCustomItemCost(e.target.value.replace(/[^\d]/g, ''))}
                          placeholder="0"
                          className="w-full px-2.5 py-1.5 rounded-lg bg-white text-gray-900 font-bold text-xs"
                        />
                      </div>
                      <div>
                        <label className="block text-[10px] text-emerald-200 font-bold mb-1">Số lượng</label>
                        <input
                          type="number"
                          min={1}
                          value={customItemQty}
                          onChange={(e) => setCustomItemQty(Math.max(1, Number(e.target.value) || 1))}
                          className="w-full px-2.5 py-1.5 rounded-lg bg-white text-gray-900 font-bold text-xs"
                        />
                      </div>
                      <div>
                        <label className="block text-[10px] text-emerald-200 font-bold mb-1">Số Kg (nếu có, không bắt buộc)</label>
                        <input
                          type="number"
                          min={0}
                          step="0.5"
                          value={customItemWeightKg}
                          onChange={(e) => setCustomItemWeightKg(e.target.value)}
                          className="w-full px-2.5 py-1.5 rounded-lg bg-white text-gray-900 font-bold text-xs"
                        />
                      </div>
                    </div>

                    <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
                      <div className="text-[11px] text-amber-200 font-bold">
                        Thành tiền: {formatCurrency((Number(customItemPrice.replace(/[^\d]/g, '')) || 0) * Math.max(1, customItemQty))} • Vốn HTX: {formatCurrency(Number(customItemCost.replace(/[^\d]/g, '')) || 0)}
                      </div>
                      <div className="flex items-center gap-1.5">
                        <button
                          type="button"
                          onClick={() => handleAddCustomItem(false)}
                          className="px-3 py-1.5 rounded-lg bg-white/20 hover:bg-white/30 text-white font-bold text-xs transition-colors"
                        >
                          + Thêm vào đơn
                        </button>
                        <button
                          type="button"
                          onClick={() => handleAddCustomItem(true)}
                          className="px-3 py-1.5 rounded-lg bg-amber-400 hover:bg-amber-300 text-gray-950 font-black text-xs transition-colors shadow-xs"
                        >
                          ✓ Thêm &amp; Sang Thanh Toán
                        </button>
                      </div>
                    </div>
                  </div>
                ) : (
                  /* Grid 11 presets */
                  <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-2 max-h-56 overflow-y-auto pr-1">
                    {filteredPresets.map(preset => (
                      <button
                        key={preset.id}
                        type="button"
                        onClick={() => handleQuickSelect(preset)}
                        className="p-2 sm:p-2.5 rounded-xl bg-white/10 hover:bg-white/20 border border-white/15 text-left transition-all active:scale-95 group flex flex-col justify-between shadow-xs"
                      >
                        <div>
                          <div className="flex items-center justify-between">
                            <span className="text-[9px] font-black uppercase tracking-wider text-emerald-300">
                              {preset.categoryLabel}
                            </span>
                            <span className="text-[9px] text-amber-300 font-bold bg-black/20 px-1.5 py-0.2 rounded">
                              +{preset.qty} {preset.type === 'gift_box' ? 'hộp' : 'thùng'}
                            </span>
                          </div>
                          <div className="font-bold text-xs text-white truncate mt-1">
                            {preset.spec}
                          </div>
                          <div className="text-xs font-black text-amber-300 mt-1">
                            {preset.packageTotalNote}
                          </div>
                          <div className="text-[10px] text-emerald-200/90 font-medium">
                            ({preset.priceNote})
                          </div>
                        </div>

                        <div className="mt-2 pt-1 border-t border-white/10 text-[9px] text-emerald-100 flex items-center justify-between">
                          <span className="truncate">{preset.shipPolicy}</span>
                          <span className="text-amber-400 font-black ml-1">+Thêm</span>
                        </div>
                      </button>
                    ))}
                  </div>
                )}
              </div>

              {/* Danh sách sản phẩm trong giỏ */}
              <div className="space-y-2">
                <div className="flex items-center justify-between">
                  <h4 className="font-bold text-xs text-gray-900 uppercase">
                    Sản phẩm đã chọn ({items.length})
                  </h4>
                  <button
                    type="button"
                    onClick={() => handleQuickSelect(QUICK_PRESETS[2])}
                    className="text-[11px] font-bold text-emerald-800 hover:text-emerald-950 flex items-center gap-1"
                  >
                    <Plus className="w-3.5 h-3.5" /> Thêm thùng
                  </button>
                </div>

                {items.map((item, idx) => (
                  <div 
                    key={item.id}
                    className="p-3 bg-white border border-gray-200 rounded-xl shadow-xs flex items-center justify-between gap-2"
                  >
                    <div className="min-w-0 flex-1">
                      <div className="font-bold text-xs text-gray-900 flex items-center gap-1.5">
                        <span className={`px-1.5 py-0.2 rounded text-[10px] font-black uppercase ${
                          item.productType === 'other'
                            ? 'bg-amber-100 text-amber-900'
                            : 'bg-emerald-100 text-emerald-900'
                        }`}>
                          {item.productType === 'gift_box'
                            ? 'Hộp Quà'
                            : item.productType === 'other'
                              ? 'Thu Khác'
                              : `Loại ${item.productType.slice(-1)}`}
                        </span>
                        <span>{item.productName}</span>
                      </div>
                      <div className="text-[11px] text-gray-600 mt-1">
                        Quy cách: <strong>{item.packageSpec}</strong> • {item.productType === 'gift_box' ? (
                          <span>{item.quantity} hộp × {formatCurrency(item.unitPrice)}/hộp</span>
                        ) : item.productType === 'other' ? (
                          <span>
                            {item.quantity} × {formatCurrency(item.unitPrice)}
                            {item.totalWeight > 0 ? ` (${item.totalWeight}kg)` : ''}
                          </span>
                        ) : (
                          <span>{item.quantity} thùng ({item.totalWeight}kg) × {formatCurrency(item.unitPrice)}/kg</span>
                        )}
                      </div>
                      <div className="text-xs font-black text-emerald-950 mt-1 flex items-center gap-2">
                        <span>Thành tiền: {formatCurrency(item.totalPrice)}</span>
                        {item.productType === 'other' && (
                          <span className="text-[10px] font-bold text-emerald-700 bg-emerald-50 px-1.5 py-0.5 rounded border border-emerald-200">
                            Vốn HTX: {formatCurrency(item.totalCostPrice || 0)}
                          </span>
                        )}
                      </div>
                    </div>

                    {/* Stepper to dễ bấm ngón cái */}
                    <div className="flex items-center gap-1.5 shrink-0">
                      <button
                        type="button"
                        onClick={() => handleStepQuantity(idx, -1)}
                        className="w-8 h-8 rounded-lg bg-gray-100 hover:bg-gray-200 flex items-center justify-center font-bold active:scale-95 text-gray-700"
                        title="Giảm 1 kiện"
                      >
                        <Minus className="w-3.5 h-3.5" />
                      </button>
                      <span className="w-7 text-center font-black text-xs text-gray-900">
                        {item.quantity}
                      </span>
                      <button
                        type="button"
                        onClick={() => handleStepQuantity(idx, 1)}
                        className="w-8 h-8 rounded-lg bg-emerald-100 hover:bg-emerald-200 text-emerald-900 flex items-center justify-center font-bold active:scale-95"
                        title="Tăng 1 kiện"
                      >
                        <Plus className="w-3.5 h-3.5" />
                      </button>

                      <button
                        type="button"
                        onClick={() => handleRemoveItem(idx)}
                        className="p-1.5 text-gray-400 hover:text-rose-600 rounded ml-1"
                        title="Xóa món này"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  </div>
                ))}
              </div>

              {/* Điều hướng Bước 2 */}
              <div className="pt-2 flex items-center justify-between border-t border-gray-100">
                <button
                  type="button"
                  onClick={() => setCurrentStep(1)}
                  className="px-4 py-2 bg-gray-100 text-gray-700 rounded-xl text-xs font-bold flex items-center gap-1.5"
                >
                  <ArrowLeft className="w-3.5 h-3.5" />
                  <span>Quay lại Khách Hàng</span>
                </button>

                <button
                  type="button"
                  onClick={() => setCurrentStep(3)}
                  className="px-5 py-2.5 bg-emerald-800 text-white rounded-xl text-xs font-black flex items-center gap-2 hover:bg-emerald-900 active:scale-95 transition-all shadow-sm"
                >
                  <span>Tiếp theo: Thanh Toán</span>
                  <ArrowRight className="w-4 h-4" />
                </button>
              </div>
            </div>
          )}

          {/* ========================================================= */}
          {/* BƯỚC 3: TIỀN CỌC & TỔNG KẾT THANH TOÁN (KHÔNG PHÍ SHIP)  */}
          {/* ========================================================= */}
          {currentStep === 3 && (
            <div className="space-y-3.5 animate-fadeIn">
              {/* Box Thanh Toán & Trạng Thái Đơn Hàng */}
              <div className="bg-white p-3.5 sm:p-4 rounded-xl border border-gray-200/80 shadow-xs space-y-3">
                <h4 className="font-bold text-xs uppercase text-gray-900 flex items-center gap-1.5">
                  <CreditCard className="w-4 h-4 text-emerald-700" /> Thanh Toán & Trạng Thái Đơn
                </h4>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
                  <div>
                    <label className="font-semibold text-gray-700 block mb-1">Trạng Thái Đơn (3 Bước Gọn)</label>
                    <select
                      value={status}
                      onChange={(e) => {
                        const next = e.target.value as OrderStatus;
                        setStatus(next);
                        if (next === 'delivered' && depositAmount < totalPayableByCustomer && totalPayableByCustomer > 0) {
                          setDepositAmount(totalPayableByCustomer);
                        }
                      }}
                      className="w-full px-3 py-2 border rounded-lg bg-gray-50 font-bold"
                    >
                      <option value="pending">1. Chờ đặt cọc</option>
                      <option value="deposited">2. Đã cọc • Chờ giao</option>
                      <option value="delivered">3. Đã giao &amp; Thanh toán</option>
                      <option value="cancelled">Đã hủy đơn</option>
                    </select>
                  </div>

                  <div>
                    <label className="font-semibold text-gray-700 block mb-1">Phương Thức Thanh Toán</label>
                    <select
                      value={paymentMethod}
                      onChange={(e) => setPaymentMethod(e.target.value as any)}
                      className="w-full px-3 py-2 border rounded-lg bg-gray-50 font-bold"
                    >
                      <option value="bank_transfer">Chuyển Khoản (MBBank - HO KINH DOANH TAYNA)</option>
                      <option value="cash">Tiền Mặt</option>
                      <option value="momo">Ví MoMo / ZaloPay</option>
                    </select>
                  </div>

                  {/* GIẢM GIÁ / CHIẾT KHẤU CHO KHÁCH */}
                  <div className="sm:col-span-2 p-3 bg-rose-50/50 rounded-xl border border-rose-200/80 space-y-2">
                    <div className="flex items-center justify-between">
                      <label className="font-bold text-rose-900 flex items-center gap-1.5 text-xs">
                        <Tag className="w-3.5 h-3.5 text-rose-600" /> Giảm Giá / Chiết Khấu Cho Khách (VNĐ)
                      </label>
                      {discountAmount > 0 && (
                        <span className="text-[11px] font-bold text-rose-700 bg-rose-100/80 px-2 py-0.5 rounded-full">
                          Đã giảm: -{formatCurrency(discountAmount)}
                        </span>
                      )}
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                      <div>
                        <input
                          type="number"
                          step={10000}
                          min={0}
                          max={totalItemAmount}
                          value={discountAmount || ''}
                          onChange={(e) => setDiscountAmount(Math.max(0, Math.min(totalItemAmount, Number(e.target.value) || 0)))}
                          placeholder="Nhập số tiền giảm (VNĐ)..."
                          className="w-full px-3 py-2 border border-rose-300 rounded-lg font-black text-sm text-rose-950 bg-white placeholder:text-gray-400 placeholder:font-normal focus:ring-2 focus:ring-rose-400"
                        />
                      </div>
                      <div>
                        <input
                          type="text"
                          value={discountNote}
                          onChange={(e) => setDiscountNote(e.target.value)}
                          placeholder="Lý do giảm (VD: Khách quen, Hỗ trợ ship, Bớt lẻ...)"
                          className="w-full px-3 py-2 border border-rose-200 rounded-lg text-xs text-gray-800 bg-white focus:ring-2 focus:ring-rose-400"
                        />
                      </div>
                    </div>

                    {/* Phím bấm giảm nhanh */}
                    <div className="flex flex-wrap items-center gap-1.5 pt-1">
                      <button
                        type="button"
                        onClick={() => { setDiscountAmount(0); setDiscountNote(''); }}
                        className={`px-2 py-1 rounded-md text-[11px] font-semibold border transition-all ${
                          discountAmount === 0 
                            ? 'bg-rose-700 text-white border-rose-800 shadow-xs' 
                            : 'bg-white text-gray-700 border-gray-200 hover:bg-gray-100'
                        }`}
                      >
                        0đ (Không giảm)
                      </button>
                      <button
                        type="button"
                        onClick={() => { setDiscountAmount(20000); if (!discountNote) setDiscountNote('Khách quen'); }}
                        className="px-2 py-1 bg-white hover:bg-rose-100 text-rose-900 rounded-md text-[11px] font-bold border border-rose-200"
                      >
                        -20k
                      </button>
                      <button
                        type="button"
                        onClick={() => { setDiscountAmount(50000); if (!discountNote) setDiscountNote('Ưu đãi'); }}
                        className="px-2 py-1 bg-white hover:bg-rose-100 text-rose-900 rounded-md text-[11px] font-bold border border-rose-200"
                      >
                        -50k
                      </button>
                      <button
                        type="button"
                        onClick={() => { setDiscountAmount(100000); if (!discountNote) setDiscountNote('Khách sỉ'); }}
                        className="px-2 py-1 bg-white hover:bg-rose-100 text-rose-900 rounded-md text-[11px] font-bold border border-rose-200"
                      >
                        -100k
                      </button>
                      <button
                        type="button"
                        onClick={() => { 
                          const val = Math.round((totalItemAmount * 0.05) / 1000) * 1000;
                          setDiscountAmount(val);
                          if (!discountNote) setDiscountNote('Chiết khấu 5%');
                        }}
                        className="px-2 py-1 bg-white hover:bg-rose-100 text-rose-900 rounded-md text-[11px] font-bold border border-rose-200"
                      >
                        -5%
                      </button>
                      <button
                        type="button"
                        onClick={() => { 
                          const val = Math.round((totalItemAmount * 0.1) / 1000) * 1000;
                          setDiscountAmount(val);
                          if (!discountNote) setDiscountNote('Chiết khấu 10%');
                        }}
                        className="px-2 py-1 bg-white hover:bg-rose-100 text-rose-900 rounded-md text-[11px] font-bold border border-rose-200"
                      >
                        -10%
                      </button>
                      {totalItemAmount % 100000 > 0 && (
                        <button
                          type="button"
                          onClick={() => {
                            const remainder = totalItemAmount % 100000;
                            setDiscountAmount(remainder);
                            if (!discountNote) setDiscountNote('Bớt số lẻ');
                          }}
                          className="px-2 py-1 bg-amber-50 hover:bg-amber-100 text-amber-900 rounded-md text-[11px] font-bold border border-amber-300"
                        >
                          Bớt lẻ ({formatCurrency(totalItemAmount % 100000)})
                        </button>
                      )}
                    </div>
                  </div>

                  <div className="sm:col-span-2">
                    <label className="font-semibold text-gray-700 block mb-1">
                      Số Tiền Cọc Nhận Trước (VNĐ)
                    </label>
                    <input
                      type="number"
                      step={50000}
                      value={depositAmount}
                      onChange={(e) => setDepositAmount(Number(e.target.value))}
                      className="w-full px-3 py-2 border rounded-lg font-black text-sm text-emerald-950 bg-emerald-50/50"
                    />

                    {/* Phím tắt cọc & hoàn tất nhanh */}
                    <div className="flex flex-wrap items-center gap-1.5 mt-1.5">
                      <button
                        type="button"
                        onClick={() => {
                          setDepositAmount(0);
                          if (!editingOrder) setStatus('pending');
                        }}
                        className="px-2.5 py-1 bg-gray-100 hover:bg-gray-200 rounded-lg text-[11px] font-semibold text-gray-700"
                      >
                        0đ (Chưa cọc)
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          setDepositAmount(Math.round(totalPayableByCustomer * 0.5));
                          if (status === 'pending') setStatus('deposited');
                        }}
                        className="px-2.5 py-1 bg-amber-50 hover:bg-amber-100 text-amber-900 rounded-lg text-[11px] font-bold border border-amber-200"
                      >
                        Cọc 50% ({formatCurrency(Math.round(totalPayableByCustomer * 0.5))})
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          setDepositAmount(totalPayableByCustomer);
                          if (status === 'pending') setStatus('deposited');
                        }}
                        className="px-2.5 py-1 bg-teal-50 hover:bg-teal-100 text-teal-900 rounded-lg text-[11px] font-bold border border-teal-200"
                      >
                        Cọc 100% (Chờ giao)
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          setDepositAmount(totalPayableByCustomer);
                          setStatus('delivered');
                        }}
                        className="px-2.5 py-1 bg-emerald-700 hover:bg-emerald-800 text-white rounded-lg text-[11px] font-bold shadow-xs"
                      >
                        ✓ Giao &amp; Thu Đủ Ngay
                      </button>
                    </div>
                  </div>
                </div>

                {/* Tóm tắt tài chính chuẩn: Tiền hàng, Giảm giá, Tổng tiền, Tiền cọc, Công nợ */}
                <div className="p-3 bg-gray-50 rounded-xl space-y-1.5 border border-gray-200 text-xs mt-2">
                  <div className="flex justify-between text-gray-700 font-semibold">
                    <span>Tổng tiền hàng (Doanh số):</span>
                    <span className="font-black text-gray-950">{formatCurrency(totalItemAmount)}</span>
                  </div>
                  {discountAmount > 0 && (
                    <div className="flex justify-between text-rose-600 font-semibold">
                      <span>- Giảm giá / Chiết khấu {discountNote ? `(${discountNote})` : ''}:</span>
                      <span className="font-black">-{formatCurrency(discountAmount)}</span>
                    </div>
                  )}
                  <div className="flex justify-between text-gray-900 font-black text-sm pt-1 border-t border-gray-200">
                    <span>Tổng khách thanh toán:</span>
                    <span className="text-emerald-950">{formatCurrency(totalPayableByCustomer)}</span>
                  </div>
                  <div className="flex justify-between text-indigo-700 font-semibold pt-1">
                    <span>Đã nhận cọc:</span>
                    <span>{formatCurrency(depositAmount)}</span>
                  </div>
                  <div className="flex justify-between text-rose-600 font-black text-sm pt-1 border-t border-gray-200">
                    <span>Còn phải thu (Công nợ):</span>
                    <span>{formatCurrency(remainingBalance)}</span>
                  </div>
                </div>
              </div>

              {/* Ghi chú đơn hàng */}
              <div className="bg-white p-3.5 sm:p-4 rounded-xl border border-gray-200/80 shadow-xs space-y-1.5">
                <label className="font-bold text-xs uppercase text-gray-900 block">
                  Ghi Chú Đơn Hàng
                </label>
                <textarea
                  rows={2}
                  value={notes}
                  onChange={(e) => setNotes(e.target.value)}
                  placeholder="Ghi chú nội bộ cho đơn hàng này..."
                  className="w-full px-3 py-2 border rounded-lg text-xs bg-gray-50 focus:bg-white"
                />
              </div>

              {/* Điều hướng Bước 3 & Nút Lưu */}
              <div className="pt-2 flex items-center justify-between border-t border-gray-100">
                <button
                  type="button"
                  onClick={() => setCurrentStep(2)}
                  className="px-4 py-2 bg-gray-100 text-gray-700 rounded-xl text-xs font-bold flex items-center gap-1.5"
                >
                  <ArrowLeft className="w-3.5 h-3.5" />
                  <span>Quay lại Sản Phẩm</span>
                </button>

                <button
                  type="submit"
                  className="px-6 py-2.5 bg-emerald-700 hover:bg-emerald-800 text-white rounded-xl text-xs font-black shadow-md active:scale-95 transition-all flex items-center gap-1.5"
                >
                  <Check className="w-4 h-4" />
                  <span>{editingOrder ? 'Cập Nhật Đơn Hàng' : 'Hoàn Tất & Lưu Đơn Hàng'}</span>
                </button>
              </div>
            </div>
          )}
        </form>
      </div>
    </div>
  );
};
