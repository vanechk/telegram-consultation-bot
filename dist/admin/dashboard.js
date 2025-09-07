import { Context } from 'telegraf';
import { botConfig } from '../core/config.js';
class AdminUI {
    state = {
        chatId: botConfig.adminId,
        filterFreeOnly: false,
    };
    async upsert(ctx, html, keyboard) {
        if (this.state.msgId) {
            try {
                await ctx.editMessageText(html, {
                    parse_mode: 'HTML',
                    reply_markup: keyboard,
                });
                return;
            }
            catch (error) {
                if (error.code === 400 || error.code === 403 || error.description?.includes("can't be edited")) {
                    // Сообщение не может быть отредактировано, отправляем новое
                    const msg = await ctx.reply(html, {
                        parse_mode: 'HTML',
                        reply_markup: keyboard,
                    });
                    this.state.msgId = msg.message_id;
                    return;
                }
                throw error;
            }
        }
        const msg = await ctx.reply(html, {
            parse_mode: 'HTML',
            reply_markup: keyboard,
        });
        this.state.msgId = msg.message_id;
    }
    setFilterFreeOnly(value) {
        this.state.filterFreeOnly = value;
    }
    getFilterFreeOnly() {
        return this.state.filterFreeOnly;
    }
    clearMessageId() {
        this.state.msgId = undefined;
    }
}
export const adminUI = new AdminUI();
//# sourceMappingURL=dashboard.js.map