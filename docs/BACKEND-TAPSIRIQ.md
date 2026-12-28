# AzTourism Guide — Backend üçün tapşırıq

Frontend hazırdır və hazırda **test rejimində** işləyir: bütün məlumat brauzerin `localStorage`-ında saxlanılır.
Sayt, admin panel və biznes paneli serverlə **yalnız `js/api.js` faylı vasitəsilə** danışır. Backend hazır olanda:

1. `js/api.js`-də `API_BASE` dəyişənini serverin ünvanı ilə doldurun (məs. `https://api.azturizm.az/v1`).
2. Aşağıdakı endpoint-ləri eyni formatda qurun. Frontend-də başqa dəyişiklik lazım deyil.

Bütün cavablar JSON-dur. Xəta formatı:
```json
{ "error": { "code": "WRONG_PASSWORD", "message": "..." } }
```
Avtorizasiya: `Authorization: Bearer <token>` başlığı. Token login/register cavabında gəlir, frontend onu `localStorage['azt_token']`-da saxlayır.

---

## 1. İstifadəçi / giriş

| Metod | Yol | Body | Cavab |
|---|---|---|---|
| POST | `/auth/register` | `{name, email, password}` | `{token, user}` |
| POST | `/auth/login` | `{email, password}` | `{token, user}` |
| POST | `/auth/logout` | — | `{}` |
| GET | `/auth/me` | — | `user` (token etibarsızdırsa 401) |
| DELETE | `/auth/me` | — | `{}` |

`user = { name, email, phone }`

Xəta kodları (frontend bunları tanıyır və istifadəçiyə 3 dildə göstərir): `EMAIL_EXISTS`, `NOT_FOUND`, `WRONG_PASSWORD`, `BLOCKED`.
Parol serverdə **bcrypt/argon2** ilə saxlanmalıdır. Google/Apple/Facebook girişi frontend-də "tezliklə" kimi görünür (OAuth sonra əlavə olunacaq).

## 2. Rezervlər

### Status axını
```
pending ──(məkan təsdiqləyir + məbləğ)──▶ confirmed ──(onlayn ödəniş)──▶ paid ──▶ completed
   │                                        │
   └──▶ rejected (məkan rədd edir)          └──▶ cancelled (istifadəçi ləğv edir)
```
- `paymentMethod = 'venue'`: təsdiqdən sonra müştəri məkanda ödəyir. Sonra məkan "completed" edir.
- `paymentMethod = 'online'`: məkan təsdiqləyəndə **məbləğ** yazır, müştəridə "Ödə" düyməsi açılır.

### Rezerv obyekti
```json
{
  "id": "b1x9...", "code": "AZT-7K3P2", "tripId": "T...",
  "userEmail": "a@b.az", "createdAt": 1766340000000, "updatedAt": 1766340000000,
  "status": "pending",
  "place": { "catKey": "hotels_susa", "id": "susa-park-hotel", "name": "Park Hotel", "type": "hotel" },
  "date": "2026-12-25", "time": "19:00", "dateTo": "2026-12-27",
  "guests": 2, "roomType": "standard", "service": "", "note": "",
  "contact": { "name": "...", "phone": "+994...", "email": "..." },
  "lang": "AZ",
  "payment": { "method": "online", "amount": 120, "currency": "AZN", "status": "unpaid", "paidAt": null, "ref": null },
  "venueMessage": ""
}
```
`place.type`: `restaurant` (date+time), `hotel` (date=giriş, dateTo=çıxış, roomType: standard|double|family|suite), `beauty` (date+time+service).
Vaxtlar millisaniyə (Unix ms), tarixlər `YYYY-MM-DD`.

### Endpoint-lər
| Metod | Yol | Body | Cavab |
|---|---|---|---|
| POST | `/bookings` | `{items:[...], contact, paymentMethod, lang}` | yaradılan rezervlərin massivi |
| GET | `/bookings/my` | — | istifadəçinin rezervləri (yenidən köhnəyə) |
| GET | `/bookings/:id` | — | rezerv |
| POST | `/bookings/:id/cancel` | — | rezerv (yalnız `pending`/`confirmed` və ödənilməmiş; əks halda `NOT_CANCELLABLE`) |
| POST | `/bookings/:id/pay` | `{returnUrl}` | `{paymentUrl}` |

