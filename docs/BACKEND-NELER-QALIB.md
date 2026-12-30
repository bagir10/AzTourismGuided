# Backend: nələr hazırdır, nələr qalıb

Yoxlama tarixi: 30 dekabr 2026. `backend/` qovluğundakı kod və `npm test` nəticəsi əsasında yazılıb.

Ətraflı texniki spesifikasiya (endpoint-lər, data formatları): [BACKEND-TAPSIRIQ.md](BACKEND-TAPSIRIQ.md).
Serverin işə salınması: [backend/README.md](../backend/README.md).

---

## Hazırdır ✅

Bağır `js/api.js`-in istifadə etdiyi bütün endpoint-ləri yazıb (Express + Supabase). `npm test`: **20 test, hamısı keçir**.

- [x] Qeydiyyat, giriş, profil, rollar (turist / biznes / admin), parollar bcrypt ilə
- [x] Məkanlar bazadan (`/places`), admin redaktəsi, rəylər, sevimlilər
- [x] Bizneslər: qeydiyyat, admin təsdiqi, biznes paneli, tələbə bileti (yalnız admin görür)
- [x] Tur paketləri, endirimli (son an) turlar, mini-təcrübələr
- [x] Rezervlər və status axını: `pending → confirmed → paid → completed`
- [x] Fərdi sorğu → 3 şirkət → təkliflər → seçim
- [x] Abunə paketləri və həftəlik sorğu limiti (serverdə yoxlanılır)
- [x] Kep tələbələr, birgə səyahət, nəqliyyat (Vitalar)
- [x] Coin və check-in: məsafə, şəkil vaxtı, sürət və gündəlik limit **serverdə** yoxlanılır; QR, kuponlar, admin ləğvi
- [x] Bu gün: tədbirlər (bitmə vaxtı keçəndə gizlənir)
- [x] Bloq, pop-up, story, rəy karuseli (admin CRUD daxil)
- [x] Dəstək: Sİ köməkçi (Google Gemini) + operator müraciətləri
- [x] Ödəniş axını və webhook (hələlik test rejimi, `PAYMENT_PROVIDER=mock`)
- [x] Rate limit, CORS, şəkil yükləmə limitləri

---

## Qalan işlər

### 1. Serveri canlıya çıxarmaq (ən vacib)
- [ ] Supabase layihəsi: `supabase_schema.sql` və 3 migrasiya faylını işlətmək, `npm run seed`
- [ ] Hostinq və domen (məs. `api.aztourism.az`), HTTPS
- [ ] `.env`: `NODE_ENV=production`, `SUPABASE_URL`, `SUPABASE_SECRET`, güclü `ADMIN_PASSWORD`, `PAYMENT_WEBHOOK_SECRET`, `CORS_ORIGINS`, `SEED_DEMO=false`, `TRUST_PROXY=1`
- [ ] Frontend-i serverə qoşmaq. İki yol var:
  - sayt GitHub Pages-də qalırsa: `js/api.js` → `API_BASE`, `js/config.js` → `AI_ENDPOINT`, `.env`-də `CORS_ORIGINS`-ə `https://bagir10.github.io` əlavə etmək;
  - və ya `SERVE_FRONTEND=true`: server saytı özü paylayır.
- [ ] Gündəlik ehtiyat nüsxə: Supabase və `uploads/` qovluğu

### 2. Onlayn ödəniş
- [ ] Bank seçmək və müqavilə bağlamaq
- [ ] `src/services/payments.js`: `createSession` və `refund`-u bank API-si ilə əvəz etmək
- [ ] Webhook imzasını bankın formatına uyğunlaşdırmaq
- [ ] Abunə ödənişi (Pro 45 AZN, Plus 25 AZN) eyni bank axını ilə

### 3. Bildirişlər
- [ ] E-poçt / SMS xidməti: `NOTIFY_WEBHOOK_URL` (yeni rezerv, təsdiq, təklif gəldi, təcrübənin görüş yeri)
- [ ] Bildirişlər istifadəçinin dilində (AZ / EN / RU)

### 4. Data
- [x] **Çinar Hotel** (Xankəndi) bazaya əlavə olunub (`backend/supabase_seed_cinar_hotel.sql`). Şəkilləri (`images/cinar-hotel-1..3.jpg`) hələ repoda yoxdur
- [ ] Məkanların koordinatları: 180 məkandan yalnız 43-nün (`js/geo-data.js`) koordinatı var. Qalanlarına `lat`, `lng` lazımdır (xəritə və GPS check-in üçün)
- [x] `places.district` sahəsi (`backend/supabase_migration_districts.sql`) və `GET /places?district=guba`
- [ ] Digər rayonlar üçün məkanların özləri (`catKey`: `hotels_guba` və s.) və saytda göstərilməsi: `js/regions.js` → `DISTRICT_DATA_KEY`. Rayon kartlarının şəkilləri hazırdır: `images/regions/`
- [ ] Səsli bələdçi mətnləri: `stories` cədvəli və admin redaktoru, mətnlər tarixçi tərəfindən yoxlanmalıdır (`verifiedBy`, `verifiedAt`)

### 5. SEO (bloq)
- [x] Hər məqalə üçün serverdə ayrıca HTML səhifə: `/blog/slug` (`<title>`, `<meta description>`, Open Graph, JSON-LD `BlogPosting`)
- [x] `sitemap.xml` və `robots.txt`
- [ ] Google Search Console-da serverin ünvanını təsdiqləyib `sitemap.xml`-i göndərmək

### 6. Google ilə giriş
- [x] Giriş pəncərəsindəki "Google ilə daxil ol" düyməsi `js/google-auth.js` və `POST /auth/oauth` ilə birləşdirilib
- [ ] Supabase → Authentication → URL Configuration: canlı saytın ünvanlarını Redirect URLs-ə əlavə etmək (bax `backend/README.md`)

### 7. Köhnə hissələri təmizləmək (istəyə görə)
Marşrutlar backend-dən silinib. Cədvəllər (`zones`, `sos_reports`, `buddy_*`, `road_alerts`) bazada qalır:
- [x] `/zones` (təhlükəsizlik bölməsi çıxarılıb)
- [x] `/sos`
- [x] `/buddies` (yerini `/group-trips` tutub)
- [x] `/admin/road-alerts` (yol xəbərləri çıxarılıb)

### 8. Komanda qərarları
- [ ] Plus paketinə nə daxil olacaq
- [ ] Mini-təcrübələrdə komissiya faizi (hazırda 12%)
- [ ] Ləğv və geri qaytarma qaydaları
- [ ] Pop-up üçün real təklif (məs. qeydiyyat bonusu varsa, backend-də bonusun hesaba yazılması)
- [ ] Video story-lər üçün fayl saxlama (mp4, maks. 30 san.)
