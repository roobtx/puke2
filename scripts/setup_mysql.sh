#!/bin/bash

echo "Setting up MySQL database and user..."

# Create database and user
sudo mysql -e "CREATE DATABASE IF NOT EXISTS card CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;"
sudo mysql -e "CREATE USER IF NOT EXISTS 'card'@'localhost' IDENTIFIED BY 'card123';"
sudo mysql -e "GRANT ALL PRIVILEGES ON card.* TO 'card'@'localhost';"
sudo mysql -e "FLUSH PRIVILEGES;"

# Test connection
echo "Testing database connection..."
mysql -ucard -pcard123 -e "SELECT 'Database connection successful!' as Result;" card

echo "MySQL setup complete!"