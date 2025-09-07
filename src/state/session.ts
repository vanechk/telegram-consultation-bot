import { Context } from 'telegraf';
import { readJsonFile, writeJsonFile } from '../utils/files.js';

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

const sessionsFile = 'sessions.json';

export function getSession(ctx: Context): SessionData {
  const userId = ctx.from?.id;
  if (!userId) {
    return { state: 'main' };
  }

  const sessions = readJsonFile<UserSession[]>(sessionsFile);
  const userSession = sessions.find(s => s.userId === userId);
  
  if (!userSession) {
    const newSession: UserSession = {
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

export function updateSession(ctx: Context, updates: Partial<SessionData>): void {
  const userId = ctx.from?.id;
  if (!userId) return;

  const sessions = readJsonFile<UserSession[]>(sessionsFile);
  const userSession = sessions.find(s => s.userId === userId);
  
  if (userSession) {
    userSession.session = { ...userSession.session, ...updates };
    userSession.lastActivity = Date.now();
  } else {
    sessions.push({
      userId,
      session: { state: 'main', ...updates },
      lastActivity: Date.now(),
    });
  }
  
  writeJsonFile(sessionsFile, sessions);
}

export function clearSession(ctx: Context): void {
  const userId = ctx.from?.id;
  if (!userId) return;

  const sessions = readJsonFile<UserSession[]>(sessionsFile);
  const userSession = sessions.find(s => s.userId === userId);
  
  if (userSession) {
    userSession.session = { state: 'main' };
    userSession.lastActivity = Date.now();
    writeJsonFile(sessionsFile, sessions);
  }
}
