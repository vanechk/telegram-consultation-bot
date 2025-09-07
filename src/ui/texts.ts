import { DateTime } from 'luxon';
import { formatDateTime, formatDate, formatTime } from '../utils/time.js';
import { escapeHtml } from '../utils/html.js';
import type { Booking } from '../logic/slots.js';

export const messages = {
  welcome: `Привет! Я бот Аникеева Ивана, вайбкодера. Продаю его консультации по созданию ИТ-продуктов. Сайт – kursorai.ru, канал – https://t.me/kursorai`,
  
  mainMenu: `<b>🏠 Главное меню</b>\nВыберите действие:`,
  
  about: `<b>🔍 Подробнее о консультации</b>\n\nИван Аникеев — вайбкодер, делаю сайты, ботов, быстрые автоматизации, VBA-макросы и прочие сложные ИТ-продукты. Создадим прототип ИТ-продукта прямо на консультации.\n\n<b>На консультации вы получите:</b>\n1) Понимание, как дальше развивать продукт\n2) Как работать в Cursor\n3) Предложение по формату 1-на-1: от идеи до результата\n\n<b>💡 Формат:</b> 1 час онлайн-встречи\n<b>💰 Стоимость:</b> 7500 ₽`,
  
  contactRequest: `<b>📞 Как с вами связаться?</b>\nВыберите удобный способ ниже.`,
  
  contactReceived: (contact: string) => `✅ Контакт получен: ${escapeHtml(contact)}`,
  
  requestPrompt: `<b>✍️ Кратко опишите запрос на консультацию</b>\nНапишите сообщение ниже. Если сложно — нажмите «Пропустить».`,
  
  requestReminder: `⏳ Жду ваш запрос…`,
  
  requestReceived: `✅ Запрос получен`,
  
  confirmation: (data: {
    date: DateTime;
    time: DateTime;
    contact: string;
    request: string;
  }) => {
    return `<b>Проверьте данные</b>\n` +
           `📅 Дата: ${formatDate(data.date)}\n` +
           `🕐 Время: ${formatTime(data.time)}\n` +
           `📞 Контакт: ${escapeHtml(data.contact)}\n` +
           `📝 Запрос: ${escapeHtml(data.request)}`;
  },
  
  bookingSuccess: (date: DateTime, time: DateTime) => {
    return `<b>✅ Запись создана</b>\n` +
           `${formatDateTime(DateTime.fromISO(date.toISO()!).set({ hour: time.hour, minute: time.minute }))}\n` +
           `<b>Что дальше:</b> мы подтвердим время и пришлём ссылку.`;
  },
  
  myBooking: (booking: Booking) => {
    const slotTime = DateTime.fromISO(booking.slotISO);
    return `<b>📌 Ваша запись</b>\n` +
           `📅 Дата: ${formatDate(slotTime)}\n` +
           `🕐 Время: ${formatTime(slotTime)}\n` +
           `📞 Контакт: ${escapeHtml(booking.contact)}\n` +
           `📝 Запрос: ${escapeHtml(booking.summary)}\n` +
           `📊 Статус: ${getStatusText(booking.state)}`;
  },
  
  noBookings: `У вас пока нет активных записей.`,
  
  slotUnavailable: `К сожалению, выбранный слот уже занят.`,
  
  alternatives: (alternatives: string[]) => {
    const times = alternatives.map(alt => formatTime(DateTime.fromISO(alt))).join(', ');
    return `Предлагаем альтернативные времена: ${times}`;
  },
  
  bookingCancelled: `Запись отменена.`,
  
  help: `Доступные команды:\n` +
        `/start - Начать работу с ботом\n` +
        `/menu - Главное меню\n` +
        `/book - Записаться на консультацию\n` +
        `/my - Мои записи\n` +
        `/help - Эта справка`,
};

function getStatusText(state: string): string {
  switch (state) {
    case 'pending': return '⏳ Ожидает подтверждения';
    case 'confirmed': return '✅ Подтверждена';
    case 'cancelled': return '❌ Отменена';
    default: return '❓ Неизвестно';
  }
}
