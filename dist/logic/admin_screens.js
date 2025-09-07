import { DateTime } from 'luxon';
import { botConfig } from '../core/config.js';
import { loadSlots, slotsByDateTZ, weekRange, safeLabelDate, daySummary } from './slots.js';
import { listActiveUpcoming, findBooking } from './booking.js';
import { getMessages, getTextPreview } from './text_editor.js';
import { escapeHtml } from '../utils/html.js';
import { formatDateTime } from '../utils/time.js';
// Главное меню админки
export function renderAdminRoot() {
    return '<b>Админ-панель</b>\nВыберите раздел.';
}
// Экран слотов (неделя)
export function renderSlotsList(filterFreeOnly, weekOffset) {
    const nowTZ = DateTime.now().setZone(botConfig.timezone);
    const { startISO, endISO, days } = weekRange(nowTZ, weekOffset);
    const startDate = DateTime.fromISO(startISO);
    const endDate = DateTime.fromISO(endISO);
    const weekLabel = `${startDate.toFormat('dd.MM')}–${endDate.toFormat('dd.MM')}`;
    let html = `<b>📅 Слоты</b>\n\n`;
    html += `<b>Неделя ${weekLabel}</b>\n\n`;
    const slots = loadSlots();
    const slotsByDate = slotsByDateTZ(slots, botConfig.timezone);
    let totalFree = 0;
    let totalSlots = 0;
    days.forEach(dateISO => {
        const daySlots = slotsByDate.get(dateISO) || [];
        const { free, total } = daySummary(daySlots, botConfig.timezone, nowTZ);
        if (!filterFreeOnly || free > 0) {
            const label = safeLabelDate(dateISO, botConfig.timezone);
            html += `${label} — свободно ${free} / всего ${total}\n`;
        }
        totalFree += free;
        totalSlots += total;
    });
    html += `\n<b>Итого:</b> свободно ${totalFree} / всего ${totalSlots}`;
    return html;
}
// Экран дня
export function renderDaySlots(dateISO) {
    const slots = loadSlots();
    const slotsByDate = slotsByDateTZ(slots, botConfig.timezone);
    const daySlots = slotsByDate.get(dateISO) || [];
    const nowTZ = DateTime.now().setZone(botConfig.timezone);
    const { free, total } = daySummary(daySlots, botConfig.timezone, nowTZ);
    const label = safeLabelDate(dateISO, botConfig.timezone);
    let html = `<b>${label}</b> — свободно ${free} / всего ${total}\n\n`;
    html += `Чтобы добавить слот для этой даты — нажмите «➕ Добавить слот», затем пришлите время: 18:00 или «10:00, 14:30, 19:00».\n\n`;
    if (daySlots.length === 0) {
        html += 'Слотов пока нет.';
    }
    else {
        daySlots.forEach(slot => {
            const slotTime = DateTime.fromISO(slot.iso, { zone: botConfig.timezone });
            const timeLabel = slotTime.toFormat('HH:mm');
            if (slot.taken) {
                html += `🔒 Занят — ${timeLabel}\n`;
            }
            else if (slot.closed) {
                html += `× Закрыт — ${timeLabel}\n`;
            }
            else {
                html += `• Свободен — ${timeLabel}\n`;
            }
        });
    }
    html += `\n<i>Чтобы добавить слоты сразу на неделю — откройте «Слоты» → «Добавить текстом».</i>`;
    return html;
}
// Экран записей
export function renderBookingsList() {
    const bookings = listActiveUpcoming(10);
    let html = '<b>📋 Записи</b>\n\n';
    if (bookings.length === 0) {
        html += 'Записей нет.';
    }
    else {
        bookings.forEach(booking => {
            const slotTime = DateTime.fromISO(booking.slotISO, { zone: botConfig.timezone });
            const timeLabel = slotTime.toFormat('dd.MM HH:mm');
            const contact = booking.username ? `@${booking.username}` : booking.contact;
            const stateLabel = booking.state === 'pending' ? '⏳' : '✅';
            html += `📄 ${timeLabel} — ${contact} — ${stateLabel} ${booking.state}\n`;
        });
    }
    return html;
}
// Экран просмотра записи
export function renderBookingView(bookingId) {
    const booking = findBooking(bookingId);
    if (!booking) {
        return '<b>❌ Запись не найдена</b>';
    }
    const slotTime = DateTime.fromISO(booking.slotISO, { zone: botConfig.timezone });
    const timeLabel = formatDateTime(slotTime);
    const contact = booking.username ? `@${booking.username}` : booking.contact;
    const stateLabel = booking.state === 'pending' ? '⏳ Ожидает' :
        booking.state === 'confirmed' ? '✅ Подтверждена' :
            booking.state === 'rejected' ? '❌ Отклонена' : '❓ Неизвестно';
    let html = '<b>📋 Запись</b>\n\n';
    html += `<b>ID:</b> ${escapeHtml(booking.id)}\n`;
    html += `<b>Пользователь:</b> ${escapeHtml(contact)} (${booking.userId})\n`;
    html += `<b>Время:</b> ${timeLabel}\n`;
    html += `<b>Контакт:</b> ${escapeHtml(booking.contact)}\n`;
    html += `<b>Запрос:</b> ${escapeHtml(booking.summary)}\n`;
    html += `<b>Статус:</b> ${stateLabel}\n`;
    html += `<b>Создана:</b> ${formatDateTime(DateTime.fromMillis(booking.ts))}`;
    return html;
}
// Экран текстов
export function renderTextsList() {
    const messages = getMessages();
    const keys = Object.keys(messages).sort();
    let html = '<b>📝 Редактор текстов</b>\n\n';
    if (keys.length === 0) {
        html += 'Тексты не найдены.';
    }
    else {
        keys.forEach(key => {
            const preview = messages[key].length > 50
                ? messages[key].substring(0, 50) + '...'
                : messages[key];
            html += `<b>${key}:</b>\n${escapeHtml(preview)}\n\n`;
        });
    }
    return html;
}
// Экран настроек
export function renderSettings() {
    let html = '<b>⚙️ Настройки</b>\n\n';
    html += `<b>Временная зона:</b> ${botConfig.timezone}\n`;
    html += `<b>Локаль:</b> ${botConfig.locale}\n`;
    html += `<b>Валюта:</b> ${botConfig.currency}\n`;
    html += `<b>Часы работы:</b> 11:00, 15:00, 19:00\n`;
    html += `\n<b>Уведомления:</b> ${botConfig.adminId ? 'Настроены' : 'Не настроены'}`;
    return html;
}
//# sourceMappingURL=admin_screens.js.map