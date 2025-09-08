import { Telegraf, session, Context } from 'telegraf';
import { DateTime } from 'luxon';
import { botConfig } from './config.js';
import { ensureSlots, toggleSlot, deleteSlot, toISO as timeToISO } from '../logic/slots.js';
import { createBooking, getUserActiveBooking, cancelBooking, isSlotAvailable, getAlternativeSlots, markSlotAsFree, moveBooking } from '../logic/booking.js';
import { getBookingById, updateBookingState, createAdminDashboard, createUserConfirmationMessage, createUserRejectionMessage } from '../logic/admin.js';
import { getTextsList, getTextPreview, getTextPreviewSave, saveText, getTextValue, getMessages } from '../logic/text_editor.js';
import { getSlotsList, getDaySlots, parseSlotInput } from '../logic/slots_management.js';
import { getBookingsList, getBookingView, getMoveDaySelection, getMoveTimeSelection } from '../logic/bookings_management.js';
import { getBookingsListKeyboard, getBookingViewKeyboard, getMoveDaySelectionKeyboard, getMoveTimeSelectionKeyboard } from '../ui/admin_keyboards.js';
import { parseISO } from '../utils/time.js';
import { formatContact } from '../utils/html.js';
import { messages } from '../ui/texts.js';
import { initNotifyRoute, safeAdminNotify, createBookingNotification } from '../utils/notifications.js';
import { adminUI } from '../admin/ui.js';
import { getAdminRootKeyboard, getTextsListKeyboard, getTextPreviewKeyboard, getTextEditKeyboard, getSlotsListKeyboard, getDaySlotsKeyboard, getSettingsKeyboard } from '../ui/admin_keyboards.js';
import { getMainMenuKeyboard, getAboutKeyboard, getDaySelectionKeyboard, getTimeSelectionKeyboard, getContactKeyboard, getRequestKeyboard, getConfirmationKeyboard, getBookingSuccessKeyboard, getMyBookingKeyboard, getCancelConfirmationKeyboard, getPhoneKeyboard, } from '../ui/keyboards.js';
export const bot = new Telegraf(botConfig.token);
// Переменная для хранения маршрута уведомлений
let notifyRoute = 'none';
// Функция проверки админа
function isAdmin(ctx) {
    return botConfig.adminId > 0 && ctx.from?.id === botConfig.adminId;
}
// Настройка throttling (простая реализация)
const throttleMap = new Map();
bot.use((ctx, next) => {
    const userId = ctx.from?.id;
    if (!userId)
        return next();
    const now = Date.now();
    const lastCall = throttleMap.get(userId) || 0;
    if (now - lastCall < botConfig.throttleMs) {
        return; // Игнорируем слишком частые вызовы
    }
    throttleMap.set(userId, now);
    return next();
});
// Настройка сессий
bot.use(session({
    defaultSession: () => ({ state: 'main' })
}));
// Установка команд
bot.telegram.setMyCommands([
    { command: 'start', description: 'Начать работу с ботом' },
    { command: 'menu', description: 'Главное меню' },
    { command: 'book', description: 'Записаться на консультацию' },
    { command: 'my', description: 'Мои записи' },
    { command: 'help', description: 'Помощь' },
]);
// Установка кнопки меню
bot.telegram.setChatMenuButton({
    menuButton: { type: 'commands' },
});
// Функция для обновления живого сообщения
async function upsertLive(ctx, html, keyboard) {
    if (ctx.session.liveMsgId) {
        try {
            await ctx.editMessageText(html, {
                parse_mode: botConfig.parseMode,
                reply_markup: keyboard.reply_markup,
            });
            return;
        }
        catch (error) {
            if (error.code === 400 || error.code === 403) {
                // Сообщение не может быть отредактировано, отправляем новое
                const msg = await ctx.reply(html, {
                    parse_mode: botConfig.parseMode,
                    reply_markup: keyboard.reply_markup,
                });
                ctx.session.liveMsgId = msg.message_id;
                return;
            }
            throw error;
        }
    }
    const msg = await ctx.reply(html, {
        parse_mode: botConfig.parseMode,
        reply_markup: keyboard.reply_markup,
    });
    ctx.session.liveMsgId = msg.message_id;
}
// Команды
bot.command('start', async (ctx) => {
    ctx.session = { state: 'main' };
    // Сообщение A (статичное) - читаем из файла
    const messagesData = getMessages();
    const welcomeText = messagesData.welcome_text || messages.welcome;
    await ctx.reply(welcomeText);
    // Сообщение B (живое)
    await upsertLive(ctx, messages.mainMenu, getMainMenuKeyboard(ctx));
});
bot.command('menu', async (ctx) => {
    ctx.session.state = 'main';
    await upsertLive(ctx, messages.mainMenu, getMainMenuKeyboard(ctx));
});
bot.command('book', async (ctx) => {
    ctx.session.state = 'pick_day';
    await upsertLive(ctx, 'Выберите день:', getDaySelectionKeyboard(ctx));
});
bot.command('my', async (ctx) => {
    const booking = getUserActiveBooking(ctx.from.id);
    if (booking) {
        await upsertLive(ctx, messages.myBooking(booking), getMyBookingKeyboard(ctx));
    }
    else {
        await upsertLive(ctx, messages.noBookings, getMainMenuKeyboard());
    }
});
bot.command('help', async (ctx) => {
    await ctx.reply(messages.help);
});
bot.command('whoami', async (ctx) => {
    const userId = ctx.from?.id;
    const chatId = ctx.chat?.id;
    await ctx.reply(`User ID: ${userId}\nChat ID: ${chatId}`);
});
bot.command('admin', async (ctx) => {
    if (!isAdmin(ctx)) {
        await ctx.reply('Только админ');
        return;
    }
    adminUI.reset();
    await adminUI.upsert(bot, '<b>Админ-панель</b>\nВыберите раздел.', getAdminRootKeyboard().reply_markup, true);
});
bot.command('cancel', async (ctx) => {
    if (ctx.session.adminAddRule) {
        ctx.session.adminAddRule = false;
        await ctx.reply('Режим добавления слотов отменен');
        return;
    }
    if (ctx.session.adminEdit?.key) {
        ctx.session.adminEdit = undefined;
        await ctx.reply('Редактирование отменено');
        return;
    }
    if (ctx.session.adminMsg?.id) {
        ctx.session.adminMsg = undefined;
        await ctx.reply('Отправка сообщения отменена');
        return;
    }
    await ctx.reply('Нет активных операций для отмены');
});
// Админские обработчики (ПЕРЕД пользовательскими)
bot.action('adm:root', async (ctx) => {
    if (!isAdmin(ctx)) {
        await ctx.answerCbQuery('Только админ');
        return;
    }
    adminUI.reset();
    await adminUI.upsert(bot, '<b>Админ-панель</b>\nВыберите раздел.', getAdminRootKeyboard().reply_markup, true);
    await ctx.answerCbQuery();
});
bot.action('adm:slots', async (ctx) => {
    if (!isAdmin(ctx)) {
        await ctx.answerCbQuery('Только админ');
        return;
    }
    const filterFreeOnly = adminUI.getFilterFreeOnly();
    const weekOffset = adminUI.getWeekOffset();
    const html = getSlotsList(filterFreeOnly, weekOffset);
    await adminUI.upsert(bot, html, getSlotsListKeyboard(filterFreeOnly, weekOffset).reply_markup);
    await ctx.answerCbQuery();
});
bot.action('adm:slots:toggle', async (ctx) => {
    if (!isAdmin(ctx)) {
        await ctx.answerCbQuery('Только админ');
        return;
    }
    const currentFilter = adminUI.getFilterFreeOnly();
    adminUI.setFilterFreeOnly(!currentFilter);
    const filterFreeOnly = adminUI.getFilterFreeOnly();
    const weekOffset = adminUI.getWeekOffset();
    const html = getSlotsList(filterFreeOnly, weekOffset);
    await adminUI.upsert(bot, html, getSlotsListKeyboard(filterFreeOnly, weekOffset).reply_markup);
    await ctx.answerCbQuery();
});
bot.action('adm:slots:prev', async (ctx) => {
    if (!isAdmin(ctx)) {
        await ctx.answerCbQuery('Только админ');
        return;
    }
    const currentOffset = adminUI.getWeekOffset();
    adminUI.setWeekOffset(currentOffset - 1);
    const filterFreeOnly = adminUI.getFilterFreeOnly();
    const weekOffset = adminUI.getWeekOffset();
    const html = getSlotsList(filterFreeOnly, weekOffset);
    await adminUI.upsert(bot, html, getSlotsListKeyboard(filterFreeOnly, weekOffset).reply_markup);
    await ctx.answerCbQuery();
});
bot.action('adm:slots:today', async (ctx) => {
    if (!isAdmin(ctx)) {
        await ctx.answerCbQuery('Только админ');
        return;
    }
    adminUI.setWeekOffset(0);
    const filterFreeOnly = adminUI.getFilterFreeOnly();
    const weekOffset = adminUI.getWeekOffset();
    const html = getSlotsList(filterFreeOnly, weekOffset);
    await adminUI.upsert(bot, html, getSlotsListKeyboard(filterFreeOnly, weekOffset).reply_markup);
    await ctx.answerCbQuery();
});
bot.action('adm:slots:next', async (ctx) => {
    if (!isAdmin(ctx)) {
        await ctx.answerCbQuery('Только админ');
        return;
    }
    const currentOffset = adminUI.getWeekOffset();
    adminUI.setWeekOffset(currentOffset + 1);
    const filterFreeOnly = adminUI.getFilterFreeOnly();
    const weekOffset = adminUI.getWeekOffset();
    const html = getSlotsList(filterFreeOnly, weekOffset);
    await adminUI.upsert(bot, html, getSlotsListKeyboard(filterFreeOnly, weekOffset).reply_markup);
    await ctx.answerCbQuery();
});
bot.action('adm:slots:addtext', async (ctx) => {
    if (!isAdmin(ctx)) {
        await ctx.answerCbQuery('Только админ');
        return;
    }
    ctx.session.adminAddRule = true;
    const instruction = `Добавление слотов (общий формат ввода):
ФОРМАТ 1 — один день: ДД.ММ.ГГГГ ЧЧ:ММ
ФОРМАТ 2 — один день, несколько времен: ДД.ММ.ГГГГ ЧЧ:ММ, ЧЧ:ММ, ...
ФОРМАТ 3 — диапазон дней (каждый день): ДД.ММ.ГГГГ-ДД.ММ.ГГГГ ЧЧ:ММ
ФОРМАТ 4 — диапазон + несколько времен: ДД.ММ.ГГГГ-ДД.ММ.ГГГГ ЧЧ:ММ, ЧЧ:ММ, ...
Обязательно ставим короткое тире

Примеры:
• 20.09.2025 18:00
• 20.09.2025 10:00, 14:30, 19:00
• 20.09.2025–25.09.2025 18:00
• 20.09.2025–25.09.2025 11:00, 15:00, 19:00

Правила:
• Прошедшее время — пропускаем.
• Дубликаты — пропускаем.
• Ошибочные строки — считаем как invalid.
Отмена режима — /cancel`;
    await ctx.reply(instruction);
    await ctx.answerCbQuery();
});
bot.action(/^adm:day:(.+)$/, async (ctx) => {
    if (!isAdmin(ctx)) {
        await ctx.answerCbQuery('Только админ');
        return;
    }
    const dateStr = ctx.match[1];
    const html = getDaySlots(dateStr);
    await adminUI.upsert(bot, html, getDaySlotsKeyboard(dateStr).reply_markup);
    await ctx.answerCbQuery();
});
bot.action(/^adm:slot:close:(.+):(.+)$/, async (ctx) => {
    if (!isAdmin(ctx)) {
        await ctx.answerCbQuery('Только админ');
        return;
    }
    const dateStr = ctx.match[1];
    const timeStr = ctx.match[2];
    const hhmm = timeStr.substring(0, 2) + ':' + timeStr.substring(2, 4);
    const result = toggleSlot(dateStr, hhmm, botConfig.timezone, true);
    if (result.ok) {
        await ctx.answerCbQuery('Закрыто');
    }
    else {
        await ctx.answerCbQuery('Ошибка');
    }
    const html = getDaySlots(dateStr);
    await adminUI.upsert(bot, html, getDaySlotsKeyboard(dateStr).reply_markup);
});
bot.action(/^adm:slot:open:(.+):(.+)$/, async (ctx) => {
    if (!isAdmin(ctx)) {
        await ctx.answerCbQuery('Только админ');
        return;
    }
    const dateStr = ctx.match[1];
    const timeStr = ctx.match[2];
    const hhmm = timeStr.substring(0, 2) + ':' + timeStr.substring(2, 4);
    const result = toggleSlot(dateStr, hhmm, botConfig.timezone, false);
    if (result.ok) {
        await ctx.answerCbQuery('Открыто');
    }
    else {
        await ctx.answerCbQuery('Ошибка');
    }
    const html = getDaySlots(dateStr);
    await adminUI.upsert(bot, html, getDaySlotsKeyboard(dateStr).reply_markup);
});
bot.action(/^adm:slot:del:(.+):(.+)$/, async (ctx) => {
    if (!isAdmin(ctx)) {
        await ctx.answerCbQuery('Только админ');
        return;
    }
    const dateStr = ctx.match[1];
    const timeStr = ctx.match[2];
    const hhmm = timeStr.substring(0, 2) + ':' + timeStr.substring(2, 4);
    const result = deleteSlot(dateStr, hhmm, botConfig.timezone);
    if (result.ok) {
        await ctx.answerCbQuery('Удалено');
    }
    else if (result.reason === 'taken') {
        await ctx.answerCbQuery('Нельзя удалить: слот занят записью');
    }
    else {
        await ctx.answerCbQuery('Ошибка');
    }
    const html = getDaySlots(dateStr);
    await adminUI.upsert(bot, html, getDaySlotsKeyboard(dateStr).reply_markup);
});
bot.action('adm:bookings', async (ctx) => {
    if (!isAdmin(ctx)) {
        await ctx.answerCbQuery('Только админ');
        return;
    }
    const html = getBookingsList();
    await adminUI.upsert(bot, html, getBookingsListKeyboard().reply_markup);
    await ctx.answerCbQuery();
});
bot.action(/^adm:bk:view:(.+)$/, async (ctx) => {
    if (!isAdmin(ctx)) {
        await ctx.answerCbQuery('Только админ');
        return;
    }
    const bookingId = ctx.match[1];
    const html = getBookingView(bookingId);
    await adminUI.upsert(bot, html, getBookingViewKeyboard(bookingId).reply_markup);
    await ctx.answerCbQuery();
});
bot.action(/^adm:bk:ok:(.+)$/, async (ctx) => {
    if (!isAdmin(ctx)) {
        await ctx.answerCbQuery('Только админ');
        return;
    }
    const bookingId = ctx.match[1];
    const booking = getBookingById(bookingId);
    if (!booking) {
        await ctx.answerCbQuery('Запись не найдена');
        return;
    }
    if (booking.state !== 'pending') {
        await ctx.answerCbQuery(`Уже: ${booking.state}`);
        return;
    }
    updateBookingState(bookingId, 'confirmed');
    const userMessage = createUserConfirmationMessage(booking);
    await bot.telegram.sendMessage(booking.chatId, userMessage, {
        parse_mode: 'HTML',
        reply_markup: { inline_keyboard: [[{ text: '📌 Мои записи', callback_data: 'my_bookings' }]] }
    });
    await ctx.answerCbQuery('✅ Подтверждено');
    // Перерисовываем список записей
    const html = getBookingsList();
    await adminUI.upsert(bot, html, getBookingsListKeyboard().reply_markup);
});
bot.action(/^adm:bk:no:(.+)$/, async (ctx) => {
    if (!isAdmin(ctx)) {
        await ctx.answerCbQuery('Только админ');
        return;
    }
    const bookingId = ctx.match[1];
    const booking = getBookingById(bookingId);
    if (!booking) {
        await ctx.answerCbQuery('Запись не найдена');
        return;
    }
    if (booking.state !== 'pending') {
        await ctx.answerCbQuery(`Уже: ${booking.state}`);
        return;
    }
    updateBookingState(bookingId, 'rejected');
    markSlotAsFree(booking.slotISO);
    const userMessage = createUserRejectionMessage(booking);
    await bot.telegram.sendMessage(booking.chatId, userMessage, {
        parse_mode: 'HTML',
        reply_markup: { inline_keyboard: [[{ text: '🗓 Записаться', callback_data: 'book' }]] }
    });
    await ctx.answerCbQuery('❌ Отклонено');
    // Перерисовываем список записей
    const html = getBookingsList();
    await adminUI.upsert(bot, html, getBookingsListKeyboard().reply_markup);
});
bot.action(/^adm:bk:msg:(.+)$/, async (ctx) => {
    if (!isAdmin(ctx)) {
        await ctx.answerCbQuery('Только админ');
        return;
    }
    const bookingId = ctx.match[1];
    ctx.session.adminMsg = { id: bookingId };
    await ctx.reply('Отправьте сообщение пользователю:');
    await ctx.answerCbQuery();
});
bot.action(/^adm:bk:move:(.+)$/, async (ctx) => {
    if (!isAdmin(ctx)) {
        await ctx.answerCbQuery('Только админ');
        return;
    }
    const bookingId = ctx.match[1];
    ctx.session.adminMove = { bookingId };
    const html = getMoveDaySelection(bookingId);
    await adminUI.upsert(bot, html, getMoveDaySelectionKeyboard(bookingId).reply_markup);
    await ctx.answerCbQuery();
});
bot.action(/^adm:mv:day:(.+):(.+)$/, async (ctx) => {
    if (!isAdmin(ctx)) {
        await ctx.answerCbQuery('Только админ');
        return;
    }
    const bookingId = ctx.match[1];
    const dateStr = ctx.match[2];
    ctx.session.adminMove = { bookingId, date: dateStr };
    const html = getMoveTimeSelection(bookingId, dateStr);
    await adminUI.upsert(bot, html, getMoveTimeSelectionKeyboard(bookingId, dateStr).reply_markup);
    await ctx.answerCbQuery();
});
bot.action(/^adm:mv:time:(.+):(.+):(.+)$/, async (ctx) => {
    if (!isAdmin(ctx)) {
        await ctx.answerCbQuery('Только админ');
        return;
    }
    const bookingId = ctx.match[1];
    const dateStr = ctx.match[2];
    const timeStr = ctx.match[3];
    const hhmm = timeStr.substring(0, 2) + ':' + timeStr.substring(2, 4);
    const slotISO = timeToISO(dateStr, hhmm, botConfig.timezone);
    const success = moveBooking(bookingId, slotISO);
    if (success) {
        const booking = getBookingById(bookingId);
        if (booking) {
            const slotTime = DateTime.fromISO(slotISO, { zone: botConfig.timezone });
            const userMessage = `Перенос подтверждён: ${slotTime.toFormat('dd.MM HH:mm')}`;
            await bot.telegram.sendMessage(booking.chatId, userMessage, {
                parse_mode: 'HTML',
                reply_markup: { inline_keyboard: [[{ text: '📌 Мои записи', callback_data: 'my_bookings' }]] }
            });
        }
        await ctx.answerCbQuery('✅ Перенесено');
    }
    else {
        await ctx.answerCbQuery('Ошибка переноса');
    }
    // Перерисовываем список записей
    const html = getBookingsList();
    await adminUI.upsert(bot, html, getBookingsListKeyboard().reply_markup);
});
bot.action('adm:texts', async (ctx) => {
    if (!isAdmin(ctx)) {
        await ctx.answerCbQuery('Только админ');
        return;
    }
    const html = getTextsList();
    await adminUI.upsert(bot, html, getTextsListKeyboard().reply_markup);
    await ctx.answerCbQuery();
});
bot.action(/^adm:t:view:(.+)$/, async (ctx) => {
    if (!isAdmin(ctx)) {
        await ctx.answerCbQuery('Только админ');
        return;
    }
    const key = ctx.match[1];
    const html = getTextPreview(key);
    await adminUI.upsert(bot, html, getTextPreviewKeyboard(key).reply_markup);
    await ctx.answerCbQuery();
});
bot.action(/^adm:t:edit:(.+)$/, async (ctx) => {
    if (!isAdmin(ctx)) {
        await ctx.answerCbQuery('Только админ');
        return;
    }
    const key = ctx.match[1];
    ctx.session.adminEdit = { key };
    await ctx.reply(`Редактирование ${key}\nПришлите новый текст обычным сообщением.`);
    await ctx.answerCbQuery();
});
bot.action('adm:t:save', async (ctx) => {
    if (!isAdmin(ctx)) {
        await ctx.answerCbQuery('Только админ');
        return;
    }
    if (!ctx.session.adminEdit?.draft || !ctx.session.adminEdit?.key) {
        await ctx.answerCbQuery('Нет изменений для сохранения');
        return;
    }
    const success = saveText(ctx.session.adminEdit.key, ctx.session.adminEdit.draft);
    if (success) {
        ctx.session.adminEdit = undefined;
        await ctx.answerCbQuery('✅ Сохранено');
        const html = getTextsList();
        await adminUI.upsert(bot, html, getTextsListKeyboard().reply_markup);
    }
    else {
        await ctx.answerCbQuery('Ошибка сохранения');
    }
});
bot.action('adm:t:cancel', async (ctx) => {
    if (!isAdmin(ctx)) {
        await ctx.answerCbQuery('Только админ');
        return;
    }
    ctx.session.adminEdit = undefined;
    await ctx.answerCbQuery('Отменено');
    const html = getTextsList();
    await adminUI.upsert(bot, html, getTextsListKeyboard().reply_markup);
});
bot.action('adm:settings', async (ctx) => {
    if (!isAdmin(ctx)) {
        await ctx.answerCbQuery('Только админ');
        return;
    }
    await adminUI.upsert(bot, '<b>⚙️ Настройки</b>\nВыберите действие.', getSettingsKeyboard().reply_markup);
    await ctx.answerCbQuery();
});
bot.action('adm:test:notify', async (ctx) => {
    if (!isAdmin(ctx)) {
        await ctx.answerCbQuery('Только админ');
        return;
    }
    await safeAdminNotify(notifyRoute, bot.telegram, botConfig.adminId, 'Тест уведомлений');
    await ctx.answerCbQuery('Тест отправлен');
});
bot.action('adm:back', async (ctx) => {
    if (!isAdmin(ctx)) {
        await ctx.answerCbQuery('Только админ');
        return;
    }
    await adminUI.upsert(bot, '<b>Админ-панель</b>\nВыберите раздел.', getAdminRootKeyboard().reply_markup, true);
    await ctx.answerCbQuery();
});
// Обработчики кнопок
bot.action('menu', async (ctx) => {
    ctx.session.state = 'main';
    await upsertLive(ctx, messages.mainMenu, getMainMenuKeyboard(ctx));
});
bot.action('about', async (ctx) => {
    const messagesData = getMessages();
    const aboutText = messagesData.about_text || messages.about;
    await upsertLive(ctx, aboutText, getAboutKeyboard(ctx));
});
bot.action('book', async (ctx) => {
    ctx.session.state = 'pick_day';
    ctx.session.weekOffset = 0; // Сбрасываем смещение недели
    await upsertLive(ctx, 'Выберите день:', getDaySelectionKeyboard(ctx, 0));
});
bot.action('my_bookings', async (ctx) => {
    const booking = getUserActiveBooking(ctx.from.id);
    if (booking) {
        await upsertLive(ctx, messages.myBooking(booking), getMyBookingKeyboard(ctx));
    }
    else {
        await upsertLive(ctx, messages.noBookings, getMainMenuKeyboard(ctx));
    }
});
bot.action(/^day:(.+)$/, async (ctx) => {
    const dateStr = ctx.match[1];
    const date = DateTime.fromISO(dateStr);
    ctx.session.state = 'pick_time';
    ctx.session.selectedDate = dateStr;
    await upsertLive(ctx, `Выберите время на ${date.toFormat('dd.MM.yyyy')}:`, getTimeSelectionKeyboard(date, ctx));
});
bot.action(/^time:(.+)$/, async (ctx) => {
    const slotISO = ctx.match[1];
    ctx.session.state = 'contact';
    ctx.session.selectedSlot = slotISO;
    const hasUsername = !!ctx.from?.username;
    await ctx.reply(messages.contactRequest, {
        parse_mode: botConfig.parseMode,
        reply_markup: getContactKeyboard(hasUsername).reply_markup,
    });
});
bot.action('use_username', async (ctx) => {
    if (ctx.from?.username) {
        const contact = `@${ctx.from.username}`;
        ctx.session.contact = contact;
        await ctx.editMessageText(messages.contactReceived(contact), {
            parse_mode: botConfig.parseMode,
            reply_markup: { inline_keyboard: [] },
        });
        // Переходим к запросу
        ctx.session.state = 'awaiting_request';
        const msg = await ctx.reply(messages.requestPrompt, {
            parse_mode: botConfig.parseMode,
            reply_markup: getRequestKeyboard().reply_markup,
        });
        // Напоминание через 30 секунд
        setTimeout(async () => {
            try {
                await ctx.telegram.editMessageText(ctx.chat.id, msg.message_id, undefined, messages.requestReminder, { parse_mode: botConfig.parseMode });
            }
            catch (error) {
                // Игнорируем ошибки, если сообщение уже изменено
            }
        }, 30000);
    }
});
bot.action('enter_contact', async (ctx) => {
    ctx.session.state = 'awaiting_contact';
    await ctx.editMessageText('Введите ваш контакт (телефон, email или другой способ связи):', {
        parse_mode: botConfig.parseMode,
        reply_markup: { inline_keyboard: [] },
    });
});
bot.action('send_phone', async (ctx) => {
    ctx.session.state = 'awaiting_phone';
    await ctx.editMessageText('Нажмите кнопку ниже, чтобы отправить ваш телефон:', {
        parse_mode: botConfig.parseMode,
        reply_markup: { inline_keyboard: [] },
    });
    await ctx.reply('Отправьте ваш телефон:', {
        parse_mode: botConfig.parseMode,
        reply_markup: getPhoneKeyboard().reply_markup,
    });
});
bot.action('skip_request', async (ctx) => {
    ctx.session.request = 'Пропущено';
    ctx.session.state = 'confirm';
    await ctx.editMessageText(messages.requestReceived, {
        parse_mode: botConfig.parseMode,
        reply_markup: { inline_keyboard: [] },
    });
    // Показываем подтверждение
    const slotTime = parseISO(ctx.session.selectedSlot);
    const confirmationData = {
        date: slotTime.startOf('day'),
        time: slotTime,
        contact: ctx.session.contact,
        request: 'Пропущено',
    };
    await upsertLive(ctx, messages.confirmation(confirmationData), getConfirmationKeyboard());
});
bot.action('confirm_booking', async (ctx) => {
    // Проверяем доступность слота
    if (!isSlotAvailable(ctx.session.selectedSlot)) {
        const alternatives = getAlternativeSlots(ctx.session.selectedSlot);
        await upsertLive(ctx, messages.slotUnavailable + '\n' + messages.alternatives(alternatives), getMainMenuKeyboard());
        return;
    }
    // Создаем бронирование
    const booking = createBooking({
        userId: ctx.from.id,
        username: ctx.from?.username,
        chatId: ctx.chat?.id ?? ctx.from.id,
        contact: ctx.session.contact,
        slotISO: ctx.session.selectedSlot,
        summary: ctx.session.request || 'Пропущено',
    });
    // Отправляем уведомление админу
    if (notifyRoute !== 'none') {
        const { html, keyboard } = createBookingNotification(booking);
        const targetChatId = notifyRoute === 'admin' ? botConfig.adminId : botConfig.logChatId;
        await safeAdminNotify(notifyRoute, bot.telegram, targetChatId, html, keyboard);
    }
    const slotTime = parseISO(ctx.session.selectedSlot);
    const messagesData = getMessages();
    const nextStepsText = messagesData.next_steps_text || messages.bookingSuccess(slotTime, slotTime);
    await ctx.reply(nextStepsText, {
        parse_mode: botConfig.parseMode,
        reply_markup: getBookingSuccessKeyboard(ctx).reply_markup,
    });
    ctx.session = { state: 'main' };
});
bot.action('cancel_booking', async (ctx) => {
    const booking = getUserActiveBooking(ctx.from.id);
    if (booking) {
        await upsertLive(ctx, 'Вы уверены, что хотите отменить запись?', getCancelConfirmationKeyboard());
    }
});
bot.action('confirm_cancel', async (ctx) => {
    const booking = getUserActiveBooking(ctx.from.id);
    if (booking) {
        cancelBooking(booking.id);
        // Уведомляем админа об отмене
        const messagesData = getMessages();
        const cancelDoneText = messagesData.cancelDone || messages.bookingCancelled;
        // Создаем уведомление для админа
        const slotTime = DateTime.fromISO(booking.slotISO, { zone: botConfig.timezone });
        const adminNotification = `<b>🛑 Отмена пользователем</b>\n\n` +
            `<b>Имя/ID:</b> ${booking.username || 'N/A'} (${booking.userId})\n` +
            `<b>@username:</b> ${booking.username ? `@${booking.username}` : 'N/A'}\n` +
            `<b>Дата:</b> ${slotTime.toFormat('dd.MM')}\n` +
            `<b>Время:</b> ${slotTime.toFormat('HH:mm')}\n` +
            `<b>Контакт:</b> ${booking.contact}\n` +
            `<b>ID брони:</b> ${booking.id}`;
        const targetChatId = notifyRoute === 'admin' ? botConfig.adminId : botConfig.logChatId;
        await safeAdminNotify(notifyRoute, bot.telegram, targetChatId, adminNotification);
        await upsertLive(ctx, cancelDoneText, getMainMenuKeyboard(ctx));
    }
});
bot.action('keep_booking', async (ctx) => {
    const booking = getUserActiveBooking(ctx.from.id);
    if (booking) {
        await upsertLive(ctx, messages.myBooking(booking), getMyBookingKeyboard(ctx));
    }
});
bot.action('change_time', async (ctx) => {
    ctx.session.state = 'pick_day';
    ctx.session.weekOffset = 0; // Сбрасываем смещение недели
    await upsertLive(ctx, 'Выберите новый день:', getDaySelectionKeyboard(ctx, 0));
});
bot.action('back', async (ctx) => {
    switch (ctx.session.state) {
        case 'pick_time':
            ctx.session.state = 'pick_day';
            const weekOffset1 = ctx.session.weekOffset || 0;
            await upsertLive(ctx, 'Выберите день:', getDaySelectionKeyboard(ctx, weekOffset1));
            break;
        case 'contact':
            ctx.session.state = 'pick_time';
            const date = DateTime.fromISO(ctx.session.selectedDate);
            await upsertLive(ctx, `Выберите время на ${date.toFormat('dd.MM.yyyy')}:`, getTimeSelectionKeyboard(date, ctx));
            break;
        case 'awaiting_phone':
            ctx.session.state = 'contact';
            const hasUsername1 = !!ctx.from?.username;
            await upsertLive(ctx, messages.contactRequest, getContactKeyboard(hasUsername1));
            break;
        case 'awaiting_request':
            ctx.session.state = 'contact';
            const hasUsername2 = !!ctx.from?.username;
            await ctx.reply(messages.contactRequest, {
                parse_mode: botConfig.parseMode,
                reply_markup: getContactKeyboard(hasUsername2).reply_markup,
            });
            break;
        case 'confirm':
            ctx.session.state = 'awaiting_request';
            await upsertLive(ctx, messages.requestPrompt, getRequestKeyboard());
            break;
        default:
            await upsertLive(ctx, messages.mainMenu, getMainMenuKeyboard(ctx));
    }
});
bot.action('back_to_days', async (ctx) => {
    ctx.session.state = 'pick_day';
    const weekOffset = ctx.session.weekOffset || 0;
    await upsertLive(ctx, 'Выберите день:', getDaySelectionKeyboard(ctx, weekOffset));
});
bot.action('prev_week', async (ctx) => {
    if (ctx.session.state === 'pick_day') {
        ctx.session.weekOffset = (ctx.session.weekOffset || 0) - 1;
        const weekOffset = ctx.session.weekOffset;
        await upsertLive(ctx, 'Выберите день:', getDaySelectionKeyboard(ctx, weekOffset));
    }
});
bot.action('next_week', async (ctx) => {
    if (ctx.session.state === 'pick_day') {
        ctx.session.weekOffset = (ctx.session.weekOffset || 0) + 1;
        const weekOffset = ctx.session.weekOffset;
        await upsertLive(ctx, 'Выберите день:', getDaySelectionKeyboard(ctx, weekOffset));
    }
});
// Админские обработчики
bot.action(/^admin:ok:(.+)$/, async (ctx) => {
    // Проверка доступа только для админа
    if (ctx.from?.id !== botConfig.adminId) {
        await ctx.answerCbQuery('Только админ');
        return;
    }
    const bookingId = ctx.match[1];
    const booking = getBookingById(bookingId);
    if (!booking) {
        await ctx.answerCbQuery('Запись не найдена');
        return;
    }
    if (booking.state !== 'pending') {
        await ctx.answerCbQuery(`Уже: ${booking.state}`);
        await ctx.editMessageReplyMarkup({ inline_keyboard: [] });
        return;
    }
    // Подтверждаем запись
    updateBookingState(bookingId, 'confirmed');
    // Уведомляем пользователя
    const userMessage = createUserConfirmationMessage(booking);
    await bot.telegram.sendMessage(booking.chatId, userMessage, {
        parse_mode: 'HTML',
        reply_markup: {
            inline_keyboard: [
                [{ text: '📌 Мои записи', callback_data: 'my_bookings' }]
            ]
        }
    });
    // Обновляем сообщение админа
    await ctx.editMessageText('✅ Подтверждено', {
        parse_mode: 'HTML',
        reply_markup: { inline_keyboard: [] }
    });
    await ctx.answerCbQuery('Запись подтверждена');
});
bot.action(/^admin:no:(.+)$/, async (ctx) => {
    // Проверка доступа только для админа
    if (ctx.from?.id !== botConfig.adminId) {
        await ctx.answerCbQuery('Только админ');
        return;
    }
    const bookingId = ctx.match[1];
    const booking = getBookingById(bookingId);
    if (!booking) {
        await ctx.answerCbQuery('Запись не найдена');
        return;
    }
    if (booking.state !== 'pending') {
        await ctx.answerCbQuery(`Уже: ${booking.state}`);
        await ctx.editMessageReplyMarkup({ inline_keyboard: [] });
        return;
    }
    // Отклоняем запись
    updateBookingState(bookingId, 'rejected');
    // Освобождаем слот
    markSlotAsFree(booking.slotISO);
    // Уведомляем пользователя
    const userMessage = createUserRejectionMessage(booking);
    await bot.telegram.sendMessage(booking.chatId, userMessage, {
        parse_mode: 'HTML',
        reply_markup: {
            inline_keyboard: [
                [{ text: '🗓 Записаться', callback_data: 'book' }]
            ]
        }
    });
    // Обновляем сообщение админа
    await ctx.editMessageText('❌ Отклонено', {
        parse_mode: 'HTML',
        reply_markup: { inline_keyboard: [] }
    });
    await ctx.answerCbQuery('Запись отклонена');
});
bot.action(/^admin:reply:(.+)$/, async (ctx) => {
    // Проверка доступа только для админа
    if (ctx.from?.id !== botConfig.adminId) {
        await ctx.answerCbQuery('Только админ');
        return;
    }
    const bookingId = ctx.match[1];
    const booking = getBookingById(bookingId);
    if (!booking) {
        await ctx.answerCbQuery('Запись не найдена');
        return;
    }
    // Сохраняем ID для ответа в сессии
    ctx.session.adminReplyTo = bookingId;
    ctx.session.state = 'admin_reply';
    await ctx.answerCbQuery('Отправьте сообщение для пользователя');
    await ctx.reply('Отправьте сообщение, которое будет переслано пользователю:');
});
bot.action('admin:dash', async (ctx) => {
    // Проверка доступа только для админа
    if (ctx.from?.id !== botConfig.adminId) {
        await ctx.answerCbQuery('Только админ');
        return;
    }
    const dashboard = createAdminDashboard();
    await ctx.editMessageText(dashboard, {
        parse_mode: 'HTML',
        reply_markup: {
            inline_keyboard: [
                [{ text: '◀ Назад', callback_data: 'admin:back' }]
            ]
        }
    });
    await ctx.answerCbQuery();
});
bot.action('admin:back', async (ctx) => {
    // Проверка доступа только для админа
    if (ctx.from?.id !== botConfig.adminId) {
        await ctx.answerCbQuery('Только админ');
        return;
    }
    await ctx.editMessageText('Админ-панель', {
        parse_mode: 'HTML',
        reply_markup: {
            inline_keyboard: [
                [{ text: '≡ Админ', callback_data: 'admin:dash' }]
            ]
        }
    });
    await ctx.answerCbQuery();
});
// Обработка контактов
bot.on('contact', async (ctx) => {
    if (ctx.session.state === 'contact' || ctx.session.state === 'awaiting_contact' || ctx.session.state === 'awaiting_phone') {
        const phone = formatContact(ctx.message.contact.phone_number);
        ctx.session.contact = phone;
        await ctx.reply(messages.contactReceived(phone), {
            parse_mode: botConfig.parseMode,
            reply_markup: { remove_keyboard: true },
        });
        // Переходим к запросу
        ctx.session.state = 'awaiting_request';
        const msg = await ctx.reply(messages.requestPrompt, {
            parse_mode: botConfig.parseMode,
            reply_markup: getRequestKeyboard().reply_markup,
        });
        // Напоминание через 30 секунд
        setTimeout(async () => {
            try {
                await ctx.telegram.editMessageText(ctx.chat.id, msg.message_id, undefined, messages.requestReminder, { parse_mode: botConfig.parseMode });
            }
            catch (error) {
                // Игнорируем ошибки
            }
        }, 30000);
    }
});
// Обработка текстовых сообщений
bot.on('text', async (ctx) => {
    if (ctx.session.state === 'awaiting_contact') {
        const contact = ctx.message.text;
        ctx.session.contact = contact;
        ctx.session.state = 'awaiting_request';
        await ctx.reply(messages.contactReceived(contact), {
            parse_mode: botConfig.parseMode,
        });
        const msg = await ctx.reply(messages.requestPrompt, {
            parse_mode: botConfig.parseMode,
            reply_markup: getRequestKeyboard().reply_markup,
        });
        // Напоминание через 30 секунд
        setTimeout(async () => {
            try {
                await ctx.telegram.editMessageText(ctx.chat.id, msg.message_id, undefined, messages.requestReminder, { parse_mode: botConfig.parseMode });
            }
            catch (error) {
                // Игнорируем ошибки
            }
        }, 30000);
    }
    else if (ctx.session.state === 'awaiting_phone') {
        // Игнорируем текстовые сообщения в состоянии ожидания телефона
        return;
    }
    else if (ctx.session.state === 'awaiting_request') {
        const request = ctx.message.text;
        ctx.session.request = request;
        ctx.session.state = 'confirm';
        await ctx.reply(messages.requestReceived, {
            parse_mode: botConfig.parseMode,
        });
        // Показываем подтверждение
        const slotTime = parseISO(ctx.session.selectedSlot);
        const confirmationData = {
            date: slotTime.startOf('day'),
            time: slotTime,
            contact: ctx.session.contact,
            request,
        };
        await upsertLive(ctx, messages.confirmation(confirmationData), getConfirmationKeyboard(ctx));
    }
    else if (ctx.session.state === 'admin_reply') {
        // Обработка админского ответа
        const bookingId = ctx.session.adminReplyTo;
        if (!bookingId) {
            ctx.session.state = 'main';
            return;
        }
        const booking = getBookingById(bookingId);
        if (!booking) {
            await ctx.reply('Запись не найдена');
            ctx.session.state = 'main';
            return;
        }
        // Отправляем сообщение пользователю
        await bot.telegram.sendMessage(booking.chatId, ctx.message.text, {
            parse_mode: 'HTML'
        });
        await ctx.reply('Отправлено');
        ctx.session.state = 'main';
        delete ctx.session.adminReplyTo;
    }
    else if (ctx.session.adminEdit?.key) {
        // Обработка редактирования текста
        if (!isAdmin(ctx)) {
            ctx.session.adminEdit = undefined;
            return;
        }
        ctx.session.adminEdit.draft = ctx.message.text;
        // Показываем превью изменений
        const original = getTextValue(ctx.session.adminEdit.key);
        const html = getTextPreviewSave(ctx.session.adminEdit.key, original, ctx.session.adminEdit.draft);
        await adminUI.upsert(bot, html, getTextEditKeyboard(ctx.session.adminEdit.key).reply_markup);
    }
    else if (ctx.session.adminMsg?.id) {
        // Обработка сообщения админа пользователю
        if (!isAdmin(ctx)) {
            ctx.session.adminMsg = undefined;
            return;
        }
        const booking = getBookingById(ctx.session.adminMsg.id);
        if (booking) {
            await bot.telegram.sendMessage(booking.chatId, ctx.message.text, { parse_mode: 'HTML' });
            await ctx.reply('Отправлено');
        }
        ctx.session.adminMsg = undefined;
        // Перерисовываем список записей
        const html = getBookingsList();
        await adminUI.upsert(bot, html, getBookingsListKeyboard().reply_markup);
    }
    else if (ctx.session.adminAddRule) {
        // Обработка добавления слотов текстом
        if (!isAdmin(ctx)) {
            ctx.session.adminAddRule = false;
            return;
        }
        const result = parseSlotInput(ctx.message.text);
        const summary = `✅ Добавлено: ${result.added} • дубликаты: ${result.duplicates} • прошлое: ${result.past} • некорректные: ${result.invalid}`;
        await ctx.reply(summary);
        ctx.session.adminAddRule = false;
        // Перерисовываем список слотов
        const filterFreeOnly = adminUI.getFilterFreeOnly();
        const weekOffset = adminUI.getWeekOffset();
        const html = getSlotsList(filterFreeOnly, weekOffset);
        await adminUI.upsert(bot, html, getSlotsListKeyboard(filterFreeOnly, weekOffset).reply_markup);
    }
});
// Инициализация слотов и запуск бота
async function startBot() {
    try {
        ensureSlots();
        // Инициализируем маршрут уведомлений
        notifyRoute = await initNotifyRoute(bot.telegram, {
            adminId: botConfig.adminId,
            logChatId: botConfig.logChatId,
        });
        await bot.launch();
        console.log('🤖 Bot started successfully');
    }
    catch (error) {
        console.error('❌ Bot failed to start:', error);
        process.exit(1);
    }
}
startBot();
// Graceful stop
process.once('SIGINT', () => bot.stop('SIGINT'));
process.once('SIGTERM', () => bot.stop('SIGTERM'));
//# sourceMappingURL=bot.js.map