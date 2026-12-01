# Hướng dẫn Mở rộng CHAM TOEIC Pro Online cho Người dùng Thật

Web hiện đã tích hợp sẵn **SEO chuẩn Google**, **Facebook Login SDK**, **Bảng xếp hạng (Leaderboard)** và **Hệ thống Bình luận mỗi đề thi** với kiến trúc sẵn sàng kết nối Cloud miễn phí (không cần thuê server backend).

---

## 1. Bật Đăng nhập Facebook chính thức (lấy Tên + Avatar thật trong 60 giây)
1. Truy cập https://developers.facebook.com/apps/ → bấm **Create App** → chọn **Authenticate and request data from users with Facebook Login** (hoặc **Consumer**).
2. Vào **App Settings → Basic**:
   - Sao chép **App ID**.
   - Ô **App Domains**: điền `datwy.github.io`.
   - Ô **Privacy Policy URL**: điền `https://datwy.github.io/cham-toeic-pro/`.
3. Vào **Facebook Login → Settings**:
   - **Valid OAuth Redirect URIs**: thêm `https://datwy.github.io/cham-toeic-pro/`.
   - Bật **Login with the JavaScript SDK = Yes**, **Allowed Domains for the JavaScript SDK**: `https://datwy.github.io`.
4. Chuyển công tắc ứng dụng từ **Development** sang **Live**.
5. Dán `App ID` vào file `js/cloudConfig.js` tại dòng `facebookAppId: "YOUR_APP_ID"` rồi push lên GitHub Pages (hoặc dán nhanh trong mục *Cấu hình Facebook App ID* ngay trong popup Đăng nhập để test tức thì).

---

## 2. Bật Bình luận & Bảng xếp hạng Online đa người dùng (Supabase miễn phí)
Khi mở rộng nhiều người dùng cùng lúc, bạn chỉ cần tạo 1 dự án miễn phí trên **Supabase** (`https://supabase.com`), chạy đoạn SQL bên dưới trong **SQL Editor**, rồi dán `supabaseUrl` & `supabaseAnonKey` vào `js/cloudConfig.js`:

```sql
create table if not exists public.leaderboard_profiles (
  user_id text primary key,
  name text not null,
  avatar_url text,
  provider text default 'facebook',
  best_score integer default 0,
  total_answered integer default 0,
  streak_days integer default 0,
  tests_done integer default 0,
  cefr text default 'B1',
  updated_at timestamptz default now()
);

create table if not exists public.test_comments (
  id text primary key,
  test_slug text not null,
  parent_id text,
  user_id text not null,
  user_name text not null,
  avatar_url text,
  score_badge text,
  q_ref text,
  content text not null,
  likes integer default 0,
  created_at timestamptz default now()
);

alter table public.leaderboard_profiles enable row level security;
alter table public.test_comments enable row level security;

create policy "Public read leaderboard" on public.leaderboard_profiles for select using (true);
create policy "Public upsert leaderboard" on public.leaderboard_profiles for insert with check (true);
create policy "Public update leaderboard" on public.leaderboard_profiles for update using (true);

create policy "Public read comments" on public.test_comments for select using (true);
create policy "Public insert comments" on public.test_comments for insert with check (true);
create policy "Public update comment likes" on public.test_comments for update using (true);
```

---

## 3. Đưa Web lên Top Google (Google Search Console)
1. Vào https://search.google.com/search-console → thêm Property dạng **URL Prefix**: `https://datwy.github.io/cham-toeic-pro/`.
2. Xác minh quyền sở hữu bằng thẻ HTML `<meta name="google-site-verification" ... />` dán vào `<head>` của `index.html`.
3. Vào mục **Sitemaps** → gửi đường dẫn: `https://datwy.github.io/cham-toeic-pro/sitemap.xml`.
4. Kiểm tra thẻ chia sẻ Facebook tại https://developers.facebook.com/tools/debug/ với URL `https://datwy.github.io/cham-toeic-pro/` (ảnh OG 1200×630 tại `assets/icons/og-banner.png` đã được gắn sẵn).
