import { Telegram } from 'telegraf';
import type { Booking } from '../logic/slots.js';
export type NotifyRoute = 'admin' | 'log' | 'none';
export interface NotifyConfig {
    adminId?: number;
    logChatId?: number;
}
export declare function initNotifyRoute(telegram: Telegram, config: NotifyConfig): Promise<NotifyRoute>;
export declare function safeAdminNotify(route: NotifyRoute, telegram: Telegram, chatId: number, html: string, inline?: any): Promise<void>;
export declare function createBookingNotification(booking: Booking): {
    html: string;
    keyboard: any;
};
//# sourceMappingURL=notifications.d.ts.map