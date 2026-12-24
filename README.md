# QUẢN LÝ KHÁCH

Website tĩnh quản lý khách hàng, khu vực, báo giá, đơn hàng và tổng hợp sản xuất theo ca.

Danh mục Khách hàng có bộ lọc khu vực và ô tìm kiếm nhập trực tiếp tên khách, mã, điện thoại hoặc địa chỉ. Hai điều kiện được áp dụng đồng thời; có lựa chọn riêng cho khách chưa phân khu vực.

## Cấu hình frontend

1. Sao chép Publishable key của project `SCF-QUAN-LY-KHACH`.
2. Mở `config.js` và điền vào `publishableKey`.
3. Chỉ dùng key bắt đầu bằng `sb_publishable_`; không dùng Secret key hoặc `service_role`.

## Supabase riêng

- Migration: `../../supabase-qlkh/migrations/20260805_initial_schema.sql`.
- Edge Function: `../../supabase-qlkh/functions/qlkh-sync/index.ts`.
- Nhóm đơn và AI đọc ảnh: chạy migration `../../supabase-qlkh/migrations/20260813_order_groups_and_ai.sql`, sau đó phát hành `../../supabase-qlkh/functions/qlkh-order-vision/index.ts`.
- Bản text theo ngày: chạy `20260818_order_text_drafts.sql`, sau đó `20260819_song_cong_daily_table.sql` để lưu ngày âm và bảng nháp Sông Công.
- Đơn Bánh cuốn nhận một ảnh viết tay hoặc nhập bảng trực tiếp `STT, Ngày dương, Ngày âm, Khách hàng, Bánh cuốn nhân`. Hai ô ngày phía trên vùng quét ảnh được ẩn; app tự đọc ngày âm ở dòng đầu tiên của bản text, tự tính ngày dương và điền vào bảng. Sau khi sửa bản text, bấm `Chuyển text sang bảng` để tạo lại bảng. Chỉ dòng khách đầu tiên cho sửa ngày âm và các dòng sau kế thừa. Mỗi dòng có ô tìm gần đúng và danh sách khách hàng để bấm chọn; dòng chưa chọn khách không được lưu. Báo cáo tổng nhóm theo ngày dương.
- Menu `Báo cáo bán hàng` tổng hợp sản lượng và doanh thu theo ngày, theo tháng từ bảng đã duyệt của ba nhóm Bánh cuốn, Sông Công và Thái Nguyên. Mỗi loại sản phẩm có cột sản lượng riêng; biểu thức cộng/trừ trong ô được tính. Doanh thu dùng giá gần nhất của từng khách như báo cáo công nợ; hàng ế/trả về tính âm và sản phẩm chưa có giá được cảnh báo.
- Menu `Công nợ khách` lấy trực tiếp các dòng của khách từ bảng đơn đã lưu thuộc ba nhóm Bánh cuốn, Sông Công và Thái Nguyên; mặc định lọc theo ngày âm và tự chọn khoảng từ ngày âm đầu tiên đến ngày âm mới nhất đã lưu, đồng thời vẫn cho đổi sang ngày dương. Người dùng chọn khu vực trước, sau đó danh sách khách chỉ hiện tên khách thuộc khu vực đó và không hiện mã khách. Bảng nhóm theo sản phẩm/đơn giá, hiển thị số lượng, giá, thành tiền và tổng công nợ; đơn giá lấy từ báo giá gần nhất của khách, rồi dự phòng bằng đơn hàng chính thức gần nhất. Sản phẩm chưa tìm được giá vẫn hiện số lượng với giá 0 và cảnh báo rõ trên báo cáo.
- Trong báo cáo công nợ, hàng ế/trả về vẫn nằm ở dòng riêng nhưng dùng giá của sản phẩm gốc: `Ế bún` dùng giá Bún tươi và `Ế BC` dùng giá Bánh cuốn nhân. Số lượng trả về là số âm, thành tiền âm và được trừ khỏi tổng công nợ.
- Khi tạo hoặc sửa Báo giá, người dùng chọn Khu vực trước rồi mới chọn Khách hàng. Danh sách chỉ hiện tên khách thuộc khu vực đã chọn; khách chưa gán khu vực nằm trong nhóm `Chưa phân khu vực`. Báo giá cũ tự nhận lại khu vực của khách hiện tại khi mở sửa.
- Số báo giá mới tự sinh theo mẫu `BG-TEN-KHACH-DDMMYYYY` ngay khi chọn khách hoặc đổi ngày báo giá. Nếu một khách có nhiều báo giá cùng ngày, app tự thêm hậu tố `-02`, `-03` để tránh trùng; số của báo giá cũ được giữ nguyên khi mở sửa.
- Danh sách Báo giá có nút tạo bản sao. Bản sao giữ khách hàng, khu vực, sản phẩm, số lượng, đơn giá, chiết khấu, hiệu lực và ghi chú; app dùng ngày hiện tại, sinh số báo giá mới và đặt trạng thái Nháp trước khi lưu.
- Chỉnh trạng thái sử dụng sản phẩm: chạy `20260819_product_status_override.sql`. Administrator/Quản lý có thể ghi đè Đang dùng/Ngừng dùng trong QLKH; lựa chọn này được giữ sau lần đồng bộ SCFOOD tiếp theo.
- Bảng Sông Công dùng quy ước `P = Bánh phở tươi`, `C = Bún lá`, `ST = Bún tươi sợi to`, `Q = Quẩy đôi (HH, 1Q = 50 cái, không cộng vào Tổng bún/phở)`. Tiêu đề cột tự lấy tên hiện hành từ danh mục Sản phẩm; hai cột trả về hiển thị theo dạng `Ế + tên sản phẩm`. Số âm không có hậu tố tự hiểu là ế bún, ví dụ `-5 = Ế 5 bún`; số âm có `BC` tự hiểu là ế Bánh cuốn nhân, ví dụ `-3BC = Ế 3 Bánh cuốn nhân`. Cách viết cũ `-5Ế` và `-3Ế BC` vẫn được hỗ trợ. Hai loại hàng trả về nằm ở hai cột riêng và `Ế Bánh cuốn nhân` không cộng vào `Tổng bún/phở`. Tên đọc từ ảnh phải được đối chiếu với danh sách khách hàng trước khi lưu.
- Màn hình nhập/quét đơn Sông Công ẩn hai ô ngày phía trên. Ngày âm được lấy từ bản text; khi chuyển text sang bảng, app tự tính ngày dương và hiển thị cả hai ngày trong bảng.
- Màn hình nhập/quét của cả ba nhóm Bánh cuốn, Sông Công và Thái Nguyên đều ẩn hai ô ngày phía trên. Ngày âm lấy từ ảnh/text và app tự tính ngày dương trước khi lưu; ngày được hiển thị trong text hoặc bảng để kiểm tra.
- Trong bảng duyệt của cả ba nhóm Bánh cuốn, Sông Công và Thái Nguyên, mỗi dòng chọn Khu vực trước rồi mới chọn Khách hàng. Danh sách khách chỉ hiện tên thuộc khu vực đã chọn, không hiện mã khách; dòng đã đối chiếu tự nhận khu vực của khách.
- Đơn Thái Nguyên nhận hai ảnh mặt trước/mặt sau và tạo bảng có thể sửa trước khi lưu. Biểu mẫu ảnh có hai cột STT; bỏ STT bên trái của B.Rối/B.Lá và dùng STT ngay trước K.Hàng. Bảng app sắp lại thành `STT khách, Khách hàng, Bún tươi, Bún lá, Bánh phở tươi, Bánh phở cuốn, Bánh cuốn thịt, Bánh cuốn nhân, Bánh cuốn`. Quy ước: `B.Rối = Bún tươi`, `B.Lá = Bún lá`, `P.T = Bánh phở tươi`, `P.Lá = Bánh phở cuốn`, `B.T = Bánh cuốn thịt`, `B = Bánh cuốn nhân`. Phần ghi `Chay` chính là sản phẩm Bánh cuốn và được tách riêng; ví dụ `5+1 Chay` thành Bánh cuốn nhân `5` và Bánh cuốn `1`, `2 Chay` thành Bánh cuốn `2`.
- Khi đọc đơn Thái Nguyên, app gửi danh sách tên khách đang sử dụng để AI đối chiếu chữ in sẵn (ví dụ `DTU`). Prompt bắt buộc bỏ STT ngoài cùng bên trái, chỉ nhận nét viết tay nằm trong ô B.Rối và để trống khi ô không có số viết tay. Frontend kiểm tra phiên bản Edge Function để không dùng nhầm bộ đọc ảnh cũ.
- Màn hình quét ảnh của cả ba khu vực có hai lựa chọn riêng trên điện thoại: `Chọn ảnh` từ thư viện hoặc `Chụp ảnh` mới bằng camera sau. Đơn Thái Nguyên có hai lựa chọn này riêng cho mặt trước và mặt sau, đồng thời chỉ cho đọc AI khi đã có đủ hai ảnh.
- Trên máy tính có thể dán ảnh từ clipboard bằng `Ctrl+V` hoặc kéo thả ảnh vào vùng tải. Với đơn Thái Nguyên, bấm vào vùng mặt trước/mặt sau trước khi dán; nếu chưa chọn vùng, app ưu tiên vùng ảnh đang trống.
- Ảnh dán bằng `Ctrl+V` được tự động gửi AI đọc; đơn Thái Nguyên chờ đủ hai mặt rồi mới tự chạy.
- Báo cáo công nợ cho chọn khoảng theo ngày dương hoặc chọn các ngày âm đã lưu trong bảng đơn; lựa chọn ngày âm được quy đổi sang ngày dương tương ứng trước khi lọc.
- Quản lý nhân viên kế toán: chạy `../../supabase-qlkh/migrations/20260805_accountant_staff.sql`, sau đó phát hành Edge Function `../../supabase-qlkh/functions/qlkh-staff-admin/index.ts`.

