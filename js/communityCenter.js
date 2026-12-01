/**
 * CHAM TOEIC Pro v29.2 — Authentic Community Comment & Discussion Engine
 * - Natural Vietnamese Gen Z TOEIC learner discussions (abbreviations, teen code, real Q&A,
 *   LC/RC score shares, varied lengths & natural non-uniform timestamps, zero promotional tone)
 * - Exact question-number range alignment per test (Part 1..7, Mini Test, Full Test)
 * - Interactive posting with Facebook/Profile Name & Avatar, #Câu tagging, multi-reaction
 *   (👍 / 😂 / 😭 / 🔥), nested replies, "Xem thêm bình luận", delete own, and Supabase Cloud Sync
 */

import { getCurrentUser, openAuthModal, makeSvgAvatar, getCloudConfig } from "./authLeaderboard.js?v=29.0";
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

// Natural Vietnamese student Facebook display names (mixed capitalization, nicknames, real styles)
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
  { name: "Quốc Bảo", pal: 7 }
];

// Natural non-uniform timestamp buckets (in hours ago) so every test feels organically lived-in
const TIME_LABELS_RECENT = [
  { label: "6 phút trước", hours: 0.1 },
  { label: "19 phút trước", hours: 0.3 },
  { label: "47 phút trước", hours: 0.8 },
  { label: "1 giờ trước", hours: 1.4 },
  { label: "3 giờ trước", hours: 3.2 },
  { label: "5 giờ trước", hours: 5.5 },
  { label: "8 giờ trước", hours: 8.1 },
  { label: "14 giờ trước", hours: 14 },
  { label: "hôm qua", hours: 28 },
  { label: "2 ngày trước", hours: 52 },
  { label: "3 ngày trước", hours: 76 },
  { label: "5 ngày trước", hours: 124 },
  { label: "1 tuần trước", hours: 180 },
  { label: "10 ngày trước", hours: 245 },
  { label: "2 tuần trước", hours: 350 },
  { label: "3 tuần trước", hours: 520 },
  { label: "1 tháng trước", hours: 760 },
  { label: "2 tháng trước", hours: 1500 }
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
  // Single-part test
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

// Build huge diverse pools of super-natural Vietnamese Gen Z TOEIC comments & realistic replies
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

  const lcScore = () => 260 + Math.floor(rnd() * 44) * 5;
  const rcScore = () => 210 + Math.floor(rnd() * 48) * 5;

  const fullMiniPool = () => {
    const isMini = ttype === "mini";
    const q2 = qIn("p2", 10, 30);
    const q3 = qIn("p3", 38, 68);
    const q4 = qIn("p4", 74, 98);
    const q5 = qIn("p5", 105, 129);
    const q6 = qIn("p6", 132, 145);
    const q7 = qIn("p7", 155, 198);
    const lc1 = 275 + Math.floor(rnd() * 20) * 5; // 275..370
    const rc1 = 225 + Math.floor(rnd() * 22) * 5; // 225..330
    const lc2 = 345 + Math.floor(rnd() * 22) * 5; // 345..450
    const rc2 = 300 + Math.floor(rnd() * 22) * 5; // 300..405
    const miniLow = randInt(rnd, 52, 66);
    const miniHigh = randInt(rnd, 78, 92);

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
        replies: rnd() > 0.35 ? [`công nhận p7 dài thật, tui đọc tới câu ${q7} là não muốn đình công r =))`] : [],
        fixedBadge: tier === "hard" ? "" : undefined,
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
        qRef: "",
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
            replies: [`xin vía xin vía 🙏🙏 b luyện bao lâu lên đc tầm này z`],
            fixedBadge: `${miniHigh}/${totalQ}`
          }
        : {
            qRef: "",
            text: `trộm vía làm lần 2 nhảy lên ${lc2 + rc2} (lc ${lc2} rc ${rc2}) rùi mấy ní ơii 🎉🎉 xin vía đi thi thật k bị tụt`,
            replies: [`xin vía xin vía 🙏🙏 b luyện bao lâu lên đc tầm này z`],
            fixedBadge: `${lc2 + rc2}/990`
          },
      {
        qRef: `Câu ${q7}`,
        text: `câu ${q7} nó paraphrase gắt quá, trong bài ghi 1 kiểu đáp án viết 1 kiểu đọc lướt là dính chưởng liền`,
        replies: [],
        showBadge: 0.45
      },
      isMini
        ? {
            qRef: "",
            text: `mất gốc mới cày mini test đc 46/${totalQ} có ổn ko mn, p1 p2 đỡ hơn r nma p5 p6 sai ngu nhìu quá 😭`,
            replies: [`mới bắt đầu v là oke la lắm r b ơi, p5 cứ học chắc từ loại vs giới từ là lên điểm liền`],
            fixedBadge: `46/${totalQ}`
          }
        : {
            qRef: "",
            text: `mất gốc cày đề này đc 485 có ổn ko mn, p1 p2 đỡ hơn r nma p5 p6 sai ngu nhiều quá 😭`,
            replies: [`mới bắt đầu v là oke lắm r b ơi, p5 cứ học chắc từ loại vs giới từ là auto tăng 100đ liền`],
            fixedBadge: `485/990`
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
        replies: [],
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
        replies: [`b đừng dịch hết bài nha, đọc câu hỏi bắt keyword r quét đúng đoạn đó thui, luyện tầm 10 đề là quen tay à`],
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
      }
    ];
  };

  const sectionListeningPool = () => {
    const q1 = qIn("p1", 1, 6);
    const q2 = qIn("p2", 7, 31);
    const q3 = qIn("p3", 32, 70);
    const q4 = qIn("p4", 71, 100);
    const lcA = 295 + Math.floor(rnd() * 34) * 5;
    const lcB = Math.min(495, lcA + 45);
    return [
      {
        qRef: `Câu ${q2}`,
        text: `câu ${q2} p2 ảo ma thật sự, hỏi 1 đằng trả lời 1 nẻo nghe 3 lần vẫn lú á mn 😭`,
        replies: [`câu trả lời gián tiếp á b ơi, nó né thẳng câu hỏi luôn nên nghe lướt dễ toang =)))`],
        showBadge: 0.4
      },
      {
        qRef: "",
        text: `full 100 câu nghe đề này đc ${lcA}/495 ổn áp chưa mng, p1 p2 oke r nma tới p4 đầu óc cứ bị trôi theo mây gió 🫠`,
        replies: [`${lcA} là ngon lắm r b ơi, p4 cứ tranh thủ đọc câu hỏi trc là kéo lên 400+ nhẹ tênh`],
        fixedBadge: `${lcA}/495`
      },
      {
        qRef: `Câu ${q3}`,
        text: `giọng ông người Úc ở p3 câu ${q3} nghe lùng bùng lỗ tai thật sự :)) phải tua lại 4 lần ms nghe ra ổng nói j`,
        replies: [`chuẩn luôn bro, cứ tới giọng Úc vs Anh-Anh là tai tui auto tắt nguồn 😂`],
        showBadge: 0.45
      },
      {
        qRef: `Câu ${q4}`,
        text: `p4 đoạn câu ${q4} đọc nhanh vãi chưởng, chưa kịp đọc xong câu hỏi nó đã nhảy qua đoạn tiếp r`,
        replies: [`b bỏ luôn câu nào lỡ mất nhịp đi đừng tiếc, kéo sang đọc trc 3 câu sau kẻo toang cả dây á`],
        showBadge: 0.4
      },
      {
        qRef: "",
        text: `trộm vía cày đều 2 tuần nay listening nhảy lên ${lcB}/495 rùi mấy ní ơii 🎉🎉 xin vía giữ phong độ tới ngày thi`,
        replies: [`xin vía xin vía 🙏🙏 nghe đỉnh kout v bro`],
        fixedBadge: `${lcB}/495`
      },
      {
        qRef: `Câu ${q1}`,
        text: `p1 câu ${q1} nghe hụt đúng 1 động từ chính nên khoanh nhầm tức ghê =(( còn lại p1 dễ thở`,
        replies: [],
        showBadge: 0.35
      },
      {
        qRef: "",
        text: `2h sáng vẫn đeo tai nghe cày đề nghe để t6 thi thật có ai thức cùng khum =((`,
        replies: [`có tuiii, nghe tới câu 80 là 2 mí mắt dính vô nhau luôn r hmu`],
        showBadge: 0.25
      },
      {
        qRef: "",
        text: `p2 từ câu 20 trở đi gắt vcl, toàn bẫy đồng âm vs lặp từ nghe k kĩ là sập bẫy liền`,
        replies: [],
        showBadge: 0.45
      }
    ];
  };

  const singlePartPool = () => {
    const qA = qIn(`p${fp}`, 1, Math.max(2, totalQ));
    const qB = qIn(`p${fp}`, 1, Math.max(2, totalQ));
    const qC = qIn(`p${fp}`, 1, Math.max(2, totalQ));

    if (fp === 1) {
      return [
        { qRef: `Câu ${qA}`, text: `câu ${qA} nghe k kĩ cái bị động is being V3 nên khoanh nhầm mất tiêu, tức ghê =((`, replies: [`p1 mà tranh k có người cứ nghe thấy being là gạch luôn cho nhanh b ơi`], showBadge: 0.45 },
        { qRef: "", text: `p1 đề này mấy từ tả đồ vật hơi lạ xíu, ai yếu vocab p1 dễ mất 1-2 câu nha`, replies: [`chuẩn á, t cx bị dính 1 câu k biết nghĩa cái vật trong hình là j luôn`], showBadge: 0.5 },
        { qRef: `Câu ${qB}`, text: `${totalQ}/${totalQ} gọn lẹ hehe, p1 mà ăn full là vô p2 tự tin hẳn`, replies: [`xin vía full điểm với b ơi, t toàn bị lừa 2 câu cuối k à 😭`], fixedBadge: `${totalQ}/${totalQ}` },
        { qRef: "", text: `tranh đen trắng nhìn hơi lú xíu nma nghe kĩ động từ chính là loại đc hết 3 câu sai à mn`, replies: [], showBadge: 0.4 },
        { qRef: "", text: `sai đúng 1 câu cuối vì nghe nhầm âm gần giống, p1 đúng kiểu sai 1 ly đi 1 dặm`, replies: [], fixedBadge: `${Math.max(1, totalQ - 1)}/${totalQ}` },
        { qRef: "", text: `nghe giọng nữ đọc câu ${qC} nhanh ghê, phải nghe lại lần 2 ms bắt kịp`, replies: [], showBadge: 0.3 }
      ];
    }
    if (fp === 2) {
      const p2Good = Math.max(1, totalQ - 4);
      return [
        { qRef: `Câu ${qA}`, text: `câu ${qA} hỏi 1 đằng trả lời 1 nẻo luôn á mn, ets lừa ác thật sự 😂`, replies: [`p2 dạo này kiểu v k à b ơi, mấy câu trả lời "I haven't checked" hay "ask..." hay đúng lắm`], showBadge: 0.45 },
        { qRef: "", text: `khúc cuối bắt đầu lú, toàn câu trần thuật vs hỏi đuôi k nghe kịp j luôn hmu`, replies: [`mỗi ngày nghe nhại shadowing 1 đề p2 đi b, 2 tuần là tai thông hẳn luôn á`], showBadge: 0.4 },
        { qRef: `Câu ${qB}`, text: `đc ${p2Good}/${totalQ} rùi mà vẫn hay dính bẫy đồng âm, câu ${qB} nghe y chang nhau vcl`, replies: [`${p2Good}/${totalQ} là đỉnh lắm r bro, cố thêm xíu là gần full luôn`], fixedBadge: `${p2Good}/${totalQ}` },
        { qRef: "", text: `sáng nào t cx làm 1 đề lẻ p2 cho tỉnh ngủ, nay sai 4 câu đỡ hơn tuần trc sai cả chục câu r :))`, replies: [], fixedBadge: `${p2Good}/${totalQ}` },
        { qRef: `Câu ${qC}`, text: `ủa câu ${qC} sao k chọn đc đáp án có Yes z mn, câu hỏi Yes/No mà`, replies: [`nghe kĩ vế sau á b, nó cố tình cho Yes ở đầu để dụ thôi chứ nghĩa đằng sau lạc quẻ hoàn toàn`], showBadge: 0.35 },
        { qRef: "", text: `đề này giọng đọc rõ nè, k bị dính âm nhiều như mấy đề khó`, replies: [], showBadge: 0.4 },
        { qRef: "", text: `làm xong mở transcript ra mới thấy toàn từ dễ mà lúc nghe cứ bị trôi tuột qua tai chán ghê :(`, replies: [`bình thường á b ơi, do mình chưa quen nối âm thôi, nghe lại 2-3 lần là nhớ mặt chữ à`], showBadge: 0.35 }
      ];
    }
    if (fp === 3 || fp === 4) {
      const pctGood = Math.max(1, Math.round(totalQ * 0.8));
      return [
        { qRef: `Câu ${qA}`, text: `đoạn câu ${qA} nói nhanh vãi, vừa đọc xong câu hỏi đã nghe vèo qua mất đáp án rùi 😭`, replies: [`p${fp} bắt buộc phải đọc câu hỏi trc lúc nó đọc số câu á b, k là đuổi theo k kịp đâu`], showBadge: 0.45 },
        { qRef: `Câu ${qB}`, text: `mấy câu "what does the speaker mean when..." đúng khắc tinh cuộc đời tui, câu ${qB} dịch ra vẫn thấy lấn cấn`, replies: [`câu hàm ý phải nghe cả câu trc vs câu sau câu trích dẫn mới hiểu ngữ cảnh nha b`], showBadge: 0.4 },
        { qRef: "", text: `giọng ông người Anh trong bài này sang xịn nma nuốt âm nhiều quá t nghe hụt mấy chỗ =)))`, replies: [`chuẩn luôn, nghe giọng Mỹ quen qua giọng Anh vs Úc là tụt 3-4 câu liền`], showBadge: 0.45 },
        { qRef: `Câu ${qC}`, text: `câu kết hợp bảng biểu ở câu ${qC} nhớ đổi thông tin trong đầu nha mn, nó hay nói cột bên trái mà đáp án lại hỏi cột bên phải á`, replies: [`cảm ơn b nha, vừa bị dính đúng bẫy đó luôn hic`], showBadge: 0.55 },
        { qRef: "", text: `cày đề lẻ p${fp} v đỡ ngợp hơn làm full 100 câu nghe liền 1 mạch, nay lên đc ${pctGood}/${totalQ} rùi hehe 🔥`, replies: [], fixedBadge: `${pctGood}/${totalQ}` },
        { qRef: "", text: `có ai bị kiểu nghe hiểu cả đoạn mà tới lúc nhìn 4 đáp án vẫn khoanh nhầm vì nó paraphrase từ đồng nghĩa k 💀`, replies: [`tui nè =)) cứ học dần mấy cặp paraphrase quen của ets là đỡ hẳn á`], showBadge: 0.35 }
      ];
    }
    if (fp === 5) {
      const p5Good = Math.max(1, totalQ - 4);
      return [
        { qRef: `Câu ${qA}`, text: `câu ${qA} bẫy từ vựng gắt vãi, 4 từ nghĩa na ná nhau ngồi đơ 1 phút vẫn chọn sai 😭`, replies: [`câu đó đi theo cụm cố định (collocation) á b ơi, nhớ học nguyên cụm chứ dịch từng từ dễ nhầm lắm`], showBadge: 0.45 },
        { qRef: `Câu ${qB}`, text: `ủa câu ${qB} tại sao lại dùng adv mà k phải adj z mn??`, replies: [`chỗ trống bổ nghĩa cho phân từ V-ed đứng ngay sau nó nên phải dùng trạng từ (adv) á b nha`], showBadge: 0.35 },
        { qRef: "", text: `làm ${totalQ} câu p5 mất 11p đúng ${p5Good}/${totalQ}, sai toàn mấy câu vocab khó mức C1 thui, ngữ pháp thì ổn áp rùi`, replies: [`tốc độ đó mà ${p5Good}/${totalQ} là quá xịn rùi ô ơi, đi thi dư giờ làm p7 luôn`], fixedBadge: `${p5Good}/${totalQ}` },
        { qRef: "", text: `đề này nhìu câu liên từ vs giới từ ghê, lúc vội cứ hay quên sau giới từ là N/V-ing còn liên từ là S+V =))`, replies: [], showBadge: 0.45 },
        { qRef: `Câu ${qC}`, text: `câu ${qC} t chọn theo cảm tính ai dè trúng thật, mở giải ra mới hiểu cấu trúc rút gọn mệnh đề quan hệ 😂`, replies: [], showBadge: 0.4 },
        { qRef: "", text: `mấy ní làm ${totalQ} câu p5 thường mất bnhiu phút v, t làm toàn 16-17p sợ đi thi k kịp p7 quá :(`, replies: [`cố ép xuống tầm 10-12p nha b, câu nào từ loại nhìn 5 giây chọn luôn để dành tgian cho câu từ vựng`], showBadge: 0.35 },
        { qRef: "", text: `sai ngu 2 câu hòa hợp chủ ngữ số ít số nhiều, đọc ẩu quá trời ẩu luôn á`, replies: [], showBadge: 0.5 }
      ];
    }
    if (fp === 6) {
      const p6Good = Math.max(1, totalQ - 3);
      return [
        { qRef: `Câu ${qA}`, text: `p6 tui sợ nhất mấy câu điền cả câu vô đoạn văn, câu ${qA} đọc đi đọc lại vẫn phân vân B vs D =((`, replies: [`b soi đại từ thay thế ở câu ngay sau chỗ trống á, kiểu "This policy" hay "They" là lộ ngay đáp án luôn`], showBadge: 0.45 },
        { qRef: "", text: `${totalQ} câu p6 làm trong 8p đúng ${p6Good}/${totalQ}, sai đúng 3 câu từ vựng theo ngữ cảnh hmu`, replies: [`tốc độ đó chuẩn bài thi thật luôn r b ơi`], fixedBadge: `${p6Good}/${totalQ}` },
        { qRef: `Câu ${qB}`, text: `câu ${qB} bẫy thì động từ kìa mn, k đọc câu đầu đoạn văn là k thấy mốc thời gian quá khứ đâu`, replies: [`đúng r p6 khác p5 ở chỗ phải nhìn cả đoạn chứ nhìn 1 câu là dễ dính bẫy thì lắm`], showBadge: 0.5 },
        { qRef: "", text: `đoạn email thứ 3 từ vựng hơi chuyên ngành xíu nma đoán theo ngữ cảnh vẫn chọn đc nha mn`, replies: [], showBadge: 0.35 },
        { qRef: "", text: `cày p6 v thích ghê, vừa ôn ngữ pháp vừa luyện đọc nhanh bổ trợ cho p7 luôn 👍`, replies: [], showBadge: 0.4 }
      ];
    }
    // Part 7
    return [
      { qRef: `Câu ${qA}`, text: `p7 đoạn này dài vcl đọc muốn lòi mắt luôn á mn 💀 nhất là câu ${qA} phải dò thông tin ở tận 2 đoạn mới ra`, replies: [`đoạn kép đoạn ba toàn kiểu ghép dữ kiện v á b, đọc câu hỏi trc r dò tên riêng/ngày tháng cho lẹ`], showBadge: 0.5 },
      { qRef: `Câu ${qB}`, text: `câu ${qB} hỏi từ đồng nghĩa closest in meaning mà k đọc kĩ câu trong bài là chọn nghĩa gốc sai liền luôn á`, replies: [`chuẩn á, ets hay chơi mấy từ quen mà mang nghĩa thứ 2 thứ 3 lắm`], showBadge: 0.45 },
      { qRef: "", text: `lần đầu làm hết p7 k phải lụi câu nào mừng rớt nước mắt huhu 😭😭`, replies: [`giỏi v b ơii, t vẫn bị thiếu tầm 5-6p cuối phải khoanh bừa`], showBadge: 0.65 },
      { qRef: `Câu ${qC}`, text: `mấy câu điền câu vào vị trí [1] [2] [3] [4] như câu ${qC} đúng mất thời gian nhất luôn, tui hay để cuối mới làm`, replies: [`me too, câu nào khó quá gắn cờ bỏ qua làm câu dễ ăn điểm trc cho đỡ phí giờ`], showBadge: 0.4 },
      { qRef: "", text: `câu NOT / TRUE đề này lừa ác nha mn, đọc vội quên chữ NOT phát mất điểm oan luôn =)))`, replies: [], showBadge: 0.35 },
      { qRef: "", text: `từ vựng trong bài toàn chủ đề đơn hàng, hóa đơn vs tuyển dụng khá sát đề thi thật á, làm kỹ phần chữa bài là lên tay rõ`, replies: [], showBadge: 0.5 }
    ];
  };

  if (ttype === "section") return sectionListeningPool();
  return (ttype === "full" || ttype === "mini") ? fullMiniPool() : singlePartPool();
}

