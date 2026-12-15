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

/* 拖拉式 Gallery：照片排成一列，用滑鼠拖曳、觸控滑動或左右按鈕瀏覽 */
let currentCategory = "全部";
let dragged = false;          // 剛剛是不是在拖曳（拖曳結束時不要打開燈箱）

function makeItem(p, i) {
  const item = document.createElement("figure");
  item.className = "gallery-item protected-wrap";
  const cap = captionHTML(p);   // 有地點或設備才顯示說明列
  item.innerHTML = `<img src="${p.src}" alt="${p.place || "攝影作品"}" class="protected">` +
    (cap ? `<figcaption>${cap}</figcaption>` : "");
  item.querySelector("img").onerror = () => {   // 找不到照片就自動隱藏，並在主控台提示
    console.warn("找不到照片：", p.src);
    item.remove();
    if (!gallery.querySelector(".gallery-item")) showEmpty();
  };
  item.addEventListener("click", () => { if (!dragged) openLightbox(i); });
  return item;
}

function showEmpty() {
  gallery.innerHTML = '<p class="gallery-empty">照片準備中，敬請期待。</p>';
}

function renderGallery(category) {
  currentCategory = category;
  visible = category === "全部" ? PHOTOS : PHOTOS.filter(p => p.category === category);
  gallery.innerHTML = "";
  visible.forEach((p, i) => gallery.appendChild(makeItem(p, i)));
  if (!visible.length) showEmpty();
  gallery.scrollLeft = 0;
  updateArrows();
}

/* --- 滑鼠拖曳（含放開後的慣性滑動）；手機用原生的手指滑動 --- */
let isDown = false, startX = 0, startScroll = 0, lastX = 0, lastT = 0, velocity = 0, momentumId = null;

gallery.addEventListener("pointerdown", e => {
  if (e.pointerType !== "mouse" || e.button !== 0) return;
  isDown = true; dragged = false;
  startX = lastX = e.clientX; startScroll = gallery.scrollLeft;
  lastT = performance.now(); velocity = 0;
  cancelAnimationFrame(momentumId);
});
window.addEventListener("pointermove", e => {
  if (!isDown) return;
  const dx = e.clientX - startX;
  if (Math.abs(dx) > 5 && !dragged) { dragged = true; gallery.classList.add("dragging"); }
  if (!dragged) return;
  gallery.scrollLeft = startScroll - dx;
  const now = performance.now();
  velocity = (e.clientX - lastX) / Math.max(1, now - lastT);   // px / ms
  lastX = e.clientX; lastT = now;
});
window.addEventListener("pointerup", () => {
  if (!isDown) return;
  isDown = false;
  gallery.classList.remove("dragging");
  if (dragged) {
    let v = velocity * 16;   // 換成每一格畫面要移動的距離
    const step = () => {
      if (Math.abs(v) < 0.5) return;
      gallery.scrollLeft -= v;
      v *= 0.94;             // 摩擦力：越小停得越快
      momentumId = requestAnimationFrame(step);
    };
    step();
    setTimeout(() => { dragged = false; }, 0);   // 讓這次的 click 先被忽略
  }
});
// 不要讓瀏覽器把拖曳當成選取文字或拖曳圖片
gallery.addEventListener("dragstart", e => e.preventDefault());

/* --- 滑鼠滾輪上下滾動時，改成左右移動 --- */
gallery.addEventListener("wheel", e => {
  if (Math.abs(e.deltaY) <= Math.abs(e.deltaX)) return;   // 觸控板本來就在左右滑，不處理
  const max = gallery.scrollWidth - gallery.clientWidth;
  const atStart = gallery.scrollLeft <= 0 && e.deltaY < 0;
  const atEnd = gallery.scrollLeft >= max - 1 && e.deltaY > 0;
  if (atStart || atEnd) return;   // 到頭或到尾時讓頁面正常往下捲
  e.preventDefault();
  gallery.scrollLeft += e.deltaY;
}, { passive: false });

/* --- 左右按鈕 --- */
const prevBtn = document.getElementById("gallery-prev");
const nextBtn = document.getElementById("gallery-next");
function updateArrows() {
  const max = gallery.scrollWidth - gallery.clientWidth;
  prevBtn.disabled = gallery.scrollLeft <= 2;
  nextBtn.disabled = gallery.scrollLeft >= max - 2;
}
prevBtn.addEventListener("click", () => gallery.scrollBy({ left: -gallery.clientWidth * 0.8, behavior: "smooth" }));
nextBtn.addEventListener("click", () => gallery.scrollBy({ left: gallery.clientWidth * 0.8, behavior: "smooth" }));
gallery.addEventListener("scroll", updateArrows, { passive: true });
window.addEventListener("resize", updateArrows);
gallery.addEventListener("load", updateArrows, true);   // 照片載入後寬度會變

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
  test.onerror = () => console.warn("找不到首頁人像：images/avatar.jpg");
  test.src = "images/avatar.jpg";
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