Edge Function cần các secrets `SCF_MAIN_URL`, `SCF_MAIN_SECRET_KEY` và `QLKH_ALLOWED_ORIGINS`. `qlkh-order-vision` cần thêm `CLOUDFLARE_ACCOUNT_ID`, `CLOUDFLARE_API_TOKEN` và tùy chọn `CLOUDFLARE_VISION_MODEL`. Chỉ lưu các giá trị này trong Edge Secrets, không lưu trong Git hoặc frontend.

`qlkh-staff-admin` sử dụng các biến Supabase tích hợp sẵn (`SUPABASE_URL`, `SUPABASE_ANON_KEY`, `SUPABASE_SERVICE_ROLE_KEY`) và `QLKH_ALLOWED_ORIGINS`. Không sao chép Service Role key vào `config.js`.

Vai trò `admin` và `manager` được quản lý tài khoản kế toán. Vai trò `accountant` được đăng nhập và làm nghiệp vụ nhưng không được xem danh sách nhân viên hoặc chạy đồng bộ SCFOOD.

## Phát hành

Tải nội dung bên trong thư mục này lên repository/Cloudflare Pages riêng. Không chạy `tools/sync-shared.ps1` cho app này.

Mỗi lần phát hành giao diện phải tăng đồng thời `APP_BUILD` trong `app.js`, tham số phiên bản tài nguyên trong `index.html`, `start_url` trong `manifest.json` và giá trị trong `version.json`. App kiểm tra `version.json` không dùng cache và tự tải lại khi điện thoại/PWA còn giữ bản cũ.

