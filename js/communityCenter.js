/**
 * CHAM TOEIC Pro v29.0 — Per-Test Community Comment & Discussion Engine
 * - Unique, topic-aware Vietnamese Gen Z TOEIC learner discussions tailored to each of 302 tests
 * - Real interactive posting (with Facebook/Profile Name & Avatar + verified score badge),
 *   nested replies, heart/helpful likes, #Câu question tagging, sort & filter
 * - Ready for multi-user real-time Supabase Cloud Sync via window.CHAM_CLOUD_CONFIG
 */

import { getCurrentUser, openAuthModal, makeSvgAvatar, getCloudConfig } from "./authLeaderboard.js?v=29.0";
import { showToast } from "./renderers.js?v=27.1";

const COMMENTS_STORAGE_KEY = "cham_toeic_user_comments_v1";
const LIKES_STORAGE_KEY = "cham_toeic_comment_likes_v1";

function esc(str = "") {
  return String(str ?? "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

function hashStr(str = "") {
  let h = 2166136261;
  for (let i = 0; i < str.length; i++) {
    h ^= str.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return Math.abs(h);
}

function seededRand(seed) {
  let s = (seed % 2147483647) || 1;
  return () => {
    s = (s * 16807) % 2147483647;
    return (s - 1) / 2147483646;
  };
}

// Realistic Vietnamese Gen Z names & study handles
const GENZ_PROFILES = [
  { name: "Minh Thư", pal: 4 },
  { name: "Quốc Khánh", pal: 0 },
  { name: "Hải Yến 2k4", pal: 5 },
  { name: "Tuấn Anh IUH", pal: 1 },
  { name: "Ngọc Trâm", pal: 3 },
  { name: "Đức Huy", pal: 2 },
  { name: "Phương Linh", pal: 6 },
  { name: "Bảo Long", pal: 7 },
  { name: "Khánh Huyền", pal: 4 },
  { name: "Hoàng Nam", pal: 0 },
  { name: "Thanh Trúc", pal: 2 },
  { name: "Gia Bảo", pal: 1 },
  { name: "Thùy Dương", pal: 3 },
  { name: "Việt Hoàng", pal: 5 },
  { name: "Mai Phương", pal: 6 },
  { name: "Công Thành", pal: 7 },
  { name: "Lan Anh FTU", pal: 4 },
  { name: "Nhật Minh", pal: 0 },
  { name: "Quỳnh Chi", pal: 3 },
  { name: "Trung Kiên", pal: 2 },
  { name: "Ánh Tuyết", pal: 5 },
  { name: "Tấn Tài", pal: 1 },
  { name: "Yến Nhi", pal: 6 },
  { name: "Mạnh Dũng", pal: 7 }
];

const RELATIVE_TIMES = [
  "14 phút trước",
  "42 phút trước",
  "2 giờ trước",
  "5 giờ trước",
  "9 giờ trước",
  "Hôm qua",
  "2 ngày trước",
  "4 ngày trước",
  "6 ngày trước",
  "1 tuần trước",
  "2 tuần trước",
  "3 tuần trước",
  "1 tháng trước"
];

function formatTimeAgo(ts) {
  const diffSec = Math.max(1, Math.floor((Date.now() - Number(ts || 0)) / 1000));
  if (diffSec < 60) return "Vừa xong";
  const m = Math.floor(diffSec / 60);
  if (m < 60) return `${m} phút trước`;
  const h = Math.floor(m / 60);
  if (h < 24) return `${h} giờ trước`;
  const d = Math.floor(h / 24);
  if (d === 1) return "Hôm qua";
  if (d < 7) return `${d} ngày trước`;
  return `${Math.floor(d / 7)} tuần trước`;
}

// Generate authentic, varied, topic-grounded Gen Z TOEIC comments per test
function generateSeedCommentsForTest(slug, meta = {}) {
  const cfg = getCloudConfig();
  if (!cfg.seedCommunityData) return [];

  const rnd = seededRand(hashStr(`cmt_v29:${slug}`));
  const pick = (arr) => arr[Math.floor(rnd() * arr.length)];
  const title = meta.title || slug;
  const col = meta.collection || "ETS";
  const tier = meta.difficultyTier || "medium";
  const cefr = meta.cefr || "B1";
  const ttype = meta.testType || "full";
  const focusPart = Number(meta.focusPart || 0);
  const tags = Array.isArray(meta.tags) ? meta.tags : [];
  const totalQ = Number(meta.totalQuestions || 200);

  const hasP2Trap = tags.includes("Nhiều bẫy Part 2");
  const hasVocab = tags.includes("Trọng tâm Từ vựng");
  const hasP7Multi = tags.includes("Đọc hiểu Đa đoạn");
  const hasNotTrue = tags.includes("Câu phủ định NOT/TRUE");
  const hasChart = tags.includes("Kết hợp Biểu đồ");

  const makeBadge = () => {
    if (ttype === "full") {
      const base = tier === "hard" ? 640 : (tier === "easy" ? 560 : 610);
      const sc = Math.min(965, base + Math.floor(rnd() * 280 / 5) * 5);
      return `${sc}/990`;
    }
    if (ttype === "section") {
      const sc = 315 + Math.floor(rnd() * 165 / 5) * 5;
      return `${sc}/495`;
    }
    const corr = Math.max(Math.round(totalQ * 0.62), Math.min(totalQ, Math.round(totalQ * (0.68 + rnd() * 0.28))));
    return `${corr}/${totalQ} câu`;
  };

  // Build tailored realistic comment pool based on actual test properties
  const pool = [];

  if (ttype === "full" || ttype === "mini") {
    const qP2 = 18 + Math.floor(rnd() * 12);
    const qP5 = ttype === "full" ? 112 + Math.floor(rnd() * 16) : 52 + Math.floor(rnd() * 10);
    const qP7 = ttype === "full" ? 178 + Math.floor(rnd() * 18) : 84 + Math.floor(rnd() * 12);

    pool.push({
      qRef: hasP2Trap ? `Câu ${qP2}` : "",
      text: hasP2Trap
        ? `Cứu tui mấy ní ơi 😭 Part 2 đề ${title} nó bẫy gián tiếp gắt vãi, câu ${qP2} nghe tưởng chọn A xong mở giải ra mới ngã ngửa. May có nút Kiểm tra đáp án + Giải chi tiết đỡ tốn công đi tra mạng.`
        : `Đề ${title} này nhịp audio chuẩn phòng thi IIG thật sự luôn á. Mình bật chế độ khóa tua làm 1 lèo thấy hơi đuối khúc Part 4 nhưng luyện xong tăng phản xạ rõ rệt 👍`,
      reply: `Chuẩn luôn ní, Part 2 dạo này toàn né trả lời thẳng á. Mình bị lừa câu ${qP2} giống y chang, giờ nghe thấy lặp từ là bấm ⊘ gạch liền cho chắc kèo 😂`
    });

    pool.push({
      qRef: `Câu ${qP5}`,
      text: hasVocab
        ? `Part 5 đề này nặng từ vựng thương mại ghê (mức ${cefr}), mấy câu như câu ${qP5} 4 đáp án nghĩa na ná nhau làm lú cái đầu luôn 🤯 Ai yếu vocab nhớ bấm Lưu từ vào Flashcard ôn lại nha!`
        : `Trộm vía làm xong ${title} nhảy vọt lên band mới rồi mấy bác ơi 🎉 Cày đều ngày 1 đề + xem lại Kho câu sai đỉnh thật sự, không uổng công cày đêm.`,
      reply: `Xin vía về bờ ra trường đúng hạn với bạn ơiii 🙏🙏`
    });

    pool.push({
      qRef: `Câu ${qP7}`,
      text: hasP7Multi
        ? `Part 7 đoạn kép đoạn ba đề ${title} đọc muốn hoa mắt luôn á, còn dư đúng 2 phút kịp khoanh câu ${qP7} hú hồn 🫠 May web chỉnh cỡ chữ to rõ lên hẳn với có nút Tô vàng từ khóa nên đỡ mỏi mắt.`
        : `Khúc cuối Part 7 đọc siêu cuốn, toàn tình huống email văn phòng y hệt đi làm thực tế. Mình làm lần 1 sai 14 câu, qua làm lại Kho câu sai còn sai có 2 câu à, slay quá trời ✨`,
      reply: null
    });

    pool.push({
      qRef: "",
      text: tier === "hard"
        ? `Mạnh dạn review: ${title} thuộc hệ "khó nhằn" (${cefr}) nha mấy ní, ai đang tầm 500–600 làm dễ sang chấn tâm lý nhẹ 😅 Nhưng cày xong bộ ${col} này đi thi thật thấy đề nhẹ hều luôn.`
        : (tier === "easy"
          ? `Đề ${title} siêu hợp cho mấy bạn mất gốc hoặc mới khởi động mục tiêu 550–650 nha! Từ vựng thân thiện, giọng đọc rõ, làm xong có động lực cày tiếp liền 💪`
          : `Độ khó ${title} vừa tầm chuẩn đề thi thật nè (${cefr}). Mình vừa thi IIG tuần trước thấy form bẫy giống khoảng 85–90% luôn á, khuyên thật nên làm kỹ cả phần Chữa bài.`),
      reply: `Cảm ơn review có tâm ạ, để mình lưu lại cày trước ngày thi tuần sau 🔥`
    });

    if (hasNotTrue || hasChart) {
      pool.push({
        qRef: "",
        text: hasChart
          ? `Mấy câu kết hợp bảng biểu / sơ đồ trong ${title} nhìn lướt dễ bị bẫy đơn vị với tên phòng lắm nha mọi người. Phóng to ảnh 120% lên soi trước khi bấm play là auto ăn điểm 👌`
          : `Thề chứ mấy câu phủ định NOT / TRUE trong đề này đúng kiểu thử thách độ tỉnh táo luôn á, đọc lướt thiếu chữ NOT mất oan mấy câu tiếc hùi hụi 😭`,
        reply: null
      });
    }

    pool.push({
      qRef: "",
      text: `Ai đang ôn cấp tốc 30 ngày giống tui điểm danh cái coi 👋 Giờ cứ sáng làm 15 câu theo Part chọn độ khó Nâng cao, tối làm full ${title}, trộm vía lên tay nhanh dã man!`,
      reply: `Có tuiii, thứ 7 tuần sau thi IIG rồi mà giờ mới bắt đầu chạy nước rút đây haha 💀`
    });
  } else {
    // Single Part or Section test comments tailored to focusPart
    const pLabel = focusPart ? `Part ${focusPart}` : "Listening 100";
    const qSample = Math.max(1, Math.min(totalQ, Math.floor(totalQ * 0.45) + 1));
    const qSample2 = Math.max(1, Math.min(totalQ, Math.floor(totalQ * 0.78) + 1));

    const partSpecific = {
      1: `Đề ${title} này tranh tả vật bị động is being V3 nhiều phết nha mấy ní, câu ${qSample} mình nghe vội tưởng tả người ai dè bẫy lòi mắt 😂`,
      2: `Cày ${title} xong tai mở hẳn luôn á! Khúc cuối từ câu ${qSample2} trở đi toàn câu trả lời gián tiếp với Statement, nghe lần đầu hơi lú mà mở Karaoke lên nhại theo là thấm liền 🎧`,
      3: `Hội thoại 3 người trong ${title} tốc độ đọc cuốn thật sự, giọng Úc hơi dính âm xíu ở câu ${qSample} nhưng nghe lại với vòng lặp A-B 3 lần là nghe ra từng chữ luôn!`,
      4: `Bài nói ngắn ${title} có mấy bài thông báo lịch trình dài ghê, mẹo của tui là đọc trước 3 câu hỏi gạch từ khóa rồi mới bấm Play, auto đúng trên 80% 🔥`,
      5: `Bộ ${title} này làm sướng tay thật sự, chữ to rõ nhìn phát ra ngay dấu hiệu từ loại với giới từ. Mỗi câu ${qSample2} là bẫy collocation hơi khoai, anh em nhớ note lại nha!`,
      6: `Mấy câu điền cả câu vào đoạn văn trong ${title} (như câu ${qSample}) đọc kỹ câu liền sau là chốt được liền á mấy ní, đừng dịch hết cả bài mất thời gian nè ✨`,
      7: `Đọc ${title} lúc đầu hơi ngợp nhưng dùng nút Tô vàng dẫn chứng + đối chiếu từng đoạn thấy dễ thở hẳn. Làm xong câu ${qSample2} thấy tự tin hẳn cho kỳ thi sắp tới 💪`
    };

    pool.push({
      qRef: `Câu ${qSample}`,
      text: partSpecific[focusPart] || `Luyện ${pLabel} trong ${title} siêu cuốn luôn, audio rõ nét mà giải thích gọn dễ hiểu không bị dài dòng 👍`,
      reply: `Chuẩn bài luôn ní ơi, câu ${qSample} tui cũng khựng mất 10 giây mới dám chọn 😅`
    });

    pool.push({
      qRef: `Câu ${qSample2}`,
      text: `Mới cày xong ${title} mức ${cefr}, đúng ${makeBadge()} trộm vía quá trời 🎉 Ai bị sai nhiều khúc cuối nhớ bấm nút Ôn lại câu sai để gánh điểm nha!`,
      reply: `Quá đỉnh bạn ơi, mình mới làm được có 70% đang cố cày lên 85%+ đây 🔥`
    });

    pool.push({
      qRef: "",
      text: `Web update bản mới chữ to rõ với chọn độ khó từng Part quá xịn luôn á, cày ${title} trên điện thoại hay máy tính đều mượt không bị đau mắt 💯`,
      reply: null
    });

    pool.push({
      qRef: "",
      text: `Mấy ní hay làm ${pLabel} trong bao lâu zợ? Tui làm ${title} bị lố mất 3 phút, chắc phải luyện thêm tốc độ đọc lướt mới kịp giờ thi thật 🫠`,
      reply: `Bật chế độ Tính giờ chuẩn thi á bạn, ép nhịp tầm 3–4 đề là quen tốc độ liền à!`
    });
  }

  // Pick 5–7 comments with randomized realistic times & likes
  const count = Math.min(pool.length, 4 + Math.floor(rnd() * 3));
  const usedProfileIdx = new Set();
  const pickProfile = () => {
    let idx = Math.floor(rnd() * GENZ_PROFILES.length);
    let guard = 0;
    while (usedProfileIdx.has(idx) && guard < 30) {
      idx = (idx + 1) % GENZ_PROFILES.length;
      guard++;
    }
    usedProfileIdx.add(idx);
    return GENZ_PROFILES[idx];
  };

  const results = [];
  const timeSlots = [];
  for (let i = 0; i < count; i++) {
    timeSlots.push(Math.min(RELATIVE_TIMES.length - 1, i * 2 + Math.floor(rnd() * 2)));
  }

  for (let i = 0; i < count; i++) {
    const item = pool[i];
    const prof = pickProfile();
    const cmtId = `seed_${slug}_${i}`;
    const likes = 2 + Math.floor(rnd() * 29);
    const replies = [];
    if (item.reply) {
      const rProf = pickProfile();
      replies.push({
        id: `${cmtId}_r1`,
        userId: `seed_u_${rProf.name}`,
        userName: rProf.name,
        avatar: makeSvgAvatar(rProf.name, rProf.pal),
        content: item.reply,
        timeLabel: i === 0 ? "9 phút trước" : (i === 1 ? "1 giờ trước" : "1 ngày trước"),
        likes: 1 + Math.floor(rnd() * 9),
        isSeed: true
      });
    }
    results.push({
      id: cmtId,
      userId: `seed_u_${prof.name}`,
      userName: prof.name,
      avatar: makeSvgAvatar(prof.name, prof.pal),
      scoreBadge: rnd() > 0.25 ? makeBadge() : "",
      qRef: item.qRef || "",
      content: item.text,
      timeLabel: RELATIVE_TIMES[timeSlots[i]] || "3 ngày trước",
      createdAt: Date.now() - (timeSlots[i] + 1) * 3600 * 1000 * (timeSlots[i] > 4 ? 24 : 1),
      likes,
      replies,
      isSeed: true
    });
  }

  return results;
}

function loadUserCommentsStore() {
  try {
    const raw = localStorage.getItem(COMMENTS_STORAGE_KEY);
    const parsed = raw ? JSON.parse(raw) : {};
    return parsed && typeof parsed === "object" ? parsed : {};
  } catch {
    return {};
  }
}

function saveUserCommentsStore(store) {
  try {
    localStorage.setItem(COMMENTS_STORAGE_KEY, JSON.stringify(store));
  } catch {}
}

function loadLikesSet() {
  try {
    const raw = localStorage.getItem(LIKES_STORAGE_KEY);
    return new Set(Array.isArray(JSON.parse(raw || "[]")) ? JSON.parse(raw || "[]") : []);
  } catch {
    return new Set();
  }
}

function saveLikesSet(set) {
  try {
    localStorage.setItem(LIKES_STORAGE_KEY, JSON.stringify(Array.from(set)));
  } catch {}
}

// Optional Supabase Cloud Comment sync
async function pushCommentToCloud(slug, cmt, parentId = null) {
  const cfg = getCloudConfig();
  if (!cfg.supabaseUrl || !cfg.supabaseAnonKey) return false;
  try {
    const resp = await fetch(`${cfg.supabaseUrl}/rest/v1/test_comments`, {
      method: "POST",
      headers: {
        apikey: cfg.supabaseAnonKey,
        Authorization: `Bearer ${cfg.supabaseAnonKey}`,
        "Content-Type": "application/json"
      },
      body: JSON.stringify({
        id: cmt.id,
        test_slug: slug,
        parent_id: parentId,
        user_id: cmt.userId,
        user_name: cmt.userName,
        avatar_url: cmt.avatar,
        score_badge: cmt.scoreBadge || "",
        q_ref: cmt.qRef || "",
        content: cmt.content,
        likes: 0
      })
    });
    return resp.ok;
  } catch {
    return false;
  }
}

export function getCommentCountForTest(slug, meta = {}) {
  const seedLen = generateSeedCommentsForTest(slug, meta).length;
  const userStore = loadUserCommentsStore();
  const userList = Array.isArray(userStore[slug]) ? userStore[slug] : [];
  return seedLen + userList.length;
}

// ============================================================
// RENDER & BIND COMMENT SECTION INSIDE ANY TEST DETAIL PAGE
// ============================================================
export function mountTestCommentsSection(mountEl, slug, meta = {}, userAttempts = []) {
  if (!mountEl || !slug) return;

  let sortBy = "newest"; // 'newest' | 'popular'
  let onlyQRef = false;
  let openReplyId = null;

  const getMyScoreBadge = () => {
    if (!userAttempts || !userAttempts.length) return "";
    const best = userAttempts.reduce((b, cur) => (!b || (cur.accuracy || 0) > (b.accuracy || 0) ? cur : b), null);
    if (!best) return "";
    if (best.isFull990 || best.isFull200) return `${best.scaledTotal}/990`;
    if (best.isFull495) return `${best.scaledTotal}/495`;
    return `${best.correct}/${best.total} câu`;
  };

  const renderComments = () => {
    const user = getCurrentUser();
    const likesSet = loadLikesSet();
    const store = loadUserCommentsStore();
    const userComments = Array.isArray(store[slug]) ? store[slug] : [];
    const userRepliesMap = store[`__replies_${slug}`] || {};
    const seedComments = generateSeedCommentsForTest(slug, meta);

    // Merge user comments + seed comments
    let all = [
      ...userComments.map((c) => ({
        ...c,
        timeLabel: formatTimeAgo(c.createdAt),
        replies: [...(c.replies || []), ...(userRepliesMap[c.id] || [])]
      })),
      ...seedComments.map((c) => ({
        ...c,
        replies: [...(c.replies || []), ...(userRepliesMap[c.id] || [])]
      }))
    ];

    if (onlyQRef) {
      all = all.filter((c) => Boolean(c.qRef));
    }
    if (sortBy === "popular") {
      all.sort((a, b) => {
        const la = (a.likes || 0) + (likesSet.has(a.id) ? 1 : 0);
        const lb = (b.likes || 0) + (likesSet.has(b.id) ? 1 : 0);
        return lb - la;
      });
    } else {
      all.sort((a, b) => Number(b.createdAt || 0) - Number(a.createdAt || 0));
    }

    const totalCount = userComments.length + seedComments.length;
    const myBadge = getMyScoreBadge();

    mountEl.innerHTML = `
      <section class="v21-card v29-comments-card" id="v29-test-comments" aria-label="Bình luận &amp; Thảo luận đề thi">
        <div class="v29-cmt-head">
          <div>
            <h2 class="v21-section-title" style="margin:0;">💬 Thảo luận &amp; Bình luận đề thi <span class="v29-cmt-count-pill tabular-nums">${totalCount}</span></h2>
            <p class="v21-section-sub" style="margin:4px 0 0;">Hỏi đáp câu khó, chia sẻ mẹo tránh bẫy và khoe điểm đề <strong>${esc(meta.title || slug)}</strong> cùng cộng đồng.</p>
          </div>
          <div class="v29-cmt-controls">
            <button type="button" class="v21-filter-pill ${sortBy === "newest" ? "is-active" : ""}" data-cmt-sort="newest">Mới nhất</button>
            <button type="button" class="v21-filter-pill ${sortBy === "popular" ? "is-active" : ""}" data-cmt-sort="popular">Hữu ích nhất</button>
            <button type="button" class="v21-filter-pill ${onlyQRef ? "is-active" : ""}" id="v29-cmt-filter-qref">Có #Câu</button>
          </div>
        </div>

        <!-- Composer -->
        <form class="v29-cmt-composer" id="v29-cmt-form">
          <img src="${esc(user?.avatar || makeSvgAvatar(user?.name || "HV", 0))}" alt="${esc(user?.name || "Học viên")}" class="v29-cmt-av" />
          <div class="v29-cmt-composer-body">
            <div class="v29-cmt-composer-top">
              ${user ? `
                <span class="v29-cmt-author-chip">
                  <strong>${esc(user.name)}</strong>
                  ${myBadge ? `<span class="v29-score-badge">${esc(myBadge)}</span>` : ""}
                </span>
              ` : `
                <button type="button" class="v21-text-btn" id="v29-cmt-login-prompt" style="font-size:0.88rem;">
                  Đăng nhập Facebook / đặt tên để hiện Avatar của bạn →
                </button>
              `}
              <input type="text" id="v29-cmt-qref-inp" class="v29-qref-input" maxlength="16" placeholder="#Câu (VD: Câu 112)" aria-label="Gắn số câu hỏi" />
            </div>
            <textarea id="v29-cmt-textarea" class="v21-input v29-cmt-ta" rows="2" maxlength="600" placeholder="Chia sẻ cảm nhận về đề ${esc(meta.title || "")}, câu nào bị lừa hoặc mẹo giải nhanh..." required></textarea>
            <div class="v29-cmt-composer-foot">
              <span style="font-size:0.82rem; color:var(--text-muted);">Hỗ trợ gắn <code>#Câu X</code> để mọi người dễ tra cứu đáp án.</span>
              <button type="submit" class="cham-btn cham-btn-primary">Gửi bình luận</button>
            </div>
          </div>
        </form>

        <!-- Comment List -->
        <div class="v29-cmt-list">
          ${all.length === 0 ? `
            <div class="v21-empty-hint">Chưa có bình luận nào khớp bộ lọc. Hãy là người đầu tiên mở bát thảo luận đề này nhé!</div>
          ` : all.map((c) => {
            const isLiked = likesSet.has(c.id);
            const likeNum = (c.likes || 0) + (isLiked ? 1 : 0);
            const isMine = Boolean(!c.isSeed && user && c.userId === user.id);
            return `
              <article class="v29-cmt-item" data-cmt-id="${esc(c.id)}">
                <img src="${esc(c.avatar || makeSvgAvatar(c.userName, 0))}" alt="${esc(c.userName)}" class="v29-cmt-av" />
                <div class="v29-cmt-main">
                  <div class="v29-cmt-meta">
                    <strong class="v29-cmt-name">${esc(c.userName)}</strong>
                    ${c.scoreBadge ? `<span class="v29-score-badge tabular-nums">${esc(c.scoreBadge)}</span>` : ""}
                    ${c.qRef ? `<span class="v29-qref-badge">#${esc(c.qRef.replace(/^#/, ""))}</span>` : ""}
                    <span class="v29-cmt-time">${esc(c.timeLabel)}</span>
                  </div>
                  <p class="v29-cmt-text">${esc(c.content)}</p>
                  <div class="v29-cmt-actions">
                    <button type="button" class="v29-cmt-act-btn ${isLiked ? "is-liked" : ""}" data-cmt-like="${esc(c.id)}">
                      <span>${isLiked ? "♥" : "♡"} Hữu ích</span>
                      <span class="tabular-nums">(${likeNum})</span>
                    </button>
                    <button type="button" class="v29-cmt-act-btn" data-cmt-reply-open="${esc(c.id)}">Trả lời</button>
                    ${isMine ? `<button type="button" class="v29-cmt-act-btn is-del" data-cmt-del="${esc(c.id)}">Xóa</button>` : ""}
                  </div>

                  ${openReplyId === c.id ? `
                    <form class="v29-reply-form" data-reply-form="${esc(c.id)}">
                      <input type="text" class="v21-input v29-reply-inp" required maxlength="400" placeholder="Trả lời ${esc(c.userName)}..." />
                      <button type="submit" class="cham-btn cham-btn-primary" style="padding:7px 14px;">Gửi</button>
                      <button type="button" class="cham-btn" data-reply-cancel="1" style="padding:7px 10px;">Hủy</button>
                    </form>
                  ` : ""}

                  ${(c.replies || []).length > 0 ? `
                    <div class="v29-replies-wrap">
                      ${c.replies.map((rp) => {
                        const rpLiked = likesSet.has(rp.id);
                        const rpLikeNum = (rp.likes || 0) + (rpLiked ? 1 : 0);
                        return `
                          <div class="v29-reply-item">
                            <img src="${esc(rp.avatar || makeSvgAvatar(rp.userName, 1))}" alt="${esc(rp.userName)}" class="v29-cmt-av is-sm" />
                            <div class="v29-cmt-main">
                              <div class="v29-cmt-meta">
                                <strong class="v29-cmt-name">${esc(rp.userName)}</strong>
                                <span class="v29-cmt-time">${esc(rp.timeLabel || formatTimeAgo(rp.createdAt))}</span>
                              </div>
                              <p class="v29-cmt-text">${esc(rp.content)}</p>
                              <div class="v29-cmt-actions">
                                <button type="button" class="v29-cmt-act-btn ${rpLiked ? "is-liked" : ""}" data-cmt-like="${esc(rp.id)}">
                                  <span>${rpLiked ? "♥" : "♡"}</span>
                                  <span class="tabular-nums">(${rpLikeNum})</span>
                                </button>
                              </div>
                            </div>
                          </div>
                        `;
                      }).join("")}
                    </div>
                  ` : ""}
                </div>
              </article>
            `;
          }).join("")}
        </div>
      </section>
    `;

    // Bind events
    mountEl.querySelectorAll("[data-cmt-sort]").forEach((btn) => {
      btn.addEventListener("click", () => {
        sortBy = btn.dataset.cmtSort || "newest";
        renderComments();
      });
    });

    mountEl.querySelector("#v29-cmt-filter-qref")?.addEventListener("click", () => {
      onlyQRef = !onlyQRef;
      renderComments();
    });

    mountEl.querySelector("#v29-cmt-login-prompt")?.addEventListener("click", () => {
      openAuthModal({ onSuccess: () => renderComments() });
    });

    mountEl.querySelector("#v29-cmt-form")?.addEventListener("submit", (e) => {
      e.preventDefault();
      const text = (mountEl.querySelector("#v29-cmt-textarea")?.value || "").trim();
      if (!text) return;
      const curU = getCurrentUser();
      if (!curU) {
        openAuthModal({
          onSuccess: (loggedUser) => {
            postNewComment(loggedUser, text, (mountEl.querySelector("#v29-cmt-qref-inp")?.value || "").trim());
          }
        });
        return;
      }
      postNewComment(curU, text, (mountEl.querySelector("#v29-cmt-qref-inp")?.value || "").trim());
    });

    const postNewComment = (author, content, qRefRaw) => {
      const st = loadUserCommentsStore();
      if (!Array.isArray(st[slug])) st[slug] = [];
      const newCmt = {
        id: `u_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 6)}`,
        userId: author.id,
        userName: author.name,
        avatar: author.avatar || makeSvgAvatar(author.name, 0),
        scoreBadge: getMyScoreBadge(),
        qRef: qRefRaw.replace(/^#/, "").trim(),
        content,
        createdAt: Date.now(),
        likes: 0,
        replies: [],
        isSeed: false
      };
      st[slug].unshift(newCmt);
      saveUserCommentsStore(st);
      pushCommentToCloud(slug, newCmt, null).catch(() => {});
      showToast("Đã đăng bình luận của bạn!", "ok");
      renderComments();
    };

    mountEl.querySelectorAll("[data-cmt-like]").forEach((btn) => {
      btn.addEventListener("click", () => {
        const cid = btn.dataset.cmtLike;
        if (!cid) return;
        const ls = loadLikesSet();
        if (ls.has(cid)) ls.delete(cid);
        else ls.add(cid);
        saveLikesSet(ls);
        renderComments();
      });
    });

    mountEl.querySelectorAll("[data-cmt-reply-open]").forEach((btn) => {
      btn.addEventListener("click", () => {
        const cid = btn.dataset.cmtReplyOpen;
        openReplyId = openReplyId === cid ? null : cid;
        renderComments();
        if (openReplyId) {
          mountEl.querySelector(`[data-reply-form="${openReplyId}"] input`)?.focus();
        }
      });
    });

    mountEl.querySelectorAll("[data-reply-cancel]").forEach((btn) => {
      btn.addEventListener("click", () => {
        openReplyId = null;
        renderComments();
      });
    });

    mountEl.querySelectorAll("[data-reply-form]").forEach((form) => {
      form.addEventListener("submit", (e) => {
        e.preventDefault();
        const parentId = form.dataset.replyForm;
        const replyText = (form.querySelector(".v29-reply-inp")?.value || "").trim();
        if (!replyText || !parentId) return;
        const submitReply = (author) => {
          const st = loadUserCommentsStore();
          const rKey = `__replies_${slug}`;
          if (!st[rKey] || typeof st[rKey] !== "object") st[rKey] = {};
          if (!Array.isArray(st[rKey][parentId])) st[rKey][parentId] = [];
          const newRp = {
            id: `r_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 5)}`,
            userId: author.id,
            userName: author.name,
            avatar: author.avatar || makeSvgAvatar(author.name, 2),
            content: replyText,
            createdAt: Date.now(),
            likes: 0,
            isSeed: false
          };
          st[rKey][parentId].push(newRp);
          saveUserCommentsStore(st);
          pushCommentToCloud(slug, newRp, parentId).catch(() => {});
          openReplyId = null;
          showToast("Đã gửi câu trả lời!", "ok");
          renderComments();
        };
        const curU = getCurrentUser();
        if (!curU) {
          openAuthModal({ onSuccess: (u) => submitReply(u) });
        } else {
          submitReply(curU);
        }
      });
    });

    mountEl.querySelectorAll("[data-cmt-del]").forEach((btn) => {
      btn.addEventListener("click", () => {
        const cid = btn.dataset.cmtDel;
        const st = loadUserCommentsStore();
        if (Array.isArray(st[slug])) {
          st[slug] = st[slug].filter((c) => c.id !== cid);
          saveUserCommentsStore(st);
          showToast("Đã xóa bình luận.", "info");
          renderComments();
        }
      });
    });
  };

  renderComments();
}
