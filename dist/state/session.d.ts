import { Context } from 'telegraf';
export interface SessionData {
    state: string;
    liveMsgId?: number;
    selectedSlot?: string;
    contact?: string;
    request?: string;
    tempData?: Record<string, any>;
}
export interface UserSession {
    userId: number;
    session: SessionData;
    lastActivity: number;
}
export declare function getSession(ctx: Context): SessionData;
export declare function updateSession(ctx: Context, updates: Partial<SessionData>): void;
export declare function clearSession(ctx: Context): void;
//# sourceMappingURL=session.d.ts.map