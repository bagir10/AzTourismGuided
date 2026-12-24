# AzTurizm Guide

Şuşa və Xankəndi üzrə turizm platforması: məkanlar, tur paketləri, qonaq evləri, rezerv və onlayn ödəniş, tur şirkətlərindən fərdi təklif, təhlükəsizlik məlumatı. Sayt 3 dildədir: AZ, ENG, RU.

**Canlı demo:** https://hesenliseide774-coder.github.io/my-project-Tourism/
**Admin panel:** `admin.html` (demo parol: `admin123`)
**Biznes paneli:** `biznes.html` (demo hesab: `susa@demo.az` / `demo123`)

> Hazırda **yalnız frontend** hazırdır. Bütün məlumat brauzerdə (localStorage) saxlanılır, ona görə hər istifadəçi yalnız öz datasını görür. Ödəniş simulyasiyadır. Backend qoşulandan sonra sayt real işləyəcək.

## Kim nə edir

| Hissə | Məsul |
|---|---|
| Frontend (dizayn, səhifələr, panellər) | Səidə Həsənli |
| Backend (server, verilənlər bazası, ödəniş, bildirişlər) | Tuncay, Bağır |

## Fayllar

| Fayl | Nə üçündür |
|---|---|
| `index.html`, `css/style.css`, `js/app.js`, `js/booking.js`, `js/features.js`, `js/i18n.js` | Sayt |
| `admin.html`, `biznes.html`, `css/panel.css`, `js/tour-form.js` | Admin və biznes panelləri |
| `js/data.js`, `js/data-susa.js` | Məkanlar (Xankəndi, Şuşa) |
| `js/zones-data.js` | Qadağan zonalar və təhlükəsizlik qaydaları |
| `js/map.js` | Xəritə səhifəsi (MapLibre + OpenFreeMap) |
| `js/buddy.js` | Yol yoldaşı elanları və müraciətləri |
| `js/today.js` | "Bu gün" səhifəsi: hava (Open-Meteo), tövsiyə, açıq məkanlar, tədbirlər, yol xəbərləri |
| `js/geo-data.js` | Məkanların koordinatları (OpenStreetMap) |
| **`js/api.js`** | **Backend ilə əlaqə: serverə gedən bütün sorğular yalnız bu fayldadır** |
| `js/config.js` | Admin e-poçtu, Sİ və Google Maps parametrləri |
| `js/store.js`, `js/demo-data.js` | Yalnız test rejimi (server qoşulanda lazım olmayacaq) |
| **`backend/README.md`** | **Server, endpoint-lər və Supabase quraşdırılması** |

## Backend necə qoşulur

1. Server hazır olanda `js/api.js`-də `const API_BASE = ''` sətrinə serverin ünvanını yazın, məsələn `'https://api.azturizm.az/v1'`.
2. Endpoint-lər `api.js`-dəki formatda qurulmalıdır. Onda frontend-də başqa dəyişiklik lazım olmur.
3. `API_BASE` boş olanda sayt test rejimində işləyir. Hər endpoint hazır olduqca yoxlamaq olar.

---

## Backend: görüləcək işlər

Hər iş bitəndə `[ ]` yerinə `[x]` yazın.

### Mərhələ 0: Qərarlar (işə başlamazdan əvvəl)
- [ ] Proqramlaşdırma dili və framework seçimi (məs. Node.js/Express, Python/Django, PHP/Laravel)
- [ ] Verilənlər bazası (tövsiyə: PostgreSQL)
- [ ] Server / hostinq və domen (məs. `azturizm.az`, `api.azturizm.az`)
- [ ] Şəkillər harada saxlanılacaq (server diski və ya bulud saxlama)
- [ ] Hansı bank / ödəniş xidməti ilə işləniləcək
- [ ] Biznes qərarları: komissiya faizi, ləğv və geri qaytarma qaydaları, sorğu hansı 3 şirkətə gedəcək (şəhər, reytinq, növbə?), operator müraciətlərinə kim cavab verəcək

### Mərhələ 1: Əsas (bunlarsız sayt real işləmir)
- [ ] Server, bazanın strukturu, HTTPS, CORS (yalnız saytın domeni)
- [ ] **İstifadəçi qeydiyyatı və girişi:** `/auth/register`, `/auth/login`, `/auth/me`, `/auth/logout`. Parollar bcrypt ilə saxlanılır, giriş tokenlə (JWT) olur.
- [ ] **Rollar:** `user` (turist), `business`, `admin`. Admin endpoint-ləri yalnız admin roluna açıq olmalıdır.
- [ ] Profil: ad və telefon dəyişmə, parol dəyişmə, hesabı silmə
- [ ] **Məkanlar:** `data.js` və `data-susa.js`-dəki 170+ məkanı bazaya köçürmək, `GET /places`, admin üçün əlavə / redaktə / gizlətmə / silmə
- [ ] **Şəkil yükləmə:** `POST /uploads` → `{url}` (ölçü limiti, yalnız şəkil formatları)

