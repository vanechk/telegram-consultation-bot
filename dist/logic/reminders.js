import { DateTime } from 'luxon';
import { readJsonFile, writeJsonFile } from '../utils/files.js';
import { nowTZ } from '../utils/time.js';
import { botConfig } from '../core/config.js';
let reminderInterval = null;
let lastLogTime = 0;
export function startReminderSystem(bot) {
    if (reminderInterval) {
        clearInterval(reminderInterval);
    }
    reminderInterval = setInterval(async () => {
        await processReminders(bot);
    }, 30000); // 30 секунд
}
export function stopReminderSystem() {
    if (reminderInterval) {
        clearInterval(reminderInterval);
        reminderInterval = null;
    }
}
async function processReminders(bot) {
    try {
        const bookings = readJsonFile('bookings.json');
        const now = nowTZ();
        // Активные записи
        const activeBookings = bookings.filter(b => !b.cancelledAt &&
            b.state !== 'cancelled' &&
            (b.state === 'pending' || b.state === 'confirmed'));
        for (const booking of activeBookings) {
            await processBookingReminder(bot, booking, now);
        }
        // Сохраняем обновленные записи
        writeJsonFile('bookings.json', bookings);
    }
    catch (error) {
        logError('Error processing reminders:', error);
    }
}
async function processBookingReminder(bot, booking, now) {
    try {
        const slotTime = DateTime.fromISO(booking.slotISO);
        const timeDiff = slotTime.diff(now, 'minutes').minutes;
        // Если нет chatId, подавляем напоминания
        if (!booking.chatId) {
            booking.reminderSuppressed = true;
            return;
        }
        // Напоминание за час (60±1 минута)
        if (timeDiff >= 59 && timeDiff <= 61 && !booking.remindedOneHour && !booking.reminderSuppressed) {
            await sendReminderOneHour(bot, booking);
            booking.remindedOneHour = true;
        }
        // Напоминание скоро (0-15 минут)
        if (timeDiff >= 0 && timeDiff <= 15 && !booking.remindedCatchUp && !booking.reminderSuppressed) {
            await sendReminderSoon(bot, booking);
            booking.remindedCatchUp = true;
        }
    }
    catch (error) {
        logError(`Error processing reminder for booking ${booking.id}:`, error);
        booking.lastReminderErrorAt = Date.now();
    }
}
async function sendReminderOneHour(bot, booking) {
    try {
        const slotTime = DateTime.fromISO(booking.slotISO);
        const message = `<b>⏰ Напоминание</b>\n\n` +
            `Через час у вас консультация:\n` +
            `${slotTime.toFormat('dd.MM.yyyy, HH:mm')}\n\n` +
            `Подготовьтесь к встрече!`;
        await bot.telegram.sendMessage(booking.chatId, message, {
            parse_mode: 'HTML',
            reply_markup: {
                inline_keyboard: [
                    [{ text: 'Отменить', callback_data: `cancel:${booking.id}` }]
                ]
            }
        });
    }
    catch (error) {
        if (error.code === 400 || error.code === 403) {
            booking.reminderSuppressed = true;
        }
        throw error;
    }
}
async function sendReminderSoon(bot, booking) {
    try {
        const slotTime = DateTime.fromISO(booking.slotISO);
        const message = `<b>🔔 Скоро встреча!</b>\n\n` +
            `Консультация начинается через несколько минут:\n` +
            `${slotTime.toFormat('dd.MM.yyyy, HH:mm')}\n\n` +
            `Увидимся!`;
        await bot.telegram.sendMessage(booking.chatId, message, {
            parse_mode: 'HTML'
        });
    }
    catch (error) {
        if (error.code === 400 || error.code === 403) {
            booking.reminderSuppressed = true;
        }
        throw error;
    }
}
function logError(message, error) {
    const now = Date.now();
    // Анти-спам: не логируем чаще 1 раза в 10 минут
    if (now - lastLogTime < 600000) {
        return;
    }
    console.warn(message, error);
    lastLogTime = now;
}
export function createReminderMessages() {
    return {
        oneHour: `<b>⏰ Напоминание</b>\n\nЧерез час у вас консультация. Подготовьтесь к встрече!`,
        soon: `<b>🔔 Скоро встреча!</b>\n\nКонсультация начинается через несколько минут. Увидимся!`
    };
}
//# sourceMappingURL=reminders.js.map