import { Markup } from 'telegraf';
import { DateTime } from 'luxon';
import { getDayLabel } from '../utils/time.js';
import { getNextAvailableDays, getSlotsForDate } from '../logic/slots.js';
import { botConfig } from '../core/config.js';
// Функция для добавления кнопки админа
export function withAdminBtn(ctx, keyboard) {
    const isAdmin = botConfig.adminId > 0 && ctx.from?.id === botConfig.adminId;
    if (isAdmin) {
        return [...keyboard, [{ text: '≡ Админ', callback_data: 'adm:root' }]];
    }
    return keyboard;
}
export function getMainMenuKeyboard(ctx) {
    const buttons = [
        [Markup.button.callback('🗓 Записаться', 'book')],
        [Markup.button.callback('🔍 Подробнее', 'about')],
        [Markup.button.callback('📌 Мои записи', 'my_bookings')],
        [Markup.button.callback('◀ Назад', 'back'), Markup.button.callback('🏠 Меню', 'menu')],
    ];
    if (ctx) {
        return Markup.inlineKeyboard(withAdminBtn(ctx, buttons));
    }
    return Markup.inlineKeyboard(buttons);
}
export function getAboutKeyboard(ctx) {
    const buttons = [
        [Markup.button.callback('🗓 Записаться', 'book')],
        [Markup.button.callback('◀ Назад', 'back'), Markup.button.callback('🏠 Меню', 'menu')],
    ];
    if (ctx) {
        return Markup.inlineKeyboard(withAdminBtn(ctx, buttons));
    }
    return Markup.inlineKeyboard(buttons);
}
export function getDaySelectionKeyboard(ctx, weekOffset = 0) {
    const availableDays = getNextAvailableDays(7, weekOffset);
    const buttons = availableDays.map(day => Markup.button.callback(getDayLabel(day), `day:${day.toISODate()}`));
    // Разбиваем на строки по 2 кнопки
    const rows = [];
    for (let i = 0; i < buttons.length; i += 2) {
        rows.push(buttons.slice(i, i + 2));
    }
    // Добавляем навигацию по неделям
    rows.push([
        Markup.button.callback('← Неделя', 'prev_week'),
        Markup.button.callback('Неделя →', 'next_week'),
    ]);
    // Добавляем навигацию
    rows.push([
        Markup.button.callback('◀ Назад', 'back'),
        Markup.button.callback('🏠 Меню', 'menu'),
    ]);
    if (ctx) {
        return Markup.inlineKeyboard(withAdminBtn(ctx, rows));
    }
    return Markup.inlineKeyboard(rows);
}
export function getTimeSelectionKeyboard(date, ctx) {
    const slots = getSlotsForDate(date);
    const buttons = slots.map(slot => {
        const time = DateTime.fromISO(slot.iso);
        return Markup.button.callback(time.toFormat('HH:mm'), `time:${slot.iso}`);
    });
    // Разбиваем на строки по 3 кнопки
    const rows = [];
    for (let i = 0; i < buttons.length; i += 3) {
        rows.push(buttons.slice(i, i + 3));
    }
    // Добавляем навигацию
    rows.push([Markup.button.callback('← Назад к дням', 'back_to_days')]);
    if (ctx) {
        return Markup.inlineKeyboard(withAdminBtn(ctx, rows));
    }
    return Markup.inlineKeyboard(rows);
}
export function getContactKeyboard(hasUsername) {
    const buttons = [];
    if (hasUsername) {
        buttons.push([Markup.button.callback('Использовать @username', 'use_username')]);
    }
    buttons.push([Markup.button.callback('Ввести другой контакт', 'enter_contact')]);
    buttons.push([Markup.button.callback('Отправить телефон', 'send_phone')]);
    return Markup.inlineKeyboard(buttons);
}
export function getRequestKeyboard() {
    return Markup.inlineKeyboard([
        [Markup.button.callback('Пропустить', 'skip_request')],
        [Markup.button.callback('◀ Назад', 'back')],
    ]);
}
export function getConfirmationKeyboard(ctx) {
    const buttons = [
        [Markup.button.callback('✅ Подтвердить', 'confirm_booking')],
        [Markup.button.callback('✖ Отмена', 'cancel_booking')],
        [Markup.button.callback('◀ Назад', 'back'), Markup.button.callback('🏠 Меню', 'menu')],
    ];
    if (ctx) {
        return Markup.inlineKeyboard(withAdminBtn(ctx, buttons));
    }
    return Markup.inlineKeyboard(buttons);
}
export function getBookingSuccessKeyboard(ctx) {
    const buttons = [
        [Markup.button.callback('🏠 Меню', 'menu')],
        [Markup.button.callback('📌 Мои записи', 'my_bookings')],
    ];
    if (ctx) {
        return Markup.inlineKeyboard(withAdminBtn(ctx, buttons));
    }
    return Markup.inlineKeyboard(buttons);
}
export function getMyBookingKeyboard(ctx) {
    const buttons = [
        [Markup.button.callback('Изменить время', 'change_time')],
        [Markup.button.callback('Отменить', 'cancel_booking')],
        [Markup.button.callback('◀ Назад', 'back')],
    ];
    if (ctx) {
        return Markup.inlineKeyboard(withAdminBtn(ctx, buttons));
    }
    return Markup.inlineKeyboard(buttons);
}
export function getCancelConfirmationKeyboard() {
    return Markup.inlineKeyboard([
        [Markup.button.callback('Да, отменить', 'confirm_cancel')],
        [Markup.button.callback('Нет, оставить', 'keep_booking')],
    ]);
}
export function getPhoneKeyboard() {
    return Markup.keyboard([
        [Markup.button.contactRequest('Отправить телефон')]
    ])
        .oneTime()
        .resize();
}
//# sourceMappingURL=keyboards.js.map