import { DateTime } from 'luxon';
import { botConfig } from '../core/config.js';
import { loadSlots, slotsByDateTZ, daySummary, safeLabelDate } from './slots.js';
import { listActiveUpcoming, findBooking } from './booking.js';
import { loadMessages, getTextValue } from './text_editor.js';
import { escapeHtml } from '../utils/html.js';
import { formatDateTime } from '../utils/time.js';
// Рендер главного меню админки
export function renderAdminRoot() {
    return '<b>Админ-панель</b>\nВыберите раздел.';
}
// Рендер экрана слотов (неделя)
export function renderSlots(filterFreeOnly, weekOffset = 0) {
    const slots = loadSlots();
    const tz = botConfig.timezone;
    const now = DateTime.now().setZone(tz);
    const startOfWeek = now.startOf('week').plus({ weeks: weekOffset });
    const endOfWeek = startOfWeek.plus({ days: 6 });
    const slotsByDate = slotsByDateTZ(slots, tz);
    const startLabel = safeLabelDate(startOfWeek.toISODate(), tz);
    const endLabel = safeLabelDate(endOfWeek.toISODate(), tz);
    let html = `<b>📅 Слоты</b>\n`;
    html += `Неделя ${startLabel}–${endLabel}\n\n`;
    // Список дней
    for (let i = 0; i < 7; i++) {
        const date = startOfWeek.plus({ days: i });
        const dateISO = date.toISODate();
        const daySlots = slotsByDate.get(dateISO) || [];
        const summary = daySummary(daySlots, tz, now);
        if (!filterFreeOnly || summary.free > 0) {
            const label = safeLabelDate(dateISO, tz);
            html += `${label} — свободно ${summary.free} / всего ${summary.total}\n`;
        }
    }
    return html;
}
// Рендер экрана дня
export function renderDay(dateISO) {
    const slots = loadSlots();
    const tz = botConfig.timezone;
    const slotsByDate = slotsByDateTZ(slots, tz);
    const daySlots = slotsByDate.get(dateISO) || [];
    const now = DateTime.now().setZone(tz);
    const summary = daySummary(daySlots, tz, now);
    const label = safeLabelDate(dateISO, tz);
    let html = `<b>${label}</b> — свободно ${summary.free} / всего ${summary.total}\n\n`;
    html += `<i>Нужно добавить слоты — вернитесь в «Слоты» → «➕ Добавить текстом».</i>\n\n`;
    // Список слотов
    daySlots.forEach(slot => {
        const slotTime = DateTime.fromISO(slot.iso, { zone: tz });
        const timeStr = slotTime.toFormat('HH:mm');
        if (slot.taken) {
            html += `🔒 Занят — ${timeStr}\n`;
        }
        else if (slot.closed) {
            html += `• Закрыт — ${timeStr}\n`;
        }
        else {
            html += `× Свободен — ${timeStr}\n`;
        }
    });
    return html;
}
// Рендер экрана записей
export function renderBookings() {
    const bookings = listActiveUpcoming(10);
    const tz = botConfig.timezone;
    let html = '<b>📋 Записи</b>\n\n';
    if (bookings.length === 0) {
        html += 'Нет активных записей.';
        return html;
    }
    bookings.forEach(booking => {
        const slotTime = DateTime.fromISO(booking.slotISO, { zone: tz });
        const dateTimeStr = slotTime.toFormat('dd.MM HH:mm');
        const contact = booking.username ? `@${booking.username}` : booking.contact;
        html += `📄 ${dateTimeStr} — ${contact} — ${booking.state}\n`;
    });
    return html;
}
// Рендер просмотра записи
export function renderBookingView(bookingId) {
    const booking = findBooking(bookingId);
    if (!booking) {
        return 'Запись не найдена.';
    }
    const tz = botConfig.timezone;
    const slotTime = DateTime.fromISO(booking.slotISO, { zone: tz });
    const dateTimeStr = slotTime.toFormat('dd.MM HH:mm');
    let html = '<b>Запись</b>\n';
    html += `ID: ${escapeHtml(booking.id)}\n`;
    html += `Статус: ${booking.state}\n`;
    html += `Пользователь: ${booking.username ? `@${booking.username}` : '—'} (ID: ${booking.userId})\n`;
    html += `Чат: ${booking.chatId}\n`;
    html += `Контакт: ${escapeHtml(booking.contact)}\n`;
    html += `Дата/время: ${dateTimeStr} (${booking.slotISO})\n`;
    html += `Запрос: ${booking.summary ? escapeHtml(booking.summary) : '—'}`;
    return html;
}
// Рендер экрана текстов
export function renderTexts() {
    const keys = ['welcome_text', 'about_text', 'next_steps_text', 'reminderOneHour', 'reminderSoon', 'cancelAsk', 'cancelDone'];
    let html = '<b>📝 Тексты</b>\n\n';
    keys.forEach(key => {
        const value = getTextValue(key);
        const preview = value.length > 50 ? value.substring(0, 50) + '...' : value;
        html += `${key} — ${escapeHtml(preview)}\n`;
    });
    return html;
}
// Рендер просмотра текста
export function renderTextView(key) {
    const value = getTextValue(key);
    const preview = value.length > 300 ? value.substring(0, 300) + '...' : value;
    let html = `<b>${key}</b>\n\n`;
    html += escapeHtml(preview);
    return html;
}
// Рендер экрана настроек
export function renderSettings() {
    let html = '<b>⚙️ Настройки</b>\n\n';
    html += `Timezone: ${botConfig.timezone}\n`;
    html += `Locale: ${botConfig.locale}\n`;
    html += `Currency: ${botConfig.currency}\n`;
    html += `Admin ID: ${botConfig.adminId}\n`;
    html += `Log Chat ID: ${botConfig.logChatId}`;
    return html;
}
//# sourceMappingURL=admin_ui.js.map