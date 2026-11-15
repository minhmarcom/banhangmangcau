# 🍈 TAYNA BUSINESS MANAGEMENT – QUẢN LÝ KINH DOANH MÃNG CẦU BÀ ĐEN

Hệ thống ứng dụng web chuyên nghiệp quản lý kinh doanh & phân phối đặc sản **Mãng Cầu Bà Đen Tây Ninh** dành cho thương hiệu **TAYNA**.

* **Website thương hiệu:** [mangcaubaden.vn](https://mangcaubaden.vn)
* **Khổ in hỗ trợ:** Máy in bill nhiệt K80 (80mm / vùng in 72mm)
* **Công nghệ cốt lõi:** Next.js (App Router), TypeScript, Tailwind CSS, SheetJS (XLSX), AI OCR Vision Engine

---

## 🌟 TÍNH NĂNG NỔI BẬT ĐÃ HOÀN THIỆN

### 1. Dashboard Tổng Quan & Thống Kê
* **8 thẻ chỉ số cốt lõi:**
  1. Tổng doanh thu (Chỉ tính doanh thu chính thức của đơn đã giao; đơn chưa giao là doanh thu dự kiến).
  2. Tổng tiền thực nhận (đã vào tài khoản / nhận tiền mặt).
  3. Tổng tiền đặt cọc (không tính riêng vào lợi nhuận để tránh trùng lặp).
  4. Công nợ khách hàng (số tiền còn phải thu khi giao).
  5. Tổng giá vốn HTX (chi phí mua mãng cầu từ HTX Thạnh Tân / Tây Ninh).
  6. Tổng chi phí vận chuyển do TAYNA chịu (hỗ trợ cước / freeship ưu đãi).
  7. Tổng lợi nhuận ròng (lợi nhuận sau toàn bộ chi phí).
  8. Tổng số lượng đơn hàng.
* **Biểu đồ trực quan:**
  * So sánh doanh thu và lợi nhuận ròng theo từng đợt đơn hàng.
  * Phân tích cơ cấu tiêu thụ sản phẩm (Mãng cầu loại 1, Hộp quà tặng, Loại 2, Loại 3).
* **Bộ lọc thời gian linh hoạt:** Hôm nay, Hôm qua, 7 ngày qua, Tháng này, Tháng trước, Tất cả và Tùy chọn khoảng thời gian.

---

### 2. Quản Lý Bảng Giá Bán Tự Động Theo Số Lượng & Quy Cách
Hệ thống tự động kích hoạt giá theo cấu hình chuẩn của TAYNA:
* **Hộp quà tặng cao cấp:**
  * 5 hộp: 140.000đ/hộp (Phí ship 10.000đ/hộp).
  * Từ 10 hộp: 140.000đ/hộp (Freeship khu vực Tây Ninh).
* **Mãng cầu Loại 1 (Trái to tròn, gai nở đều, thịt dày dai ngọt):**
  * Dưới 2 thùng 15kg (thùng 5kg, 15kg): 100.000đ/kg.
  * 2 thùng 15kg (tổng 30kg): 80.000đ/kg, hỗ trợ phí ship.
  * Từ 4 thùng 15kg (tổng 60kg): 70.000đ/kg, hỗ trợ tối đa phí ship.
* **Mãng cầu Loại 2:**
  * Dưới 2 thùng 15kg: 80.000đ/kg.
  * 2 thùng 15kg: 70.000đ/kg, hỗ trợ phí ship.
  * Từ 4 thùng 15kg: 60.000đ/kg, hỗ trợ phí ship.
* **Mãng cầu Loại 3:**
  * Thùng sọt 60kg: 40.000đ/kg (chuyên sinh tố, làm mứt, ép nước).
* **Quy tắc an toàn giá:** Cho phép tùy chỉnh giá bán riêng theo từng đơn, giá đơn đã tạo được lưu cố định, không bị ảnh hưởng khi bảng giá chung thay đổi. Có module theo dõi lịch sử điều chỉnh giá.

---

### 3. Quản Lý Đơn Hàng & Vận Chuyển
* Tạo đơn hàng với mã đơn tự động (`TAYNA-YYMMDD-XXX`).
* Hỗ trợ một đơn hàng có **nhiều sản phẩm** khác nhau.
* Quản lý thông tin giao hàng: Bên chịu cước (Khách hàng / TAYNA / Freeship), phí báo khách, cước thực tế trả cho chành xe / FUTA / shipper, mã vận đơn.

---

### 4. Quản Lý Đặt Cọc & Thanh Toán Nhiều Đợt + AI OCR Đọc Ảnh Chuyển Khoản
* Khách hàng có thể đặt cọc nhiều lần và thanh toán nhiều đợt.
* **AI OCR Đọc Ảnh Chuyển Khoản:** Tải ảnh chụp màn hình chuyển khoản (Vietcombank, MBBank, Techcombank,...), AI trích xuất: Tên người chuyển, Số tiền, Thời gian, Nội dung và Mã giao dịch.
* **Quy tắc an toàn:** AI chỉ đề xuất thông tin. Người dùng kiểm tra, chỉnh sửa (nếu cần) và bấm nút **"XÁC NHẬN GHI NHẬN THANH TOÁN"** thì giao dịch mới được lưu vào hệ thống.

---

### 5. Quản Lý Giá Nhập & Phiếu Giao Hàng HTX (Module Nội Bộ Tuyệt Mật)
* **Bảo mật tuyệt đối:** Tuyệt đối không để lộ tên nhà cung cấp, giá vốn và lợi nhuận cho khách hàng.
* Tải ảnh / PDF phiếu giao hàng từ **HTX NN Mãng Cầu Thạnh Tân**.
* AI OCR trích xuất: Số phiếu HTX, Ngày giao, Người nhận, Khối lượng thực tế (kg), Đơn giá nhập và Tổng tiền nhập.
* **Tính năng phát hiện sai lệch:** Tự động so sánh số lượng cân thực tế và giá nhập so với dự kiến đơn hàng để cảnh báo nhân viên.

---

### 6. Công Thức Tính Toán Doanh Thu & Lợi Nhuận Chuẩn Xác
$$\text{Doanh thu bán hàng} = \text{Tổng tiền hàng của các đơn đã giao thành công}$$
$$\text{Tổng khách phải trả} = \text{Tiền hàng} + \text{Phí ship khách chịu}$$
$$\text{Còn phải thu (Công nợ)} = \text{Tổng khách phải trả} - \text{Tổng tiền đã nhận}$$
$$\text{Lợi nhuận gộp} = \text{Doanh thu bán hàng} - \text{Giá vốn nhập thực tế}$$
$$\text{Lợi nhuận sau chi phí} = \text{Lợi nhuận gộp} - \text{Chi phí ship TAYNA chịu} - \text{Chi phí khác}$$

---

### 7. Xuất Phiếu In Bill K80 Khách Hàng (Chuẩn Máy In Nhiệt 80mm)
* Chiều rộng 80mm (vùng in tối ưu 72mm), độ dài cuộn nhiệt tự co giãn theo số lượng sản phẩm.
* CSS in chuyên nghiệp (`@media print`): Bấm nút in là máy in nhiệt xuất bill sắc nét, không bị cắt góc, không có trang trắng thừa.
* **Nội dung bill:** Logo TAYNA, Thông tin liên hệ, Khách hàng, Chi tiết sản phẩm, Tổng kết thanh toán (Đã cọc, Còn nợ), Lời cảm ơn.
* **Đặc biệt:** Phiếu khách hàng **hoàn toàn sạch sẽ**, không có bất kỳ thông tin nào về HTX, giá nhập hay lợi nhuận.
* Các nút hỗ trợ: **[ IN BILL K80 ]**, **[ XEM TRƯỚC ]**, **[ SAO CHÉP GỬI ZALO ]**.

---

### 8. Xuất Báo Cáo Excel XLSX Thực Tế (6 Sheet)
Hệ thống sử dụng thư viện `xlsx` để xuất file `.xlsx` thật với 6 Sheet đầy đủ theo đúng yêu cầu:
1. **Sheet Đơn hàng:** Toàn bộ thông tin đơn, ngày giao, sản phẩm, trạng thái.
2. **Sheet Thanh toán:** Chi tiết các đợt cọc, đợt thanh toán, ngân hàng, mã giao dịch.
3. **Sheet Giá nhập:** Giá vốn nội bộ từ phiếu giao HTX Thạnh Tân.
4. **Sheet Chi phí:** Cước vận chuyển TAYNA chịu, chi phí đóng gói phát sinh.
5. **Sheet Doanh thu:** Doanh thu chính thức và dự kiến, công nợ.
6. **Sheet Lợi nhuận:** Phân tích lợi nhuận gộp, tỷ suất lợi nhuận và lợi nhuận ròng.

---

### 9. Quản Lý Chứng Từ Tập Trung (Document Vault)
* Lưu trữ và phân loại: Ảnh khách chuyển khoản cọc, thanh toán thêm, phiếu HTX.
* Hỗ trợ phóng to ảnh (lightbox) và tải về đối soát bất kỳ lúc nào.

---

## 🚀 HƯỚNG DẪN CÀI ĐẶT & CHẠY ỨNG DỤNG

### 1. Khởi chạy trên máy tính cục bộ (Local Development)
```bash
# 1. Đi vào thư mục dự án
cd "APP TAYNA"

# 2. Khởi chạy máy chủ phát triển
npm run dev
```
Mở trình duyệt truy cập: `http://localhost:3000`

### 2. Biên dịch & Chạy bản Production
```bash
npm run build
npm start
```

---

## ☁️ HƯỚNG DẪN KẾT NỐI SUPABASE & VERCEL

### 1. Cấu hình biến môi trường (`.env.local`)
Tạo file `.env.local` nếu bạn muốn đồng bộ trực tiếp lên Cloud Database:
```env
NEXT_PUBLIC_SUPABASE_URL=https://your-project.supabase.co
NEXT_PUBLIC_SUPABASE_ANON_KEY=your-anon-key
GEMINI_API_KEY=your-gemini-api-key # Dành cho AI OCR
```

### 2. Triển khai lên Vercel
1. Đẩy mã nguồn lên GitHub/GitLab.
2. Truy cập [vercel.com](https://vercel.com) -> New Project -> Chọn repo `APP TAYNA`.
3. Vercel tự động nhận diện dự án Next.js và hoàn tất triển khai trong 1 phút!

---

## 📂 CẤU TRÚC THƯ MỤC DỰ ÁN

```
APP TAYNA/
├── src/
│   ├── app/
│   │   ├── globals.css          # Định dạng Tailwind + CSS in K80 (@media print)
│   │   ├── layout.tsx           # Layout root + SEO Meta
│   │   └── page.tsx             # Trang điều phối chính & Quản lý State
│   ├── components/
│   │   ├── Navbar.tsx           # Thanh điều hướng thương hiệu TAYNA
│   │   ├── DashboardView.tsx    # 8 thẻ thống kê + Biểu đồ doanh thu/lợi nhuận
│   │   ├── OrdersManager.tsx    # Danh sách đơn hàng, tìm kiếm & bộ lọc
│   │   ├── OrderFormModal.tsx   # Modal tạo/sửa đơn hàng (nhiều sản phẩm, tự tính giá)
│   │   ├── OrderDetailModal.tsx # Xem chi tiết đơn hàng, lịch sử cọc & giá vốn nội bộ
│   │   ├── K80BillModal.tsx     # Phiếu in nhiệt 80mm cho khách (ẩn hoàn toàn giá vốn)
│   │   ├── BankReceiptOcrModal.tsx # AI OCR đọc ảnh chuyển khoản ngân hàng
│   │   ├── HTXSlipOcrModal.tsx  # AI OCR đọc phiếu HTX Thạnh Tân & đối chiếu giá vốn
│   │   ├── PricingManager.tsx   # Quản lý bảng giá, bậc giá & lịch sử đổi giá
│   │   ├── ReportsManager.tsx   # 8 Báo cáo quản trị & Xuất Excel 6 Sheet
│   │   ├── DocumentVault.tsx    # Kho chứng từ & hình ảnh hóa đơn
│   │   └── SettingsModal.tsx    # Cài đặt ngân hàng, API Key & phân quyền
│   ├── lib/
│   │   ├── constants.ts         # Bảng giá mặc định & Dữ liệu mẫu (Seed Data)
│   │   ├── excel.ts             # Bộ máy xuất Excel .xlsx đa Sheet chuẩn
│   │   ├── ocr.ts               # Trình xử lý AI OCR hình ảnh (Gemini / Heuristic)
│   │   ├── storage.ts           # Quản lý lưu trữ & Công thức tài chính
│   │   └── utils.ts             # Định dạng tiền tệ VNĐ, ngày tháng, CSS Helper
│   └── types/
│       └── index.ts             # TypeScript Type Definitions
├── package.json
├── tailwind.config.js
├── tsconfig.json
└── README.md
```

Dự án được xây dựng hoàn thiện, chạy thử nghiệm thành công 100% không lỗi biên dịch!
