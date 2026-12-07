
---

## ⚖️ Legal Disclaimer / إخلاء المسؤولية
* **English:** *Stream by Mahdi* is an open-source media interface plugin developed solely for educational and technical research purposes on Movian. This plugin **does not host, upload, store, or distribute** any video files, movies, or copyrighted media on its servers or on GitHub. All streams are indexed and fetched dynamically from publicly available third-party web sources over the internet. The developer assumes no responsibility for the content, availability, or legality of external third-party streams. Users are responsible for complying with their local laws.
* **العربية:** إضافة *Stream by Mahdi* هي أداة برمجية مفتوحة المصدر مطوّرة لأغراض تعليمية وتقنية لبرنامج Movian فقط. هذه الإضافة **لا تستضيف أو ترفع أو تخزن** أي ملفات فيديو أو محتوى محمي بحقوق الملكية على خوادمها أو على GitHub، وإنما تعمل كواجهة تقنية لربط الروابط المتاحة للعامة على الإنترنت. المطور غير مسؤول عن محتوى أو توفر المصادر الخارجية، ويقع على عاتق المستخدم الالتزام بالقوانين المحلية في بلده.
# 🎬 Stream by Mahdi v4.0.0 — Multi-Platform Movian Media Plugin (PS3 / PS4 / Windows)

<p align="center">
  <b>A high-performance, cloud-synced streaming plugin engineered for Movian across PlayStation 3, PlayStation 4, and Windows PC</b><br>
  <i>Optimized for 256MB RAM hardware • 3 High-Speed Streaming Hubs • Built-in Favorites • Smart 720p/480p Engine</i>
</p>

---

## ⚠️ Important Requirements & First-Launch Note
1. **Movian Required:** You **must have Movian (Showtime) already installed** on your **PS3**, **PS4**, or **Windows PC** before installing this plugin.
2. **⏳ Wait 15 Seconds on First Launch:** When opening the plugin for the **very first time** (or after an update), **please wait ~15 seconds** on the main screen without pressing anything so the plugin can fetch the latest cloud domains (`config.json`) from GitHub and initialize the hubs smoothly.

---

## 📖 Overview
**Stream by Mahdi** is a lightweight, zero-bloat streaming plugin built for **Movian** across **PlayStation 3 (CFW / HEN)**, **PlayStation 4 (Homebrew Movian)**, and **Windows PC**. Engineered to run smoothly even within the PS3's strict **256MB system RAM** limit, it delivers instant browsing, unified search, and reliable video playback without freezing or crashing.

---

## ✨ Key Features in v4.0.0

| Feature | Description |
| :--- | :--- |
| **🌐 3 High-Speed Streaming Hubs** | Instant access to thousands of Movies, TV Series, and Anime across **Stream Hub 1 [QF]**, **Stream Hub 2 [AK]**, and **Stream Hub 3 [S4]**. |
| **★ Built-in Favorites System** | Save any movie or series directly to your local device storage (`My Favorites`) for one-click access anytime. |
| **🎯 Smart 720p / 480p Stream Selector** | Automatically parses HLS (`m3u8`) master playlists and prioritizes stable `720p` / `480p` streams to prevent memory crashes on console hardware. |
| **☁️ Cloud Domain & Notice Sync** | Connects automatically to GitHub (`config.json`) on startup to fetch updated source domains and important release alerts. |
| **🔍 Unified Fast Search & Pagination** | Dedicated search engine and multi-page browsing inside every hub with automatic episode grouping for series. |
| **⚡ Zero-Overhead Architecture** | Clean, unencrypted, native Duktape-compatible code—zero decryption lag, instant startup, and rock-solid stability. |

---

## 🖥️ Supported Platforms
* **PlayStation 3:** All models (Fat, Slim, Super Slim) on **CFW (Evilnat 4.8x – 4.92+)** or **PS3HEN** with **Movian** installed.
* **PlayStation 4:** Jailbroken PS4 consoles running the **Movian** homebrew port.
* **Windows PC:** Windows 7 / 8 / 10 / 11 running **Movian for Windows**.

---

## 📥 Installation & Upgrading from v3.9.2

