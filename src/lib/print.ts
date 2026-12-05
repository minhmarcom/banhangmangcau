/**
 * Tiện ích in ấn & xuất hóa đơn chuyên nghiệp cho ứng dụng TAYNA
 * Hỗ trợ đa khổ giấy: K80 (80mm), K58 (58mm), Tem nhãn 3x6" (app PDF Print), Tem 4x6", và A4.
 * Tích hợp xuất PDF chuẩn khổ kích thước thật để ứng dụng "PDF Print" trên điện thoại
 * có thể sử dụng tính năng "Cắt Smart" (Smart Crop) tự động và in nhiệt không lệch lề.
 */

import html2canvas from 'html2canvas';
import { jsPDF } from 'jspdf';

export type PaperSize = 'k80' | 'k58' | 'label3x6' | 'label4x6' | 'a4';

export interface PaperSizeOption {
  id: PaperSize;
  name: string;
  shortName: string;
  widthMm: number;
  heightMm?: number;
  previewWidthPx: number;
  description: string;
}

export const PAPER_SIZES: PaperSizeOption[] = [
  {
    id: 'k80',
    name: 'Khổ giấy 80mm (K80 - Mặc định)',
    shortName: 'K80 (80mm)',
    widthMm: 80,
    previewWidthPx: 380,
    description: 'Chuẩn máy in bill nhiệt cuộn POS-80'
  },
  {
    id: 'label3x6',
    name: 'Khổ tem 3x6 inch (76x152mm - Cắt Smart)',
    shortName: 'Tem 3x6"',
    widthMm: 76.2,
    heightMm: 152.4,
    previewWidthPx: 360,
    description: 'Chuẩn app PDF Print / Cắt Smart trên điện thoại'
  },
  {
    id: 'k58',
    name: 'Khổ giấy 58mm (K58 - Mini)',
    shortName: 'K58 (58mm)',
    widthMm: 58,
    previewWidthPx: 300,
    description: 'Máy in bill nhiệt mini cầm tay'
  },
  {
    id: 'label4x6',
    name: 'Khổ tem 4x6 inch (100x150mm)',
    shortName: 'Tem 4x6"',
    widthMm: 101.6,
    heightMm: 152.4,
    previewWidthPx: 420,
    description: 'Tem vận chuyển bưu cục / A6'
  },
  {
    id: 'a4',
    name: 'Khổ giấy 210mm (A4 - Dọc)',
    shortName: 'A4 (210mm)',
    widthMm: 210,
    heightMm: 297,
    previewWidthPx: 460,
    description: 'Máy in văn phòng thông thường'
  }
];

const getPrintStylesForSize = (paperSize: PaperSize) => {
  switch (paperSize) {
    case 'k58':
      return {
        pageSize: '58mm auto',
        bodyWidth: '58mm',
        extraCss: `
          #receipt-wrapper { 
            width: 100% !important; 
            max-width: 100% !important; 
            margin: 0 !important; 
            padding: 1.5mm 2mm !important;
            box-shadow: none !important;
            border-radius: 0 !important;
            font-size: 10px !important;
          }
        `
      };
    case 'label3x6':
      return {
        pageSize: '76mm 152mm',
        bodyWidth: '76mm',
        extraCss: `
          #receipt-wrapper { 
            width: 100% !important; 
            max-width: 100% !important; 
            margin: 0 !important; 
            padding: 2mm 3mm !important;
            box-shadow: none !important;
            border-radius: 0 !important;
          }
        `
      };
    case 'label4x6':
      return {
        pageSize: '100mm 150mm',
        bodyWidth: '100mm',
        extraCss: `
          #receipt-wrapper { 
            width: 100% !important; 
            max-width: 100% !important; 
            margin: 0 !important; 
            padding: 2mm 3.5mm !important;
            box-shadow: none !important;
            border-radius: 0 !important;
          }
        `
      };
    case 'a4':
      return {
        pageSize: 'A4 portrait',
        bodyWidth: '100%',
        extraCss: `
          #receipt-wrapper { 
            width: 130mm !important; 
            max-width: 130mm !important; 
            margin: 20px auto !important; 
            padding: 10mm !important; 
            border: 1px solid #cbd5e1 !important;
            border-radius: 8px !important;
          }
        `
      };
    case 'k80':
    default:
      return {
        pageSize: '80mm auto',
        bodyWidth: '80mm',
        extraCss: `
          #receipt-wrapper { 
            width: 100% !important; 
            max-width: 100% !important; 
            margin: 0 !important; 
            padding: 2mm 3mm !important;
            box-shadow: none !important;
            border-radius: 0 !important;
          }
        `
      };
  }
};

