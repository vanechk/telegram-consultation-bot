import { Telegram } from 'telegraf';
import { escapeHtml } from './html.js';
import { formatDateTime } from './time.js';
import { DateTime } from 'luxon';
export async function initNotifyRoute(telegram, config) {
    const { adminId, logChatId } = config;
    // Тихий ping ADMIN_ID
    if (adminId) {
        try {
            const msg = await telegram.sendMessage(adminId, 'Bot ready');
            await telegram.deleteMessage(adminId, msg.message_id).catch(() => { });
            return 'admin';
        }
        catch {
            // Если не удалось отправить админу, пробуем log chat
            if (logChatId) {
                try {
                    const msg = await telegram.sendMessage(logChatId, 'Bot ready');
                    await telegram.deleteMessage(logChatId, msg.message_id).catch(() => { });
                    return 'log';
                }
                catch {
                    return 'none';
                }
            }
            return 'none';
        }
    }
    // Если нет adminId, пробуем logChatId
    if (logChatId) {
        try {
            const msg = await telegram.sendMessage(logChatId, 'Bot ready');
            await telegram.deleteMessage(logChatId, msg.message_id).catch(() => { });
            return 'log';
        }
        catch {
            return 'none';
        }
    }
    return 'none';
}
export async function safeAdminNotify(route, telegram, chatId, html, inline) {
    if (route === 'none') {
        console.warn('No notification route available');
        return;
    }
    try {
        await telegram.sendMessage(chatId, html, {
            parse_mode: 'HTML',
            reply_markup: inline,
        });
    }
    catch (error) {
        console.warn('Failed to send admin notification:', error);
    }
}
export function createBookingNotification(booking) {
    const slotTime = DateTime.fromISO(booking.slotISO);
    const html = `<b>🆕 Новая запись</b>\n\n` +
        `<b>Имя/ID:</b> ${escapeHtml(booking.username || 'Без username')} (${booking.userId})\n` +
        `<b>@username:</b> ${booking.username ? `@${escapeHtml(booking.username)}` : 'Нет'}\n` +
        `<b>Дата:</b> ${slotTime.toFormat('dd.MM.yyyy')}\n` +
        `<b>Время:</b> ${slotTime.toFormat('HH:mm')}\n` +
        `<b>Контакт:</b> ${escapeHtml(booking.contact)}\n` +
        `<b>Запрос:</b> ${escapeHtml(booking.summary)}\n` +
        `<b>ID брони:</b> ${booking.id}`;
    const keyboard = {
        inline_keyboard: [
            [
                { text: '✅ Подтвердить', callback_data: `admin:ok:${booking.id}` },
                { text: '❌ Отклонить', callback_data: `admin:no:${booking.id}` }
            ],
            [
                { text: '✉ Ответить', callback_data: `admin:reply:${booking.id}` }
            ],
            [
                { text: '≡ Админ', callback_data: 'admin:dash' }
            ]
        ]
    };
    return { html, keyboard };
}
//# sourceMappingURL=notifications.js.map