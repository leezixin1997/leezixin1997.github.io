/* =========================================================
   攝影作品清單（可以用 gen_photos.py 自動產生）
   - src：照片路徑（放在 images/photography/）
   - device：拍攝設備（gen_photos.py 會從 EXIF 自動讀取）
   - place：地點　category：分類（都可留空 ""；有填分類才會出現篩選按鈕）
   ========================================================= */
const photos = [
  { src: "images/photography/1040186.jpg", device: "Panasonic DMC-LX100", place: "", category: "" },
  { src: "images/photography/1040266.jpg", device: "Panasonic DMC-LX100", place: "", category: "" },
  { src: "images/photography/20250201_113600940.jpg", device: "Sony XPERIA 1 VI", place: "", category: "" },
  { src: "images/photography/20250201_155555314.jpg", device: "Sony XPERIA 1 VI", place: "", category: "" },
  { src: "images/photography/20250220_201645330.jpg", device: "Sony XPERIA 1 VI", place: "", category: "" },
  { src: "images/photography/20250222_072735064.jpg", device: "Sony XPERIA 1 VI", place: "", category: "" },
  { src: "images/photography/20250222_081245693.jpg", device: "Sony XPERIA 1 VI", place: "", category: "" },
  { src: "images/photography/20250222_143044616.jpg", device: "Sony XPERIA 1 VI", place: "", category: "" },
  { src: "images/photography/20250224_071228303.jpg", device: "Sony XPERIA 1 VI", place: "", category: "" },
  { src: "images/photography/20250301_121919253.jpg", device: "Sony XPERIA 1 VI", place: "", category: "" },
  { src: "images/photography/20250310_150939948.jpg", device: "Sony XPERIA 1 VI", place: "", category: "" },
  { src: "images/photography/20250310_160501685.jpg", device: "Sony XPERIA 1 VI", place: "", category: "" },
  { src: "images/photography/20250405_175133708.jpg", device: "Sony XPERIA 1 VI", place: "", category: "" },
  { src: "images/photography/20250612_182911416.JPG", device: "Sony XPERIA 1 VI", place: "", category: "" },
  { src: "images/photography/20250613_123002353.jpg", device: "Sony XPERIA 1 VI", place: "", category: "" },
  { src: "images/photography/20250614_080650912.jpg", device: "Sony XPERIA 1 VI", place: "", category: "" },
  { src: "images/photography/20250814_093121043.jpg", device: "Sony XPERIA 1 VI", place: "", category: "" },
  { src: "images/photography/20250927_075625899.jpg", device: "Sony XPERIA 1 VI", place: "", category: "" },
  { src: "images/photography/20250927_100805088.jpg", device: "Sony XPERIA 1 VI", place: "", category: "" },
  { src: "images/photography/20250928_131946556.jpg", device: "Sony XPERIA 1 VI", place: "", category: "" },
  { src: "images/photography/20250928_135408315.jpg", device: "Sony XPERIA 1 VI", place: "", category: "" },
  { src: "images/photography/20251130_213357419.jpg", device: "Sony XPERIA 1 VI", place: "", category: "" },
  { src: "images/photography/20251229_093819339.jpg", device: "Sony XPERIA 1 VI", place: "", category: "" },
  { src: "images/photography/20251230_121319759.jpg", device: "Sony XPERIA 1 VI", place: "", category: "" },
  { src: "images/photography/20260530_184634271.jpg", device: "Sony XPERIA 1 VI", place: "", category: "" },
  { src: "images/photography/20260531_123448645.jpg", device: "Sony XPERIA 1 VI", place: "", category: "" },
  { src: "images/photography/DSC_0000_BURST20250221084347422_COVER.jpg", device: "Sony XPERIA 1 VI", place: "", category: "" },
  { src: "images/photography/DSC_0006_BURST20250129100312201.jpg", device: "Sony XPERIA 1 VI", place: "", category: "" },
  { src: "images/photography/DSCF4626.jpg", device: "FUJIFILM X-T3", place: "", category: "" },
  { src: "images/photography/DSCF6116.jpg", device: "FUJIFILM X100T", place: "", category: "" },
  { src: "images/photography/DSCF6387.jpg", device: "FUJIFILM X100T", place: "", category: "" },
  { src: "images/photography/DSCF6452.jpg", device: "FUJIFILM X100T", place: "", category: "" },
  { src: "images/photography/DSCF6700.jpg", device: "FUJIFILM X100T", place: "", category: "" },
  { src: "images/photography/DSCF6736.jpg", device: "FUJIFILM X100T", place: "", category: "" },
  { src: "images/photography/DSCF6929.jpg", device: "FUJIFILM X100T", place: "", category: "" },
  { src: "images/photography/DSCF6935.jpg", device: "FUJIFILM X100T", place: "", category: "" },
  { src: "images/photography/DSCF6941.jpg", device: "FUJIFILM X100T", place: "", category: "" },
  { src: "images/photography/DSCF7014.jpg", device: "FUJIFILM X100T", place: "", category: "" },
  { src: "images/photography/DSCF7310.jpg", device: "FUJIFILM X100T", place: "", category: "" },
  { src: "images/photography/DSCF7407.jpg", device: "FUJIFILM X100T", place: "", category: "" },
  { src: "images/photography/DSCF7439.jpg", device: "FUJIFILM X100T", place: "", category: "" },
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
  try { localStorage.setItem("theme", theme); } catch (e) { }
}
let savedTheme = null;
try { savedTheme = localStorage.getItem("theme"); } catch (e) { }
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

function renderGallery(category) {
  visible = category === "全部" ? photos : photos.filter(p => p.category === category);
  gallery.innerHTML = "";
  visible.forEach((p, i) => {
    const item = document.createElement("figure");
    item.className = "gallery-item protected-wrap";
    const cap = captionHTML(p);   // 有地點或設備才顯示說明列
    item.innerHTML = `<img src="${p.src}" alt="${p.place || "攝影作品"}" loading="lazy" class="protected">` +
      (cap ? `<figcaption>${cap}</figcaption>` : "");
    item.querySelector("img").onerror = () => item.remove();   // 找不到照片就自動隱藏
    item.addEventListener("click", () => openLightbox(i));
    gallery.appendChild(item);
  });
}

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
