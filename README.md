# AgriOS VN — Hệ thống Quản lý Nông trại Mã nguồn mở trên nền tảng farmOS

**AgriOS VN** là dự án mã nguồn mở xây dựng hệ thống quản lý nông trại thông minh cho mô hình trồng trọt & nhà kính tại Việt Nam, kết hợp sức mạnh lưu trữ dữ liệu chuẩn nông nghiệp của **farmOS 3.x (Drupal + PostgreSQL + JSON:API)** cùng **Dashboard tiếng Việt (React + TypeScript + Leaflet + Recharts)** và **dịch vụ giả lập cảm biến IoT (Python FastAPI)**.

## Tính năng chính

- **farmOS 3.x Core tự động cài đặt**: Tự động khởi tạo database PostgreSQL, bật các module chuẩn (`basic_auth`, `farm_land`, `farm_plant`, `farm_sensor`, `farm_data_stream`, `farm_seeding`, `farm_input`, `farm_harvest`, `farm_observation`, `farm_activity`), cấu hình CORS và JSON:API.
- **Dữ liệu mẫu nông trại Đà Lạt tự động**: Script Python seed sẵn 4 lô đất/nhà kính có ranh giới GIS (WKT), 4 vụ cây trồng (Xà lách Lolo xanh, Cà chua bi Nova, Dâu tây Nhật Hana, Dưa lưới Ichiba), nhật ký chăm sóc/thu hoạch và 12 luồng cảm biến IoT.
- **Bản đồ GIS lô đất tương tác (Leaflet)**: Hiển thị bản đồ OpenStreetMap / ảnh vệ tinh Esri, xem thông số cảm biến ngay trên từng lô và **vẽ trực tiếp đa giác WKT** để tạo lô đất mới.
- **Quản lý mùa vụ & Nhật ký canh tác**: Tạo vụ trồng mới, ghi nhật ký tưới tiêu/bón phân/quan sát/thu hoạch kèm sản lượng (`kg`, `lít`), đánh dấu hoàn thành 1 chạm (`PATCH` lên farmOS JSON:API).
- **Giám sát IoT & Kịch bản thời tiết**: Theo dõi nhiệt độ, độ ẩm đất, độ ẩm không khí theo thời gian thực qua biểu đồ Recharts, kèm cảnh báo nông học tiếng Việt và các kịch bản giả lập (`Bình thường`, `Khô hạn`, `Nắng nóng`, `Mưa lớn`).
- **Chế độ Demo cục bộ thông minh**: Có thể chạy riêng frontend để xem trước và thao tác ngay cả khi chưa bật Docker backend.

## Kiến trúc hệ thống

```mermaid
flowchart LR
    User["Trình duyệt người dùng"] -->|"HTTP :3000"| Dash["Dashboard (React + Nginx)"]
    Dash -->|"/farmos-api/*"| FarmOS["farmOS 3.x Core (Drupal + JSON:API :8080)"]
    Dash -->|"/iot-api/*"| IoT["IoT Simulator (FastAPI :8001)"]
    FarmOS --> DB[("PostgreSQL 16")]
    Seeder["Python Seeder (khởi tạo dữ liệu mẫu)"] -->|"JSON:API + Data Stream"| FarmOS
    IoT -->|"POST /api/data_stream/{uuid}/data"| FarmOS
```

## Cấu trúc thư mục

```text
.
├── docker-compose.yml          # Điều phối 5 services: db, farmos, seeder, iot-simulator, dashboard
├── .env.example                # Biến môi trường mẫu
├── LICENSE                     # Giấy phép mã nguồn mở GPL-2.0-or-later
├── farmos/                     # Dockerfile & script tự động bootstrap farmOS 3.x + CORS
├── scripts/                    # Script Python tạo dữ liệu mẫu nông trại Việt Nam
├── iot-simulator/              # Dịch vụ FastAPI giả lập cảm biến & cảnh báo nông học
└── dashboard/                  # Ứng dụng web React + TypeScript + Tailwind + Leaflet + Recharts
```

