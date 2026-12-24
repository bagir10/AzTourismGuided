// =====================================================================
// DEMO DATA — yalnız TEST rejimi üçün (api.js-də API_BASE boş olanda).
// Real şirkətlər, qiymətlər və proqramlar deyil. Server qoşulanda bu fayl istifadə olunmur.
// Demo biznes hesabları (biznes.html üçün), parol hamısında: demo123
//   qarabag@demo.az · susa@demo.az · zefer@demo.az (tur şirkətləri), dagevi@demo.az (qonaq evi)
// =====================================================================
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
      ] }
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
      program: [['1-ci gün', 'parks_xankendi', 'xankendi-zefer-parki'], ['1-ci gün', 'landmarks_xankendi', 'xankendi-medeniyyet-merkezi'], ['2-ci gün', 'landmarks_susa', 'susa-susa-qalasi'], ['2-ci gün', 'parks_susa', 'susa-cidir-duzu']] },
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

  // Yol yoldaşı elanları (uydurma adlar). inDays: bu gündən neçə gün sonra başlayır
  buddies: [
    { id: 'bp-demo-1', name: 'Aysel (demo)', userEmail: 'demo-aysel@demo.az', fromCity: 'Bakı', city: 'xankendi', inDays: 12, days: 3, people: 3, transport: 'car', budget: 'mid',
      note: 'Xankəndinə 3 günlük gedirəm, tarixi yerləri gəzib dincəlmək istəyirəm, yol yoldaşı axtarıram.' },
    { id: 'bp-demo-2', name: 'Murad (demo)', userEmail: 'demo-murad@demo.az', fromCity: 'Gəncə', city: 'susa', inDays: 20, days: 2, people: 1, transport: 'bus', budget: 'low',
      note: 'Şuşada qala, Cıdır düzü və ev-muzeyləri görmək istəyirəm. Avtobusla gedirəm.' },
    { id: 'bp-demo-3', name: 'Leyla (demo)', userEmail: 'demo-leyla@demo.az', fromCity: 'Sumqayıt', city: 'both', inDays: 30, days: 4, people: 2, transport: 'share', budget: 'amount', budgetAmount: 300,
      note: 'Foto çəkməyi sevənlər üçün: Şuşa və Xankəndi, yol xərcini bölüşürük.' }
  ],

  // "Bu gün" bölməsi (uydurma nümunələr). Vaxtı keçəndə API.init tarixləri yeniləyir ki, demo boş qalmasın.
  // from/to: Bakı vaxtı ilə saat; hours: indidən neçə saat etibarlıdır
  events: [
    { id: 'ev-demo-1', city: 'susa', type: 'exhibition', from: '10:00', to: '20:00', price: 0, venue: 'Şuşa', source: 'Demo nümunə',
      title: { AZ: 'Rəsm sərgisi (demo)', ENG: 'Painting exhibition (demo)', RU: 'Выставка живописи (демо)' } },
    { id: 'ev-demo-2', city: 'xankendi', type: 'concert', from: '19:00', to: '21:00', price: 10, venue: 'Xankəndi', source: 'Demo nümunə',
      title: { AZ: 'Muğam axşamı (demo)', ENG: 'Mugham evening (demo)', RU: 'Вечер мугама (демо)' } }
  ],
  roadAlerts: [
    { id: 'ra-demo-1', city: 'susa', type: 'fog', hours: 24, source: 'Demo nümunə',
      title: { AZ: 'Dağ yolunda duman (demo)', ENG: 'Fog on the mountain road (demo)', RU: 'Туман на горной дороге (демо)' },
      desc: { AZ: 'Bu, real xəbər deyil: yol xəbərinin necə göründüyünü göstərən nümunədir.', ENG: 'Not a real alert: an example of how road news looks.', RU: 'Это не реальное сообщение, а пример того, как выглядят новости о дорогах.' } },
    { id: 'ra-demo-2', city: 'xankendi', type: 'repair', hours: 24, source: 'Demo nümunə',
      title: { AZ: 'Yolda təmir işləri (demo)', ENG: 'Road works (demo)', RU: 'Ремонт дороги (демо)' },
      desc: { AZ: 'Bu, real xəbər deyil: yol xəbərinin necə göründüyünü göstərən nümunədir.', ENG: 'Not a real alert: an example of how road news looks.', RU: 'Это не реальное сообщение, а пример того, как выглядят новости о дорогах.' } }
  ],

  zones: []
};
