# AzTurizm Guide — Backend

Node.js (Express) + Supabase (PostgreSQL, `@supabase/supabase-js`). **Node 22+** tələb olunur.

## İşə salma

```bash
cd backend
npm install
cp .env.example .env     # PowerShell: copy .env.example .env
# Supabase SQL Editor-da supabase_schema.sql, supabase_migration_travel_buddy.sql, supabase_migration_today.sql supabase_migration_frontend_v2.sql və supabase_migration_districts.sql işlədin, .env-ə SUPABASE_URL və SUPABASE_SECRET_KEY yazın
npm run seed             # ilkin data + admin hesabı (parol konsola yazılır)
npm start
```

- Sayt: http://localhost:3000 · Admin: `/admin.html` · Biznes: `/biznes.html`
- API: http://localhost:3000/v1 (yoxlama: `/v1/health`)
- Testlər: `npm test`

`.env`-də `PAYMENT_WEBHOOK_SECRET` dəyərini dəyişin. Admin parolunu özünüz seçmək üçün seed-dən **əvvəl** `ADMIN_PASSWORD` yazın.

## Frontend necə qoşulur

`SERVE_FRONTEND=true` olanda server saytı özü paylayır və `api.js` / `config.js`-i göndərərkən `API_BASE='/v1'`,
`AI_ENDPOINT='/v1/ai/ask'` edir, `data.js` / `data-susa.js`-i boş göndərir: məkanlar yalnız bazadan gəlir.
Diskdəki fayllar dəyişmir (GitHub Pages test rejimində qalır).

Sayt ayrı hostinqdədirsə (indi: GitHub Pages → `https://aztourismguide.onrender.com/v1`): `js/api.js`-də `API_BASE` yazın (`AI_ENDPOINT` ondan götürülür), serverin mühit dəyişənlərində `CORS_ORIGINS`-ə saytın origin-ini əlavə edin.

## Admin girişi (vacib)

Server rejimində `/admin.html` `ADMIN_EMAIL` və seed parolu ilə daxil olmağı tələb edir
(`admin123` yalnız test rejimində işləyir).

## Sİ köməkçi (Google Gemini)

`.env`: `GEMINI_API_KEY=...` (Google AI Studio). Model: `gemini-3.5-flash-lite`, dəyişmək üçün `GEMINI_MODEL` yazın.
Təlimat `src/routes/ai.js`-dədir; məkan və turların adları bazadan əlavə olunur (10 dəqiqəlik keş).

Açar boşdursa `/v1/ai/ask` 503 qaytarır və sayt öz daxili köməkçisini işlədir.

## Ödəniş

`PAYMENT_PROVIDER=mock` yalnız **test** səhifəsidir, real pul çıxılmır (`NODE_ENV=production`-da söndürülür).
Bank seçiləndə `src/services/payments.js`-də `createSession` və `refund` bank API-si ilə əvəz olunmalıdır.
Webhook: `POST /v1/payments/webhook`, başlıq `X-Signature` = gövdənin HMAC-SHA256 (hex), gövdə `{bookingId,status:"success",amount,ref}`.

## Endpoint-lər (`/v1`)

`api.js`-in istifadə etdiyi bütün endpoint-lər, əlavə olaraq:

| Yol | Nə üçün |
|---|---|
| `GET /places`, `/places/:id`, `GET/POST /places/:id/reviews`, `DELETE /reviews/:id` | məkanlar, rəylər |
| `GET /places?city=&category=&district=` | məkan filtri. Rayon: `shusha`, `khankendi` (və ya `susa`, `xankendi`), qalanları `js/regions-data.js`-dəki id (`guba`, `shaki` ...). Başqa rayona məkan: `POST /admin/places {catKey: "hotels_guba", ...}` |
| `/blog/:slug`, `/sitemap.xml`, `/robots.txt` (`/v1`-siz) | botlar üçün hazır HTML (Open Graph, JSON-LD). Ünvanlar `PUBLIC_URL`-dən qurulur |
| `POST /routes/plan {city,days,type}` | marşrut planlayıcı |
| `POST /subscriptions`, `DELETE /subscriptions/:token` | abunəlik |
| `POST /support/messages`, `GET/DELETE /admin/support` | söhbət jurnalı |
| `GET /today` | vaxtı keçməmiş tədbirlər: `{events}` |
| `GET/POST /admin/events`, `PUT/DELETE /admin/events/:id`, `DELETE /admin/events/expired` | tədbirlər |
| `GET /reviews/summary`, `GET /admin/reviews` | reytinqlər, admin rəy siyahısı |
| `GET /admin/users`, `DELETE /admin/users/:id`, `POST /admin/users/:id/block`, `/admin/places`, `/admin/subscriptions` | admin |

