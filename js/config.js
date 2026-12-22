// =====================================================================
// SAYTIN PARAMETRLƏRİ
// =====================================================================
// Bu e-poçtla daxil olan istifadəçinin kabinetində "Admin panel" keçidi görünür (demo, real təhlükəsizlik deyil)
const ADMIN_EMAILS = ['admin@azturizm.az'];

// Real Sİ üçün öz serverinin ünvanı: POST {question, lang} -> {answer}.
// Boşdursa: Admin paneldə yazılmış Gemini açarı (yalnız test) və ya daxili köməkçi işləyir.
const AI_ENDPOINT = '';

// Google ilə giriş (Supabase Auth). Publishable açar açıqdır, brauzerdə ola bilər.
// SECRET açarı bura HEÇ VAXT yazmayın. Backend saytı özü paylayanda açar backend/.env-dən götürülür.
const SUPABASE_URL = 'https://nnblttlpmpgqataooeql.supabase.co';
const SUPABASE_PUBLISHABLE_KEY = '';

// Google Maps Embed API açarı (console.cloud.google.com → "Maps Embed API").
// Boşdursa: açarsız Google xəritəsi (ad ilə axtarış) göstərilir.
const GOOGLE_MAPS_KEY = '';