/**
 * In trực tiếp tài liệu với khổ giấy chỉ định
 */
export const printElementWithSize = (
  element: HTMLElement,
  title: string = 'Hóa đơn TAYNA',
  paperSize: PaperSize = 'k80'
) => {
  if (typeof window === 'undefined' || !element) return;

  const billContentHtml = element.innerHTML;
  const config = getPrintStylesForSize(paperSize);
  const selectedSizeInfo = PAPER_SIZES.find(p => p.id === paperSize) || PAPER_SIZES[0];

  const fullPrintHtml = `<!DOCTYPE html>
<html lang="vi">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>${title}</title>
  <link rel="preconnect" href="https://fonts.googleapis.com">
  <link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
  <link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Roboto:wght@400;500;700;900&display=swap">
  <style>
    @page {
      margin: 0mm;
      size: ${config.pageSize};
    }
    @media print {
      @page {
        margin: 0mm;
        size: ${config.pageSize};
      }
      html, body {
        display: block !important;
        width: 100% !important;
        max-width: none !important;
        min-height: auto !important;
        height: auto !important;
        margin: 0 !important;
        padding: 0 !important;
        background: #ffffff !important;
        color: #000000 !important;
        font-family: 'Roboto', Tahoma, Arial, "Helvetica Neue", sans-serif !important;
        font-size: 11.5px !important;
        line-height: 1.35 !important;
        -webkit-print-color-adjust: exact !important;
        print-color-adjust: exact !important;
      }
      .no-print {
        display: none !important;
      }
      ${config.extraCss}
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
      color: #000000;
      font-family: 'Roboto', Tahoma, Arial, "Helvetica Neue", sans-serif;
      font-size: 12px;
      line-height: 1.4;
    }

    body {
      display: flex;
      flex-direction: column;
      align-items: center;
      min-height: 100vh;
    }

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

    #receipt-wrapper {
      width: ${paperSize === 'a4' ? '130mm' : config.bodyWidth};
      max-width: 100%;
      background: #ffffff;
      margin: 4px auto;
      padding: 1mm 2mm 2mm 2mm;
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
      <span>🖨️ In Hóa Đơn TAYNA (${selectedSizeInfo.shortName})</span>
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
    window.addEventListener('load', function() {
      var done = false;
      function triggerPrint() {
        if (done) return;
        done = true;
        try {
          window.focus();
          window.print();
        } catch(e) {
          console.error(e);
        }
      }
      if (document.fonts && document.fonts.ready) {
        Promise.race([
          document.fonts.ready,
          new Promise(function(resolve) { setTimeout(resolve, 450); })
        ]).then(function() {
          setTimeout(triggerPrint, 120);
        });
      } else {
        setTimeout(triggerPrint, 300);
      }
    });
  </script>
</body>
</html>`;

  // Thử mở cửa sổ in chuyên dụng
  try {
    const printWindow = window.open('', '_blank', 'width=460,height=750,left=250,top=80');
    if (printWindow) {
      printWindow.document.open();
      printWindow.document.write(fullPrintHtml);
      printWindow.document.close();
      return;
    }
  } catch (err) {
    console.warn('Popup blocked, using hidden iframe print fallback', err);
  }

  // Fallback sang Iframe nếu popup bị chặn
  try {
    let iframe = document.getElementById('tayna-print-iframe') as HTMLIFrameElement;
    if (!iframe) {
      iframe = document.createElement('iframe');
      iframe.id = 'tayna-print-iframe';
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

  window.print();
};

/**
 * Backward compatibility
 */
export const printK80Element = (element: HTMLElement, title: string = 'Hóa đơn TAYNA') => {
  return printElementWithSize(element, title, 'k80');
};

/**
 * Xuất file PDF đúng tỷ lệ khổ giấy thật (K80 / Tem nhãn / A4)
 * Hỗ trợ chia sẻ trực tiếp sang ứng dụng máy in nhiệt di động ("PDF Print", Xprinter, PeriPage...)
 * để app có thể nhận dạng đúng kích thước và kích hoạt tính năng "Cắt Smart" (Smart Crop)
 * mà không bị viền trắng thừa của A4.
 */
export const exportElementToPdf = async (
  element: HTMLElement,
  fileName: string,
  paperSize: PaperSize = 'k80'
): Promise<{ success: boolean; blob?: Blob; file?: File; error?: any }> => {
  if (typeof window === 'undefined' || !element) {
    return { success: false, error: 'No element found' };
  }

  const selectedConfig = PAPER_SIZES.find(p => p.id === paperSize) || PAPER_SIZES[0];
  const targetPx = selectedConfig.previewWidthPx;

  // Clone element offscreen
  const clone = element.cloneNode(true) as HTMLElement;
  clone.id = 'tayna-pdf-render-clone';
  clone.style.position = 'fixed';
  clone.style.left = '-9999px';
  clone.style.top = '0';
  clone.style.width = `${targetPx}px`;
  clone.style.maxWidth = `${targetPx}px`;
  clone.style.minWidth = `${targetPx}px`;
  clone.style.margin = '0';
  clone.style.padding = paperSize === 'k58' ? '5px 8px' : '7px 10px';
  clone.style.backgroundColor = '#ffffff';
  clone.style.zIndex = '-9999';

  const allElements = clone.querySelectorAll('*');
  allElements.forEach((el) => {
    const htmlEl = el as HTMLElement;
    htmlEl.style.overflow = 'visible';
    htmlEl.style.maxHeight = 'none';
  });

  document.body.appendChild(clone);

  try {
    if (document.fonts && document.fonts.ready) {
      await document.fonts.ready;
    }
    await new Promise((resolve) => setTimeout(resolve, 80));

    const canvas = await html2canvas(clone, {
      scale: 3,
      useCORS: true,
      allowTaint: true,
      backgroundColor: '#ffffff',
      logging: false,
      width: targetPx,
      windowWidth: targetPx + 30
    });

    document.body.removeChild(clone);

    const imgData = canvas.toDataURL('image/png', 1.0);

    let doc: jsPDF;
    if (paperSize === 'a4') {
      doc = new jsPDF({ orientation: 'p', unit: 'mm', format: 'a4' });
      const printWidth = 130;
      const printHeight = (canvas.height * printWidth) / canvas.width;
      const x = (210 - printWidth) / 2;
      const y = 20;
      doc.addImage(imgData, 'PNG', x, y, printWidth, printHeight, undefined, 'FAST');
    } else if (paperSize === 'label3x6') {
      const pdfWidth = 76.2; // 3 in
      const contentHeight = (canvas.height * pdfWidth) / canvas.width;
      const pdfHeight = Math.max(152.4, contentHeight); // 6 in hoặc chiều cao thực
      doc = new jsPDF({ orientation: 'p', unit: 'mm', format: [pdfWidth, pdfHeight] });
      doc.addImage(imgData, 'PNG', 0, 0, pdfWidth, contentHeight, undefined, 'FAST');
    } else if (paperSize === 'label4x6') {
      const pdfWidth = 101.6; // 4 in
      const contentHeight = (canvas.height * pdfWidth) / canvas.width;
      const pdfHeight = Math.max(152.4, contentHeight); // 6 in
      doc = new jsPDF({ orientation: 'p', unit: 'mm', format: [pdfWidth, pdfHeight] });
      doc.addImage(imgData, 'PNG', 0, 0, pdfWidth, contentHeight, undefined, 'FAST');
    } else if (paperSize === 'k58') {
      const pdfWidth = 58;
      const pdfHeight = (canvas.height * pdfWidth) / canvas.width;
      doc = new jsPDF({ orientation: 'p', unit: 'mm', format: [pdfWidth, pdfHeight] });
      doc.addImage(imgData, 'PNG', 0, 0, pdfWidth, pdfHeight, undefined, 'FAST');
    } else {
      // k80 default
      const pdfWidth = 80;
      const pdfHeight = (canvas.height * pdfWidth) / canvas.width;
      doc = new jsPDF({ orientation: 'p', unit: 'mm', format: [pdfWidth, pdfHeight] });
      doc.addImage(imgData, 'PNG', 0, 0, pdfWidth, pdfHeight, undefined, 'FAST');
    }

    const pdfBlob = doc.output('blob');
    const pdfFileName = `${fileName}.pdf`;
    const pdfFile = new File([pdfBlob], pdfFileName, { type: 'application/pdf' });

    // Hỗ trợ Web Share API trên iOS / Android (chọn thẳng app "PDF Print")
    if (typeof navigator !== 'undefined' && navigator.canShare && navigator.canShare({ files: [pdfFile] })) {
      try {
        await navigator.share({
          title: fileName,
          text: `Hóa đơn TAYNA - Khổ ${selectedConfig.shortName}`,
          files: [pdfFile]
        });
        return { success: true, blob: pdfBlob, file: pdfFile };
      } catch (shareErr) {
        console.log('Share dismissed or cancelled', shareErr);
      }
    }

    // Tự động tải về máy nếu không dùng Web Share
    doc.save(pdfFileName);
    return { success: true, blob: pdfBlob, file: pdfFile };
  } catch (err) {
    if (document.body.contains(clone)) {
      document.body.removeChild(clone);
    }
    console.error('Error exporting PDF:', err);
    return { success: false, error: err };
  }
};
