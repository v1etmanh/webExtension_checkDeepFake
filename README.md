Mô tả ngắn
Extension cho trình duyệt (Chrome/Edge) giúp người dùng kiểm tra nhanh liệu một video (trên web) có khả năng là deepfake bằng cách gọi AI Detection API (self-hosted hoặc third-party) và hiển thị kết quả xác suất.

Stack

Frontend: JavaScript (Manifest V3), HTML, CSS

Backend detection (tùy): Flask API (Python) kết nối tới mô hình AI hoặc dịch vụ 3rd-party

AI: mô hình detection (sử dụng dịch vụ ngoài hoặc model custom)

Communication: Fetch / WebRequest / Content scripts

Tính năng chính

Icon extension hiển thị trạng thái (đang check / safe / suspicious)

Context menu: “Check deepfake”

Gọi API để phân tích frames hoặc metadata

Hiển thị report tỉ lệ khả năng deepfake + lời khuyên

Lưu lịch sử kiểm tra local (localStorage / IndexedDB)

Cài đặt (extension)

Clone repo:

git clone https://github.com/USERNAME/deepfake-detector-extension.git
cd deepfake-detector-extension


Mở chrome://extensions/ → bật Developer mode → Load unpacked → chọn thư mục extension/.

Cài đặt (Flask API)

cd api
python3 -m venv venv
source venv/bin/activate
pip install -r requirements.txt
export FLASK_APP=app.py
export DETECTOR_API_KEY=your_key
flask run --host=0.0.0.0 --port=5000


Biến môi trường (ví dụ)

DETECTOR_API_URL=https://your-ai-endpoint/api/detect
DETECTOR_API_KEY=xxx
FLASK_ENV=production


Lưu ý an toàn & quyền riêng tư

Không upload video người dùng lên dịch vụ công khai nếu không có consent.

Nếu gửi frames tới dịch vụ bên thứ ba, cần thông báo và yêu cầu opt-in.

Deployment

Flask API: deploy lên Heroku / GCP Cloud Run / AWS Lambda

Extension: đóng gói CRX và publish lên Chrome Web Store (tuân thủ chính sách).

License & Links

License: Apache-2.0

Repo: https://github.com/USERNAME/deepfake-detector-extension
