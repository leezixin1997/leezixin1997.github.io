/* 網站根目錄（script.js 所在的資料夾），讓 blog/、en/ 底下的頁面也能找到 posts.js 和圖片 */
const SITE_BASE = new URL(".", document.currentScript ? document.currentScript.src : location.href);
const siteURL = path => new URL(path, SITE_BASE).href;

/* ===== 語言：<html lang="en"> 的頁面是英文版（放在 en/ 資料夾） ===== */
const LANG = (document.documentElement.lang || "").toLowerCase().startsWith("en") ? "en" : "zh";
const T = {
  zh: {
    photo: "攝影作品", photosSoon: "照片準備中，敬請期待。", postsSoon: "文章準備中，敬請期待。",
    blog: "學術BLOG", blogIntro: "用衛星影像與大地測量觀察災害與地表變動的紀錄與分享。", allPosts: "看全部文章 →",
    prev: "← 上一篇", next: "下一篇 →", langBtn: "EN", langTitle: "Switch to English",
  },
  en: {
    photo: "Photograph", photosSoon: "Photos coming soon.", postsSoon: "Posts coming soon.",
    blog: "Research Blog", blogIntro: "Notes on observing natural hazards and surface changes with satellite imagery and geodesy.", allPosts: "All posts →",
    prev: "← Previous", next: "Next →", langBtn: "中文", langTitle: "切換到中文",
  },
}[LANG];
// 依語言決定頁面路徑：英文頁在 en/ 底下
const langPath = path => (LANG === "en" ? "en/" : "") + path;

/* 照片清單在 photos.js（用 gen_photos.py 自動產生）。
   index.html 沒有載入 photos.js 的話，這裡會自動補載入。 */
let PHOTOS = [];

/* 相機 icon */
const CAMERA_ICON = `<svg class="icon" viewBox="0 0 24 24" width="14" height="14" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M23 19a2 2 0 0 1-2 2H3a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h4l2-3h6l2 3h4a2 2 0 0 1 2 2z"/><circle cx="12" cy="13" r="4"/></svg>`;

/* 照片說明（地點、設備），兩個都沒填就回傳空字串 */
function captionHTML(p) {
  const parts = [];
  const place = (LANG === "en" && p.place_en) || p.place;
  if (place) parts.push(`<span class="cap-place">${place}</span>`);
  if (p.device) parts.push(`<span class="cap-device">${CAMERA_ICON}${p.device}</span>`);
  return parts.join("");
}

/* ===== 頁尾年份 ===== */
const yearEl = document.getElementById("year");
if (yearEl) yearEl.textContent = new Date().getFullYear();

/* ===== 深色模式 ===== */
const themeBtn = document.getElementById("theme-toggle");
function setTheme(theme) {
  document.documentElement.setAttribute("data-theme", theme);
  if (themeBtn) themeBtn.textContent = theme === "dark" ? "☀️" : "🌙";
  try { localStorage.setItem("theme", theme); } catch (e) {}
}
let savedTheme = null;
try { savedTheme = localStorage.getItem("theme"); } catch (e) {}
setTheme(savedTheme || (matchMedia("(prefers-color-scheme: dark)").matches ? "dark" : "light"));
if (themeBtn) themeBtn.addEventListener("click", () =>
  setTheme(document.documentElement.getAttribute("data-theme") === "dark" ? "light" : "dark")
);

/* ===== 手機選單 ===== */
const menuBtn = document.querySelector(".menu-toggle");
const navLinks = document.querySelector(".nav-links");

// 導覽列沒有「學術BLOG」連結就自動補上（放在「聯絡」前面）
if (navLinks && !navLinks.querySelector('a[href$="blog.html"]')) {
  const li = document.createElement("li");
  li.innerHTML = `<a href="${siteURL(langPath("blog.html"))}">${LANG === "en" ? "Blog" : T.blog}</a>`;
  const contact = navLinks.querySelector('a[href$="#contact"]');
  navLinks.insertBefore(li, contact ? contact.parentElement : navLinks.lastElementChild);
}

