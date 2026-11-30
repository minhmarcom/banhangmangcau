/**
 * Tiện ích in ấn chuyên dụng chuẩn máy in nhiệt K80 (80mm Thermal Printer)
 * Hoạt động độc lập qua isolated iframe, triệt tiêu hoàn toàn lỗi lệch khổ giấy,
 * lỗi trang trắng, lỗi bị đẩy xuống trang 2, và không bị ảnh hưởng bởi modal backdrop.
 */

export const printK80Element = (element: HTMLElement, title: string = 'Hóa đơn TAYNA') => {
  if (typeof window === 'undefined') return;

  try {
    // 1. Tìm hoặc tạo hidden iframe dùng riêng cho việc in ấn
    let iframe = document.getElementById('tayna-k80-print-iframe') as HTMLIFrameElement;
    if (!iframe) {
      iframe = document.createElement('iframe');
      iframe.id = 'tayna-k80-print-iframe';
      iframe.style.position = 'fixed';
      iframe.style.right = '0';
      iframe.style.bottom = '0';
      iframe.style.width = '0';
      iframe.style.height = '0';
      iframe.style.border = '0';
      iframe.style.visibility = 'hidden';
      iframe.style.pointerEvents = 'none';
      document.body.appendChild(iframe);
    }

    const doc = iframe.contentWindow?.document || iframe.contentDocument;
    if (!doc) {
      window.print();
      return;
    }

    // 2. Clone phần tử bill và chuẩn hóa kích thước 100% khớp lọt lòng khổ K80
    const clone = element.cloneNode(true) as HTMLElement;
    clone.id = 'tayna-k80-bill-print-target';
    clone.style.width = '100%';
    clone.style.maxWidth = '100%';
    clone.style.minWidth = '0';
    clone.style.margin = '0 auto';
    clone.style.padding = '0';
    clone.style.border = 'none';
    clone.style.boxShadow = 'none';
    clone.style.backgroundColor = '#ffffff';

    // Đảm bảo mọi phần tử con đều hiển thị rõ ràng, không bị overflow hidden
    const allChildren = clone.querySelectorAll('*');
    allChildren.forEach((child) => {
      const htmlChild = child as HTMLElement;
      htmlChild.style.overflow = 'visible';
      htmlChild.style.maxHeight = 'none';
    });

    // 3. Viết HTML hoàn chỉnh vào iframe với định dạng in ấn nhiệt chuẩn mực
    doc.open();
    doc.write(`
      <!DOCTYPE html>
      <html lang="vi">
      <head>
        <meta charset="utf-8">
        <title>${title}</title>
        <style>
          @page {
            size: 80mm auto;
            margin: 0mm;
          }
          @media print {
            @page {
              size: 80mm auto;
              margin: 0mm;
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
          }
          * {
            box-sizing: border-box !important;
            -webkit-print-color-adjust: exact !important;
            print-color-adjust: exact !important;
          }
          html, body {
            margin: 0 auto;
            padding: 0;
            background: #ffffff;
            color: #0f172a;
            font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, "Helvetica Neue", Arial, sans-serif;
            font-size: 12px;
            line-height: 1.5;
            width: 80mm;
          }
          body {
            padding: 3mm 4mm 6mm 4mm;
            width: 80mm;
          }
          img {
            max-width: 100%;
            height: auto;
            display: block;
          }
          table {
            width: 100%;
            border-collapse: collapse;
          }
        </style>
      </head>
      <body>
        ${clone.outerHTML}
      </body>
      </html>
    `);
    doc.close();

    // 4. Đợi nạp font và hình ảnh hoàn tất rồi gọi in
    const triggerPrint = () => {
      try {
        iframe.contentWindow?.focus();
        iframe.contentWindow?.print();
      } catch (e) {
        console.warn('Iframe print failed, falling back to window.print', e);
        window.print();
      }
    };

    if (iframe.contentWindow?.document.fonts?.ready) {
      iframe.contentWindow.document.fonts.ready.then(() => {
        setTimeout(triggerPrint, 150);
      }).catch(() => {
        setTimeout(triggerPrint, 250);
      });
    } else {
      setTimeout(triggerPrint, 250);
    }
  } catch (err) {
    console.error('Error executing printK80Element:', err);
    window.print();
  }
};
