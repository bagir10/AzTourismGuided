// =====================================================================
// TƏHLÜKƏSİZLİK: aktiv qadağan və məhdudiyyətli zonalar + qaydalar
// Mənbə: "Xankəndi və Şuşa Ərazilərində Aktiv Qüvvədə Olan Qadağan Edilmiş və
// Məhdudiyyətli Zonalar (Dekabr 2026)" sənədi — rəsmi açıq mənbələr əsasında, 22.12.2026.
// Məlumatı yeniləyəndə SAFETY.updated tarixini və ZONES_VERSION rəqəmini artırın.
// Zonaları admin paneldən də redaktə etmək olar (test rejimində brauzerdə saxlanılır).
// =====================================================================
const ZONES_VERSION = 1;

// level: danger (mina/PHS) | restricted (qadağan) | caution (məhdud giriş)
// cat: mine | reserve | build | route | drone | military
const OFFICIAL_ZONES = [
  { id: 'XK-A01', level: 'caution', cat: 'mine', city: 'xankendi', area: 'Xankəndi', source: 'ANAMA / Rəsmi xəbərlər',
    title: { AZ: 'Kərkicahan qəsəbəsi (ətraf sahələr və bərpa zonaları)', ENG: 'Kerkijahan settlement (surrounding areas and restoration zones)', RU: 'Посёлок Керкиджахан (окрестности и зоны восстановления)' },
    cat_t: { AZ: 'Bərpa / Mina təhlükəsi', ENG: 'Restoration / Mine risk', RU: 'Восстановление / Минная опасность' },
    desc: { AZ: '20.12.2025-də ilk köç baş tutsa da, yaşayışa verilməmiş, təmizlənməmiş ətraf sahələrə və aktiv bərpa zonalarına kənar giriş məhduddur.', ENG: 'Although the first residents returned on 20.12.2025, outside access to uncleared surrounding areas and active restoration zones not yet open for living is restricted.', RU: 'Хотя первые жители вернулись 20.12.2025, посторонний доступ к неочищенным окрестностям и активным зонам восстановления ограничен.' } },
  { id: 'XK-A02', level: 'restricted', cat: 'build', city: 'xankendi', area: 'Xankəndi', source: 'II Dövlət Proqramı (21.12.2026)',
    title: { AZ: 'Xankəndi şəhərdaxili tikinti meydançaları', ENG: 'Construction sites in Khankendi city', RU: 'Строительные площадки в городе Ханкенди' },
    cat_t: { AZ: 'Tikinti təhlükəsizliyi', ENG: 'Construction safety', RU: 'Безопасность стройплощадок' },
    desc: { AZ: 'Hasarlanmış aktiv tikinti və yenidənqurma obyektlərinə icazəsiz giriş qəti qadağandır.', ENG: 'Unauthorised entry to fenced active construction and reconstruction sites is strictly prohibited.', RU: 'Несанкционированный вход на огороженные строительные и реконструируемые объекты строго запрещён.' } },
  { id: 'SH-A01', level: 'danger', cat: 'mine', city: 'susa', area: 'Şuşa rayonu', source: 'ANAMA, DİN, Baş Prokurorluq (28.09.2026)',
    title: { AZ: 'Cəmillər kəndi (təmizlənməmiş sahələr)', ENG: 'Jamillar village (uncleared areas)', RU: 'Село Джамиллер (неочищенные участки)' },
    cat_t: { AZ: 'Aktiv mina / PHS təhlükəsi', ENG: 'Active mine / UXO danger', RU: 'Активная мина / угроза НВБ' },
    desc: { AZ: 'Mülki giriş və avtomobil hərəkəti qəti qadağandır. 28.09.2026-da minadan təmizlənməmiş ərazidə mina partlayışı qeydə alınıb, xəsarət alan olub.', ENG: 'Civilian access and vehicle traffic are strictly prohibited. On 28.09.2026 a mine explosion in an uncleared area injured a person.', RU: 'Гражданский доступ и движение транспорта строго запрещены. 28.09.2026 на неочищенном участке произошёл подрыв на мине, есть пострадавший.' } },
  { id: 'SH-A02', level: 'danger', cat: 'mine', city: 'susa', area: 'Şuşa rayonu', source: 'ANAMA (25.06.2026)',
    title: { AZ: 'Sarıbaba kəndi (təmizlənmə və yenidənqurma zonası)', ENG: 'Saribaba village (clearance and reconstruction zone)', RU: 'Село Сарыбаба (зона разминирования и реконструкции)' },
    cat_t: { AZ: 'Aktiv minatəmizləmə / tikinti', ENG: 'Active demining / construction', RU: 'Активное разминирование / строительство' },
    desc: { AZ: 'Tam təmizlənib yaşayışa verilməmiş sahələrə giriş məhduddur. 25.06.2026 hesabatından sonra tam açılış elan edilməyib.', ENG: 'Access to areas not fully cleared and opened for living is restricted. No full opening has been announced since the 25.06.2026 report.', RU: 'Доступ к не полностью очищенным участкам ограничен. После отчёта от 25.06.2026 полное открытие не объявлялось.' } },
  { id: 'SH-A03', level: 'caution', cat: 'build', city: 'susa', area: 'Şuşa rayonu', source: 'Şuşa Xüsusi Nümayəndəliyi (19.05.2026)',
    title: { AZ: 'Turşsu qəsəbəsi (bərpa-quruculuq əraziləri)', ENG: 'Turshsu settlement (restoration areas)', RU: 'Посёлок Туршсу (зоны восстановления)' },
    cat_t: { AZ: 'Aktiv bərpa / tikinti zonası', ENG: 'Active restoration / construction zone', RU: 'Зона восстановления / строительства' },
    desc: { AZ: 'Kənar şəxslərin aktiv tikinti və təmizlənməmiş ətraf sahələrə girişi məhduddur, tam açılış elan edilməyib.', ENG: 'Outsiders\' access to active construction and uncleared surrounding areas is restricted; no full opening has been announced.', RU: 'Доступ посторонних к активным стройкам и неочищенным окрестностям ограничен; полное открытие не объявлено.' } },
  { id: 'SH-A04', level: 'restricted', cat: 'reserve', city: 'susa', area: 'Şuşa və Xocalı rayonları', source: 'ETSN Kollegiyası Əsasnaməsi',
    title: { AZ: 'Daşaltı Dövlət Təbiət Yasaqlığı', ENG: 'Dashalti State Nature Sanctuary', RU: 'Государственный природный заказник Дашалты' },
    cat_t: { AZ: 'Ekoloji qoruq', ENG: 'Nature reserve', RU: 'Природный заказник' },
    desc: { AZ: 'Daimi rejim: çadır qurmaq, tonqal yandırmaq, kütləvi idman və tamaşa tədbirləri, ov, balıq ovu, yabanı bitki yığımı və tikinti qəti qadağandır.', ENG: 'Permanent regime: tents, campfires, mass sports and shows, hunting, fishing, wild plant gathering and construction are strictly prohibited.', RU: 'Постоянный режим: палатки, костры, массовые спортивные и зрелищные мероприятия, охота, рыбалка, сбор дикорастущих растений и строительство строго запрещены.' } },
  { id: 'SH-A05', level: 'restricted', cat: 'reserve', city: 'susa', area: 'Şuşa şəhəri', source: '338-VIQ Qanunu (421-VIIQD, 12.06.2026)',
    title: { AZ: 'Şuşa Şəhəri Dövlət Qoruğu və abidələrin mühafizə zonası', ENG: 'Shusha City State Reserve and monument protection zone', RU: 'Государственный заповедник города Шуша и охранная зона памятников' },
    cat_t: { AZ: 'Qoruq qanunu', ENG: 'Reserve law', RU: 'Закон о заповеднике' },
    desc: { AZ: 'Abidələrin toxunulmazlığını pozan işlər, razılaşdırılmamış tədbir, ekskursiya və çəkiliş, abidə zonasında reklam və məhdudlaşdırılmış nəqliyyat hərəkəti qadağandır.', ENG: 'Work that harms monuments, unapproved events, excursions and filming, advertising in the monument zone and restricted vehicle traffic are prohibited.', RU: 'Запрещены работы, нарушающие неприкосновенность памятников, несогласованные мероприятия, экскурсии и съёмки, реклама в зоне памятников и движение транспорта в ограниченных зонах.' } },
  { id: 'XK-SH-A01', level: 'danger', cat: 'mine', city: 'both', area: 'Xankəndi və Şuşa', source: 'ANAMA (09.04.2026; 14–21.12.2026) və Dövlət Komitəsi',
    title: { AZ: 'Konservasiya edilmiş və çəpərlənmiş təhlükəli zonalar', ENG: 'Conserved and fenced danger zones', RU: 'Законсервированные и огороженные опасные зоны' },
    cat_t: { AZ: 'Aktiv mina / konservasiya', ENG: 'Active mines / conserved', RU: 'Мины / консервация' },
    desc: { AZ: 'Çəpərlənmiş və rəsmi mina xəbərdarlıq nişanları ilə işarələnmiş zonalara daxil olmaq qəti qadağandır.', ENG: 'Entering fenced zones marked with official mine warning signs is strictly prohibited.', RU: 'Вход в огороженные зоны с официальными знаками минной опасности строго запрещён.' } },
  { id: 'XK-SH-A02', level: 'restricted', cat: 'route', city: 'both', area: 'Xankəndi və Şuşa', source: 'yolumuzqarabaga.az / mygov',
    title: { AZ: 'İcazəli marşrutlardan və NBM-lərdən kənar yollar', ENG: 'Roads outside permitted routes and police checkpoints', RU: 'Дороги вне разрешённых маршрутов и постов полиции' },
    cat_t: { AZ: 'Marşrut və NBM rejimi', ENG: 'Route and checkpoint regime', RU: 'Режим маршрутов и постов' },
    desc: { AZ: 'Rəsmi marşrutlardan kənara çıxmaq və polis postlarından (NBM) kənar keçid etmək qadağandır.', ENG: 'Leaving official routes and bypassing police checkpoints is prohibited.', RU: 'Запрещено сходить с официальных маршрутов и объезжать посты полиции.' } },
  { id: 'XK-SH-A03', level: 'restricted', cat: 'build', city: 'both', area: 'Xankəndi və Şuşa', source: 'II Dövlət Proqramı (21.12.2026)',
    title: { AZ: 'İnfrastruktur və tikinti meydançaları (II Dövlət Proqramı)', ENG: 'Infrastructure and construction sites (2nd State Programme)', RU: 'Инфраструктурные и строительные площадки (II Госпрограмма)' },
    cat_t: { AZ: 'Tikinti təhlükəsizliyi', ENG: 'Construction safety', RU: 'Безопасность стройплощадок' },
    desc: { AZ: 'Aktiv tikinti sahələrinə kənar giriş qadağandır, o cümlədən Xankəndi–Şuşa kanat yolu (2027–2028) və Şuşada yeni avtobus parkı / avtostansiya.', ENG: 'Outside access to active construction sites is prohibited, including the Khankendi–Shusha cable car (2027–2028) and the new bus depot / station in Shusha.', RU: 'Посторонний доступ на активные стройки запрещён, включая канатную дорогу Ханкенди–Шуша (2027–2028) и новый автопарк / автовокзал в Шуше.' } },
  { id: 'XK-SH-A04', level: 'restricted', cat: 'drone', city: 'both', area: 'Xankəndi və Şuşa', source: 'DMAA / mygov (01.12.2026)',
    title: { AZ: 'Nəzarət olunan hava məkanı (dron / PUA)', ENG: 'Controlled airspace (drones / UAV)', RU: 'Контролируемое воздушное пространство (дроны / БПЛА)' },
    cat_t: { AZ: 'Aviasiya rejimi', ENG: 'Aviation regime', RU: 'Авиационный режим' },
    desc: { AZ: '0,25 kq-dan ağır dronların DMAA icazəsi və mygov qeydiyyatı olmadan uçuşu, 120 m-dən yüksək, izdiham üzərində və insanlara 30 m-dən yaxın uçuş qadağandır.', ENG: 'Flying drones over 0.25 kg without DMAA permission and mygov registration, above 120 m, over crowds or closer than 30 m to people is prohibited.', RU: 'Запрещены полёты дронов тяжелее 0,25 кг без разрешения DMAA и регистрации в mygov, выше 120 м, над скоплением людей и ближе 30 м к людям.' } },
  { id: 'XK-SH-A05', level: 'restricted', cat: 'military', city: 'both', area: 'Xankəndi və Şuşa', source: 'DİN / MN təhlükəsizlik qaydaları',
    title: { AZ: 'Hərbi hissələr, NBM-lər və strateji obyektlər', ENG: 'Military units, police checkpoints and strategic sites', RU: 'Воинские части, посты полиции и стратегические объекты' },
    cat_t: { AZ: 'Təhlükəsizlik rejimi', ENG: 'Security regime', RU: 'Режим безопасности' },
    desc: { AZ: 'Hərbi obyektlərə, polis postlarına və strateji infrastruktura icazəsiz yaxınlaşmaq və foto/video çəkiliş qadağandır.', ENG: 'Approaching military sites, police checkpoints and strategic infrastructure without permission, and photo/video recording of them, is prohibited.', RU: 'Запрещено без разрешения приближаться к военным объектам, постам полиции и стратегической инфраструктуре и вести их фото- и видеосъёмку.' } }
];

