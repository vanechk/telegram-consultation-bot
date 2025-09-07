import { DateTime } from 'luxon';
import { botConfig } from '../core/config.js';
import { listActiveUpcoming, findBooking } from './booking.js';
import { loadSlots, slotsByDateTZ, safeLabelDate, daySummary } from './slots.js';
import { escapeHtml } from '../utils/html.js';
import { formatDateTime } from '../utils/time.js';
export function getBookingsList() {
    const bookings = listActiveUpcoming(10);
    let html = '<b>📋 Управление записями</b>\n\n';
    if (bookings.length === 0) {
        html += 'Нет активных записей.';
        return html;
    }
    bookings.forEach(booking => {
        const slotTime = DateTime.fromISO(booking.slotISO, { zone: botConfig.timezone });
        const dateStr = slotTime.toFormat('dd.MM');
        const timeStr = slotTime.toFormat('HH:mm');
        const contact = booking.username ? `@${booking.username}` : booking.contact;
        const state = booking.state === 'pending' ? '⏳ Ожидает' : '✅ Подтверждено';
        html += `📄 ${dateStr} ${timeStr} — ${contact} — ${state}\n`;
    });
    return html;
}
export function getBookingView(bookingId) {
    const booking = findBooking(bookingId);
    if (!booking) {
        return '<b>❌ Запись не найдена</b>';
    }
    const slotTime = DateTime.fromISO(booking.slotISO, { zone: botConfig.timezone });
    const dateTimeStr = slotTime.toFormat('dd.MM HH:mm');
    const timezoneStr = slotTime.offsetNameShort;
    let html = '<b>📋 Запись</b>\n\n';
    html += `<b>ID:</b> ${escapeHtml(booking.id)}\n`;
    html += `<b>Статус:</b> ${booking.state === 'pending' ? '⏳ Ожидает' : booking.state === 'confirmed' ? '✅ Подтверждено' : '❌ Отклонено'}\n`;
    html += `<b>Пользователь:</b> ${booking.username ? `@${escapeHtml(booking.username)}` : '—'} (ID: ${booking.userId})\n`;
    html += `<b>Чат:</b> ${booking.chatId || '—'}\n`;
    html += `<b>Контакт:</b> ${escapeHtml(booking.contact)}\n`;
    html += `<b>Дата/время:</b> ${dateTimeStr} (${timezoneStr})\n`;
    html += `<b>Запрос:</b> ${booking.summary ? escapeHtml(booking.summary) : '—'}\n`;
    if (booking.cancelledAt) {
        const cancelledTime = DateTime.fromMillis(booking.cancelledAt, { zone: botConfig.timezone });
        html += `<b>Отменено:</b> ${cancelledTime.toFormat('dd.MM.yyyy HH:mm')}\n`;
    }
    return html;
}
export function getMoveDaySelection(bookingId) {
    const now = DateTime.now().setZone(botConfig.timezone);
    const slots = loadSlots();
    const slotsByDate = slotsByDateTZ(slots, botConfig.timezone);
    let html = '<b>📅 Выберите день для переноса</b>\n\n';
    // Показываем 7 ближайших дней с хотя бы одним свободным слотом
    for (let i = 0; i < 7; i++) {
        const date = now.plus({ days: i });
        const dateISO = date.toISODate();
        const daySlots = slotsByDate.get(dateISO) || [];
        const summary = daySummary(daySlots, botConfig.timezone, now);
        if (summary.free > 0) {
            const label = safeLabelDate(dateISO, botConfig.timezone);
            html += `${label} — свободно ${summary.free}\n`;
        }
    }
    return html;
}
export function getMoveTimeSelection(bookingId, dateISO) {
    const slots = loadSlots();
    const slotsByDate = slotsByDateTZ(slots, botConfig.timezone);
    const daySlots = slotsByDate.get(dateISO) || [];
    const now = DateTime.now().setZone(botConfig.timezone);
    const label = safeLabelDate(dateISO, botConfig.timezone);
    let html = `<b>🕐 Выберите время для переноса</b>\n\n`;
    html += `<b>День:</b> ${label}\n\n`;
    const freeSlots = daySlots.filter(slot => {
        const slotTime = DateTime.fromISO(slot.iso, { zone: botConfig.timezone });
        return !slot.taken && !slot.closed && slotTime > now;
    });
    if (freeSlots.length === 0) {
        html += 'Нет свободных слотов в этот день.';
    }
    else {
        freeSlots.forEach(slot => {
            const slotTime = DateTime.fromISO(slot.iso, { zone: botConfig.timezone });
            const timeStr = slotTime.toFormat('HH:mm');
            html += `• ${timeStr}\n`;
        });
    }
    return html;
}
//# sourceMappingURL=bookings_management.js.map