### Mərhələ 2: Bizneslər, turlar, rezervlər
- [ ] **Biznes qeydiyyatı və girişi:** `/biz/register`, `/biz/login`, `/biz/me`
- [ ] Biznes statusları: `pending` → admin təsdiqi → `approved`. Saytda yalnız `approved` görünür.
- [ ] Biznes səhifəsi: təsvir (3 dil), şəkillər, xidmətlər və qiymətlər, koordinatlar
- [ ] **Tur paketləri:** AzTurizm-in öz turları (admin) və şirkətlərin turları (biznes)
- [ ] **Rezervlər:** yaratmaq, təsdiqləmək (məbləğlə), rədd etmək, ləğv, tamamlamaq. Statuslar: `pending → confirmed → paid → completed`, həmçinin `rejected`, `cancelled`.
- [ ] Biznes yalnız **öz** rezervlərini görür
- [ ] Rəylər (yalnız daxil olmuş istifadəçi yazır, admin silə bilir) və sevimlilər

### Mərhələ 3: Bildirişlər
- [ ] E-poçt göndərmə xidməti (qeydiyyat, rezerv və status dəyişikliyi, təklif gəldi)
- [ ] Yeni rezerv və ya sorğu gələndə biznesə bildiriş (e-poçt, istəyə görə SMS və ya WhatsApp)
- [ ] Bildiriş istifadəçinin seçdiyi dildə göndərilir (`lang` sahəsi)

### Mərhələ 4: Fərdi səyahət, 3 şirkətdən təklif
- [ ] Turist sorğusu: `POST /trip-requests`
- [ ] **Şirkət seçimi:** sorğunu avtomatik 3 təsdiqlənmiş tur şirkətinə göndərmək (qayda Mərhələ 0-da qərarlaşdırılır)
- [ ] Şirkət təklif göndərir: qiymət, təsvir, nələr daxildir
- [ ] Turist bir təklifi seçəndə: seçilən `accepted`, qalanları `declined`, avtomatik rezerv yaranır (`confirmed`, onlayn ödəniş)
- [ ] Seçilən şirkətə turistin əlaqə məlumatı açılır, digərlərinə açılmır
- [ ] Təklif gəlməsə: vaxt limiti və ya başqa şirkətə ötürmə (qərar lazımdır)

### Mərhələ 5: Onlayn ödəniş
- [ ] Bankla müqavilə və test hesabı
- [ ] `POST /bookings/:id/pay` → bank ödəniş səhifəsinin linki (`paymentUrl`)
- [ ] **Bankdan gələn bildiriş (webhook):** imza yoxlanılır, sonra `paid` statusu yazılır. Statusu qayıdış linkinə görə **dəyişməyin**.
- [ ] Qayıdış ünvanı: `index.html?payment=success&booking=ID` və ya `payment=fail`
- [ ] Geri qaytarma (refund) və ödəniş tarixçəsi
- [ ] Kart məlumatı **heç vaxt** bizim serverə və ya sayta düşmür

### Mərhələ 6: Dəstək və Sİ
- [ ] **Sİ köməkçi:** `POST /ai/ask {question, lang} → {answer}`. Sİ açarı (Gemini və s.) **yalnız serverdə** saxlanılır. Sİ həll edə bilməsə `"OPERATOR"` qaytarır. Ünvan `config.js` → `AI_ENDPOINT` sətrinə yazılır.
- [ ] **Operator müraciətləri:** turist göndərir, admin cavab verir, turist cavabı kabinetdə və e-poçtda görür
- [ ] (Sonra) real canlı çat

### Mərhələ 7: Təhlükəsizlik bölməsi və xəritə
- [ ] Qadağan zonalar: `zones-data.js`-dəki 12 zonanı bazaya köçürmək, admin redaktə edir, `GET /zones`
- [ ] Zona məlumatını mütəmadi yeniləmək (ANAMA, rəsmi qərarlar). Kim və nə vaxt yeniləyəcək?
- [ ] Google Maps API açarı: domenə görə məhdudlaşdırılmış açar `config.js` → `GOOGLE_MAPS_KEY` sətrinə yazılır

### Mərhələ 8: Təhlükəsizlik və istismar
- [ ] Rate limit: login, qeydiyyat, sorğular, Sİ
- [ ] Bazanın gündəlik ehtiyat nüsxəsi (backup)
- [ ] Xəta jurnalı (log) və monitorinq
- [ ] Şəxsi məlumatların qorunması: Azərbaycanın şəxsi məlumatlar qanununa uyğunluq, məxfilik siyasəti
- [ ] Admin əməliyyatlarının jurnalı (kim nəyi təsdiqlədi və ya sildi)
- [ ] Real istifadədə `store.js`, `demo-data.js` və demo hesabları silmək, admin parolunu koddan çıxarmaq

### Sonraya
- [x] Google ilə giriş (Supabase Auth, bax `backend/README.md`)
- [ ] Mobil tətbiq üçün eyni API
- [ ] Statistika: neçə rezerv, hansı məkanlar populyardır

---

Ətraflı texniki spesifikasiya (endpoint-lər, JSON formatları): **[backend/README.md](backend/README.md)**
