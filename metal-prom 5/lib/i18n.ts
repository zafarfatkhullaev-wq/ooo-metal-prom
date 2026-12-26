const messages: Record<string, string[]> = {};
export function translate(lang: number) {
  return (key: string) => messages[key]?.[lang] || key || "—";
}
const source = `
main|ASOSIY|ГЛАВНАЯ|OVERVIEW
dashboard|Boshqaruv paneli|Панель управления|Dashboard
analytics|Statistika|Статистика|Analytics
notifications|Bildirishnomalar|Уведомления|Notifications
trade|SAVDO|ПРОДАЖИ|SALES
calculator|Kalkulyator|Калькулятор|Calculator
orders|Buyurtmalar|Заказы|Orders
salesHistory|Savdo tarixi|История продаж|Sales history
customers|Mijozlar|Клиенты|Customers
finance|MOLIYA|ФИНАНСЫ|FINANCE
ledger|Kirim / Chiqim|Доходы / Расходы|Income / Expenses
till|Kassa|Касса|Cash accounts
banks|Bank hisoblari|Банковские счета|Bank accounts
net|Sof foyda|Чистая прибыль|Net profit
debts|Qarzdorlik|Задолженность|Debts
rate|Dollar kursi|Курс доллара|USD rate
stockGroup|OMBOR|СКЛАД|WAREHOUSE
rolls|Metall rulonlar|Рулоны металла|Metal coils
products|Mahsulotlar|Товары|Products
accessories|Aksessuarlar|Аксессуары|Accessories
movements|Ombor tarixi|История склада|Stock history
suppliers|Yetkazib beruvchilar|Поставщики|Suppliers
factory|ISHLAB CHIQARISH|ПРОИЗВОДСТВО|PRODUCTION
machines|Stanoklar|Станки|Machines
production|Ishlab chiqarish|Производство|Production
scraps|Brak va chiqindilar|Брак и отходы|Defects and waste
staff|JAMOA|КОМАНДА|TEAM
people|Xodimlar|Сотрудники|Employees
attendance|Davomat|Посещаемость|Attendance
payroll|Maoshlar|Зарплаты|Payroll
rights|Ruxsatlar|Права доступа|Permissions
reports|HISOBOTLAR|ОТЧЁТЫ|REPORTS
dailyReport|Kunlik hisobot|Дневной отчёт|Daily report
monthlyReport|Oylik hisobot|Месячный отчёт|Monthly report
annual|Yillik hisobot|Годовой отчёт|Annual report
years|Ko‘p yillik tahlil|Анализ по годам|Multi-year analysis
manage|BOSHQARUV|УПРАВЛЕНИЕ|MANAGEMENT
adminPanel|Admin panel|Панель администратора|Admin panel
prices|Narxlar|Цены|Prices
colors|RAL ranglar|Цвета RAL|RAL colors
gauges|Qalinliklar|Толщины|Thicknesses
audit|Faoliyat tarixi|Журнал действий|Activity log
settings|Sozlamalar|Настройки|Settings
profile|Profil|Профиль|Profile
logout|Chiqish|Выйти|Sign out
login|Tizimga kirish|Вход в систему|Sign in
enter|Kirish|Войти|Sign in
signup|Ro‘yxatdan o‘tish|Регистрация|Create account
forgot|Parolni unutdingizmi?|Забыли пароль?|Forgot password?
reset|Parolni tiklash|Сбросить пароль|Reset password
password|Parol|Пароль|Password
pwdHint|Kamida 10 ta belgi|Не менее 10 символов|At least 10 characters
email|Elektron pochta|Электронная почта|Email address
noAccount|Hisobingiz yo‘qmi?|Нет аккаунта?|New here?
exists|Hisobingiz bormi?|Есть аккаунт?|Already registered?
welcome|Ishni davom ettirish uchun hisobingizga kiring.|Войдите в аккаунт, чтобы продолжить.|Sign in to your account to continue.
checkEmail|Pochtangizni tekshiring.|Проверьте почту.|Check your inbox.
create|Kompaniya yaratish|Создать компанию|Create workspace
join|Jamoaga qo‘shilish|Вступить в команду|Join team
company|Kompaniya nomi|Название компании|Company name
orderLead|Buyurtmadan|От заказа|From order
orderEnd|yetkazib berishgacha.|до доставки.|to delivery.
orderSub|Har bir buyurtma qaysi bosqichda ekanini kuzating.|Следите за каждым этапом выполнения заказа.|Track the progress of each order.
previousSlide|Oldingi rasm|Предыдущий слайд|Previous slide
nextSlide|Keyingi rasm|Следующий слайд|Next slide
showPassword|Parolni ko‘rsatish|Показать пароль|Show password
hidePassword|Parolni yashirish|Скрыть пароль|Hide password
personal|Shaxsiy kabinet|Личный кабинет|Personal account
joinHint|Hisob yaratish uchun elektron pochta va parol kiriting.|Введите почту и пароль для регистрации.|Enter your email and password to get started.
setupHint|Ish joyingiz uchun ma’lumotlarni kiriting.|Укажите данные рабочего пространства.|Enter your workspace details.
colorSample|Rang namunasi|Образец цвета|Color preview
chartTitle|Moliyaviy tahlil uchun ma’lumot yo‘q|Нет данных для анализа|No financial activity yet
chartHint|Kirim yoki chiqim kiriting yoki avvalgi yozuvlarni yuklang.|Добавьте операцию или импортируйте записи.|Record income or expenses, or import past transactions.
homeShort|Asosiy|Главная|Home
tradeShort|Savdo|Заказы|Orders
moneyShort|Moliya|Финансы|Finance
tagline|Ishlab chiqarishni|Управляйте|Manage production
tagline2|bir joyda boshqaring.|производством в одном месте.|in one place.
subtitle|Savdo, moliya va ombor uchun yagona tizim.|Продажи, финансы и склад в единой системе.|Sales, finance and inventory in a single workspace.
secure|Himoyalangan ulanish|Защищённое соединение|Secure connection
others|Boshqa seanslarni tugatish|Закрыть другие сеансы|Sign out other sessions
mfa|Ikki bosqichli tasdiqlash|Двухэтапная проверка|Two-step verification
code|Tasdiqlash kodi|Код подтверждения|Verification code
search|Qidirish|Поиск|Search
add|Qo‘shish|Добавить|Add
edit|Tahrirlash|Изменить|Edit
save|Saqlash|Сохранить|Save
cancel|Bekor qilish|Отмена|Cancel
close|Yopish|Закрыть|Close
next|Davom etish|Продолжить|Continue
all|Barchasi|Все|All
show|Ko‘rish|Открыть|View
empty|Hozircha ma’lumot yo‘q|Пока нет данных|No records yet
failed|Amal bajarilmadi. Qayta urinib ko‘ring.|Ошибка. Повторите попытку.|Action failed. Please try again.
invalid|Maydonlarni tekshiring.|Проверьте поля.|Check the form values.
credentials|Pochta yoki parol xato.|Неверная почта или пароль.|Incorrect email or password.
duplicate|Ushbu yozuv allaqachon mavjud.|Запись уже существует.|This record already exists.
denied|Ruxsat yo‘q.|Нет доступа.|Access denied.
stale|Ma’lumot o‘zgardi. Tekshiring va qayta saqlang.|Данные изменились. Проверьте и сохраните снова.|Data changed. Review and save again.
stock|Omborda mos metall yetarli emas.|Недостаточно подходящего металла.|Insufficient matching stock.
noPrice|Ushbu mahsulot uchun narx belgilanmagan.|Цена на этот товар не установлена.|No price has been set for this product.
saved|Saqlandi|Сохранено|Saved
name|Nomi|Название|Name
fullName|Ism va familiya|Имя и фамилия|Full name
phone|Telefon raqami|Телефон|Phone
address|Manzil|Адрес|Address
position|Lavozim|Должность|Position
image|Rasm|Фото|Image
note|Izoh|Комментарий|Note
description|Tavsif|Описание|Description
person|Mas’ul xodim|Ответственный|Assigned to
actor|Muallif|Автор|Created by
role|Rol|Роль|Role
owner|Boshliq|Владелец|Owner
admin|Administrator|Администратор|Administrator
accountant|Buxgalter|Бухгалтер|Accountant
cashier|Kassir|Кассир|Cashier
sales|Sotuvchi|Менеджер продаж|Sales manager
store|Omborchi|Кладовщик|Warehouse manager
operator|Ishlab chiqaruvchi|Оператор|Operator
employee|Ishchi|Работник|Employee
team|Jamoani boshqarish|Управление командой|Manage team
warehouse|Ombor|Склад|Warehouse
produce|Ishlab chiqarishni boshqarish|Управление производством|Operate machines
crm|Mijozlar va qarzlar|Клиенты и долги|Contacts and debts
post|Kirim va chiqim kiritish|Добавлять операции|Post transactions
profit|Foyda va tannarx|Прибыль и себестоимость|Profit and costs
reverse|Tuzatish|Сторнирование|Reverse entry
disabled|Bloklangan|Заблокирован|Disabled
invite|Xodim taklif qilish|Пригласить сотрудника|Invite employee
copy|Nusxalash|Копировать|Copy
task|Vazifa|Задача|Task
done|Bajarildi|Выполнено|Done
date|Sana|Дата|Date
time|Vaqt|Время|Time
at|Yaratilgan vaqt|Создано|Created
month|Oy|Месяц|Month
today|Bugun|Сегодня|Today
yesterday|Kecha|Вчера|Yesterday
week|Oxirgi 7 kun|Последние 7 дней|Last 7 days
last30|Oxirgi 30 kun|Последние 30 дней|Last 30 days
thisMonth|Shu oy|Этот месяц|This month
lastMonth|O‘tgan oy|Прошлый месяц|Last month
months|oy|мес.|months
year|yil|г.|yr
custom|Boshqa davr|Другой период|Custom range
allYears|Barcha yillar|Все годы|All years
compare|Taqqoslash|Сравнить|Compare
difference|Farq|Разница|Difference
period|Davr|Период|Period
income|Kirim|Приход|Income
expense|Chiqim|Расход|Expenses
addIn|Kirim qo‘shish|Добавить приход|Add income
addOut|Chiqim qo‘shish|Добавить расход|Add expense
revenue|Jami tushum|Выручка|Revenue
gross|Yalpi foyda|Валовая прибыль|Gross profit
cogs|Sotilgan mahsulot tannarxi|Себестоимость продаж|Cost of goods sold
operating|Operatsion xarajatlar|Операционные расходы|Operating expenses
flow|Pul oqimi|Денежный поток|Cash flow
balance|Qoldiq|Баланс|Balance
recent|So‘nggi operatsiyalar|Последние операции|Recent transactions
dailySales|Bugungi savdo|Продажи сегодня|Sales today
stockValue|Ombor qiymati|Стоимость запасов|Stock value
bestProduct|Eng ko‘p sotilgan mahsulot|Лидер продаж|Top product
bestColor|Eng mashhur RAL|Популярный RAL|Top RAL color
amount|Summa|Сумма|Amount
base|Summa (UZS)|Сумма (UZS)|Amount (UZS)
account|Hisob|Счёт|Account
currency|Valyuta|Валюта|Currency
category|Kategoriya|Категория|Category
receipt|Chek|Чек|Receipt
partner|Hamkor|Партнёр|Partner
target|Qabul qiluvchi hisob|Счёт зачисления|Destination account
received|Olingan summa|Получено|Received
transfer|Pul o‘tkazish|Перевод|Transfer
type|Turi|Тип|Type
cash|Naqd|Наличные|Cash
bank|Bank|Банк|Bank
wholesale|Ulgurji|Опт|Wholesale
retail|Mahsulot sotish|Продажа товара|Product sale
cashSale|Naqd savdo|Продажа за наличные|Cash sale
bankSale|Bank orqali tushum|Выручка через банк|Bank sale
debtIn|Mijozdan qarz qaytishi|Возврат долга клиента|Debt collection
prepaid|Oldindan to‘lov|Предоплата|Prepayment
investment|Investitsiya|Инвестиции|Investment
loan|Kredit mablag‘i|Получение кредита|Loan proceeds
otherIn|Boshqa kirim|Прочий приход|Other inflow
coil|Metall rulon xaridi|Закупка рулонов|Coil purchases
material|Xomashyo|Сырьё|Raw materials
salary|Ishchilar maoshi|Зарплата|Wages
electricity|Elektr energiyasi|Электроэнергия|Electricity
gas|Gaz|Газ|Gas
water|Suv|Вода|Water
transport|Transport|Транспорт|Transport
delivery|Yetkazib berish|Доставка|Delivery
repair|Stanok ta’mirlash|Ремонт станков|Machine repair
tax|Soliqlar|Налоги|Taxes
ads|Reklama|Реклама|Advertising
rent|Ijara|Аренда|Rent
loanPay|Kredit to‘lovlari|Погашение кредита|Loan repayment
otherOut|Boshqa xarajatlar|Другие расходы|Other expenses
refund|Pul qaytarish|Возврат средств|Refund
debtOut|Qarzni to‘lash|Погашение долга|Debt repayment
product|Mahsulot|Товар|Product
color|RAL rang|Цвет RAL|RAL color
thickness|Qalinlik (mm)|Толщина (мм)|Thickness (mm)
width|Eni (m)|Ширина (м)|Width (m)
length|Uzunligi (m)|Длина (м)|Length (m)
weight|Og‘irligi (kg)|Вес (кг)|Weight (kg)
unit|O‘lchov birligi|Единица|Unit
qty|Soni|Количество|Quantity
method|To‘lov turi|Способ оплаты|Payment method
discount|Chegirma (%)|Скидка (%)|Discount (%)
maxDiscount|Maks. chegirma (%)|Макс. скидка (%)|Max discount (%)
cost|Tannarx (UZS)|Себестоимость (UZS)|Cost (UZS)
unitPrice|Birlik narxi|Цена за единицу|Unit price
subtotal|Oraliq summa|Подытог|Subtotal
off|Chegirma|Скидка|Discount
total|Umumiy summa|Итого|Total
meters|Jami metr|Всего метров|Total meters
area|Jami m²|Всего м²|Total m²
pcs|Dona|Шт.|Pieces
available|Mavjud qoldiq|В наличии|Available
newOrder|Buyurtma yaratish|Создать заказ|Create order
quote|Hisobni saqlash|Сохранить расчёт|Save quote
quotes|Hisoblar|Расчёты|Quotes
print|Chop etish|Печать|Print
clear|Tozalash|Очистить|Clear
price|Narx|Цена|Price
history|Narxlar tarixi|История цен|Price history
restore|Tiklash|Восстановить|Restore
archive|Arxivlash|В архив|Archive
archived|Arxivda|В архиве|Archived
active|Faol|Активен|Active
bulk|Narxlarni o‘zgartirish|Изменить цены|Adjust prices
percent|Foiz|Процент|Percent
down|Kamaytirish|Уменьшить|Decrease
import|Import qilish|Импорт|Import
export|Eksport|Экспорт|Export
template|Namuna|Шаблон|Template
red|Qizil|Красный|Red
wine|To‘q qizil|Тёмно-красный|Dark red
forest|To‘q yashil|Тёмно-зелёный|Dark green
green|Yashil|Зелёный|Green
blue|Ko‘k|Синий|Blue
sky|Havorang|Голубой|Sky blue
graphite|Grafit|Графит|Graphite
grey|Kulrang|Серый|Grey
silver|Kumush|Серебро|Silver
black|Qora|Чёрный|Black
white|Oq|Белый|White
gold|Oltin|Золотой|Gold
chocolate|Shokolad|Шоколадный|Chocolate
zinc|Ruxlangan metall|Оцинкованный металл|Galvanized metal
roll|Metall rulon|Рулон|Metal coil
purchase|Xarid narxi|Цена закупки|Purchase price
location|Ombor manzili|Место хранения|Location
left|Qoldiq (m)|Остаток (м)|Remaining (m)
reserved|Band (m)|Резерв (м)|Reserved (m)
low|Minimal qoldiq|Минимум|Low stock threshold
use|Rulon sarflash|Списать металл|Use coil
count|Inventarizatsiya|Инвентаризация|Stock count
waste|Chiqindi (m)|Отходы (м)|Waste (m)
defect|Brak|Брак|Defect
scrap|Metall chiqindilari|Металлолом|Scrap
order|Buyurtma|Заказ|Order
number|Raqam|Номер|Number
due|Muddat|Срок|Due date
paid|To‘langan|Оплачено|Paid
remaining|Qolgan summa|Остаток|Outstanding
status|Holati|Статус|Status
new|Yangi|Новый|New
confirmed|Tasdiqlandi|Подтверждён|Confirmed
making|Ishlab chiqarilmoqda|В производстве|In production
ready|Tayyor|Готов|Ready
shipping|Yetkazilmoqda|В пути|In transit
delivered|Yetkazildi|Доставлен|Delivered
cancelled|Bekor qilindi|Отменён|Cancelled
payment|To‘lov|Оплата|Payment
machine|Stanok|Станок|Machine
idle|Bo‘sh|Свободен|Idle
running|Ishlayapti|Работает|Running
paused|To‘xtatilgan|Приостановлен|Paused
start|Boshlash|Запустить|Start
pause|Pauza|Пауза|Pause
finish|Yakunlash|Завершить|Finish
hours|Ish soati|Часы работы|Work hours
efficiency|Samaradorlik|Эффективность|Efficiency
service|Texnik xizmat|Обслуживание|Maintenance
contact|Mijoz yoki hamkor|Контрагент|Contact
supplier|Yetkazib beruvchi|Поставщик|Supplier
customer|Mijoz|Клиент|Customer
owed|Bizga qarzdorlar|Нам должны|Receivables
owe|Biz qarzdorlar|Мы должны|Payables
overdue|Muddati o‘tgan|Просрочено|Overdue
settle|Qarzni to‘lash|Погасить|Settle debt
pay|Maosh to‘lash|Выплатить|Pay salary
bonus|Mukofot|Премия|Bonus
advance|Avans|Аванс|Advance
monthly|Oylik maosh|Оклад|Monthly salary
daily|Kunlik maosh|Дневная ставка|Daily rate
perMeter|Metr uchun to‘lov|Ставка за метр|Rate per meter
earned|Hisoblangan|Начислено|Earned
action|Amal|Действие|Action
recipients|Telegram chat ID (vergul bilan)|ID чатов Telegram через запятую|Telegram chat IDs, comma separated
hour|Xabar vaqti|Время уведомления|Summary time
threshold|Katta summa (UZS)|Порог суммы (UZS)|Large amount (UZS)
summary|Kunlik yakun|Итоги дня|Daily summary
large|Yirik operatsiya|Крупная операция|Large transaction
movement|Ombor harakati|Движение запасов|Stock movement
accessory|Aksessuar|Аксессуар|Accessory
debt|Qarz|Долг|Debt
refs|Yozuvlar|Записи|Records
lines|Mahsulotlar|Товары|Line items
codes|Import kodlari|Коды для импорта|Import codes
wastePercent|Chiqindi (%)|Отходы (%)|Waste (%)
hex|Rang kodi|Код цвета|Color code
bestMonth|Eng foydali oy|Самый прибыльный месяц|Most profitable month
bestMargin|Eng foydali mahsulot|Самый прибыльный товар|Most profitable product
bestSeller|Eng yaxshi sotuvchi|Лучший продавец|Top salesperson
stop|Ishni to‘xtatish|Завершить без списания|Stop without deduction
release|Banddan chiqarish|Снятие резерва|Release
reserve|Band qilish|Резервирование|Reserve
current|Joriy davr|Текущий период|Current period
previous|Taqqoslash davri|Период сравнения|Comparison period
index|Mahsulot qatori|Позиция заказа|Order line
ref|Bog‘langan yozuv|Связанная запись|Linked record
reversal|Tuzatilgan yozuv|Сторнируемая запись|Reversed entry
sold|Sotilgan sana|Дата продажи|Sale date
menu|Menyu|Меню|Menu
theme|Mavzu|Тема|Theme
quick|Tezkor amallar|Быстрые действия|Quick actions
insights|Moliyaviy tahlil|Финансовый обзор|Financial overview
more|Barchasini ko‘rish|Смотреть все|View all
emptyHint|Yozuvlar qo‘shilgach, ular shu yerda ko‘rinadi.|Здесь появятся добавленные записи.|New records will appear here.
`;
for (const line of source.trim().split("\n")) {
  const [id, ...values] = line.split("|");
  messages[id] = values;
}
