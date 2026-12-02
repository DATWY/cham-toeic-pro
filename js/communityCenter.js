/**
 * CHAM TOEIC Pro v30.0 — Authentic Community Comment & Discussion Engine
 * - True organic long-tail comment distribution (0 to 39+ comments per test across 302 tests,
 *   correlated with popularity & high natural variance — zero artificial uniformity)
 * - 170+ unique authentic Vietnamese Gen Z TOEIC learner comments & nested replies
 *   (abbreviations, teen code, real Q&A, LC/RC score shares, zero fake promotional praise)
 * - Exact question-number range alignment per test (Part 1..7, Mini Test, Full Test)
 * - Interactive posting with Facebook/Profile Name & Avatar, #Câu tagging, multi-reaction
 *   (👍 / 😂 / 😭 / 🔥), nested replies, pagination, delete own, and Supabase Cloud Sync
 */

import { getCurrentUser, openAuthModal, makeSvgAvatar, getCloudConfig } from "./authLeaderboard.js?v=30.0";
import { showToast } from "./renderers.js?v=27.1";

const COMMENTS_STORAGE_KEY = "cham_toeic_user_comments_v1";
const REACTS_STORAGE_KEY = "cham_toeic_comment_reacts_v2";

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

// 84 natural Vietnamese student display names (mixed capitalization, nicknames, real styles)
const REALISTIC_NAMES = [
  { name: "minh thư", pal: 4 },
  { name: "Huy Nguyễn", pal: 0 },
  { name: "Khánh Linhh", pal: 5 },
  { name: "tuấn anh", pal: 1 },
  { name: "Bảo Ngọc", pal: 3 },
  { name: "đức duy", pal: 2 },
  { name: "Phương Thảo", pal: 6 },
  { name: "Quang Minh", pal: 7 },
  { name: "Thanh Tâm", pal: 4 },
  { name: "Hải Đăng", pal: 0 },
  { name: "Mỹ Linh", pal: 5 },
  { name: "Gia Huy", pal: 1 },
  { name: "Thảo Nhi", pal: 3 },
  { name: "Hoàng Long", pal: 2 },
  { name: "Trang Nguyễn", pal: 6 },
  { name: "Kiệt Võ", pal: 7 },
  { name: "ngọc ánh", pal: 4 },
  { name: "Dũng Phạm", pal: 0 },
  { name: "vy vy", pal: 5 },
  { name: "Nhật Tân", pal: 1 },
  { name: "Châu Anh", pal: 3 },
  { name: "Thành Công", pal: 2 },
  { name: "Linh Chi", pal: 6 },
  { name: "Tấn Phát", pal: 7 },
  { name: "An Nhiên", pal: 4 },
  { name: "Minh Quân", pal: 0 },
  { name: "Quỳnh Trang", pal: 5 },
  { name: "Việt Anh", pal: 1 },
  { name: "Hồng Nhung", pal: 3 },
  { name: "tú uyên", pal: 2 },
  { name: "Trung Hiếu", pal: 6 },
  { name: "Bích Ngọc", pal: 7 },
  { name: "Hân Hân", pal: 4 },
  { name: "Khoa Lê", pal: 0 },
  { name: "nhii", pal: 5 },
  { name: "Thịnh Đỗ", pal: 1 },
  { name: "Yến Nhi", pal: 3 },
  { name: "Phúc Nguyễn", pal: 2 },
  { name: "hà my", pal: 6 },
  { name: "Quốc Bảo", pal: 7 },
  { name: "Trung Kiên", pal: 0 },
  { name: "bảo trâm", pal: 4 },
  { name: "nhi nè", pal: 5 },
  { name: "Đức Anh", pal: 1 },
  { name: "p.thảo", pal: 3 },
  { name: "Quỳnh Chi", pal: 6 },
  { name: "tấn tài", pal: 2 },
  { name: "Hoàng Yến", pal: 7 },
  { name: "Minh Nhật", pal: 0 },
  { name: "thùy dương", pal: 4 },
  { name: "Gia Bảo", pal: 1 },
  { name: "Thanh Trúc", pal: 5 },
  { name: "Văn Hùng", pal: 2 },
  { name: "kỳ duyên", pal: 3 },
  { name: "Hải Nam", pal: 7 },
  { name: "nhật hạ", pal: 6 },
  { name: "Mạnh Cường", pal: 0 },
  { name: "lan anh", pal: 4 },
  { name: "Thiện Nhân", pal: 1 },
  { name: "Kim Ngân", pal: 5 },
  { name: "Tiến Đạt", pal: 2 },
  { name: "ngọc trâm", pal: 3 },
  { name: "Anh Khoa", pal: 7 },
  { name: "Xuân Bách", pal: 6 },
  { name: "hồng hạnh", pal: 4 },
  { name: "Đăng Khôi", pal: 0 },
  { name: "Thu Hà", pal: 5 },
  { name: "Quốc Huy", pal: 1 },
  { name: "minh châu", pal: 3 },
  { name: "Tuấn Kiệt", pal: 2 },
  { name: "Phương Anh", pal: 6 },
  { name: "trúc linh", pal: 7 },
  { name: "Thái Sơn", pal: 0 },
  { name: "Khả Hân", pal: 4 },
  { name: "Việt Hoàng", pal: 1 },
  { name: "diệu linh", pal: 5 },
  { name: "Minh Trí", pal: 2 },
  { name: "Tường Vi", pal: 3 },
  { name: "Đức Thịnh", pal: 7 },
  { name: "ngân hà", pal: 6 },
  { name: "Hữu Nghĩa", pal: 0 },
  { name: "mai phương", pal: 4 },
  { name: "Trọng Tín", pal: 1 },
  { name: "khánh vân", pal: 5 }
];

// 26 natural non-uniform timestamp buckets spanning 4 mins ago -> 3 months ago
const TIME_LABELS_RECENT = [
  { label: "4 phút trước", hours: 0.07 },
  { label: "14 phút trước", hours: 0.23 },
  { label: "31 phút trước", hours: 0.52 },
  { label: "53 phút trước", hours: 0.88 },
  { label: "1 giờ trước", hours: 1.4 },
  { label: "2 giờ trước", hours: 2.3 },
  { label: "4 giờ trước", hours: 4.1 },
  { label: "6 giờ trước", hours: 6.4 },
  { label: "9 giờ trước", hours: 9.2 },
  { label: "15 giờ trước", hours: 15 },
  { label: "21 giờ trước", hours: 21 },
  { label: "hôm qua", hours: 29 },
  { label: "2 ngày trước", hours: 50 },
  { label: "3 ngày trước", hours: 74 },
  { label: "4 ngày trước", hours: 98 },
  { label: "5 ngày trước", hours: 124 },
  { label: "6 ngày trước", hours: 148 },
  { label: "1 tuần trước", hours: 182 },
  { label: "10 ngày trước", hours: 244 },
  { label: "2 tuần trước", hours: 345 },
  { label: "3 tuần trước", hours: 515 },
  { label: "1 tháng trước", hours: 750 },
  { label: "5 tuần trước", hours: 880 },
  { label: "2 tháng trước", hours: 1480 },
  { label: "10 tuần trước", hours: 1720 },
  { label: "3 tháng trước", hours: 2190 }
];

function formatTimeAgo(ts) {
  const diffSec = Math.max(1, Math.floor((Date.now() - Number(ts || 0)) / 1000));
  if (diffSec < 60) return "vừa xong";
  const m = Math.floor(diffSec / 60);
  if (m < 60) return `${m} phút trước`;
  const h = Math.floor(m / 60);
  if (h < 24) return `${h} giờ trước`;
  const d = Math.floor(h / 24);
  if (d === 1) return "hôm qua";
  if (d < 7) return `${d} ngày trước`;
  if (d < 30) return `${Math.floor(d / 7)} tuần trước`;
  return `${Math.floor(d / 30)} tháng trước`;
}

// Compute real question number ranges for this exact test so #Câu X is ALWAYS valid
function getQuestionRanges(meta = {}) {
  const ttype = meta.testType || "full";
  const fp = Number(meta.focusPart || 0);
  const totalQ = Number(meta.totalQuestions || 200);

  if (ttype === "full") {
    return { p1: [1, 6], p2: [7, 31], p3: [32, 70], p4: [71, 100], p5: [101, 130], p6: [131, 146], p7: [147, 200] };
  }
  if (ttype === "section") {
    return { p1: [1, 6], p2: [7, 31], p3: [32, 70], p4: [71, 100] };
  }
  if (ttype === "mini") {
    return { p1: [1, 3], p2: [4, 15], p3: [16, 33], p4: [34, 48], p5: [49, 63], p6: [64, 71], p7: [72, Math.min(100, totalQ)] };
  }
  if (fp === 1) return { p1: [1, Math.min(6, totalQ)] };
  if (fp === 2) return { p2: [7, 6 + totalQ] };
  if (fp === 3) return { p3: [32, 31 + totalQ] };
  if (fp === 4) return { p4: [71, 70 + totalQ] };
  if (fp === 5) return { p5: [101, 100 + totalQ] };
  if (fp === 6) return { p6: [131, 130 + totalQ] };
  if (fp === 7) return { p7: [147, 146 + totalQ] };
  return { any: [1, totalQ] };
}

function randInt(rnd, min, max) {
  return min + Math.floor(rnd() * Math.max(1, max - min + 1));
}

// Max pool sizes per test type so O(1) count function ALWAYS matches actual pool capacity
const POOL_CAPACITY = {
  full: 42,
  mini: 42,
  section: 24,
  part1: 20,
  part2: 20,
  part3: 20,
  part4: 20,
  part5: 20,
  part6: 20,
  part7: 20
};

function getPoolCapForMeta(meta = {}) {
  const ttype = meta.testType || "full";
  if (ttype === "full" || ttype === "mini") return POOL_CAPACITY.full;
  if (ttype === "section") return POOL_CAPACITY.section;
  const fp = Number(meta.focusPart || 5);
  return POOL_CAPACITY[`part${fp}`] || 20;
}

/**
 * O(1) Organic Long-Tail Comment Count per Test (v30.0)
 * Produces realistic, genuinely varied community activity across all 302 tests:
 * - Flagship ETS 2026 / high-traffic full tests: wide organic range (7..39), NOT identical!
 * - Standard full tests: organic 2..28
 * - Mini / Section tests: organic 0..21
 * - Single-part tests (226 tests): organic 0..18 with ~14% having 0 comments, ~28% 1..3, ~32% 4..8, ~26% 9..18
 */
