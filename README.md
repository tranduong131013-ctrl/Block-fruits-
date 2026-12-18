# Fruit Survivor Online

Game sinh tồn pixel nhìn từ trên xuống, chơi chung 2–4 người trong một phòng. Nhân vật tự đánh, bạn lo chạy, nhặt kinh nghiệm, chọn trái năng lực, cứu đồng đội và săn Hải Quái. Sống đủ 10 phút là thắng.

**Bản 1.1: 16 trái năng lực, trong đó có 4 trái biến hình.** Máy chủ viết bằng Node.js thuần, **không cần cài thêm thư viện nào**. Một cổng duy nhất vừa phát trang game vừa nhận WebSocket.

## 16 trái năng lực

Bạn giữ tối đa 5 trái cùng lúc, mỗi trái nâng được tới cấp 5. Mỗi ván bắt đầu bằng một trong 6 trái khởi đầu (Lửa, Băng, Sét, Xoay, Gai, Cao Su; nút *Xem 3 trái khác* để đổi lượt gợi ý).

| Trái | Chiêu |
|---|---|
| Lửa | Cầu lửa xoay quanh người |
| Băng | Mũi băng xuyên quái, làm chậm |
| Sét | Sét đánh xuống quái ngẫu nhiên |
| Chấn Động | Sóng đẩy lùi cả vòng quanh |
| Dung Nham | Vùng nóng quanh người đốt liên tục |
| Xoay | Phi tiêu xoay bay ra rồi quay về, chém cả hai chiều |
| Độc | Ném bình tạo vũng độc, quái đứng trong bị chậm và ăn mòn |
| Gai | Bắn vòng gai ra mọi hướng |
| Bom | Thả bom dưới chân khi chạy, nổ sau chưa tới 1 giây |
| Cao Su | Nắm đấm vươn dài, xuyên và hất văng quái |
| Ánh Sáng | Tia sáng xuyên thấu, thiêu mọi thứ trên đường |
| Bóng Tối | Hố đen hút quái lại, nghiền rồi nổ tung khi khép |
| **Rồng** (biến hình) | Phun lửa hình quạt liên tục, chạy nhanh hơn, nhận ít sát thương hơn |
| **Báo** (biến hình) | Chạy rất nhanh, cào liên tục vào mọi quái trước mặt |
| **Khổng Lồ** (biến hình) | Giậm chân tạo chấn động, nghiền quái chạm vào, chịu đòn cực tốt nhưng chậm |
| **Phượng Hoàng** (biến hình) | Mưa lông lửa tự tìm quái và hồi máu dần |

### Trái biến hình dùng thế nào

- Khi bạn có một trái biến hình, **nút BIẾN HÌNH** hiện cạnh hàng ô trái. Trên máy tính dùng phím **Space** hoặc **F**.
- Bấm là hoá thân vài giây (vòng sáng quanh nút đếm ngược), hết giờ thì hồi chiêu (nút hiện số giây còn lại). Lên cấp thì biến hình lâu hơn và hồi chiêu ngắn hơn.
- Chưa biến hình thì trái vẫn thỉnh thoảng tung một chiêu nhỏ, nên không bị phí ô.
- Chỉ giữ được **một** trái biến hình mỗi người. Trái biến hình hiếm: chỉ có thể hiện ra khi lên cấp từ **cấp 5** trở đi, còn **rương kho báu** thì chắc chắn có một thẻ biến hình nếu bạn còn chỗ.
- Chế độ **TỰ ĐỘNG** tự bấm biến hình khi bị bầy quái vây, đánh Hải Quái hoặc sắp hết máu.
- Online: ai biến hình thì cả phòng đều thấy (nhân vật đổi hình, có vòng sáng quanh người). Băng chữ "HOÁ RỒNG!" chỉ hiện cho chính người biến hình.

## Chạy thử trên máy mình

Cần Node.js 18 trở lên.

```
node server.js
```

Mở `http://localhost:3000`. Muốn bạn cùng mạng Wi-Fi vào chơi thì gửi họ `http://<địa chỉ IP máy bạn>:3000`. (Chưa thử trên Termux hay điện thoại làm máy chủ.)

## Đưa lên mạng cho mọi người chơi (Render, miễn phí)

Chỉ cần **7 file** nằm ngoài cùng: `server.js`, `sim.js`, `codec.js`, `data.js`, `fruits.js`, `index.html`, `package.json`. Thư mục `client_src` chỉ để sửa game về sau, không bắt buộc tải lên. Thêm `render.yaml` nếu muốn dùng cách Blueprint.

