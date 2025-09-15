#!/bin/bash

echo "=== 全面对比9月8日备份和当前版本的所有差异 ==="
echo ""

BACKUP_DIR="/c/puke20250908"
CURRENT_DIR="/c/Puke2"
CHANGES_FOUND=0

# 前端文件对比
echo "📁 检查前端文件差异..."
echo "========================="

find $CURRENT_DIR/card-game-frontend/src -type f \( -name "*.ts" -o -name "*.tsx" -o -name "*.js" -o -name "*.jsx" \) | while read current_file; do
    relative_path=${current_file#$CURRENT_DIR/}
    backup_file="$BACKUP_DIR/$relative_path"
    
    if [ -f "$backup_file" ]; then
        if ! diff -q "$backup_file" "$current_file" > /dev/null 2>&1; then
            echo "✏️ 修改: $relative_path"
            echo "  差异行数: $(diff "$backup_file" "$current_file" 2>/dev/null | grep -c "^[<>]")"
            CHANGES_FOUND=$((CHANGES_FOUND + 1))
        fi
    else
        echo "➕ 新增: $relative_path"
        CHANGES_FOUND=$((CHANGES_FOUND + 1))
    fi
done

echo ""
echo "📁 检查后端文件差异..."
echo "========================="

find $CURRENT_DIR/card-game-backend/src -type f \( -name "*.ts" -o -name "*.js" \) | while read current_file; do
    relative_path=${current_file#$CURRENT_DIR/}
    backup_file="$BACKUP_DIR/$relative_path"
    
    if [ -f "$backup_file" ]; then
        if ! diff -q "$backup_file" "$current_file" > /dev/null 2>&1; then
            echo "✏️ 修改: $relative_path"
            echo "  差异行数: $(diff "$backup_file" "$current_file" 2>/dev/null | grep -c "^[<>]")"
            CHANGES_FOUND=$((CHANGES_FOUND + 1))
        fi
    else
        echo "➕ 新增: $relative_path"
        CHANGES_FOUND=$((CHANGES_FOUND + 1))
    fi
done

echo ""
echo "📁 检查配置文件差异..."
echo "========================="

for config_file in package.json tsconfig.json next.config.js .env.local; do
    current_frontend="$CURRENT_DIR/card-game-frontend/$config_file"
    backup_frontend="$BACKUP_DIR/card-game-frontend/$config_file"
    
    if [ -f "$current_frontend" ] && [ -f "$backup_frontend" ]; then
        if ! diff -q "$backup_frontend" "$current_frontend" > /dev/null 2>&1; then
            echo "✏️ 修改: card-game-frontend/$config_file"
            CHANGES_FOUND=$((CHANGES_FOUND + 1))
        fi
    fi
    
    current_backend="$CURRENT_DIR/card-game-backend/$config_file"
    backup_backend="$BACKUP_DIR/card-game-backend/$config_file"
    
    if [ -f "$current_backend" ] && [ -f "$backup_backend" ]; then
        if ! diff -q "$backup_backend" "$current_backend" > /dev/null 2>&1; then
            echo "✏️ 修改: card-game-backend/$config_file"
            CHANGES_FOUND=$((CHANGES_FOUND + 1))
        fi
    fi
done

echo ""
echo "==================================="
echo "📊 总结: 发现 $CHANGES_FOUND 个文件有差异"
echo "==================================="