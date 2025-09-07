import { Context } from 'telegraf';
import { readJsonFile, writeJsonFile } from '../utils/files.js';
const sessionsFile = 'sessions.json';
export function getSession(ctx) {
    const userId = ctx.from?.id;
    if (!userId) {
        return { state: 'main' };
    }
    const sessions = readJsonFile(sessionsFile);
    const userSession = sessions.find(s => s.userId === userId);
    if (!userSession) {
        const newSession = {
            userId,
            session: { state: 'main' },
            lastActivity: Date.now(),
        };
        sessions.push(newSession);
        writeJsonFile(sessionsFile, sessions);
        return newSession.session;
    }
    // Обновляем время последней активности
    userSession.lastActivity = Date.now();
    writeJsonFile(sessionsFile, sessions);
    return userSession.session;
}
export function updateSession(ctx, updates) {
    const userId = ctx.from?.id;
    if (!userId)
        return;
    const sessions = readJsonFile(sessionsFile);
    const userSession = sessions.find(s => s.userId === userId);
    if (userSession) {
        userSession.session = { ...userSession.session, ...updates };
        userSession.lastActivity = Date.now();
    }
    else {
        sessions.push({
            userId,
            session: { state: 'main', ...updates },
            lastActivity: Date.now(),
        });
    }
    writeJsonFile(sessionsFile, sessions);
}
export function clearSession(ctx) {
    const userId = ctx.from?.id;
    if (!userId)
        return;
    const sessions = readJsonFile(sessionsFile);
    const userSession = sessions.find(s => s.userId === userId);
    if (userSession) {
        userSession.session = { state: 'main' };
        userSession.lastActivity = Date.now();
        writeJsonFile(sessionsFile, sessions);
    }
}
//# sourceMappingURL=session.js.map