`items[i] = { place, date, time, dateTo, guests, roomType, service, note }`

### Server tərəfdə nə etməli
- Yeni rezerv gələndə **məkana bildiriş**: e-poçt / SMS / WhatsApp Business (məkan sahibinin paneli olanda orada).
- Status dəyişəndə **müştəriyə bildiriş** (e-poçt, istəyə görə SMS) — `lang` sahəsinə görə dildə.
- Tarix keçmişdə olmamalı, otel üçün `dateTo > date`, `guests >= 1` — serverdə də yoxlanmalıdır.

## 3. Onlayn ödəniş

1. Frontend `POST /bookings/:id/pay` çağırır (`returnUrl` = saytın index.html ünvanı).
2. Server yoxlayır: rezerv `confirmed`, `payment.method = online`, `amount > 0`, ödənilməyib.
3. Server bankın / ödəniş xidmətinin API-si ilə **ödəniş sessiyası** yaradır və `{ paymentUrl }` qaytarır.
4. Frontend istifadəçini `paymentUrl`-ə yönləndirir. **Kart məlumatları heç vaxt bizim sayta düşmür.**
5. Bank ödənişin nəticəsini serverə **callback/webhook** ilə bildirir. Server imzanı yoxlayır, `payment.status = paid`, `status = paid`, `paidAt`, `ref` yazır.
6. Bank istifadəçini bu ünvana qaytarır:
   - `index.html?payment=success&booking=<id>` və ya `index.html?payment=fail&booking=<id>`
   Frontend bunu özü tanıyır və "Rezervlərim" səhifəsində nəticəni göstərir.
   **Diqqət:** statusu yalnız webhook-a əsasən dəyişin, qayıdış URL-inə əsasən yox.

Geri qaytarma (refund) admin paneldən `refund` əməliyyatı ilə çağırılır.

## 4. Admin / məkan sahibi

| Metod | Yol | Body | Cavab |
|---|---|---|---|
| GET | `/admin/bookings?status=pending` | — | rezervlər |
| POST | `/admin/bookings/:id/confirm` | `{amount, message}` | rezerv |
| POST | `/admin/bookings/:id/reject` | `{message}` | rezerv |
| POST | `/admin/bookings/:id/complete` | — | rezerv |
| POST | `/admin/bookings/:id/refund` | — | rezerv |

Gələcəkdə məkan sahibləri yalnız **öz** məkanlarının rezervlərini görməlidir (rol: `admin`, `venue_owner`, `user`).

## 5. Bizneslər (biznes.html)

Növlər: `hotel`, `guesthouse`, `restaurant`, `tour`, `operator`. Status: `pending` → `approved` | `rejected` | `blocked`.
Yalnız `approved` bizneslər saytda görünür: otel / qonaq evi / restoran Kəşf et bölməsində məkan kimi, tur şirkətlərinin paketləri "Tur paketlər"də.

```json
{ "id": "biz-...", "type": "guesthouse", "status": "approved", "name": "...", "city": "susa", "email": "...", "phone": "...", "contactName": "...",
  "address": "...", "instagram": "...", "website": "...", "lat": 39.75, "lng": 46.74,
  "desc": { "AZ": "...", "ENG": "...", "RU": "..." }, "cover": "url", "gallery": ["url"],
  "services": [{ "id": "s1", "name": {"AZ":"..."}, "price": 60, "unit": {"AZ":"gecə"}, "desc": {"AZ":"..."} }] }
```
Biznes tokeni ayrıca saxlanılır: `localStorage['azt_biz_token']`.

| Metod | Yol | Qeyd |
|---|---|---|
| GET | `/businesses` | yalnız approved (sayt üçün) |
| POST | `/biz/register` | `{type,name,city,phone,contactName,email,password}` → `{token, business}` |
| POST | `/biz/login` | `{email,password}` → `{token, business}` |
| GET / PATCH | `/biz/me` | profil, təsvir, şəkillər, xidmətlər, koordinatlar |
| GET | `/biz/bookings` | öz məkanının və turlarının rezervləri |
| POST | `/biz/bookings/:id/confirm|reject|complete` | admin endpoint-ləri ilə eyni body |
| GET | `/admin/businesses` | hamısı |
| POST | `/admin/businesses/:id/approve|reject|block|unblock|delete` | |

