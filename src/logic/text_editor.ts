import { readJsonFile, writeJsonFile } from '../utils/files.js';

export function getTextsList(): string {
  const messages = readJsonFile<any>('messages.json');
  const textKeys = [
    'welcome_text',
    'about_text', 
    'next_steps_text',
    'reminderOneHour',
    'reminderSoon',
    'cancelAsk',
    'cancelDone'
  ];
  
  let html = '<b>📝 Редактор текстов</b>\n\n';
  
  textKeys.forEach(key => {
    const value = messages[key] || '';
    const preview = value.length > 50 ? value.substring(0, 50) + '...' : value;
    html += `<b>${key}:</b>\n${preview}\n\n`;
  });
  
  return html;
}

export function getTextPreview(key: string): string {
  const messages = readJsonFile<any>('messages.json');
  const value = messages[key] || '';
  
  let html = `<b>📝 ${key}</b>\n\n`;
  html += `<b>Текущий текст:</b>\n${value}`;
  
  return html;
}

export function getTextPreviewSave(key: string, original: string, draft: string): string {
  let html = `<b>📝 ${key}</b>\n\n`;
  html += `<b>До:</b>\n${original}\n\n`;
  html += `<b>После:</b>\n${draft}`;
  
  return html;
}

export function saveText(key: string, value: string): boolean {
  try {
    const messages = readJsonFile<any>('messages.json');
    messages[key] = value;
    writeJsonFile('messages.json', messages);
    return true;
  } catch {
    return false;
  }
}

export function getTextValue(key: string): string {
  const messages = readJsonFile<any>('messages.json');
  return messages[key] || '';
}

export function getMessages(): any {
  return readJsonFile<any>('messages.json');
}