Phiên bản `2026.08.30-34` bổ sung phần chi tiết dòng text đơn Sông Công theo từng ngày trong báo cáo công nợ, hiển thị trước bảng tính tổng.

Phiên bản `2026.08.30-35` tối ưu báo cáo bán hàng: chỉ tính sau khi chọn ngày hoặc tháng, chỉ xử lý dữ liệu của kỳ được chọn và dùng chung bộ nhớ tra giá trong một lần tính.

Phiên bản `2026.08.30-36` chuẩn hóa tên sản phẩm `Bún sợi to` thành `Bún tươi sợi to`; tên cũ vẫn được nhận diện để tương thích dữ liệu đã lưu.

Phiên bản `2026.08.30-37` cho phép báo cáo bán hàng lọc từ ngày đến ngày hoặc từ tháng đến tháng trước khi tính.

Phiên bản `2026.08.30-38` thêm lọc từ ngày đến ngày hoặc từ tháng đến tháng cho danh sách và bảng đơn của cả ba nhóm đơn.

Phiên bản `2026.08.30-39` đổi trường ngày báo giá thành `Hiệu lực từ ngày`; khi sao chép báo giá, ngày hiệu lực từ của báo giá gốc được giữ nguyên.

Phiên bản `2026.08.30-40` cho phép nhập đơn Bánh cuốn trực tiếp vào bảng có sẵn mà không cần nhập text.

