-- MySQL dump 10.13  Distrib 9.4.0, for Win64 (x86_64)
--
-- Host: localhost    Database: card
-- ------------------------------------------------------
-- Server version	9.4.0

/*!40101 SET @OLD_CHARACTER_SET_CLIENT=@@CHARACTER_SET_CLIENT */;
/*!40101 SET @OLD_CHARACTER_SET_RESULTS=@@CHARACTER_SET_RESULTS */;
/*!40101 SET @OLD_COLLATION_CONNECTION=@@COLLATION_CONNECTION */;
/*!50503 SET NAMES utf8mb4 */;
/*!40103 SET @OLD_TIME_ZONE=@@TIME_ZONE */;
/*!40103 SET TIME_ZONE='+00:00' */;
/*!40014 SET @OLD_UNIQUE_CHECKS=@@UNIQUE_CHECKS, UNIQUE_CHECKS=0 */;
/*!40014 SET @OLD_FOREIGN_KEY_CHECKS=@@FOREIGN_KEY_CHECKS, FOREIGN_KEY_CHECKS=0 */;
/*!40101 SET @OLD_SQL_MODE=@@SQL_MODE, SQL_MODE='NO_AUTO_VALUE_ON_ZERO' */;
/*!40111 SET @OLD_SQL_NOTES=@@SQL_NOTES, SQL_NOTES=0 */;

--
-- Table structure for table `game_records`
--

