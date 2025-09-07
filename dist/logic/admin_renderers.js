import { DateTime } from 'luxon';
import { loadSlots, slotsByDateTZ, weekRange, labelDate, daySummary } from './slots.js';
import { listActiveUpcoming, findBooking } from './booking.js';
import { getTextsList, getTextPreview } from './text_editor.js';
import { botConfig } from '../core/config.js';
import { nowTZ } from '../utils/time.js';
import { adminUI } from '../admin/ui.js';
import { escapeHtml } from '../utils/html.js';
// Рендер главного меню админки
export function renderAdminRoot() {
    return '<b>Админ-панель</b>\nВыберите раздел.';
}
// Рендер списка слотов (неделя)
export function renderSlotsList() {
    const now = nowTZ();
    const { startISO, endISO } = weekRange(now, adminUI.weekOffset);
    const startDate = DateTime.fromISO(startISO);
    const endDate = DateTime.fromISO(endISO);
    let html = '<b>📅 Управление слотами</b>\n\n';
    html += `Неделя ${startDate.toFormat('dd.MM')}–${endDate.toFormat('dd.MM')}\n\n`;
    const slots = loadSlots();
    const slotsByDate = slotsByDateTZ(slots, botConfig.timezone);
    const { days } = weekRange(now, adminUI.weekOffset);
    days.forEach(dateISO => {
        const daySlots = slotsByDate.get(dateISO) || [];
        const { free, total } = daySummary(daySlots, botConfig.timezone, now);
        if (!adminUI.filterFreeOnly || free > 0) {
            const label = labelDate(dateISO, botConfig.timezone);
            html += `${label} — свободно ${free} / всего ${total}\n`;
        }
    });
    return html;
}
// Рендер конкретного дня
export function renderDaySlots(dateISO) {
    const slots = loadSlots();
    const slotsByDate = slotsByDateTZ(slots, botConfig.timezone);
    const daySlots = slotsByDate.get(dateISO) || [];
    const now = nowTZ();
    const { free, total } = daySummary(daySlots, botConfig.timezone, now);
    let html = `<b>${labelDate(dateISO, botConfig.timezone)}</b> — свободно ${free} / всего ${total}\n\n`;
    html += 'Чтобы добавить время для этой даты — нажмите «➕ Добавить временем», затем пришлите: 18:00 или «10:00, 14:30, 19:00».\n\n';
    if (daySlots.length === 0) {
        html += 'Слотов пока нет.';
    }
    else {
        daySlots.forEach(slot => {
            const slotTime = DateTime.fromISO(slot.iso, { zone: botConfig.timezone });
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
    }
    return html;
}
// Рендер списка записей
export function renderBookingsList() {
    const bookings = listActiveUpcoming(10);
    let html = '<b>📋 Управление записями</b>\n\n';
    if (bookings.length === 0) {
        html += 'Записей нет.';
    }
    else {
        bookings.forEach(booking => {
            const slotTime = DateTime.fromISO(booking.slotISO, { zone: botConfig.timezone });
            const dateStr = slotTime.toFormat('dd.MM HH:mm', { locale: 'ru' });
            const contact = booking.username ? `@${booking.username}` : booking.contact;
            const state = booking.state === 'pending' ? '⏳ Ожидает' : '✅ Подтверждена';
            html += `${dateStr} — ${contact} — ${state}\n`;
        });
    }
    return html;
}
// Рендер просмотра записи
export function renderBookingView(bookingId) {
    const booking = findBooking(bookingId);
    if (!booking) {
        return 'Запись не найдена.';
    }
    const slotTime = DateTime.fromISO(booking.slotISO, { zone: botConfig.timezone });
    const dateStr = slotTime.toFormat('dd.MM.yyyy HH:mm', { locale: 'ru' });
    const contact = booking.username ? `@${booking.username}` : booking.contact;
    const state = booking.state === 'pending' ? '⏳ Ожидает подтверждения' : '✅ Подтверждена';
    let html = '<b>📋 Детали записи</b>\n\n';
    html += `<b>ID:</b> ${escapeHtml(booking.id)}\n`;
    html += `<b>Пользователь:</b> ${escapeHtml(contact)} (${booking.userId})\n`;
    html += `<b>Дата и время:</b> ${dateStr}\n`;
    html += `<b>Контакт:</b> ${escapeHtml(booking.contact)}\n`;
    html += `<b>Запрос:</b> ${escapeHtml(booking.summary)}\n`;
    html += `<b>Статус:</b> ${state}\n`;
    html += `<b>Создана:</b> ${DateTime.fromMillis(booking.ts).toFormat('dd.MM.yyyy HH:mm', { locale: 'ru' })}`;
    return html;
}
// Рендер списка текстов
export function renderTextsList() {
    return getTextsList();
}
// Рендер просмотра текста
export function renderTextView(key) {
    return getTextPreview(key);
}
// Рендер настроек
export function renderSettings() {
    let html = '<b>⚙️ Настройки</b>\n\n';
    html += `<b>Timezone:</b> ${botConfig.timezone}\n`;
    html += `<b>Locale:</b> ${botConfig.locale}\n`;
    html += `<b>Currency:</b> ${botConfig.currency}\n`;
    html += `<b>Admin ID:</b> ${botConfig.adminId}\n`;
    html += `<b>Log Chat ID:</b> ${botConfig.logChatId}`;
    return html;
}
//# sourceMappingURL=admin_renderers.js.map