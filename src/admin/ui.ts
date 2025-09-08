import type { Telegraf, Telegram } from 'telegraf';
import { botConfig } from '../core/config.js';

export class AdminUI {
  chatId: number;
  msgId?: number;
  filterFreeOnly: boolean = false;
  weekOffset: number = 0;

  constructor() {
    this.chatId = botConfig.adminId;
  }

  async upsert(
    bot: Telegraf<any>, 
    html: string, 
    reply_markup?: any,
    forceNew: boolean = false
  ): Promise<void> {
    // Если forceNew = true или нет msgId, отправляем новое сообщение
    if (forceNew || !this.msgId) {
      try {
        const msg = await bot.telegram.sendMessage(this.chatId, html, {
          parse_mode: 'HTML',
          reply_markup,
        });
        this.msgId = msg.message_id;
        return;
      } catch (error) {
        console.warn('AdminUI sendMessage error:', error);
        throw error;
      }
    }

    // Пробуем отредактировать существующее сообщение
    try {
      await bot.telegram.editMessageText(
        this.chatId,
        this.msgId,
        undefined,
        html,
        {
          parse_mode: 'HTML',
          reply_markup,
        }
      );
    } catch (error: any) {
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
        } catch (sendError) {
          console.warn('AdminUI sendMessage error:', sendError);
          throw sendError;
        }
      } else if (error.description?.includes("message is not modified")) {
        // Игнорируем "message is not modified"
        return;
      } else {
        console.warn('AdminUI upsert error:', error);
        throw error;
      }
    }
  }

  setFilterFreeOnly(value: boolean): void {
    this.filterFreeOnly = value;
  }

  getFilterFreeOnly(): boolean {
    return this.filterFreeOnly;
  }

  setWeekOffset(offset: number): void {
    this.weekOffset = offset;
  }

  getWeekOffset(): number {
    return this.weekOffset;
  }

  reset(): void {
    this.msgId = undefined;
  }
}

// Singleton instance
export const adminUI = new AdminUI();
