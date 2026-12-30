# AzTourism Guide

Şuşa, Xankəndi və Azərbaycanın bölgələri üzrə turizm platforması. Saytda məkanlar, tur paketləri, qonaq evləri, rezerv və onlayn ödəniş, tur şirkətlərindən fərdi təklif, mini-təcrübələr, 8 nəfərlik Vitalar, kep tələbələr, bloq, interaktiv Azərbaycan xəritəsi, səsli bələdçi, coin və kolleksiya sistemi var. Sayt və panellər 3 dildədir: AZ, ENG, RU.

**Canlı demo:** https://hesenliseide774-coder.github.io/my-project-Turizm/
**Admin panel:** `admin.html` (demo parol: `admin123`)
**Biznes paneli:** `biznes.html`. Demo hesabların hamısının parolu `demo123`-dür:
- `susa@demo.az`: tur şirkəti
- `dagevi@demo.az`: qonaq evi
- `usta@demo.az`: mini-təcrübə ustası
- `aysel@demo.az`: kep tələbə
- `vito1@demo.az`: 8 nəfərlik Vito sürücüsü

> Hazırda **yalnız frontend** hazırdır. Bütün məlumat brauzerdə (localStorage) saxlanılır, ona görə hər istifadəçi yalnız öz datasını görür. Ödəniş və abunə simulyasiyadır. Backend qoşulandan sonra sayt real işləyəcək.

## Kim nə edir

| Hissə | Məsul |
|---|---|
| Frontend (dizayn, səhifələr, panellər) | Səidə Həsənli |
| Backend (server, verilənlər bazası, ödəniş, bildirişlər) | Tuncay, Bağır |

## Fayllar

| Fayl / qovluq | Nə üçündür |
|---|---|
| `index.html` | Sayt |
| `admin.html`, `biznes.html` | Admin və biznes panelləri |
| `css/style.css`, `css/panel.css` | Dizayn |
| `js/app.js`, `js/booking.js`, `js/features.js`, `js/i18n.js` | Saytın əsas kodu, rezerv, hesab, tərcümələr |
| `js/today.js` | «Bu gün Şuşada / Xankəndidə» (hava, tədbirlər, yol xəbərləri) |
| `js/map.js`, `sw.js` | Google Maps (saytın içində), offline paket |
| `js/home.js` | Ana səhifə: axtarış paneli, story dairələri, pop-up, rəy karuseli |
| `js/content.js` | Nəqliyyat (Vitalar) və bloq, SEO |
| `js/regions.js`, `js/regions-data.js` | İnteraktiv Azərbaycan xəritəsi, iqtisadi rayonlar, rayon səhifələri |
| `js/panel-i18n.js` | Admin və biznes panellərinin AZ/EN/RU tərcüməsi |
| `js/stories.js`, `js/audio.js` | Səsli bələdçi (mətnlər hələ qaralamadır) |
| `js/community.js` | Kep tələbələr, birgə səyahət, abunə paketləri, mini-təcrübələr, endirimli turlar |
| `js/rewards.js` | Coin, check-in, Qarabağ kolleksiyası, kuponlar |
| `js/tour-form.js` | Tur və təcrübə formu (admin və biznes) |
| `js/data.js`, `js/data-susa.js` | Məkanlar (Xankəndi, Şuşa) |
| `js/geo-data.js` | Məkanların koordinatları (OpenStreetMap) |
| `js/google-auth.js` | Google ilə giriş (Supabase). Yeni index.html-ə hələ qoşulmayıb |
| `images/` | Logo və şəkillər |
| `backend/` | Node.js + Supabase server (bax `backend/README.md`) |
| `docs/` | `BACKEND-TAPSIRIQ.md`, `BACKEND-NELER-QALIB.md` (backend-in hazır və qalan işləri), layihə qeydləri |
| **`js/api.js`** | **Backend ilə əlaqə: serverə gedən bütün sorğular yalnız bu fayldadır** |
| `js/config.js` | Admin e-poçtu, Sİ ünvanı, Google Maps açarı, abunə və coin limitləri |
| `js/store.js`, `js/demo-data.js` | Yalnız test rejimi üçündür, server qoşulanda lazım olmayacaq |
| **`docs/BACKEND-TAPSIRIQ.md`** | **Bütün endpoint-lər, data formatları, status axınları** |

## Backend necə qoşulur

1. Canlı server: `https://aztourismguide.onrender.com/v1`. Ünvan `js/api.js`-də `API_BASE` sətrindədir, `AI_ENDPOINT` ondan götürülür. Saytın ünvanı serverdə `CORS_ORIGINS`-də olmalıdır.
2. Endpoint-lər `BACKEND-TAPSIRIQ.md`-dəki formatda qurulmalıdır. Onda frontend-də başqa dəyişiklik lazım olmur.
3. `localhost`-da və ya fayl kimi açanda `API_BASE` boşdur və sayt test rejimində işləyir.

---

## Backend: görüləcək işlər

Hər iş bitəndə `[ ]` yerinə `[x]` yazın.

