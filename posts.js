/* =========================================================
   學術BLOG 文章清單（首頁「學術BLOG」區塊、blog.html 列表、文章的上下篇連結都讀這裡）
   新增文章：
     1. 文章頁放在 blog/<slug>.html（複製一篇現有的來改）
     2. 封面圖放 blog/images/<slug>.jpg，縮圖放 blog/images/<slug>-thumb.jpg
     3. 在下面加一筆（順序不拘，會自動依日期排序，新的在前）
     4. 英文版：文章頁放 en/blog/<slug>.html，並填 title_en / excerpt_en / tags_en（沒填就顯示中文）
   ========================================================= */
const posts = [
  {
    slug: "2024-kaemi-flood",
    title: "運用Sentinel-1雷達影像觀測凱米颱風淹水",
    date: "2024/07/25",
    excerpt: "凱米颱風侵襲台灣造成中南部嚴重淹水。利用颱風當天的 Sentinel-1 雷達影像，扣除颱風前的水體，初估台中以南到屏東平地的淹水面積可達約 1056 平方公里。",
    tags: ["Sentinel-1", "合成孔徑雷達", "淹水", "凱米颱風"],
    title_en: "Mapping Typhoon Gaemi Flooding with Sentinel-1 Radar Imagery",
    excerpt_en: "Typhoon Gaemi caused severe flooding in central and southern Taiwan. Using Sentinel-1 radar imagery acquired on the day of the typhoon and removing pre-existing water bodies, I estimate roughly 1,056 km² of flooded lowland from Taichung to Pingtung.",
    tags_en: ["Sentinel-1", "SAR", "Flooding", "Typhoon Gaemi"]
  },
  {
    slug: "2024-hualien-landslide",
    title: "20240403花蓮地震同震山崩觀測",
    date: "2024/04/03",
    excerpt: "花蓮規模 7.2 強震引發多處大規模山崩。利用 PlanetScope 衛星影像比對太魯閣國家公園至天祥沿線的崩塌，並附上大略坐標供參考。",
    tags: ["PlanetScope", "光學衛星影像", "山崩", "0403花蓮地震"],
    title_en: "Coseismic Landslides of the 3 April 2024 Hualien Earthquake",
    excerpt_en: "The M7.2 Hualien earthquake triggered many large landslides. Comparing PlanetScope satellite images, I mapped landslides along the route from the Taroko National Park entrance to Tianxiang, with approximate coordinates for reference.",
    tags_en: ["PlanetScope", "Optical imagery", "Landslides", "2024 Hualien earthquake"]
  },
  {
    slug: "2023-turkey-rupture",
    title: "2023土耳其地震地表破裂觀測",
    date: "2023/02/17",
    excerpt: "尋找大地的傷疤：利用 Maxar Technologies 公開的高解析度光學衛星影像，沿東安納托利亞斷層找到連續且很長的地表破裂，Türkoğlu 附近的走向滑移量約 5 公尺。",
    tags: ["Maxar", "高解析度影像", "地表破裂", "東安納托利亞斷層"],
    title_en: "Surface Ruptures of the 2023 Türkiye Earthquake",
    excerpt_en: "Searching for the Earth's scars: using high-resolution optical imagery released by Maxar Technologies, I traced long, continuous surface ruptures along the East Anatolian Fault, with about 5 m of strike-slip offset near Türkoğlu.",
    tags_en: ["Maxar", "High-resolution imagery", "Surface rupture", "East Anatolian Fault"]
  },
];