1. Tạo tài khoản GitHub, tạo một repository mới, bấm *uploading an existing file* và tải 7 file trên lên (làm được ngay trên trình duyệt điện thoại).
2. Vào Render, tạo tài khoản, chọn **New → Web Service**, nối với repository vừa tạo.
3. Điền: **Language** `Node`, **Build Command** `npm install`, **Start Command** `npm start`, loại máy **Free**. Chọn vùng Singapore nếu có để ping thấp nhất.
   (Cách khác: **New → Blueprint**, chọn repository, Render đọc `render.yaml` và tự điền.)
4. Chờ vài phút, Render cho một đường dẫn dạng `https://tên-của-bạn.onrender.com`. Gửi đường dẫn đó cho bạn bè là chơi được. HTTPS và `wss://` do Render tự lo.

**Đã đưa bản cũ (1.0) lên rồi?** Vào repository trên GitHub, tải lên đè cả 7 file mới (nhớ file **`fruits.js`** là file mới hoàn toàn, thiếu nó máy chủ sẽ không khởi động). Render tự dựng lại bản mới sau vài phút. Ai đang chơi dở sẽ bị ngắt kết nối một lần.

Các bước 2–3 dựa trên tài liệu của Render ngày 15–16/12/2026, giao diện có thể đổi chữ. Dịch vụ nào có Node.js 18+ và cho phép WebSocket (Railway, Fly.io, VPS...) cũng chạy được, mik chỉ kiểm tra thông tin của Render.

### Gói miễn phí của Render có gì cần biết

Theo tài liệu Render lúc kiểm tra (15/12/2026), có thể đã đổi:

- Dịch vụ miễn phí **ngủ sau 15 phút không có ai truy cập**, lần mở sau mất khoảng 1 phút để khởi động lại. Người đang mở game ở màn hình online vẫn gửi tin đều đặn nên giữ cho máy chủ thức.
- Có 750 giờ chạy miễn phí mỗi tháng, RAM 512 MB, CPU rất nhỏ.
- **Ổ đĩa không giữ dữ liệu**: mỗi lần khởi động lại hoặc đưa bản mới lên, bảng xếp hạng bị xoá. Muốn giữ lâu dài thì dùng gói có ổ đĩa bền vững và đặt `DATA_DIR` trỏ tới ổ đó, hoặc tự gắn cơ sở dữ liệu (chưa làm).
- Render có thể khởi động lại dịch vụ miễn phí bất cứ lúc nào, ván đang chơi sẽ bị đứt.

## Cách chơi online

- **Ghép nhanh** vào phòng công khai, hoặc **Tạo phòng riêng** rồi gửi mã 4 ký tự hoặc nút **Gửi lời mời** (đường dẫn dạng `/?room=ABCD`, bạn bè bấm là vào thẳng phòng).
- Mỗi người chọn trái khởi đầu (6 trái). Chủ phòng bấm **Bắt đầu**, chơi một mình trong phòng vẫn được.
- Mỗi người tự chọn thẻ khi lên cấp (20 giây không chọn thì máy chủ chọn ngẫu nhiên). Lúc đang chọn thẻ bạn được bảo vệ, trận vẫn chạy.
- **Đồng đội gục thì đứng cạnh bia mộ 3 giây để cứu** (hồi sinh với nửa máu). Chế độ TỰ ĐỘNG cũng biết tự chạy đi cứu, kể cả khi bia mộ ở khá xa.
- Càng đông người càng nhiều quái, Hải Quái càng nhiều máu. Cả đội gục hết hoặc sống đủ 10:00 thì ván kết thúc.
- Biểu cảm: nút mặt cười ở góc phải, hoặc phím 1–4 trên máy tính.
- Bảng xếp hạng: top 50 theo thời gian sống sót, mỗi tên tối đa 3 dòng. Người gục sớm được tính theo thời điểm gục.

## Thiết lập (biến môi trường, đều không bắt buộc)

| Biến | Mặc định | Ý nghĩa |
|---|---|---|
| `PORT` | 3000 | Cổng nghe (Render tự đặt) |
| `DATA_DIR` | `./data` | Nơi lưu `leaderboard.json` |
| `MAX_CONN` | 300 | Tổng số kết nối cùng lúc |
| `MAX_ROOMS` | 60 | Số phòng tối đa |
| `MAX_PER_IP` | 20 | Số kết nối tối đa mỗi địa chỉ IP |
| `ALLOWED_ORIGINS` | trống | Tên miền khác được phép kết nối, ví dụ `https://a.com,https://b.com` |
| `ALLOW_ANY_ORIGIN` | 0 | Đặt 1 để tắt kiểm tra tên miền |

Máy Render miễn phí yếu hơn máy mik thử nghiệm nhiều, nếu thấy giật khi đông người thì hạ `MAX_ROOMS` xuống. Bản 1.1 nặng hơn bản 1.0 một chút vì có thêm hiệu ứng của 16 trái.

## An toàn và giới hạn (nói thẳng)