Şəkillər: test rejimində brauzerdə kiçildilib dataURL kimi saxlanılır. Real sistemdə **fayl yükləmə endpoint-i** (`POST /uploads` → `{url}`) lazımdır və `cover`, `gallery` URL saxlamalıdır.

## 6. Tur paketləri

`owner = "azturizm"` (bizim gündəlik turlar, admin idarə edir) və ya biznes id-si (tur şirkətinin paketi).
```json
{ "id": "...", "owner": "azturizm", "active": true, "city": "susa|xankendi|both", "days": 1, "hours": "09:30–17:00", "price": 45,
  "title": {"AZ":"..."}, "desc": {...}, "schedule": {...}, "meeting": {...}, "includes": {"AZ": ["..."]}, "excludes": {...},
  "program": [["09:30", "landmarks_susa", "susa-susa-qalasi"]], "cover": "url" }
```
| Metod | Yol |
|---|---|
| GET | `/tours` (aktiv + sahibi approved) |
| GET / POST / PUT / DELETE | `/biz/tours`, `/biz/tours/:id` |
| GET / POST / PUT / DELETE | `/admin/tours`, `/admin/tours/:id` |

Tur rezervi adi rezerv kimidir: `place = { catKey: "tours", id: tourId, type: "tour", bizId: owner, unitPrice }`.

## 7. Fərdi səyahət sorğusu → 3 şirkətdən təklif

1. Turist `POST /trip-requests` göndərir: `{city, dateFrom, dateTo, days, people, budget, stay, transport, interests[], note, contact, lang}`.
2. **Server 3 tur şirkəti seçir** (approved, `tour`/`operator`; qayda: şəhər, reytinq, növbə — biznes qərarıdır) və `sentTo: [{bizId, bizName}]` yazır, şirkətlərə bildiriş göndərir.
3. Şirkət `POST /biz/trip-requests/:id/offer` `{price, desc, includes[], validUntil}` (yenidən göndərsə köhnəni əvəz edir).
4. Turist `GET /trip-requests/my` ilə təklifləri görür, `POST /trip-requests/:id/offers/:offerId/accept` ilə birini seçir.
5. Seçimdə server: seçilən `accepted`, qalanları `declined`, sorğu `accepted`; **avtomatik rezerv** yaradır (`status: confirmed`, `payment.method: online`, `amount = offer.price`) → turist "Rezervlərim"dən ödəyir. Seçilən şirkətə turistin əlaqə məlumatı açılır.

| Metod | Yol |
|---|---|
| POST | `/trip-requests` |
| GET | `/trip-requests/my` |
| POST | `/trip-requests/:id/cancel` |
| POST | `/trip-requests/:id/offers/:offerId/accept` → `{request, booking}` |
| GET | `/biz/trip-requests` |
| POST | `/biz/trip-requests/:id/offer` |
| GET | `/admin/trip-requests` |

## 8. Dəstək: Sİ → operator

- Sİ: `POST /ai/ask {question, lang} → {answer}` (index.html → `js/config.js`-də `AI_ENDPOINT`). Sİ həll edə bilmirsə `"OPERATOR"` qaytarsın, sayt operator formasını göstərir.
- Operatora müraciət: `POST /support/tickets {name, contact, message, chatId, chat[], lang}` → `{code, ...}`; `GET /support/tickets/my`.
- Admin: `GET /admin/support/tickets`, `POST /admin/support/tickets/:id/reply {text, close}`. Cavab turistə e-poçt/SMS ilə də göndərilməlidir. Gələcəkdə real canlı çat (WebSocket) əlavə edilə bilər.

## 9. Təhlükəli / qadağan zonalar
`{ id, level: danger|restricted|caution, title{}, desc{}, area, source, lat, lng }` — yalnız admin, mütləq rəsmi mənbə ilə.
`GET /zones`, `POST/PUT/DELETE /admin/zones/:id`.

