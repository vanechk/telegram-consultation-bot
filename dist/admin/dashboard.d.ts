import { Context } from 'telegraf';
declare class AdminUI {
    private state;
    upsert(ctx: Context, html: string, keyboard: any): Promise<void>;
    setFilterFreeOnly(value: boolean): void;
    getFilterFreeOnly(): boolean;
    clearMessageId(): void;
}
export declare const adminUI: AdminUI;
export {};
//# sourceMappingURL=dashboard.d.ts.map