- Không có khung chat gõ tự do, chỉ có 4 biểu cảm, để máy chủ công khai khỏi phải kiểm duyệt. Tên người chơi chỉ nhận chữ, số, dấu cách, `_ . -`, tối đa 12 ký tự. **Không lọc từ tục**, cần thì thêm bộ lọc trong `cleanName` ở `server.js`.
- Không có đăng nhập, ai cũng đặt được tên bất kỳ, tên có thể trùng hoặc mạo danh.
- Vị trí do máy người chơi báo lên, máy chủ chỉ chặn chạy quá nhanh (cho phép nhanh hơn bình thường khoảng 25%, và tính cả tốc độ của dạng biến hình) và chặn dịch chuyển tức thời. Quái, sát thương, vật phẩm, thẻ, biến hình, hồi sinh, thời gian và bảng xếp hạng đều do máy chủ quyết định. Ai thật sự muốn gian lận bằng cách khác vẫn có thể, nên đừng xem bảng xếp hạng là tuyệt đối.
- Có giới hạn tốc độ tin nhắn, kích thước gói, số kết nối mỗi IP, kiểm tra tên miền của trang kết nối vào, nhịp tim đóng kết nối treo. Nút biến hình bị giới hạn 4 lần/giây.
- Thoát ứng dụng hoặc khoá màn hình giữa ván thì nhân vật đứng yên (và thường mất kết nối), rất dễ gục.
- Chưa có âm thanh.

## Đã kiểm thử gì, chưa kiểm thử gì

Đã chạy bài kiểm tra tự động:

- **Bộ máy trái**: cả 16 trái ở đủ 5 cấp đều gây sát thương, không sinh số lỗi, biến hình bật/tắt/hồi chiêu đúng, luật chọn thẻ đúng (tối đa 5 trái, tối đa 1 trái biến hình, biến hình chỉ từ cấp 5 hoặc trong rương).
- **Máy chủ**: 4 người cùng giữ đủ 16 trái cấp tối đa trong bầy quái dày, 4 phút mô phỏng không lỗi, bước mô phỏng trung bình vài phần nghìn giây, gói dữ liệu mã hoá/giải mã đúng (kể cả loại đạn và dạng biến hình); nút biến hình qua WebSocket thật, bấm dồn dập cũng không sao.
- Giao thức và các cuộc tấn công thô (khung dữ liệu sai, gói quá lớn, spam), logic phòng, cứu đồng đội, giới hạn tốc độ chạy, chặn tên miền lạ.
- 3–4 trình duyệt thật cùng vào phòng, chọn thẻ, gục, được cứu, xem bảng xếp hạng, rớt mạng, ở nhiều cỡ màn hình (điện thoại ngang, dọc, máy tính), nút biến hình vừa khít ở mọi cỡ.
- Cân bằng: chạy hàng trăm ván bằng bot tự chơi để chỉnh sức mạnh từng trái cho tương đối đều nhau.

**Chưa** thử trên điện thoại thật, chưa thử trên hosting thật, chưa có người chơi thật nào ngoài các trình duyệt giả lập, nên tay cầm cảm ứng, độ trễ qua mạng di động và hiệu năng trên máy yếu cần bạn thử giúp. Độ cân bằng do bot đo, người thật chơi sẽ cho cảm nhận khác, cứ nói mik trái nào mạnh/yếu quá để chỉnh.

## Sửa game về sau

Mã giao diện và game nằm trong `client_src/`. Dữ liệu cân bằng (sát thương, hồi chiêu, bảng cấp của 16 trái) ở `data.js`, **bộ máy chạy các trái ở `fruits.js`**, cả hai dùng chung cho máy chủ và trình duyệt nên hai bên luôn giống nhau. Sửa xong chạy:

```
node build_client.js
```

để dựng lại `index.html`. Logic phòng chơi nhiều người nằm ở `sim.js`, mạng và phòng ở `server.js`, mã hoá gói dữ liệu ở `codec.js`.

Muốn thêm một trái mới: khai báo trong `data.js` (mục `WDEF` và `WKEYS`), nếu là kiểu chiêu mới thì viết thêm một hàm trong `fruits.js` và nhánh vẽ hiệu ứng trong `client_src/p5a.js`.

## Gặp lỗi?

- *Không kết nối được*: nếu dùng Render miễn phí, máy chủ có thể đang ngủ, chờ khoảng 1 phút rồi bấm Thử lại. Kiểm tra bạn mở đúng đường dẫn `https://...onrender.com`.
- *Mạng cơ quan hoặc trường chặn WebSocket*: thử mạng khác hoặc dùng 4G.
- *Tên miền riêng bị báo lỗi kết nối*: thêm tên miền đó vào `ALLOWED_ORIGINS`.
- *Máy chủ báo thiếu `fruits.js` khi khởi động*: bạn chưa tải file này lên, xem mục đưa lên mạng ở trên.
