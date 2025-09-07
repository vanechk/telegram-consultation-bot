import { DateTime } from 'luxon';
import { botConfig } from '../core/config.js';
import { loadSlots, slotsByDateTZ, daySummary } from '../logic/slots.js';
import { listActiveUpcoming, findBooking } from '../logic/booking.js';
import { escapeHtml } from '../utils/html.js';
export function renderAdminRoot() {
    return '<b>Админ-панель</b>\nВыберите раздел.';
}
export function renderSlotsList() {
    const slots = loadSlots();
    const slotsByDate = slotsByDateTZ(slots, botConfig.timezone);
    const now = DateTime.now().setZone(botConfig.timezone);
    let html = '<b>📅 Управление слотами</b>\n\n';
    // Список дней (7 ближайших)
    const days = Array.from(slotsByDate.keys()).sort().slice(0, 7);
    if (days.length === 0) {
        html += 'Нет доступных дней.';
    }
    else {
        days.forEach(dateISO => {
            const daySlots = slotsByDate.get(dateISO) || [];
            const summary = daySummary(daySlots, botConfig.timezone, now);
            const date = DateTime.fromISO(dateISO).setZone(botConfig.timezone);
            const dayText = `${date.toFormat('dd.MM')} (${date.toFormat('EEE', { locale: 'ru' })}) — свободно ${summary.free} / всего ${summary.total}`;
            html += `${dayText}\n`;
        });
    }
    return html;
}
export function renderDaySlots(dateISO) {
    const slots = loadSlots();
    const slotsByDate = slotsByDateTZ(slots, botConfig.timezone);
    const daySlots = slotsByDate.get(dateISO) || [];
    const now = DateTime.now().setZone(botConfig.timezone);
    const summary = daySummary(daySlots, botConfig.timezone, now);
    const date = DateTime.fromISO(dateISO).setZone(botConfig.timezone);
    let html = `<b>${date.toFormat('dd.MM')} (${date.toFormat('EEE', { locale: 'ru' })})</b> — свободно ${summary.free} / всего ${summary.total}\n\n`;
    if (daySlots.length === 0) {
        html += 'Нет слотов на этот день.';
    }
    else {
        daySlots.forEach(slot => {
            const slotTime = DateTime.fromISO(slot.iso).setZone(botConfig.timezone);
            const timeText = slotTime.toFormat('HH:mm');
            if (slot.taken) {
                html += `🔒 ${timeText}\n`;
            }
            else if (slot.closed) {
                html += `× ${timeText} (закрыт)\n`;
            }
            else {
                html += `• ${timeText}\n`;
            }
        });
    }
    return html;
}
export function renderBookingsList() {
    const bookings = listActiveUpcoming(10);
    let html = '<b>📋 Активные записи</b>\n\n';
    if (bookings.length === 0) {
        html += 'Нет активных записей.';
    }
    else {
        bookings.forEach(booking => {
            const slotTime = DateTime.fromISO(booking.slotISO).setZone(botConfig.timezone);
            const dateTimeText = slotTime.toFormat('dd.MM HH:mm', { locale: 'ru' });
            const contactText = booking.username ? `@${booking.username}` : booking.contact;
            const stateText = booking.state === 'pending' ? '⏳ Ожидает' : '✅ Подтверждена';
            html += `📄 ${dateTimeText} — ${contactText} — ${stateText}\n`;
        });
    }
    return html;
}
export function renderBookingView(bookingId) {
    const booking = findBooking(bookingId);
    if (!booking) {
        return 'Запись не найдена.';
    }
    const slotTime = DateTime.fromISO(booking.slotISO).setZone(botConfig.timezone);
    const dateTimeText = slotTime.toFormat('dd.MM HH:mm', { locale: 'ru' });
    let html = '<b>Запись</b>\n';
    html += `ID: ${escapeHtml(booking.id)}\n`;
    html += `Статус: ${booking.state}\n`;
    html += `Пользователь: ${booking.username ? `@${escapeHtml(booking.username)}` : '—'} (ID: ${booking.userId})\n`;
    html += `Чат: ${booking.chatId}\n`;
    html += `Контакт: ${escapeHtml(booking.contact)}\n`;
    html += `Дата/время: ${dateTimeText} (${booking.slotISO})\n`;
    html += `Запрос: ${booking.summary ? escapeHtml(booking.summary) : '—'}\n`;
    return html;
}
export function renderTextsList() {
    return '<b>📝 Редактор текстов</b>\n\nВыберите текст для редактирования.';
}
export async function renderTextPreview(key) {
    const { getTextValue } = await import('../logic/text_editor.js');
    const value = getTextValue(key);
    const preview = value.substring(0, 300) + (value.length > 300 ? '...' : '');
    return `<b>📝 ${key}</b>\n\n${preview}`;
}
export function renderTextEdit(key, original, draft) {
    return `<b>📝 ${key}</b>\n\n<b>До:</b>\n${original.substring(0, 150)}${original.length > 150 ? '...' : ''}\n\n<b>После:</b>\n${draft.substring(0, 150)}${draft.length > 150 ? '...' : ''}`;
}
export function renderSettings() {
    let html = '<b>⚙️ Настройки</b>\n\n';
    html += `TIMEZONE: ${botConfig.timezone}\n`;
    html += `LOCALE: ${botConfig.locale}\n`;
    html += `CURRENCY: ${botConfig.currency}\n`;
    return html;
}
//# sourceMappingURL=admin_ui.js.map