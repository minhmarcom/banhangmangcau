/**
 * Tiện ích in ấn hóa đơn K80 chuyên nghiệp cho ứng dụng TAYNA (POS-80 Thermal Printer)
 * Hỗ trợ mở cửa sổ in riêng biệt (Print Window) hoặc luồng in Iframe cô lập,
 * triệt tiêu hoàn toàn lỗi lệch khổ giấy, lỗi trang trắng, lỗi bị co nhỏ hoặc tràn lề trên máy Mac/Windows.
 */

export const printK80Element = (element: HTMLElement, title: string = 'Hóa đơn TAYNA') => {
  if (typeof window === 'undefined' || !element) return;

  const billContentHtml = element.innerHTML;

  const fullPrintHtml = `<!DOCTYPE html>
<html lang="vi">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>${title}</title>
  <style>
    /* THIẾT LẬP KHỔ GIẤY IN NHIỆT K80 (80MM ROLL) */
    @page {
      margin: 0mm;
      size: auto;
    }
    @media print {
      @page {
        margin: 0mm;
        size: auto;
      }
      html, body {
        width: 80mm !important;
        min-width: 80mm !important;
        max-width: 80mm !important;
        margin: 0 !important;
        padding: 0 !important;
        background: #ffffff !important;
        color: #000000 !important;
        -webkit-print-color-adjust: exact !important;
        print-color-adjust: exact !important;
      }
      .no-print {
        display: none !important;
      }
      #receipt-wrapper {
        width: 72mm !important;
        max-width: 72mm !important;
        margin: 0 auto !important;
        padding: 2mm 0mm !important;
      }
    }

    * {
      box-sizing: border-box !important;
      -webkit-print-color-adjust: exact !important;
      print-color-adjust: exact !important;
    }

    html, body {
      margin: 0;
      padding: 0;
      background: #f1f5f9;
      color: #0f172a;
      font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, "Helvetica Neue", Arial, sans-serif;
      font-size: 12.5px;
      line-height: 1.5;
    }

    body {
      display: flex;
      flex-direction: column;
      align-items: center;
      min-height: 100vh;
    }

    /* THANH ĐIỀU HƯỚNG TIỆN ÍCH TRÊN MÀN HÌNH (ẨN KHI IN) */
    .no-print-bar {
      position: sticky;
      top: 0;
      width: 100%;
      background: #064e3b;
      color: #ffffff;
      padding: 10px 16px;
      display: flex;
      justify-content: space-between;
      align-items: center;
      box-shadow: 0 2px 8px rgba(0,0,0,0.2);
      z-index: 100;
    }

    .btn-print {
      background: #10b981;
      color: #ffffff;
      border: none;
      padding: 7px 16px;
      border-radius: 8px;
      font-weight: 800;
      cursor: pointer;
      font-size: 13px;
      display: flex;
      align-items: center;
      gap: 6px;
      transition: background 0.2s;
    }

    .btn-print:hover {
      background: #059669;
    }

    .btn-close {
      background: rgba(255,255,255,0.15);
      color: #ffffff;
      border: 1px solid rgba(255,255,255,0.3);
      padding: 7px 14px;
      border-radius: 8px;
      font-weight: 600;
      cursor: pointer;
      font-size: 12px;
      margin-left: 8px;
    }

    .btn-close:hover {
      background: rgba(255,255,255,0.25);
    }

    /* VÙNG CHỨA HÓA ĐƠN KHỔ 80MM CHUẨN MỰC */
    #receipt-wrapper {
      width: 80mm;
      max-width: 80mm;
      background: #ffffff;
      margin: 16px auto;
      padding: 4mm 4mm 8mm 4mm;
      box-shadow: 0 4px 16px rgba(0,0,0,0.08);
      border-radius: 4px;
    }

    img {
      max-width: 100%;
      height: auto;
      display: block;
    }
  </style>
</head>
<body>
  <div class="no-print-bar no-print">
    <div style="font-size: 13px; font-weight: 800; display: flex; align-items: center; gap: 6px;">
      <span>🖨️ In Hóa Đơn K80 TAYNA</span>
    </div>
    <div style="display: flex; align-items: center;">
      <button class="btn-print" onclick="window.print()">
        <span>In Lại</span>
      </button>
      <button class="btn-close" onclick="window.close()">Đóng</button>
    </div>
  </div>

  <div id="receipt-wrapper">
    ${billContentHtml}
  </div>

  <script>
    // Đợi nạp font và ảnh rồi tự động mở hộp thoại in của máy in
    window.addEventListener('load', function() {
      setTimeout(function() {
        try {
          window.focus();
          window.print();
        } catch(e) {
          console.error(e);
        }
      }, 350);
    });
  </script>
</body>
</html>`;

  // 1. Thử mở cửa sổ in chuyên dụng (Window Popup) - Chuẩn POS tốt nhất
  try {
    const printWindow = window.open('', '_blank', 'width=420,height=720,left=250,top=80');
    if (printWindow) {
      printWindow.document.open();
      printWindow.document.write(fullPrintHtml);
      printWindow.document.close();
      return;
    }
  } catch (err) {
    console.warn('Popup blocked, using hidden iframe print fallback', err);
  }

  // 2. Fallback sang Iframe nếu popup bị trình duyệt chặn
  try {
    let iframe = document.getElementById('tayna-k80-print-iframe') as HTMLIFrameElement;
    if (!iframe) {
      iframe = document.createElement('iframe');
      iframe.id = 'tayna-k80-print-iframe';
      iframe.style.position = 'fixed';
      iframe.style.top = '0';
      iframe.style.left = '0';
      iframe.style.width = '80mm';
      iframe.style.height = '100vh';
      iframe.style.opacity = '0';
      iframe.style.zIndex = '-9999';
      iframe.style.pointerEvents = 'none';
      iframe.style.border = 'none';
      document.body.appendChild(iframe);
    }

    const doc = iframe.contentWindow?.document || iframe.contentDocument;
    if (doc) {
      doc.open();
      doc.write(fullPrintHtml);
      doc.close();

      setTimeout(() => {
        try {
          iframe.contentWindow?.focus();
          iframe.contentWindow?.print();
        } catch (e) {
          window.print();
        }
      }, 300);
      return;
    }
  } catch (frameErr) {
    console.error('Iframe fallback failed', frameErr);
  }

  // 3. Fallback cuối cùng
  window.print();
};
