import type { Metadata, Viewport } from 'next';
import './globals.css';

// Tắt hoàn toàn tính năng pinch-zoom trên mobile và khóa tỷ lệ 1.0 cố định
export const viewport: Viewport = {
  width: 'device-width',
  initialScale: 1,
  maximumScale: 1,
  userScalable: false,
  viewportFit: 'cover',
};

export const metadata: Metadata = {
  title: 'TAYNA bán hàng',
  description: 'Hệ thống Quản lý Bán hàng & Nông sản TAYNA - Mãng Cầu Bà Đen',
  icons: {
    icon: [
      { url: '/favicon.ico', sizes: 'any' },
      { url: '/favicon.png', type: 'image/png' },
    ],
    apple: '/apple-touch-icon.png',
  },
  openGraph: {
    title: 'TAYNA bán hàng',
    description: 'Hệ thống Quản lý Bán hàng & Nông sản TAYNA - Mãng Cầu Bà Đen',
    url: 'https://bh.mangcaubaden.vn',
    siteName: 'TAYNA bán hàng',
    images: [
      {
        url: 'https://bh.mangcaubaden.vn/thumbnail.jpg',
        width: 1024,
        height: 1024,
        alt: 'TAYNA bán hàng - Mãng Cầu Bà Đen',
      },
    ],
    locale: 'vi_VN',
    type: 'website',
  },
  robots: {
    index: false,
    follow: false,
    nocache: true,
    googleBot: {
      index: false,
      follow: false,
      noimageindex: true,
      'max-video-preview': -1,
      'max-image-preview': 'none',
      'max-snippet': -1,
    },
  },
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="vi" className="w-full max-w-full overflow-x-hidden">
      <head>
        <link rel="icon" href="/favicon.ico" sizes="any" />
        <link rel="icon" href="/favicon.png" type="image/png" />
        <link rel="apple-touch-icon" href="/apple-touch-icon.png" />
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="anonymous" />
        <link
          rel="stylesheet"
          href="https://fonts.googleapis.com/css2?family=Roboto:wght@400;500;700;900&display=swap"
        />
        <meta property="og:title" content="TAYNA bán hàng" />
        <meta property="og:description" content="Hệ thống Quản lý Bán hàng & Nông sản TAYNA - Mãng Cầu Bà Đen" />
        <meta property="og:image" content="https://bh.mangcaubaden.vn/thumbnail.jpg" />
        <meta property="og:image:width" content="1024" />
        <meta property="og:image:height" content="1024" />
        <meta name="robots" content="noindex, nofollow, noarchive, nosnippet" />
        <meta name="googlebot" content="noindex, nofollow, noarchive, nosnippet" />
        <meta name="format-detection" content="telephone=no" />
      </head>
      <body className="min-h-screen w-full max-w-full overflow-x-hidden bg-slate-900 text-slate-100 antialiased selection:bg-emerald-600 selection:text-white">
        {children}
      </body>
    </html>
  );
}
