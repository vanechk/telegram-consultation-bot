# Инструкция по деплою Telegram бота через PM2

## 1. Подключение к серверу
```bash
ssh root@5.35.93.124
```

## 2. Переход в директорию проекта
```bash
cd /root/telegram-bot
```

## 3. Установка зависимостей и сборка
```bash
npm install
npm run build
```

## 4. Установка PM2 (если не установлен)
```bash
npm install -g pm2
```

## 5. Создание .env файла
```bash
cat > .env << 'EOF'
BOT_TOKEN=ваш_токен_бота
ADMIN_ID=ваш_telegram_id
LOG_CHAT_ID=ваш_chat_id_для_логов
TIMEZONE=Europe/Moscow
LOCALE=ru-RU
CURRENCY=RUB
EOF
```

## 6. Создание директории для логов
```bash
mkdir -p logs
```

## 7. Остановка предыдущей версии (если запущена)
```bash
pm2 stop telegram-consultation-bot
```

## 8. Запуск новой версии
```bash
pm2 start dist/core/index.js --name telegram-consultation-bot
```

## 9. Сохранение конфигурации PM2
```bash
pm2 save
pm2 startup
```

## 10. Проверка статуса
```bash
pm2 status
pm2 logs telegram-consultation-bot
```

## Полезные команды PM2:
- `pm2 status` - статус всех процессов
- `pm2 logs telegram-consultation-bot` - логи бота
- `pm2 restart telegram-consultation-bot` - перезапуск
- `pm2 stop telegram-consultation-bot` - остановка
- `pm2 delete telegram-consultation-bot` - удаление из PM2
