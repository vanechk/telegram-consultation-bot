import { Markup } from 'telegraf';
import { DateTime } from 'luxon';
import { botConfig } from '../core/config.js';
import { loadSlots, slotsByDateTZ, safeLabelDate, daySummary } from '../logic/slots.js';
import { listActiveUpcoming } from '../logic/booking.js';
export function getAdminRootKeyboard() {
    return Markup.inlineKeyboard([
        [
            Markup.button.callback('📅 Слоты', 'adm:slots'),
            Markup.button.callback('📋 Записи', 'adm:bookings')
        ],
        [
            Markup.button.callback('📝 Тексты', 'adm:texts'),
            Markup.button.callback('⚙️ Настройки', 'adm:settings')
        ],
        [
            Markup.button.callback('◀ Назад', 'adm:back')
        ]
    ]);
}
export function getTextsListKeyboard() {
    const textKeys = [
        'welcome_text',
        'about_text',
        'next_steps_text',
        'reminderOneHour',
        'reminderSoon',
        'cancelAsk',
        'cancelDone'
    ];
    const buttons = textKeys.map(key => [
        Markup.button.callback(`👁 ${key}`, `adm:t:view:${key}`),
        Markup.button.callback('✏ Изменить', `adm:t:edit:${key}`)
    ]);
    buttons.push([
        Markup.button.callback('◀ Назад', 'adm:root')
    ]);
    return Markup.inlineKeyboard(buttons);
}
export function getTextPreviewKeyboard(key) {
    return Markup.inlineKeyboard([
        [
            Markup.button.callback('◀ Назад', 'adm:texts')
        ]
    ]);
}
export function getTextEditKeyboard(key) {
    return Markup.inlineKeyboard([
        [
            Markup.button.callback('💾 Сохранить', 'adm:t:save'),
            Markup.button.callback('↩ Отменить', 'adm:t:cancel')
        ],
        [
            Markup.button.callback('◀ Назад', 'adm:texts')
        ]
    ]);
}
export function getSlotsListKeyboard(filterFreeOnly, weekOffset = 0) {
    const now = DateTime.now().setZone(botConfig.timezone);
    const startOfWeek = now.startOf('week').plus({ weeks: weekOffset });
    const buttons = [
        [
            Markup.button.callback('➕ Добавить текстом', 'adm:slots:addtext'),
            Markup.button.callback(`Только свободные: ${filterFreeOnly ? 'ON' : 'OFF'}`, 'adm:slots:toggle')
        ],
        [
            Markup.button.callback('⟵ Неделя', 'adm:slots:prev'),
            Markup.button.callback('Сегодня', 'adm:slots:today'),
            Markup.button.callback('Неделя ⟶', 'adm:slots:next')
        ]
    ];
    // Добавляем дни недели
    const slots = loadSlots();
    const slotsByDate = slotsByDateTZ(slots, botConfig.timezone);
    for (let i = 0; i < 7; i++) {
        const date = startOfWeek.plus({ days: i });
        const dateISO = date.toISODate();
        const daySlots = slotsByDate.get(dateISO) || [];
        const summary = daySummary(daySlots, botConfig.timezone, now);
        if (!filterFreeOnly || summary.free > 0) {
            const label = safeLabelDate(dateISO, botConfig.timezone);
            buttons.push([
                Markup.button.callback(`${label} — свободно ${summary.free} / всего ${summary.total}`, `adm:day:${dateISO}`)
            ]);
        }
    }
    buttons.push([
        Markup.button.callback('🔄 Обновить', 'adm:slots'),
        Markup.button.callback('◀ Назад', 'adm:root')
    ]);
    return Markup.inlineKeyboard(buttons);
}
export function getDaySlotsKeyboard(dateISO) {
    const slots = loadSlots();
    const slotsByDate = slotsByDateTZ(slots, botConfig.timezone);
    const daySlots = slotsByDate.get(dateISO) || [];
    const buttons = [
        [
            Markup.button.callback('⟵ К неделе', 'adm:slots'),
            Markup.button.callback('🏠 Меню', 'adm:root')
        ]
    ];
    // Добавляем слоты
    daySlots.forEach(slot => {
        const slotTime = DateTime.fromISO(slot.iso, { zone: botConfig.timezone });
        const timeStr = slotTime.toFormat('HH:mm');
        if (slot.taken) {
            // Занят - только текст
            buttons.push([
                Markup.button.callback(`🔒 Занят — ${timeStr}`, 'noop')
            ]);
        }
        else if (slot.closed) {
            // Закрыт - можно открыть или удалить
            buttons.push([
                Markup.button.callback(`• Открыть ${timeStr}`, `adm:slot:open:${dateISO}:${timeStr.replace(':', '')}`),
                Markup.button.callback(`🗑 Удалить ${timeStr}`, `adm:slot:del:${dateISO}:${timeStr.replace(':', '')}`)
            ]);
        }
        else {
            // Свободен - можно закрыть или удалить
            buttons.push([
                Markup.button.callback(`× Закрыть ${timeStr}`, `adm:slot:close:${dateISO}:${timeStr.replace(':', '')}`),
                Markup.button.callback(`🗑 Удалить ${timeStr}`, `adm:slot:del:${dateISO}:${timeStr.replace(':', '')}`)
            ]);
        }
    });
    return Markup.inlineKeyboard(buttons);
}
export function getSettingsKeyboard() {
    return Markup.inlineKeyboard([
        [
            Markup.button.callback('🔔 Тест уведомлений', 'adm:test:notify')
        ],
        [
            Markup.button.callback('◀ Назад', 'adm:root')
        ]
    ]);
}
// Клавиатуры для управления записями
export function getBookingsListKeyboard() {
    const bookings = listActiveUpcoming(10);
    const buttons = [];
    // Добавляем кнопки для каждой записи
    bookings.forEach(booking => {
        const slotTime = DateTime.fromISO(booking.slotISO, { zone: botConfig.timezone });
        const dateStr = slotTime.toFormat('dd.MM');
        const timeStr = slotTime.toFormat('HH:mm');
        const contact = booking.username ? `@${booking.username}` : booking.contact;
        const state = booking.state === 'pending' ? '⏳' : '✅';
        const row = [
            Markup.button.callback(`📄 ${dateStr} ${timeStr} — ${contact} — ${state}`, `adm:bk:view:${booking.id}`)
        ];
        // Добавляем кнопки действий
        const actionButtons = [
            Markup.button.callback('✅', `adm:bk:ok:${booking.id}`),
            Markup.button.callback('❌', `adm:bk:no:${booking.id}`),
            Markup.button.callback('✉', `adm:bk:msg:${booking.id}`),
            Markup.button.callback('⤴', `adm:bk:move:${booking.id}`)
        ];
        buttons.push(row);
        buttons.push(actionButtons);
    });
    // Кнопка назад
    buttons.push([
        Markup.button.callback('◀ Назад', 'adm:root')
    ]);
    return Markup.inlineKeyboard(buttons);
}
export function getBookingViewKeyboard(bookingId) {
    return Markup.inlineKeyboard([
        [
            Markup.button.callback('✅ Подтвердить', `adm:bk:ok:${bookingId}`),
            Markup.button.callback('❌ Отклонить', `adm:bk:no:${bookingId}`)
        ],
        [
            Markup.button.callback('✉ Сообщение', `adm:bk:msg:${bookingId}`),
            Markup.button.callback('⤴ Перенести', `adm:bk:move:${bookingId}`)
        ],
        [
            Markup.button.callback('◀ К списку', 'adm:bookings')
        ]
    ]);
}
export function getMoveDaySelectionKeyboard(bookingId) {
    const now = DateTime.now().setZone(botConfig.timezone);
    const slots = loadSlots();
    const slotsByDate = slotsByDateTZ(slots, botConfig.timezone);
    const buttons = [];
    // Показываем 7 ближайших дней с хотя бы одним свободным слотом
    for (let i = 0; i < 7; i++) {
        const date = now.plus({ days: i });
        const dateISO = date.toISODate();
        const daySlots = slotsByDate.get(dateISO) || [];
        const summary = daySummary(daySlots, botConfig.timezone, now);
        if (summary.free > 0) {
            const label = safeLabelDate(dateISO, botConfig.timezone);
            buttons.push([
                Markup.button.callback(`${label} — свободно ${summary.free}`, `adm:mv:day:${bookingId}:${dateISO}`)
            ]);
        }
    }
    // Кнопка назад
    buttons.push([
        Markup.button.callback('◀ К записи', `adm:bk:view:${bookingId}`)
    ]);
    return Markup.inlineKeyboard(buttons);
}
export function getMoveTimeSelectionKeyboard(bookingId, dateISO) {
    const slots = loadSlots();
    const slotsByDate = slotsByDateTZ(slots, botConfig.timezone);
    const daySlots = slotsByDate.get(dateISO) || [];
    const now = DateTime.now().setZone(botConfig.timezone);
    const buttons = [];
    const freeSlots = daySlots.filter(slot => {
        const slotTime = DateTime.fromISO(slot.iso, { zone: botConfig.timezone });
        return !slot.taken && !slot.closed && slotTime > now;
    });
    // Добавляем кнопки для каждого свободного слота
    freeSlots.forEach(slot => {
        const slotTime = DateTime.fromISO(slot.iso, { zone: botConfig.timezone });
        const timeStr = slotTime.toFormat('HH:mm');
        const timeKey = slotTime.toFormat('HHmm');
        buttons.push([
            Markup.button.callback(timeStr, `adm:mv:time:${bookingId}:${dateISO}:${timeKey}`)
        ]);
    });
    // Кнопка назад
    buttons.push([
        Markup.button.callback('◀ К дням', `adm:bk:move:${bookingId}`)
    ]);
    return Markup.inlineKeyboard(buttons);
}
//# sourceMappingURL=admin_keyboards.js.map