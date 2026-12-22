// Начальное наполнение: каталог работ и шаблонов, цены калькулятора.
// Попадает в базу один раз (setup.mjs), дальше всё редактируется в /admin.
// Эти же данные показываются, если база ещё не подключена.
const demo = "https://svytoiy.nuclless.workers.dev/demo/";
const bot = "https://t.me/svytoiy_bot?start=";

export const catalog = [
  {
    title: "AQUADETAIL", type: "site", featured: "on", price: 3000, days: "3–4",
    url: demo + "aquadetail/", image: "/work/aquadetail.webp",
    uk: "Автомийка й детейлінг. Ціна під тип авто, запис на вільний час, заявки в Telegram.",
    ru: "Автомойка и детейлинг. Цена под тип авто, запись на свободное время, заявки в Telegram.",
    en: "Car wash and detailing. Price by car type, booking of free slots, requests sent to Telegram.",
  },
  {
    title: "LUNA", type: "site", featured: "on", price: 3500, days: "3–5",
    url: demo + "luna/", image: "/work/luna.webp",
    uk: "Салон краси або манікюр. Запис до майстра, галерея робіт, дві мови.",
    ru: "Салон красоты или маникюр. Запись к мастеру, галерея работ, два языка.",
    en: "Beauty or nail studio. Booking with a chosen master, a gallery, two languages.",
  },
  {
    title: "BORODA", type: "site", price: 2500, days: "2–3",
    url: demo + "barber", image: "/work/boroda.webp",
    uk: "Барбершоп. Прайс, майстри, онлайн-запис на сайті або через бота.",
    ru: "Барбершоп. Прайс, мастера, онлайн-запись на сайте или через бота.",
    en: "Barbershop. Price list, masters, booking on the site or through a bot.",
  },
  {
    title: "Зерно", titleRu: "Зерно", titleEn: "Zerno", type: "site", price: 2500, days: "2–3",
    url: demo + "coffee", image: "/work/zerno.webp",
    uk: "Кав’ярня або пекарня. Меню, замовлення навинос, картка лояльності.",
    ru: "Кофейня или пекарня. Меню, заказ навынос, карта лояльности.",
    en: "Coffee shop or bakery. Menu, takeaway orders, a loyalty card.",
  },
  {
    title: "Репетитор", titleRu: "Репетитор", titleEn: "Tutor", type: "site", price: 2500, days: "2–3",
    url: demo + "tutor", image: "/work/tutor.webp",
    uk: "Репетитор або курси. Формати й ціни, програма, запис на пробний урок.",
    ru: "Репетитор или курсы. Форматы и цены, программа, запись на пробный урок.",
    en: "Tutor or courses. Formats and prices, a programme, trial lesson booking.",
  },
  {
    title: "Бот-магазин", titleRu: "Бот-магазин", titleEn: "Shop bot", type: "telegram", price: 3500, days: "3–5", url: bot + "shop", image: "",
    uk: "Каталог і кошик у чаті, доставка або самовивіз, замовлення одразу власнику.",
    ru: "Каталог и корзина в чате, доставка или самовывоз, заказ сразу владельцу.",
    en: "Catalogue and cart in the chat, delivery or pickup, orders go to the owner.",
  },
  {
    title: "Бот запису", titleRu: "Бот записи", titleEn: "Booking bot", type: "telegram", price: 3000, days: "2–4", url: bot + "book", image: "",
    uk: "Вибір послуги й майстра, вільні години, нагадування клієнту.",
    ru: "Выбор услуги и мастера, свободные часы, напоминание клиенту.",
    en: "Choice of service and master, free slots, reminders for clients.",
  },
  {
    title: "Бот підтримки", titleRu: "Бот поддержки", titleEn: "Support bot", type: "telegram", price: 1500, days: "1–2", url: bot + "faq", image: "",
    uk: "Відповідає на типові питання, показує статус замовлення, кличе людину.",
    ru: "Отвечает на типовые вопросы, показывает статус заказа, зовёт человека.",
    en: "Answers common questions, shows the order status, calls a person when needed.",
  },
  {
    title: "Модерація", titleRu: "Модерация", titleEn: "Moderation", type: "discord", price: 1500, days: "2–3", url: "", image: "",
    uk: "Фільтр спаму й посилань, попередження, тайм-аути, журнал дій.",
    ru: "Фильтр спама и ссылок, предупреждения, тайм-ауты, журнал действий.",
    en: "Spam and link filter, warnings, timeouts, a log of actions.",
  },
  {
    title: "Тікети", titleRu: "Тикеты", titleEn: "Tickets", type: "discord", price: 1500, days: "2–3", url: "", image: "",
    uk: "Кнопка «створити тікет», приватні канали, архів звернень.",
    ru: "Кнопка «создать тикет», приватные каналы, архив обращений.",
    en: "A “create ticket” button, private channels, an archive of requests.",
  },
  {
    title: "Ролі й верифікація", titleRu: "Роли и верификация", titleEn: "Roles and verification", type: "discord", price: 1000, days: "1–2", url: "", image: "",
    uk: "Ролі за кнопкою, перевірка новачків, вітання й правила сервера.",
    ru: "Роли по кнопке, проверка новичков, приветствие и правила сервера.",
    en: "Roles by button, newcomer checks, a welcome message and server rules.",
  },
  {
    title: "Парсер цін", titleRu: "Парсер цен", titleEn: "Price tracker", type: "other", price: 1500, days: "1–3", url: "", image: "",
    uk: "Збирає ціни конкурентів у Google Sheets за розкладом і пише про зміни.",
    ru: "Собирает цены конкурентов в Google Sheets по расписанию и пишет об изменениях.",
    en: "Collects competitor prices into Google Sheets on a schedule and reports changes.",
  },
];

