import type { Metadata } from 'next';
import './globals.css';

export const metadata: Metadata = {
  title: 'TAYNA – MÃNG CẦU BÀ ĐEN | Quản Lý Kinh Doanh & In Bill K80',
  description: 'Hệ thống quản lý kinh doanh chuyên nghiệp dành cho thương hiệu TAYNA – Mãng Cầu Bà Đen Tây Ninh. Tự động tính doanh thu, giá vốn HTX, lợi nhuận và xuất phiếu in nhiệt K80.',
  keywords: 'tayna, mang cau ba den, tay ninh, quan ly don hang, in bill k80, gia von htx',
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="vi">
      <body className="min-h-screen bg-slate-50 text-slate-900">
        {children}
      </body>
    </html>
  );
}
