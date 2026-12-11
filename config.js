/* ==========================================================================
   СТУДИЯ КРАСОТЫ «ВЕНЕРА» (г. Муром, ул. Московская, 16)
   Все контакты, график, ссылки (DIKIDI, ВКонтакте), рейтинг 5.0 «Хорошее место»
   и подтверждённые базовые цены взяты из открытых источников.
   Прайс, фото и наличие услуг редактируются в admin.html (PIN: 1234).
   ========================================================================== */

const VENERA_CONFIG = {
  id: "venera-murom",
  brand: {
    name: "СТУДИЯ КРАСОТЫ «ВЕНЕРА»",
    shortName: "ВЕНЕРА",
    logoMark: "ВН",
    tagline: "Парикмахерские услуги, окрашивание, уход за волосами и ногтевой сервис в Муроме",
    city: "Муром",
    rating: "5.0",
    award: "Хорошее место",
    workingHours: "Пн–Пт 10:00 – 20:00, Сб 10:00 – 17:00 (по записи)"
  },
  contacts: {
    phone: "+7 (920) 935-03-45",
    phoneHref: "tel:+79209350345",
    dikidiUrl: "https://dikidi.net/1662378",
    vkUrl: "https://vk.com/hairmurom",
    whatsappUrl: "",
    telegramUsername: "",
    email: "",
    address: "г. Муром, ул. Московская, 16 (мкр. Центр, рядом с пл. Победы)"
  },
  directions: [
    {
      category: "haircuts",
      eyebrow: "01 · СТРИЖКИ И УКЛАДКИ",
      title: "Женские, мужские и детские стрижки",
      desc: "Классические и современные стрижки, подравнивание ровным срезом, стрижки горячими ножницами, укладки и причёски.",
      priceFrom: "от 800 ₽",
      image: "./assets/images/colorist.jpg"
    },
    {
      category: "color-care",
      eyebrow: "02 · ОКРАШИВАНИЕ И УХОД",
      title: "Окрашивание и восстановление волос",
      desc: "Все виды окрашивания, SPA-уход, холодное восстановление, ботокс для волос и ручная полировка.",
      priceFrom: "По запросу",
      image: "./assets/images/care.jpg"
    },
    {
      category: "beauty",
      eyebrow: "03 · НОГТИ, БРОВИ И РЕСНИЦЫ",
      title: "Ногтевой сервис и оформление взгляда",
      desc: "Маникюр, оформление бровей и наращивание ресниц в уютной студии в центре Мурома.",
      priceFrom: "По запросу",
      image: "./assets/images/manicure.jpg"
    }
  ],
  categories: [
    { id: "all", label: "Все услуги" },
    { id: "haircuts", label: "Стрижки и укладки" },
    { id: "color-care", label: "Окрашивание и уход" },
    { id: "beauty", label: "Ногти, брови и ресницы" }
  ],
  menu: [
    {
      id: "haircut-women",
      category: "haircuts",
      name: "Женская стрижка",
      weight: "",
      price: 800,
      priceFrom: true,
      image: "./assets/images/colorist.jpg",
      available: true
    },
    {
      id: "haircut-men",
      category: "haircuts",
      name: "Мужская стрижка",
      weight: "",
      price: 800,
      priceFrom: true,
      image: "./assets/images/colorist.jpg",
      available: true
    },
    {
      id: "haircut-trim",
      category: "haircuts",
      name: "Подравнивание волос ровным срезом",
      weight: "",
      price: 800,
      priceFrom: true,
      image: "./assets/images/care.jpg",
      available: true
    },
    {
      id: "haircut-kids",
      category: "haircuts",
      name: "Детская стрижка",
      weight: "",
      price: null,
      priceFrom: false,
      image: "./assets/images/colorist.jpg",
      available: true
    },
    {
      id: "haircut-hot",
      category: "haircuts",
      name: "Стрижка горячими ножницами",
      weight: "",
      price: null,
      priceFrom: false,
      image: "./assets/images/care.jpg",
      available: true
    },
    {
      id: "hair-styling",
      category: "haircuts",
      name: "Укладки и причёски",
      weight: "",
      price: null,
      priceFrom: false,
      image: "./assets/images/interior.jpg",
      available: true
    },
    {
      id: "hair-coloring",
      category: "color-care",
      name: "Окрашивание волос",
      weight: "",
      price: null,
      priceFrom: false,
      image: "./assets/images/colorist.jpg",
      available: true
    },
    {
      id: "hair-spa",
      category: "color-care",
      name: "SPA-уход и холодное восстановление волос",
      weight: "",
      price: null,
      priceFrom: false,
      image: "./assets/images/care.jpg",
      available: true
    },
    {
      id: "hair-botox",
      category: "color-care",
      name: "Ботокс для волос",
      weight: "",
      price: null,
      priceFrom: false,
      image: "./assets/images/care.jpg",
      available: true
    },
    {
      id: "hair-polishing",
      category: "color-care",
      name: "Ручная полировка волос",
      weight: "",
      price: null,
      priceFrom: false,
      image: "./assets/images/care.jpg",
      available: true
    },
    {
      id: "nails-manicure",
      category: "beauty",
      name: "Маникюр и ногтевой сервис",
      weight: "",
      price: null,
      priceFrom: false,
      image: "./assets/images/manicure.jpg",
      available: true
    },
    {
      id: "brows-lashes",
      category: "beauty",
      name: "Оформление бровей и наращивание ресниц",
      weight: "",
      price: null,
      priceFrom: false,
      image: "./assets/images/interior.jpg",
      available: true
    }
  ],
  owner: {
    pin: "1234",
    telegramBot: {
      token: "",
      chatId: ""
    }
  }
};