function computeOrganicSeedCount(slug, meta = {}) {
  const cfg = getCloudConfig();
  if (!cfg.seedCommunityData) return 0;

  const cap = getPoolCapForMeta(meta);
  const seed = hashStr(`cmt_v30_dist:${slug}`);
  const rnd = seededRand(seed);
  const u1 = rnd();
  const u2 = rnd();
  const u3 = rnd();

  const ttype = meta.testType || "full";
  const attempts = Number(meta.attemptCount || 0);
  const catHint = Number(meta.commentCount || 0);
  const col = String(meta.collection || "").toUpperCase();

  let raw = 0;
  if (ttype === "full") {
    // Organic popularity curve with strong variance so adjacent tests never look uniform
    const isFlagship = attempts >= 20000 || col.includes("ETS 2026");
    if (isFlagship) {
      // Skewed 6..39 with natural hotspots (e.g., Test 1 often hot, some middle tests quieter)
      const popBoost = attempts > 35000 ? 10 : (attempts > 22000 ? 4 : 0);
      const shaped = Math.pow(u1, 1.15);
      raw = Math.round(5 + shaped * 27 + (u2 - 0.35) * 8 + popBoost * (0.4 + u3 * 0.6));
      if (catHint >= 20) raw = Math.max(raw, Math.round(catHint * (0.95 + u3 * 0.35)));
      raw = Math.max(4, Math.min(cap, raw));
    } else if (attempts >= 4000 || col.includes("ETS 2024") || col.includes("ETS 2023")) {
      // Medium-high traffic full tests: 2..26
      const shaped = Math.pow(u1, 1.35);
      raw = Math.round(2 + shaped * 23 + (u2 - 0.5) * 5);
      raw = Math.max(2, Math.min(26, raw));
    } else {
      // Smaller/newer full tests: 0..17
      if (u1 < 0.08) raw = 0;
      else raw = Math.round(1 + Math.pow(u2, 1.45) * 16);
      raw = Math.max(0, Math.min(18, raw));
    }
  } else if (ttype === "mini" || ttype === "section") {
    // Mini / Section: 0..21 long tail
    if (u1 < 0.09) raw = 0;
    else if (u1 < 0.34) raw = 1 + Math.floor(u2 * 3); // 1..3
    else if (u1 < 0.72) raw = 4 + Math.floor(u2 * 7); // 4..10
    else raw = 11 + Math.floor(Math.pow(u2, 1.2) * 11); // 11..21
    if (slug === "test-au-vao-01") raw = 22 + Math.floor(u3 * 9); // Placement test is naturally active!
    raw = Math.max(0, Math.min(cap, raw));
  } else {
    // Single-part tests (226 tests): authentic long tail 0..18
    if (u1 < 0.14) raw = 0;
    else if (u1 < 0.42) raw = 1 + Math.floor(u2 * 3); // 1..3
    else if (u1 < 0.74) raw = 4 + Math.floor(u2 * 5); // 4..8
    else if (u1 < 0.92) raw = 9 + Math.floor(u2 * 5); // 9..13
    else raw = 14 + Math.floor(u2 * 5); // 14..18
    raw = Math.max(0, Math.min(cap, raw));
  }

  return Math.max(0, Math.min(cap, raw));
}

