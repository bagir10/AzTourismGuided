// =====================================================================
// DEMO DATA — yalnız TEST rejimi üçün (api.js-də API_BASE boş olanda).
// Real şirkətlər, qiymətlər və proqramlar deyil. Server qoşulanda bu fayl istifadə olunmur.
// Demo biznes hesabları (biznes.html üçün), parol hamısında: demo123
//   qarabag@demo.az · susa@demo.az · zefer@demo.az (tur şirkətləri), dagevi@demo.az (qonaq evi)
//   usta@demo.az (mini-təcrübələr), aysel@demo.az · murad@demo.az (kep tələbələr — uydurma nümunə profillər)
//   vito1@demo.az · vito2@demo.az (8 nəfərlik Vito — nümunə elanlar)
// =====================================================================
const DEMO_DAY = n => { const d = new Date(); d.setDate(d.getDate() + n); return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0'); };
const DEMO = {
  businesses: [
    { id: 'biz-demo-qarabag', type: 'tour', name: 'Qarabağ Tur (demo)', city: 'xankendi', email: 'qarabag@demo.az', phone: '+994 50 000 00 01', instagram: '',
      desc: { AZ: 'Xankəndi və Şuşa üzrə qrup və fərdi turlar təşkil edən demo tur şirkəti.', ENG: 'A demo tour company organising group and private tours in Khankendi and Shusha.', RU: 'Демо-турфирма: групповые и индивидуальные туры по Ханкенди и Шуше.' } },
    { id: 'biz-demo-susa', type: 'tour', name: 'Şuşa Səyahət (demo)', city: 'susa', email: 'susa@demo.az', phone: '+994 50 000 00 02', instagram: '',
      desc: { AZ: 'Şuşanın tarixi və musiqi irsi üzrə ixtisaslaşmış demo turoperator.', ENG: 'A demo tour operator specialising in Shusha history and musical heritage.', RU: 'Демо-туроператор, специализирующийся на истории и музыкальном наследии Шуши.' } },
    { id: 'biz-demo-zefer', type: 'operator', name: 'Zəfər Travel (demo)', city: 'xankendi', email: 'zefer@demo.az', phone: '+994 50 000 00 03', instagram: '',
      desc: { AZ: 'Bakıdan çıxışlı çoxgünlük Qarabağ turları təşkil edən demo turoperator.', ENG: 'A demo tour operator running multi-day Karabakh tours from Baku.', RU: 'Демо-туроператор многодневных туров по Карабаху из Баку.' } },
    { id: 'biz-demo-dagevi', type: 'guesthouse', name: 'Dağ evi qonaq evi (demo)', city: 'susa', email: 'dagevi@demo.az', phone: '+994 50 000 00 04', instagram: '',
      desc: { AZ: 'Şuşada ailəvi qonaq evi: ev yeməkləri, həyət və dağ mənzərəsi. Bu, biznes panelinin necə işlədiyini göstərmək üçün demo nümunədir.', ENG: 'A family guesthouse in Shusha with home-cooked food, a yard and mountain views. A demo example showing how the business panel works.', RU: 'Семейный гостевой дом в Шуше: домашняя еда, двор и вид на горы. Демо-пример работы бизнес-панели.' },
      services: [
        { id: 's1', name: { AZ: 'İkinəfərlik otaq', ENG: 'Double room', RU: 'Двухместный номер' }, price: 60, unit: { AZ: 'gecə', ENG: 'night', RU: 'ночь' }, desc: { AZ: 'Səhər yeməyi daxil', ENG: 'Breakfast included', RU: 'Завтрак включён' } },
        { id: 's2', name: { AZ: 'Ailə otağı (4 nəfər)', ENG: 'Family room (4 people)', RU: 'Семейный номер (4 чел.)' }, price: 95, unit: { AZ: 'gecə', ENG: 'night', RU: 'ночь' }, desc: { AZ: 'Səhər yeməyi daxil', ENG: 'Breakfast included', RU: 'Завтрак включён' } },
        { id: 's3', name: { AZ: 'Ev şam yeməyi', ENG: 'Home-cooked dinner', RU: 'Домашний ужин' }, price: 15, unit: { AZ: 'nəfər', ENG: 'person', RU: 'чел.' }, desc: { AZ: 'Yerli mətbəx', ENG: 'Local cuisine', RU: 'Местная кухня' } }
      ], hours: '08:00-23:00' },
    { id: 'biz-demo-usta', type: 'host', name: 'Qarabağ ustaları (demo)', city: 'susa', email: 'usta@demo.az', phone: '+994 50 000 00 05',
      desc: { AZ: 'Muğam, xalça, mətbəx və təbiət gəzintisi üzrə mini-təcrübələr təşkil edən demo nümunə.', ENG: 'A demo host running mini-experiences: mugham, carpets, cuisine and nature walks.', RU: 'Демо-организатор мини-впечатлений: мугам, ковры, кухня и прогулки на природе.' } },
    { id: 'biz-demo-aysel', type: 'student', name: 'Aysel (demo)', city: 'susa', email: 'aysel@demo.az', phone: '+994 50 000 00 06', university: 'Qarabağ Universiteti', faculty: 'Turizm', course: '3', languages: ['AZ', 'ENG'],
      desc: { AZ: 'Nümunə profil. Şuşanın tarixi məhəllələrini gəzməyi və qonaqlarla söhbət etməyi sevirəm.', ENG: 'Sample profile. I love walking the historic quarters of Shusha and chatting with guests.', RU: 'Пример профиля. Люблю гулять по историческим кварталам Шуши и общаться с гостями.' } },
    { id: 'biz-demo-vito1', type: 'transport', name: 'Vito Bakı–Şuşa (demo)', contactName: 'Nümunə sürücü', city: 'susa', email: 'vito1@demo.az', phone: '+994 50 000 00 08', whatsapp: '+994500000008',
      vehicle: 'Mercedes-Benz Vito', seats: 8, route: { AZ: 'Bakı → Xankəndi → Şuşa (hər gün səhər)', ENG: 'Baku → Khankendi → Shusha (every morning)', RU: 'Баку → Ханкенди → Шуша (каждое утро)' },
      desc: { AZ: 'Nümunə elan: nəqliyyat bölməsinin necə görünəcəyini göstərir. Real sürücülər biznes paneldən qeydiyyatdan keçəndən sonra burada görünəcək.', ENG: 'Sample listing showing how the transport section will look. Real drivers will appear here after they register in the business panel.', RU: 'Пример объявления: так будет выглядеть раздел транспорта. Реальные водители появятся после регистрации в бизнес-панели.' } },
    { id: 'biz-demo-vito2', type: 'transport', name: 'Vito Xankəndi (demo)', contactName: 'Nümunə sürücü', city: 'xankendi', email: 'vito2@demo.az', phone: '+994 50 000 00 09', whatsapp: '+994500000009',
      vehicle: 'Mercedes-Benz Vito', seats: 8, route: { AZ: 'Xankəndi daxili və Xankəndi ↔ Şuşa, sifarişlə', ENG: 'Within Khankendi and Khankendi ↔ Shusha, on request', RU: 'По Ханкенди и Ханкенди ↔ Шуша, по заказу' },
      desc: { AZ: 'Nümunə elan. Qrup turları və hava limanı transferi üçün.', ENG: 'Sample listing. For group tours and airport transfers.', RU: 'Пример объявления. Для групповых туров и трансфера из аэропорта.' } },
    { id: 'biz-demo-murad', type: 'student', name: 'Murad (demo)', city: 'xankendi', email: 'murad@demo.az', phone: '+994 50 000 00 07', university: 'Qarabağ Universiteti', faculty: 'Tarix', course: '2', languages: ['AZ', 'RU'],
      desc: { AZ: 'Nümunə profil. Xankəndi və ətrafında yol yoldaşlığı edirəm, rus dilində də danışıram.', ENG: 'Sample profile. I accompany visitors in and around Khankendi and also speak Russian.', RU: 'Пример профиля. Сопровождаю гостей по Ханкенди и окрестностям, говорю по-русски.' } }
  ],

  // owner: 'azturizm' = bizim gündəlik turlar; başqa id = tur şirkətinin paketi
  tours: [
    { id: 'az-susa-day', owner: 'azturizm', city: 'susa', days: 1, hours: '09:30–17:00', price: 45, schedule: { AZ: 'Hər gün', ENG: 'Daily', RU: 'Ежедневно' },
      title: { AZ: 'Şuşa bir gündə: qala şəhər', ENG: 'Shusha in one day: the fortress city', RU: 'Шуша за один день: город-крепость' },
      desc: { AZ: 'Bələdçi ilə Şuşa qalası, Gəncə qapısı, Yuxarı Gövhər ağa məscidi və tarixi məhəllələr. Nahar yerli restoranda.', ENG: 'A guided walk through Shusha fortress, the Ganja Gate, the Upper Govhar Agha Mosque and the old quarters, with lunch at a local restaurant.', RU: 'Экскурсия с гидом: крепость Шуши, Гянджинские ворота, мечеть Юхары Говхар-ага и старые кварталы. Обед в местном ресторане.' },
      includes: { AZ: ['Bələdçi (AZ/EN/RU)', 'Nahar', 'Şəhərdaxili nəqliyyat'], ENG: ['Guide (AZ/EN/RU)', 'Lunch', 'Transport in the city'], RU: ['Гид (AZ/EN/RU)', 'Обед', 'Транспорт по городу'] },
      excludes: { AZ: ['Bakıdan yol', 'Şəxsi xərclər'], ENG: ['Travel from Baku', 'Personal expenses'], RU: ['Дорога из Баку', 'Личные расходы'] },
      meeting: { AZ: 'Şuşa, mərkəzi meydan', ENG: 'Shusha, central square', RU: 'Шуша, центральная площадь' },
      program: [['09:30', 'landmarks_susa', 'susa-susa-qalasi'], ['10:30', 'landmarks_susa', 'susa-gence-qapisi'], ['11:30', 'landmarks_susa', 'susa-yuxari-govher-aga-mescidi'], ['13:00', 'restaurants_susa', 'susa-shusha-qala'], ['14:30', 'landmarks_susa', 'susa-mehamandarovlarin-malikane-kompleksi'], ['16:00', 'landmarks_susa', 'susa-bulaq-xan-qizi']] },
    { id: 'az-music', owner: 'azturizm', city: 'susa', days: 1, hours: '10:00–16:00', price: 40, schedule: { AZ: 'Çərşənbə, Cümə, Bazar', ENG: 'Wed, Fri, Sun', RU: 'Ср, Пт, Вс' },
      title: { AZ: 'Musiqi irsi: Üzeyir bəy, Bülbül, Natəvan', ENG: 'Musical heritage: Uzeyir bey, Bulbul, Natavan', RU: 'Музыкальное наследие: Узеир-бек, Бюльбюль, Натаван' },
      desc: { AZ: 'Şuşanın musiqi tarixinə həsr olunmuş tur: ev-muzeylər, büstlər və Xan qızı bulağı.', ENG: 'A tour dedicated to Shusha\'s musical history: house museums, busts and the Khan Gizi spring.', RU: 'Тур, посвящённый музыкальной истории Шуши: дома-музеи, бюсты и родник Хан гызы.' },
      includes: { AZ: ['Bələdçi', 'Muzey girişləri', 'Çay süfrəsi'], ENG: ['Guide', 'Museum entries', 'Tea break'], RU: ['Гид', 'Входные билеты', 'Чаепитие'] },
      excludes: { AZ: ['Nahar'], ENG: ['Lunch'], RU: ['Обед'] },
      meeting: { AZ: 'Şuşa, Üzeyir Hacıbəylinin ev muzeyi', ENG: 'Shusha, Uzeyir Hajibeyli House Museum', RU: 'Шуша, дом-музей Узеира Гаджибейли' },
      program: [['10:00', 'landmarks_susa', 'susa-uzeyir-hacibeylinin-ev-muzeyi'], ['11:00', 'landmarks_susa', 'susa-bulbulun-evi'], ['12:00', 'landmarks_susa', 'susa-xan-qizi-natevanin-evi'], ['13:30', 'landmarks_susa', 'susa-uzeyir-hacibeyovun-bustu'], ['14:30', 'parks_susa', 'susa-xan-bagi-tut-bagi']] },
    { id: 'az-nature', owner: 'azturizm', city: 'susa', days: 1, hours: '15:00–20:00', price: 30, schedule: { AZ: 'Hər gün (aprel–oktyabr)', ENG: 'Daily (April–October)', RU: 'Ежедневно (апрель–октябрь)' },
      title: { AZ: 'Cıdır düzü və gün batımı', ENG: 'Jidir Plain at sunset', RU: 'Джыдыр дюзю на закате' },
      desc: { AZ: 'Cıdır düzündə gəzinti, Daşaltı dərəsinin mənzərəsi, İsa bulağı və gün batımı.', ENG: 'A walk on Jidir Plain with views of the Dashalti gorge, Isa spring and the sunset.', RU: 'Прогулка по Джыдыр дюзю с видом на ущелье Дашалты, родник Иса и закат.' },
      includes: { AZ: ['Bələdçi', 'Nəqliyyat', 'Yüngül qəlyanaltı'], ENG: ['Guide', 'Transport', 'Light snack'], RU: ['Гид', 'Транспорт', 'Лёгкий перекус'] },
      excludes: { AZ: ['Şam yeməyi'], ENG: ['Dinner'], RU: ['Ужин'] },
      meeting: { AZ: 'Şuşa, mərkəzi meydan', ENG: 'Shusha, central square', RU: 'Шуша, центральная площадь' },
      program: [['15:00', 'parks_susa', 'susa-cidir-duzu'], ['16:30', 'landmarks_susa', 'susa-ibrahim-xanin-burcu'], ['17:30', 'landmarks_susa', 'susa-isa-bulagi'], ['19:00', 'parks_susa', 'susa-cidir-duzu']] },
    { id: 'az-xankendi', owner: 'azturizm', city: 'xankendi', days: 1, hours: '10:00–15:00', price: 35, schedule: { AZ: 'Hər gün', ENG: 'Daily', RU: 'Ежедневно' },
      title: { AZ: 'Yeni Xankəndi: şəhər turu', ENG: 'New Khankendi: city tour', RU: 'Новый Ханкенди: обзорный тур' },
      desc: { AZ: 'Zəfər parkı və Zəfər tağı, Mədəniyyət mərkəzi, Konqres mərkəzi və Qarabağ Universiteti.', ENG: 'Victory Park and the Victory Arch, the Culture Center, the Congress Center and Karabakh University.', RU: 'Парк Победы и Арка Победы, Культурный центр, Конгресс-центр и Карабахский университет.' },
      includes: { AZ: ['Bələdçi', 'Nahar', 'Nəqliyyat'], ENG: ['Guide', 'Lunch', 'Transport'], RU: ['Гид', 'Обед', 'Транспорт'] },
      excludes: { AZ: ['Şəxsi xərclər'], ENG: ['Personal expenses'], RU: ['Личные расходы'] },
      meeting: { AZ: 'Xankəndi, Zəfər parkının girişi', ENG: 'Khankendi, Victory Park entrance', RU: 'Ханкенди, вход в Парк Победы' },
      program: [['10:00', 'parks_xankendi', 'xankendi-zefer-parki'], ['11:30', 'landmarks_xankendi', 'xankendi-medeniyyet-merkezi'], ['12:30', 'restaurants_xankendi', 'eyvan-restoran'], ['13:45', 'landmarks_xankendi', 'xankendi-konqres-merkezi'], ['14:30', 'landmarks_xankendi', 'qarabag-universiteti']] },

    { id: 'co-qarabag-2d', owner: 'biz-demo-qarabag', city: 'both', days: 2, hours: '', price: 180, schedule: { AZ: 'Hər şənbə', ENG: 'Every Saturday', RU: 'Каждую субботу' },
      title: { AZ: 'Qarabağ: 2 gün, 1 gecə', ENG: 'Karabakh: 2 days, 1 night', RU: 'Карабах: 2 дня, 1 ночь' },
      desc: { AZ: 'Birinci gün Xankəndi, ikinci gün Şuşa. Hoteldə gecələmə və bütün yeməklər daxil.', ENG: 'Day one in Khankendi, day two in Shusha. Hotel night and all meals included.', RU: 'Первый день — Ханкенди, второй — Шуша. Ночь в отеле и всё питание включены.' },
      includes: { AZ: ['Hotel (1 gecə)', 'Bütün yeməklər', 'Bələdçi', 'Nəqliyyat'], ENG: ['Hotel (1 night)', 'All meals', 'Guide', 'Transport'], RU: ['Отель (1 ночь)', 'Всё питание', 'Гид', 'Транспорт'] },
      excludes: { AZ: ['Bakıdan yol'], ENG: ['Travel from Baku'], RU: ['Дорога из Баку'] },
      meeting: { AZ: 'Xankəndi', ENG: 'Khankendi', RU: 'Ханкенди' },
      program: [['1-ci gün', 'parks_xankendi', 'xankendi-zefer-parki'], ['1-ci gün', 'landmarks_xankendi', 'xankendi-medeniyyet-merkezi'], ['2-ci gün', 'landmarks_susa', 'susa-susa-qalasi'], ['2-ci gün', 'parks_susa', 'susa-cidir-duzu']],
      lastMinute: { date: DEMO_DAY(2), percent: 30, seats: 4 } },
    { id: 'co-susa-weekend', owner: 'biz-demo-susa', city: 'susa', days: 2, hours: '', price: 210, schedule: { AZ: 'Həftəsonları', ENG: 'Weekends', RU: 'По выходным' },
      title: { AZ: 'Şuşa həftəsonu: tarix və musiqi', ENG: 'Shusha weekend: history and music', RU: 'Выходные в Шуше: история и музыка' },
      desc: { AZ: 'İki gün Şuşada: qala, məscidlər, ev-muzeylər və Cıdır düzü. Qonaq evində gecələmə.', ENG: 'Two days in Shusha: the fortress, mosques, house museums and Jidir Plain. Night in a guesthouse.', RU: 'Два дня в Шуше: крепость, мечети, дома-музеи и Джыдыр дюзю. Ночь в гостевом доме.' },
      includes: { AZ: ['Qonaq evi (1 gecə)', 'Səhər və şam yeməyi', 'Bələdçi'], ENG: ['Guesthouse (1 night)', 'Breakfast and dinner', 'Guide'], RU: ['Гостевой дом (1 ночь)', 'Завтрак и ужин', 'Гид'] },
      excludes: { AZ: ['Nahar', 'Nəqliyyat'], ENG: ['Lunch', 'Transport'], RU: ['Обед', 'Транспорт'] },
      meeting: { AZ: 'Şuşa', ENG: 'Shusha', RU: 'Шуша' },
      program: [['1-ci gün', 'landmarks_susa', 'susa-susa-qalasi'], ['1-ci gün', 'landmarks_susa', 'susa-yuxari-govher-aga-mescidi'], ['2-ci gün', 'landmarks_susa', 'susa-uzeyir-hacibeylinin-ev-muzeyi'], ['2-ci gün', 'parks_susa', 'susa-cidir-duzu']] },
    { id: 'co-zefer-3d', owner: 'biz-demo-zefer', city: 'both', days: 3, hours: '', price: 340, schedule: { AZ: 'Ayda 2 dəfə', ENG: 'Twice a month', RU: 'Дважды в месяц' },
      title: { AZ: 'Bakı → Qarabağ: 3 günlük tur', ENG: 'Baku → Karabakh: 3-day tour', RU: 'Баку → Карабах: 3-дневный тур' },
      desc: { AZ: 'Bakıdan avtobusla çıxış, Xankəndi və Şuşada 2 gecə, bütün ekskursiyalar.', ENG: 'Departure from Baku by bus, 2 nights in Khankendi and Shusha, all excursions.', RU: 'Выезд из Баку на автобусе, 2 ночи в Ханкенди и Шуше, все экскурсии.' },
      includes: { AZ: ['Bakıdan nəqliyyat', 'Hotel (2 gecə)', 'Səhər yeməkləri', 'Bələdçi'], ENG: ['Transport from Baku', 'Hotel (2 nights)', 'Breakfasts', 'Guide'], RU: ['Транспорт из Баку', 'Отель (2 ночи)', 'Завтраки', 'Гид'] },
      excludes: { AZ: ['Nahar və şam'], ENG: ['Lunch and dinner'], RU: ['Обед и ужин'] },
      meeting: { AZ: 'Bakı', ENG: 'Baku', RU: 'Баку' },
      program: [['1-ci gün', 'parks_xankendi', 'xankendi-zefer-parki'], ['2-ci gün', 'landmarks_susa', 'susa-susa-qalasi'], ['2-ci gün', 'parks_susa', 'susa-cidir-duzu'], ['3-cü gün', 'landmarks_xankendi', 'qirxqiz-dagi']] }
  ],

  // Mini-təcrübələr (kind: 'experience'). Qiymətlər təxminidir, ustalarla razılaşdırılmalıdır.
  experiences: [
    { id: 'ex-mugam', kind: 'experience', owner: 'biz-demo-usta', city: 'susa', durationH: 1.5, price: 25, seats: 12, language: 'AZ, EN',
      title: { AZ: 'Muğam axşamı, çay süfrəsi ilə', ENG: 'Mugham evening with tea', RU: 'Вечер мугама с чаепитием' },
      desc: { AZ: 'Canlı muğam ifası və Qarabağ çay süfrəsi. İfaçılar muğamın quruluşu haqqında qısa danışır.', ENG: 'Live mugham performance with a Karabakh tea table. The musicians briefly explain how mugham is built.', RU: 'Живое исполнение мугама и карабахское чаепитие. Музыканты кратко рассказывают о строении мугама.' },
      includes: { AZ: ['Canlı ifa', 'Çay və şirniyyat'], ENG: ['Live performance', 'Tea and sweets'], RU: ['Живое исполнение', 'Чай и сладости'] },
      meeting: { AZ: 'Şuşa, mərkəzi meydan', ENG: 'Shusha, central square', RU: 'Шуша, центральная площадь' },
      cancel: { AZ: '24 saat əvvələ qədər pulsuz ləğv', ENG: 'Free cancellation up to 24 hours before', RU: 'Бесплатная отмена за 24 часа' }, schedule: { AZ: 'Cümə və şənbə, 19:00', ENG: 'Fri and Sat, 19:00', RU: 'Пт и Сб, 19:00' }, program: [] },
    { id: 'ex-carpet', kind: 'experience', owner: 'biz-demo-usta', city: 'susa', durationH: 2, price: 30, seats: 6, language: 'AZ, RU',
      title: { AZ: 'Xalça toxumağa giriş', ENG: 'Introduction to carpet weaving', RU: 'Введение в ковроткачество' },
      desc: { AZ: 'Usta ilə dəzgah arxasında ilk düyünlər, Qarabağ xalçalarının naxışları haqqında söhbət.', ENG: 'Your first knots at the loom with a master, and a talk about Karabakh carpet patterns.', RU: 'Первые узелки за станком с мастером и рассказ об узорах карабахских ковров.' },
      includes: { AZ: ['Materiallar', 'Kiçik suvenir'], ENG: ['Materials', 'Small souvenir'], RU: ['Материалы', 'Небольшой сувенир'] },
      meeting: { AZ: 'Rezervdən sonra göndəriləcək', ENG: 'Sent after booking', RU: 'Сообщается после бронирования' },
      cancel: { AZ: '24 saat əvvələ qədər pulsuz ləğv', ENG: 'Free cancellation up to 24 hours before', RU: 'Бесплатная отмена за 24 часа' }, schedule: { AZ: 'Hər gün, 11:00', ENG: 'Daily, 11:00', RU: 'Ежедневно, 11:00' }, program: [] },
    { id: 'ex-cooking', kind: 'experience', owner: 'biz-demo-usta', city: 'susa', durationH: 3, price: 40, seats: 8, language: 'AZ, EN, RU',
      title: { AZ: 'Qarabağ mətbəxi dərsi və nahar', ENG: 'Karabakh cooking class and lunch', RU: 'Урок карабахской кухни и обед' },
      desc: { AZ: 'Yerli aşpazla birlikdə ənənəvi yeməklər hazırlayır, sonra birlikdə nahar edirsiniz.', ENG: 'Cook traditional dishes with a local chef, then sit down to lunch together.', RU: 'Готовите традиционные блюда с местным поваром, затем вместе обедаете.' },
      includes: { AZ: ['Ərzaq', 'Nahar', 'Reseptlər'], ENG: ['Ingredients', 'Lunch', 'Recipes'], RU: ['Продукты', 'Обед', 'Рецепты'] },
      meeting: { AZ: 'Rezervdən sonra göndəriləcək', ENG: 'Sent after booking', RU: 'Сообщается после бронирования' },
      cancel: { AZ: '48 saat əvvələ qədər pulsuz ləğv', ENG: 'Free cancellation up to 48 hours before', RU: 'Бесплатная отмена за 48 часов' }, schedule: { AZ: 'Çərşənbə və bazar, 12:00', ENG: 'Wed and Sun, 12:00', RU: 'Ср и Вс, 12:00' }, program: [] },
    { id: 'ex-nature', kind: 'experience', owner: 'biz-demo-usta', city: 'susa', durationH: 2, price: 20, seats: 10, language: 'AZ, EN', nature: true,
      title: { AZ: 'Bələdçi ilə təbiət və foto gəzintisi', ENG: 'Guided nature and photo walk', RU: 'Прогулка на природе и фото с гидом' },
      desc: { AZ: 'Cıdır düzü ətrafında rəsmi icazəli marşrutla gəzinti və mənzərə fotoları üçün məsləhətlər.', ENG: 'A walk on an officially permitted route around Jidir Plain with tips for landscape photos.', RU: 'Прогулка по официально разрешённому маршруту у Джыдыр дюзю и советы по пейзажной съёмке.' },
      includes: { AZ: ['Bələdçi', 'Foto məsləhətləri'], ENG: ['Guide', 'Photo tips'], RU: ['Гид', 'Советы по съёмке'] },
      meeting: { AZ: 'Cıdır düzü, giriş', ENG: 'Jidir Plain, entrance', RU: 'Джыдыр дюзю, вход' },
      cancel: { AZ: 'Pis havada pulsuz ləğv', ENG: 'Free cancellation in bad weather', RU: 'Бесплатная отмена в плохую погоду' }, schedule: { AZ: 'Hər gün, 16:00 (aprel–oktyabr)', ENG: 'Daily, 16:00 (April–October)', RU: 'Ежедневно, 16:00 (апрель–октябрь)' }, program: [['16:00', 'parks_susa', 'susa-cidir-duzu']] }
  ],

  // Pop-up kampaniya nümunəsi (admin paneldən dəyişdirilir və ya söndürülür)
  popups: [
    { id: 'pp-demo-deals', active: true, every: 'day', link: '#/tours?tab=deals', image: 'images/hero.jpg',
      title: { AZ: 'Son an turları: 50%-ə qədər endirim', ENG: 'Last-minute tours: up to 50% off', RU: 'Горящие туры: скидки до 50%' },
      text: { AZ: 'Tur şirkətləri boş qalan yerləri başlamağa 1–3 gün qalmış endirimlə satır. Yerlər məhduddur!', ENG: 'Tour companies sell their last free seats at a discount 1–3 days before departure. Limited seats!', RU: 'Турфирмы продают оставшиеся места со скидкой за 1–3 дня до начала. Мест мало!' },
      btn: { AZ: 'Endirimlərə bax', ENG: 'See the deals', RU: 'Смотреть скидки' } }
  ],

  news: [
    { id: 'n-demo-1', kind: 'event', city: 'susa', title: { AZ: 'DEMO: Muğam axşamı', ENG: 'DEMO: Mugham evening', RU: 'ДЕМО: Вечер мугама' }, place: 'Şuşa', price: '', startAt: null, source: 'Demo', demo: true },
    { id: 'n-demo-2', kind: 'road', city: 'xankendi', title: { AZ: 'DEMO: Səhər saatlarında dumanlı ola bilər', ENG: 'DEMO: Possible fog in the morning', RU: 'ДЕМО: Утром возможен туман' }, desc: { AZ: 'Bu, nümunə xəbərdir.', ENG: 'This is a sample notice.', RU: 'Это пример новости.' }, source: 'Demo', demo: true }
  ]
};
