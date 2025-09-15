#!/usr/bin/env python3
# -*- coding: utf-8 -*-

import re

def convert_sqlite_to_mysql(sqlite_file, mysql_file):
    """转换SQLite SQL到MySQL格式"""
    
    with open(sqlite_file, 'r', encoding='utf-8') as f:
        sqlite_sql = f.read()
    
    # 转换规则
    mysql_sql = sqlite_sql
    
    # 1. 移除SQLite特有语句
    mysql_sql = re.sub(r'PRAGMA.*?;', '', mysql_sql)
    mysql_sql = re.sub(r'BEGIN TRANSACTION;', 'START TRANSACTION;', mysql_sql)
    mysql_sql = re.sub(r'DELETE FROM sqlite_sequence.*?;', '', mysql_sql)
    
    # 2. 替换数据类型
    mysql_sql = re.sub(r'INTEGER PRIMARY KEY AUTOINCREMENT', 'INT PRIMARY KEY AUTO_INCREMENT', mysql_sql)
    mysql_sql = re.sub(r'AUTOINCREMENT', 'AUTO_INCREMENT', mysql_sql)
    mysql_sql = re.sub(r'DATETIME DEFAULT CURRENT_TIMESTAMP', 'DATETIME DEFAULT CURRENT_TIMESTAMP', mysql_sql)
    mysql_sql = re.sub(r'BOOLEAN DEFAULT 0', 'BOOLEAN DEFAULT FALSE', mysql_sql)
    mysql_sql = re.sub(r'BOOLEAN DEFAULT 1', 'BOOLEAN DEFAULT TRUE', mysql_sql)
    
    # 3. 修复布尔值
    mysql_sql = re.sub(r"VALUES\((\d+),(\d+),'(\w+)',0,", r"VALUES(\1,\2,'\3',FALSE,", mysql_sql)
    mysql_sql = re.sub(r"VALUES\((\d+),(\d+),'(\w+)',1,", r"VALUES(\1,\2,'\3',TRUE,", mysql_sql)
    
    # 4. 处理IF NOT EXISTS
    mysql_sql = re.sub(r'CREATE TABLE (\w+)', r'CREATE TABLE IF NOT EXISTS \1', mysql_sql)
    mysql_sql = re.sub(r'CREATE INDEX', 'CREATE INDEX IF NOT EXISTS', mysql_sql)
    
    # 5. 处理CHECK约束（MySQL 8.0+支持，低版本需要转换为触发器）
    # 保留CHECK约束，因为MySQL 8.0支持
    
    # 6. 修复sqlite_sequence表
    mysql_sql = re.sub(r"INSERT INTO sqlite_sequence.*?;", "", mysql_sql)
    
    # 7. 添加MySQL特有设置
    mysql_header = """-- MySQL数据库导入脚本
-- 生成自SQLite数据库
-- 编码: UTF-8

SET NAMES utf8mb4;
SET CHARACTER SET utf8mb4;
SET collation_connection = 'utf8mb4_unicode_ci';
SET FOREIGN_KEY_CHECKS=0;

-- 删除现有表（可选）
DROP TABLE IF EXISTS round_records;
DROP TABLE IF EXISTS game_records;
DROP TABLE IF EXISTS room_players;
DROP TABLE IF EXISTS game_rooms;
DROP TABLE IF EXISTS users;
DROP TABLE IF EXISTS target_cards;
DROP TABLE IF EXISTS tool_cards;

"""
    
    mysql_footer = """

SET FOREIGN_KEY_CHECKS=1;
"""
    
    # 组合最终SQL
    mysql_sql = mysql_header + mysql_sql + mysql_footer
    
    # 写入文件
    with open(mysql_file, 'w', encoding='utf-8') as f:
        f.write(mysql_sql)
    
    print(f"Conversion completed: {sqlite_file} -> {mysql_file}")
    return mysql_file

if __name__ == "__main__":
    sqlite_file = "sqlite_export.sql"
    mysql_file = "mysql_import.sql"
    
    convert_sqlite_to_mysql(sqlite_file, mysql_file)