## 10. Sevimlilər və profil
`GET /favorites`, `POST /favorites/toggle {key}` (açar: `"kat|id"` və ya `"tours|id"`); `PATCH /auth/me {name, phone}`; `POST /auth/password {oldPassword, newPassword}`.

## 11. Xəritə
Detal və xəritə səhifələri Google Maps Embed istifadə edir. `js/config.js`-də `GOOGLE_MAPS_KEY` (Maps Embed API açarı) yazılsa rəsmi Embed API işləyir; boşdursa açarsız embed. Koordinat olan məkanlar (`lat`, `lng`) dəqiq nöqtədə, olmayanlar ad ilə axtarışla göstərilir. Açarı domenə görə məhdudlaşdırın (HTTP referrer).

## 12. Hələ localStorage-da qalan hissələr

Bunlar hazırda `admin-store.js` ilə brauzerdə işləyir və serverə köçürülməlidir:

| Hissə | localStorage açarı | Təklif olunan endpoint |
|---|---|---|
| Məkanlar (admin dəyişiklikləri) | `azt_admin_overrides` | `GET /places`, `POST/PUT/DELETE /admin/places/:id` |
| Rəylər | `azt_reviews` | `GET /places/:id/reviews`, `POST /places/:id/reviews`, `DELETE /reviews/:id` |
| Sİ söhbət jurnalı | `azt_support_log` | `POST /support/messages`, `GET /admin/support` |
| Sİ köməkçi | (Gemini açarı brauzerdə) | `POST /ai/ask {question, lang} → {answer}` — açar YALNIZ serverdə saxlanmalıdır. `js/config.js`-də `AI_ENDPOINT` dəyişəninə yazın |
| Admin girişi | `azt_admin_pass` | rol əsaslı giriş (`/auth/login` + `role: admin`) |
| İstifadəçi siyahısı (admin) | `azt_users` | `GET /admin/users`, `POST /admin/users/:id/block` |

Məkan datası hazırda `data.js` və `data-susa.js` fayllarındadır. Obyekt formatı:
`{ id, img, gallery[], name{AZ,ENG,RU}, short{...}, desc{...}, phones[], instagram, tiktok, hidden }`

## 13. Təhlükəsizlik qeydləri
- CORS: yalnız saytın domeninə icazə.
- Rate limit: login, register, `/bookings`, `/ai/ask`.
- Admin endpoint-ləri yalnız `admin` rolu ilə.
- Ödəniş webhook-unun imzası mütləq yoxlanmalıdır.

## Demo data
`js/demo-data.js` yalnız test rejimində işləyir (demo şirkətlər, demo turlar). Server qoşulanda bu fayl və `js/store.js` lazım olmayacaq.

---

## Yeni funksiyalar (dekabr 2026 yeniləməsi)

Frontend bu funksiyaları test rejimində (localStorage) işlədir. Hamısı `js/api.js`-də eyni adlı metodlarla gedir — backend hazır olanda həmin metodların server versiyası yazılır.

### 1. «Bu gün Şuşada / Xankəndidə» — xəbərlər
- Cədvəl `news`: id, kind (`event` | `road`), city (`susa` | `xankendi` | `both`), title{AZ,ENG,RU}, desc{AZ,ENG,RU}, place, price, startAt, expiresAt, source, updatedAt.
- `GET /news?city=` — yalnız `expiresAt > now` olanlar (bitmişlər avtomatik gizlənir; gecə cron ilə silmək olar).
- Admin: `GET/POST/PUT/DELETE /admin/news`. Mənbə mütləqdir.
- Hava: frontend birbaşa Open-Meteo-dan alır (açar lazım deyil). İstəsəniz serverdə keşləyib `GET /weather?city=` verə bilərsiniz.
- Açıq məkanlar: hər biznesin/məkanın `hours` sahəsi ("09:00-22:00").

### 2. Tələbə yol yoldaşları
- Biznes tipi `student`: university, faculty, course, languages[], ticket (tələbə bileti şəkli). Şəkli fayl storage-ə yükləyin, DB-də yalnız URL.
- Bilet yalnız adminə görünür (`/public/companions` cavabında bilet OLMAMALIDIR).
- Admin təsdiqləməsə profil saytda görünmür.
- Qiymət sabit: `COMPANION_PRICE` (25 AZN/gün). Rezerv tipi `companion`, məbləğ = gün × 25.