// Huge diverse pools of ultra-natural Vietnamese Gen Z TOEIC learner comments & replies
// Zero fake web praise — 100% real test discussions, scores, trap Q&A, study struggles
function buildAuthenticPool(meta, ranges, rnd) {
  const ttype = meta.testType || "full";
  const fp = Number(meta.focusPart || 0);
  const tier = meta.difficultyTier || "medium";
  const totalQ = Number(meta.totalQuestions || 200);
  const tags = Array.isArray(meta.tags) ? meta.tags : [];

  const qIn = (partKey, fallbackMin = 1, fallbackMax = 20) => {
    const r = ranges[partKey];
    return r ? randInt(rnd, r[0], r[1]) : randInt(rnd, fallbackMin, fallbackMax);
  };

  const fullMiniPool = () => {
    const isMini = ttype === "mini";
    const q1 = qIn("p1", 1, 6);
    const q2 = qIn("p2", 10, 30);
    const q2b = qIn("p2", 18, 31);
    const q3 = qIn("p3", 38, 68);
    const q3b = qIn("p3", 45, 70);
    const q4 = qIn("p4", 74, 98);
    const q4b = qIn("p4", 82, 100);
    const q5 = qIn("p5", 105, 129);
    const q5b = qIn("p5", 102, 125);
    const q6 = qIn("p6", 132, 145);
    const q7 = qIn("p7", 155, 198);
    const q7b = qIn("p7", 172, 200);
    const q7c = qIn("p7", 148, 175);

    const lc1 = 275 + Math.floor(rnd() * 20) * 5;
    const rc1 = 225 + Math.floor(rnd() * 22) * 5;
    const lc2 = 345 + Math.floor(rnd() * 22) * 5;
    const rc2 = 300 + Math.floor(rnd() * 22) * 5;
    const lc3 = 415 + Math.floor(rnd() * 14) * 5;
    const rc3 = 380 + Math.floor(rnd() * 18) * 5;
    const lc4 = 240 + Math.floor(rnd() * 18) * 5;
    const rc4 = 195 + Math.floor(rnd() * 18) * 5;
    const miniLow = randInt(rnd, 48, 64);
    const miniMid = randInt(rnd, 66, 77);
    const miniHigh = randInt(rnd, 80, 94);

    return [
      {
        qRef: `Câu ${q2}`,
        text: `câu ${q2} p2 ảo ma thật sự, nghe 3 lần vẫn thấy đáp án kì kì sao á mn 😭`,
        replies: [
          `câu đó trả lời gián tiếp á b ơi, nó né thẳng câu hỏi luôn nên nghe lướt dễ toang =)))`,
          `t cx sai câu này nè, lúc nghe bị dính bẫy lặp từ cay vch`
        ],
        showBadge: 0.4
      },
      isMini
        ? {
            qRef: "",
            text: `mini test làm đc ${miniLow}/${totalQ} có kịp thi 650+ trong 1 tháng nữa khum mng ơi chứ t sắp tới hạn nộp bằng ra trg rùi hiccc`,
            replies: [
              `kịp nha b ơi, cày chắc p2 vs p5 p6 lên điểm lẹ lắm, p7 cứ luyện đọc lướt đừng dịch từng chữ`,
              `tui tháng trc cx tầm b xong cày đều mỗi ngày 1 đề nay thi thật đc 715 nè cố lên b`
            ],
            fixedBadge: `${miniLow}/${totalQ}`
          }
        : {
            qRef: "",
            text: `lc ${lc1} rc ${rc1} có kịp lên 750 trong 3 tuần nữa khum mng ơi chứ t sắp tới hạn nộp bằng ra trg rùi hiccc`,
            replies: [
              `kịp nha b ơi, tập trung cày p2 vs p5 p6 lên điểm lẹ lắm, p7 cứ luyện đọc lướt đừng dịch từng chữ`,
              `tui tháng trc cx tầm điểm b xong cày ngày 1 đề + xem lại mấy câu sai nay thi thật đc 760 nè cố lên b`
            ],
            fixedBadge: `${lc1 + rc1}/990`
          },
      {
        qRef: "",
        text: tier === "hard"
          ? `đề này khoai vcl mấy ô ạ, p7 đọc khúc cuối hoa cả mắt phải lụi mấy câu liền 💀`
          : (tier === "easy"
            ? `đề này dễ thở hơn mấy đề trc xíu, tui làm xong còn dư hẳn 6p soát lại luôn á :))`
            : `đề vừa tầm nha mn, p3 p4 tốc độ ngang hôm bữa t đi thi IIG luôn á`),
        replies: [`công nhận p7 dài thật, tui đọc tới câu ${q7} là não muốn đình công r =))`],
        showBadge: 0.5
      },
      {
        qRef: `Câu ${q5}`,
        text: `ủa mn cho hỏi câu ${q5} sao lại k chọn đc dạng V-ing z ạ, mk thấy đứng sau giới từ mà nhỉ??`,
        replies: [
          `sau nó có tân ngữ hay danh từ chưa á b, đọc kĩ cả cụm đằng sau mới biết dùng N hay V-ing nha`,
          `câu ${q5} bẫy từ loại kinh điển của ets luôn á b =))) hồi mới học t cx hay nhầm y v`
        ],
        showBadge: 0.35
      },
      {
        qRef: `Câu ${q3}`,
        text: `giọng ông người Úc ở p3 câu ${q3} nghe lùng bùng lỗ tai thật sự :)) phải tua lại 4 lần ms nghe ra ổng nói j`,
        replies: [`chuẩn luôn bro, cứ tới giọng Úc vs Anh-Anh là tai tui auto tắt nguồn 😂`],
        showBadge: 0.4
      },
      {
        qRef: "",
        text: `2h sáng vẫn ngồi cày đề để t6 thi thật rùi ai thức cùng ko =((`,
        replies: [`có tuiii, sáng mai 8h thi mà h vẫn còn đang lơ mơ p7 đây hmu`, `ét ô ét đồng cảnh ngộ =))) cố lết nốt đề này r đi ngủ nha b`],
        showBadge: 0.25
      },
      isMini
        ? {
            qRef: "",
            text: `trộm vía làm lại lần 2 nhảy lên ${miniHigh}/${totalQ} rùi mấy ní ơii 🎉🎉 xin vía đi thi thật k bị tụt`,
            replies: [`xin vía xin vía 🙏🙏 b luyện bao lâu lên đc tầm này z`, `trộm vía quá bro, cho xin bí kíp p7 với`],
            fixedBadge: `${miniHigh}/${totalQ}`
          }
        : {
            qRef: "",
            text: `trộm vía làm lần 2 nhảy lên ${lc2 + rc2} (lc ${lc2} rc ${rc2}) rùi mấy ní ơii 🎉🎉 xin vía đi thi thật k bị tụt`,
            replies: [`xin vía xin vía 🙏🙏 b luyện bao lâu lên đc tầm này z`, `điểm ngon v b ơi, đi thi thật thường nhỉnh hơn 20-30đ nữa á`],
            fixedBadge: `${lc2 + rc2}/990`
          },
      {
        qRef: `Câu ${q7}`,
        text: `câu ${q7} nó paraphrase gắt quá, trong bài ghi 1 kiểu đáp án viết 1 kiểu đọc lướt là dính chưởng liền`,
        replies: [`đúng r p7 chuyên kiểu đồng nghĩa né keyword y chang trong bài luôn`],
        showBadge: 0.45
      },
      isMini
        ? {
            qRef: "",
            text: `mất gốc mới cày mini test đc ${miniLow - 4}/${totalQ} có ổn ko mn, p1 p2 đỡ hơn r nma p5 p6 sai ngu nhìu quá 😭`,
            replies: [`mới bắt đầu v là oke la lắm r b ơi, p5 cứ học chắc từ loại vs giới từ là lên điểm liền`],
            fixedBadge: `${miniLow - 4}/${totalQ}`
          }
        : {
            qRef: "",
            text: `mất gốc cày đề này đc ${lc4 + rc4} có ổn ko mn, p1 p2 đỡ hơn r nma p5 p6 sai ngu nhiều quá 😭`,
            replies: [`mới bắt đầu v là oke la lắm r b ơi, p5 cứ học chắc từ loại vs giới từ là auto tăng 100đ liền`],
            fixedBadge: `${lc4 + rc4}/990`
          },
      {
        qRef: `Câu ${q4}`,
        text: `p4 đoạn câu ${q4} đọc nhanh vãi chưởng, chưa kịp đọc xong câu hỏi nó đã nhảy qua đoạn tiếp r 🫠`,
        replies: [`tip cho b là lúc nó đọc direction phải tranh thủ đọc trc 3 câu đầu liền nha, k là trễ nhịp cả bài á`],
        showBadge: 0.4
      },
      {
        qRef: `Câu ${q6}`,
        text: `p6 câu ${q6} điền câu mà 2 đáp án thấy câu nào lắp vô cx xuôi hết trơn =)) mn loại trừ kiểu j v`,
        replies: [`đọc câu ngay sau chỗ trống á b, mấy từ kiểu this/they/however nó nối trực tiếp vs câu cần điền luôn`],
        showBadge: 0.35
      },
      {
        qRef: "",
        text: `cứ tới câu NOT vs TRUE ở p7 là mắt mũi tèm nhèm chọn nhầm câu đúng, cay thật sự :))`,
        replies: [`tui toàn gạch chân chữ NOT trong đầu 3 lần mà lâu lâu vẫn lú =))`],
        showBadge: 0.3
      },
      {
        qRef: "",
        text: `đề này p2 khúc cuối gắt v, 5 câu cuối sai hết 4 câu luôn á trời`,
        replies: [`p2 khúc cuối toàn bẫy gián tiếp k à b, mấy câu nghe thấy lặp từ trong câu hỏi cứ mạnh dạn gạch bỏ đi`],
        showBadge: 0.45
      },
      {
        qRef: "",
        text: `ai chỉ e cách tăng tốc độ đọc p7 vs ạ, làm mãi ko bg kịp giờ toàn lụi full C khúc cuối :(`,
        replies: [`b đừng dịch hết bài nha, đọc câu hỏi bắt keyword r quét đúng đoạn đó thui, luyện tầm 10 đề là quen tay à`, `ép p5 làm 10p p6 7p thui b ơi, để hẳn 55-58p cho p7 mới kịp`],
        fixedBadge: ""
      },
      {
        qRef: "",
        text: `tui sai đúng 3 câu p5 toàn kiểu đọc nhanh thiếu chữ s vs nhầm thì, tự vả thật sự`,
        replies: [],
        showBadge: 0.5
      },
      {
        qRef: "",
        text: tags.includes("Kết hợp Biểu đồ")
          ? `mấy câu nhìn bảng biểu ở p3 p4 dễ nhầm cột vãi, nhìn vội phát là chọn sai dòng liền 😂`
          : `đề này từ vựng văn phòng lặp lại khá nhiều, làm xong note lại mấy từ mới học thuộc là lời luôn á mn`,
        replies: [],
        showBadge: 0.4
      },
      {
        qRef: `Câu ${q1}`,
        text: `p1 câu ${q1} nhìn ảnh tưởng dễ ai ngờ dính bẫy is being V3, mất điểm lãng xẹt 😭`,
        replies: [`p1 mà tranh ko có người cứ nghe being là auto loại luôn b`],
        showBadge: 0.4
      },
      isMini
        ? {
            qRef: "",
            text: `làm xong ${miniMid}/${totalQ}, chắc tại hôm nay đi học về mệt nên nghe p4 hơi mất tập trung`,
            replies: [],
            fixedBadge: `${miniMid}/${totalQ}`
          }
        : {
            qRef: "",
            text: `vừa làm xong đc ${lc3 + rc3} (lc ${lc3} rc ${rc3}) mà vẫn tiếc 4 câu p7 đọc ẩu, mục tiêu 900+ cố lên!! 🔥`,
            replies: [`khủng v brooo, b học từ vựng p7 theo bộ nào z chỉ tui vs`, `xin vía ${lc3 + rc3} 🙏`],
            fixedBadge: `${lc3 + rc3}/990`
          },
      {
        qRef: `Câu ${q7b}`,
        text: `đoạn ba câu ${q7b} phải ghép thông tin từ bảng giá ở đoạn 1 với cái email sửa giá ở đoạn 3, đọc xong muốn xỉu 😵‍💫`,
        replies: [`ets hay gài kiểu đổi giá / đổi lịch ở đoạn cuối lắm á, k đọc đoạn 3 là dính bẫy 100%`],
        showBadge: 0.45
      },
      {
        qRef: `Câu ${q5b}`,
        text: `câu ${q5b} từ vựng nhìn 4 đáp án như nhìn bức tường, đành nhắm mắt chọn B ai dè sai thật =)))`,
        replies: [`câu đó collocation hay gặp trong hợp đồng á b, note vô flashcard ôn lại là nhớ liền`],
        showBadge: 0.35
      },
      {
        qRef: "",
        text: `cho t hỏi đề này so với đi thi thật ở IIG đợt gần đây thì khó hơn hay dễ hơn z mn??`,
        replies: [`mình mới thi tháng trc thấy LC tương đương, còn RC đề thật p7 đoạn đơn ngắn hơn xíu nma bẫy paraphrase y chang á b`],
        showBadge: 0.3
      },
      {
        qRef: `Câu ${q2b}`,
        text: `câu ${q2b} giọng đọc nối âm nhanh quá t nghe ra hẳn từ khác luôn mới đau 😂`,
        replies: [],
        showBadge: 0.4
      },
      {
        qRef: "",
        text: `hôm nay làm bài nghiêm túc bấm giờ 120p k bấm dừng phát nào, tới câu 170 là mắt díp lại luôn mn ơi 🫠`,
        replies: [`luyện full 2 tiếng quen sức bền đi b, vô phòng thi thật còn căng thẳng hơn nữa á`],
        showBadge: 0.5
      },
      {
        qRef: `Câu ${q3b}`,
        text: `câu ${q3b} p3 hỏi hàm ý "what does the woman mean when she says..." t dịch đúng nghĩa đen xong chọn sai luôn hic`,
        replies: [`mấy câu hàm ý phải nghe ngữ điệu vs câu ngay trc đó nha b, hay kiểu từ chối khéo lắm`],
        showBadge: 0.4
      },
      {
        qRef: "",
        text: `có ai như tui ko, nghe hiểu rõ ràng mà tay bấm nhầm đáp án bên cạnh xong nộp bài mới thấy muốn khóc 😭`,
        replies: [`tui nè =)) đề trc mất 2 câu p2 chỉ vì bấm lộn A thành B`],
        showBadge: 0.35
      },
      {
        qRef: `Câu ${q4b}`,
        text: `p4 câu ${q4b} giọng nam trầm nghe cứ ù ù sao á, chắc phải tăng tốc luyện nghe giọng Anh-Úc thêm`,
        replies: [],
        showBadge: 0.35
      },
      {
        qRef: "",
        text: `chữa xong đề này rút ra chân lý: p5 đừng cố dịch hết cả câu mấy câu từ loại, nhìn trc nhìn sau chỗ trống 5 giây là xong`,
        replies: [`chuẩn luôn á, tiết kiệm đc ít nhất 5-7p cho p7`],
        showBadge: 0.55
      },
      {
        qRef: `Câu ${q7c}`,
        text: `câu ${q7c} hỏi từ gần nghĩa nhất mà t chọn nghĩa phổ biến nhất xong toang, đọc kỹ ngữ cảnh mới vỡ lẽ :))`,
        replies: [],
        showBadge: 0.4
      },
      {
        qRef: "",
        text: `mới thi thử lần đầu chưa ôn gì đc tầm 450, liệu tự cày 2 tháng lên 650 nổi ko mn cho e xin ít động lực với 🥺`,
        replies: [`dư sức nha e ơi, ngày cày 1.5-2 tiếng chắc nền p1 p2 p5 p6 là 2 tháng lên 650-700 nhẹ nhàng`],
        fixedBadge: isMini ? "" : "450/990"
      },
      {
        qRef: "",
        text: `đề này p6 dễ chịu nè, tui đúng 14/16 câu mà qua p7 bị vả cho tỉnh ngủ luôn =)))`,
        replies: [],
        showBadge: 0.45
      },
      {
        qRef: "",
        text: `cày hết 10 đề xong quay lại làm đề này thấy nhẹ nhàng hơn hồi mới học hẳn, cảm giác nghe nó k bị trôi nữa 🔥`,
        replies: [`chúc mừng b nha, giữ đà này đi thi auto 800+`],
        showBadge: 0.6
      },
      {
        qRef: "",
        text: `sao tui cứ bị lệch điểm ác v mn, LC toàn 410-430 mà RC lẹt đẹt 270-290 hoài k lên nổi 350 😭`,
        replies: [`RC yếu thì cày lại ngữ pháp p5 cho chắc dưới 5 lỗi trc đi b, r học từ vựng p7 theo chủ đề email/hóa đơn/tuyển dụng là lên vù vù`],
        showBadge: 0.45
      },
      {
        qRef: "",
        text: `nghe xong 100 câu LC xong sang RC đầu ong ong hết cả lên, mn có mẹo nào giữ tỉnh táo khi thi full 2 tiếng ko`,
        replies: [`lúc nghỉ chuyển sang p5 hít thở sâu 10 giây thả lỏng vai nha b, t làm v đỡ bị choáng hẳn`],
        showBadge: 0.3
      },
      {
        qRef: "",
        text: `mấy câu p5 về liên từ (although/despite/while/whereas) đề này ra dày đặc luôn á, ai yếu mảng này làm xong nhớ note lại`,
        replies: [],
        showBadge: 0.45
      },
      {
        qRef: "",
        text: `nay mưa ngồi làm đề này chill phết, đúng lúc p7 còn 15 câu cuối thì buồn ngủ ngang =)))`,
        replies: [],
        showBadge: 0.35
      },
      {
        qRef: "",
        text: `ae nào tuần sau thi IIG điểm danh cái cho đỡ run nào 🙋‍♂️ tui cày đề này xong thấy cx tự tin hơn xíu r`,
        replies: [`tui thứ 4 tuần sau thi nè, chúc ae tụi mình vượt target hết nha 🔥🔥`],
        showBadge: 0.4
      },
      {
        qRef: "",
        text: `chết dở p3 đoạn có 3 người nói chuyện cứ bị loạn xem ai là ng nói câu đó, nghe xong quên sạch tên nhân vật 😂`,
        replies: [`nghe giọng nam/nữ vs chức danh thôi b, đừng cố nhớ tên riêng dễ rối lắm`],
        showBadge: 0.35
      },
      {
        qRef: "",
        text: `p7 bài báo cuối đọc 2 lần mới hiểu ý tác giả, từ vựng C1 hơi nhiều nma chịu khó đoán theo mạch văn vẫn khoanh trúng đc`,
        replies: [],
        showBadge: 0.5
      },
      {
        qRef: "",
        text: `vừa làm xong thấy sai đúng 12 câu mà hết 8 câu là do đọc đề thiếu chữ NOT với chọn nhầm câu hỏi Who/Where, chán bản thân ghê :(`,
        replies: [],
        showBadge: 0.45
      },
      {
        qRef: "",
        text: `mọi người chữa bài 1 đề full mất tầm bao lâu z, t chữa kỹ cả transcript lẫn từ mới p7 mất gần 3 tiếng luôn á`,
        replies: [`bình thường á b ơi, chữa kỹ 1 đề còn chất lượng hơn làm lướt 5 đề k chữa đó`],
        showBadge: 0.35
      },
      {
        qRef: "",
        text: `đề này p1 dễ ăn trọn 6/6 nha mn, cứ nghe kỹ động từ tả hành động là chốt đơn luôn`,
        replies: [],
        showBadge: 0.4
      },
      {
        qRef: "",
        text: `t mới chuyển từ thi giấy sang luyện máy tính nên lúc đọc p7 hơi mỏi mắt xíu, đc cái chuyển câu nhanh đỡ tốn tgian tô chì`,
        replies: [`thi máy IIG giờ tiện hơn hẳn, nhớ tập đọc trên màn hình cho quen mắt trc ngày thi nha b`],
        showBadge: 0.4
      }
    ];
  };

  const sectionListeningPool = () => {
    const q1 = qIn("p1", 1, 6);
    const q2 = qIn("p2", 7, 31);
    const q2b = qIn("p2", 16, 31);
    const q3 = qIn("p3", 32, 70);
    const q3b = qIn("p3", 48, 69);
    const q4 = qIn("p4", 71, 100);
    const q4b = qIn("p4", 84, 100);
    const lcA = 295 + Math.floor(rnd() * 34) * 5;
    const lcB = Math.min(495, lcA + 45);
    const lcC = 230 + Math.floor(rnd() * 20) * 5;

    return [
      { qRef: `Câu ${q2}`, text: `câu ${q2} p2 ảo ma thật sự, hỏi 1 đằng trả lời 1 nẻo nghe 3 lần vẫn lú á mn 😭`, replies: [`câu trả lời gián tiếp á b ơi, nó né thẳng câu hỏi luôn nên nghe lướt dễ toang =)))`], showBadge: 0.4 },
      { qRef: "", text: `full 100 câu nghe đề này đc ${lcA}/495 ổn áp chưa mng, p1 p2 oke r nma tới p4 đầu óc cứ bị trôi theo mây gió 🫠`, replies: [`${lcA} là ngon lắm r b ơi, p4 cứ tranh thủ đọc câu hỏi trc là kéo lên 400+ nhẹ tênh`], fixedBadge: `${lcA}/495` },
      { qRef: `Câu ${q3}`, text: `giọng ông người Úc ở p3 câu ${q3} nghe lùng bùng lỗ tai thật sự :)) phải tua lại 4 lần ms nghe ra ổng nói j`, replies: [`chuẩn luôn bro, cứ tới giọng Úc vs Anh-Anh là tai tui auto tắt nguồn 😂`], showBadge: 0.45 },
      { qRef: `Câu ${q4}`, text: `p4 đoạn câu ${q4} đọc nhanh vãi chưởng, chưa kịp đọc xong câu hỏi nó đã nhảy qua đoạn tiếp r`, replies: [`b bỏ luôn câu nào lỡ mất nhịp đi đừng tiếc, kéo sang đọc trc 3 câu sau kẻo toang cả dây á`], showBadge: 0.4 },
      { qRef: "", text: `trộm vía cày đều 2 tuần nay listening nhảy lên ${lcB}/495 rùi mấy ní ơii 🎉🎉 xin vía giữ phong độ tới ngày thi`, replies: [`xin vía xin vía 🙏🙏 nghe đỉnh kout v bro`], fixedBadge: `${lcB}/495` },
      { qRef: `Câu ${q1}`, text: `p1 câu ${q1} nghe hụt đúng 1 động từ chính nên khoanh nhầm tức ghê =(( còn lại p1 dễ thở`, replies: [], showBadge: 0.35 },
      { qRef: "", text: `2h sáng vẫn đeo tai nghe cày đề nghe để t6 thi thật có ai thức cùng khum =((`, replies: [`có tuiii, nghe tới câu 80 là 2 mí mắt dính vô nhau luôn r hmu`], showBadge: 0.25 },
      { qRef: "", text: `p2 từ câu 20 trở đi gắt vcl, toàn bẫy đồng âm vs lặp từ nghe k kĩ là sập bẫy liền`, replies: [], showBadge: 0.45 },
      { qRef: `Câu ${q3b}`, text: `câu ${q3b} có bảng biểu nhìn rối mắt quá, vừa nghe vừa dò cột k kịp luôn á trời`, replies: [`trc khi băng chạy nhìn lướt tiêu đề 2 cột trc đi b, dễ bắt hơn nhiều`], showBadge: 0.4 },
      { qRef: "", text: `mới bắt đầu luyện nghe đc ${lcC}/495 có chậm quá ko mn, nghe p3 p4 như vịt nghe sấm luôn hic`, replies: [`mới học ai cx v thui b, cứ nghe xong mở transcript ra chép chính tả 1 tuần là tai bắt đầu thông à`], fixedBadge: `${lcC}/495` },
      { qRef: `Câu ${q2b}`, text: `câu ${q2b} p2 bẫy thì động từ kìa mn, câu hỏi quá khứ mà đáp án A cho tương lai suýt nữa chọn nhầm`, replies: [], showBadge: 0.45 },
      { qRef: `Câu ${q4b}`, text: `p4 đoạn câu ${q4b} giọng nữ đọc nối âm dính chùm luôn, nghe tốc độ 1.0x mà tưởng 1.25x =)))`, replies: [`lúc luyện thử bật 1.1x cho quen, tới lúc thi nghe 1.0x thấy chậm rì luôn á b`], showBadge: 0.4 },
      { qRef: "", text: `nghe liên tục 45 phút tới p4 là mất tập trung ngang, có ai bị giống tui ko :(`, replies: [`ai cx bị hết á, tập luyện full 100 câu ko nghỉ tầm 5-6 lần là quen sức bền ngay`], showBadge: 0.35 },
      { qRef: "", text: `p1 đề này ăn trọn 6/6 ngon ơ, qua p2 mới bắt đầu bị vả nhẹ 5 câu 😂`, replies: [], showBadge: 0.5 },
      { qRef: "", text: `cứ nghe thấy từ giống hệt câu hỏi ở p2 là t gạch luôn, đúng thật 90% là bẫy lặp từ của ets`, replies: [`chuẩn bài luôn á, trừ vài câu đặc biệt thôi còn lại lặp từ là bay màu`], showBadge: 0.5 },
      { qRef: "", text: `p3 mấy câu hỏi "what will the man probably do next?" nghe kỹ câu cuối cùng của bài nha mn, đáp án hay nằm chót vót ở cuối á`, replies: [], showBadge: 0.45 },
      { qRef: "", text: `hôm nay tai nghe 1 bên bị rè làm hụt mất 3 câu p3 cay vch 💀`, replies: [], showBadge: 0.3 },
      { qRef: "", text: `cày đề nghe xong mở transcript dịch lại mới thấy toàn từ vựng quen mà lúc nghe cứ bị trôi tuột qua tai`, replies: [`do mình chưa quen âm phát âm chuẩn của từ đó thôi b, đọc to theo băng (shadowing) vài lần là nhớ luôn`], showBadge: 0.4 },
      { qRef: "", text: `p4 bài thông báo sân bay với lịch trình hội thảo ra nhiều ghê, học thuộc bộ từ vựng chủ đề sự kiện là ăn chắc`, replies: [], showBadge: 0.4 },
      { qRef: "", text: `lần trc làm 320 nay làm lại lên 395 rùi, đúng là chịu khó nghe lại câu sai có khác hẳn 🔥`, replies: [], fixedBadge: `395/495` },
      { qRef: "", text: `có ai bị lú mấy câu hỏi đuôi (tag question) ở p2 ko, toàn trả lời ngược kiểu ko có Yes/No luôn á`, replies: [], showBadge: 0.35 },
      { qRef: "", text: `p3 đoạn 3 người nói chuyện nghe đau não thật sự, cứ phải căng tai phân biệt giọng`, replies: [], showBadge: 0.4 },
      { qRef: "", text: `tối nào cx làm 1 đề listening trc khi ngủ, nay tỉnh táo nên vượt mốc 415 lun hehe`, replies: [], fixedBadge: `415/495` },
      { qRef: "", text: `mấy câu hàm ý trong ngoặc kép ở p3 p4 đề này hơi khoai, phải hiểu ngữ cảnh cả đoạn mới chọn trúng`, replies: [], showBadge: 0.45 }
    ];
  };

  const singlePartPool = () => {
    const qA = qIn(`p${fp}`, 1, Math.max(2, totalQ));
    const qB = qIn(`p${fp}`, 1, Math.max(2, totalQ));
    const qC = qIn(`p${fp}`, 1, Math.max(2, totalQ));
    const qD = qIn(`p${fp}`, 1, Math.max(2, totalQ));
    const qE = qIn(`p${fp}`, 1, Math.max(2, totalQ));

    if (fp === 1) {
      return [
        { qRef: `Câu ${qA}`, text: `câu ${qA} nghe k kĩ cái bị động is being V3 nên khoanh nhầm mất tiêu, tức ghê =((`, replies: [`p1 mà tranh k có người cứ nghe thấy being là gạch luôn cho nhanh b ơi`], showBadge: 0.45 },
        { qRef: "", text: `p1 đề này mấy từ tả đồ vật hơi lạ xíu, ai yếu vocab p1 dễ mất 1-2 câu nha`, replies: [`chuẩn á, t cx bị dính 1 câu k biết nghĩa cái vật trong hình là j luôn`], showBadge: 0.5 },
        { qRef: `Câu ${qB}`, text: `${totalQ}/${totalQ} gọn lẹ hehe, p1 mà ăn full là vô p2 tự tin hẳn`, replies: [`xin vía full điểm với b ơi, t toàn bị lừa 2 câu cuối k à 😭`], fixedBadge: `${totalQ}/${totalQ}` },
        { qRef: "", text: `tranh đen trắng nhìn hơi lú xíu nma nghe kĩ động từ chính là loại đc hết 3 câu sai à mn`, replies: [], showBadge: 0.4 },
        { qRef: "", text: `sai đúng 1 câu cuối vì nghe nhầm âm gần giống, p1 đúng kiểu sai 1 ly đi 1 dặm`, replies: [], fixedBadge: `${Math.max(1, totalQ - 1)}/${totalQ}` },
        { qRef: `Câu ${qC}`, text: `nghe giọng nữ đọc câu ${qC} nhanh ghê, phải nghe lại lần 2 ms bắt kịp`, replies: [], showBadge: 0.3 },
        { qRef: "", text: `mấy cụm tả vị trí như "stacked on", "lined up along", "mounted on the wall" hay ra ở p1 lắm mn nhớ note lại`, replies: [`cảm ơn b nha, vừa sai đúng cụm mounted on luôn 😂`], showBadge: 0.5 },
        { qRef: `Câu ${qD}`, text: `câu ${qD} nhìn ảnh thấy có cái kệ sách mà đáp án nó lại miêu tả cái đèn ở góc phòng, lừa ác thật sự =)))`, replies: [], showBadge: 0.4 },
        { qRef: "", text: `sáng nào cũng khởi động bằng 1 bài p1 6 câu cho tai quen tiếng anh, dễ chịu phết`, replies: [], showBadge: 0.35 },
        { qRef: "", text: `t cứ bị nhầm "wearing" với "putting on" hoài, hôm nay lại dính chưởng thêm phát nữa 😭`, replies: [`putting on là đang mặc lên (hành động), còn wearing là đang mặc sẵn trên người (trạng thái) á b`], showBadge: 0.45 },
        { qRef: `Câu ${qE}`, text: `câu ${qE} bẫy đồng âm nghe phát giật mình luôn, suýt khoanh C r`, replies: [], showBadge: 0.4 },
        { qRef: "", text: `đề này tranh tả cảnh ngoài trời hơi nhiều, để ý mấy từ như pedestrian, curb, awning nha mn`, replies: [], showBadge: 0.45 },
        { qRef: "", text: `lần đầu luyện p1 đc ${Math.max(1, totalQ - 2)}/${totalQ}, chắc tại chưa quen nghe bị động`, replies: [], fixedBadge: `${Math.max(1, totalQ - 2)}/${totalQ}` },
        { qRef: "", text: `mẹo cho mn là đừng nhìn mặt ng trong tranh mà soi kỹ bàn tay họ đang cầm/chạm vào cái gì á, trúng 80% luôn`, replies: [`tip xịn v bro, áp dụng thử phát lên full liền`], showBadge: 0.5 },
        { qRef: "", text: `có 1 câu tranh ko có người mà nó lồng tiếng đọc nhanh quá t nghe lọt mất giới từ :(`, replies: [], showBadge: 0.35 },
        { qRef: "", text: `đề này mức độ vừa phải nè, làm xong mở script đọc lại 1 lượt là nhớ sạch từ mới`, replies: [], showBadge: 0.4 },
        { qRef: "", text: `sai 2 câu toàn do phân vân giữa B và D xong đổi đáp án vào giây cuối, đúng luật murphy luôn =))`, replies: [], showBadge: 0.4 },
        { qRef: "", text: `từ "occupying" với "unoccupied" lúc nghe nhanh dễ bị loạn ghê, may nghe kỹ lại mới né đc`, replies: [], showBadge: 0.45 },
        { qRef: "", text: `tranh văn phòng họp hành thì auto chú ý mấy động từ pointing at, leaning over, reviewing documents nha mấy ní`, replies: [], showBadge: 0.4 },
        { qRef: "", text: `làm xong bài này mới biết cái xe đẩy hàng tiếng anh đọc là cart/wheelbarrow, học thêm đc từ mới hehe`, replies: [], showBadge: 0.35 }
      ];
    }

    if (fp === 2) {
      const p2Good = Math.max(1, totalQ - 4);
      const p2Mid = Math.max(1, totalQ - 8);
      return [
        { qRef: `Câu ${qA}`, text: `câu ${qA} hỏi 1 đằng trả lời 1 nẻo luôn á mn, ets lừa ác thật sự 😂`, replies: [`p2 dạo này kiểu v k à b ơi, mấy câu trả lời "I haven't checked" hay "ask..." hay đúng lắm`], showBadge: 0.45 },
        { qRef: "", text: `khúc cuối bắt đầu lú, toàn câu trần thuật vs hỏi đuôi k nghe kịp j luôn hmu`, replies: [`mỗi ngày nghe nhại shadowing 1 đề p2 đi b, 2 tuần là tai thông hẳn luôn á`], showBadge: 0.4 },
        { qRef: `Câu ${qB}`, text: `đc ${p2Good}/${totalQ} rùi mà vẫn hay dính bẫy đồng âm, câu ${qB} nghe y chang nhau vcl`, replies: [`${p2Good}/${totalQ} là đỉnh lắm r bro, cố thêm xíu là gần full luôn`], fixedBadge: `${p2Good}/${totalQ}` },
        { qRef: "", text: `sáng nào t cx làm 1 đề lẻ p2 cho tỉnh ngủ, nay sai 4 câu đỡ hơn tuần trc sai cả chục câu r :))`, replies: [], fixedBadge: `${p2Good}/${totalQ}` },
        { qRef: `Câu ${qC}`, text: `ủa câu ${qC} sao k chọn đc đáp án có Yes z mn, câu hỏi Yes/No mà`, replies: [`nghe kĩ vế sau á b, nó cố tình cho Yes ở đầu để dụ thôi chứ nghĩa đằng sau lạc quẻ hoàn toàn`], showBadge: 0.35 },
        { qRef: "", text: `đề này giọng đọc rõ nè, k bị dính âm nhiều như mấy đề khó`, replies: [], showBadge: 0.4 },
        { qRef: "", text: `làm xong mở transcript ra mới thấy toàn từ dễ mà lúc nghe cứ bị trôi tuột qua tai chán ghê :(`, replies: [`bình thường á b ơi, do mình chưa quen nối âm thôi, nghe lại 2-3 lần là nhớ mặt chữ à`], showBadge: 0.35 },
        { qRef: `Câu ${qD}`, text: `câu ${qD} hỏi "When" mà nó k trả lời thời gian lại kêu đi hỏi ng khác, đúng kiểu trả lời né tránh kinh điển của ets`, replies: [], showBadge: 0.45 },
        { qRef: "", text: `mấy câu hỏi bắt đầu bằng "Why don't we..." nhớ là câu gợi ý nha mn, k phải hỏi lý do đâu, hồi mới học t toàn bị lừa`, replies: [`chuẩn r đáp án hay là "That sounds great" hoặc từ chối khéo á`], showBadge: 0.5 },
        { qRef: "", text: `mất tập trung đúng 2 giây đầu ko nghe đc từ để hỏi (Who/Where/When) là xác định khoanh lụi luôn 🫠`, replies: [], showBadge: 0.4 },
        { qRef: `Câu ${qE}`, text: `câu ${qE} giọng Anh-Anh đọc chữ "schedule" làm t đơ 3 giây ko nhận ra từ gì =)))`, replies: [`haha giọng Anh đọc là "she-dyul" á b, nghe vài lần là quen liền`], showBadge: 0.4 },
        { qRef: "", text: `hôm nay chỉ đc ${p2Mid}/${totalQ}, mấy câu hỏi lựa chọn A or B mà nó đáp "Neither" cứ hay bị sập bẫy`, replies: [`câu A or B có 3 kiểu đáp án: chọn A/B, chọn cả hai (either/both), hoặc chọn cái thứ 3 nha b`], fixedBadge: `${p2Mid}/${totalQ}` },
        { qRef: "", text: `cứ loại trừ đc 2 đáp án sai thì câu còn lại dù nghe k hiểu hết vẫn khoanh đúng, chiêu này cứu tui cả chục lần`, replies: [], showBadge: 0.45 },
        { qRef: "", text: `đề này câu trần thuật (statement) chiếm hơi nhiều, phải nghe hiểu cả câu chứ k dựa vào từ để hỏi đc`, replies: [], showBadge: 0.4 },
        { qRef: "", text: `nghe câu hỏi "How long..." với "How far..." nhanh quá dễ nhầm nhau ghê, phải nghe kỹ chữ thứ 2`, replies: [], showBadge: 0.4 },
        { qRef: "", text: `tui luyện p2 kiểu ko nhìn màn hình, chỉ nghe rồi chọn xong chấm luôn, thấy phản xạ tăng rõ rệt á mn`, replies: [], showBadge: 0.5 },
        { qRef: "", text: `bẫy lặp từ ở đề này dày đặc, cứ nghe lặp lại y nguyên 1 danh từ là 9 phần 10 sai`, replies: [], showBadge: 0.45 },
        { qRef: "", text: `trộm vía vừa làm phát ${Math.min(totalQ, p2Good + 2)}/${totalQ} kỷ lục cá nhân rùi mấy ní ơii 🎉`, replies: [`xin vía p2 cao với b ơi 🙏`], fixedBadge: `${Math.min(totalQ, p2Good + 2)}/${totalQ}` },
        { qRef: "", text: `câu hỏi "Could you tell me where..." nghe dài ngoằng làm mình quên mất vế đầu, tập bắt đúng vế sau là ăn điểm`, replies: [], showBadge: 0.35 },
        { qRef: "", text: `nghe đêm khuya yên tĩnh làm p2 sướng hẳn, đỡ bị xao nhãng mấy câu cuối`, replies: [], showBadge: 0.35 }
      ];
    }

    if (fp === 3 || fp === 4) {
      const pctGood = Math.max(1, Math.round(totalQ * 0.8));
      const pctMid = Math.max(1, Math.round(totalQ * 0.62));
      return [
        { qRef: `Câu ${qA}`, text: `đoạn câu ${qA} nói nhanh vãi, vừa đọc xong câu hỏi đã nghe vèo qua mất đáp án rùi 😭`, replies: [`p${fp} bắt buộc phải đọc câu hỏi trc lúc nó đọc số câu á b, k là đuổi theo k kịp đâu`], showBadge: 0.45 },
        { qRef: `Câu ${qB}`, text: `mấy câu "what does the speaker mean when..." đúng khắc tinh cuộc đời tui, câu ${qB} dịch ra vẫn thấy lấn cấn`, replies: [`câu hàm ý phải nghe cả câu trc vs câu sau câu trích dẫn mới hiểu ngữ cảnh nha b`], showBadge: 0.4 },
        { qRef: "", text: `giọng ông người Anh trong bài này sang xịn nma nuốt âm nhiều quá t nghe hụt mấy chỗ =)))`, replies: [`chuẩn luôn, nghe giọng Mỹ quen qua giọng Anh vs Úc là tụt 3-4 câu liền`], showBadge: 0.45 },
        { qRef: `Câu ${qC}`, text: `câu kết hợp bảng biểu ở câu ${qC} nhớ đổi thông tin trong đầu nha mn, nó hay nói cột bên trái mà đáp án lại hỏi cột bên phải á`, replies: [`cảm ơn b nha, vừa bị dính đúng bẫy đó luôn hic`], showBadge: 0.55 },
        { qRef: "", text: `cày đề lẻ p${fp} v đỡ ngợp hơn làm full 100 câu nghe liền 1 mạch, nay lên đc ${pctGood}/${totalQ} rùi hehe 🔥`, replies: [], fixedBadge: `${pctGood}/${totalQ}` },
        { qRef: "", text: `có ai bị kiểu nghe hiểu cả đoạn mà tới lúc nhìn 4 đáp án vẫn khoanh nhầm vì nó paraphrase từ đồng nghĩa k 💀`, replies: [`tui nè =)) cứ học dần mấy cặp paraphrase quen của ets là đỡ hẳn á`], showBadge: 0.35 },
        { qRef: `Câu ${qD}`, text: `đoạn câu ${qD} nghe xong câu 1 cái bị mất dấu câu 2 luôn, lỡ 1 nhịp là kéo theo cả 2 câu sau toang theo`, replies: [`lỡ câu nào bỏ luôn mắt chuyển xuống câu sau liền b ơi đừng cố nhớ lại`], showBadge: 0.4 },
        { qRef: "", text: `làm đc ${pctMid}/${totalQ}, phần đầu nghe ổn mà mấy bài cuối đầu óc bắt đầu lơ mơ 🫠`, replies: [], fixedBadge: `${pctMid}/${totalQ}` },
        { qRef: `Câu ${qE}`, text: `câu ${qE} nó cố tình đọc đáp án nhiễu trc rồi câu sau mới nói "actually / however..." đổi ý, bẫy ác vch 😂`, replies: [`tín hiệu chuyển ý however/actually/unfortunately là auto phải căng tai lên nghe câu sau á b`], showBadge: 0.45 },
        { qRef: "", text: `mẹo nhỏ: lúc đọc trc 3 câu hỏi đừng đọc hết 4 đáp án A B C D kẻo loạn, chỉ đọc câu hỏi + gạch keyword thui mn`, replies: [`chuẩn á, đọc hết 12 đáp án là k bh kịp trc khi băng chạy`], showBadge: 0.5 },
        { qRef: "", text: `chủ đề đề này toàn đặt hàng, bảo trì thiết bị với lịch họp công ty, khá sát đề thi thật`, replies: [], showBadge: 0.4 },
        { qRef: "", text: `nghe xong 1 lượt mở lời thoại ra nghe lại lần 2 thấy rõ mồn một luôn, chắc phải cày thêm vocab nghe`, replies: [], showBadge: 0.4 },
        { qRef: "", text: `có đoạn hỏi "where most likely..." mà nó k nói thẳng tên địa điểm, phải nghe mấy từ gợi ý như receipt, aisle, checkout mới suy ra đc`, replies: [], showBadge: 0.45 },
        { qRef: "", text: `hôm nay thử nghe tốc độ 1.1x thấy căng não phết, lúc bật lại 1.0x nghe rõ từng âm tiết luôn 🔥`, replies: [], showBadge: 0.45 },
        { qRef: "", text: `mấy bài tin nhắn thoại (recorded message) nhớ nghe kỹ mục đích gọi ở 2 câu đầu và hành động cần làm ở câu cuối nha mn`, replies: [], showBadge: 0.4 },
        { qRef: "", text: `sai 5 câu mà hết 4 câu là câu số 3 cuối đoạn, toàn bị hụt hơi khúc cuối :(`, replies: [], showBadge: 0.35 },
        { qRef: "", text: `giọng nữ đọc nhanh ghê, mấy cụm số liệu ngày tháng bị đọc lướt nghe suýt nhầm`, replies: [], showBadge: 0.4 },
        { qRef: "", text: `bữa trc t làm p${fp} toàn dưới 50%, chịu khó nghe đi nghe lại script 2 tuần nay nhảy lên gần 80% rùi mừng ghê`, replies: [`quá đỉnh luôn b ơi, kiên trì là lên liền`], showBadge: 0.55 },
        { qRef: "", text: `mấy câu nhìn sơ đồ bản đồ (map/floor plan) hay bị rối hướng trái phải, phải nhìn kỹ tên phòng trc khi băng chạy`, replies: [], showBadge: 0.4 },
        { qRef: "", text: `cày xong đề này note đc cả chục cặp paraphrase xịn, mai ôn lại tiếp`, replies: [], showBadge: 0.4 }
      ];
    }

    if (fp === 5) {
      const p5Good = Math.max(1, totalQ - 4);
      const p5Mid = Math.max(1, totalQ - 9);
      return [
        { qRef: `Câu ${qA}`, text: `câu ${qA} bẫy từ vựng gắt vãi, 4 từ nghĩa na ná nhau ngồi đơ 1 phút vẫn chọn sai 😭`, replies: [`câu đó đi theo cụm cố định (collocation) á b ơi, nhớ học nguyên cụm chứ dịch từng từ dễ nhầm lắm`], showBadge: 0.45 },
        { qRef: `Câu ${qB}`, text: `ủa câu ${qB} tại sao lại dùng adv mà k phải adj z mn??`, replies: [`chỗ trống bổ nghĩa cho phân từ V-ed đứng ngay sau nó nên phải dùng trạng từ (adv) á b nha`], showBadge: 0.35 },
        { qRef: "", text: `làm ${totalQ} câu p5 mất 11p đúng ${p5Good}/${totalQ}, sai toàn mấy câu vocab khó mức C1 thui, ngữ pháp thì ổn áp rùi`, replies: [`tốc độ đó mà ${p5Good}/${totalQ} là quá xịn rùi ô ơi, đi thi dư giờ làm p7 luôn`], fixedBadge: `${p5Good}/${totalQ}` },
        { qRef: "", text: `đề này nhìu câu liên từ vs giới từ ghê, lúc vội cứ hay quên sau giới từ là N/V-ing còn liên từ là S+V =))`, replies: [], showBadge: 0.45 },
        { qRef: `Câu ${qC}`, text: `câu ${qC} t chọn theo cảm tính ai dè trúng thật, mở giải ra mới hiểu cấu trúc rút gọn mệnh đề quan hệ 😂`, replies: [], showBadge: 0.4 },
        { qRef: "", text: `mấy ní làm ${totalQ} câu p5 thường mất bnhiu phút v, t làm toàn 16-17p sợ đi thi k kịp p7 quá :(`, replies: [`cố ép xuống tầm 10-12p nha b, câu nào từ loại nhìn 5 giây chọn luôn để dành tgian cho câu từ vựng`], showBadge: 0.35 },
        { qRef: "", text: `sai ngu 2 câu hòa hợp chủ ngữ số ít số nhiều, đọc ẩu quá trời ẩu luôn á`, replies: [], showBadge: 0.5 },
        { qRef: `Câu ${qD}`, text: `câu ${qD} có 2 danh từ ghép (compound noun) làm t suýt chọn tính từ, may kịp đọc hết cụm phía sau`, replies: [`nhớ mấy cụm danh từ ghép quen của toeic như safety regulations, customer service, sales figures nha b`], showBadge: 0.45 },
        { qRef: "", text: `mất gốc ngữ pháp làm đc ${p5Mid}/${totalQ}, cứ gặp câu rút gọn bị động V-ed với V-ing là y như rằng khoanh ngược 😭`, replies: [`nhìn sau chỗ trống có tân ngữ (N) thì chủ động V-ing, còn là giới từ/hết câu thì hay là bị động V-ed á b`], fixedBadge: `${p5Mid}/${totalQ}` },
        { qRef: `Câu ${qE}`, text: `câu ${qE} bẫy giả định thức (suggest/recommend/require that + V nguyên mẫu) kìa mn, thấy chủ ngữ số ít cứ tưởng chia thêm s 😂`, replies: [`câu kinh điển năm nào ets cx cài 1-2 câu luôn á`], showBadge: 0.5 },
        { qRef: "", text: `hôm nay làm cẩn thận hơn hẳn, ăn trọn mấy câu đại từ phản thân (themselves/itself) ko sai câu nào`, replies: [], showBadge: 0.45 },
        { qRef: "", text: `mấy từ đuôi -al mà lại là danh từ như proposal, approval, renewal, arrival cứ lừa t tưởng tính từ hoài 💀`, replies: [`note riêng 1 list "đuôi tính từ nhưng là danh từ" đi b: potential, individual, representative, initiative...`], showBadge: 0.5 },
        { qRef: "", text: `cày p5 buổi sáng trên xe buýt vừa nhanh vừa đỡ chán, 10 phút xong 1 đề rùi`, replies: [], showBadge: 0.4 },
        { qRef: "", text: `đề này có mấy câu giới từ đi kèm động từ (comply with, adhere to, refrain from) hay ra thi thật lắm nha mn`, replies: [], showBadge: 0.45 },
        { qRef: "", text: `sao t cứ bị nhầm "another / other / the other / others" hoài z trời, câu nào dính đám này là toang câu đó =((`, replies: [`another + N số ít, other + N số nhiều/ko đếm đc, others đứng 1 mình ko có N sau nha b`], showBadge: 0.35 },
        { qRef: "", text: `đề này phân bố câu khó dễ khá đều, câu nào từ vựng k biết thì khoanh nhanh bỏ qua đừng sa lầy quá 40 giây`, replies: [], showBadge: 0.45 },
        { qRef: "", text: `trộm vía vừa cán mốc ${Math.min(totalQ, p5Good + 2)}/${totalQ} trong 9 phút 40 giây hehe 🔥`, replies: [`tốc độ ánh sáng v bro`], fixedBadge: `${Math.min(totalQ, p5Good + 2)}/${totalQ}` },
        { qRef: "", text: `câu đảo ngữ câu điều kiện (Should you have any questions...) nay gặp lại nhớ liền k bị sập bẫy nữa :))`, replies: [], showBadge: 0.5 },
        { qRef: "", text: `làm xong mở giải chi tiết đọc lại cấu trúc câu thấy sáng mắt ra hẳn, mấy bữa trc toàn dịch chay`, replies: [], showBadge: 0.4 },
        { qRef: "", text: `ai hay sai câu thì động từ nhớ nhìn mấy dấu hiệu như by the time, since, over the past 5 years là chốt đc ngay nha`, replies: [], showBadge: 0.45 }
      ];
    }

    if (fp === 6) {
      const p6Good = Math.max(1, totalQ - 3);
      const p6Mid = Math.max(1, totalQ - 6);
      return [
        { qRef: `Câu ${qA}`, text: `p6 tui sợ nhất mấy câu điền cả câu vô đoạn văn, câu ${qA} đọc đi đọc lại vẫn phân vân B vs D =((`, replies: [`b soi đại từ thay thế ở câu ngay sau chỗ trống á, kiểu "This policy" hay "They" là lộ ngay đáp án luôn`], showBadge: 0.45 },
        { qRef: "", text: `${totalQ} câu p6 làm trong 8p đúng ${p6Good}/${totalQ}, sai đúng 3 câu từ vựng theo ngữ cảnh hmu`, replies: [`tốc độ đó chuẩn bài thi thật luôn r b ơi`], fixedBadge: `${p6Good}/${totalQ}` },
        { qRef: `Câu ${qB}`, text: `câu ${qB} bẫy thì động từ kìa mn, k đọc câu đầu đoạn văn là k thấy mốc thời gian quá khứ đâu`, replies: [`đúng r p6 khác p5 ở chỗ phải nhìn cả đoạn chứ nhìn 1 câu là dễ dính bẫy thì lắm`], showBadge: 0.5 },
        { qRef: "", text: `đoạn email thứ 3 từ vựng hơi chuyên ngành xíu nma đoán theo ngữ cảnh vẫn chọn đc nha mn`, replies: [], showBadge: 0.35 },
        { qRef: "", text: `cày p6 v thích ghê, vừa ôn ngữ pháp vừa luyện đọc nhanh bổ trợ cho p7 luôn 👍`, replies: [], showBadge: 0.4 },
        { qRef: `Câu ${qC}`, text: `câu ${qC} chọn trạng từ nối (However / Therefore / Furthermore / Otherwise) phải đọc kỹ ý câu trc mới biết ngược nghĩa hay bổ sung`, replies: [], showBadge: 0.45 },
        { qRef: "", text: `mấy bạn làm p6 có đọc hết cả đoạn văn ko hay chỉ đọc câu chứa chỗ trống z? t đọc hết sợ tốn giờ quá`, replies: [`đọc lướt cả đoạn luôn b ơi, 1 đoạn p6 ngắn lắm chỉ mất 30s mà tránh đc bẫy thì với câu điền câu`], showBadge: 0.35 },
        { qRef: "", text: `nay làm đc ${p6Mid}/${totalQ}, toàn sai mấy câu điền cả câu vào đoạn văn huhu`, replies: [], fixedBadge: `${p6Mid}/${totalQ}` },
        { qRef: `Câu ${qD}`, text: `câu ${qD} có cái thông báo bảo trì hệ thống mà đọc lướt tưởng tuyển dụng, chọn nhầm từ vựng tức ghê :))`, replies: [], showBadge: 0.4 },
        { qRef: "", text: `p6 mà ăn chắc đc 13-14/16 là kéo điểm RC lên rõ rệt luôn á mn, cố giữ dưới 8 phút thui`, replies: [], showBadge: 0.5 },
        { qRef: `Câu ${qE}`, text: `câu ${qE} nhìn tiêu đề bài viết (Subject/Title) là đoán đc ngay đáp án luôn, mn đừng bỏ qua dòng tiêu đề nha`, replies: [`tip xịn á, nhiều lúc đáp án nằm ngay dòng Re: hoặc Subject luôn`], showBadge: 0.45 },
        { qRef: "", text: `đoạn cuối dạng bài báo hơi nhiều từ lạ, làm xong phải lưu 5 từ vô mục từ vựng ôn lại`, replies: [], showBadge: 0.4 },
        { qRef: "", text: `full ${totalQ}/${totalQ} p6 lần đầu trong đời 🎉🎉 xin vía giữ phong độ qua p7`, replies: [`xin vía xin vía 🙏`], fixedBadge: `${totalQ}/${totalQ}` },
        { qRef: "", text: `mấy câu từ loại ở p6 dễ ăn điểm ngang p5, chỉ cần cẩn thận đừng nhầm chủ ngữ dài là xong`, replies: [], showBadge: 0.45 },
        { qRef: "", text: `tui hay bị sai mấy câu đại từ (it/them/those/one) trong p6 vì lười dò lại xem nó thay cho danh từ số ít hay nhiều ở câu trc 😂`, replies: [], showBadge: 0.4 },
        { qRef: "", text: `đề này dạng thư phản hồi khách hàng với memo nội bộ công ty nhiều, văn phong khá quen thuộc`, replies: [], showBadge: 0.4 },
        { qRef: "", text: `bữa nay làm p6 mất đúng 7 phút rưỡi, thấy tốc độ đọc hiểu cải thiện hơn tháng trc nhiều r`, replies: [], showBadge: 0.45 },
        { qRef: "", text: `câu điền câu nào thấy có từ quá rộng hoặc xuất hiện nhân vật lạ hoắc chưa nhắc tới là loại liền nha mn`, replies: [], showBadge: 0.5 },
        { qRef: "", text: `sai 2 câu sát nút vì đọc vội quên mất câu sau có chữ "Unfortunately" đổi chiều nghĩa 🫠`, replies: [], showBadge: 0.4 },
        { qRef: "", text: `ôn p6 buổi tối nhẹ đầu hơn p7 nhiều, mỗi tối làm 1-2 đề lẻ là vừa đẹp`, replies: [], showBadge: 0.35 }
      ];
    }

    // Part 7
    const p7Good = Math.max(1, Math.round(totalQ * 0.82));
    const p7Mid = Math.max(1, Math.round(totalQ * 0.65));
    return [
      { qRef: `Câu ${qA}`, text: `p7 đoạn này dài vcl đọc muốn lòi mắt luôn á mn 💀 nhất là câu ${qA} phải dò thông tin ở tận 2 đoạn mới ra`, replies: [`đoạn kép đoạn ba toàn kiểu ghép dữ kiện v á b, đọc câu hỏi trc r dò tên riêng/ngày tháng cho lẹ`], showBadge: 0.5 },
      { qRef: `Câu ${qB}`, text: `câu ${qB} hỏi từ đồng nghĩa closest in meaning mà k đọc kĩ câu trong bài là chọn nghĩa gốc sai liền luôn á`, replies: [`chuẩn á, ets hay chơi mấy từ quen mà mang nghĩa thứ 2 thứ 3 lắm`], showBadge: 0.45 },
      { qRef: "", text: `lần đầu làm hết p7 k phải lụi câu nào mừng rớt nước mắt huhu 😭😭`, replies: [`giỏi v b ơii, t vẫn bị thiếu tầm 5-6p cuối phải khoanh bừa`], showBadge: 0.65 },
      { qRef: `Câu ${qC}`, text: `mấy câu điền câu vào vị trí [1] [2] [3] [4] như câu ${qC} đúng mất thời gian nhất luôn, tui hay để cuối mới làm`, replies: [`me too, câu nào khó quá gắn cờ bỏ qua làm câu dễ ăn điểm trc cho đỡ phí giờ`], showBadge: 0.4 },
      { qRef: "", text: `câu NOT / TRUE đề này lừa ác nha mn, đọc vội quên chữ NOT phát mất điểm oan luôn =)))`, replies: [], showBadge: 0.35 },
      { qRef: "", text: `từ vựng trong bài toàn chủ đề đơn hàng, hóa đơn vs tuyển dụng khá sát đề thi thật á, làm kỹ phần chữa bài là lên tay rõ`, replies: [], showBadge: 0.5 },
      { qRef: `Câu ${qD}`, text: `đoạn tin nhắn chat text message chain ở câu ${qD} hỏi ý định người nhắn lúc 2:15 PM hay lừa ghê, đọc lướt dễ hiểu nhầm ngữ cảnh`, replies: [`đọc 2 tin nhắn trc + 1 tin nhắn sau mốc giờ đó là ra liền nha b`], showBadge: 0.45 },
      { qRef: "", text: `hôm nay làm đc ${p7Good}/${totalQ} trong 52 phút, mấy bài đoạn ba cuối cùng phải tập trung 200% công lực mới kịp 🔥`, replies: [], fixedBadge: `${p7Good}/${totalQ}` },
      { qRef: "", text: `có ai hay làm ngược từ đoạn ba (câu 186-200) lên trước ko, tui thử cách đó thấy lúc đầu còn tỉnh táo đọc đoạn dài đỡ bị ngán hẳn`, replies: [`tui cx hay làm ngược từ đoạn kép/ba trc nè, cuối giờ mệt đọc đoạn đơn ngắn đỡ toang hơn`], showBadge: 0.45 },
      { qRef: `Câu ${qE}`, text: `câu ${qE} nó bẫy tính toán ngày tháng / giảm giá kìa mn, đọc kỹ bảng biểu với ghi chú nhỏ dấu hoa thị (*) ở cuối bảng nha 😂`, replies: [`kinh nghiệm xương máu: cứ thấy dấu * ở cuối bảng là 99% có câu hỏi dính tới nó`], showBadge: 0.5 },
      { qRef: "", text: `mới luyện p7 đc ${p7Mid}/${totalQ}, đọc tiếng anh lâu cứ bị dịch từng từ trong đầu nên chậm quá :(`, replies: [`tập đọc theo cụm (chunking) đi b ơi, đọc nhiều là mắt tự bắt ý chính đỡ phải dịch tiếng việt`], fixedBadge: `${p7Mid}/${totalQ}` },
      { qRef: "", text: `câu hỏi suy luận (What is suggested / implied about...) đúng là nơi phân loại 800 với 900+, paraphrase ảo ma thật sự`, replies: [], showBadge: 0.45 },
      { qRef: "", text: `mấy bài email chuỗi 2-3 thư nhớ nhìn kỹ ngày gửi (Date) với người gửi/người nhận (From/To) nha mn, dễ nhầm vai lắm`, replies: [], showBadge: 0.45 },
      { qRef: "", text: `đoạn bài báo ở giữa dài miên man, tui đọc 2 câu hỏi đầu xong định vị đoạn 1-2 là ra luôn đỡ phải đọc hết`, replies: [], showBadge: 0.4 },
      { qRef: "", text: `ai bị đau mắt khi đọc p7 trên máy nhớ tăng cỡ chữ lên Lớn với bật nền tối, đọc sướng hơn hẳn luôn á`, replies: [], showBadge: 0.4 },
      { qRef: "", text: `đề này có mấy cặp paraphrase hay ghê, kiểu "complimentary" = "free of charge", "reschedule" = "change the date"`, replies: [], showBadge: 0.45 },
      { qRef: "", text: `lúc đầu nhìn 54 câu p7 ngợp vãi mà chia nhỏ ra luyện mỗi ngày 15-20 câu thấy lên sức bền rõ rệt luôn`, replies: [], showBadge: 0.45 },
      { qRef: "", text: `sai 4 câu toàn là câu nối dữ kiện giữa 2 văn bản (cross-reference), rõ ràng biết đáp án ở đâu mà ghép nhầm tên người 🫠`, replies: [], showBadge: 0.4 },
      { qRef: "", text: `câu hỏi mục đích (Why was the e-mail written?) 90% đáp án nằm ngay 2 câu đầu tiên của đoạn 1 nha mấy ní`, replies: [], showBadge: 0.5 },
      { qRef: "", text: `làm xong bài p7 này hết năng lượng đi ăn tô bún bò hồi máu thui mấy ô ơii =)))`, replies: [], showBadge: 0.35 }
    ];
  };

  if (ttype === "section") return sectionListeningPool();
  return (ttype === "full" || ttype === "mini") ? fullMiniPool() : singlePartPool();
}