### Mərhələ 0: Qərarlar (işə başlamazdan əvvəl)
- [ ] Proqramlaşdırma dili və framework seçimi (məs. Node.js/Express, Python/Django, PHP/Laravel)
- [ ] Verilənlər bazası (tövsiyə: PostgreSQL)
- [ ] Server / hostinq və domen (məs. `azturizm.az`, `api.azturizm.az`)
- [ ] Şəkillər harada saxlanılacaq (server diski və ya bulud saxlama)
- [ ] Hansı bank / ödəniş xidməti ilə işləniləcək
- [ ] Biznes qərarları:
  - komissiya faizi (mini-təcrübələr üçün hazırda 12%)
  - ləğv və geri qaytarma qaydaları
  - sorğu hansı 3 şirkətə gedəcək (şəhər, reytinq, növbə?)
  - operator müraciətlərinə kim cavab verəcək
- [ ] Plus abunə paketinə nə daxil olacaq

### Mərhələ 1: Əsas (bunlarsız sayt real işləmir)
- [ ] Server, bazanın strukturu, HTTPS, CORS (yalnız saytın domeni)
- [ ] **İstifadəçi qeydiyyatı və girişi:** `/auth/register`, `/auth/login`, `/auth/me`, `/auth/logout`. Parollar bcrypt ilə saxlanılır, giriş tokenlə (JWT) olur.
- [ ] **Rollar:** `user` (turist), `business`, `admin`. Admin endpoint-ləri yalnız admin roluna açıq olmalıdır.
- [ ] Profil: ad və telefon dəyişmə, parol dəyişmə, hesabı silmə
- [ ] **Məkanlar:** `data.js` və `data-susa.js`-dəki 170+ məkanı bazaya köçürmək. Hər məkana koordinat (`lat`, `lng`) və iş saatı (`hours`) əlavə etmək. `GET /places`, admin üçün əlavə / redaktə / gizlətmə / silmə.
- [ ] **Şəkil yükləmə:** `POST /uploads` → `{url}` (ölçü limiti, yalnız şəkil formatları)

### Mərhələ 2: Bizneslər, turlar, rezervlər
- [ ] **Biznes qeydiyyatı və girişi:** `/biz/register`, `/biz/login`, `/biz/me`
- [ ] Biznes növləri: otel, qonaq evi, restoran, tur şirkəti, turoperator, mini-təcrübə ustası, kep tələbə, 8 nəfərlik Vito sürücüsü
- [ ] Biznes statusları: `pending` → admin təsdiqi → `approved`. Saytda yalnız `approved` görünür.
- [ ] Biznes səhifəsi: təsvir (3 dil), şəkillər, xidmətlər və qiymətlər, koordinatlar, iş saatları
- [ ] **Tur paketləri:** AzTourism-in öz turları (admin) və şirkətlərin turları (biznes)
- [ ] **Endirimli turlar:** `lastMinute {date, percent, seats}`. Tarix ən çoxu 3 gün sonra olmalıdır. Endirimli qiymət serverdə hesablanır.
- [ ] **Rezervlər:** yaratmaq, təsdiqləmək (məbləğlə), rədd etmək, ləğv, tamamlamaq. Statuslar: `pending → confirmed → paid → completed`, həmçinin `rejected`, `cancelled`.
- [ ] Biznes yalnız **öz** rezervlərini görür
- [ ] Rəylər (yalnız daxil olmuş istifadəçi yazır, admin silə bilir) və sevimlilər. Mini-təcrübəyə rəyi yalnız iştirak edən (`completed` rezervi olan) yaza bilər.

### Mərhələ 3: Bildirişlər
- [ ] E-poçt göndərmə xidməti: qeydiyyat, rezerv və status dəyişikliyi, təklif gəldi, təcrübə üçün görüş yeri
- [ ] Yeni rezerv və ya sorğu gələndə biznesə bildiriş (e-poçt, istəyə görə SMS və ya WhatsApp)
- [ ] Bildiriş istifadəçinin seçdiyi dildə göndərilir (`lang` sahəsi)

### Mərhələ 4: Fərdi səyahət, 3 şirkətdən təklif
- [ ] Turist sorğusu: `POST /trip-requests`. **Abunə limiti serverdə yoxlanılır:** Free həftədə 2, Pro həftədə 10.
- [ ] **Şirkət seçimi:** sorğunu avtomatik 3 təsdiqlənmiş tur şirkətinə göndərmək (qayda Mərhələ 0-da qərarlaşdırılır)
- [ ] Şirkət təklif göndərir: qiymət, təsvir, nələr daxildir
- [ ] Turist bir təklifi seçəndə seçilən `accepted`, qalanları `declined` olur və avtomatik rezerv yaranır (`confirmed`, onlayn ödəniş)
- [ ] Seçilən şirkətə turistin əlaqə məlumatı açılır, digərlərinə açılmır
- [ ] Təklif gəlməsə: vaxt limiti və ya başqa şirkətə ötürmə (qərar lazımdır)

