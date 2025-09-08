#!/bin/bash

echo "🚀 Быстрый деплой через PM2..."

# Копируем файлы на сервер
echo "📤 Копируем файлы..."
rsync -avz --exclude 'node_modules' --exclude '.git' --exclude 'dist' ./ root@5.35.93.124:/root/telegram-bot/

# Выполняем команды на сервере
echo "⚙️ Настраиваем на сервере..."
ssh root@5.35.93.124 << 'EOF'
cd /root/telegram-bot

# Устанавливаем зависимости и собираем
npm install
npm run build

# Устанавливаем PM2 если не установлен
if ! command -v pm2 &> /dev/null; then
    npm install -g pm2
fi

# Создаем директорию для логов
mkdir -p logs

# Останавливаем предыдущую версию
pm2 stop telegram-consultation-bot 2>/dev/null || echo "Бот не был запущен"

# Запускаем новую версию
pm2 start dist/core/index.js --name telegram-consultation-bot

# Сохраняем конфигурацию
pm2 save

echo "✅ Бот запущен!"
pm2 status
EOF

echo "🎉 Деплой завершен!"
