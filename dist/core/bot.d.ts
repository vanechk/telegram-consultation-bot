import { Telegraf, Context } from 'telegraf';
interface SessionData {
    state: string;
    liveMsgId?: number;
    selectedSlot?: string;
    selectedDate?: string;
    contact?: string;
    request?: string;
    adminReplyTo?: string;
    adminEdit?: {
        key: string;
        draft?: string;
    };
    adminAddRule?: boolean;
    adminMsg?: {
        id: string;
    };
    adminMove?: {
        bookingId: string;
        date?: string;
    };
    weekOffset?: number;
}
interface MyContext extends Context {
    session: SessionData;
}
export declare const bot: Telegraf<MyContext>;
export {};
//# sourceMappingURL=bot.d.ts.map