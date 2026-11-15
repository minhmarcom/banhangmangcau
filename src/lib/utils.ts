import { type ClassValue, clsx } from "clsx";
import { twMerge } from "tailwind-merge";
import { OrderStatus, PaymentStatus, ShippingPayer, UserRole } from "@/types";

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

export function formatCurrency(amount: number | undefined | null): string {
  if (amount === undefined || amount === null || isNaN(amount)) return '0 đ';
  return new Intl.NumberFormat('vi-VN').format(amount) + ' đ';
}

export function formatDate(dateString: string | undefined | null): string {
  if (!dateString) return '-';
  try {
    const date = new Date(dateString);
    if (isNaN(date.getTime())) return dateString;
    return new Intl.DateTimeFormat('vi-VN', {
      day: '2-digit',
      month: '2-digit',
      year: 'numeric'
    }).format(date);
  } catch {
    return dateString;
  }
}

export function formatDateTime(dateString: string | undefined | null): string {
  if (!dateString) return '-';
  try {
    const date = new Date(dateString);
    if (isNaN(date.getTime())) return dateString;
    return new Intl.DateTimeFormat('vi-VN', {
      day: '2-digit',
      month: '2-digit',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit'
    }).format(date);
  } catch {
    return dateString;
  }
}

export function getOrderStatusBadge(status: OrderStatus) {
  switch (status) {
    case 'pending':
      return { label: 'Chờ xác nhận', color: 'bg-amber-100 text-amber-900 border-amber-300' };
    case 'awaiting_deposit':
      return { label: 'Chờ đặt cọc', color: 'bg-orange-100 text-orange-900 border-orange-300' };
    case 'deposited':
      return { label: 'Đã đặt cọc', color: 'bg-teal-100 text-teal-900 border-teal-300' };
    case 'awaiting_shipment':
    case 'processing':
      return { label: 'Chờ giao (đóng hàng)', color: 'bg-blue-100 text-blue-900 border-blue-300' };
    case 'shipping':
      return { label: 'Đang giao hàng', color: 'bg-indigo-100 text-indigo-900 border-indigo-300' };
    case 'delivered':
      return { label: 'Đã giao hàng', color: 'bg-emerald-100 text-emerald-900 border-emerald-300' };
    case 'fully_paid':
      return { label: 'Đã thanh toán đủ', color: 'bg-emerald-600 text-white border-emerald-700' };
    case 'cancelled':
      return { label: 'Đã hủy đơn', color: 'bg-rose-100 text-rose-900 border-rose-300' };
    case 'refunded':
      return { label: 'Hoàn tiền', color: 'bg-purple-100 text-purple-900 border-purple-300' };
    default:
      return { label: status, color: 'bg-gray-100 text-gray-800 border-gray-300' };
  }
}

export function getPaymentStatusBadge(status: PaymentStatus) {
  switch (status) {
    case 'unpaid':
      return { label: 'Chưa đặt cọc', color: 'bg-rose-50 text-rose-700 border-rose-200' };
    case 'partial_deposit':
      return { label: 'Đã cọc một phần', color: 'bg-amber-50 text-amber-700 border-amber-200' };
    case 'partial_paid':
      return { label: 'Đã thanh toán một phần', color: 'bg-blue-50 text-blue-700 border-blue-200' };
    case 'fully_paid':
      return { label: 'Đã thanh toán đủ', color: 'bg-emerald-50 text-emerald-700 border-emerald-200' };
    case 'refunded':
      return { label: 'Đã hoàn tiền', color: 'bg-purple-50 text-purple-700 border-purple-200' };
    default:
      return { label: status, color: 'bg-gray-50 text-gray-700 border-gray-200' };
  }
}

export function getShippingPayerBadge(payer: ShippingPayer) {
  switch (payer) {
    case 'customer':
      return { label: 'Khách chịu phí', color: 'text-amber-700 bg-amber-50' };
    case 'tayna':
      return { label: 'TAYNA chịu cước', color: 'text-emerald-700 bg-emerald-50' };
    case 'free_promo':
      return { label: 'Freeship ưu đãi', color: 'text-blue-700 bg-blue-50' };
  }
}

export function getRoleBadge(role: UserRole | 'admin' | 'staff') {
  switch (role) {
    case 'owner':
    case 'admin':
      return { label: 'Chủ DN (Owner)', color: 'bg-emerald-100 text-emerald-900 border-emerald-300' };
    case 'manager':
      return { label: 'Quản lý (Manager)', color: 'bg-blue-100 text-blue-900 border-blue-300' };
    case 'sales':
      return { label: 'Bán hàng (Sales)', color: 'bg-purple-100 text-purple-900 border-purple-300' };
    case 'delivery':
      return { label: 'Giao vận (Delivery)', color: 'bg-amber-100 text-amber-900 border-amber-300' };
    case 'accountant':
      return { label: 'Kế toán (Accountant)', color: 'bg-teal-100 text-teal-900 border-teal-300' };
    default:
      return { label: 'Nhân viên (Staff)', color: 'bg-gray-100 text-gray-800 border-gray-300' };
  }
}

// Client-side image compression to optimize mobile performance and keep storage lean
export async function compressImage(file: File, maxWidth = 1200, quality = 0.75): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.readAsDataURL(file);
    reader.onload = (event) => {
      const img = new Image();
      img.src = event.target?.result as string;
      img.onload = () => {
        const canvas = document.createElement('canvas');
        let width = img.width;
        let height = img.height;

        if (width > maxWidth) {
          height = Math.round((height * maxWidth) / width);
          width = maxWidth;
        }

        canvas.width = width;
        canvas.height = height;

        const ctx = canvas.getContext('2d');
        if (!ctx) {
          resolve(event.target?.result as string);
          return;
        }

        ctx.drawImage(img, 0, 0, width, height);
        // Compress as JPEG
        const compressedDataUrl = canvas.toDataURL('image/jpeg', quality);
        resolve(compressedDataUrl);
      };
      img.onerror = () => resolve(event.target?.result as string);
    };
    reader.onerror = (error) => reject(error);
  });
}
