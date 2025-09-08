import { botConfig } from '../core/config.js';
export class AdminUI {
    chatId;
    msgId;
    filterFreeOnly = false;
    weekOffset = 0;
    constructor() {
        this.chatId = botConfig.adminId;
    }
    async upsert(bot, html, reply_markup, forceNew = false) {
        // Если forceNew = true или нет msgId, отправляем новое сообщение
        if (forceNew || !this.msgId) {
            try {
                const msg = await bot.telegram.sendMessage(this.chatId, html, {
                    parse_mode: 'HTML',
                    reply_markup,
                });
                this.msgId = msg.message_id;
                return;
            }
            catch (error) {
                console.warn('AdminUI sendMessage error:', error);
                throw error;
            }
        }
        // Пробуем отредактировать существующее сообщение
        try {
            await bot.telegram.editMessageText(this.chatId, this.msgId, undefined, html, {
                parse_mode: 'HTML',
                reply_markup,
            });
        }
        catch (error) {
            // Ошибки 400/403 "can't be edited"/"not found" - отправляем новое сообщение
            if (error.code === 400 || error.code === 403 ||
                error.description?.includes("can't be edited") ||
                error.description?.includes("not found")) {
                // Отправляем новое сообщение
                try {
                    const msg = await bot.telegram.sendMessage(this.chatId, html, {
                        parse_mode: 'HTML',
                        reply_markup,
                    });
                    this.msgId = msg.message_id;
                }
                catch (sendError) {
                    console.warn('AdminUI sendMessage error:', sendError);
                    throw sendError;
                }
            }
            else if (error.description?.includes("message is not modified")) {
                // Игнорируем "message is not modified"
                return;
            }
            else {
                console.warn('AdminUI upsert error:', error);
                throw error;
            }
        }
    }
    setFilterFreeOnly(value) {
        this.filterFreeOnly = value;
    }
    getFilterFreeOnly() {
        return this.filterFreeOnly;
    }
    setWeekOffset(offset) {
        this.weekOffset = offset;
    }
    getWeekOffset() {
        return this.weekOffset;
    }
    reset() {
        this.msgId = undefined;
    }
}
// Singleton instance
export const adminUI = new AdminUI();
//# sourceMappingURL=ui.js.map