// price: 0 — на сайте будет «оценим отдельно».
export const options = [
  { group: "base", uk: "Лендинг", ru: "Лендинг", en: "Landing page", price: 3500, days: "5–10" },
  { group: "base", uk: "Сайт компанії", ru: "Сайт компании", en: "Company site", price: 5500, days: "7–14" },
  { group: "base", uk: "Інтернет-магазин", ru: "Интернет-магазин", en: "Online store", price: 12000, days: "21" },
  { group: "base", uk: "Telegram-бот", ru: "Telegram-бот", en: "Telegram bot", price: 2000, days: "2–5" },
  { group: "base", uk: "Discord-бот", ru: "Discord-бот", en: "Discord bot", price: 1800, days: "2–5" },
  { group: "base", uk: "Скрипт або парсер", ru: "Скрипт или парсер", en: "Script or parser", price: 1500, days: "2" },
  { group: "extra", uk: "Анімації", ru: "Анимации", en: "Animations", price: 1000, days: "" },
  { group: "extra", uk: "Адмінка для текстів і фото", ru: "Админка для текстов и фото", en: "Admin panel for texts and photos", price: 0, days: "" },
  { group: "extra", uk: "Онлайн-запис", ru: "Онлайн-запись", en: "Online booking", price: 0, days: "" },
  { group: "extra", uk: "Онлайн-оплата", ru: "Онлайн-оплата", en: "Online payment", price: 0, days: "" },
  { group: "extra", uk: "Друга мова", ru: "Второй язык", en: "Second language", price: 0, days: "" },
  { group: "extra", uk: "Інтеграція з CRM", ru: "Интеграция с CRM", en: "CRM integration", price: 0, days: "" },
];

/** {компания}, {ниша} и {город} подставляются из карточки. */
export const templates = [
  { title: "Первое сообщение", body: "Вітаю! Це Apex Digital, ми робимо сайти й ботів. Маємо ідею для {компания}: як приймати записи чи замовлення онлайн без дзвінків. Можемо надіслати короткий приклад. Якщо не актуально, напишіть, і ми більше не турбуватимемо." },
  { title: "Напоминание", body: "Вітаю! Писали вам щодо сайту чи бота для {компания}. Чи актуально це зараз? Якщо ні, скажіть, і ми більше не турбуватимемо." },
  { title: "После ответа", body: "Дякуємо за відповідь! Щоб назвати ціну, підкажіть: що має робити сайт чи бот, чи є приклади, які вам подобаються, і коли потрібен запуск." },
];