const SAFETY = {
  updated: '22.12.2026',
  cats: { mine: { AZ: 'Mina', ENG: 'Mines', RU: 'Мины' }, reserve: { AZ: 'Qoruq', ENG: 'Reserves', RU: 'Заповедники' }, build: { AZ: 'Tikinti', ENG: 'Construction', RU: 'Стройки' },
    route: { AZ: 'Marşrut', ENG: 'Routes', RU: 'Маршруты' }, drone: { AZ: 'Dron', ENG: 'Drones', RU: 'Дроны' }, military: { AZ: 'Hərbi', ENG: 'Military', RU: 'Военные' } },
  note: { AZ: 'ANAMA-nın 14 və 21 dekabr 2026 tarixli hesabatlarına görə Xankəndi və Şuşa ərazilərində minatəmizləmə davam edir: son həftədə 65 mina və 238 partlamamış hərbi sursat (PHS) aşkarlanıb. Minalanmış sahələrin dəqiq xəritəsi təhlükəsizlik səbəbindən açıq dərc olunmur. Ərazidəki mina nişanlarına, çəpərlərə, polis postlarına (NBM) və icazədəki marşruta əməl edin.',
    ENG: 'According to ANAMA reports of 14 and 21 December 2026, demining continues in Khankendi and Shusha: 65 mines and 238 items of unexploded ordnance (UXO) were found in the last week. Exact maps of mined areas are not published for safety reasons. Follow mine signs, fences, police checkpoints and the route in your permit.',
    RU: 'По отчётам ANAMA от 14 и 21 декабря 2026 года, разминирование в Ханкенди и Шуше продолжается: за последнюю неделю обнаружено 65 мин и 238 неразорвавшихся боеприпасов (НВБ). Точные карты заминированных участков не публикуются из соображений безопасности. Соблюдайте знаки, ограждения, посты полиции и маршрут из разрешения.' },
  villages: { AZ: 'Şuşanın Böyükqaladərəsi və Kiçikqaladərəsi kəndlərinə 2026-cı ildə köç planlaşdırılıb. Digər ətraf kəndlərdə (Malıbəyli, Quşçular, Daşaltı, Xəlfəli, Zarıslı) hərəkət yalnız rəsmi marşrut və icazə daxilində mümkündür.',
    ENG: 'Resettlement to Boyukqaladarasi and Kichikqaladarasi villages of Shusha is planned for 2026. In other nearby villages (Malibayli, Gushchular, Dashalti, Khalfali, Zarisli) movement is only allowed within official routes and permits.',
    RU: 'В 2026 году запланировано заселение сёл Бёюкгаладереси и Кичикгаладереси Шушинского района. В других окрестных сёлах (Малыбейли, Гушчулар, Дашалты, Халфали, Зарыслы) передвижение возможно только по официальным маршрутам и разрешениям.' },
  rules: [
    { icon: 'fa-id-card', t: { AZ: 'Elektron giriş icazəsi', ENG: 'Electronic entry permit', RU: 'Электронное разрешение на въезд' },
      d: { AZ: 'Şəxsi avtomobillə səfər üçün yolumuzqarabaga.az və ya mygov-da 5 günlük pulsuz icazə alınır (sürücü daxil maksimum 9 nəfər). Əcnəbilər xarici pasportla müraciət edə bilər. Hotel rezervasiyası da girişi təmin edir.',
        ENG: 'For trips by private car, a free 5-day permit is issued at yolumuzqarabaga.az or mygov (up to 9 people including the driver). Foreigners can apply with a foreign passport. A hotel booking also secures entry.',
        RU: 'Для поездки на личном авто бесплатное разрешение на 5 дней оформляется на yolumuzqarabaga.az или в mygov (до 9 человек вместе с водителем). Иностранцы подают по загранпаспорту. Бронь в отеле также обеспечивает въезд.' } },
    { icon: 'fa-landmark', t: { AZ: 'Şuşa qoruğu qaydaları', ENG: 'Shusha reserve rules', RU: 'Правила заповедника Шуши' },
      d: { AZ: 'Abidələrə zərər verən hər hansı fəaliyyət qadağandır. Kütləvi tədbir, ekskursiya, film və reklam çəkilişi Şuşa Şəhəri Dövlət Qoruğu İdarəsi ilə əvvəlcədən razılaşdırılmalıdır.',
        ENG: 'Any activity that harms monuments is prohibited. Mass events, excursions, film and advertising shoots must be agreed in advance with the Shusha City State Reserve Administration.',
        RU: 'Любая деятельность, наносящая ущерб памятникам, запрещена. Массовые мероприятия, экскурсии, кино- и рекламные съёмки заранее согласуются с Управлением заповедника города Шуша.' } },
    { icon: 'fa-tree', t: { AZ: 'Daşaltı yasaqlığı', ENG: 'Dashalti sanctuary', RU: 'Заказник Дашалты' },
      d: { AZ: 'Çadır, tonqal, ov, balıq ovu, yabanı bitki yığımı və kütləvi tədbirlər qəti qadağandır.', ENG: 'Tents, campfires, hunting, fishing, wild plant gathering and mass events are strictly prohibited.', RU: 'Палатки, костры, охота, рыбалка, сбор дикорастущих растений и массовые мероприятия строго запрещены.' } },
    { icon: 'fa-helicopter', t: { AZ: 'Dron uçuşu', ENG: 'Flying drones', RU: 'Полёты дронов' },
      d: { AZ: '0,25 kq-dan ağır dronlar üçün DMAA icazəsi və mygov qeydiyyatı lazımdır. Nəzarət olunan hava məkanında uçuşdan ən azı 3 saat əvvəl müraciət edilir.', ENG: 'Drones over 0.25 kg need DMAA permission and mygov registration. In controlled airspace, apply at least 3 hours before the flight.', RU: 'Для дронов тяжелее 0,25 кг нужны разрешение DMAA и регистрация в mygov. В контролируемом воздушном пространстве заявка подаётся минимум за 3 часа до полёта.' } }
  ],
  steps: { AZ: ['Dərhal dayanın, panikaya düşməyin.', 'Əşyaya toxunmayın, tərpətməyin, üzərinə heç nə atmayın.', 'Öz ayaq izlərinizlə ehtiyatla təhlükəsiz məsafəyə geri çəkilin.', 'Ərazini uzaqdan nişanlayın ki, başqaları yaxınlaşmasın.', 'Təcili xidmətlərə zəng edin və dəqiq yeri bildirin.'],
    ENG: ['Stop immediately and stay calm.', 'Do not touch or move the object, and do not throw anything at it.', 'Carefully step back to a safe distance in your own footprints.', 'Mark the area from a distance so others do not approach.', 'Call the emergency services and give the exact location.'],
    RU: ['Немедленно остановитесь, не паникуйте.', 'Не трогайте и не сдвигайте предмет, ничего на него не бросайте.', 'Осторожно отойдите на безопасное расстояние по своим следам.', 'Обозначьте место издалека, чтобы другие не подходили.', 'Позвоните в экстренные службы и сообщите точное место.'] },
  contacts: [
    { n: { AZ: 'ANAMA qaynar xətti', ENG: 'ANAMA hotline', RU: 'Горячая линия ANAMA' }, v: '805 · (+99412) 497-38-51 · novbetchi@anama.gov.az', tel: '805',
      d: { AZ: 'Mina, PHS və ya şübhəli əşya aşkarlandıqda', ENG: 'If you find a mine, UXO or a suspicious object', RU: 'При обнаружении мины, НВБ или подозрительного предмета' } },
    { n: { AZ: 'Polis / FHN', ENG: 'Police / Emergency', RU: 'Полиция / МЧС' }, v: '102 · 112', tel: '112',
      d: { AZ: 'Təhlükəsizlik, qadağa pozuntuları və fövqəladə hallar', ENG: 'Security, violations and emergencies', RU: 'Безопасность, нарушения и чрезвычайные ситуации' } },
    { n: { AZ: 'DMAA (dron)', ENG: 'DMAA (drones)', RU: 'DMAA (дроны)' }, v: '(+99412) 497-07-98 · mygov', tel: '+994124970798',
      d: { AZ: 'Dron qeydiyyatı və uçuş icazələri', ENG: 'Drone registration and flight permits', RU: 'Регистрация дронов и разрешения на полёты' } },
    { n: { AZ: 'Səfər icazəsi', ENG: 'Travel permit', RU: 'Разрешение на поездку' }, v: 'yolumuzqarabaga.az · my.gov.az', url: 'https://www.yolumuzqarabaga.az',
      d: { AZ: 'Xankəndi və Şuşaya rəsmi giriş icazəsi', ENG: 'Official entry permit for Khankendi and Shusha', RU: 'Официальное разрешение на въезд в Ханкенди и Шушу' } }
  ],
  legal: { AZ: 'Qaydaların pozulması İnzibati Xətalar Məcəlləsi (dron qaydaları üzrə İXM 294-4, icazəsiz giriş, çəkiliş və rejim pozuntuları üzrə İXM 332.4 və s.), ağır hallarda Cinayət Məcəlləsi ilə məsuliyyət yaradır. Cari cərimə məbləğlərini e-qanun.az-da yoxlayın.',
    ENG: 'Violations are punishable under the Code of Administrative Offences (art. 294-4 for drones; art. 332.4 and others for unauthorised entry, filming and regime violations) and, in serious cases, the Criminal Code. Check current fine amounts at e-qanun.az.',
    RU: 'Нарушения влекут ответственность по Кодексу об административных проступках (ст. 294-4 — дроны; ст. 332.4 и др. — несанкционированный вход, съёмка и нарушения режима), а в тяжёлых случаях — по Уголовному кодексу. Актуальные суммы штрафов — на e-qanun.az.' },
  sources: [
    ['Prezidentin 21.12.2026 tarixli Sərəncamı (II Dövlət Proqramı)', 'https://static.president.az/upload/Files/2026/12/21/fadf26a7e7aa6fab8b07c1b19194bbe9_8847697.pdf'],
    ['e-qanun.az — "Azərbaycanın mədəniyyət paytaxtı – Şuşa şəhəri haqqında" 338-VIQ Qanunu', 'https://e-qanun.az/framework/47678'],
    ['e-qanun.az — 338-VIQ Qanununa 421-VIIQD dəyişiklik (12.06.2026)', 'https://e-qanun.az/framework/62172'],
    ['e-qanun.az — İnzibati Xətalar Məcəlləsi', 'https://e-qanun.az/framework/46960'],
    ['my.gov.az — İşğaldan azad edilmiş ərazilərə səfər icazəsi', 'https://my.gov.az/en/services/ishgaldan-azad-edilmish-erazilere-sefer-uchun-icaze?serviceLabel=TPLT'],
    ['Xalq Qəzeti (21.12.2026) — ANAMA həftəlik hesabatı', 'https://xalqqazeti.az/az/sosial-heyat/294745-oten-hefte-mina-238-diger'],
    ['Crossmedia.az (28.09.2026) — Cəmillər kəndində mina partlayışı', 'https://crossmedia.az/az/article/108398'],
    ['Techzone.az (01.12.2026) — Dron qaydaları və rüsumlar', 'https://techzone.az/azerbaycanda-dron-ucurmaq-icaze-qeydiyyat-cerime/']
  ]
};