Phiên bản `2026.08.30-41` tạo sẵn danh sách khách Bánh cuốn theo thứ tự THỦY, HÀ, VÂN, AN, HÙNG, LÝ, LÝ B, BÔNG, THƯ với số lượng ban đầu bằng 0.

Phiên bản `2026.10.05-42` bỏ từ chỉ loại hình địa điểm trong toàn bộ nhãn giao diện, báo cáo và tên tệp Excel xuất ra; giữ nguyên mã nhóm đơn và dữ liệu đã lưu.

Phiên bản `2026.12.19-53` cải tiến nhập đơn: (1) bảng duyệt tô vàng ô số lượng khác thường so với các lần nhập trước hoặc AI chưa đọc rõ; (2) khi chọn lại khách cho tên AI đọc chưa khớp, app nhớ cách chọn đó trên máy và tự áp dụng cho lần quét/nhập sau; (3) nhập text Sông Công tự điền sẵn tên khách theo thứ tự các lần lưu trước, chỉ cần gõ số lượng và bấm Enter để nhảy sang khách kế tiếp, dòng bỏ trống sẽ không được lưu; nhập tay Thái Nguyên và Bánh cuốn cũng tự có sẵn danh sách khách theo thứ tự cũ; (4) trên điện thoại bảng đơn hiển thị dạng thẻ từng khách, không còn phải cuộn ngang, và sửa lỗi tràn ngang làm nội dung bị cắt bên phải. Tệp mới `entry-hints.js` phải được tải lên cùng các tệp khác.

Phiên bản `2026.12.22-54` thêm bảng mẫu Thái Nguyên theo phiếu in: khi nhập tay, bảng có sẵn 12 khách theo đúng thứ tự VIỆT, HÀ CHUỐI, CÁT, ĐÀO, PHƯỢNG, MINH, HN, LỆ, ĐÀI, LIÊN, QUẢ, HẰNG với các cột B. rối, B. lá, P.T, P. lá, B.T, B. Có thêm ô nhập ngày âm; nếu để trống bản text, app tự tạo text từ bảng khi lưu.

Phiên bản `2026.12.22-55` bổ sung trang 2 của phiếu Thái Nguyên vào bảng mẫu: TUYẾT, SANG, HOA, HƯƠNG, TT, NT, TUỆ, HUỆ (nối tiếp sau 12 khách trang 1, tổng 20 dòng).

Phiên bản `2026.12.22-56` đặt ô chọn khu vực nằm bên trái ô chọn khách hàng, cùng một hàng, trong bảng Sông Công và Thái Nguyên trên máy tính (điện thoại vẫn xếp dọc trong thẻ).

Phiên bản `2026.12.22-57`: khi AI đọc ảnh báo lỗi tạm thời từ Cloudflare (AiError / Unknown internal error), app tự thử lại một lần sau vài giây; nếu vẫn lỗi thì hiện thông báo tiếng Việt dễ hiểu ngay dưới nút Đọc ảnh AI. Không cần phát hành lại Edge Function.

Phiên bản `2026.12.23-58` giữ cố định dòng tiêu đề của bảng đơn (Sông Công, Thái Nguyên, Bánh cuốn) khi cuộn xuống trên máy tính; dòng Tổng cộng cuối bảng cũng luôn hiện ở đáy khung bảng.
