/* =========================================================
   攝影作品清單（可以用 gen_photos.py 自動產生）
   - src：照片路徑（放在 images/photography/）
   - device：拍攝設備（gen_photos.py 會從 EXIF 自動讀取）
   - place：地點　category：分類（都可留空 ""；有填分類才會出現篩選按鈕）
   ========================================================= */
const photos = [
  { src: "images/photography/photo01.jpg", device: "", place: "", category: "" },
];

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
  item.querySelector("img").onerror = () => item.remove();   // 找不到照片就自動隱藏
  item.addEventListener("click", () => { if (!dragged) openLightbox(i); });
  return item;
}

function renderGallery(category) {
  currentCategory = category;
  visible = category === "全部" ? photos : photos.filter(p => p.category === category);
  gallery.innerHTML = "";
  visible.forEach((p, i) => gallery.appendChild(makeItem(p, i)));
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

// 只用有填的分類做按鈕；一個分類都沒有就不顯示篩選列
const usedCategories = [...new Set(photos.map(p => p.category).filter(Boolean))];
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

/* ===== 無人機跟著滑鼠飛 =====
   - 滑鼠在首頁大標範圍內：飛到游標右上方，帶一點延遲並朝飛行方向傾斜
   - 滑鼠離開：飛回原位繼續巡航
   - 手機／平板（沒有滑鼠）或開啟「減少動態效果」時：維持原本的自動巡航 */
(() => {
  const hero = document.querySelector(".hero");
  const drone = document.querySelector(".drone-track");
  const hasMouse = matchMedia("(hover: hover) and (pointer: fine)").matches;
  const reduceMotion = matchMedia("(prefers-reduced-motion: reduce)").matches;
  if (!hero || !drone || !hasMouse || reduceMotion) return;

  const FOLLOW_SPEED = 0.06;   // 跟隨速度：越大跟得越緊（0.02 ~ 0.2）
  const MAX_TILT = 14;         // 最大傾斜角度

  drone.classList.add("js-driven");
  let mouse = null, x = null, y = null, tilt = 0;

  hero.addEventListener("pointermove", e => {
    if (e.pointerType !== "mouse") return;
    const r = hero.getBoundingClientRect();
    mouse = { x: e.clientX - r.left, y: e.clientY - r.top };
  });
  hero.addEventListener("pointerleave", () => { mouse = null; });

  function frame(t) {
    const W = hero.clientWidth, H = hero.clientHeight;
    const w = drone.offsetWidth, h = drone.offsetHeight;
    let tx, ty;
    if (mouse) {                       // 停在游標右上方，不擋住游標
      tx = mouse.x + 20;
      ty = mouse.y - h - 10;
    } else {                           // 回到原位，左右緩慢巡航
      tx = W * 0.64 - w + Math.sin(t / 2500) * 70;
      ty = H * 0.14;
    }
    tx = Math.max(0, Math.min(W - w, tx));
    ty = Math.max(0, Math.min(H - h, ty));
    if (x === null) { x = tx; y = ty; }

    const prevX = x;
    x += (tx - x) * FOLLOW_SPEED;
    y += (ty - y) * FOLLOW_SPEED;
    const targetTilt = Math.max(-MAX_TILT, Math.min(MAX_TILT, (x - prevX) * 1.5));
    tilt += (targetTilt - tilt) * 0.1;

    drone.style.transform = `translate(${x}px, ${y}px) rotate(${tilt}deg)`;
    requestAnimationFrame(frame);
  }
  requestAnimationFrame(frame);
})();