### Step 1: Download
Download **`stream_mahdi_v4.0.0_.zip`** from the **[Releases](https://github.com)** page.

### Step 2: Install in Movian
* **On PS3 / PS4:** Copy **`stream_mahdi_v4.0.0_.zip`** to a **FAT32** USB drive (or transfer via FTP to `/dev_hdd0/tmp/` on PS3), open **Movian** ⬅ **Plugins** ⬅ **Install plugin from file** ⬅ select the `.zip` file.
* **On Windows PC:** Open **Movian** ⬅ **Plugins** ⬅ **Install plugin from file** ⬅ browse to where you saved **`stream_mahdi_v4.0.0_.zip`** and select it.
  > *Upgrading from v3.9.2? Movian uses the same plugin ID (`my_video_plugin`) and will automatically overwrite and replace v3.9.2.*

### Step 3: Restart & Wait 15 Seconds
1. Open the Movian side menu and click **Exit Movian** (or close and reopen the app completely).
2. Open **Stream by Mahdi v4.0.0** and **wait 15 seconds on the first launch** for the cloud sync to complete.

---

## 📝 Changelog
* **v4.0.0 (Current):**
  * Added **Stream Hub 3 [S4]** with full series episode grouping and multi-server fallback resolver.
  * Added **★ My Favorites** persistent local bookmark manager.
  * Upgraded **Cloud Sync (`config.json`)** for dynamic domain updates and release alerts.
  * Full compatibility verified across **PS3**, **PS4**, and **Windows Movian**.
* **v3.9.2:**
  * Initial cloud domain configuration support and dual-hub streaming stability improvements.

---

## 🗺️ Roadmap (Coming Soon)
* **v4.1.0:** Addition of **Stream Hub 4**, lightweight **Xtream Codes IPTV** support, and silent in-app OTA auto-updater.

---
---

# 🇪🇬 الشرح الكامل والمميزات (باللغة العربية)

**Stream by Mahdi v4.0.0** هي إضافة بث أفلام ومسلسلات وأنمي سريعة وخفيفة مصممة للعمل على برنامج **Movian** عبر أجهزة **PlayStation 3** و **PlayStation 4** وأنظمة **Windows**، ومبرمجة بعناية لتعمل بأقصى كفاءة واستقرار حتى ضمن حدود ذاكرة PS3 (**256MB RAM**) دون أي تهنيج.

### ⚠️ متطلبات هامة وتنبيه التشغيل الأول:
1. **تثبيت Movian مسبقاً:** يجب أن يكون برنامج **Movian (Showtime)** مثبتاً بالفعل على جهازك (**PS3** أو **PS4** أو **كمبيوتر Windows**) قبل تثبيت الإضافة.
2. **⏳ الانتظار 15 ثانية عند التشغيل لأول مرة:** عند فتح الإضافة **لأول مرة** بعد التثبيت أو التحديث، **يُرجى الانتظار لمدة 15 ثانية** في الواجهة الرئيسية حتى تكتمل مزامنة الروابط السحابية من GitHub وتهيئة المصادر بنجاح.

### 🌟 أبرز مميزات الإصدار v4.0.0:
* **دعم متعدد المنصات:** تعمل بكفاءة على **PS3 (CFW / HEN)**، و **PS4 (Movian Homebrew)**، وأجهزة **Windows PC**.
* **3 مصادر بث سريعة ومستقرة:** مكتبة ضخمة من الأفلام والمسلسلات والأنمي (**Stream Hub 1 [QF]**، **Stream Hub 2 [AK]**، و **Stream Hub 3 [S4]**).
* **★ نظام المفضلة (`My Favorites`):** حفظ الأفلام والمسلسلات المفضلة على ذاكرة جهازك للرجوع إليها بضغطة واحدة.
* **اختيار ذكي للجودة (`720p / 480p`):** تشغيل مستقر يحمي ذاكرة الكونسول من الامتلاء أو التقطيع.
* **☁️ تحديث سحابي تلقائي (`Cloud Sync`):** تحديث روابط المصادر والإشعارات تلقائياً من GitHub.

### 📲 طريقة التثبيت أو الترقية من الإصدار السابق (`v3.9.2`):
1. حمّل ملف **`stream_mahdi_v4.0.0_.zip`** من قسم **[Releases](https://github.com)**.
2. افتح برنامج **Movian** على **PS3** أو **PS4** أو **Windows** ⬅ ادخل إلى **Plugins** ⬅ **Install plugin from file** ⬅ اختر الملف.
   * *(سيقوم Movian تلقائياً باستبدال الإصدار القديم `v3.9.2` بـ `v4.0.0`).*
3. اضغط على **Exit Movian** وأعد فتح البرنامج، ثم **انتظر 15 ثانية عند الفتح الأول** واستمتع بالمشاهدة.

---

**Developed with ❤️ by Mahdi Adel (`@Mahdi196150` / `dodaeldsoky-arch`)**