### 3. Endirimli (son an) turlar
- Tura `lastMinute {date, percent, seats}` sahəsi. Server yoxlamalıdır: date ∈ [bu gün, bu gün + 3 gün], percent ∈ {20,30,40,50}.
- Tarix keçəndə endirim avtomatik bitir. Rezervdə qiymət serverdə hesablanır (frontenddən gələn məbləğə etibar etməyin).

### 4. Abunə paketləri (Free / Plus / Pro)
- `users.plan`, `users.planUntil`. Limitlər `js/config.js → PLANS`.
- Free: həftədə 2 fərdi sorğu. Pro (45 AZN/ay): 10 sorğu + saatbasaat Sİ marşrutu. Plus: məzmunu hələ müəyyən deyil (saytda "Tezliklə").
- `POST /subscriptions {plan}` → bank ödəniş səhifəsi (rezerv ödənişi ilə eyni axın), webhook gələndə plan aktiv olur.
- Sorğu limiti SERVERDƏ yoxlanmalıdır (`createTripRequest` → 429 / `LIMIT`).
- Sİ marşrutu hazırda brauzerdə qaydalarla qurulur; real Sİ üçün `AI_ENDPOINT` (server proxy, açar serverdə).

### 5. Birgə səyahət
- Cədvəl `group_trips`: id, ownerId, city, dateFrom, dateTo, max (2–3), note, members[], status (open/full/cancelled).
- Üzvlərin telefonu yalnız qrup üzvlərinə göstərilir.
- Qoşulmadan əvvəl xəbərdarlığı qəbul etmək mütləqdir (sayt profilləri yoxlamır, məsuliyyət daşımır) — `agreedAt` saxlayın.
- Admin moderasiya: `GET /admin/group-trips`, `DELETE /admin/group-trips/:id`.

### 6. Mini-təcrübələr
- Turlar cədvəlində `kind = 'experience'`: durationH, language, seats, cancel{}, nature (bool). Sahibi biznes tipi `host`.
- Sifariş: turist tarix + nəfər seçir → usta təsdiqləyir və görüş yerini yazır → turistə bildiriş.
- Komissiya `EXPERIENCE_COMMISSION` (12%) — ödəniş bölünəndə hesablanır.
- Rəy: yalnız `completed` rezervi olan istifadəçi yaza bilər (serverdə yoxlayın).
- `nature = true` olanlar yalnız rəsmi icazəli, minadan təmizlənmiş ərazidə — admin təsdiqində yoxlanır.

### 7. Xəritə və offline paket
- Google Maps çıxarıldı, Leaflet + OpenStreetMap.
- **Vacib:** OSM-in pulsuz tile serverində xəritəni əvvəlcədən toplu yükləmək QADAĞANDIR. Tam offline xəritə üçün lisenziyalı tile provayderi (MapTiler, Stadia və s.) və ya öz tile serveriniz lazımdır → `TILE_URL` dəyişin və `OFFLINE_TILES_ALLOWED = true`.
- Offline paket `sw.js` (service worker) ilə işləyir, yalnız HTTPS-də.
- Hər məkan və təhlükəli zona üçün `lat`, `lng` toplanmalıdır; zonalara `radius` (metr).

### 8. Səsli bələdçi
- `js/stories.js`: hər məkan üçün 5 hissə (Giriş, Tarix, Maraqlı fakt, Diqqət edin, Növbəti məkan) × 3 dil. Hazırkı mətnlər QARALAMADIR (`verified:false`) — tarixçi yoxlamalıdır.
- Səs faylları əlavə ediləndə `story.audio = {AZ:'url', ENG:'url', RU:'url'}`; olmasa brauzerin səs sintezi istifadə olunur.
- Gələcəkdə: `stories` cədvəli + admin redaktoru + `verifiedBy`, `verifiedAt`.

### 9. Təhlükəli zonalar
- «Mənbə» sahəsi çıxarıldı; yeni sahə `radius`. GPS xəbərdarlığı yalnız sayt açıq olanda işləyir.

