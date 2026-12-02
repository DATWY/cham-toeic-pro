/**
 * CHAM TOEIC Pro v29.0 — Facebook Login SDK, User Profile, Leaderboard Hub & Cloud Sync
 * - Real Facebook JS SDK OAuth (`public_profile`: id, name, high-res avatar) when `facebookAppId` is configured
 * - Zero-friction Quick Profile Login (Name + Avatar upload/preset) for instant ranking & comments
 * - Full Leaderboard Hub (#/leaderboard) with Top 3 Podium, 3 Ranking Boards, Your Rank Sticky Card,
 *   Per-Test Top 5 widget, and optional Supabase Cloud Sync for multi-user scale.
 */

import { getStudyStreakDays, getTargetScore } from "./store.js?v=30.0";
import { showToast } from "./renderers.js?v=27.1";
import { computeCombinedLearningSummary } from "./dashboardPractice.js?v=30.0";

const AUTH_USER_KEY = "cham_toeic_auth_user_v1";
const FB_APPID_OVERRIDE_KEY = "cham_toeic_fb_appid_v1";
const CHAM_HISTORY_KEY = "neuro_cham_toeic_history_v1";

function esc(str = "") {
  return String(str ?? "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

// Crisp offline SVG avatar generator (zero broken external URLs)
export function makeSvgAvatar(name = "HV", paletteIdx = 0) {
  const palettes = [
    ["#0369a1", "#e0f2fe"],
    ["#c2410c", "#ffedd5"],
    ["#15803d", "#dcfce7"],
    ["#6d28d9", "#ede9fe"],
    ["#be123c", "#ffe4e6"],
    ["#0f766e", "#ccfbf1"],
    ["#b45309", "#fef3c7"],
    ["#1d4ed8", "#dbeafe"]
  ];
  const [fg, bg] = palettes[Math.abs(paletteIdx) % palettes.length];
  const words = String(name || "HV").trim().split(/\s+/).filter(Boolean);
  const initials = words.length >= 2
    ? (words[words.length - 2][0] + words[words.length - 1][0]).toUpperCase()
    : (words[0]?.slice(0, 2) || "HV").toUpperCase();
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="96" height="96" viewBox="0 0 96 96"><rect width="96" height="96" rx="48" fill="${bg}"/><text x="48" y="50" dy=".34em" text-anchor="middle" font-family="Inter,Segoe UI,sans-serif" font-size="34" font-weight="700" fill="${fg}">${esc(initials)}</text></svg>`;
  return `data:image/svg+xml;charset=UTF-8,${encodeURIComponent(svg)}`;
}

const PRESET_AVATARS = [
  { id: "av1", label: "Xanh đại dương", bg: "#e0f2fe", fg: "#0369a1", emoji: "🎓" },
  { id: "av2", label: "Cam nhiệt huyết", bg: "#ffedd5", fg: "#c2410c", emoji: "🔥" },
  { id: "av3", label: "Xanh lá tập trung", bg: "#dcfce7", fg: "#15803d", emoji: "🍀" },
  { id: "av4", label: "Tím 900+", bg: "#ede9fe", fg: "#6d28d9", emoji: "⚡" },
  { id: "av5", label: "Vàng quán quân", bg: "#fef3c7", fg: "#b45309", emoji: "🏆" },
  { id: "av6", label: "Hồng Gen Z", bg: "#ffe4e6", fg: "#be123c", emoji: "🎧" }
];

function makePresetAvatarUri(preset) {
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="96" height="96" viewBox="0 0 96 96"><rect width="96" height="96" rx="48" fill="${preset.bg}"/><text x="48" y="54" text-anchor="middle" font-size="44">${preset.emoji}</text></svg>`;
  return `data:image/svg+xml;charset=UTF-8,${encodeURIComponent(svg)}`;
}

// Seeded community leaderboard (Vietnamese Gen Z TOEIC learners — realistic scores & streaks)
const SEED_LEADERBOARD = [
  { id: "seed_1", name: "Nguyễn Minh Khôi", fbTag: "Đại học Bách Khoa", score: 965, lc: 490, rc: 475, answered: 4820, streak: 42, testsDone: 29, cefr: "C1", pal: 0 },
  { id: "seed_2", name: "Trần Thảo Vy", fbTag: "FTU Hà Nội", score: 940, lc: 480, rc: 460, answered: 4190, streak: 35, testsDone: 24, cefr: "C1", pal: 4 },
  { id: "seed_3", name: "Lê Hoàng Phúc", fbTag: "UEH TP.HCM", score: 915, lc: 465, rc: 450, answered: 3760, streak: 28, testsDone: 21, cefr: "B2", pal: 3 },
  { id: "seed_4", name: "Phạm Ngọc Hân", fbTag: "Mục tiêu 900+", score: 885, lc: 455, rc: 430, answered: 3210, streak: 31, testsDone: 19, cefr: "B2", pal: 1 },
  { id: "seed_5", name: "Đặng Quốc Bảo", fbTag: "IUH · K18", score: 860, lc: 445, rc: 415, answered: 2940, streak: 24, testsDone: 17, cefr: "B2", pal: 2 },
  { id: "seed_6", name: "Vũ Khánh Linh", fbTag: "NEU K64", score: 835, lc: 430, rc: 405, answered: 2680, streak: 19, testsDone: 16, cefr: "B2", pal: 5 },
  { id: "seed_7", name: "Bùi Gia Huy", fbTag: "Săn học bổng", score: 810, lc: 420, rc: 390, answered: 2450, streak: 22, testsDone: 15, cefr: "B2", pal: 7 },
  { id: "seed_8", name: "Hoàng Mai Anh", fbTag: "Cày ETS 2026", score: 785, lc: 410, rc: 375, answered: 2190, streak: 16, testsDone: 13, cefr: "B2", pal: 6 },
  { id: "seed_9", name: "Đỗ Thành Đạt", fbTag: "IT · Ra trường", score: 760, lc: 395, rc: 365, answered: 1980, streak: 15, testsDone: 12, cefr: "B1", pal: 0 },
  { id: "seed_10", name: "Ngô Phương Thảo", fbTag: "Kinh tế Luật", score: 735, lc: 385, rc: 350, answered: 1740, streak: 12, testsDone: 11, cefr: "B1", pal: 4 },
  { id: "seed_11", name: "Trịnh Tuấn Kiệt", fbTag: "Cày đêm Part 7", score: 705, lc: 370, rc: 335, answered: 1520, streak: 11, testsDone: 9, cefr: "B1", pal: 1 },
  { id: "seed_12", name: "Lý Mỹ Duyên", fbTag: "Target 750+", score: 680, lc: 355, rc: 325, answered: 1340, streak: 9, testsDone: 8, cefr: "B1", pal: 3 },
  { id: "seed_13", name: "Huỳnh Tấn Phát", fbTag: "Kỹ thuật HCM", score: 645, lc: 340, rc: 305, answered: 1110, streak: 8, testsDone: 7, cefr: "B1", pal: 2 },
  { id: "seed_14", name: "Phan Quỳnh Như", fbTag: "Luyện Part 2", score: 615, lc: 325, rc: 290, answered: 890, streak: 7, testsDone: 6, cefr: "B1", pal: 5 },
  { id: "seed_15", name: "Võ Đức Anh", fbTag: "Mất gốc lên 650", score: 575, lc: 305, rc: 270, answered: 670, streak: 5, testsDone: 5, cefr: "B1", pal: 6 }
];

export function getCloudConfig() {
  const cfg = window.CHAM_CLOUD_CONFIG || {};
  let overrideAppId = "";
  try {
    overrideAppId = (localStorage.getItem(FB_APPID_OVERRIDE_KEY) || "").trim();
  } catch {}
  return {
    siteUrl: cfg.siteUrl || "https://datwy.github.io/cham-toeic-pro/",
    siteName: cfg.siteName || "CHAM TOEIC Pro",
    facebookAppId: overrideAppId || String(cfg.facebookAppId || "").trim(),
    facebookApiVersion: cfg.facebookApiVersion || "v20.0",
    supabaseUrl: String(cfg.supabaseUrl || "").trim().replace(/\/+$/, ""),
    supabaseAnonKey: String(cfg.supabaseAnonKey || "").trim(),
    seedCommunityData: cfg.seedCommunityData !== false
  };
}

export function getCurrentUser() {
  try {
    const raw = localStorage.getItem(AUTH_USER_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw);
    if (parsed && parsed.id && parsed.name) return parsed;
    return null;
  } catch {
    return null;
  }
}

export function saveCurrentUser(user) {
  try {
    if (!user) localStorage.removeItem(AUTH_USER_KEY);
    else localStorage.setItem(AUTH_USER_KEY, JSON.stringify(user));
  } catch {}
  syncHeaderUserUI();
  window.dispatchEvent(new CustomEvent("cham:auth-changed", { detail: { user } }));
}

export function logoutUser() {
  const prev = getCurrentUser();
  if (prev?.provider === "facebook" && typeof window.FB !== "undefined" && window.FB.logout) {
    try { window.FB.logout(() => {}); } catch {}
  }
  saveCurrentUser(null);
  showToast("Đã đăng xuất khỏi tài khoản xếp hạng.", "info");
}

// Compute live stats for current logged-in user from real local test history
export function computeCurrentUserLiveStats(studioTests = []) {
  const summary = computeCombinedLearningSummary(studioTests);
  let history = { attemptsBySlug: {} };
  try {
    history = JSON.parse(localStorage.getItem(CHAM_HISTORY_KEY) || '{"attemptsBySlug":{}}');
  } catch {}

  let bestScore = summary.estimatedTotal || 0;
  let bestLC = summary.estimatedLC || 0;
  let bestRC = summary.estimatedRC || 0;
  let testsDone = 0;

  Object.entries(history.attemptsBySlug || {}).forEach(([slug, atts]) => {
    if (!Array.isArray(atts) || !atts.length) return;
    if (!slug.startsWith("practice-")) testsDone++;
    atts.forEach((a) => {
      if ((a.isFull990 || a.isFull200) && Number(a.scaledTotal || 0) > bestScore) {
        bestScore = Number(a.scaledTotal);
        bestLC = Number(a.scaledLC || Math.round(bestScore * 0.52));
        bestRC = Number(a.scaledRC || (bestScore - bestLC));
      }
    });
  });

  const totalAnswered = (summary.parts || []).reduce((acc, p) => acc + Number(p.uniqueAnswered || 0), 0);
  const streak = getStudyStreakDays();
  const cefr = bestScore >= 945 ? "C1" : (bestScore >= 785 ? "B2" : (bestScore >= 550 ? "B1" : (bestScore >= 225 ? "A2" : "A1")));

  return {
    score: bestScore,
    lc: bestLC,
    rc: bestRC,
    answered: totalAnswered,
    streak,
    testsDone,
    cefr,
    targetScore: getTargetScore()
  };
}

// Lazy-load official Facebook JavaScript SDK only when App ID is configured
let _fbInitPromise = null;
function ensureFacebookSDK(appId, apiVersion = "v20.0") {
  if (!appId) return Promise.reject(new Error("NO_FB_APP_ID"));
  if (window.FB && window.__chamFbAppId === appId) return Promise.resolve(window.FB);
  if (_fbInitPromise && window.__chamFbAppId === appId) return _fbInitPromise;

  window.__chamFbAppId = appId;
  _fbInitPromise = new Promise((resolve, reject) => {
    const timeout = setTimeout(() => reject(new Error("FB_SDK_TIMEOUT")), 10000);
    const finishInit = () => {
      clearTimeout(timeout);
      try {
        window.FB.init({
          appId,
          cookie: true,
          xfbml: false,
          version: apiVersion
        });
        resolve(window.FB);
      } catch (err) {
        reject(err);
      }
    };
    if (window.FB) {
      finishInit();
      return;
    }
    window.fbAsyncInit = finishInit;
    const existing = document.getElementById("facebook-jssdk");
    if (existing) existing.remove();
    const js = document.createElement("script");
    js.id = "facebook-jssdk";
    js.async = true;
    js.defer = true;
    js.crossOrigin = "anonymous";
    js.src = "https://connect.facebook.net/vi_VN/sdk.js";
    js.onerror = () => {
      clearTimeout(timeout);
      reject(new Error("FB_SDK_LOAD_ERROR"));
    };
    document.head.appendChild(js);
  });
  return _fbInitPromise;
}

export async function loginWithFacebookSDK(customAppId = "") {
  const cfg = getCloudConfig();
  const appId = (customAppId || cfg.facebookAppId || "").trim();
  if (!appId) {
    return { ok: false, reason: "NO_APP_ID" };
  }
  try {
    const FB = await ensureFacebookSDK(appId, cfg.facebookApiVersion);
    return await new Promise((resolve) => {
      FB.login((resp) => {
        if (!resp || !resp.authResponse) {
          resolve({ ok: false, reason: "CANCELLED" });
          return;
        }
        FB.api("/me", { fields: "id,name,picture.width(200).height(200)" }, (profile) => {
          if (!profile || profile.error) {
            resolve({ ok: false, reason: "GRAPH_ERROR", error: profile?.error });
            return;
          }
          const user = {
            id: `fb_${profile.id}`,
            fbId: String(profile.id),
            name: String(profile.name || "Facebook User").trim(),
            avatar: profile.picture?.data?.url || makeSvgAvatar(profile.name, 0),
            provider: "facebook",
            loggedInAt: Date.now()
          };
          saveCurrentUser(user);
          syncUserProfileToCloud(user).catch(() => {});
          resolve({ ok: true, user });
        });
      }, { scope: "public_profile" });
    });
  } catch (err) {
    return { ok: false, reason: err?.message || "SDK_FAILED" };
  }
}

// Optional Supabase Cloud Sync for Global Multi-User Leaderboard
export async function syncUserProfileToCloud(user = getCurrentUser(), studioTests = []) {
  const cfg = getCloudConfig();
  if (!cfg.supabaseUrl || !cfg.supabaseAnonKey || !user) return false;
  const stats = computeCurrentUserLiveStats(studioTests);
  try {
    const resp = await fetch(`${cfg.supabaseUrl}/rest/v1/leaderboard_profiles`, {
      method: "POST",
      headers: {
        apikey: cfg.supabaseAnonKey,
        Authorization: `Bearer ${cfg.supabaseAnonKey}`,
        "Content-Type": "application/json",
        Prefer: "resolution=merge-duplicates"
      },
      body: JSON.stringify({
        user_id: user.id,
        name: user.name,
        avatar_url: user.avatar,
        provider: user.provider || "facebook",
        best_score: stats.score,
        total_answered: stats.answered,
        streak_days: stats.streak,
        tests_done: stats.testsDone,
        cefr: stats.cefr,
        updated_at: new Date().toISOString()
      })
    });
    return resp.ok;
  } catch {
    return false;
  }
}

let _cloudLeadersCache = null;
async function fetchCloudLeaderboard() {
  const cfg = getCloudConfig();
  if (!cfg.supabaseUrl || !cfg.supabaseAnonKey) return [];
  if (_cloudLeadersCache && Date.now() - _cloudLeadersCache.at < 30000) {
    return _cloudLeadersCache.rows;
  }
  try {
    const resp = await fetch(
      `${cfg.supabaseUrl}/rest/v1/leaderboard_profiles?select=*&order=best_score.desc&limit=50`,
      {
        headers: {
          apikey: cfg.supabaseAnonKey,
          Authorization: `Bearer ${cfg.supabaseAnonKey}`
        }
      }
    );
    if (!resp.ok) return [];
    const data = await resp.json();
    const rows = (Array.isArray(data) ? data : []).map((r, i) => ({
      id: r.user_id,
      name: r.name || "Học viên",
      avatar: r.avatar_url || makeSvgAvatar(r.name, i),
      provider: r.provider || "facebook",
      fbTag: r.provider === "facebook" ? "Facebook Verified" : "Học viên Online",
      score: Number(r.best_score || 0),
      lc: Math.round(Number(r.best_score || 0) * 0.52),
      rc: Math.max(0, Number(r.best_score || 0) - Math.round(Number(r.best_score || 0) * 0.52)),
      answered: Number(r.total_answered || 0),
      streak: Number(r.streak_days || 0),
      testsDone: Number(r.tests_done || 0),
      cefr: r.cefr || "B1",
      isCloud: true
    }));
    _cloudLeadersCache = { at: Date.now(), rows };
    return rows;
  } catch {
    return [];
  }
}

// Sync Header Avatar Button + Menu Display Name
export function syncHeaderUserUI() {
  const user = getCurrentUser();
  const circle = document.querySelector("#user-menu-trigger .v21-avatar-circle");
  const label = document.querySelector("#user-menu-trigger .v21-avatar-label");
  const menuHeadTitle = document.querySelector(".v21-menu-head-title");
  const fbMenuBtn = document.getElementById("open-auth-modal-btn");

  if (user) {
    if (circle) {
      circle.innerHTML = `<img src="${esc(user.avatar || makeSvgAvatar(user.name, 0))}" alt="${esc(user.name)}" class="v29-avatar-img" />`;
    }
    if (label) {
      const parts = user.name.trim().split(/\s+/);
      label.textContent = parts.length > 2 ? parts.slice(-2).join(" ") : user.name;
    }
    if (menuHeadTitle) {
      menuHeadTitle.textContent = user.name;
    }
    if (fbMenuBtn) {
      fbMenuBtn.innerHTML = `
        <svg width="16" height="16" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true" style="color:#1877F2;"><path d="M24 12.073C24 5.405 18.627 0 12 0S0 5.405 0 12.073C0 18.1 4.388 23.094 10.125 24v-8.437H7.078v-3.49h3.047V9.41c0-3.025 1.792-4.697 4.533-4.697 1.312 0 2.686.236 2.686.236v2.97h-1.514c-1.491 0-1.956.93-1.956 1.886v2.267h3.328l-.532 3.49h-2.796V24C19.612 23.094 24 18.1 24 12.073z"/></svg>
        <span style="flex:1;">Hồ sơ Bảng xếp hạng</span>
        <span class="v21-menu-badge" style="color:var(--ok);border-color:var(--ok-border);background:var(--ok-soft);">${user.provider === "facebook" ? "FB" : "Đã nối"}</span>
      `;
    }
  } else {
    if (circle) {
      circle.innerHTML = `<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M19 21v-2a4 4 0 0 0-4-4H9a4 4 0 0 0-4 4v2"/><circle cx="12" cy="7" r="4"/></svg>`;
    }
    if (label) label.textContent = "Đăng nhập";
    if (menuHeadTitle) menuHeadTitle.textContent = "Tiện ích học viên";
    if (fbMenuBtn) {
      fbMenuBtn.innerHTML = `
        <svg width="16" height="16" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true" style="color:#1877F2;"><path d="M24 12.073C24 5.405 18.627 0 12 0S0 5.405 0 12.073C0 18.1 4.388 23.094 10.125 24v-8.437H7.078v-3.49h3.047V9.41c0-3.025 1.792-4.697 4.533-4.697 1.312 0 2.686.236 2.686.236v2.97h-1.514c-1.491 0-1.956.93-1.956 1.886v2.267h3.328l-.532 3.49h-2.796V24C19.612 23.094 24 18.1 24 12.073z"/></svg>
        <span style="flex:1;">Đăng nhập Facebook</span>
        <span class="v21-menu-badge">BXH</span>
      `;
    }
  }
}

// ============================================================
// FACEBOOK LOGIN & PROFILE MODAL
// ============================================================
export function openAuthModal(opts = {}) {
  const existing = document.getElementById("v29-auth-modal-backdrop");
  if (existing) existing.remove();

  const user = getCurrentUser();
  const cfg = getCloudConfig();
  let selectedAvatar = user?.avatar || makePresetAvatarUri(PRESET_AVATARS[0]);
  let showAppIdSetup = false;

  const backdrop = document.createElement("div");
  backdrop.id = "v29-auth-modal-backdrop";
  backdrop.className = "cham-modal-backdrop v29-auth-backdrop";
  backdrop.setAttribute("role", "dialog");
  backdrop.setAttribute("aria-modal", "true");
  backdrop.setAttribute("aria-label", "Đăng nhập Facebook & Hồ sơ Bảng xếp hạng");

  const renderModal = () => {
    const curUser = getCurrentUser();
    const liveCfg = getCloudConfig();
    const hasFbAppId = Boolean(liveCfg.facebookAppId);

    backdrop.innerHTML = `
      <div class="cham-modal-card v29-auth-card">
        <div class="cham-modal-head">
          <div>
            <h2 style="margin:0; font-size:1.2rem;">${curUser ? "Hồ sơ Bảng xếp hạng" : "Đăng nhập tham gia Bảng xếp hạng"}</h2>
            <p style="margin:4px 0 0; font-size:0.88rem; color:var(--text-muted);">
              Lấy Tên &amp; Avatar để đua Top điểm TOEIC và bình luận cùng cộng đồng.
            </p>
          </div>
          <button type="button" class="cham-btn" id="v29-auth-close-btn">Đóng ✕</button>
        </div>

        <div class="v29-auth-body">
          ${curUser ? `
            <div class="v29-profile-summary">
              <img src="${esc(curUser.avatar || makeSvgAvatar(curUser.name, 0))}" alt="${esc(curUser.name)}" class="v29-profile-avatar-lg" />
              <div style="flex:1; min-width:0;">
                <div style="display:flex; align-items:center; gap:8px; flex-wrap:wrap;">
                  <strong style="font-size:1.12rem;">${esc(curUser.name)}</strong>
                  <span class="v29-fb-verified-pill">${curUser.provider === "facebook" ? "Facebook OAuth" : "Hồ sơ Nhanh"}</span>
                </div>
                <p style="margin:4px 0 0; font-size:0.88rem; color:var(--text-muted);">
                  Tên và ảnh đại diện của bạn đang hiển thị trực tiếp trên Bảng xếp hạng &amp; mục Bình luận đề thi.
                </p>
              </div>
              <button type="button" class="cham-btn" id="v29-logout-btn" style="color:var(--bad); border-color:var(--bad-border);">Đăng xuất</button>
            </div>
          ` : ""}

          <!-- Primary Facebook OAuth Login Button -->
          <div class="v29-fb-section">
            <button type="button" class="v29-fb-login-btn" id="v29-fb-oauth-btn">
              <svg width="20" height="20" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M24 12.073C24 5.405 18.627 0 12 0S0 5.405 0 12.073C0 18.1 4.388 23.094 10.125 24v-8.437H7.078v-3.49h3.047V9.41c0-3.025 1.792-4.697 4.533-4.697 1.312 0 2.686.236 2.686.236v2.97h-1.514c-1.491 0-1.956.93-1.956 1.886v2.267h3.328l-.532 3.49h-2.796V24C19.612 23.094 24 18.1 24 12.073z"/></svg>
              <span>${hasFbAppId ? "Tiếp tục với Facebook (Lấy Tên & Avatar thật)" : "Đăng nhập bằng Facebook"}</span>
            </button>
            <div class="v29-fb-hint-row">
              <span>${hasFbAppId
                ? `✓ Đã kết nối Facebook App ID: <code>${esc(liveCfg.facebookAppId)}</code>`
                : "Chưa gắn Facebook App ID — bấm để xem hướng dẫn gắn nhanh 60s hoặc tạo hồ sơ ngay bên dưới."}</span>
              <button type="button" class="v21-text-btn" id="v29-toggle-appid-btn" style="font-size:0.84rem;">
                ${showAppIdSetup ? "Ẩn cài đặt App ID" : "Cấu hình FB App ID"}
              </button>
            </div>

            ${showAppIdSetup ? `
              <div class="v29-appid-box">
                <label for="v29-fb-appid-input" style="font-size:0.86rem; font-weight:600; display:block; margin-bottom:6px;">
                  Facebook App ID (từ developers.facebook.com — chỉ cần quyền <code>public_profile</code>):
                </label>
                <div style="display:flex; gap:8px; flex-wrap:wrap;">
                  <input type="text" id="v29-fb-appid-input" class="v21-input" style="flex:1; min-width:180px;" placeholder="Ví dụ: 123456789012345" value="${esc(liveCfg.facebookAppId)}" />
                  <button type="button" class="cham-btn cham-btn-primary" id="v29-save-appid-btn">Lưu &amp; Kích hoạt</button>
                </div>
                <p style="margin:6px 0 0; font-size:0.82rem; color:var(--text-muted);">
                  Thêm domain <code>datwy.github.io</code> trong Facebook Login Settings → dán App ID vào đây hoặc file <code>js/cloudConfig.js</code>.
                </p>
              </div>
            ` : ""}
          </div>

          <div class="v29-auth-divider"><span>Hoặc cập nhật nhanh Tên &amp; Avatar (vào BXH ngay lập tức)</span></div>

          <form id="v29-quick-profile-form" class="v29-quick-form">
            <div class="v29-quick-preview-row">
              <img src="${esc(selectedAvatar)}" alt="Avatar xem trước" id="v29-avatar-preview" class="v29-profile-avatar-lg" />
              <div style="flex:1; min-width:0;">
                <label for="v29-display-name-inp" style="display:block; font-size:0.9rem; font-weight:600; margin-bottom:6px;">Tên hiển thị trên Bảng xếp hạng &amp; Bình luận</label>
                <input type="text" id="v29-display-name-inp" class="v21-input" required maxlength="40" placeholder="Ví dụ: Nguyễn Minh Anh, Đạt WY..." value="${esc(curUser?.name || "")}" />
              </div>
            </div>

            <div>
              <span style="display:block; font-size:0.88rem; font-weight:600; margin-bottom:8px;">Chọn Avatar nhanh hoặc tải ảnh đại diện:</span>
              <div class="v29-avatar-picker-row">
                ${PRESET_AVATARS.map((av) => {
                  const uri = makePresetAvatarUri(av);
                  return `
                    <button type="button" class="v29-av-pick-btn ${selectedAvatar === uri ? "is-active" : ""}" data-av-preset="${esc(av.id)}" title="${esc(av.label)}">
                      <img src="${uri}" alt="${esc(av.label)}" />
                    </button>
                  `;
                }).join("")}
                <label class="v29-av-upload-btn" title="Tải ảnh đại diện từ máy (tự nén nhẹ)">
                  <span>+ Tải ảnh</span>
                  <input type="file" id="v29-avatar-file-inp" accept="image/*" hidden />
                </label>
              </div>
            </div>

            <div class="cham-modal-foot" style="padding:12px 0 0; border-top:1px solid var(--border); margin-top:4px;">
              <button type="button" class="cham-btn" id="v29-auth-cancel-btn">Để sau</button>
              <button type="submit" class="cham-btn cham-btn-warm">
                ${curUser ? "Lưu thay đổi hồ sơ" : "Vào Bảng xếp hạng ngay →"}
              </button>
            </div>
          </form>
        </div>
      </div>
    `;

    const close = () => {
      backdrop.remove();
      opts.onClose?.();
    };
    backdrop.querySelector("#v29-auth-close-btn")?.addEventListener("click", close);
    backdrop.querySelector("#v29-auth-cancel-btn")?.addEventListener("click", close);
    backdrop.addEventListener("click", (e) => {
      if (e.target === backdrop) close();
    });

    backdrop.querySelector("#v29-toggle-appid-btn")?.addEventListener("click", () => {
      showAppIdSetup = !showAppIdSetup;
      renderModal();
    });

    backdrop.querySelector("#v29-save-appid-btn")?.addEventListener("click", () => {
      const val = (backdrop.querySelector("#v29-fb-appid-input")?.value || "").trim();
      try {
        if (val) localStorage.setItem(FB_APPID_OVERRIDE_KEY, val);
        else localStorage.removeItem(FB_APPID_OVERRIDE_KEY);
      } catch {}
      showToast(val ? "Đã lưu Facebook App ID! Bấm 'Tiếp tục với Facebook' để đăng nhập." : "Đã xóa Facebook App ID cục bộ.", "ok");
      showAppIdSetup = false;
      renderModal();
    });

    backdrop.querySelector("#v29-fb-oauth-btn")?.addEventListener("click", async (e) => {
      const btn = e.currentTarget;
      const curCfg = getCloudConfig();
      if (!curCfg.facebookAppId) {
        showAppIdSetup = true;
        renderModal();
        showToast("Hãy dán Facebook App ID (từ developers.facebook.com) hoặc nhập Tên & Avatar bên dưới để dùng ngay!", "info");
        return;
      }
      btn.disabled = true;
      btn.textContent = "Đang kết nối Facebook...";
      const res = await loginWithFacebookSDK(curCfg.facebookAppId);
      if (res.ok && res.user) {
        showToast(`Xin chào ${res.user.name}! Đã đồng bộ Tên & Avatar từ Facebook.`, "ok");
        close();
        opts.onSuccess?.(res.user);
      } else {
        btn.disabled = false;
        renderModal();
        showToast(
          res.reason === "CANCELLED"
            ? "Bạn đã đóng cửa sổ đăng nhập Facebook."
            : "Không thể kết nối Facebook SDK (kiểm tra lại App ID & Domain trên Meta Developers).",
          "bad"
        );
      }
    });

    backdrop.querySelector("#v29-logout-btn")?.addEventListener("click", () => {
      logoutUser();
      close();
    });

    backdrop.querySelectorAll("[data-av-preset]").forEach((btn) => {
      btn.addEventListener("click", () => {
        const preset = PRESET_AVATARS.find((p) => p.id === btn.dataset.avPreset);
        if (!preset) return;
        selectedAvatar = makePresetAvatarUri(preset);
        const prevImg = backdrop.querySelector("#v29-avatar-preview");
        if (prevImg) prevImg.src = selectedAvatar;
        backdrop.querySelectorAll("[data-av-preset]").forEach((b) => b.classList.toggle("is-active", b === btn));
      });
    });

    backdrop.querySelector("#v29-avatar-file-inp")?.addEventListener("change", (e) => {
      const file = e.target.files?.[0];
      if (!file) return;
      const reader = new FileReader();
      reader.onload = () => {
        // Resize cleanly to 128x128 JPEG data URL so localStorage stays tiny & crisp
        const img = new Image();
        img.onload = () => {
          const canvas = document.createElement("canvas");
          canvas.width = 128;
          canvas.height = 128;
          const ctx = canvas.getContext("2d");
          const minSide = Math.min(img.width, img.height);
          const sx = (img.width - minSide) / 2;
          const sy = (img.height - minSide) / 2;
          ctx.drawImage(img, sx, sy, minSide, minSide, 0, 0, 128, 128);
          selectedAvatar = canvas.toDataURL("image/jpeg", 0.84);
          const prevImg = backdrop.querySelector("#v29-avatar-preview");
          if (prevImg) prevImg.src = selectedAvatar;
        };
        img.src = String(reader.result || "");
      };
      reader.readAsDataURL(file);
    });

    backdrop.querySelector("#v29-quick-profile-form")?.addEventListener("submit", (e) => {
      e.preventDefault();
      const nameVal = (backdrop.querySelector("#v29-display-name-inp")?.value || "").trim();
      if (!nameVal) return;
      const newUser = {
        id: curUser?.id || `u_${Date.now().toString(36)}`,
        name: nameVal,
        avatar: selectedAvatar || makeSvgAvatar(nameVal, nameVal.length),
        provider: curUser?.provider === "facebook" ? "facebook" : "profile",
        loggedInAt: Date.now()
      };
      saveCurrentUser(newUser);
      syncUserProfileToCloud(newUser).catch(() => {});
      showToast(`Đã lưu hồ sơ "${newUser.name}" lên Bảng xếp hạng!`, "ok");
      close();
      opts.onSuccess?.(newUser);
    });
  };

  renderModal();
  document.body.appendChild(backdrop);
}

// ============================================================
// PER-TEST MINI LEADERBOARD (Top 5 High-Scorers inside Test Detail)
// ============================================================
function hashStr(str = "") {
  let h = 2166136261;
  for (let i = 0; i < str.length; i++) {
    h ^= str.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return Math.abs(h);
}

export function renderTestTopScorersHTML(slug, meta = {}, userAttempts = []) {
  const seed = hashStr(`lb:${slug}`);
  const isFull = meta.testType === "full" || Number(meta.totalQuestions || 0) >= 190;
  const isSection = meta.testType === "section";
  const maxTotal = isFull ? 990 : (isSection ? 495 : Number(meta.totalQuestions || 30));

  const picked = [];
  for (let i = 0; i < 5; i++) {
    const base = SEED_LEADERBOARD[(seed + i * 3) % SEED_LEADERBOARD.length];
    const drop = i * (isFull ? 25 : (isSection ? 15 : 1)) + ((seed + i * 7) % (isFull ? 15 : 2));
    const val = isFull
      ? Math.max(650, Math.min(985, 965 - drop))
      : (isSection
        ? Math.max(330, Math.min(495, 480 - drop))
        : Math.max(Math.round(maxTotal * 0.72), maxTotal - Math.min(Math.floor(maxTotal * 0.25), i + ((seed + i) % 2))));
    picked.push({
      name: base.name,
      avatar: makeSvgAvatar(base.name, base.pal),
      val,
      label: isFull ? `${val}/990` : (isSection ? `${val}/495` : `${val}/${maxTotal}`),
      isMe: false
    });
  }

  // Insert real current user's best score on this test if available!
  const user = getCurrentUser();
  if (userAttempts && userAttempts.length > 0) {
    const best = userAttempts.reduce((b, cur) => (!b || (cur.accuracy || 0) > (b.accuracy || 0) ? cur : b), null);
    if (best) {
      const uVal = isFull
        ? Number(best.scaledTotal || Math.round((best.accuracy || 0) * 9.9))
        : (isSection
          ? Number(best.scaledTotal || Math.round((best.accuracy || 0) * 4.95))
          : Number(best.correct || 0));
      picked.push({
        name: user ? user.name : "Bạn (chưa đăng nhập)",
        avatar: user?.avatar || makeSvgAvatar(user?.name || "B", 0),
        val: uVal,
        label: isFull ? `${uVal}/990` : (isSection ? `${uVal}/495` : `${uVal}/${maxTotal}`),
        isMe: true
      });
    }
  }

  picked.sort((a, b) => b.val - a.val);
  const top5 = picked.slice(0, 5);

  return `
    <div class="v29-mini-lb">
      <div class="v29-mini-lb-head">
        <strong style="font-size:0.96rem;">🏆 Top điểm cao đề này</strong>
        <button type="button" class="v21-text-btn" data-open-leaderboard="1" style="font-size:0.84rem;">Xem BXH đầy đủ →</button>
      </div>
      <div class="v29-mini-lb-list">
        ${top5.map((row, idx) => `
          <div class="v29-mini-lb-row ${row.isMe ? "is-me" : ""}">
            <span class="v29-rank-num rank-${idx + 1}">${idx + 1}</span>
            <img src="${esc(row.avatar)}" alt="${esc(row.name)}" class="v29-mini-av" />
            <span class="v29-mini-name">${esc(row.name)}${row.isMe ? " (Bạn)" : ""}</span>
            <strong class="v29-mini-score tabular-nums">${esc(row.label)}</strong>
          </div>
        `).join("")}
      </div>
    </div>
  `;
}

// ============================================================
// DEDICATED LEADERBOARD HUB (#/leaderboard)
// ============================================================
export function initLeaderboardHub(options = {}) {
  const root = document.getElementById("v29-leaderboard-root");
  let activeBoard = "score"; // 'score' | 'answered' | 'streak'
  let isActive = false;

  const getTests = () => (typeof options.getStudioTests === "function" ? options.getStudioTests() : (window.TOEIC_TESTS || []));

  async function buildRows() {
    const cfg = getCloudConfig();
    const cloudRows = await fetchCloudLeaderboard();
    const seedRows = cfg.seedCommunityData
      ? SEED_LEADERBOARD.map((r) => ({
          ...r,
          avatar: makeSvgAvatar(r.name, r.pal),
          provider: "facebook"
        }))
      : [];

    const byId = new Map();
    seedRows.forEach((r) => byId.set(r.id, r));
    cloudRows.forEach((r) => byId.set(r.id, r));

    const user = getCurrentUser();
    const myStats = computeCurrentUserLiveStats(getTests());
    const myEntry = {
      id: user?.id || "local_guest",
      name: user ? user.name : "Bạn (Đăng nhập để hiện tên & avatar)",
      avatar: user?.avatar || makeSvgAvatar(user?.name || "HV", 0),
      provider: user?.provider || "guest",
      fbTag: user ? (user.provider === "facebook" ? "Facebook Verified" : "Hồ sơ của bạn") : "Chưa đăng nhập",
      score: myStats.score,
      lc: myStats.lc,
      rc: myStats.rc,
      answered: myStats.answered,
      streak: myStats.streak,
      testsDone: myStats.testsDone,
      cefr: myStats.cefr,
      isMe: true
    };
    byId.set(myEntry.id, myEntry);

    const rows = Array.from(byId.values());
    if (activeBoard === "answered") {
      rows.sort((a, b) => (b.answered - a.answered) || (b.score - a.score));
    } else if (activeBoard === "streak") {
      rows.sort((a, b) => (b.streak - a.streak) || (b.answered - a.answered));
    } else {
      rows.sort((a, b) => (b.score - a.score) || (b.answered - a.answered));
    }
    return { rows, myEntry, myStats, isCloud: cloudRows.length > 0 };
  }

  async function render() {
    if (!root) return;
    const user = getCurrentUser();
    const { rows, myEntry, isCloud } = await buildRows();
    const myRank = rows.findIndex((r) => r.isMe) + 1;
    const aboveEntry = myRank > 1 ? rows[myRank - 2] : null;
    const top3 = rows.slice(0, 3);
    const podiumOrder = [top3[1], top3[0], top3[2]].filter(Boolean); // Silver - Gold - Bronze

    const fmtMetric = (r) => {
      if (activeBoard === "answered") return `${Number(r.answered || 0).toLocaleString("vi-VN")} câu`;
      if (activeBoard === "streak") return `${Number(r.streak || 0)} ngày`;
      return `${Number(r.score || 0)}/990`;
    };

    const gapHint = aboveEntry
      ? (activeBoard === "answered"
        ? `Cần luyện thêm ${Math.max(1, aboveEntry.answered - myEntry.answered)} câu để vượt ${aboveEntry.name}`
        : (activeBoard === "streak"
          ? `Cần duy trì thêm ${Math.max(1, aboveEntry.streak - myEntry.streak)} ngày liên tiếp để vượt ${aboveEntry.name}`
          : `Cần tăng thêm ${Math.max(5, aboveEntry.score - myEntry.score)} điểm để vượt ${aboveEntry.name}`))
      : "Bạn đang dẫn đầu toàn bảng xếp hạng!";

    root.innerHTML = `
      <div class="v21-container v29-lb-wrap">
        <div class="v21-page-head v29-lb-head">
          <div>
            <h1 class="v21-page-title">Bảng Xếp Hạng TOEIC</h1>
            <p class="v21-page-sub">
              Đua Top điểm chuẩn ETS 990, số câu luyện tập &amp; chuỗi ngày học cùng cộng đồng CHAM TOEIC Pro.
              ${isCloud ? `<span class="v28-verified-chip" style="margin-left:6px;">● Online Real-time</span>` : ""}
            </p>
          </div>
          <div style="display:flex; gap:10px; flex-wrap:wrap;">
            ${user ? `
              <button type="button" class="cham-btn" id="v29-lb-profile-btn">
                <img src="${esc(user.avatar)}" alt="${esc(user.name)}" class="v29-btn-av" />
                <span>${esc(user.name)}</span>
              </button>
            ` : `
              <button type="button" class="v29-fb-login-btn is-compact" id="v29-lb-fb-btn">
                <svg width="16" height="16" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M24 12.073C24 5.405 18.627 0 12 0S0 5.405 0 12.073C0 18.1 4.388 23.094 10.125 24v-8.437H7.078v-3.49h3.047V9.41c0-3.025 1.792-4.697 4.533-4.697 1.312 0 2.686.236 2.686.236v2.97h-1.514c-1.491 0-1.956.93-1.956 1.886v2.267h3.328l-.532 3.49h-2.796V24C19.612 23.094 24 18.1 24 12.073z"/></svg>
                <span>Đăng nhập Facebook</span>
              </button>
            `}
          </div>
        </div>

        <!-- 3 Ranking Board Tabs -->
        <div class="v21-type-tabs" role="tablist" aria-label="Chọn tiêu chí xếp hạng">
          <button type="button" role="tab" aria-selected="${activeBoard === "score"}" class="v21-type-tab ${activeBoard === "score" ? "is-active" : ""}" data-lb-board="score">
            <span>🏆 Tổng điểm TOEIC (/990)</span>
          </button>
          <button type="button" role="tab" aria-selected="${activeBoard === "answered"}" class="v21-type-tab ${activeBoard === "answered" ? "is-active" : ""}" data-lb-board="answered">
            <span>🔥 Chăm chỉ (Số câu luyện)</span>
          </button>
          <button type="button" role="tab" aria-selected="${activeBoard === "streak"}" class="v21-type-tab ${activeBoard === "streak" ? "is-active" : ""}" data-lb-board="streak">
            <span>⚡ Chuỗi học (Streak)</span>
          </button>
        </div>

        <!-- Top 3 Podium -->
        <section class="v29-podium-grid v30-podium-grid" aria-label="Top 3 dẫn đầu">
          ${podiumOrder.map((entry) => {
            const rank = rows.indexOf(entry) + 1;
            const medal = rank === 1 ? "👑 Hạng 1" : (rank === 2 ? "🥈 Hạng 2" : "🥉 Hạng 3");
            const lcPct = Math.min(100, Math.round((Number(entry.lc || 0) / 495) * 100));
            const rcPct = Math.min(100, Math.round((Number(entry.rc || 0) / 495) * 100));
            return `
              <article class="v21-card v29-podium-card is-rank-${rank} ${entry.isMe ? "is-me" : ""}">
                <span class="v29-podium-medal">${medal}</span>
                <div class="v30-podium-av-ring is-rank-${rank}">
                  <img src="${esc(entry.avatar)}" alt="${esc(entry.name)}" class="v29-podium-avatar" />
                </div>
                <h3 class="v29-podium-name">${esc(entry.name)}</h3>
                <span class="v29-podium-sub">${esc(entry.fbTag || "Học viên TOEIC")}</span>
                <div class="v29-podium-metric tabular-nums">${esc(fmtMetric(entry))}</div>
                ${activeBoard === "score" ? `
                  <div class="v30-podium-bars tabular-nums">
                    <div class="v30-pbar-row"><span>LC ${entry.lc}</span><i class="v30-pbar"><b style="width:${lcPct}%"></b></i></div>
                    <div class="v30-pbar-row"><span>RC ${entry.rc}</span><i class="v30-pbar is-rc"><b style="width:${rcPct}%"></b></i></div>
                  </div>
                ` : ""}
                <div class="v29-podium-meta tabular-nums">
                  <span>CEFR ${esc(entry.cefr || "B1")}</span> · <span>${entry.testsDone} đề</span> · <span>🔥 ${entry.streak} ngày</span>
                </div>
              </article>
            `;
          }).join("")}
        </section>

        <!-- Sticky Your Rank Card -->
        <section class="v21-card v29-my-rank-card" aria-label="Thứ hạng hiện tại của bạn">
          <div class="v29-my-rank-left">
            <span class="v29-my-rank-num tabular-nums">#${myRank}</span>
            <img src="${esc(myEntry.avatar)}" alt="${esc(myEntry.name)}" class="v29-row-avatar" />
            <div>
              <strong style="font-size:1.05rem;">${esc(myEntry.name)}</strong>
              <p style="margin:2px 0 0; font-size:0.88rem; color:var(--text-muted);">${esc(gapHint)}</p>
            </div>
          </div>
          <div class="v29-my-rank-right">
            <span class="v29-my-rank-val tabular-nums">${esc(fmtMetric(myEntry))}</span>
            ${!user ? `<button type="button" class="cham-btn cham-btn-primary" id="v29-myrank-login-btn">Gắn Tên &amp; Avatar</button>` : `<button type="button" class="cham-btn cham-btn-warm" id="v29-myrank-go-test-btn">Thi tăng hạng →</button>`}
          </div>
        </section>

        <!-- Full Ranked Table -->
        <section class="v21-card v29-lb-table-card" aria-label="Danh sách xếp hạng đầy đủ">
          <div class="v29-lb-list">
            ${rows.map((r, idx) => {
              const rank = idx + 1;
              return `
                <div class="v29-lb-row ${r.isMe ? "is-me" : ""}">
                  <span class="v29-rank-num rank-${rank <= 3 ? rank : "other"} tabular-nums">${rank}</span>
                  <img src="${esc(r.avatar)}" alt="${esc(r.name)}" class="v29-row-avatar" />
                  <div class="v29-lb-user-col">
                    <div style="display:flex; align-items:center; gap:8px; flex-wrap:wrap;">
                      <strong class="v29-lb-name">${esc(r.name)}</strong>
                      ${r.isMe ? `<span class="v28-verified-chip">Bạn</span>` : ""}
                      <span class="cefr-badge cefr-sm ${r.cefr === "C1" || r.cefr === "C2" ? "cefr-c1" : (r.cefr === "B2" ? "cefr-b2" : "cefr-b1")}">${esc(r.cefr)}</span>
                    </div>
                    <span class="v29-lb-sub tabular-nums">${esc(r.fbTag || "")} · ${r.testsDone} đề · ${Number(r.answered || 0).toLocaleString("vi-VN")} câu · 🔥 ${r.streak} ngày</span>
                  </div>
                  <div class="v29-lb-score-col tabular-nums">
                    <strong>${esc(fmtMetric(r))}</strong>
                    ${activeBoard === "score" && r.score > 0 ? `<span>LC ${r.lc} · RC ${r.rc}</span>` : ""}
                  </div>
                </div>
              `;
            }).join("")}
          </div>
        </section>
      </div>
    `;

    root.querySelectorAll("[data-lb-board]").forEach((btn) => {
      btn.addEventListener("click", () => {
        activeBoard = btn.dataset.lbBoard || "score";
        render();
      });
    });

    const openAuth = () => openAuthModal({ onSuccess: () => render() });
    root.querySelector("#v29-lb-fb-btn")?.addEventListener("click", openAuth);
    root.querySelector("#v29-lb-profile-btn")?.addEventListener("click", openAuth);
    root.querySelector("#v29-myrank-login-btn")?.addEventListener("click", openAuth);
    root.querySelector("#v29-myrank-go-test-btn")?.addEventListener("click", () => options.onOpenTests?.());
  }

  window.addEventListener("cham:auth-changed", () => {
    if (isActive) render();
  });

  return {
    open() {
      isActive = true;
      if (root) root.removeAttribute("hidden");
      render();
    },
    close() {
      isActive = false;
      if (root) root.setAttribute("hidden", "");
    },
    render,
    isActive: () => isActive
  };
}
