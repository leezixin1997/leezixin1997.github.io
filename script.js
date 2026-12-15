/* 照片清單在 photos.js（用 gen_photos.py 自動產生）。
   index.html 沒有載入 photos.js 的話，這裡會自動補載入。 */
let PHOTOS = [];

/* 相機 icon */
const CAMERA_ICON = `<svg class="icon" viewBox="0 0 24 24" width="14" height="14" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M23 19a2 2 0 0 1-2 2H3a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h4l2-3h6l2 3h4a2 2 0 0 1 2 2z"/><circle cx="12" cy="13" r="4"/></svg>`;

/* 照片說明（地點、設備），兩個都沒填就回傳空字串 */
function captionHTML(p) {
  const parts = [];
  if (p.place) parts.push(`<span class="cap-place">${p.place}</span>`);
  if (p.device) parts.push(`<span class="cap-device">${CAMERA_ICON}${p.device}</span>`);
  return parts.join("");
}

/* ===== 頁尾年份 ===== */
document.getElementById("year").textContent = new Date().getFullYear();

/* ===== 深色模式 ===== */
const themeBtn = document.getElementById("theme-toggle");
function setTheme(theme) {
  document.documentElement.setAttribute("data-theme", theme);
  themeBtn.textContent = theme === "dark" ? "☀️" : "🌙";
  try { localStorage.setItem("theme", theme); } catch (e) {}
}
let savedTheme = null;
try { savedTheme = localStorage.getItem("theme"); } catch (e) {}
setTheme(savedTheme || (matchMedia("(prefers-color-scheme: dark)").matches ? "dark" : "light"));
themeBtn.addEventListener("click", () =>
  setTheme(document.documentElement.getAttribute("data-theme") === "dark" ? "light" : "dark")
);

/* ===== 手機選單 ===== */
const menuBtn = document.querySelector(".menu-toggle");
const navLinks = document.querySelector(".nav-links");
menuBtn.addEventListener("click", () => navLinks.classList.toggle("open"));
navLinks.querySelectorAll("a").forEach(a => a.addEventListener("click", () => navLinks.classList.remove("open")));

/* ===== 攝影 Gallery ===== */
const gallery = document.getElementById("gallery");
const filterBox = document.getElementById("gallery-filters");
let visible = [];   // 目前篩選後顯示的照片（燈箱左右切換用）

/* 瀑布流 Gallery
   - 預覽用縮圖（images/photography/thumbs/，gen_photos.py 產生），點開放大才載入完整照片
   - 依 photos.js 裡的 ratio（高/寬）先排好位置，照片載入後淡入，不用等全部載完
   - 照片「由左往右」依序放進目前最短的那一欄 */
let currentCategory = "全部";
let currentCols = 0;

const thumbOf = p => p.src.replace("images/photography/", "images/photography/thumbs/");

function columnCount() {
  const w = gallery.clientWidth;
  return w >= 820 ? 3 : w >= 520 ? 2 : 1;   // 想要 4 欄可以加一個條件
}

function makeItem(p, i) {
  const item = document.createElement("figure");
  item.className = "gallery-item protected-wrap";
  if (p.ratio) item.style.aspectRatio = `1 / ${p.ratio}`;   // 先留好位置，載入時版面不跳動
  const cap = captionHTML(p);   // 有地點或設備才顯示說明列
  item.innerHTML = `<img src="${thumbOf(p)}" alt="${p.place || "攝影作品"}" class="protected" loading="lazy" decoding="async">` +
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
  gallery.innerHTML = '<p class="gallery-empty">照片準備中，敬請期待。</p>';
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
  visible = category === "全部" ? PHOTOS : PHOTOS.filter(p => p.category === category);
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
  const categories = usedCategories.length ? ["全部", ...usedCategories] : [];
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
  renderGallery("全部");
}

if (typeof photos !== "undefined") {
  initGallery();
} else {
  // index.html 沒有 <script src="photos.js">：自動載入
  const tag = document.createElement("script");
  tag.src = "photos.js?v=" + Date.now();   // 加時間參數，避免讀到瀏覽器快取的舊清單
  tag.onload = initGallery;
  tag.onerror = () => { console.warn("找不到 photos.js"); initGallery(); };
  document.head.appendChild(tag);
}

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
  lbImg.alt = p.place || "攝影作品";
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

/* ===== 照片保護：停用右鍵另存、拖曳、長按 ===== */
document.addEventListener("contextmenu", e => {
  if (e.target.closest(".protected-wrap, .protected, .hero")) e.preventDefault();
});
document.addEventListener("dragstart", e => {
  if (e.target.tagName === "IMG") e.preventDefault();
});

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
  test.onerror = () => console.warn("找不到首頁人像：images/avatar.JPG");
  test.src = "images/avatar.JPG";
})();

/* ===== 無人機跟著滑鼠飛（整個網站） =====
   - 跟在游標右上方，帶一點延遲並朝飛行方向傾斜
   - 滑鼠還沒動或移出視窗時：在原地盤旋
   - 放大照片（燈箱）時隱藏
   - 手機／平板（沒有滑鼠）或開啟「減少動態效果」時：維持首頁的自動巡航 */
(() => {
  const drone = document.querySelector(".drone-track");
  const lightbox = document.getElementById("lightbox");
  const hasMouse = matchMedia("(hover: hover) and (pointer: fine)").matches;
  const reduceMotion = matchMedia("(prefers-reduced-motion: reduce)").matches;
  if (!drone || !hasMouse || reduceMotion) return;

  const FOLLOW_SPEED = 0.16;   // 跟隨速度：越大跟得越緊（0.05 ~ 0.3）
  const MAX_TILT = 16;         // 最大傾斜角度
  const OFFSET_X = 18;         // 停在游標右邊多少 px
  const OFFSET_Y = 8;          // 停在游標上方多少 px

  // 先記下無人機在首頁的位置，再把它移到 body 底下，改成固定在畫面上
  const start = drone.getBoundingClientRect();
  document.body.appendChild(drone);
  drone.classList.add("js-driven");

  let mouse = null;
  let x = start.left, y = start.top, tilt = 0;

  window.addEventListener("pointermove", e => {
    if (e.pointerType === "mouse") mouse = { x: e.clientX, y: e.clientY };
  }, { passive: true });

  function frame() {
    const w = drone.offsetWidth, h = drone.offsetHeight;
    drone.classList.toggle("hidden", lightbox.classList.contains("open"));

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