### Mərhələ 5: Onlayn ödəniş və abunə
- [ ] Bankla müqavilə və test hesabı
- [ ] `POST /bookings/:id/pay` → bank ödəniş səhifəsinin linki (`paymentUrl`)
- [ ] **Bankdan gələn bildiriş (webhook):** imza yoxlanılır, sonra `paid` statusu yazılır. Statusu qayıdış linkinə görə **dəyişməyin**.
- [ ] Qayıdış ünvanı: `index.html?payment=success&booking=ID` və ya `payment=fail`
- [ ] Geri qaytarma (refund) və ödəniş tarixçəsi
- [ ] **Abunə paketləri** (Free 0, Plus 25, Pro 45 AZN/ay): `POST /subscription` → bank səhifəsi, webhook gələndə plan aktiv olur
- [ ] Kart məlumatı **heç vaxt** bizim serverə və ya sayta düşmür

### Mərhələ 6: Dəstək və Sİ
- [ ] **Sİ köməkçi:** `POST /ai/ask {question, lang} → {answer}`. Sİ açarı (Gemini və s.) **yalnız serverdə** saxlanılır. Sİ həll edə bilməsə `"OPERATOR"` qaytarır. Ünvan `js/config.js` → `AI_ENDPOINT` sətrinə yazılır.
- [ ] **Sİ saatbasaat marşrut** (yalnız Pro abunəçilər): hazırda brauzerdə qaydalarla qurulur, sonra serverə köçürülə bilər
- [ ] **Operator müraciətləri:** turist göndərir, admin cavab verir, turist cavabı kabinetdə və e-poçtda görür
- [ ] (Sonra) real canlı çat

### Mərhələ 7: Xəritə və bölgələr
- [ ] Google Maps Embed API açarı (domenə məhdud) → `js/config.js` → `GOOGLE_MAPS_KEY` (açarsız da işləyir)
- [ ] Bütün məkanlara koordinat (`lat`, `lng`)
- [ ] Digər rayonlar üçün məkanlar (`district` sahəsi) və rayon şəkilləri `images/regions/<id>.jpg`

### Mərhələ 8: Yeni funksiyalar
Ətraflı məlumat `BACKEND-TAPSIRIQ.md`-nin "Yeni funksiyalar" bölməsindədir.
- [ ] **«Bu gün» xəbərləri:** tədbirlər və yol xəbərləri. Admin yazır, bitmə vaxtı keçəndə avtomatik gizlənir.
- [ ] **Tələbə yol yoldaşları:** tələbə bileti yüklənir və yalnız admin görür. Qiymət gündə 25 AZN.
- [ ] **Birgə səyahət:** sorğu açmaq, qoşulmaq. Telefonlar yalnız üzvlərə görünür, admin moderasiya edir.
- [ ] **Mini-təcrübələr:** usta təsdiqləyib görüş yerini göndərir, komissiya hesablanır
- [ ] **Səsli bələdçi:** mətnlər tarixçi tərəfindən yoxlanmalıdır, səs faylları yüklənməlidir
- [ ] **Coin və check-in:** GPS məsafəsi, şəkil vaxtı, sürət və günlük limit **serverdə** yoxlanılır. Biznes QR kodu, kuponlar, admin ləğvi.
- [ ] **Nəqliyyat (Vitalar):** `GET /transport`, sürücü qeydiyyatı və təsdiqi
- [ ] **Bloq:** CRUD + hər məqalə üçün server tərəfində ayrıca HTML səhifə (SEO), `sitemap.xml`
- [ ] **Rəy karuseli:** `GET /testimonials`, admin seçimi
- [ ] **Pop-up və story:** `GET /popup`, `GET /stories`, admin CRUD, video saxlama
- [ ] **Kep tələbə:** rezervdə ödəniş yoxdur (`method: tip`)

### Mərhələ 9: Təhlükəsizlik və istismar
- [ ] Rate limit: login, qeydiyyat, sorğular, Sİ, check-in
- [ ] Bazanın gündəlik ehtiyat nüsxəsi (backup)
- [ ] Xəta jurnalı (log) və monitorinq
- [ ] Şəxsi məlumatların qorunması: Azərbaycanın şəxsi məlumatlar qanununa uyğunluq, məxfilik siyasəti (tələbə biletləri xüsusilə)
- [ ] Admin əməliyyatlarının jurnalı (kim nəyi təsdiqlədi və ya sildi)
- [ ] Real istifadədə `js/store.js`, `js/demo-data.js` və demo hesabları silmək, admin parolunu koddan çıxarmaq

### Sonraya
- [ ] Google, Apple, Facebook ilə giriş (OAuth)
- [ ] Mobil tətbiq üçün eyni API
- [ ] Statistika: neçə rezerv, hansı məkanlar populyardır

---

Ətraflı texniki spesifikasiya (endpoint-lər, JSON formatları): **[docs/BACKEND-TAPSIRIQ.md](docs/BACKEND-TAPSIRIQ.md)**