## Seed

`seed/data.json` frontend-dəki `js/` qovluğunun `data.js`, `data-susa.js`, `zones-data.js`, `demo-data.js` fayllarından yaradılıb
(`npm run seed:export` ilə yenilənir). `npm run seed` mövcud yazıları dəyişmir; məkanlar və zonalar yalnız boş bazaya yazılır.
`SEED_DEMO=true` demo şirkət və turları əlavə edir (parol `demo123`) — real istifadədə `false` edin.

## Production

`NODE_ENV=production`, HTTPS (nginx və s., `TRUST_PROXY=1`), `SEED_DEMO=false`, güclü admin parolu,
Supabase ehtiyat nüsxəsi və `uploads/` qovluğunun nüsxəsi (şəkillər serverin diskindədir). E-poçt/SMS üçün `NOTIFY_WEBHOOK_URL` qoşun.

## Supabase

Server Supabase ilə gizli açar vasitəsilə işləyir (RLS-dən keçir). Açarı frontend-ə və ya git-ə qoymayın. `npm test` real bazaya toxunmur: sxemi yaddaşdakı PostgreSQL-də işlədir.

Supabase → SQL Editor: əvvəl `supabase_schema.sql`, sonra `supabase_seed.sql`, sonra seed faylının sonundakı admin əmri.
Yol yoldaşı bölməsi üçün `supabase_migration_travel_buddy.sql` işlədin (sxemdən sonra; mövcud bazaya da təhlükəsiz əlavə olunur).
"Bu gün" bölməsi üçün eyni qayda ilə `supabase_migration_today.sql` işlədin (`daily_events`, `road_alerts`).
Xəbərlər, birgə səyahət, abunə, coin, bloq, pop-up və story üçün `supabase_migration_frontend_v2.sql` işlədin (əvvəlkilərdən sonra; təkrar işlətmək təhlükəsizdir). İşlədilənə qədər bu bölmələr boş görünür, yazma əməliyyatları isə `MIGRATION_REQUIRED` (503) qaytarır.
Rayon sahəsi (`places.district`) üçün `supabase_migration_districts.sql` işlədin (təkrar işlətmək təhlükəsizdir).
Çinar Hotel üçün `supabase_seed_cinar_hotel.sql` işlədin (`supabase_seed.sql`-də yoxdur; təkrar işlətmək təhlükəsizdir).

- RLS bütün cədvəllərdə açıqdır. `anon` açarı yalnız görünən məkanları, zonaları, aktiv turları, rəyləri (user_id-siz) və təhlükəsizlik mətnini oxuya bilər.
- `service_role` açarı və baza parolu yalnız serverdə saxlanılmalıdır.
- `supabase_seed.sql` `seed/data.json`-dan yaradılır (`npm run supabase:seed-sql`).

## Google ilə giriş

1. `js/config.js` (GitHub Pages) və `backend/.env` (server saytı özü paylayanda): `SUPABASE_PUBLISHABLE_KEY=sb_publishable_...` (Supabase → Project Settings → API Keys).
2. Supabase → Authentication → URL Configuration: Site URL `https://bagir10.github.io/AzTourismGuided/`; Redirect URLs-ə saytın bütün ünvanları: `https://bagir10.github.io/AzTourismGuided/**`, `https://aztourismguide.onrender.com/**`, `http://localhost:3000/**`. Ünvan siyahıda yoxdursa, istifadəçi Google-dan sonra Site URL-ə atılır.
3. Supabase → Authentication → Providers → Google aktiv; Google Cloud-da redirect URI `https://<layihə>.supabase.co/auth/v1/callback`.

Brauzer Supabase tokenini `POST /v1/auth/oauth {accessToken}`-ə verir, server `users` ilə sinxronlaşdırıb adi sayt tokeni qaytarır.
Eyni e-poçtlu parol hesabı ilk Google girişində birləşdirilir: köhnə parol və sessiyalar ləğv olunur
(qeydiyyat ünvanı təsdiqləmədiyi üçün). Yeni parol profildən təyin edilə bilər. Admin yalnız parolla daxil olur.
