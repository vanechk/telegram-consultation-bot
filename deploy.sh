#!/bin/bash

# Скрипт деплоя Telegram бота на сервер Beget

SERVER="root@5.35.93.124"
PROJECT_DIR="/root/telegram-bot"
REPO_URL="https://github.com/your-username/telegram-bot.git"  # Замените на ваш репозиторий

echo "🚀 Начинаем деплой Telegram бота..."

# 1. Подключаемся к серверу и создаем директорию проекта
echo "📁 Создаем директорию проекта..."
ssh $SERVER "mkdir -p $PROJECT_DIR"

# 2. Копируем файлы проекта на сервер
echo "📤 Копируем файлы проекта..."
rsync -avz --exclude 'node_modules' --exclude '.git' --exclude 'dist' ./ $SERVER:$PROJECT_DIR/

# 3. Подключаемся к серверу и настраиваем проект
echo "⚙️ Настраиваем проект на сервере..."
ssh $SERVER << 'EOF'
cd /root/telegram-bot

# Устанавливаем Node.js если не установлен
if ! command -v node &> /dev/null; then
    echo "📦 Устанавливаем Node.js..."
    curl -fsSL https://deb.nodesource.com/setup_18.x | sudo -E bash -
    apt-get install -y nodejs
fi

# Устанавливаем зависимости
echo "📦 Устанавливаем зависимости..."
npm install

# Собираем проект
echo "🔨 Собираем проект..."
npm run build

# Создаем .env файл если не существует
if [ ! -f .env ]; then
    echo "📝 Создаем .env файл..."
    cat > .env << 'ENVEOF'
BOT_TOKEN=
ADMIN_ID=0
LOG_CHAT_ID=0
TIMEZONE=Europe/Moscow
LOCALE=ru-RU
CURRENCY=RUB
ENVEOF
    echo "⚠️ Не забудьте заполнить .env файл с вашими данными!"
fi

# Создаем systemd сервис
echo "🔧 Создаем systemd сервис..."
cat > /etc/systemd/system/telegram-bot.service << 'SERVICEEOF'
[Unit]
Description=Telegram Consultation Bot
After=network.target

[Service]
Type=simple
User=root
WorkingDirectory=/root/telegram-bot
ExecStart=/usr/bin/node dist/core/index.js
Restart=always
RestartSec=10
Environment=NODE_ENV=production

[Install]
WantedBy=multi-user.target
SERVICEEOF

# Перезагружаем systemd и запускаем сервис
systemctl daemon-reload
systemctl enable telegram-bot
systemctl restart telegram-bot

echo "✅ Деплой завершен!"
echo "📊 Статус сервиса:"
systemctl status telegram-bot --no-pager

echo "📝 Логи сервиса:"
journalctl -u telegram-bot -f --no-pager
EOF

echo "🎉 Деплой завершен успешно!"
echo "📋 Для управления сервисом используйте:"
echo "   systemctl status telegram-bot"
echo "   systemctl restart telegram-bot"
echo "   journalctl -u telegram-bot -f"
