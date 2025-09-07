import { DateTime } from 'luxon';
import { botConfig } from '../core/config.js';
import { loadSlots, slotsByDateTZ, weekRange, safeDayLabel, daySummary } from '../logic/slots.js';
import { listActiveUpcoming, findBooking } from '../logic/booking.js';
import { loadMessages } from '../utils/messages.js';
import { escapeHtml } from '../utils/html.js';
// Главное меню админки
export function renderAdminRoot() {
    return '<b>Админ-панель</b>\nВыберите раздел.';
}
// Слоты - список недель
export function renderSlotsList(adminUI) {
    const slots = loadSlots();
    const nowTZ = DateTime.now().setZone(botConfig.timezone);
    const week = weekRange(nowTZ, adminUI.weekOffset);
    let html = '<b>📅 Управление слотами</b>\n\n';
    html += `Неделя ${week.days}\n\n`;
    const slotsByDate = slotsByDateTZ(slots, botConfig.timezone);
    const startDate = DateTime.fromISO(week.startISO, { zone: botConfig.timezone });
    for (let i = 0; i < 7; i++) {
        const date = startDate.plus({ days: i });
        const dateISO = date.toISODate();
        const daySlots = slotsByDate.get(dateISO) || [];
        const summary = daySummary(daySlots, botConfig.timezone, nowTZ);
        // Если фильтр включен и нет свободных слотов - пропускаем
        if (adminUI.filterFreeOnly && summary.free === 0)
            continue;
        const label = safeDayLabel(dateISO, botConfig.timezone);
        html += `${label} — свободно ${summary.free} / всего ${summary.total}\n`;
    }
    return html;
}
// Слоты - день
export function renderDaySlots(dateISO) {
    const slots = loadSlots();
    const slotsByDate = slotsByDateTZ(slots, botConfig.timezone);
    const daySlots = slotsByDate.get(dateISO) || [];
    const nowTZ = DateTime.now().setZone(botConfig.timezone);
    const summary = daySummary(daySlots, botConfig.timezone, nowTZ);
    const label = safeDayLabel(dateISO, botConfig.timezone);
    let html = `<b>${label}</b> — свободно ${summary.free} / всего ${summary.total}\n\n`;
    html += 'Чтобы добавить время для этой даты — нажмите «➕ Добавить временем» и пришлите: 18:00 или «10:00, 14:30, 19:00».\n\n';
    if (daySlots.length === 0) {
        html += 'Слотов пока нет.';
        return html;
    }
    daySlots.forEach(slot => {
        const slotTime = DateTime.fromISO(slot.iso, { zone: botConfig.timezone });
        if (!slotTime.isValid)
            return;
        const timeStr = slotTime.toFormat('HH:mm');
        if (slot.taken) {
            html += `🔒 ${timeStr}\n`;
        }
        else if (slot.closed) {
            html += `× ${timeStr} (закрыт)\n`;
        }
        else {
            html += `• ${timeStr}\n`;
        }
    });
    return html;
}
// Записи - список
export function renderBookingsList() {
    const bookings = listActiveUpcoming(10);
    let html = '<b>📋 Ближайшие записи</b>\n\n';
    if (bookings.length === 0) {
        html += 'Нет активных записей.';
        return html;
    }
    bookings.forEach(booking => {
        const slotTime = DateTime.fromISO(booking.slotISO, { zone: botConfig.timezone });
        const timeStr = slotTime.toFormat('dd.MM HH:mm');
        const contact = booking.username ? `@${booking.username}` : booking.contact;
        const state = booking.state === 'pending' ? '⏳ Ожидает' : '✅ Подтверждена';
        html += `${timeStr} — ${contact} — ${state}\n`;
    });
    return html;
}
// Записи - просмотр записи
export function renderBookingView(bookingId) {
    const booking = findBooking(bookingId);
    if (!booking) {
        return 'Запись не найдена.';
    }
    const slotTime = DateTime.fromISO(booking.slotISO, { zone: botConfig.timezone });
    const timeStr = slotTime.toFormat('dd.MM.yyyy HH:mm');
    const contact = booking.username ? `@${booking.username}` : booking.contact;
    const state = booking.state === 'pending' ? '⏳ Ожидает подтверждения' : '✅ Подтверждена';
    let html = '<b>📋 Просмотр записи</b>\n\n';
    html += `<b>ID:</b> ${escapeHtml(booking.id)}\n`;
    html += `<b>Дата и время:</b> ${timeStr}\n`;
    html += `<b>Контакт:</b> ${escapeHtml(contact)}\n`;
    html += `<b>Запрос:</b> ${escapeHtml(booking.summary)}\n`;
    html += `<b>Статус:</b> ${state}\n`;
    html += `<b>Создана:</b> ${DateTime.fromMillis(booking.ts).toFormat('dd.MM.yyyy HH:mm')}\n`;
    return html;
}
// Тексты - список
export function renderTextsList() {
    const messages = loadMessages();
    const textKeys = [
        'welcome_text',
        'about_text',
        'next_steps_text',
        'reminderOneHour',
        'reminderSoon',
        'cancelAsk',
        'cancelDone',
    ];
    let html = '<b>📝 Редактор текстов</b>\n\n';
    textKeys.forEach(key => {
        const value = messages[key] || '';
        const preview = value.length > 100 ? value.substring(0, 100) + '...' : value;
        html += `<b>${key}:</b>\n${escapeHtml(preview)}\n\n`;
    });
    return html;
}
// Тексты - просмотр
export function renderTextView(key) {
    const messages = loadMessages();
    const value = messages[key] || '';
    let html = `<b>📝 Просмотр: ${key}</b>\n\n`;
    html += escapeHtml(value);
    return html;
}
// Тексты - редактирование
export function renderTextEdit(key, original, draft) {
    let html = `<b>📝 Редактирование: ${key}</b>\n\n`;
    html += '<b>До:</b>\n';
    html += escapeHtml(original) + '\n\n';
    html += '<b>После:</b>\n';
    html += escapeHtml(draft);
    return html;
}
// Настройки
export function renderSettings() {
    let html = '<b>⚙️ Настройки</b>\n\n';
    html += `<b>Timezone:</b> ${botConfig.timezone}\n`;
    html += `<b>Locale:</b> ${botConfig.locale}\n`;
    html += `<b>Currency:</b> ${botConfig.currency}\n`;
    html += `<b>Admin ID:</b> ${botConfig.adminId}\n`;
    html += `<b>Log Chat ID:</b> ${botConfig.logChatId}\n`;
    return html;
}
//# sourceMappingURL=admin_renderers.js.map