## Cài đặt & Chạy nhanh với Docker Compose

> **Yêu cầu:** Đã cài đặt Docker Desktop (Docker Engine + Docker Compose v2).

1. Tạo tệp cấu hình môi trường `.env` từ mẫu:

   ```powershell
   Copy-Item .env.example .env
   ```

2. Khởi chạy toàn bộ hệ thống:

   ```powershell
   docker compose up -d --build
   ```

   *(Lần đầu khởi động sẽ mất khoảng 1–2 phút để farmOS cài đặt schema PostgreSQL và `seeder` nạp dữ liệu mẫu. Bạn có thể theo dõi tiến trình bằng `docker compose logs -f farmos seeder`.)*

3. Truy cập các giao diện sau khi container sẵn sàng:

   | Thành phần | Đường dẫn | Tài khoản mặc định |
   | :--- | :--- | :--- |
   | **AgriOS VN Dashboard (Tiếng Việt)** | http://localhost:3000 | `admin` / `admin123` |
   | **farmOS Core Admin (Drupal UI)** | http://localhost:8080 | `admin` / `admin123` |
   | **IoT Simulator Swagger API Docs** | http://localhost:8001/docs | Không yêu cầu |

## Tối ưu cho máy cấu hình yếu (4GB–8GB RAM)

Hệ thống đã được tinh chỉnh sẵn để chạy mượt trên laptop/PC cấu hình thấp (tổng giới hạn RAM ~`768 MB` cho 4 container chạy nền):

- **farmOS / PHP / Apache**: Tắt Xdebug, bật OPcache cố định và giới hạn `mpm_prefork` (`StartServers 2`, `MaxRequestWorkers 12`).
- **PostgreSQL 16**: Cấu hình `shared_buffers=32MB`, `max_connections=30`, `mem_limit: 192m`.
- **Python & Nginx**: Đóng gói `python:3.12-alpine`, Nginx chạy 1 worker kèm nén Gzip và tắt access log không cần thiết; chu kỳ IoT mặc định `30s` và tự tạm dừng polling khi tab ẩn.
- **Mẹo giảm RAM Docker Desktop trên Windows**: Tạo/cập nhật file `%UserProfile%\.wslconfig`:
  ```ini
  [wsl2]
  memory=2GB
  processors=2
  swap=1GB
  ```
- **Chế độ siêu nhẹ không cần Docker** (chỉ ~100 MB RAM): Chạy riêng `cd dashboard; npm install; npm run dev` để sử dụng toàn bộ giao diện ở chế độ Demo cục bộ.

## Chạy riêng Frontend ở chế độ phát triển (Local Dev)

Nếu bạn muốn phát triển giao diện React mà chưa cần chạy Docker (tự động dùng dữ liệu Demo cục bộ nếu backend chưa bật, hoặc tự proxy tới `localhost:8080` & `localhost:8001` khi backend đang chạy):

```powershell
cd dashboard
npm install
npm run dev
```

Mở trình duyệt tại địa chỉ Vite in ra (mặc định `http://localhost:5173`).

## Tham chiếu tích hợp farmOS JSON:API & Data Stream

- **Danh sách lô đất (WKT Geometry):** `GET /api/asset/land` (`asset--land`, trường `intrinsic_geometry`)
- **Quản lý cây trồng:** `GET/POST /api/asset/plant` (`asset--plant`)
- **Nhật ký canh tác:** `GET/POST/PATCH /api/log/{seeding|input|activity|observation|harvest}`
- **Đẩy dữ liệu cảm biến IoT:** `POST /api/data_stream/{uuid}/data?private_key={key}` với payload JSON:
  ```json
  {
    "timestamp": 1765000000,
    "value": 24.5
  }
  ```

## Giấy phép & Đóng góp

Dự án được phát hành theo giấy phép mã nguồn mở **GPL-2.0-or-later** (tương thích với lõi farmOS/Drupal). Mọi đóng góp (Pull Request, Issue, mở rộng module chăn nuôi/kho vật tư) đều được hoan nghênh!
