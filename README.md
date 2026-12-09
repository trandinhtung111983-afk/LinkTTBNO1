# LinkTTBNO1

Website rút gọn link cơ bản: tạo link, đăng nhập, dashboard và đếm lượt nhấp.

## Có trong bản ZIP
- `index.html`, `style.css`, `app.js`: giao diện và ứng dụng.
- `supabase.sql`: bảng dữ liệu, quyền truy cập và hàm chuyển hướng.
- `README.md`: hướng dẫn cài đặt.

## 1. Tạo Supabase miễn phí
1. Vào https://supabase.com/ và tạo project.
2. Mở **SQL Editor**.
3. Dán toàn bộ nội dung `supabase.sql` rồi bấm Run.
4. Vào **Project Settings → API** (hoặc Connect), lấy Project URL và anon/public key.
5. Mở `app.js`, thay:
   - `PASTE_YOUR_SUPABASE_URL`
   - `PASTE_YOUR_SUPABASE_ANON_KEY`
6. Không bao giờ đưa `service_role` key vào website.

## 2. Chạy website
- Có thể chạy thử bằng VS Code Live Server hoặc đưa cả 4 file lên GitHub Pages / Cloudflare Pages.
- Đặt `index.html` ở thư mục gốc.
- Trong Supabase → Authentication → URL Configuration, thêm domain website vào Site URL / Redirect URLs.
- Nếu bật xác nhận email, người dùng cần xác nhận email trước khi đăng nhập.

## 3. Cách hoạt động
1. Người dùng đăng ký/đăng nhập.
2. Dán URL đích và chọn **Tạo link**.
3. Website tạo link dạng `https://tenmien-cua-ban/?r=ma-link`.
4. Khi có người mở link, database ghi nhận lượt nhấp và chuyển đến URL đích sau 3 giây.

## 4. Giới hạn cần biết
Đây là bản nền tảng rút gọn link cơ bản, chưa tích hợp mạng quảng cáo, nhiệm vụ trả phí, ví tiền, rút tiền hoặc API của Link4M/Link4Sub. Muốn có doanh thu thật cần đăng ký một nhà cung cấp quảng cáo/link monetization, được họ duyệt và tích hợp API hoặc mã quảng cáo theo điều khoản của họ. Không nên tự tạo nhiệm vụ giả, ép người dùng cài ứng dụng hoặc hứa trả tiền khi chưa có nguồn doanh thu.

Bản này cũng chưa có trang admin, chống gian lận nâng cao, giới hạn lượt nhấp bot hay hệ thống thanh toán. Hãy kiểm thử kỹ trước khi dùng công khai.
