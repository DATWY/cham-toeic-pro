/**
 * CHAM TOEIC Pro — Online Expansion, Facebook OAuth & Cloud Sync Configuration (v29.0)
 * ---------------------------------------------------------------------------------
 * 1. Facebook Login (lấy Tên + Avatar chính chủ cho Bảng xếp hạng & Bình luận):
 *    - Tạo ứng dụng miễn phí tại https://developers.facebook.com/apps/
 *    - Thêm "Facebook Login for Business / Web", thêm domain "datwy.github.io"
 *    - Dán App ID vào `facebookAppId` bên dưới (hoặc dán ngay trong popup Đăng nhập).
 *
 * 2. Cloud Backend (tùy chọn — khi muốn Bình luận & Bảng xếp hạng đồng bộ Real-time nhiều người dùng):
 *    - Tạo project miễn phí tại https://supabase.com
 *    - Dán `supabaseUrl` & `supabaseAnonKey` vào bên dưới (xem file HUONG_DAN_MO_RONG_ONLINE.md).
 */
window.CHAM_CLOUD_CONFIG = {
  siteUrl: "https://datwy.github.io/cham-toeic-pro/",
  siteName: "CHAM TOEIC Pro",
  // Dán Facebook App ID thật vào đây để bật cửa sổ đăng nhập Facebook OAuth chính thức:
  facebookAppId: "",
  facebookApiVersion: "v20.0",
  // Tùy chọn: Dán thông tin Supabase để bật đồng bộ Bảng xếp hạng & Bình luận đa người dùng online:
  supabaseUrl: "",
  supabaseAnonKey: "",
  // Hiển thị dữ liệu bình luận & bảng xếp hạng cộng đồng khởi tạo (tắt thành false khi đã có lượng lớn người dùng thật trên Cloud)
  seedCommunityData: true
};
