-- Çinar Hotel (Xankəndi) məkanını mövcud bazaya əlavə edir. Mənbə: js/data.js, id: cinar-hotel
-- Supabase → SQL Editor-da işlədin. Təkrar işlətmək təhlükəsizdir: məkan artıq varsa, heç nə dəyişmir
-- (adminin etdiyi düzəlişlər də qorunur).
insert into public.places (cat_key, id, hidden, data)
values ('hotels_xankendi', 'cinar-hotel', false, $cinar${
  "img": "images/cinar-hotel-1.jpg",
  "gallery": [
    "images/cinar-hotel-1.jpg",
    "images/cinar-hotel-2.jpg",
    "images/cinar-hotel-3.jpg"
  ],
  "name": {
    "AZ": "Çinar Hotel",
    "ENG": "Chinar Hotel",
    "RU": "Отель Чинар"
  },
  "short": {
    "AZ": "Xankəndinin mərkəzində 3 ulduzlu otel, səhər yeməyi daxil.",
    "ENG": "3-star hotel in central Khankendi, breakfast included.",
    "RU": "3-звёздочный отель в центре Ханкенди, завтрак включён."
  },
  "desc": {
    "AZ": "Çinar Hotel Xankəndinin mərkəzinə yaxın yerləşən 3 ulduzlu oteldir. Oteldə 40 otaq, restoran və lounge bar var. Səhər yeməyi (açıq bufet) qiymətə daxildir. Qəbul 24 saat işləyir, pulsuz Wi-Fi var, otel tamamilə siqaretsizdir.",
    "ENG": "Chinar Hotel is a 3-star hotel close to the centre of Khankendi. It has 40 rooms, a restaurant and a lounge bar. A buffet breakfast is included. The reception is open 24 hours, Wi-Fi is free and the hotel is non-smoking.",
    "RU": "Отель Чинар — 3-звёздочный отель недалеко от центра Ханкенди. В отеле 40 номеров, ресторан и лаунж-бар. Завтрак «шведский стол» включён. Ресепшен работает круглосуточно, Wi-Fi бесплатный, курение запрещено."
  },
  "phones": []
}$cinar$::jsonb)
on conflict (cat_key, id) do nothing;

-- Yoxlama: 1 sətir qayıtmalıdır
select cat_key, id, hidden, data -> 'name' ->> 'AZ' as ad from public.places where id = 'cinar-hotel';
