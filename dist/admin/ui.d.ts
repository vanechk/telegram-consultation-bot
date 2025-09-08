import type { Telegraf } from 'telegraf';
export declare class AdminUI {
    chatId: number;
    msgId?: number;
    filterFreeOnly: boolean;
    weekOffset: number;
    constructor();
    upsert(bot: Telegraf<any>, html: string, reply_markup?: any, forceNew?: boolean): Promise<void>;
    setFilterFreeOnly(value: boolean): void;
    getFilterFreeOnly(): boolean;
    setWeekOffset(offset: number): void;
    getWeekOffset(): number;
    reset(): void;
}
export declare const adminUI: AdminUI;
//# sourceMappingURL=ui.d.ts.map