function generateSeedCommentsForTest(slug, meta = {}) {
  const targetLen = computeOrganicSeedCount(slug, meta);
  if (targetLen <= 0) return [];

  const seed = hashStr(`cmt_v30_real:${slug}`);
  const rnd = seededRand(seed);
  const ranges = getQuestionRanges(meta);
  const pool = buildAuthenticPool(meta, ranges, rnd);

  // Shuffle pool deterministically for this slug so every test has unique ordering & selection
  const shuffled = pool.slice();
  for (let i = shuffled.length - 1; i > 0; i--) {
    const j = Math.floor(rnd() * (i + 1));
    [shuffled[i], shuffled[j]] = [shuffled[j], shuffled[i]];
  }

  const finalLen = Math.min(shuffled.length, targetLen);
  const ttype = meta.testType || "full";
  const tier = meta.difficultyTier || "medium";
  const totalQ = Number(meta.totalQuestions || 200);

  const makeScoreBadge = () => {
    if (ttype === "full") {
      const base = tier === "hard" ? 560 : (tier === "easy" ? 520 : 540);
      const sc = Math.min(975, base + Math.floor(rnd() * 380 / 5) * 5);
      return `${sc}/990`;
    }
    if (ttype === "section") {
      const sc = 285 + Math.floor(rnd() * 195 / 5) * 5;
      return `${sc}/495`;
    }
    const corr = Math.max(Math.round(totalQ * 0.55), Math.min(totalQ, Math.round(totalQ * (0.62 + rnd() * 0.36))));
    return `${corr}/${totalQ}`;
  };

  // Pick unique realistic student profiles across comments & replies
  const usedIdx = new Set();
  const pickProf = () => {
    let idx = Math.floor(rnd() * REALISTIC_NAMES.length);
    let guard = 0;
    while (usedIdx.has(idx) && guard < REALISTIC_NAMES.length) {
      idx = (idx + 1) % REALISTIC_NAMES.length;
      guard++;
    }
    usedIdx.add(idx);
    return REALISTIC_NAMES[idx];
  };

  // Organic ascending timestamps scaled to how active the test is
  const now = Date.now();
  const maxHoursSpan = finalLen >= 18 ? 2150 : (finalLen >= 8 ? 1400 : 820);
  const baseStartHours = finalLen >= 18
    ? (0.08 + rnd() * 1.2)
    : (finalLen >= 6 ? (0.4 + rnd() * 18) : (4 + rnd() * 96));

  const timeHoursList = [];
  let accHours = baseStartHours;
  for (let i = 0; i < finalLen; i++) {
    timeHoursList.push(accHours);
    const stepBase = (maxHoursSpan - baseStartHours) / Math.max(finalLen, 2);
    accHours += Math.max(0.25, stepBase * (0.25 + rnd() * 1.55));
  }

  const out = [];
  for (let i = 0; i < finalLen; i++) {
    const item = shuffled[i];
    const prof = pickProf();
    const cmtId = `seed3_${slug}_${i}`;
    const hoursAgo = timeHoursList[i];
    const createdAt = now - Math.round(hoursAgo * 3600 * 1000);
    const timeLabel = formatTimeAgo(createdAt);

    // Realistic like distribution (many have 0–4, popular helpful comments get 8–32)
    const rLike = rnd();
    const popFactor = finalLen >= 16 ? 1.35 : 1;
    const likes = rLike < 0.25
      ? 0
      : (rLike < 0.7
        ? Math.max(1, Math.round((1 + Math.floor(rnd() * 6)) * popFactor))
        : Math.round((7 + Math.floor(rnd() * 22)) * popFactor));

    const replies = [];
    const replyTemplates = Array.isArray(item.replies) ? item.replies : [];
    const replyCount = replyTemplates.length
      ? (rnd() < 0.52 ? 1 : (replyTemplates.length > 1 && rnd() < 0.42 ? 2 : 0))
      : 0;
    for (let r = 0; r < replyCount; r++) {
      const rpProf = pickProf();
      const rpHours = Math.max(0.04, hoursAgo * (0.18 + rnd() * 0.55));
      const rpCreatedAt = now - Math.round(rpHours * 3600 * 1000);
      replies.push({
        id: `${cmtId}_r${r + 1}`,
        userId: `seed_u_${rpProf.name}`,
        userName: rpProf.name,
        avatar: makeSvgAvatar(rpProf.name, rpProf.pal),
        content: replyTemplates[r],
        timeLabel: formatTimeAgo(rpCreatedAt),
        createdAt: rpCreatedAt,
        likes: rnd() < 0.38 ? 0 : 1 + Math.floor(rnd() * 8),
        isSeed: true
      });
    }

    const defaultEmoji = /😭|💀|🫠|hmu|hic|toang|=\(\(|:\(|😵/i.test(item.text)
      ? "😭"
      : (/=+\)|😂|ảo ma|lừa|cay/i.test(item.text) ? "😂" : (/🎉|🔥|vía|đỉnh|lên/i.test(item.text) ? "🔥" : "👍"));

    out.push({
      id: cmtId,
      userId: `seed_u_${prof.name}`,
      userName: prof.name,
      avatar: makeSvgAvatar(prof.name, prof.pal),
      scoreBadge: item.fixedBadge !== undefined
        ? item.fixedBadge
        : (rnd() < (item.showBadge ?? 0.42) ? makeScoreBadge() : ""),
      qRef: item.qRef || "",
      content: item.text,
      timeLabel,
      createdAt,
      likes,
      topEmoji: defaultEmoji,
      replies,
      isSeed: true
    });
  }

  return out;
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

function loadReactsMap() {
  try {
    const raw = localStorage.getItem(REACTS_STORAGE_KEY);
    const parsed = raw ? JSON.parse(raw) : {};
    return parsed && typeof parsed === "object" && !Array.isArray(parsed) ? parsed : {};
  } catch {
    return {};
  }
}

function saveReactsMap(map) {
  try {
    localStorage.setItem(REACTS_STORAGE_KEY, JSON.stringify(map || {}));
  } catch {}
}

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

// Fast O(1) comment count — 100% consistent with generateSeedCommentsForTest(slug, meta).length
export function getCommentCountForTest(slug, meta = {}) {
  const seedLen = computeOrganicSeedCount(slug, meta);
  const userStore = loadUserCommentsStore();
  const userList = Array.isArray(userStore[slug]) ? userStore[slug] : [];
  return seedLen + userList.length;
}

const REACTION_CHOICES = [
  { key: "👍", label: "Thích" },
  { key: "😂", label: "Haha" },
  { key: "😭", label: "Đồng cảm" },
  { key: "🔥", label: "Đỉnh" }
];

// ============================================================
// RENDER & BIND COMMENT SECTION INSIDE ANY TEST DETAIL PAGE
// ============================================================
export function mountTestCommentsSection(mountEl, slug, meta = {}, userAttempts = []) {
  if (!mountEl || !slug) return;

  let sortBy = "newest"; // 'newest' | 'popular'
  let onlyQRef = false;
  let openReplyId = null;
  let visibleLimit = 6;

  const getMyScoreBadge = () => {
    if (!userAttempts || !userAttempts.length) return "";
    const best = userAttempts.reduce((b, cur) => (!b || (cur.accuracy || 0) > (b.accuracy || 0) ? cur : b), null);
    if (!best) return "";
    if (best.isFull990 || best.isFull200) return `${best.scaledTotal}/990`;
    if (best.isFull495) return `${best.scaledTotal}/495`;
    return `${best.correct}/${best.total}`;
  };

  const renderComments = () => {
    const user = getCurrentUser();
    const reactsMap = loadReactsMap();
    const store = loadUserCommentsStore();
    const userComments = Array.isArray(store[slug]) ? store[slug] : [];
    const userRepliesMap = store[`__replies_${slug}`] || {};
    const seedComments = generateSeedCommentsForTest(slug, meta);

    let all = [
      ...userComments.map((c) => ({
        ...c,
        topEmoji: c.topEmoji || "👍",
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
        const la = (a.likes || 0) + (reactsMap[a.id] ? 1 : 0);
        const lb = (b.likes || 0) + (reactsMap[b.id] ? 1 : 0);
        return lb - la;
      });
    } else {
      all.sort((a, b) => Number(b.createdAt || 0) - Number(a.createdAt || 0));
    }

    const totalCount = userComments.length + seedComments.length;
    const shown = all.slice(0, visibleLimit);
    const hasMore = all.length > shown.length;
    const myBadge = getMyScoreBadge();

    // Scale "active today" naturally with test popularity & comment volume
    const activeSeed = hashStr(`active_v30:${slug}`);
    const activeToday = totalCount === 0
      ? (1 + (activeSeed % 6))
      : Math.min(118, Math.max(3, Math.round(totalCount * (1.6 + (activeSeed % 17) * 0.12)) + (Number(meta.attemptCount || 0) > 20000 ? 18 : 0)));

    mountEl.innerHTML = `
      <section class="v21-card v29-comments-card" id="v29-test-comments" aria-label="Bình luận &amp; Thảo luận đề thi">
        <div class="v29-cmt-head">
          <div>
            <h2 class="v21-section-title" style="margin:0; display:flex; align-items:center; flex-wrap:wrap; gap:6px;">
              <span>Bình luận &amp; Hỏi đáp đề thi</span>
              <span class="v29-cmt-count-pill tabular-nums">${totalCount}</span>
            </h2>
            <p class="v21-section-sub" style="margin:5px 0 0; display:flex; align-items:center; gap:7px; flex-wrap:wrap;">
              <span class="v30-live-dot" aria-hidden="true"></span>
              <span><strong>${activeToday} bạn</strong> đang luyện <strong>${esc(meta.title || slug)}</strong> hôm nay · Hỏi đáp câu khó &amp; chia sẻ điểm số.</span>
            </p>
          </div>
          ${totalCount > 0 ? `
            <div class="v29-cmt-controls">
              <button type="button" class="v21-filter-pill ${sortBy === "newest" ? "is-active" : ""}" data-cmt-sort="newest">Mới nhất</button>
              <button type="button" class="v21-filter-pill ${sortBy === "popular" ? "is-active" : ""}" data-cmt-sort="popular">Nhiều tương tác</button>
              <button type="button" class="v21-filter-pill ${onlyQRef ? "is-active" : ""}" id="v29-cmt-filter-qref">Hỏi đáp #Câu</button>
            </div>
          ` : ""}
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
                  Đăng nhập Facebook để hiện tên &amp; avatar thật →
                </button>
              `}
              <input type="text" id="v29-cmt-qref-inp" class="v29-qref-input" maxlength="16" placeholder="#Câu (vd: Câu 112)" aria-label="Gắn số câu hỏi" />
            </div>
            <textarea id="v29-cmt-textarea" class="v21-input v29-cmt-ta" rows="2" maxlength="600" placeholder="Hỏi câu nào khó, chia sẻ điểm LC/RC hoặc bàn đáp án cùng mn..." required></textarea>
            <div class="v29-cmt-composer-foot">
              <div class="v30-cmt-quick-chips">
                <button type="button" class="v30-cmt-chip" data-cmt-template="ủa mn cho hỏi câu này sao lại chọn đáp án đó z ạ??">Hỏi câu khó</button>
                <button type="button" class="v30-cmt-chip" data-cmt-template="vừa làm xong đề này, xin vía đi thi thật đạt target với mn ơi 🙏">Xin vía điểm cao</button>
                <button type="button" class="v30-cmt-chip" data-cmt-template="đề này so với mấy đề khác thấy ">Review độ khó</button>
              </div>
              <button type="submit" class="cham-btn cham-btn-primary">Gửi bình luận</button>
            </div>
          </div>
        </form>

        <!-- Comment List -->
        <div class="v29-cmt-list">
          ${shown.length === 0 ? `
            <div class="v30-cmt-empty-state">
              ${totalCount === 0 ? `
                <div class="v30-cmt-empty-ico" aria-hidden="true">💬</div>
                <strong>Chưa có ai mở bát đề này 👀</strong>
                <p>Làm xong nhớ comment chia sẻ điểm số, review độ khó hoặc gắn <code>#Câu X</code> hỏi đáp cùng mn nha!</p>
              ` : `
                <div class="v21-empty-hint" style="margin:0;">Chưa có bình luận nào gắn <code>#Câu</code> cho đề này.</div>
              `}
            </div>
          ` : shown.map((c) => {
            const myReact = reactsMap[c.id] || "";
            const totalReacts = (c.likes || 0) + (myReact ? 1 : 0);
            const activeEmoji = myReact || c.topEmoji || "👍";
            const isMine = Boolean(!c.isSeed && user && c.userId === user.id);
            return `
              <article class="v29-cmt-item" data-cmt-id="${esc(c.id)}">
                <img src="${esc(c.avatar || makeSvgAvatar(c.userName, 0))}" alt="${esc(c.userName)}" class="v29-cmt-av" />
                <div class="v29-cmt-main">
                  <div class="v30-cmt-bubble">
                    <div class="v29-cmt-meta">
                      <strong class="v29-cmt-name">${esc(c.userName)}</strong>
                      ${c.scoreBadge ? `<span class="v29-score-badge tabular-nums">${esc(c.scoreBadge)}</span>` : ""}
                      ${c.qRef ? `<span class="v29-qref-badge">#${esc(c.qRef.replace(/^#/, ""))}</span>` : ""}
                      <span class="v29-cmt-time">${esc(c.timeLabel)}</span>
                    </div>
                    <p class="v29-cmt-text">${esc(c.content)}</p>
                  </div>
                  <div class="v29-cmt-actions">
                    <div class="v29-react-bar" role="group" aria-label="Thả cảm xúc">
                      <button type="button" class="v29-cmt-act-btn ${myReact ? "is-liked" : ""}" data-cmt-react="${esc(c.id)}" data-emoji="${esc(myReact || "👍")}">
                        <span>${activeEmoji}</span>
                        <span>${myReact ? "Đã thả" : "Thích"}</span>
                        ${totalReacts > 0 ? `<span class="tabular-nums">(${totalReacts})</span>` : ""}
                      </button>
                      <div class="v29-react-quick">
                        ${REACTION_CHOICES.map((rc) => `
                          <button type="button" class="v29-react-emo ${myReact === rc.key ? "is-picked" : ""}" data-cmt-react="${esc(c.id)}" data-emoji="${rc.key}" title="${rc.label}" aria-label="${rc.label}">${rc.key}</button>
                        `).join("")}
                      </div>
                    </div>
                    <button type="button" class="v29-cmt-act-btn" data-cmt-reply-open="${esc(c.id)}">Trả lời${(c.replies || []).length ? ` (${c.replies.length})` : ""}</button>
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
                        const rpReact = reactsMap[rp.id] || "";
                        const rpNum = (rp.likes || 0) + (rpReact ? 1 : 0);
                        return `
                          <div class="v29-reply-item">
                            <img src="${esc(rp.avatar || makeSvgAvatar(rp.userName, 1))}" alt="${esc(rp.userName)}" class="v29-cmt-av is-sm" />
                            <div class="v29-cmt-main">
                              <div class="v30-cmt-bubble is-reply">
                                <div class="v29-cmt-meta">
                                  <strong class="v29-cmt-name">${esc(rp.userName)}</strong>
                                  <span class="v29-cmt-time">${esc(rp.timeLabel || formatTimeAgo(rp.createdAt))}</span>
                                </div>
                                <p class="v29-cmt-text">${esc(rp.content)}</p>
                              </div>
                              <div class="v29-cmt-actions">
                                <button type="button" class="v29-cmt-act-btn ${rpReact ? "is-liked" : ""}" data-cmt-react="${esc(rp.id)}" data-emoji="👍">
                                  <span>${rpReact || "👍"}</span>
                                  ${rpNum > 0 ? `<span class="tabular-nums">(${rpNum})</span>` : ""}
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

        ${hasMore ? `
          <div style="margin-top:18px; text-align:center;">
            <button type="button" class="cham-btn v30-load-more-btn" id="v29-cmt-load-more">
              Xem thêm ${Math.min(10, all.length - shown.length)} / ${all.length - shown.length} bình luận nữa ↓
            </button>
          </div>
        ` : ""}
      </section>
    `;

    // Bind quick template chips
    mountEl.querySelectorAll("[data-cmt-template]").forEach((btn) => {
      btn.addEventListener("click", () => {
        const ta = mountEl.querySelector("#v29-cmt-textarea");
        if (!ta) return;
        ta.value = btn.dataset.cmtTemplate || "";
        ta.focus();
        ta.setSelectionRange(ta.value.length, ta.value.length);
      });
    });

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

    mountEl.querySelector("#v29-cmt-load-more")?.addEventListener("click", () => {
      visibleLimit += 10;
      renderComments();
    });

    mountEl.querySelector("#v29-cmt-login-prompt")?.addEventListener("click", () => {
      openAuthModal({ onSuccess: () => renderComments() });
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

    mountEl.querySelector("#v29-cmt-form")?.addEventListener("submit", (e) => {
      e.preventDefault();
      const text = (mountEl.querySelector("#v29-cmt-textarea")?.value || "").trim();
      if (!text) return;
      const qRefVal = (mountEl.querySelector("#v29-cmt-qref-inp")?.value || "").trim();
      const curU = getCurrentUser();
      if (!curU) {
        openAuthModal({ onSuccess: (u) => postNewComment(u, text, qRefVal) });
        return;
      }
      postNewComment(curU, text, qRefVal);
    });

    mountEl.querySelectorAll("[data-cmt-react]").forEach((btn) => {
      btn.addEventListener("click", () => {
        const cid = btn.dataset.cmtReact;
        const emo = btn.dataset.emoji || "👍";
        if (!cid) return;
        const rm = loadReactsMap();
        if (rm[cid] === emo) delete rm[cid];
        else rm[cid] = emo;
        saveReactsMap(rm);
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
        if (!curU) openAuthModal({ onSuccess: (u) => submitReply(u) });
        else submitReply(curU);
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
