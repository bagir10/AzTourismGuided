// Saytın bütün məkan datası. Yeni məkan əlavə etmək üçün uyğun kateqoriyanın massivinə obyekt əlavə et.
// Sahələr: id, img (kart şəkli), gallery (bütün şəkillər), name, short (kartda), desc (detal səhifəsində),
// phones (telefonlar), instagram, tiktok. Sonuncu üçü olmaya bilər.
const categoryData = {
  "restaurants_xankendi": [
    {
      "id": "qarabag-tendiri",
      "img": "",
      "gallery": [],
      "name": {
        "AZ": "Qarabağ Təndiri",
        "ENG": "Qarabağ Təndiri",
        "RU": "Qarabağ Təndiri"
      },
      "short": {
        "AZ": "Xankəndidə restoran və ya kafe.",
        "ENG": "A restaurant or cafe in Khankendi.",
        "RU": "Ресторан или кафе в Ханкенди."
      },
      "desc": {
        "AZ": "Xankəndidə restoran və ya kafe.",
        "ENG": "A restaurant or cafe in Khankendi.",
        "RU": "Ресторан или кафе в Ханкенди."
      },
      "instagram": "qarabag_tendiri_"
    },
    {
      "id": "xan-sufresi",
      "img": "images/xan-sufresi-1.jpg",
      "gallery": [
        "images/xan-sufresi-1.jpg",
        "images/xan-sufresi-2.jpg"
      ],
      "name": {
        "AZ": "Xan süfrəsi",
        "ENG": "Xan süfrəsi",
        "RU": "Xan süfrəsi"
      },
      "short": {
        "AZ": "Xankəndidə restoran və ya kafe.",
        "ENG": "A restaurant or cafe in Khankendi.",
        "RU": "Ресторан или кафе в Ханкенди."
      },
      "desc": {
        "AZ": "Xankəndidə restoran və ya kafe.",
        "ENG": "A restaurant or cafe in Khankendi.",
        "RU": "Ресторан или кафе в Ханкенди."
      }
    },
    {
      "id": "salam-xankendi",
      "img": "images/salam-xankendi-1.jpg",
      "gallery": [
        "images/salam-xankendi-1.jpg",
        "images/salam-xankendi-2.jpg",
        "images/salam-xankendi-3.jpg"
      ],
      "name": {
        "AZ": "Salam Xankəndi",
        "ENG": "Salam Xankəndi",
        "RU": "Salam Xankəndi"
      },
      "short": {
        "AZ": "Xankəndidə restoran və ya kafe.",
        "ENG": "A restaurant or cafe in Khankendi.",
        "RU": "Ресторан или кафе в Ханкенди."
      },
      "desc": {
        "AZ": "Xankəndidə restoran və ya kafe.",
        "ENG": "A restaurant or cafe in Khankendi.",
        "RU": "Ресторан или кафе в Ханкенди."
      },
      "instagram": "salam_xankendi_restaurant"
    },
    {
      "id": "xanabad-restaurant-by-qoc-et",
      "img": "images/xanabad-restaurant-by-qoc-et-1.jpg",
      "gallery": [
        "images/xanabad-restaurant-by-qoc-et-1.jpg",
        "images/xanabad-restaurant-by-qoc-et-2.jpg"
      ],
      "name": {
        "AZ": "Xanabad Restaurant by Qoç ət",
        "ENG": "Xanabad Restaurant by Qoç ət",
        "RU": "Xanabad Restaurant by Qoç ət"
      },
      "short": {
        "AZ": "Xankəndidə restoran və ya kafe.",
        "ENG": "A restaurant or cafe in Khankendi.",
        "RU": "Ресторан или кафе в Ханкенди."
      },
      "desc": {
        "AZ": "Xankəndidə restoran və ya kafe.",
        "ENG": "A restaurant or cafe in Khankendi.",
        "RU": "Ресторан или кафе в Ханкенди."
      },
      "phones": [
        "+994 99 250 00 77"
      ],
      "instagram": "xanabadrestoran"
    },
    {
      "id": "hekeri-restoran",
      "img": "",
      "gallery": [],
      "name": {
        "AZ": "Həkəri Restoran",
        "ENG": "Həkəri Restoran",
        "RU": "Həkəri Restoran"
      },
      "short": {
        "AZ": "Xankəndidə restoran və ya kafe.",
        "ENG": "A restaurant or cafe in Khankendi.",
        "RU": "Ресторан или кафе в Ханкенди."
      },
      "desc": {
        "AZ": "Xankəndidə restoran və ya kafe.",
        "ENG": "A restaurant or cafe in Khankendi.",
        "RU": "Ресторан или кафе в Ханкенди."
      },
      "phones": [
        "+994 55 313 43 41"
      ]
    },
    {
      "id": "qedim-seki-sirniyyat-evi",
      "img": "",
      "gallery": [],
      "name": {
        "AZ": "Qədim Şəki Şirniyyat evi",
        "ENG": "Qədim Şəki Şirniyyat evi",
        "RU": "Qədim Şəki Şirniyyat evi"
      },
      "short": {
        "AZ": "Xankəndidə restoran və ya kafe.",
        "ENG": "A restaurant or cafe in Khankendi.",
        "RU": "Ресторан или кафе в Ханкенди."
      },
      "desc": {
        "AZ": "Xankəndidə restoran və ya kafe.",
        "ENG": "A restaurant or cafe in Khankendi.",
        "RU": "Ресторан или кафе в Ханкенди."
      },
      "phones": [
        "+994 50 637 64 61",
        "+994 50 730 95 85"
      ],
      "instagram": "qadim_seki_sirniyyat_evi"
    },
    {
      "id": "xaribulbul-lounge",
      "img": "images/xaribulbul-lounge-1.jpg",
      "gallery": [
        "images/xaribulbul-lounge-1.jpg",
        "images/xaribulbul-lounge-2.jpg"
      ],
      "name": {
        "AZ": "Xarıbülbül Lounge",
        "ENG": "Xarıbülbül Lounge",
        "RU": "Xarıbülbül Lounge"
      },
      "short": {
        "AZ": "Xankəndidə restoran və ya kafe.",
        "ENG": "A restaurant or cafe in Khankendi.",
        "RU": "Ресторан или кафе в Ханкенди."
      },
      "desc": {
        "AZ": "Xankəndidə restoran və ya kafe.",
        "ENG": "A restaurant or cafe in Khankendi.",
        "RU": "Ресторан или кафе в Ханкенди."
      },
      "phones": [
        "+994 51 417 70 07"
      ],
      "instagram": "xaribulbul_lounge_"
    },
    {
      "id": "just-kofee",
      "img": "images/just-kofee-1.jpg",
      "gallery": [
        "images/just-kofee-1.jpg",
        "images/just-kofee-2.jpg",
        "images/just-kofee-3.jpg",
        "images/just-kofee-4.jpg"
      ],
      "name": {
        "AZ": "Just kofee",
        "ENG": "Just kofee",
        "RU": "Just kofee"
      },
      "short": {
        "AZ": "Xankəndidə restoran və ya kafe.",
        "ENG": "A restaurant or cafe in Khankendi.",
        "RU": "Ресторан или кафе в Ханкенди."
      },
      "desc": {
        "AZ": "Xankəndidə restoran və ya kafe.",
        "ENG": "A restaurant or cafe in Khankendi.",
        "RU": "Ресторан или кафе в Ханкенди."
      }
    },
    {
      "id": "osmanli-han-restoran",
      "img": "images/osmanli-han-restoran-1.jpg",
      "gallery": [
        "images/osmanli-han-restoran-1.jpg"
      ],
      "name": {
        "AZ": "Osmanlı Han Restoran",
        "ENG": "Osmanlı Han Restoran",
        "RU": "Osmanlı Han Restoran"
      },
      "short": {
        "AZ": "Xankəndidə restoran və ya kafe.",
        "ENG": "A restaurant or cafe in Khankendi.",
        "RU": "Ресторан или кафе в Ханкенди."
      },
      "desc": {
        "AZ": "Xankəndidə restoran və ya kafe.",
        "ENG": "A restaurant or cafe in Khankendi.",
        "RU": "Ресторан или кафе в Ханкенди."
      },
      "phones": [
        "+994 70 950 50 36"
      ],
      "instagram": "osmanli_restoran_xankendi"
    },
    {
      "id": "milli-dad-restaurant",
      "img": "",
      "gallery": [],
      "name": {
        "AZ": "Milli Dad Restaurant",
        "ENG": "Milli Dad Restaurant",
        "RU": "Milli Dad Restaurant"
      },
      "short": {
        "AZ": "Xankəndidə restoran və ya kafe.",
        "ENG": "A restaurant or cafe in Khankendi.",
        "RU": "Ресторан или кафе в Ханкенди."
      },
      "desc": {
        "AZ": "Xankəndidə restoran və ya kafe.",
        "ENG": "A restaurant or cafe in Khankendi.",
        "RU": "Ресторан или кафе в Ханкенди."
      },
      "phones": [
        "+994 50 869 70 90"
      ],
      "instagram": "milli_dad_xankendi"
    },
    {
      "id": "imaret-restaurant",
      "img": "",
      "gallery": [],
      "name": {
        "AZ": "İmarət Restaurant",
        "ENG": "İmarət Restaurant",
        "RU": "İmarət Restaurant"
      },
      "short": {
        "AZ": "Xankəndidə restoran və ya kafe.",
        "ENG": "A restaurant or cafe in Khankendi.",
        "RU": "Ресторан или кафе в Ханкенди."
      },
      "desc": {
        "AZ": "Xankəndidə restoran və ya kafe.",
        "ENG": "A restaurant or cafe in Khankendi.",
        "RU": "Ресторан или кафе в Ханкенди."
      },
      "phones": [
        "+994 55 999 00 02",
        "+994 99 755 70 75"
      ],
      "instagram": "imaret.khankendi"
    },
    {
      "id": "boyuk-turan-restaurant",
      "img": "images/boyuk-turan-restaurant-1.jpg",
      "gallery": [
        "images/boyuk-turan-restaurant-1.jpg"
      ],
      "name": {
        "AZ": "Böyük Turan Restaurant",
        "ENG": "Böyük Turan Restaurant",
        "RU": "Böyük Turan Restaurant"
      },
      "short": {
        "AZ": "Xankəndidə restoran və ya kafe.",
        "ENG": "A restaurant or cafe in Khankendi.",
        "RU": "Ресторан или кафе в Ханкенди."
      },
      "desc": {
        "AZ": "Xankəndidə restoran və ya kafe.",
        "ENG": "A restaurant or cafe in Khankendi.",
        "RU": "Ресторан или кафе в Ханкенди."
      },
      "phones": [
        "+994 10 420 10 10"
      ],
      "instagram": "boyukturan.restaurant1"
    },
    {
      "id": "kuore-book-cafe",
      "img": "images/kuore-book-cafe-1.jpg",
      "gallery": [
        "images/kuore-book-cafe-1.jpg",
        "images/kuore-book-cafe-2.jpg",
        "images/kuore-book-cafe-3.jpg"
      ],
      "name": {
        "AZ": "KUORE book cafe",
        "ENG": "KUORE book cafe",
        "RU": "KUORE book cafe"
      },
      "short": {
        "AZ": "Xankəndidə restoran və ya kafe.",
        "ENG": "A restaurant or cafe in Khankendi.",
        "RU": "Ресторан или кафе в Ханкенди."
      },
      "desc": {
        "AZ": "Xankəndidə restoran və ya kafe.",
        "ENG": "A restaurant or cafe in Khankendi.",
        "RU": "Ресторан или кафе в Ханкенди."
      },
      "instagram": "kuore_book_cafe"
    },
    {
      "id": "eyvan-restoran",
      "img": "images/eyvan-restoran-1.jpg",
      "gallery": [
        "images/eyvan-restoran-1.jpg",
        "images/eyvan-restoran-2.jpg",
        "images/eyvan-restoran-3.jpg"
      ],
      "name": {
        "AZ": "Eyvan Restoran",
        "ENG": "Eyvan Restoran",
        "RU": "Eyvan Restoran"
      },
      "short": {
        "AZ": "Xankəndidə restoran və ya kafe.",
        "ENG": "A restaurant or cafe in Khankendi.",
        "RU": "Ресторан или кафе в Ханкенди."
      },
      "desc": {
        "AZ": "Xankəndidə restoran və ya kafe.",
        "ENG": "A restaurant or cafe in Khankendi.",
        "RU": "Ресторан или кафе в Ханкенди."
      },
      "phones": [
        "+994 77 614 14 14"
      ],
      "instagram": "eyvan_xankendi"
    },
    {
      "id": "fresh-meat",
      "img": "images/fresh-meat-1.jpg",
      "gallery": [
        "images/fresh-meat-1.jpg",
        "images/fresh-meat-2.jpg"
      ],
      "name": {
        "AZ": "Fresh Meat",
        "ENG": "Fresh Meat",
        "RU": "Fresh Meat"
      },
      "short": {
        "AZ": "Xankəndidə restoran və ya kafe.",
        "ENG": "A restaurant or cafe in Khankendi.",
        "RU": "Ресторан или кафе в Ханкенди."
      },
      "desc": {
        "AZ": "Xankəndidə restoran və ya kafe.",
        "ENG": "A restaurant or cafe in Khankendi.",
        "RU": "Ресторан или кафе в Ханкенди."
      },
      "phones": [
        "+994 50 662 03 33"
      ],
      "instagram": "freshmeat_restaurant"
    },
    {
      "id": "zefer-restaurant-khinqal-house",
      "img": "images/zefer-restaurant-khinqal-house-1.jpg",
      "gallery": [
        "images/zefer-restaurant-khinqal-house-1.jpg",
        "images/zefer-restaurant-khinqal-house-2.jpg",
        "images/zefer-restaurant-khinqal-house-3.jpg"
      ],
      "name": {
        "AZ": "Zəfər Restaurant & Khınqal House",
        "ENG": "Zəfər Restaurant & Khınqal House",
        "RU": "Zəfər Restaurant & Khınqal House"
      },
      "short": {
        "AZ": "Xankəndidə restoran və ya kafe.",
        "ENG": "A restaurant or cafe in Khankendi.",
        "RU": "Ресторан или кафе в Ханкенди."
      },
      "desc": {
        "AZ": "Xankəndidə restoran və ya kafe.",
        "ENG": "A restaurant or cafe in Khankendi.",
        "RU": "Ресторан или кафе в Ханкенди."
      },
      "phones": [
        "+994 50 450 48 74"
      ]
    },
    {
      "id": "lacin-restoran",
      "img": "images/lacin-restoran-1.jpg",
      "gallery": [
        "images/lacin-restoran-1.jpg",
        "images/lacin-restoran-2.jpg"
      ],
      "name": {
        "AZ": "Laçın Restoran",
        "ENG": "Laçın Restoran",
        "RU": "Laçın Restoran"
      },
      "short": {
        "AZ": "Xankəndidə restoran və ya kafe.",
        "ENG": "A restaurant or cafe in Khankendi.",
        "RU": "Ресторан или кафе в Ханкенди."
      },
      "desc": {
        "AZ": "Xankəndidə restoran və ya kafe.",
        "ENG": "A restaurant or cafe in Khankendi.",
        "RU": "Ресторан или кафе в Ханкенди."
      },
      "phones": [
        "+994 55 835 41 41"
      ]
    },
    {
      "id": "emioglu-kafesi",
      "img": "images/emioglu-kafesi-1.jpg",
      "gallery": [
        "images/emioglu-kafesi-1.jpg"
      ],
      "name": {
        "AZ": "Əmioğlu kafesi",
        "ENG": "Əmioğlu kafesi",
        "RU": "Əmioğlu kafesi"
      },
      "short": {
        "AZ": "Xankəndidə restoran və ya kafe.",
        "ENG": "A restaurant or cafe in Khankendi.",
        "RU": "Ресторан или кафе в Ханкенди."
      },
      "desc": {
        "AZ": "Xankəndidə restoran və ya kafe.",
        "ENG": "A restaurant or cafe in Khankendi.",
        "RU": "Ресторан или кафе в Ханкенди."
      },
      "phones": [
        "+994 50 563 60 19"
      ]
    },
    {
      "id": "zengezur-restoran",
      "img": "images/zengezur-restoran-1.jpg",
      "gallery": [
        "images/zengezur-restoran-1.jpg",
        "images/zengezur-restoran-2.jpg"
      ],
      "name": {
        "AZ": "Zəngəzur restoran",
        "ENG": "Zəngəzur restoran",
        "RU": "Zəngəzur restoran"
      },
      "short": {
        "AZ": "Xankəndidə restoran və ya kafe.",
        "ENG": "A restaurant or cafe in Khankendi.",
        "RU": "Ресторан или кафе в Ханкенди."
      },
      "desc": {
        "AZ": "Xankəndidə restoran və ya kafe.",
        "ENG": "A restaurant or cafe in Khankendi.",
        "RU": "Ресторан или кафе в Ханкенди."
      },
      "phones": [
        "+994 55 750 40 50"
      ],
      "instagram": "zengezur.restoran"
    },
    {
      "id": "xankendi-qedim-gence-tendiri",
      "img": "images/xankendi-qedim-gence-tendiri-1.jpg",
      "gallery": [
        "images/xankendi-qedim-gence-tendiri-1.jpg",
        "images/xankendi-qedim-gence-tendiri-2.jpg"
      ],
      "name": {
        "AZ": "Xankəndi Qədim Gəncə təndiri",
        "ENG": "Xankəndi Qədim Gəncə təndiri",
        "RU": "Xankəndi Qədim Gəncə təndiri"
      },
      "short": {
        "AZ": "Xankəndidə restoran və ya kafe.",
        "ENG": "A restaurant or cafe in Khankendi.",
        "RU": "Ресторан или кафе в Ханкенди."
      },
      "desc": {
        "AZ": "Xankəndidə restoran və ya kafe.",
        "ENG": "A restaurant or cafe in Khankendi.",
        "RU": "Ресторан или кафе в Ханкенди."
      }
    },
    {
      "id": "kafe-neqsicahan",
      "img": "images/kafe-neqsicahan-1.jpg",
      "gallery": [
        "images/kafe-neqsicahan-1.jpg",
        "images/kafe-neqsicahan-2.jpg",
        "images/kafe-neqsicahan-3.jpg"
      ],
      "name": {
        "AZ": "Kafe Nəqşicahan",
        "ENG": "Kafe Nəqşicahan",
        "RU": "Kafe Nəqşicahan"
      },
      "short": {
        "AZ": "Xankəndidə restoran və ya kafe.",
        "ENG": "A restaurant or cafe in Khankendi.",
        "RU": "Ресторан или кафе в Ханкенди."
      },
      "desc": {
        "AZ": "Xankəndidə restoran və ya kafe.",
        "ENG": "A restaurant or cafe in Khankendi.",
        "RU": "Ресторан или кафе в Ханкенди."
      },
      "phones": [
        "+994 50 394 42 21"
      ],
      "instagram": "neqsicahan_xankendi"
    },
    {
      "id": "zefer-sufresi",
      "img": "images/zefer-sufresi-1.jpg",
      "gallery": [
        "images/zefer-sufresi-1.jpg"
      ],
      "name": {
        "AZ": "Zəfər süfrəsi",
        "ENG": "Zəfər süfrəsi",
        "RU": "Zəfər süfrəsi"
      },
      "short": {
        "AZ": "Xankəndidə restoran və ya kafe.",
        "ENG": "A restaurant or cafe in Khankendi.",
        "RU": "Ресторан или кафе в Ханкенди."
      },
      "desc": {
        "AZ": "Xankəndidə restoran və ya kafe.",
        "ENG": "A restaurant or cafe in Khankendi.",
        "RU": "Ресторан или кафе в Ханкенди."
      },
      "phones": [
        "+994 51 447 70 90"
      ],
      "instagram": "zefersufresi.xankendi"
    },
    {
      "id": "birbag-pub-restoran",
      "img": "",
      "gallery": [],
      "name": {
        "AZ": "Birbağ Pub & Restoran",
        "ENG": "Birbağ Pub & Restoran",
        "RU": "Birbağ Pub & Restoran"
      },
      "short": {
        "AZ": "Xankəndidə restoran və ya kafe.",
        "ENG": "A restaurant or cafe in Khankendi.",
        "RU": "Ресторан или кафе в Ханкенди."
      },
      "desc": {
        "AZ": "Xankəndidə restoran və ya kafe.",
        "ENG": "A restaurant or cafe in Khankendi.",
        "RU": "Ресторан или кафе в Ханкенди."
      },
      "phones": [
        "+994 10 300 60 10"
      ],
      "instagram": "birbag_restoran"
    },
    {
      "id": "qarabag-dastani",
      "img": "images/qarabag-dastani-1.jpg",
      "gallery": [
        "images/qarabag-dastani-1.jpg",
        "images/qarabag-dastani-2.jpg",
        "images/qarabag-dastani-3.jpg",
        "images/qarabag-dastani-4.jpg"
      ],
      "name": {
        "AZ": "Qarabağ Dastanı",
        "ENG": "Qarabağ Dastanı",
        "RU": "Qarabağ Dastanı"
      },
      "short": {
        "AZ": "Xankəndidə restoran və ya kafe.",
        "ENG": "A restaurant or cafe in Khankendi.",
        "RU": "Ресторан или кафе в Ханкенди."
      },
      "desc": {
        "AZ": "Xankəndidə restoran və ya kafe.",
        "ENG": "A restaurant or cafe in Khankendi.",
        "RU": "Ресторан или кафе в Ханкенди."
      },
      "phones": [
        "+994 99 229 14 04"
      ],
      "instagram": "qarabag_dastan"
    },
    {
      "id": "fateh-restoran",
      "img": "images/fateh-restoran-1.jpg",
      "gallery": [
        "images/fateh-restoran-1.jpg",
        "images/fateh-restoran-2.jpg",
        "images/fateh-restoran-3.jpg"
      ],
      "name": {
        "AZ": "Fateh Restoran",
        "ENG": "Fateh Restoran",
        "RU": "Fateh Restoran"
      },
      "short": {
        "AZ": "Xankəndidə restoran və ya kafe.",
        "ENG": "A restaurant or cafe in Khankendi.",
        "RU": "Ресторан или кафе в Ханкенди."
      },
      "desc": {
        "AZ": "Xankəndidə restoran və ya kafe.",
        "ENG": "A restaurant or cafe in Khankendi.",
        "RU": "Ресторан или кафе в Ханкенди."
      }
    },
    {
      "id": "mingecevir-baliq-evi",
      "img": "images/mingecevir-baliq-evi-1.jpg",
      "gallery": [
        "images/mingecevir-baliq-evi-1.jpg",
        "images/mingecevir-baliq-evi-2.jpg",
        "images/mingecevir-baliq-evi-3.jpg"
      ],
      "name": {
        "AZ": "Mingəçevir balıq evi",
        "ENG": "Mingəçevir balıq evi",
        "RU": "Mingəçevir balıq evi"
      },
      "short": {
        "AZ": "Xankəndidə restoran və ya kafe.",
        "ENG": "A restaurant or cafe in Khankendi.",
        "RU": "Ресторан или кафе в Ханкенди."
      },
      "desc": {
        "AZ": "Xankəndidə restoran və ya kafe.",
        "ENG": "A restaurant or cafe in Khankendi.",
        "RU": "Ресторан или кафе в Ханкенди."
      },
      "phones": [
        "+994 77 319 76 75"
      ],
      "instagram": "mingecevir_balig_evi"
    }
  ],
  "hotels_xankendi": [
    {
      "id": "cinar-hotel",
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
    },
    {
      "id": "cennet-istisu",
      "img": "images/cennet-istisu-1.jpg",
      "gallery": [
        "images/cennet-istisu-1.jpg",
        "images/cennet-istisu-2.jpg",
        "images/cennet-istisu-3.jpg",
        "images/cennet-istisu-4.jpg"
      ],
      "name": {
        "AZ": "Cənnət İstisu",
        "ENG": "Cənnət İstisu",
        "RU": "Cənnət İstisu"
      },
      "short": {
        "AZ": "Xankəndidə qonaqlar üçün yerləşmə məkanı.",
        "ENG": "Accommodation for guests in Khankendi.",
        "RU": "Место проживания для гостей в Ханкенди."
      },
      "desc": {
        "AZ": "Xankəndidə qonaqlar üçün yerləşmə məkanı.",
        "ENG": "Accommodation for guests in Khankendi.",
        "RU": "Место проживания для гостей в Ханкенди."
      },
      "phones": [
        "+994 50 230 05 03"
      ]
    },
    {
      "id": "sedef-hotel",
      "img": "",
      "gallery": [],
      "name": {
        "AZ": "Sədəf Hotel",
        "ENG": "Sədəf Hotel",
        "RU": "Sədəf Hotel"
      },
      "short": {
        "AZ": "Xankəndidə qonaqlar üçün yerləşmə məkanı.",
        "ENG": "Accommodation for guests in Khankendi.",
        "RU": "Место проживания для гостей в Ханкенди."
      },
      "desc": {
        "AZ": "Xankəndidə qonaqlar üçün yerləşmə məkanı.",
        "ENG": "Accommodation for guests in Khankendi.",
        "RU": "Место проживания для гостей в Ханкенди."
      },
      "phones": [
        "+994 10 722 05 55"
      ],
      "instagram": "sedef_hotel"
    },
    {
      "id": "bulud-hotel",
      "img": "images/bulud-hotel-1.jpg",
      "gallery": [
        "images/bulud-hotel-1.jpg"
      ],
      "name": {
        "AZ": "Bulud hotel",
        "ENG": "Bulud hotel",
        "RU": "Bulud hotel"
      },
      "short": {
        "AZ": "Xankəndidə qonaqlar üçün yerləşmə məkanı.",
        "ENG": "Accommodation for guests in Khankendi.",
        "RU": "Место проживания для гостей в Ханкенди."
      },
      "desc": {
        "AZ": "Xankəndidə qonaqlar üçün yerləşmə məkanı.",
        "ENG": "Accommodation for guests in Khankendi.",
        "RU": "Место проживания для гостей в Ханкенди."
      }
    },
    {
      "id": "zirve-hotel",
      "img": "images/zirve-hotel-1.jpg",
      "gallery": [
        "images/zirve-hotel-1.jpg",
        "images/zirve-hotel-2.jpg",
        "images/zirve-hotel-3.jpg",
        "images/zirve-hotel-4.jpg",
        "images/zirve-hotel-5.jpg"
      ],
      "name": {
        "AZ": "Zirvə Hotel",
        "ENG": "Zirvə Hotel",
        "RU": "Zirvə Hotel"
      },
      "short": {
        "AZ": "Xankəndidə qonaqlar üçün yerləşmə məkanı.",
        "ENG": "Accommodation for guests in Khankendi.",
        "RU": "Место проживания для гостей в Ханкенди."
      },
      "desc": {
        "AZ": "Xankəndidə qonaqlar üçün yerləşmə məkanı.",
        "ENG": "Accommodation for guests in Khankendi.",
        "RU": "Место проживания для гостей в Ханкенди."
      },
      "phones": [
        "+994 10 400 26 26"
      ],
      "instagram": "zirvehotelkhankendi"
    },
    {
      "id": "cahan-hotel",
      "img": "images/cahan-hotel-1.jpg",
      "gallery": [
        "images/cahan-hotel-1.jpg",
        "images/cahan-hotel-2.jpg",
        "images/cahan-hotel-3.jpg",
        "images/cahan-hotel-4.jpg",
        "images/cahan-hotel-5.jpg"
      ],
      "name": {
        "AZ": "Cahan Hotel",
        "ENG": "Cahan Hotel",
        "RU": "Cahan Hotel"
      },
      "short": {
        "AZ": "Xankəndidə qonaqlar üçün yerləşmə məkanı.",
        "ENG": "Accommodation for guests in Khankendi.",
        "RU": "Место проживания для гостей в Ханкенди."
      },
      "desc": {
        "AZ": "Xankəndidə qonaqlar üçün yerləşmə məkanı.",
        "ENG": "Accommodation for guests in Khankendi.",
        "RU": "Место проживания для гостей в Ханкенди."
      },
      "phones": [
        "+994 10 256 06 06"
      ],
      "instagram": "cahanhotel.az"
    },
    {
      "id": "qedim-kerkicahan-hotel-restoran",
      "img": "images/qedim-kerkicahan-hotel-restoran-1.jpg",
      "gallery": [
        "images/qedim-kerkicahan-hotel-restoran-1.jpg",
        "images/qedim-kerkicahan-hotel-restoran-2.jpg",
        "images/qedim-kerkicahan-hotel-restoran-3.jpg"
      ],
      "name": {
        "AZ": "Qədim Kərkicahan Hotel & Restoran",
        "ENG": "Qədim Kərkicahan Hotel & Restoran",
        "RU": "Qədim Kərkicahan Hotel & Restoran"
      },
      "short": {
        "AZ": "Xankəndidə qonaqlar üçün yerləşmə məkanı.",
        "ENG": "Accommodation for guests in Khankendi.",
        "RU": "Место проживания для гостей в Ханкенди."
      },
      "desc": {
        "AZ": "Xankəndidə qonaqlar üçün yerləşmə məkanı.",
        "ENG": "Accommodation for guests in Khankendi.",
        "RU": "Место проживания для гостей в Ханкенди."
      },
      "phones": [
        "+994 55 209 05 02"
      ],
      "instagram": "qedimkerkicahanrestoran.hotel"
    },
    {
      "id": "ulus-hotel-restaurant",
      "img": "images/ulus-hotel-restaurant-1.jpg",
      "gallery": [
        "images/ulus-hotel-restaurant-1.jpg",
        "images/ulus-hotel-restaurant-2.jpg"
      ],
      "name": {
        "AZ": "Ulus Hotel & Restaurant",
        "ENG": "Ulus Hotel & Restaurant",
        "RU": "Ulus Hotel & Restaurant"
      },
      "short": {
        "AZ": "Xankəndidə qonaqlar üçün yerləşmə məkanı.",
        "ENG": "Accommodation for guests in Khankendi.",
        "RU": "Место проживания для гостей в Ханкенди."
      },
      "desc": {
        "AZ": "Xankəndidə qonaqlar üçün yerləşmə məkanı.",
        "ENG": "Accommodation for guests in Khankendi.",
        "RU": "Место проживания для гостей в Ханкенди."
      },
      "phones": [
        "+994 77 223 40 00"
      ],
      "instagram": "ulushotel"
    },
    {
      "id": "qala-hotel-xankendi",
      "img": "images/qala-hotel-xankendi-1.jpg",
      "gallery": [
        "images/qala-hotel-xankendi-1.jpg",
        "images/qala-hotel-xankendi-2.jpg",
        "images/qala-hotel-xankendi-3.jpg",
        "images/qala-hotel-xankendi-4.jpg",
        "images/qala-hotel-xankendi-5.jpg"
      ],
      "name": {
        "AZ": "Qala Hotel Xankəndi",
        "ENG": "Qala Hotel Xankəndi",
        "RU": "Qala Hotel Xankəndi"
      },
      "short": {
        "AZ": "Xankəndidə qonaqlar üçün yerləşmə məkanı.",
        "ENG": "Accommodation for guests in Khankendi.",
        "RU": "Место проживания для гостей в Ханкенди."
      },
      "desc": {
        "AZ": "Xankəndidə qonaqlar üçün yerləşmə məkanı.",
        "ENG": "Accommodation for guests in Khankendi.",
        "RU": "Место проживания для гостей в Ханкенди."
      },
      "phones": [
        "+994 51 827 71 41"
      ],
      "instagram": "qalahotel_xankendi"
    },
    {
      "id": "xankendi-hotel",
      "img": "images/xankendi-hotel-1.jpg",
      "gallery": [
        "images/xankendi-hotel-1.jpg",
        "images/xankendi-hotel-2.jpg",
        "images/xankendi-hotel-3.jpg",
        "images/xankendi-hotel-4.jpg"
      ],
      "name": {
        "AZ": "Xankəndi Hotel",
        "ENG": "Xankəndi Hotel",
        "RU": "Xankəndi Hotel"
      },
      "short": {
        "AZ": "Xankəndidə qonaqlar üçün yerləşmə məkanı.",
        "ENG": "Accommodation for guests in Khankendi.",
        "RU": "Место проживания для гостей в Ханкенди."
      },
      "desc": {
        "AZ": "Xankəndidə qonaqlar üçün yerləşmə məkanı.",
        "ENG": "Accommodation for guests in Khankendi.",
        "RU": "Место проживания для гостей в Ханкенди."
      },
      "phones": [
        "+994 12 585 00 85"
      ]
    },
    {
      "id": "qarabag-hotel",
      "img": "images/qarabag-hotel-1.jpg",
      "gallery": [
        "images/qarabag-hotel-1.jpg",
        "images/qarabag-hotel-2.jpg",
        "images/qarabag-hotel-3.jpg"
      ],
      "name": {
        "AZ": "Qarabağ Hotel",
        "ENG": "Qarabağ Hotel",
        "RU": "Qarabağ Hotel"
      },
      "short": {
        "AZ": "Xankəndidə qonaqlar üçün yerləşmə məkanı.",
        "ENG": "Accommodation for guests in Khankendi.",
        "RU": "Место проживания для гостей в Ханкенди."
      },
      "desc": {
        "AZ": "Xankəndidə qonaqlar üçün yerləşmə məkanı.",
        "ENG": "Accommodation for guests in Khankendi.",
        "RU": "Место проживания для гостей в Ханкенди."
      },
      "phones": [
        "+994 12 585 00 85"
      ]
    },
    {
      "id": "sefeq-hotel",
      "img": "images/sefeq-hotel-1.jpg",
      "gallery": [
        "images/sefeq-hotel-1.jpg",
        "images/sefeq-hotel-2.jpg",
        "images/sefeq-hotel-3.jpg",
        "images/sefeq-hotel-4.jpg"
      ],
      "name": {
        "AZ": "Şəfəq Hotel",
        "ENG": "Şəfəq Hotel",
        "RU": "Şəfəq Hotel"
      },
      "short": {
        "AZ": "Xankəndidə qonaqlar üçün yerləşmə məkanı.",
        "ENG": "Accommodation for guests in Khankendi.",
        "RU": "Место проживания для гостей в Ханкенди."
      },
      "desc": {
        "AZ": "Xankəndidə qonaqlar üçün yerləşmə məkanı.",
        "ENG": "Accommodation for guests in Khankendi.",
        "RU": "Место проживания для гостей в Ханкенди."
      },
      "phones": [
        "+994 50 691 41 11"
      ],
      "tiktok": "sefeqhotel.xankendi"
    },
    {
      "id": "villa-hotel",
      "img": "images/villa-hotel-1.jpg",
      "gallery": [
        "images/villa-hotel-1.jpg",
        "images/villa-hotel-2.jpg"
      ],
      "name": {
        "AZ": "Villa Hotel",
        "ENG": "Villa Hotel",
        "RU": "Villa Hotel"
      },
      "short": {
        "AZ": "Xankəndidə qonaqlar üçün yerləşmə məkanı.",
        "ENG": "Accommodation for guests in Khankendi.",
        "RU": "Место проживания для гостей в Ханкенди."
      },
      "desc": {
        "AZ": "Xankəndidə qonaqlar üçün yerləşmə məkanı.",
        "ENG": "Accommodation for guests in Khankendi.",
        "RU": "Место проживания для гостей в Ханкенди."
      },
      "phones": [
        "+994 51 811 01 01"
      ],
      "instagram": "xankendivillahotel"
    },
    {
      "id": "zumrud-hotel",
      "img": "images/zumrud-hotel-1.jpg",
      "gallery": [
        "images/zumrud-hotel-1.jpg"
      ],
      "name": {
        "AZ": "Zümrüd Hotel",
        "ENG": "Zümrüd Hotel",
        "RU": "Zümrüd Hotel"
      },
      "short": {
        "AZ": "Xankəndidə qonaqlar üçün yerləşmə məkanı.",
        "ENG": "Accommodation for guests in Khankendi.",
        "RU": "Место проживания для гостей в Ханкенди."
      },
      "desc": {
        "AZ": "Xankəndidə qonaqlar üçün yerləşmə məkanı.",
        "ENG": "Accommodation for guests in Khankendi.",
        "RU": "Место проживания для гостей в Ханкенди."
      },
      "phones": [
        "+994 50 227 57 77",
        "+994 55 227 57 77"
      ],
      "instagram": "zumrud_hotel_xankendi"
    },
    {
      "id": "badam-hotel-restoran",
      "img": "images/badam-hotel-restoran-1.jpg",
      "gallery": [
        "images/badam-hotel-restoran-1.jpg",
        "images/badam-hotel-restoran-2.jpg",
        "images/badam-hotel-restoran-3.jpg"
      ],
      "name": {
        "AZ": "Badam Hotel & Restoran",
        "ENG": "Badam Hotel & Restoran",
        "RU": "Badam Hotel & Restoran"
      },
      "short": {
        "AZ": "Xankəndidə qonaqlar üçün yerləşmə məkanı.",
        "ENG": "Accommodation for guests in Khankendi.",
        "RU": "Место проживания для гостей в Ханкенди."
      },
      "desc": {
        "AZ": "Xankəndidə qonaqlar üçün yerləşmə məkanı.",
        "ENG": "Accommodation for guests in Khankendi.",
        "RU": "Место проживания для гостей в Ханкенди."
      },
      "phones": [
        "+994 70 525 26 26",
        "+994 50 500 01 18"
      ],
      "instagram": "xankendiotelbadam"
    },
    {
      "id": "ocaq-xankendi-restoran-qonaq-evi",
      "img": "images/ocaq-xankendi-restoran-qonaq-evi-1.jpg",
      "gallery": [
        "images/ocaq-xankendi-restoran-qonaq-evi-1.jpg",
        "images/ocaq-xankendi-restoran-qonaq-evi-2.jpg",
        "images/ocaq-xankendi-restoran-qonaq-evi-3.jpg",
        "images/ocaq-xankendi-restoran-qonaq-evi-4.jpg"
      ],
      "name": {
        "AZ": "Ocaq Xankəndi Restoran & Qonaq evi",
        "ENG": "Ocaq Xankəndi Restoran & Qonaq evi",
        "RU": "Ocaq Xankəndi Restoran & Qonaq evi"
      },
      "short": {
        "AZ": "Xankəndidə qonaqlar üçün yerləşmə məkanı.",
        "ENG": "Accommodation for guests in Khankendi.",
        "RU": "Место проживания для гостей в Ханкенди."
      },
      "desc": {
        "AZ": "Xankəndidə qonaqlar üçün yerləşmə məkanı.",
        "ENG": "Accommodation for guests in Khankendi.",
        "RU": "Место проживания для гостей в Ханкенди."
      },
      "phones": [
        "+994 10 420 26 26"
      ],
      "instagram": "ocaq.restoran.qonaqevi"
    },
    {
      "id": "sah-eseri-hotel-spa-xankendi",
      "img": "images/sah-eseri-hotel-spa-xankendi-1.jpg",
      "gallery": [
        "images/sah-eseri-hotel-spa-xankendi-1.jpg",
        "images/sah-eseri-hotel-spa-xankendi-2.jpg",
        "images/sah-eseri-hotel-spa-xankendi-3.jpg",
        "images/sah-eseri-hotel-spa-xankendi-4.jpg",
        "images/sah-eseri-hotel-spa-xankendi-5.jpg",
        "images/sah-eseri-hotel-spa-xankendi-6.jpg"
      ],
      "name": {
        "AZ": "Şah Əsəri Hotel & SPA Xankəndi",
        "ENG": "Şah Əsəri Hotel & SPA Xankəndi",
        "RU": "Şah Əsəri Hotel & SPA Xankəndi"
      },
      "short": {
        "AZ": "Xankəndidə qonaqlar üçün yerləşmə məkanı.",
        "ENG": "Accommodation for guests in Khankendi.",
        "RU": "Место проживания для гостей в Ханкенди."
      },
      "desc": {
        "AZ": "Xankəndidə qonaqlar üçün yerləşmə məkanı.",
        "ENG": "Accommodation for guests in Khankendi.",
        "RU": "Место проживания для гостей в Ханкенди."
      },
      "phones": [
        "+994 546 40 40",
        "+994 99 201 40 40",
        "+994 10 218 05 32"
      ],
      "instagram": "shaheseri.khankendi"
    }
  ],
  "shops_xankendi": [],
  "parks_xankendi": [
    {
      "id": "xankendi-zefer-parki",
      "img": "",
      "gallery": [],
      "name": {
        "AZ": "Zəfər Parkı",
        "ENG": "Victory Park",
        "RU": "Парк Победы"
      },
      "short": {
        "AZ": "44 günlük Vətən müharibəsi Qələbəsinə həsr olunmuş 9 hektarlıq park və Zəfər tağı.",
        "ENG": "A 9-hectare park with a Victory Arch dedicated to the 44-day Patriotic War.",
        "RU": "Парк площадью 9 гектаров с Аркой Победы, посвящённый 44-дневной Отечественной войне."
      },
      "desc": {
        "AZ": "Xankəndi şəhərində yaradılan Zəfər parkı Azərbaycan xalqının tarixi ədalətin bərpası və öz ərazi bütövlüyünün qorunması uğrunda göstərdiyi döyüş əzmini, misilsiz qəhrəmanlığını və 44 günlük Vətən müharibəsi zamanı qazandığı möhtəşəm Qələbəni əks etdirir.\n\nXankəndi şəhərində, Ağdərə və Xocalı rayonlarında Bərpa, Tikinti və İdarəetmə Xidməti publik hüquqi şəxsin İctimaiyyətlə əlaqələr şöbəsinin müdiri Afət Telmanqızı AZƏRTAC-ın bölgə müxbirinə bildirib ki, Zəfər parkının ümumi sahəsi 9 hektardır. Parkın girişindən Zəfər tağına doğru 44 pilləkən salınıb. Onların mərkəzi hissəsində quraşdırılmış lövhələr üzərində müharibənin gedişi barədə məlumatlar, o cümlədən azad olunmuş yaşayış məntəqələrinin adları yazılıb. Eyni zamanda, 2023-cü ildə keçirilmiş antiterror əməliyyatının nəticələrini əks etdirən məlumatlar da lövhələrdə qeyd olunub.\n\nZəfər tağının hündürlüyü Vətən müharibəsi günlərinin sayına görə rəmzi olaraq 44 metr təşkil edir. Bina 10 mərtəbədən və terrasdan ibarətdir. Terrasda Zəfər Günü ilə bağlı 8 rəqəmini simvolizə edən konstruksiya inşa olunub. Doqquzuncu mərtəbədə “Zəfər qalereyası” sərgi-nümayiş zalı yaradılıb.\n\nParkın ərazisində genişmiqyaslı abadlıq və quruculuq işləri həyata keçirilib, fəvvarələr yaradılıb, işıqlandırma və musiqilərin səsləndirilməsi üçün sistemlər quraşdırılıb. İnşaat işləri zamanı mövcud ağacların qorunmasına xüsusi diqqət yetirilib. Ümumilikdə parka 500-dən çox ağac və 11 mindən artıq kol və gül əkilib.\n\nZəfər parkı Xankəndi sakinlərinin və qonaqların asudə vaxtlarının səmərəli təşkilinə xidmət edəcək. Bundan başqa, belə istirahət məkanlarının yaradılması işğaldan azad olunmuş ərazilərdə görülən genişmiqyaslı bərpa-quruculuq işlərinin uğurla davam etdiyini göstərir.\n\nXatırladaq ki, Prezident İlham Əliyev və birinci xanım Mehriban Əliyeva dekabrın 24-də Xankəndi şəhərində Zəfər parkının açılışında iştirak ediblər.",
        "ENG": "Victory Park in Khankendi reflects the Azerbaijani people's fighting spirit and the victory of the 44-day Patriotic War. The park covers 9 hectares, and 44 steps lead from the entrance to the Victory Arch. The Arch is symbolically 44 metres high, for the number of days of the war, and has 10 floors and a terrace. A 'Victory Gallery' exhibition hall is located on the ninth floor. The park has fountains, lighting and music systems, and more than 500 trees and over 11,000 shrubs and flowers were planted.",
        "RU": "Парк Победы в Ханкенди отражает боевой дух азербайджанского народа и победу в 44-дневной Отечественной войне. Площадь парка — 9 гектаров, от входа к Арке Победы ведут 44 ступени. Высота Арки символически составляет 44 метра по числу дней войны; в ней 10 этажей и терраса. На девятом этаже расположен выставочный зал «Галерея Победы». В парке есть фонтаны, системы освещения и музыки, посажено более 500 деревьев и свыше 11 тысяч кустов и цветов."
      }
    }
  ],
  "beauty_xankendi": [
    {
      "id": "xan-qizi-gozellik-salonu",
      "img": "images/xan-qizi-gozellik-salonu-1.jpg",
      "gallery": [
        "images/xan-qizi-gozellik-salonu-1.jpg",
        "images/xan-qizi-gozellik-salonu-2.jpg",
        "images/xan-qizi-gozellik-salonu-3.jpg",
        "images/xan-qizi-gozellik-salonu-4.jpg"
      ],
      "name": {
        "AZ": "Xan qızı gözəllik salonu",
        "ENG": "Xan qızı gözəllik salonu",
        "RU": "Xan qızı gözəllik salonu"
      },
      "short": {
        "AZ": "Xankəndidə gözəllik salonu.",
        "ENG": "A beauty salon in Khankendi.",
        "RU": "Салон красоты в Ханкенди."
      },
      "desc": {
        "AZ": "Xankəndidə gözəllik salonu.",
        "ENG": "A beauty salon in Khankendi.",
        "RU": "Салон красоты в Ханкенди."
      },
      "phones": [
        "+994 99 722 92 01"
      ],
      "instagram": "xanqizi_beautyy_xankendi"
    },
    {
      "id": "aynur-gozellik-salonu",
      "img": "",
      "gallery": [],
      "name": {
        "AZ": "Aynur gözəllik salonu",
        "ENG": "Aynur gözəllik salonu",
        "RU": "Aynur gözəllik salonu"
      },
      "short": {
        "AZ": "Xankəndidə gözəllik salonu.",
        "ENG": "A beauty salon in Khankendi.",
        "RU": "Салон красоты в Ханкенди."
      },
      "desc": {
        "AZ": "Xankəndidə gözəllik salonu.",
        "ENG": "A beauty salon in Khankendi.",
        "RU": "Салон красоты в Ханкенди."
      },
      "phones": [
        "+994 51 774 59 69"
      ],
      "tiktok": "xankendi.aynur.salon"
    }
  ],
  "landmarks_xankendi": [
    {
      "id": "qirxqiz-dagi",
      "img": "",
      "gallery": [],
      "name": {
        "AZ": "Qırxqız dağı",
        "ENG": "Qirkhgiz Mountain",
        "RU": "Гора Кырхгыз"
      },
      "short": {
        "AZ": "Qarabağ silsiləsinin ən hündür zirvələrindən biri (2629 m), 40 qız haqqında rəvayətlə məşhurdur.",
        "ENG": "One of the highest peaks of the Karabakh range (2,629 m), known for the legend of forty girls.",
        "RU": "Одна из высочайших вершин Карабахского хребта (2629 м), известная легендой о сорока девушках."
      },
      "desc": {
        "AZ": "Belə rəvayətlərin biri də şərq ətəklərində Xankəndi şəhəri yerləşən, Qarabağ dağ silsiləsinin ən hündür zirvələrindən olan (2 min 629 m) Qırxqız haqqındadır. Rəvayətdə deyilir: “Bir gün 40 nəfər qız o zirvədəki “Qızlar bulağı” adlanan və insana bənzərsiz gözəllik bəxş edən çeşmədən su içməyə qalxırlar. Onların hər biri güclü və yaraşıqlı bir oğlanı sevirmiş. Bulaq başında olarkən qızlara xəbər çatır ki, sevdikləri oğlanlar döyüşdə həlak olublar. Məhəbbət oxu daşa dəyən nakam qızlar özləri də elə həmin yerdə bir-bir daşa dönürlər. Bundan sonra ora “Qırxqız” adlandırılır”.\n\nBu əhvalat Qarabağ savaşlarında həlak olmuş nişanlı könül ortaqlı igidlərimizin taleyi ilə də səsləşir.",
        "ENG": "Qirkhgiz is one of the highest peaks of the Karabakh range (2,629 m); Khankendi lies at its eastern foothills. According to the legend, forty girls climbed to the 'Girls' Spring' on the summit and learned there that the young men they loved had fallen in battle. They turned to stone on the spot, and the mountain was named Qirkhgiz after them.",
        "RU": "Кырхгыз — одна из высочайших вершин Карабахского хребта (2629 м), у восточных склонов которой расположен Ханкенди. По легенде, сорок девушек поднялись к роднику «Гызлар булагы» на вершине и узнали там, что их возлюбленные погибли в бою. Они тут же превратились в камни, и гора получила название Кырхгыз."
      }
    },
    {
      "id": "xan-bagi-karvansarasi",
      "img": "",
      "gallery": [],
      "name": {
        "AZ": "Xan bağı karvansarası",
        "ENG": "Khan Bagh Caravanserai",
        "RU": "Караван-сарай «Хан баги»"
      },
      "short": {
        "AZ": "XIX əsrə aid mehmanxana tipli tarixi karvansara.",
        "ENG": "A historic 19th-century caravanserai inn.",
        "RU": "Исторический караван-сарай XIX века."
      },
      "desc": {
        "AZ": "Xankəndidə tarixi abidələrin sayı da az deyil. Ötən əsrin 30-cu illərinə qədər fəaliyyətini davam etdirmiş mehmanxana tipli “Xan bağı” karvansarası XIX əsrin yadigarlarından idi. Bu milli mehmanxana Qarqar çayının sol yaxasında, Şuşa–Ağdam yolunun üstündə, Malıbəyli körpüsünün yaxınlığında inşa edilmişdi. Tarixi abidə hündür və yoğun gövdəli beşbarmaq çinar ağaclarının sərin kölgəsində, suyu bumbuz, dişgöynədən bir bulağın iki addımlığında idi.\n\nGorusdan Yevlax səmtinə, Aşağı Qarabağdan Zəngəzura tərəf gəlib-gedənlər çox vaxt dayanacaq məntəqəsi rolu oynayan bu karvansarada gecələyirmişlər. Burda qonaqlara yüksək səviyyədə xidmət göstərilirmiş. Karvansarada geniş və səliqəli yataq otaqları, yeməkxana, çayxana, bərbərxana, ayrıca musiqi salonu var idi. Hər gün bura xanəndələr və çalğıçılar dəstəsi dəvət olunurmuş, bəzən də təntənəli musiqi məclisləri qurulurmuş. Karvansaranın həyətində buzxana, nalbəndxana, dəmirçixana, topdansatış bazarı fəaliyyət göstərirmiş. Çapar atlarının dincəlməsi üçün meydança da düzəldilibmiş.",
        "ENG": "The Khan Bagh caravanserai was a hotel-type inn of the 19th century that operated until the 1930s. It stood on the left bank of the Gargar River on the Shusha–Aghdam road, in the shade of old plane trees beside a cold spring. Travellers stayed here overnight. It had guest rooms, a restaurant, a tea house, a barber shop and a music hall, with singers and musicians invited every day. The courtyard held an ice house, a farrier's and a blacksmith's workshop and a wholesale market.",
        "RU": "Караван-сарай «Хан баги» — гостиница XIX века, работавшая до 1930-х годов. Она находилась на левом берегу реки Каркар, на дороге Шуша–Агдам, в тени старых чинаров рядом с холодным родником. Здесь ночевали путники. В караван-сарае были спальные комнаты, ресторан, чайхана, парикмахерская и музыкальный зал, куда ежедневно приглашали ханенде и музыкантов. Во дворе работали ледник, подковная и кузница, а также оптовый рынок."
      }
    },
    {
      "id": "xankendi-kurqanlari",
      "img": "",
      "gallery": [],
      "name": {
        "AZ": "Xankəndi kurqanları",
        "ENG": "Khankendi Kurgans",
        "RU": "Курганы Ханкенди"
      },
      "short": {
        "AZ": "İlk Tunc dövrünə aid qədim dəfn yerləri.",
        "ENG": "Ancient burial mounds from the Early Bronze Age.",
        "RU": "Древние курганы эпохи ранней бронзы."
      },
      "desc": {
        "AZ": "Şəhərdə və onun ətrafında qədim tarixin yadigarları olan kurqanlar da var. Bu ərazilərdə 1890-cı ildə alman əsilli tədqiqatçı-müəllim Emil Resler, 1938-ci ildə isə Azərbaycanda arxeologiya elminin banilərindən olan Yakov Hummel qazıntı-axtarış işləri aparıblar.\n\nİndiki Xankəndi şəhərində aşkar edilmiş kurqan eramızdan əvvəl III minilliyin əvvəllərinə – ilk Tunc dövrünə və Kür–Araz mədəniyyətinin ilk mərhələsinə aid edilir. Kurqan ailəvi və ya qəbiləyə məxsus dəfn yeri olub. Burada insan cəsədlərinin qalıqları ilə yanaşı, daş kürzlər, mis, xəncər tiyələri, daş həvəngdəstə, ox ucları, sümük alətlər, qızıl muncuq və asmalar, eləcə də heyvan sümükləri aşkar olunub. Xankəndinin qərb qurtaracağında – Kərkicahan kəndində yerli sakinlər yer şumlayarkən müxtəlif arxeoloji əşyalar tapdıqdan sonra (1938) Azərbaycan Elmlər Akademiyası Y.Hummelin rəhbərliyi ilə bura ekspedisiya göndərib. Qazıntı aparılan yerdə heç bir dəfn əlaməti görünməyib, tunc əşyalar, baltalar, toppuzlar, kiçik borular, məftil parçası, birbuynuzlu heyvan və bir quş fiquru, bir neçə balıqqulağı, altı kiloqrama qədər müxtəlif formalı əqiq muncuq yığılmış böyük bir gil küp tapılıb.\n\nHəmin yerdən 200 metr aralıda aparılan qazıntı zamanı 3 daş qutu, 1 kult süxuru və 1 torpaq qəbir aşkar edilib. Daş qutulardan qara gildən, sümükdən, dəmir və obsidiandan düzəldilmiş qablar çıxıb.\n\nErməni vandallarının 30 illik faciəli münaqişə və qanlı savaşlar dövründə Qarabağın dağlıq hissəsində xalqımıza məxsus mədəni irsin yer üzündən silinməsi ilə bağlı vəhşilikləri Xankəndidə və onun ətrafında daha dağıdıcı olub. Hazırda işğalçılardan və separatçılardan təmizlənmiş Xankəndi şəhərinin tarixində yeni dövr başlanıb. Bu ərazidə Azərbaycan xalqına məxsus mədəni irsin bərpası istiqamətində zəruri iş aparılır.",
        "ENG": "Ancient burial mounds (kurgans) are found in and around the city. Excavations were carried out here in 1890 by Emil Resler and in 1938 by Yakov Hummel, one of the founders of archaeology in Azerbaijan. The kurgan found in present-day Khankendi dates to the early 3rd millennium BC (the Early Bronze Age and the first stage of the Kura–Araxes culture) and served as a family or clan burial site. Finds include human remains, stone vessels, copper items, dagger blades, a stone mortar, arrowheads, bone tools and gold beads. In 1938, further finds were made in Kerkijahan village at the western edge of the city.",
        "RU": "В городе и его окрестностях находятся древние курганы. В 1890 году здесь вёл раскопки Эмиль Реслер, а в 1938 году — Яков Гюммель, один из основоположников археологии в Азербайджане. Курган, обнаруженный на территории нынешнего Ханкенди, относится к началу III тысячелетия до н. э. (ранняя бронза, первый этап куро-аракской культуры) и был семейным или родовым захоронением. Среди находок — останки людей, каменные сосуды, медные изделия, клинки кинжалов, каменная ступка, наконечники стрел, костяные орудия и золотые бусины. В 1938 году новые находки были сделаны в селе Керкиджахан на западной окраине города."
      }
    },
    {
      "id": "xankendi-medeniyyet-merkezi",
      "img": "images/xankendi-medeniyyet-merkezi-1.jpg",
      "gallery": [
        "images/xankendi-medeniyyet-merkezi-1.jpg",
        "images/xankendi-medeniyyet-merkezi-2.jpg",
        "images/xankendi-medeniyyet-merkezi-3.jpg",
        "images/xankendi-medeniyyet-merkezi-4.jpg",
        "images/xankendi-medeniyyet-merkezi-5.jpg"
      ],
      "name": {
        "AZ": "Xankəndi Mədəniyyət Mərkəzi",
        "ENG": "Khankendi Culture Center",
        "RU": "Культурный центр Ханкенди"
      },
      "short": {
        "AZ": "Konsert, kino və mədəni proqramların keçirildiyi yenidən qurulmuş mərkəz.",
        "ENG": "A reconstructed center for concerts, cinema and cultural programs.",
        "RU": "Реконструированный центр концертов, кино и культурных программ."
      },
      "desc": {
        "AZ": "Xankəndi Mədəniyyət Mərkəzi şəhərdə konsert, səhnə və digər mədəni proqramların keçirildiyi məkanlardan biridir. XX əsrin 1960-1970-ci illərində tikilmiş bina əsaslı yenidənqurmadan sonra 28 may 2026-cı ildə istifadəyə verilib. Yenilənmiş mərkəz şəhər sakinləri ilə yanaşı, Qarabağ Universitetinin müəllim və tələbələrinin də qatıldığı proqramlara ev sahibliyi edir.\n\nÜçmərtəbəli binada 348 yerlik zal, kino nümayişi üçün sahə, çoxfunksiyalı otaqlar və yaradıcılıq məşğələləri üçün məkanlar yaradılıb. Səhnə və tamaşaçı zalı musiqi proqramlarını izləmək üçün mərkəzin əsas hissəsidir. Burada həmçinin suvenir mağazası, kassa və qrim otaqları var.\n\nKamera orkestrinin çıxışları mərkəzin səhnə proqramları arasındadır. Musiqi tədbirlərində Azərbaycan bəstəkarlarının əsərləri və xalq mahnıları səslənir. Mərkəzə səfəri planlaşdırarkən konkret konsertin tarixini və iştirak qaydasını cari proqramdan yoxlamaq lazımdır. Xankəndiyə giriş üçün tətbiq olunan səfər qeydiyyatı və marşrut tələbləri də əvvəlcədən dəqiqləşdirilməlidir.",
        "ENG": "The Khankendi Culture Center is one of the venues in the city for concerts, stage performances and other cultural programs. The building, constructed in the 1960s–1970s, was reopened on 28 May 2026 after a major reconstruction. The three-storey building has a 348-seat hall, a cinema area, multifunctional rooms and spaces for creative classes, as well as a souvenir shop, a ticket office and make-up rooms. Before visiting, check the date of a particular concert and the entry rules in the current program, and clarify the trip registration and route requirements for entering Khankendi in advance.",
        "RU": "Культурный центр Ханкенди — одна из площадок города для концертов, сценических и других культурных программ. Здание, построенное в 1960–1970-х годах, было открыто 28 мая 2026 года после капитальной реконструкции. В трёхэтажном здании есть зал на 348 мест, площадка для показа кино, многофункциональные помещения и пространства для творческих занятий, а также сувенирный магазин, касса и гримёрные. Перед посещением проверьте дату конкретного концерта и правила участия по текущей программе, а также заранее уточните требования к регистрации поездки и маршруту для въезда в Ханкенди."
      }
    },
    {
      "id": "xankendi-konqres-merkezi",
      "img": "images/xankendi-konqres-merkezi-1.jpg",
      "gallery": [
        "images/xankendi-konqres-merkezi-1.jpg",
        "images/xankendi-konqres-merkezi-2.jpg"
      ],
      "name": {
        "AZ": "Xankəndi Konqres Mərkəzi",
        "ENG": "Khankendi Congress Center",
        "RU": "Конгресс-центр Ханкенди"
      },
      "short": {
        "AZ": "600 nəfərlik zalı olan müasir konqres və konfrans mərkəzi.",
        "ENG": "A modern congress and conference center with a 600-seat hall.",
        "RU": "Современный конгресс-центр с залом на 600 мест."
      },
      "desc": {
        "AZ": "Müasir texniki avadanlıqlarla təchiz olunmuş Konqres Mərkəzi 6500 kvadratmetr sahəni əhatə edir.\n\nBurada teatral üslubda 600, ziyafət üslubunda isə 350 nəfərlik tədbir zalları, iclas, konfrans otaqları və digər müxtəlif təyinatlı otaqlar yaradılıb.\n\nÖzündə müasirliklə milli memarlıq ənənələrini birləşdirən Mərkəzin binasında müxtəlif konqreslər, konfranslar, seminarlar, işgüzar görüşlər, ölkə və beynəlxalq əhəmiyyətli digər tədbirlərin keçirilməsi üçün geniş imkanlar var. Konqres Mərkəzinin fəaliyyətinin ilkin mərhələsində 12 nəfər daimi iş yeri ilə təmin olunub. Onlardan 8-i Xankəndi, Xocalı, Kəlbəcər və işğaldan azad olunmuş digər ərazilərin sakinləridir.",
        "ENG": "The Khankendi Congress Center is equipped with modern technical equipment and covers 6,500 square metres. It has event halls for 600 people (theatre style) and 350 people (banquet style), as well as meeting and conference rooms. The building combines modern and national architectural traditions and offers wide opportunities for congresses, conferences, seminars, business meetings and other national and international events.",
        "RU": "Конгресс-центр Ханкенди оснащён современным техническим оборудованием и занимает 6500 квадратных метров. Здесь есть залы для мероприятий на 600 человек (театральная рассадка) и 350 человек (банкетная рассадка), а также заседательные и конференц-залы. Здание сочетает современную и национальную архитектурные традиции и предоставляет широкие возможности для проведения конгрессов, конференций, семинаров, деловых встреч и других мероприятий национального и международного значения."
      },
      "phones": [
        "+994 012 585 00 85"
      ],
      "instagram": "xankendicongresscenter"
    },
    {
      "id": "xankendi-biznes-merkezi",
      "img": "",
      "gallery": [],
      "name": {
        "AZ": "Xankəndi Biznes Mərkəzi",
        "ENG": "Khankendi Business Center",
        "RU": "Бизнес-центр Ханкенди"
      },
      "short": {
        "AZ": "Xankəndidə biznes mərkəzi.",
        "ENG": "A business center in Khankendi.",
        "RU": "Бизнес-центр в Ханкенди."
      },
      "desc": {
        "AZ": "Xankəndidə biznes mərkəzi.",
        "ENG": "A business center in Khankendi.",
        "RU": "Бизнес-центр в Ханкенди."
      },
      "phones": [
        "+994 12 585 00 85"
      ],
      "instagram": "xankendibusinesscenter"
    },
    {
      "id": "qarabag-universiteti",
      "img": "images/qarabag-universiteti-1.png",
      "gallery": [
        "images/qarabag-universiteti-1.png"
      ],
      "name": {
        "AZ": "Qarabağ Universiteti",
        "ENG": "Karabakh University",
        "RU": "Карабахский университет"
      },
      "short": {
        "AZ": "2023-cü ildə təsis edilmiş, 2024-cü ildə fəaliyyətə başlamış ali təhsil müəssisəsi.",
        "ENG": "A university established in 2023 that began operating in 2024.",
        "RU": "Университет, основанный в 2023 году и начавший работу в 2024 году."
      },
      "desc": {
        "AZ": "Qarabağ Universiteti Azərbaycan Respublikasının Prezidenti tərəfindən 28 noyabr 2023-cü il tarixli Sərəncamla təsis edilmişdir və bu, Azərbaycanın Qarabağ regionunun dirçəlişində tarixi bir mərhələ olmuşdur.\n\nXankəndi şəhərində yerləşən Universitet Azərbaycan Respublikasının Elm və Təhsil Nazirliyinin tabeliyində fəaliyyət göstərən publik hüquqi şəxsdir. Universitet aydın bir missiya ilə yaradılmışdır: regional yenidənqurmanı və milli inkişafı dəstəkləyən təhsil, tədqiqat və innovasiya mərkəzi kimi fəaliyyət göstərmək.\n\nAzərbaycan Respublikasının Nazirlər Kabineti 6 fevral 2024-cü il tarixində Qarabağ Universitetinin Nizamnaməsini təsdiq etmiş, bununla da universitetin akademik, inzibati və idarəetmə strukturları üçün institusional çərçivə müəyyən edilmişdir.\n\n20 sentyabr 2024-cü il tarixində Prezident İlham Əliyev Universitetin açılış mərasimində iştirak etmiş, müəllim və tələbələrlə görüşmüşdür. Bu, Qarabağ Universitetinin rəsmi fəaliyyətə başlamasını simvolizə etmişdir. Açılış mərasimi universitetin bilik və tədqiqat mərkəzi kimi formalaşmaq ambisiyasını əks etdirmişdir.\n\nQarabağ Universiteti ilk tədris ilinə 23 sentyabr 2024-cü il tarixində 6 fakültə və 27 ixtisas proqramı üzrə 1 154 tələbə ilə başlamışdır. Universitet fəaliyyətə başladığı ilk gündən etibarən müasir, tələbəyönümlü və əmək bazarının tələblərinə uyğun təhsil mühitinin yaradılmasını prioritet kimi müəyyən etmişdir.",
        "ENG": "Karabakh University was established by presidential decree on 28 November 2023. It is a public legal entity under the Ministry of Science and Education, created to serve as an education, research and innovation center supporting regional reconstruction and national development. The university was officially opened on 20 September 2024 and started its first academic year on 23 September 2024 with 1,154 students, 6 faculties and 27 programs.",
        "RU": "Карабахский университет был учреждён указом Президента от 28 ноября 2023 года. Это публичное юридическое лицо при Министерстве науки и образования, созданное как центр образования, исследований и инноваций, поддерживающий восстановление региона и национальное развитие. Университет был официально открыт 20 сентября 2024 года, а первый учебный год начал 23 сентября 2024 года с 1154 студентами, 6 факультетами и 27 специальностями."
      }
    },
    {
      "id": "qarabag-universitetinin-klinakasi",
      "img": "images/qarabag-universitetinin-klinakasi-1.jpg",
      "gallery": [
        "images/qarabag-universitetinin-klinakasi-1.jpg",
        "images/qarabag-universitetinin-klinakasi-2.jpg"
      ],
      "name": {
        "AZ": "Qarabağ Universitetinin Klinikası",
        "ENG": "Karabakh University Clinic",
        "RU": "Клиника Карабахского университета"
      },
      "short": {
        "AZ": "Qarabağ Universitetinə aid klinika.",
        "ENG": "A clinic of Karabakh University.",
        "RU": "Клиника Карабахского университета."
      },
      "desc": {
        "AZ": "Qarabağ Universitetinə aid klinika.",
        "ENG": "A clinic of Karabakh University.",
        "RU": "Клиника Карабахского университета."
      }
    }
  ],
  "restaurants_susa": [],
  "hotels_susa": [],
  "shops_susa": [],
  "parks_susa": [],
  "beauty_susa": [],
  "landmarks_susa": []
};
