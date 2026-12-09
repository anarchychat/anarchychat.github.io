#!/bin/bash

MYSQL_DRAW_PASSWORD_FILE=$(cat /run/secrets/draw-password)
MYSQL_CHAT_PASSWORD_FILE=$(cat /run/secrets/chat-password)

cat > /docker-entrypoint-initdb.d/init.sql << EOF
  CREATE DATABASE IF NOT EXISTS drawing;
  CREATE DATABASE IF NOT EXISTS chatting;
  CREATE USER IF NOT EXISTS 'drawing'@'%' IDENTIFIED WITH mysql_native_password BY '$MYSQL_DRAW_PASSWORD_FILE';
  CREATE USER IF NOT EXISTS 'chatting'@'%' IDENTIFIED WITH mysql_native_password BY '$MYSQL_CHAT_PASSWORD_FILE';
  GRANT ALL PRIVILEGES ON drawing.* TO 'drawing'@'%';
  GRANT ALL PRIVILEGES ON chatting.* TO 'chatting'@'%';
  GRANT ALL PRIVILEGES ON drawing.* TO 'drawing';
  GRANT ALL PRIVILEGES ON chatting.* TO 'chatting';
  FLUSH PRIVILEGES;
EOF