// ===== 中／英切換按鈕：連到另一個語言的同一頁、同一段落 =====
if (navLinks && !navLinks.querySelector(".lang-toggle")) {
  let rel = location.pathname.startsWith(SITE_BASE.pathname)
    ? decodeURIComponent(location.pathname.slice(SITE_BASE.pathname.length)) : "index.html";
  if (rel === "" || rel === "en/") rel += "index.html";
  const target = LANG === "en" ? rel.replace(/^en\//, "") : "en/" + rel;
  const li = document.createElement("li");
  li.innerHTML = `<a class="lang-toggle" href="${siteURL(target)}${location.hash}" title="${T.langTitle}" lang="${LANG === "en" ? "zh-Hant" : "en"}">${T.langBtn}</a>`;
  // 換頁時帶上目前看到的段落（#about 等）
  li.querySelector("a").addEventListener("click", e => { e.currentTarget.href = siteURL(target) + location.hash; });
  const themeLi = navLinks.querySelector("#theme-toggle");
  navLinks.insertBefore(li, themeLi ? themeLi.parentElement : null);
}

if (menuBtn && navLinks) {
  menuBtn.addEventListener("click", () => navLinks.classList.toggle("open"));
  navLinks.querySelectorAll("a").forEach(a => a.addEventListener("click", () => navLinks.classList.remove("open")));
}

/* ===== 攝影 Gallery（只在有 #gallery 的頁面執行） ===== */
const gallery = document.getElementById("gallery");
const filterBox = document.getElementById("gallery-filters");
let visible = [];   // 燈箱目前可以左右切換的照片
if (gallery) {

/* 瀑布流 Gallery
   - 預覽用縮圖（images/photography/thumbs/，gen_photos.py 產生），點開放大才載入完整照片
   - 依 photos.js 裡的 ratio（高/寬）先排好位置，照片載入後淡入，不用等全部載完
   - 照片「由左往右」依序放進目前最短的那一欄 */
const ALL = LANG === "en" ? "All" : "全部";
let currentCategory = ALL;
let currentCols = 0;

const thumbOf = p => p.src.replace("images/photography/", "images/photography/thumbs/");   // p.src 已是完整網址

function columnCount() {
  const w = gallery.clientWidth;
  return w >= 820 ? 3 : w >= 520 ? 2 : 1;   // 想要 4 欄可以加一個條件
}

function makeItem(p, i) {
  const item = document.createElement("figure");
  item.className = "gallery-item protected-wrap";
  if (p.ratio) item.style.aspectRatio = `1 / ${p.ratio}`;   // 先留好位置，載入時版面不跳動
  const cap = captionHTML(p);   // 有地點或設備才顯示說明列
  item.innerHTML = `<img src="${thumbOf(p)}" alt="${(LANG === "en" && p.place_en) || p.place || T.photo}" class="protected" loading="lazy" decoding="async">` +
    (cap ? `<figcaption>${cap}</figcaption>` : "");
  const img = item.querySelector("img");
  img.onload = () => img.classList.add("loaded");
  img.onerror = () => {
    if (img.src.includes("/thumbs/")) {        // 沒有縮圖就改用原圖
      img.src = p.src;
    } else {                                    // 原圖也找不到就隱藏
      console.warn("找不到照片：", p.src);
      item.remove();
      if (!gallery.querySelector(".gallery-item")) showEmpty();
    }
  };
  item.addEventListener("click", () => openLightbox(i));
  return item;
}

function showEmpty() {
  gallery.innerHTML = `<p class="gallery-empty">${T.photosSoon}</p>`;
}

function layoutGallery() {
  currentCols = columnCount();
  gallery.innerHTML = "";
  if (!visible.length) { showEmpty(); return; }
  const cols = Array.from({ length: currentCols }, () => {
    const el = document.createElement("div");
    el.className = "gallery-col";
    gallery.appendChild(el);
    return { el, h: 0 };
  });
  visible.forEach((p, i) => {
    const shortest = cols.reduce((a, b) => (b.h < a.h ? b : a));
    shortest.el.appendChild(makeItem(p, i));
    shortest.h += p.ratio || 1;
  });
}

function renderGallery(category) {
  currentCategory = category;
  visible = (category === ALL ? PHOTOS : PHOTOS.filter(p => p.category === category))
    .map(p => ({ ...p, src: siteURL(p.src) }));   // 轉成完整網址，en/ 底下的頁面也找得到照片
  layoutGallery();
}

// 視窗寬度改變、欄數跟著變時重新排列
window.addEventListener("resize", () => {
  if (columnCount() !== currentCols) layoutGallery();
});

// 舊版 index.html 留下的拖拉按鈕和提示文字，瀑布流用不到，移除
document.querySelectorAll(".gallery-nav, .gallery-hint").forEach(el => el.remove());

function initGallery() {
  PHOTOS = (typeof photos !== "undefined" && Array.isArray(photos)) ? photos : [];
  if (!PHOTOS.length) console.warn("沒有讀到照片清單：請確認網站資料夾裡有 photos.js（執行 python gen_photos.py 產生）");

  // 只用有填的分類做按鈕；一個分類都沒有就不顯示篩選列
  filterBox.innerHTML = "";
  const usedCategories = [...new Set(PHOTOS.map(p => p.category).filter(Boolean))];
  const categories = usedCategories.length ? [ALL, ...usedCategories] : [];
  categories.forEach((c, i) => {
    const btn = document.createElement("button");
    btn.textContent = c;
    if (i === 0) btn.classList.add("active");
    btn.addEventListener("click", () => {
      filterBox.querySelectorAll("button").forEach(b => b.classList.remove("active"));
      btn.classList.add("active");
      renderGallery(c);
    });
    filterBox.appendChild(btn);
  });
  renderGallery(ALL);
}

if (typeof photos !== "undefined") {
  initGallery();
} else {
  // index.html 沒有 <script src="photos.js">：自動載入
  const tag = document.createElement("script");
  tag.src = siteURL("photos.js") + "?v=" + Date.now();   // 加時間參數，避免讀到瀏覽器快取的舊清單
  tag.onload = initGallery;
  tag.onerror = () => { console.warn("找不到 photos.js"); initGallery(); };
  document.head.appendChild(tag);
}
}   // if (gallery) 結束

/* ===== 燈箱 ===== */
const lb = document.getElementById("lightbox");
const lbImg = document.getElementById("lb-img");
const lbCap = document.getElementById("lb-caption");
let current = 0;

function showPhoto(i) {
  current = (i + visible.length) % visible.length;
  const p = visible[current];
  lbImg.src = p.src;
  // 預先載入前後兩張，切換時比較快
  [current - 1, current + 1].forEach(j => {
    const q = visible[(j + visible.length) % visible.length];
    if (q) new Image().src = q.src;
  });
  lbImg.alt = (LANG === "en" && p.place_en) || p.place || T.photo;
  lbCap.innerHTML = captionHTML(p);
}
function openLightbox(i) {
  showPhoto(i);
  lb.classList.add("open");
  lb.setAttribute("aria-hidden", "false");
  document.body.style.overflow = "hidden";
}
function closeLightbox() {
  lb.classList.remove("open");
  lb.setAttribute("aria-hidden", "true");
  document.body.style.overflow = "";
}
if (lb) {
lb.querySelector(".lb-close").addEventListener("click", closeLightbox);
lb.querySelector(".lb-prev").addEventListener("click", e => { e.stopPropagation(); showPhoto(current - 1); });
lb.querySelector(".lb-next").addEventListener("click", e => { e.stopPropagation(); showPhoto(current + 1); });
lb.addEventListener("click", e => { if (e.target === lb) closeLightbox(); });
document.addEventListener("keydown", e => {
  if (!lb.classList.contains("open")) return;
  if (e.key === "Escape") closeLightbox();
  if (e.key === "ArrowLeft") showPhoto(current - 1);
  if (e.key === "ArrowRight") showPhoto(current + 1);
});
// 手機左右滑動切換
let touchX = null;
lb.addEventListener("touchstart", e => { touchX = e.touches[0].clientX; }, { passive: true });
lb.addEventListener("touchend", e => {
  if (touchX === null) return;
  const dx = e.changedTouches[0].clientX - touchX;
  if (Math.abs(dx) > 50) showPhoto(current + (dx < 0 ? 1 : -1));
  touchX = null;
});

// 文章裡的圖片（class="zoomable"）：點一下用燈箱放大，可左右切換同一頁的圖片
const zoomables = [...document.querySelectorAll("img.zoomable")];
zoomables.forEach((img, i) => {
  img.addEventListener("click", () => {
    visible = zoomables.map(z => ({ src: z.dataset.full || z.src, place: z.alt }));
    openLightbox(i);
  });
});
}   // if (lb) 結束

/* ===== 照片保護：停用右鍵另存、拖曳、長按 ===== */
document.addEventListener("contextmenu", e => {
  if (e.target.closest(".protected-wrap, .protected, .hero, .zoomable, .lightbox")) e.preventDefault();
});
document.addEventListener("dragstart", e => {
  if (e.target.tagName === "IMG") e.preventDefault();
});

/* ===== 學術BLOG：首頁預覽區塊、blog.html 列表、文章上下篇（資料都來自 posts.js） ===== */
(() => {
  const listEl = document.getElementById("post-list");
  const pager = document.querySelector(".post-pager[data-slug]");
  const photoSec = document.getElementById("photography");
  let preview = document.getElementById("blog-preview");

  // 首頁沒有「學術BLOG」區塊就自動補在「攝影」前面
  if (!preview && photoSec) {
    preview = document.createElement("section");
    preview.id = "blog-preview";
    preview.innerHTML = `
      <div class="container">
        <h2>${T.blog}</h2>
        <p class="section-intro">${T.blogIntro}</p>
        <div class="blog-preview-grid" id="blog-preview-grid"></div>
        <div class="blog-preview-more"><a href="${siteURL(langPath("blog.html"))}" class="btn btn-outline">${T.allPosts}</a></div>
      </div>`;
    photoSec.parentNode.insertBefore(preview, photoSec);
  }
  if (!listEl && !pager && !preview) return;

  const PREVIEW_COUNT = 3;   // 首頁顯示幾篇最新文章
  const url = siteURL;
  const postURL = p => url(langPath(`blog/${p.slug}.html`));
  // 英文頁優先用 title_en / excerpt_en / tags_en，沒有就用中文
  const loc = p => LANG === "en"
    ? { ...p, title: p.title_en || p.title, excerpt: p.excerpt_en || p.excerpt, tags: p.tags_en || p.tags }
    : p;
  const esc = t => String(t).replace(/[&<>"]/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));
  const tagsHTML = tags => (tags || []).map(t => `<span>${esc(t)}</span>`).join("");

  function render() {
    const all = (typeof posts !== "undefined" && Array.isArray(posts))
      ? [...posts].sort((a, b) => b.date.localeCompare(a.date)).map(loc) : [];
    if (!all.length) console.warn("沒有讀到文章清單：請確認網站資料夾裡有 posts.js");

    // 首頁預覽：縮圖 + 日期 + 標題
    const grid = preview && preview.querySelector(".blog-preview-grid");
    if (grid) {
      grid.innerHTML = all.slice(0, PREVIEW_COUNT).map(p => `
        <a class="preview-card" href="${postURL(p)}">
          <div class="preview-img protected-wrap">
            <img src="${url(`blog/images/${p.slug}-thumb.jpg`)}" alt="${esc(p.title)}" class="protected" loading="lazy">
          </div>
          <div class="preview-body">
            <time>${esc(p.date)}</time>
            <h3>${esc(p.title)}</h3>
          </div>
        </a>`).join("") || `<p class="gallery-empty">${T.postsSoon}</p>`;
    }

    // blog.html：完整列表（方塊排列）
    if (listEl) {
      listEl.classList.add("post-grid");
      listEl.innerHTML = all.map(p => `
        <a class="preview-card" href="${postURL(p)}">
          <div class="preview-img protected-wrap">
            <img src="${url(`blog/images/${p.slug}-thumb.jpg`)}" alt="${esc(p.title)}" class="protected" loading="lazy">
          </div>
          <div class="preview-body">
            <time>${esc(p.date)}</time>
            <h3>${esc(p.title)}</h3>
            ${p.excerpt ? `<p class="preview-excerpt">${esc(p.excerpt)}</p>` : ""}
          </div>
        </a>`).join("") || `<p class="gallery-empty">${T.postsSoon}</p>`;
    }

    // 文章頁：上一篇（較舊）、下一篇（較新）
    if (pager) {
      const i = all.findIndex(p => p.slug === pager.dataset.slug);
      const older = i >= 0 ? all[i + 1] : null;
      const newer = i > 0 ? all[i - 1] : null;
      pager.innerHTML =
        (older ? `<a href="${postURL(older)}" class="prev"><small>${T.prev}</small>${esc(older.title)}</a>` : "<span></span>") +
        (newer ? `<a href="${postURL(newer)}" class="next"><small>${T.next}</small>${esc(newer.title)}</a>` : "<span></span>");
    }
  }

  if (typeof posts !== "undefined") {
    render();
  } else {
    const tag = document.createElement("script");
    tag.src = url("posts.js") + "?v=" + Date.now();   // 避免讀到快取的舊清單
    tag.onload = render;
    tag.onerror = () => { console.warn("找不到 posts.js"); render(); };
    document.head.appendChild(tag);
  }
})();

/* ===== 首頁背景人像：index.html 少了這個區塊時自動補上 ===== */
(() => {
  const hero = document.querySelector(".hero");
  if (!hero) return;
  hero.querySelectorAll("img.avatar").forEach(img => img.remove());   // 舊版的圓形大頭照
  if (!hero.querySelector(".hero-portrait")) {
    const div = document.createElement("div");
    div.className = "hero-portrait";
    div.setAttribute("aria-hidden", "true");
    hero.prepend(div);
  }
  const test = new Image();
  test.onerror = () => console.warn("找不到首頁人像：images/avatar.jpg");
  test.src = siteURL("images/avatar.jpg");
})();

/* ===== 無人機跟著滑鼠飛（整個網站） =====
   - 跟在游標右上方，帶一點延遲並朝飛行方向傾斜
   - 滑鼠還沒動或移出視窗時：在原地盤旋
   - 放大照片（燈箱）時隱藏
   - 手機／平板（沒有滑鼠）或開啟「減少動態效果」時：維持首頁的自動巡航 */
(() => {
  let drone = document.querySelector(".drone-track");
  const lightbox = document.getElementById("lightbox");
  const hasMouse = matchMedia("(hover: hover) and (pointer: fine)").matches;
  const reduceMotion = matchMedia("(prefers-reduced-motion: reduce)").matches;
  if (!hasMouse || reduceMotion) return;

  // 其他頁面（例如 BLOG）沒有無人機，就自動放一台
  if (!drone) {
    drone = document.createElement("div");
    drone.className = "drone-track";
    drone.setAttribute("aria-hidden", "true");
    drone.innerHTML = `<div class="drone-body"><svg class="drone" viewBox="0 0 160 70" width="130"> <path class="drone-arm" d="M30 28h100" /> <path class="drone-arm thin" d="M30 28v-7M130 28v-7" /> <ellipse class="drone-rotor" cx="30" cy="19" rx="24" ry="3" /> <ellipse class="drone-rotor" cx="130" cy="19" rx="24" ry="3" /> <circle class="drone-hub" cx="30" cy="19" r="3" /> <circle class="drone-hub" cx="130" cy="19" r="3" /> <rect class="drone-shell" x="56" y="20" width="48" height="18" rx="9" /> <circle class="drone-led" cx="98" cy="29" r="2.2" /> <path class="drone-arm thin" d="M66 38l-6 18M94 38l6 18M54 56h12M94 56h12" /> <path class="drone-arm thin" d="M80 38v4" /> <circle class="drone-cam" cx="80" cy="47" r="6" /> <circle class="drone-lens" cx="81.5" cy="47" r="2.6" /> </svg></div>`;
    drone.style.cssText = `position:fixed; left:${innerWidth - 220}px; top:90px;`;
    document.body.appendChild(drone);
  }

  const FOLLOW_SPEED = 0.16;   // 跟隨速度：越大跟得越緊（0.05 ~ 0.3）
  const MAX_TILT = 16;         // 最大傾斜角度
  const OFFSET_X = 18;         // 停在游標右邊多少 px
  const OFFSET_Y = 8;          // 停在游標上方多少 px

  // 先記下無人機在首頁的位置，再把它移到 body 底下，改成固定在畫面上
  const start = drone.getBoundingClientRect();
  document.body.appendChild(drone);
  drone.style.cssText = "";
  drone.classList.add("js-driven");

  let mouse = null;
  let x = start.left, y = start.top, tilt = 0;

  window.addEventListener("pointermove", e => {
    if (e.pointerType === "mouse") mouse = { x: e.clientX, y: e.clientY };
  }, { passive: true });

  function frame() {
    // 進場動畫期間先停在原位，讓過場的無人機能準確降落在這裡
    if (document.body.classList.contains("intro-running")) {
      drone.style.transform = `translate(${x}px, ${y}px)`;
      requestAnimationFrame(frame);
      return;
    }
    const w = drone.offsetWidth, h = drone.offsetHeight;
    drone.classList.toggle("hidden", !!lightbox && lightbox.classList.contains("open"));

    let tx = x, ty = y;                       // 沒有滑鼠位置就停在原地
    if (mouse) {
      tx = mouse.x + OFFSET_X;
      ty = mouse.y - h - OFFSET_Y;
    }
    tx = Math.max(0, Math.min(innerWidth - w, tx));
    ty = Math.max(0, Math.min(innerHeight - h, ty));

    const prevX = x;
    x += (tx - x) * FOLLOW_SPEED;
    y += (ty - y) * FOLLOW_SPEED;
    const targetTilt = Math.max(-MAX_TILT, Math.min(MAX_TILT, (x - prevX) * 0.9));
    tilt += (targetTilt - tilt) * 0.15;

    drone.style.transform = `translate(${x}px, ${y}px) rotate(${tilt}deg)`;
    requestAnimationFrame(frame);
  }
  requestAnimationFrame(frame);
})();

/* ===== 進場動畫（首頁）=====
   黑色背景 → 旋轉的地球 → 周圍出現衛星、無人機、RTK GNSS
   → 地球放大並淡出、背景淡出，衛星飛到首頁原本的位置，無人機變成跟著游標的無人機
   - 每次進入首頁（含重新整理、網址 #home）都播放；點一下或按任意鍵可跳過
   - 開啟「減少動態效果」或網址指定其他段落（#about 等）時不播放 */
(() => {
  const html = document.documentElement;
  const hero = document.querySelector(".hero");
  const realSatTrack = document.querySelector(".sat-track");
  const realSat = realSatTrack && realSatTrack.querySelector(".satellite");
  const realDrone = document.querySelector(".drone-track");
  const done = () => { html.classList.remove("intro-pending"); };
  const reduce = matchMedia("(prefers-reduced-motion: reduce)").matches;
  // 每次進入首頁、重新整理、或網址是 #home 都播放；網址指定其他段落（#about 等）就不播
  const atHome = !location.hash || location.hash === "#home";
  if (!hero || !realSat || !realDrone || reduce || !atHome) { done(); return; }
  // 重新整理時瀏覽器會自動捲回上次的位置，播放動畫時改成從頁面最上方開始
  try { history.scrollRestoration = "manual"; } catch (e) {}
  scrollTo(0, 0);

  const SPIN = 1000, APPEAR = 900, FLY = 950;   // 各階段時間（毫秒）

  // ---- 建立過場畫面 ----
  const overlay = document.createElement("div");
  overlay.className = "intro";
  overlay.setAttribute("aria-hidden", "true");
  overlay.innerHTML = `
    <svg class="intro-globe" viewBox="-72 -72 144 144">
      <defs>
        <radialGradient id="ig-ocean" cx="35%" cy="32%" r="80%"><stop offset="0" stop-color="#3b82f6"/><stop offset="1" stop-color="#1e3a8a"/></radialGradient>
        <radialGradient id="ig-shade" cx="32%" cy="30%" r="85%"><stop offset="0.45" stop-color="#000" stop-opacity="0"/><stop offset="1" stop-color="#000" stop-opacity="0.6"/></radialGradient>
        <clipPath id="ig-clip"><circle r="60"/></clipPath>
      </defs>
      <circle r="66" class="ig-atmo"/>
      <circle r="60" fill="url(#ig-ocean)"/>
      <g clip-path="url(#ig-clip)">
        <g class="ig-land">
          ${[0, 240].map(dx => `<g transform="translate(${dx} 0)">
            <path d="M-46 -32q16-13 32-4q9 10-2 21q-6 15-19 11q-15-7-11-28z"/>
            <path d="M6 4q18-6 27 6q4 17-8 29q-13 6-17-10q-6-13-2-25z"/>
            <path d="M58 -42q31-8 52 6q12 15-6 23q-21 4-31-6q-19-4-15-23z"/>
            <path d="M96 12q15-4 19 8q2 13-10 15q-13-4-9-23z"/>
            <path d="M140 -22q19-2 23 12q-2 19-19 21q-15-10-4-33z"/>
            <path d="M-30 44q30-6 60 0q-10 14-30 16q-20-2-30-16z"/>
          </g>`).join("")}
        </g>
      </g>
      <circle r="60" fill="url(#ig-shade)"/>
    </svg>
    <div class="intro-item intro-sat"></div>
    <div class="intro-item intro-drone"></div>
    <div class="intro-item intro-rtk">
      <svg viewBox="0 0 80 124" width="58">
        <circle class="rtk-pulse" cx="40" cy="24" r="14"/>
        <circle class="rtk-pulse p2" cx="40" cy="24" r="14"/>
        <path class="rtk-line" d="M40 72L14 118M40 72L66 118M40 72V118M8 120h64"/>
        <path class="rtk-line" d="M40 72V36"/>
        <path class="rtk-dome" d="M19 32q21-20 42 0z"/>
        <rect class="rtk-base" x="17" y="31" width="46" height="7" rx="3"/>
        <path class="rtk-line thin" d="M57 31l7-20"/>
        <circle class="rtk-led" cx="30" cy="34.5" r="1.8"/>
      </svg>
    </div>
    <span class="intro-skip">${LANG === "en" ? "Click to skip" : "點一下略過"}</span>`;
  // 衛星、無人機直接複製網頁上的，飛到定位後才能無縫接上
  overlay.querySelector(".intro-sat").appendChild(realSat.cloneNode(true));
  overlay.querySelector(".intro-drone").appendChild(realDrone.querySelector(".drone-body").cloneNode(true));
  document.body.appendChild(overlay);
  document.body.classList.add("intro-running");      // 隱藏真的衛星、無人機，並鎖住捲動
  done();

  // 讓首頁衛星停在畫面左側約 12% 的位置，等一下飛過去（手機、電腦都看得到）
  const satAnims = document.getAnimations().filter(a => a.animationName === "sat-fly");
  const progress = Math.min(0.6, (innerWidth * 0.12 + 180) / (innerWidth + 220));
  satAnims.forEach(a => {
    const dur = a.effect.getTiming().duration || 30000;
    a.currentTime = dur * progress;
    a.pause();
  });
  // 手機上的無人機在首頁巡航：過場期間先暫停，讓降落位置固定
  const patrolAnims = document.getAnimations().filter(a => a.animationName === "drone-patrol");
  patrolAnims.forEach(a => a.pause());

  const sat = overlay.querySelector(".intro-sat");
  const drone = overlay.querySelector(".intro-drone");
  const rtk = overlay.querySelector(".intro-rtk");
  const globe = overlay.querySelector(".intro-globe");

  // 依照首頁上真的衛星、無人機大小設定
  const satRect0 = realSat.getBoundingClientRect();
  sat.querySelector("svg").style.width = satRect0.width + "px";
  const droneW = realDrone.getBoundingClientRect().width || 130;
  drone.querySelector("svg").style.width = droneW + "px";

  // 擺在地球周圍
  const cx = innerWidth / 2, cy = innerHeight / 2;
  const R = Math.min(innerWidth, innerHeight) < 600 ? 105 : 140;
  const place = (el, x, y) => { el.style.left = x - el.offsetWidth / 2 + "px"; el.style.top = y - el.offsetHeight / 2 + "px"; };
  place(sat, cx + R * 0.95, cy - R * 0.75);
  place(drone, cx - R * 1.05, cy - R * 0.55);
  place(rtk, cx + R * 0.8, cy + R * 0.6);

  const anims = [];
  const run = (el, kf, opt) => { const a = el.animate(kf, { fill: "both", ...opt }); anims.push(a); return a; };

  // 1) 地球出現並旋轉
  run(globe, [{ opacity: 0, transform: "scale(.6)" }, { opacity: 1, transform: "scale(1)" }], { duration: 450, easing: "ease-out" });
  // 2) 衛星、無人機、RTK 依序出現
  [sat, drone, rtk].forEach((el, i) =>
    run(el, [{ opacity: 0, transform: "scale(.4)" }, { opacity: 1, transform: "scale(1)" }],
      { duration: 450, delay: SPIN + i * 150, easing: "cubic-bezier(.2,1.4,.4,1)" }));

  // 3) 地球下沉、背景淡出，衛星和無人機飛到首頁上的位置
  const flyStart = SPIN + APPEAR;
  const flyTo = (el, target) => {
    const r = el.getBoundingClientRect();
    const dx = target.left + target.width / 2 - (r.left + r.width / 2);
    const dy = target.top + target.height / 2 - (r.top + r.height / 2);
    return run(el, [{ transform: "translate(0,0) scale(1)" },
                    { transform: `translate(${dx * 0.55}px, ${dy * 0.45 - 40}px) scale(1)`, offset: 0.55 },
                    { transform: `translate(${dx}px, ${dy}px) scale(1)` }],
      { duration: FLY, easing: "ease-in-out", composite: "replace" });
  };
  const timers = [];
  timers.push(setTimeout(() => {
    overlay.classList.add("flying");   // 線條顏色漸漸換回網頁上的配色
    // 地球放大並淡出（GLOBE_SCALE：最後放大的倍數）
    const GLOBE_SCALE = 6;
    run(globe, [{ transform: "scale(1)", opacity: 1 },
                { transform: `scale(${1 + (GLOBE_SCALE - 1) * 0.3})`, opacity: 0.85, offset: 0.4 },
                { transform: `scale(${GLOBE_SCALE})`, opacity: 0 }],
      { duration: FLY, easing: "ease-in" });
    // RTK 稍微往下並淡出
    run(rtk, [{ transform: "translateY(0)", opacity: 1 }, { transform: "translateY(30px)", opacity: 0 }],
      { duration: FLY * 0.6, easing: "ease-in" });
    run(overlay, [{ backgroundColor: "rgba(0,0,0,1)" }, { backgroundColor: "rgba(0,0,0,0)" }], { duration: FLY, easing: "ease-in-out" });
    flyTo(sat, realSat.getBoundingClientRect());
    flyTo(drone, realDrone.getBoundingClientRect());
  }, flyStart));
  timers.push(setTimeout(finish, flyStart + FLY));

  // 4) 交棒：真的衛星、無人機出現，過場畫面移除
  let finished = false;
  function finish() {
    if (finished) return;
    finished = true;
    timers.forEach(clearTimeout);
    document.body.classList.remove("intro-running");
    satAnims.forEach(a => a.play());
    patrolAnims.forEach(a => a.play());
    overlay.style.transition = "opacity .3s";
    overlay.style.opacity = "0";
    setTimeout(() => { anims.forEach(a => a.cancel()); overlay.remove(); }, 320);
  }
  overlay.addEventListener("click", finish);
  addEventListener("keydown", finish, { once: true });
})();