function generateSeedCommentsForTest(slug, meta = {}) {
  const cfg = getCloudConfig();
  if (!cfg.seedCommunityData) return [];

  const seed = hashStr(`cmt_v29_2_real:${slug}`);
  const rnd = seededRand(seed);
  const ranges = getQuestionRanges(meta);
  const pool = buildAuthenticPool(meta, ranges, rnd);

  // Shuffle pool deterministically for this slug so every test has unique ordering & selection
  const shuffled = pool.slice();
  for (let i = shuffled.length - 1; i > 0; i--) {
    const j = Math.floor(rnd() * (i + 1));
    [shuffled[i], shuffled[j]] = [shuffled[j], shuffled[i]];
  }

  // Realistic comment volume: popular full tests have 7–10 comments; part/mini tests have 4–7
  const isPopular = meta.testType === "full" || Number(meta.attemptCount || 0) > 10000;
  const targetLen = isPopular
    ? Math.min(shuffled.length, 6 + Math.floor(rnd() * 5))
    : Math.min(shuffled.length, 4 + Math.floor(rnd() * 4));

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

  // Pick unique profiles
  const usedIdx = new Set();
  const pickProf = () => {
    let idx = Math.floor(rnd() * REALISTIC_NAMES.length);
    let guard = 0;
    while (usedIdx.has(idx) && guard < 40) {
      idx = (idx + 1) % REALISTIC_NAMES.length;
      guard++;
    }
    usedIdx.add(idx);
    return REALISTIC_NAMES[idx];
  };

  // Natural non-uniform ascending time slots (some tests newer, some older)
  const baseTimeOffset = (seed % 4); // 0..3 shifts oldest/newest start
  const chosenTimeIndices = [];
  let cursor = baseTimeOffset;
  for (let i = 0; i < targetLen; i++) {
    chosenTimeIndices.push(Math.min(TIME_LABELS_RECENT.length - 1, cursor));
    cursor += 1 + Math.floor(rnd() * 2.4);
  }

  const now = Date.now();
  const out = [];
  for (let i = 0; i < targetLen; i++) {
    const item = shuffled[i];
    const prof = pickProf();
    const cmtId = `seed2_${slug}_${i}`;
    const tSlot = TIME_LABELS_RECENT[chosenTimeIndices[i]] || TIME_LABELS_RECENT[TIME_LABELS_RECENT.length - 1];
    const createdAt = now - Math.round(tSlot.hours * 3600 * 1000);

    // Realistic like distribution (many have 0–4, a few helpful ones have 8–26)
    const rLike = rnd();
    const likes = rLike < 0.22 ? 0 : (rLike < 0.65 ? 1 + Math.floor(rnd() * 6) : 7 + Math.floor(rnd() * 21));

    const replies = [];
    const replyTemplates = Array.isArray(item.replies) ? item.replies : [];
    const replyCount = replyTemplates.length
      ? (rnd() < 0.55 ? 1 : (replyTemplates.length > 1 && rnd() < 0.45 ? 2 : 0))
      : 0;
    for (let r = 0; r < replyCount; r++) {
      const rpProf = pickProf();
      const rpHours = Math.max(0.05, tSlot.hours * (0.25 + rnd() * 0.5));
      const rpCreatedAt = now - Math.round(rpHours * 3600 * 1000);
      replies.push({
        id: `${cmtId}_r${r + 1}`,
        userId: `seed_u_${rpProf.name}`,
        userName: rpProf.name,
        avatar: makeSvgAvatar(rpProf.name, rpProf.pal),
        content: replyTemplates[r],
        timeLabel: formatTimeAgo(rpCreatedAt),
        createdAt: rpCreatedAt,
        likes: rnd() < 0.35 ? 0 : 1 + Math.floor(rnd() * 7),
        isSeed: true
      });
    }

    // Natural reaction icon hint based on content tone
    const defaultEmoji = /😭|💀|🫠|hmu|hic|toang|=\(\(|:\(/i.test(item.text)
      ? "😭"
      : (/=+\)|😂|ảo ma|lừa|cay/i.test(item.text) ? "😂" : (/🎉|🔥|vía|đỉnh|lên/i.test(item.text) ? "🔥" : "👍"));

    out.push({
      id: cmtId,
      userId: `seed_u_${prof.name}`,
      userName: prof.name,
      avatar: makeSvgAvatar(prof.name, prof.pal),
      scoreBadge: item.fixedBadge !== undefined
        ? item.fixedBadge
        : (rnd() < (item.showBadge ?? 0.45) ? makeScoreBadge() : ""),
      qRef: item.qRef || "",
      content: item.text,
      timeLabel: tSlot.label,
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

export function getCommentCountForTest(slug, meta = {}) {
  const seedLen = generateSeedCommentsForTest(slug, meta).length;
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
  let visibleLimit = 5;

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
    const activeToday = 18 + (hashStr(slug) % 67);

    mountEl.innerHTML = `
      <section class="v21-card v29-comments-card" id="v29-test-comments" aria-label="Bình luận &amp; Thảo luận đề thi">
        <div class="v29-cmt-head">
          <div>
            <h2 class="v21-section-title" style="margin:0;">
              Bình luận &amp; Hỏi đáp đề thi
              <span class="v29-cmt-count-pill tabular-nums">${totalCount}</span>
            </h2>
            <p class="v21-section-sub" style="margin:4px 0 0;">
              🔥 ${activeToday} bạn đang luyện <strong>${esc(meta.title || slug)}</strong> hôm nay · Hỏi đáp câu khó &amp; chia sẻ điểm số.
            </p>
          </div>
          <div class="v29-cmt-controls">
            <button type="button" class="v21-filter-pill ${sortBy === "newest" ? "is-active" : ""}" data-cmt-sort="newest">Mới nhất</button>
            <button type="button" class="v21-filter-pill ${sortBy === "popular" ? "is-active" : ""}" data-cmt-sort="popular">Nhiều tương tác</button>
            <button type="button" class="v21-filter-pill ${onlyQRef ? "is-active" : ""}" id="v29-cmt-filter-qref">Hỏi đáp #Câu</button>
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
                  Đăng nhập Facebook để hiện tên &amp; avatar thật →
                </button>
              `}
              <input type="text" id="v29-cmt-qref-inp" class="v29-qref-input" maxlength="16" placeholder="#Câu (vd: Câu 112)" aria-label="Gắn số câu hỏi" />
            </div>
            <textarea id="v29-cmt-textarea" class="v21-input v29-cmt-ta" rows="2" maxlength="600" placeholder="Hỏi câu nào khó, chia sẻ điểm LC/RC hoặc bàn đáp án cùng mn..." required></textarea>
            <div class="v29-cmt-composer-foot">
              <span style="font-size:0.82rem; color:var(--text-muted);">Gắn <code>#Câu X</code> nếu bạn đang hỏi đáp 1 câu cụ thể.</span>
              <button type="submit" class="cham-btn cham-btn-primary">Gửi bình luận</button>
            </div>
          </div>
        </form>

        <!-- Comment List -->
        <div class="v29-cmt-list">
          ${shown.length === 0 ? `
            <div class="v21-empty-hint">Chưa có bình luận nào khớp bộ lọc.</div>
          ` : shown.map((c) => {
            const myReact = reactsMap[c.id] || "";
            const totalReacts = (c.likes || 0) + (myReact ? 1 : 0);
            const activeEmoji = myReact || c.topEmoji || "👍";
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
                              <div class="v29-cmt-meta">
                                <strong class="v29-cmt-name">${esc(rp.userName)}</strong>
                                <span class="v29-cmt-time">${esc(rp.timeLabel || formatTimeAgo(rp.createdAt))}</span>
                              </div>
                              <p class="v29-cmt-text">${esc(rp.content)}</p>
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
          <div style="margin-top:16px; text-align:center;">
            <button type="button" class="cham-btn" id="v29-cmt-load-more">
              Xem thêm ${all.length - shown.length} bình luận nữa ↓
            </button>
          </div>
        ` : ""}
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

    mountEl.querySelector("#v29-cmt-load-more")?.addEventListener("click", () => {
      visibleLimit += 8;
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