### 10. Coin və Qarabağ kolleksiyası (check-in)
Frontend: `js/rewards.js`, limitlər `js/config.js → REWARDS, REWARD_BADGES, REWARD_SHOP`. Test rejimi metodları `js/api.js`-də (checkIn, myRewards, redeem, bizQr, bizCheckCoupon, adminCheckins, adminCoupons, adminRevokeCheckin).
- `POST /checkins` — { placeKey | bizId+token, lat, lng, accuracy, method, şəkil (multipart) }. **Server özü yoxlamalıdır:**
  - məkanın koordinatını ÖZ bazasından götürür (brauzerdən gələnə etibar etmir), məsafə ≤ 100 m, GPS dəqiqliyi ≤ 150 m;
  - şəkil: EXIF vaxtı son 10 dəqiqə, EXIF GPS varsa o da yaxın olmalıdır; şəkil hash-i əvvəl yüklənməyib (eyni şəkli təkrar yükləmə);
  - eyni məkanda gündə 1 dəfə, gündə ən çox 10 check-in;
  - iki check-in arası sürət ≤ 150 km/saat (saxta GPS);
  - QR: hər biznesin gizli `qrToken`-i, yeniləndikdə köhnə QR işləmir. Biznesin koordinatı varsa GPS də yoxlanır.
- Coin: `coin_ledger` (email, amount, reason, note, at). Balans = cəm. Coin heç vaxt birbaşa dəyişdirilmir, yalnız ledger yazısı ilə.
- Bonus: ardıcıl 3 gün (gün ərzindəki ilk check-in) və ya bir gündə 3-cü fərqli məkan → 2x.
- Nişanlar: məkan check-in-i ilə, "Xarıbülbül" — 3 gün ardıcıl, "Qarabağ atı" (nadir) — 10 check-in və ya 800 coin.
- Mağaza: `POST /rewards/redeem {itemId}` → kupon `AZT-XXXX-XXXX`, 30 gün etibarlı, scope restaurant | stay.
- Biznes: `POST /biz/qr`, `POST /biz/coupons/check`, `POST /biz/coupons/use` (bir dəfəlik, transaction ilə). `acceptsCoupons` — tərəfdaş olmaq istəyi.
- Admin: check-in siyahısı, ləğv (coin mənfi ledger yazısı ilə geri alınır), kuponlar.
- Qeyd: GPS telefonda saxtalaşdırıla bilər, tam qorunma yoxdur — ona görə məbləğlər kiçik, limitlər və admin nəzarəti var.
- Məkanlara koordinat toplanmayınca GPS check-in işləmir (admin → Məkanlar → enlik/uzunluq).

---

## Dekabr 2026: düzəlişlər sənədi üzrə yeniliklər

### 11. Təhlükəsizlik bölməsi çıxarıldı
- Təhlükəsizlik səhifəsi, qaydalar və təhlükəli zonalar saytdan və admin paneldən tamamilə çıxarılıb. `/zones` endpoint-ləri artıq lazım deyil.

### 12. Nəqliyyat: 8 nəfərlik Vitalar
- Biznes tipi `transport`: `vehicle`, `seats`, `route{AZ,ENG,RU}`, `whatsapp`, `phone`, `cover` (maşının real şəkli), `contactName`.
- `GET /transport` — yalnız `approved`. Turist sürücü ilə birbaşa zəng / WhatsApp ilə əlaqə saxlayır, saytda rezerv və ödəniş yoxdur.
- Qeydiyyat: `biznes.html#register-transport`.

### 13. Xəritə: Google Maps saytın içində
- Məkan səhifəsində və Xəritə bölməsində Google Maps iframe-lə saytın içində açılır (yönləndirmə yoxdur). Açarsız işləyir.
- Rəsmi Maps Embed API üçün Google Cloud-da açar yaradın, onu yalnız saytın domeninə məhdudlaşdırın və `js/config.js → GOOGLE_MAPS_KEY`-ə yazın.
- Leaflet / OpenStreetMap çıxarıldı.