DROP TABLE IF EXISTS `game_records`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `game_records` (
  `id` int NOT NULL AUTO_INCREMENT,
  `room_id` int NOT NULL,
  `winner_id` int DEFAULT NULL COMMENT '获胜者ID',
  `game_mode` enum('beginner','classic','expert') COLLATE utf8mb4_unicode_ci NOT NULL,
  `total_rounds` int DEFAULT '0' COMMENT '总回合数',
  `duration_seconds` int DEFAULT '0' COMMENT '游戏时长(秒)',
  `game_data` text COLLATE utf8mb4_unicode_ci COMMENT '游戏详细数据 (JSON string)',
  `started_at` timestamp NULL DEFAULT CURRENT_TIMESTAMP,
  `finished_at` timestamp NULL DEFAULT NULL,
  PRIMARY KEY (`id`),
  KEY `idx_game_winner` (`winner_id`),
  KEY `idx_game_finished_at` (`finished_at` DESC)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `game_records`
--

LOCK TABLES `game_records` WRITE;
/*!40000 ALTER TABLE `game_records` DISABLE KEYS */;
/*!40000 ALTER TABLE `game_records` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `game_rooms`
--

DROP TABLE IF EXISTS `game_rooms`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `game_rooms` (
  `id` int NOT NULL AUTO_INCREMENT,
  `room_code` varchar(20) COLLATE utf8mb4_unicode_ci NOT NULL COMMENT '房间代码',
  `game_mode` enum('beginner','classic','expert') COLLATE utf8mb4_unicode_ci NOT NULL COMMENT '游戏模式',
  `max_players` int DEFAULT '4' COMMENT '最大玩家数',
  `current_players` int DEFAULT '0' COMMENT '当前玩家数',
  `status` enum('waiting','playing','finished') COLLATE utf8mb4_unicode_ci DEFAULT 'waiting' COMMENT '房间状态',
  `creator_id` int DEFAULT NULL COMMENT '创建者ID',
  `created_at` timestamp NULL DEFAULT CURRENT_TIMESTAMP,
  `updated_at` timestamp NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  UNIQUE KEY `room_code` (`room_code`),
  KEY `idx_room_status` (`status`),
  KEY `idx_room_code` (`room_code`)
) ENGINE=InnoDB AUTO_INCREMENT=45 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `game_rooms`
--

LOCK TABLES `game_rooms` WRITE;
/*!40000 ALTER TABLE `game_rooms` DISABLE KEYS */;
INSERT INTO `game_rooms` VALUES (1,'KMNDIY','classic',4,1,'waiting',4882,'2025-08-26 08:18:54','2025-08-26 08:18:54'),(2,'1TKC73','classic',4,1,'waiting',4882,'2025-08-26 08:18:54','2025-08-26 08:18:54'),(3,'Q23LOE','classic',4,1,'waiting',4882,'2025-08-26 08:18:54','2025-08-26 08:18:54'),(4,'2CTRIT','classic',4,1,'finished',4882,'2025-08-26 08:18:54','2025-08-26 08:19:18'),(5,'1D28FV','beginner',4,1,'waiting',4882,'2025-08-26 08:19:24','2025-08-26 08:19:24'),(6,'AWP1A3','beginner',4,1,'waiting',4882,'2025-08-26 08:19:24','2025-08-26 08:19:24'),(7,'8RBOTB','beginner',4,1,'waiting',4882,'2025-08-26 08:19:24','2025-08-26 08:19:24'),(8,'3XLQGT','beginner',4,1,'finished',4882,'2025-08-26 08:19:24','2025-08-26 08:19:29'),(9,'GV9VOO','classic',4,1,'waiting',2692,'2025-08-26 09:32:38','2025-08-26 09:32:38'),(10,'NPZJYE','classic',4,1,'waiting',2692,'2025-08-26 09:32:38','2025-08-26 09:32:38'),(11,'IEOTCF','classic',4,1,'waiting',2692,'2025-08-26 09:32:38','2025-08-26 09:32:38'),(12,'NT5O17','classic',4,1,'finished',2692,'2025-08-26 09:32:38','2025-08-26 09:34:09'),(13,'YOF972','classic',4,1,'waiting',2677,'2025-08-26 09:51:50','2025-08-26 09:51:50'),(14,'YLT1T7','classic',4,1,'waiting',2677,'2025-08-26 09:51:50','2025-08-26 09:51:50'),(15,'9TQXQK','classic',4,1,'waiting',2677,'2025-08-26 09:51:50','2025-08-26 09:51:50'),(16,'690Y92','classic',4,1,'waiting',2677,'2025-08-26 09:51:50','2025-08-26 09:51:50'),(17,'H9PZ82','classic',4,1,'waiting',2677,'2025-08-26 09:52:11','2025-08-26 09:52:11'),(18,'6B2DQH','classic',4,1,'waiting',2677,'2025-08-26 09:52:11','2025-08-26 09:52:11'),(19,'8TRLYY','classic',4,1,'waiting',2677,'2025-08-26 09:52:11','2025-08-26 09:52:11'),(20,'WAA1XH','classic',4,1,'playing',2677,'2025-08-26 09:52:11','2025-08-26 09:52:16'),(21,'FTBVMS','classic',4,1,'waiting',3846,'2025-08-26 10:00:33','2025-08-26 10:00:33'),(22,'1SM6WZ','classic',4,1,'waiting',3846,'2025-08-26 10:00:33','2025-08-26 10:00:33'),(23,'K0HNJU','classic',4,1,'waiting',3846,'2025-08-26 10:00:33','2025-08-26 10:00:33'),(24,'4UJX2P','classic',4,1,'playing',3846,'2025-08-26 10:00:33','2025-08-26 10:00:49'),(25,'1QI4YJ','classic',4,1,'waiting',6637,'2025-08-26 10:08:14','2025-08-26 10:08:14'),(26,'Z7IJ1A','classic',4,1,'waiting',6637,'2025-08-26 10:08:14','2025-08-26 10:08:14'),(27,'B5PMC6','classic',4,1,'waiting',6637,'2025-08-26 10:08:14','2025-08-26 10:08:14'),(28,'9UIVT3','classic',4,1,'finished',6637,'2025-08-26 10:08:14','2025-08-26 10:09:42'),(29,'1KIWMB','beginner',4,1,'waiting',8629,'2025-08-26 10:08:55','2025-08-26 10:08:55'),(30,'QRW4NG','beginner',4,1,'waiting',8629,'2025-08-26 10:08:55','2025-08-26 10:08:55'),(31,'X5V9ZH','beginner',4,1,'waiting',8629,'2025-08-26 10:08:55','2025-08-26 10:08:55'),(32,'9T82XI','beginner',4,1,'playing',8629,'2025-08-26 10:08:55','2025-08-26 10:08:57'),(33,'WUNKL5','classic',4,1,'waiting',3611,'2025-08-26 10:13:39','2025-08-26 10:13:39'),(34,'IQ1ERH','classic',4,1,'waiting',3611,'2025-08-26 10:13:39','2025-08-26 10:13:39'),(35,'LP0AEX','classic',4,1,'waiting',3611,'2025-08-26 10:13:39','2025-08-26 10:13:39'),(36,'AK93W4','classic',4,1,'finished',3611,'2025-08-26 10:13:39','2025-08-26 10:15:46'),(37,'ITUSO6','classic',4,1,'waiting',9403,'2025-08-26 10:36:21','2025-08-26 10:36:21'),(38,'Q0BGW0','classic',4,1,'waiting',9403,'2025-08-26 10:36:21','2025-08-26 10:36:21'),(39,'SKTNNI','classic',4,1,'waiting',9403,'2025-08-26 10:36:21','2025-08-26 10:36:21'),(40,'E65CIL','classic',4,1,'finished',9403,'2025-08-26 10:36:21','2025-08-26 10:40:31'),(41,'7OO2FU','classic',4,1,'waiting',3842,'2025-08-26 10:43:11','2025-08-26 10:43:11'),(42,'9WBDGM','classic',4,1,'waiting',3842,'2025-08-26 10:43:11','2025-08-26 10:43:11'),(43,'K6AGFT','classic',4,1,'waiting',3842,'2025-08-26 10:43:11','2025-08-26 10:43:11'),(44,'JCDQYZ','classic',4,1,'finished',3842,'2025-08-26 10:43:11','2025-08-26 10:46:09');
/*!40000 ALTER TABLE `game_rooms` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `room_players`
--

DROP TABLE IF EXISTS `room_players`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `room_players` (
  `id` int NOT NULL AUTO_INCREMENT,
  `room_id` int NOT NULL,
  `user_id` int NOT NULL,
  `player_order` int DEFAULT NULL COMMENT '玩家顺序',
  `is_ready` tinyint(1) DEFAULT '0' COMMENT '是否准备',
  `current_score` int DEFAULT '0' COMMENT '当前得分',
  `joined_at` timestamp NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  UNIQUE KEY `unique_room_user` (`room_id`,`user_id`),
  KEY `idx_room_player_order` (`room_id`,`player_order`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `room_players`
--

LOCK TABLES `room_players` WRITE;
/*!40000 ALTER TABLE `room_players` DISABLE KEYS */;
/*!40000 ALTER TABLE `room_players` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `round_records`
--

DROP TABLE IF EXISTS `round_records`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `round_records` (
  `id` int NOT NULL AUTO_INCREMENT,
  `game_id` int NOT NULL,
  `round_number` int NOT NULL COMMENT '回合数',
  `player_id` int NOT NULL COMMENT '当前回合玩家',
  `tool_cards` text COLLATE utf8mb4_unicode_ci COMMENT '使用的工具牌 (JSON string)',
  `target_card_id` int DEFAULT NULL COMMENT '获得的目标牌',
  `calculation` text COLLATE utf8mb4_unicode_ci COMMENT '计算过程 (JSON string)',
  `is_correct` tinyint(1) DEFAULT NULL COMMENT '是否计算正确',
  `time_used` int DEFAULT NULL COMMENT '使用时间(秒)',
  `created_at` timestamp NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  KEY `idx_round_game_round` (`game_id`,`round_number`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `round_records`
--

LOCK TABLES `round_records` WRITE;
/*!40000 ALTER TABLE `round_records` DISABLE KEYS */;
/*!40000 ALTER TABLE `round_records` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `target_cards`
--

DROP TABLE IF EXISTS `target_cards`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `target_cards` (
  `id` int NOT NULL AUTO_INCREMENT,
  `value` int NOT NULL COMMENT '目标数值',
  `image_path` varchar(255) COLLATE utf8mb4_unicode_ci NOT NULL COMMENT '卡牌图片路径',
  `created_at` timestamp NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  KEY `idx_target_value` (`value`)
) ENGINE=InnoDB AUTO_INCREMENT=4 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `target_cards`
--

LOCK TABLES `target_cards` WRITE;
/*!40000 ALTER TABLE `target_cards` DISABLE KEYS */;
INSERT INTO `target_cards` VALUES (1,10,'t10.png','2025-08-26 03:45:43'),(2,12,'t12.png','2025-08-26 03:45:43'),(3,15,'t15.png','2025-08-26 03:45:43');
/*!40000 ALTER TABLE `target_cards` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `tool_cards`
--

DROP TABLE IF EXISTS `tool_cards`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `tool_cards` (
  `id` int NOT NULL AUTO_INCREMENT,
  `value` int NOT NULL COMMENT '卡牌点数，王牌为0',
  `color` enum('red','blue','black') COLLATE utf8mb4_unicode_ci NOT NULL COMMENT '卡牌颜色',
  `is_king` tinyint(1) DEFAULT '0' COMMENT '是否为王牌',
  `image_path` varchar(255) COLLATE utf8mb4_unicode_ci NOT NULL COMMENT '卡牌图片路径',
  `created_at` timestamp NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  KEY `idx_tool_color_value` (`color`,`value`)
) ENGINE=InnoDB AUTO_INCREMENT=4 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `tool_cards`
--

LOCK TABLES `tool_cards` WRITE;
/*!40000 ALTER TABLE `tool_cards` DISABLE KEYS */;
INSERT INTO `tool_cards` VALUES (1,2,'red',0,'h2.png','2025-08-26 03:45:31'),(2,3,'red',0,'h3.png','2025-08-26 03:45:31'),(3,4,'red',0,'h4.png','2025-08-26 03:45:31');
/*!40000 ALTER TABLE `tool_cards` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `users`
--

DROP TABLE IF EXISTS `users`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `users` (
  `id` int NOT NULL AUTO_INCREMENT,
  `username` varchar(100) COLLATE utf8mb4_unicode_ci NOT NULL COMMENT '用户名',
  `nickname` varchar(100) COLLATE utf8mb4_unicode_ci DEFAULT NULL COMMENT '昵称',
  `total_games` int DEFAULT '0' COMMENT '总游戏局数',
  `wins` int DEFAULT '0' COMMENT '胜利局数',
  `score` int DEFAULT '0' COMMENT '总积分',
  `level` int DEFAULT '1' COMMENT '等级',
  `created_at` timestamp NULL DEFAULT CURRENT_TIMESTAMP,
  `updated_at` timestamp NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  UNIQUE KEY `username` (`username`),
  KEY `idx_user_score` (`score` DESC),
  KEY `idx_user_username` (`username`)
) ENGINE=InnoDB AUTO_INCREMENT=7 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `users`
--

LOCK TABLES `users` WRITE;
/*!40000 ALTER TABLE `users` DISABLE KEYS */;
INSERT INTO `users` VALUES (1,'Player1','Player1',0,0,0,1,'2025-08-26 03:50:00','2025-08-26 03:50:00');
/*!40000 ALTER TABLE `users` ENABLE KEYS */;
UNLOCK TABLES;
/*!40103 SET TIME_ZONE=@OLD_TIME_ZONE */;

/*!40101 SET SQL_MODE=@OLD_SQL_MODE */;
/*!40014 SET FOREIGN_KEY_CHECKS=@OLD_FOREIGN_KEY_CHECKS */;
/*!40014 SET UNIQUE_CHECKS=@OLD_UNIQUE_CHECKS */;
/*!40101 SET CHARACTER_SET_CLIENT=@OLD_CHARACTER_SET_CLIENT */;
/*!40101 SET CHARACTER_SET_RESULTS=@OLD_CHARACTER_SET_RESULTS */;
/*!40101 SET COLLATION_CONNECTION=@OLD_COLLATION_CONNECTION */;
/*!40111 SET SQL_NOTES=@OLD_SQL_NOTES */;

-- Dump completed on 2025-08-26 21:01:28