### 14. Bloq (SEO)
- Cədvəl `blog_posts`: id, slug (unikal), title{}, excerpt{}, body{} (sadə markdown: `## `, `**`, `[mətn](link)`), cover, author, date, tags[], published.
- `GET /blog` (yalnız published), `GET /blog/:slug`; admin CRUD `/admin/blog`.
- **SEO üçün vacib:** sayt hash ilə işləyir (`#/blog/slug`), Google bunu zəif indeksləyir. Server hər məqalə üçün ayrıca HTML ünvanı (`/blog/slug`) verməlidir: `<title>`, `<meta description>`, Open Graph və JSON-LD `BlogPosting` ilə. Həmçinin `sitemap.xml` və `robots.txt`.
- Məqalələri komanda özü yazır (Sİ məzmunu yox).

### 15. Rəy karuseli
- `GET /testimonials` — admin seçdiyi (featured) rəylər; seçilməyibsə 4–5 ulduzlu, mətni ≥ 20 simvol olan real rəylər.
- `POST /admin/reviews/:id/feature` — seçimi aç/bağla. Yalnız real istifadəçi rəyləri, uydurma rəy olmamalıdır.

### 16. Kep tələbə (bəxşiş modeli)
- Tələbə (`student`) üçün sabit qiymət çıxarıldı. Rezervdə `payment.method = 'tip'`, məbləğ yoxdur, sayt ödəniş götürmür.
- Tələbə saytın loqolu köynəyi və kepkası ilə gəzdirir; turun sonunda turist istədiyi qədər bəxşiş verir.

### 17. Pop-up kampaniyalar
- Cədvəl `popups`: id, title{}, text{}, btn{}, link, image, active, start, end, every (`day` | `session` | `once`). Eyni anda bir aktiv kampaniya.
- `GET /popup` — aktiv və tarix aralığında olan. Göstərmə tezliyi brauzerdə idarə olunur.
- "Qeydiyyatdan keç, 10 AZN bonus" kimi təkliflər üçün backend-də bonusun hesaba yazılması lazımdır.

### 18. Axtarış paneli və story-lər
- Ana səhifədə Jolly Tour üslubunda axtarış: kateqoriya tabları (qalacaq yer, turlar, təcrübələr, restoranlar, görməli yerlər, nəqliyyat, fərdi səyahət), şəhər, giriş-çıxış tarixi, adam sayı. Tarix və adam sayı rezerv formasına avtomatik keçir.
- Story dairələri avtomatik qurulur (endirimli turlar, AzTourism turları, tərəfdaş turları, təcrübələr, nəqliyyat, kep tələbə, bu gün). Əlavə story-lər: cədvəl `stories` (id, group, title{}, media, mediaType image|video, link, active, order), `GET /stories`, admin CRUD.
- Video story-lər üçün fayl saxlama (mp4, maks. 30 san.) lazımdır.

### 19. İnteraktiv Azərbaycan xəritəsi və bölgələr
- `js/regions-data.js`: 14 iqtisadi rayon və 74 rayon/şəhər (sərhədlər: geoBoundaries, CC BY 4.0, sadələşdirilmiş). Saytda `#/regions` → `#/region/:id` → `#/district/:id`.
- Hazırda yalnız Şuşa və Xankəndi üzrə obyektlər var. Digər rayonlar üçün: məkanlar cədvəlinə `district` sahəsi əlavə edin (`categoryData` açarları `kateqoriya_rayon` formatındadır, məs. `hotels_quba`), `GET /places?district=quba`.
- Rayon kartlarının şəkilləri: `images/regions/<rayon-id>.jpg` (məs. `images/regions/quba.jpg`). Real foto olmalıdır.

### 20. Real məzmun
- Şəkli olmayan məkanlarda Sİ və ya cizgi şəkli göstərilmir: "Şəkil tezliklə əlavə olunacaq" yazılı neytral kart çıxır. Real şəkillər `images/` qovluğuna məkanın id-si ilə qoyulmalıdır (`<id>-1.jpg`).
- Detal səhifəsində şəkil kəsilmədən göstərilir (boşluq bulanıq fonla doldurulur).
- Səsli bələdçi mətnləri hələ qaralamadır, tarixçi yoxlamalıdır.

### 21. Admin və biznes panelləri 3 dildə
- `js/panel-i18n.js` — panellərin AZ / EN / RU tərcüməsi. Yeni mətn əlavə edəndə lüğətə sətir əlavə edin. Seçim `localStorage: azt_panel_lang`.
