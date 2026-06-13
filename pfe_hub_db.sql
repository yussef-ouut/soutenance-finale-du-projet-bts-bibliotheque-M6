-- phpMyAdmin SQL Dump
-- version 5.2.3
-- https://www.phpmyadmin.net/
--
-- Host: 127.0.0.1:3306
-- Generation Time: Jun 11, 2026 at 02:12 PM
-- Server version: 8.4.7
-- PHP Version: 8.3.28

SET SQL_MODE = "NO_AUTO_VALUE_ON_ZERO";
START TRANSACTION;
SET time_zone = "+00:00";


/*!40101 SET @OLD_CHARACTER_SET_CLIENT=@@CHARACTER_SET_CLIENT */;
/*!40101 SET @OLD_CHARACTER_SET_RESULTS=@@CHARACTER_SET_RESULTS */;
/*!40101 SET @OLD_COLLATION_CONNECTION=@@COLLATION_CONNECTION */;
/*!40101 SET NAMES utf8mb4 */;

--
-- Database: `pfe_hub_db`
--

-- --------------------------------------------------------

--
-- Table structure for table `messages`
--

DROP TABLE IF EXISTS `messages`;
CREATE TABLE IF NOT EXISTS `messages` (
  `id` int NOT NULL AUTO_INCREMENT,
  `id_expediteur` int NOT NULL,
  `id_destinataire` int NOT NULL,
  `sujet` varchar(255) COLLATE utf8mb4_unicode_ci NOT NULL,
  `contenu` text COLLATE utf8mb4_unicode_ci NOT NULL,
  `type_message` enum('projet','stage','general','rapport') COLLATE utf8mb4_unicode_ci DEFAULT 'general',
  `id_projet` int DEFAULT NULL,
  `id_stage` int DEFAULT NULL,
  `lu` tinyint(1) DEFAULT '0',
  `date_envoi` timestamp NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  KEY `id_projet` (`id_projet`),
  KEY `id_stage` (`id_stage`),
  KEY `idx_messages_expediteur` (`id_expediteur`),
  KEY `idx_messages_destinataire` (`id_destinataire`),
  KEY `idx_messages_lu` (`lu`),
  KEY `idx_messages_date` (`date_envoi`)
) ENGINE=MyISAM DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- --------------------------------------------------------

--
-- Table structure for table `notifications`
--

DROP TABLE IF EXISTS `notifications`;
CREATE TABLE IF NOT EXISTS `notifications` (
  `id` int NOT NULL AUTO_INCREMENT,
  `id_user` int NOT NULL,
  `message` text COLLATE utf8mb4_unicode_ci NOT NULL,
  `type` enum('info','success','warning','error') COLLATE utf8mb4_unicode_ci DEFAULT 'info',
  `read_at` timestamp NULL DEFAULT NULL,
  `created_at` timestamp NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  KEY `idx_notifications_user` (`id_user`),
  KEY `idx_notifications_read` (`read_at`)
) ENGINE=MyISAM DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- --------------------------------------------------------

--
-- Table structure for table `projets`
--

DROP TABLE IF EXISTS `projets`;
CREATE TABLE IF NOT EXISTS `projets` (
  `id` int NOT NULL AUTO_INCREMENT,
  `titre` varchar(255) COLLATE utf8mb4_unicode_ci NOT NULL,
  `description` text COLLATE utf8mb4_unicode_ci,
  `filiere` varchar(100) COLLATE utf8mb4_unicode_ci DEFAULT NULL,
  `annee` year DEFAULT NULL,
  `etat` enum('en_attente','valide','refuse','en_cours','termine') COLLATE utf8mb4_unicode_ci DEFAULT 'en_attente',
  `visibilite` enum('public','prive') COLLATE utf8mb4_unicode_ci DEFAULT 'prive',
  `id_etudiant` int NOT NULL,
  `id_encadrant` int DEFAULT NULL,
  `created_at` timestamp NOT NULL DEFAULT CURRENT_TIMESTAMP,
  `image_url` varchar(255) COLLATE utf8mb4_unicode_ci DEFAULT NULL,
  PRIMARY KEY (`id`),
  KEY `id_etudiant` (`id_etudiant`),
  KEY `id_encadrant` (`id_encadrant`),
  KEY `idx_projets_visibilite` (`visibilite`)
) ENGINE=InnoDB AUTO_INCREMENT=58 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

--
-- Dumping data for table `projets`
--

INSERT INTO `projets` (`id`, `titre`, `description`, `filiere`, `annee`, `etat`, `visibilite`, `id_etudiant`, `id_encadrant`, `created_at`, `image_url`) VALUES
(43, 'Plateforme E-learning avec Intelligence Artificielle', 'Développement d\'une plateforme d\'apprentissage en ligne intégrant des recommandations personnalisées basées sur l\'IA. Technologies: React, Python, TensorFlow, PostgreSQL.', 'DWFS', '2024', 'valide', 'public', 1, NULL, '2026-02-16 20:38:22', 'gradient-purple'),
(44, 'Application Mobile de Gestion de Stock', 'Application mobile cross-platform pour la gestion des stocks en temps réel avec synchronisation cloud. Technologies: Flutter, Firebase, Node.js.', 'DWFS', '2024', 'valide', 'public', 1, NULL, '2026-02-16 20:38:22', 'gradient-blue'),
(45, 'Système de Reconnaissance Faciale', 'Implémentation d\'un système de reconnaissance faciale pour le contrôle d\'accès avec apprentissage profond. Technologies: Python, OpenCV, TensorFlow, AWS.', 'EII', '2023', 'valide', 'public', 1, NULL, '2026-02-16 20:38:22', 'gradient-green'),
(46, 'Marketplace B2B pour Artisans', 'Plateforme de mise en relation entre artisans marocains et acheteurs professionnels internationaux. Technologies: Next.js, Stripe, MongoDB, Tailwind.', 'CG', '2023', 'valide', 'public', 1, NULL, '2026-02-16 20:38:22', 'gradient-orange'),
(47, 'Système IoT pour Agriculture Intelligente', 'Solution IoT complète pour l\'irrigation automatisée et le monitoring des cultures agricoles. Technologies: Arduino, ESP32, MQTT, React Native.', 'EII', '2024', 'valide', 'public', 1, NULL, '2026-02-16 20:38:22', 'gradient-teal'),
(48, 'Chatbot Médical avec NLP', 'Assistant virtuel médical utilisant le traitement du langage naturel pour orienter les patients. Technologies: Python, NLTK, Rasa, Docker.', 'CG', '2024', 'valide', 'public', 1, NULL, '2026-02-16 20:38:22', 'gradient-pink'),
(49, 'serwerf', 'werfwerf', 'DWFS', '2026', 'refuse', 'prive', 1, NULL, '2026-02-25 23:25:37', NULL),
(50, 'fghjfghnnfghn', 'fghnfghnfghn', 'DWFS', '2026', 'refuse', 'prive', 1, NULL, '2026-03-02 22:16:32', NULL),
(55, 'Plateforme de réservation en ligne pour hôtels à Marrakech', 'Développement d&#039;une application web permettant aux touristes de réserver des chambres d&#039;hôtel en temps réel. Le système inclut un tableau de bord administrateur, un moteur de recherche par dates et un système de paiement simulé. Technologies: React, Node.js, MySQL, Tailwind CSS', 'DWFS', '2026', 'valide', 'public', 11, NULL, '2026-05-31 17:51:18', NULL),
(56, 'SITE DES TICKET DE TRAIN LA GARRE MARRAKECH', 'FACILITER LE VOYAGE ET LA PREPARATION', 'DWFS', '2026', 'en_attente', 'prive', 13, NULL, '2026-05-31 18:32:57', NULL),
(57, 'projet', 'projet', 'GMP', '2026', 'en_attente', 'prive', 15, NULL, '2026-05-31 19:37:06', NULL);

-- --------------------------------------------------------

--
-- Table structure for table `rapports`
--

DROP TABLE IF EXISTS `rapports`;
CREATE TABLE IF NOT EXISTS `rapports` (
  `id` int NOT NULL AUTO_INCREMENT,
  `titre` varchar(255) COLLATE utf8mb4_unicode_ci NOT NULL,
  `type` enum('projet','stage') COLLATE utf8mb4_unicode_ci NOT NULL,
  `date_depot` date DEFAULT NULL,
  `statut` enum('valide','non_valide','en_attente') COLLATE utf8mb4_unicode_ci DEFAULT 'en_attente',
  `id_projet` int DEFAULT NULL,
  `id_stage` int DEFAULT NULL,
  `id_etudiant` int NOT NULL,
  `chemin_fichier` varchar(255) COLLATE utf8mb4_unicode_ci DEFAULT NULL,
  `created_at` timestamp NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  KEY `id_projet` (`id_projet`),
  KEY `id_stage` (`id_stage`),
  KEY `id_etudiant` (`id_etudiant`),
  KEY `idx_rapports_statut` (`statut`)
) ENGINE=InnoDB AUTO_INCREMENT=3 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

--
-- Dumping data for table `rapports`
--

INSERT INTO `rapports` (`id`, `titre`, `type`, `date_depot`, `statut`, `id_projet`, `id_stage`, `id_etudiant`, `chemin_fichier`, `created_at`) VALUES
(2, 'General DAW instructions VP', 'stage', '2026-05-31', 'en_attente', NULL, 68, 15, '/uploads/reports/report_1780256338_General DAW instructions VP.pdf', '2026-05-31 19:38:58');

-- --------------------------------------------------------

--
-- Table structure for table `stages`
--

DROP TABLE IF EXISTS `stages`;
CREATE TABLE IF NOT EXISTS `stages` (
  `id` int NOT NULL AUTO_INCREMENT,
  `entreprise` varchar(255) COLLATE utf8mb4_unicode_ci NOT NULL,
  `ville` varchar(100) COLLATE utf8mb4_unicode_ci DEFAULT NULL,
  `duree` varchar(50) COLLATE utf8mb4_unicode_ci DEFAULT NULL,
  `annee` year DEFAULT NULL,
  `visibilite` enum('public','prive') COLLATE utf8mb4_unicode_ci DEFAULT 'prive',
  `id_etudiant` int NOT NULL,
  `id_encadrant` int DEFAULT NULL,
  `created_at` timestamp NOT NULL DEFAULT CURRENT_TIMESTAMP,
  `domaine` varchar(255) COLLATE utf8mb4_unicode_ci DEFAULT 'Informatique',
  `description` text COLLATE utf8mb4_unicode_ci,
  `etat` enum('attente','valide','refuse') COLLATE utf8mb4_unicode_ci DEFAULT 'attente',
  PRIMARY KEY (`id`),
  KEY `id_etudiant` (`id_etudiant`),
  KEY `id_encadrant` (`id_encadrant`),
  KEY `idx_stages_visibilite` (`visibilite`)
) ENGINE=InnoDB AUTO_INCREMENT=69 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

--
-- Dumping data for table `stages`
--

INSERT INTO `stages` (`id`, `entreprise`, `ville`, `duree`, `annee`, `visibilite`, `id_etudiant`, `id_encadrant`, `created_at`, `domaine`, `description`, `etat`) VALUES
(55, 'OCP Group', 'Casablanca', '6 mois', '2024', 'public', 1, NULL, '2026-02-16 20:38:22', 'DWFS', 'Participation à la digitalisation des processus RH. Développement d\'une application web pour la gestion des ressources humaines. Technologies: React, Node.js, PostgreSQL.', 'valide'),
(56, 'INWI', 'Rabat', '4 mois', '2024', 'public', 1, NULL, '2026-02-16 20:38:22', 'CG', 'Analyse des données clients pour améliorer la rétention. Création de tableaux de bord décisionnels. Technologies: Python, Power BI, SQL.', 'valide'),
(57, 'Attijariwafa Bank', 'Casablanca', '6 mois', '2023', 'public', 1, NULL, '2026-02-16 20:38:22', 'EII', 'Audit de sécurité et mise en place de solutions de protection des données bancaires sensibles. Technologies: Kali Linux, Wireshark, Python.', 'valide'),
(58, 'Renault Group', 'Tanger', '5 mois', '2024', 'public', 1, NULL, '2026-02-16 20:38:22', 'GMP', 'Optimisation des robots d\'assemblage et maintenance prédictive.', 'valide'),
(59, 'CGI', 'Fès', '6 mois', '2023', 'public', 1, NULL, '2026-02-16 20:38:22', 'DWFS', 'Mise en place de pipelines CI/CD et containerisation des applications critiques. Technologies: Docker, Kubernetes, Jenkins.', 'valide'),
(60, 'Capgemini', 'Marrakech', '6 mois', '2024', 'public', 1, NULL, '2026-02-16 20:38:22', 'DWFS', 'Développement de modèles de machine learning pour la prédiction de tendances touristiques. Technologies: Python, TensorFlow, AWS.', 'valide'),
(61, 'werfwerf', 'marrakech', '3mois', '2026', 'public', 1, NULL, '2026-02-25 23:25:59', 'DWFS', 'sdfvsdfv', 'attente'),
(68, 'aiLaweb', 'marrakech', '1 mois', '2026', 'public', 15, NULL, '2026-05-31 19:37:39', 'DWFS', 'stage', 'attente');

-- --------------------------------------------------------

--
-- Table structure for table `suivis`
--

DROP TABLE IF EXISTS `suivis`;
CREATE TABLE IF NOT EXISTS `suivis` (
  `id` int NOT NULL AUTO_INCREMENT,
  `id_etudiant` int NOT NULL,
  `id_projet` int DEFAULT NULL,
  `id_stage` int DEFAULT NULL,
  `pourcentage_avancement` int DEFAULT NULL,
  `description_travaux` text COLLATE utf8mb4_unicode_ci,
  `date_suivi` timestamp NOT NULL DEFAULT CURRENT_TIMESTAMP,
  `commentaire_encadrant` text COLLATE utf8mb4_unicode_ci,
  `statut_validation` enum('valide','non_valide','en_attente') COLLATE utf8mb4_unicode_ci DEFAULT 'en_attente',
  PRIMARY KEY (`id`),
  KEY `id_etudiant` (`id_etudiant`),
  KEY `id_projet` (`id_projet`),
  KEY `id_stage` (`id_stage`)
) ;

-- --------------------------------------------------------

--
-- Table structure for table `users`
--

DROP TABLE IF EXISTS `users`;
CREATE TABLE IF NOT EXISTS `users` (
  `id` int NOT NULL AUTO_INCREMENT,
  `nom` varchar(255) COLLATE utf8mb4_unicode_ci NOT NULL,
  `prenom` varchar(255) COLLATE utf8mb4_unicode_ci NOT NULL,
  `email` varchar(255) COLLATE utf8mb4_unicode_ci NOT NULL,
  `password` varchar(255) COLLATE utf8mb4_unicode_ci NOT NULL,
  `role` enum('etudiant','enseignant','administrateur') COLLATE utf8mb4_unicode_ci DEFAULT 'etudiant',
  `created_at` timestamp NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  UNIQUE KEY `email` (`email`)
) ENGINE=InnoDB AUTO_INCREMENT=2 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

--
-- Dumping data for table `users`
--

INSERT INTO `users` (`id`, `nom`, `prenom`, `email`, `password`, `role`, `created_at`) VALUES
(1, 'Etudiant', 'Test', 'etudiant@test.com', '$2y$10$A1r4VITCNm71ffoZtf2wx.YoTcm32Ro2drYsAhFzNjIKajCQr3D1a', 'etudiant', '2026-02-15 22:28:44');

-- --------------------------------------------------------

--
-- Table structure for table `utilisateurs`
--

DROP TABLE IF EXISTS `utilisateurs`;
CREATE TABLE IF NOT EXISTS `utilisateurs` (
  `id` int NOT NULL AUTO_INCREMENT,
  `nom` varchar(255) COLLATE utf8mb4_unicode_ci NOT NULL,
  `email` varchar(255) COLLATE utf8mb4_unicode_ci NOT NULL,
  `mot_de_passe` varchar(255) COLLATE utf8mb4_unicode_ci NOT NULL,
  `role` enum('etudiant','encadrant','administrateur') COLLATE utf8mb4_unicode_ci NOT NULL DEFAULT 'etudiant',
  `created_at` timestamp NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  UNIQUE KEY `email` (`email`)
) ENGINE=InnoDB AUTO_INCREMENT=17 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

--
-- Dumping data for table `utilisateurs`
--

INSERT INTO `utilisateurs` (`id`, `nom`, `email`, `mot_de_passe`, `role`, `created_at`) VALUES
(1, 'youssef aotarid ', 'youssef@gmail.com', '$2y$10$iL0SExnhdV4sB9yf31uiZ.r407FdYKZpD8L5/4zcWwQOX4YfmMkFS', 'etudiant', '2026-02-14 19:21:31'),
(2, 'youssef aotarid ', 'yaotarir@gmail.comm', '$2y$10$1B3vMN1HVKfapNyEQK0tPujB.GZXhY6zTlKIcug/ZMVvfT9C27nXW', 'etudiant', '2026-02-15 21:30:17'),
(4, 'youssef aotarid', 'yaotarid@gmail.com', '$2y$10$zsEmdvWU/gfs.MU8jiRHKOyV0JgT9gjPCrpxTtmeXc2wySnVhjqHW', 'etudiant', '2026-02-16 21:46:26'),
(6, 'Hicham El Alami', 'hichamalami@gmail.com', '$2y$10$nZB9KpKoE5MM9g4iCp6eFO8WCQxeTR5bBo4cMvj4wduaJtlD4khzK', 'encadrant', '2026-03-02 23:23:35'),
(10, 'Administrateur', 'admin@pfehub.com', '$2y$10$mYeA9T3vOOGUA5So9tLOLOtHeY8vdqM35s/wB/g57bJhu0K.w4PSq', 'administrateur', '2026-05-20 19:43:06'),
(11, 'YASSIR HIDA', 'yassirhida2006@gmail.com', '$2y$10$jYLT1o3TFIixaXXQ3NbVy.cW.AgMI/GkJc6eJEXx6VRumWyGhRKSm', 'etudiant', '2026-05-31 17:50:52'),
(12, 'Mohammed Bounagi', 'mohammed.bounagi@pfehub.com', '$2y$10$bl.tkk7c6JIUBNEKMZkTXuJWlvOIFrBFqzHVxvJU4Ce7EwGbHfA4.', 'encadrant', '2026-05-31 17:58:44'),
(13, 'ANAS RAJIT', 'ANASRAJIT@GMAIL.COM', '$2y$10$bA9.7CouMpcSEs9c.MsbtefAqKcYT3s7zt1gr0od45RYLzBsJ44pK', 'etudiant', '2026-05-31 18:32:11'),
(14, 'hmza amarir', 'hmzaAmarir@gmail.com', '$2y$10$YB5Y4Xd/Mi4R6cP3kaiHUed.GyDBQ3W315qaRhNr8eVzUvwhDMmZq', 'etudiant', '2026-05-31 19:09:57'),
(15, 'YASSIR HIDA', 'yassirhida1944@gmail.com', '$2y$10$mExTEZTEK26QaezuUB9EyOrx3s9Ex8B/ViCvUh6xLgxhhtfSYmXDS', 'etudiant', '2026-05-31 19:20:34'),
(16, 'YASSIR', 'hiddayassir2006@gmail.com', '$2y$10$TkTQE89lUkkSsqp/EFHZMegoKgDmtiqe9y9kLVtA6EgrSojuHC0.6', 'etudiant', '2026-06-09 14:58:48');

--
-- Constraints for dumped tables
--

--
-- Constraints for table `projets`
--
ALTER TABLE `projets`
  ADD CONSTRAINT `projets_ibfk_1` FOREIGN KEY (`id_etudiant`) REFERENCES `utilisateurs` (`id`) ON DELETE CASCADE,
  ADD CONSTRAINT `projets_ibfk_2` FOREIGN KEY (`id_encadrant`) REFERENCES `utilisateurs` (`id`) ON DELETE SET NULL;

--
-- Constraints for table `rapports`
--
ALTER TABLE `rapports`
  ADD CONSTRAINT `rapports_ibfk_1` FOREIGN KEY (`id_projet`) REFERENCES `projets` (`id`) ON DELETE SET NULL,
  ADD CONSTRAINT `rapports_ibfk_2` FOREIGN KEY (`id_stage`) REFERENCES `stages` (`id`) ON DELETE SET NULL,
  ADD CONSTRAINT `rapports_ibfk_3` FOREIGN KEY (`id_etudiant`) REFERENCES `utilisateurs` (`id`) ON DELETE CASCADE;

--
-- Constraints for table `stages`
--
ALTER TABLE `stages`
  ADD CONSTRAINT `stages_ibfk_1` FOREIGN KEY (`id_etudiant`) REFERENCES `utilisateurs` (`id`) ON DELETE CASCADE,
  ADD CONSTRAINT `stages_ibfk_2` FOREIGN KEY (`id_encadrant`) REFERENCES `utilisateurs` (`id`) ON DELETE SET NULL;

--
-- Constraints for table `suivis`
--
ALTER TABLE `suivis`
  ADD CONSTRAINT `suivis_ibfk_1` FOREIGN KEY (`id_etudiant`) REFERENCES `utilisateurs` (`id`) ON DELETE CASCADE,
  ADD CONSTRAINT `suivis_ibfk_2` FOREIGN KEY (`id_projet`) REFERENCES `projets` (`id`) ON DELETE CASCADE,
  ADD CONSTRAINT `suivis_ibfk_3` FOREIGN KEY (`id_stage`) REFERENCES `stages` (`id`) ON DELETE CASCADE;
COMMIT;

/*!40101 SET CHARACTER_SET_CLIENT=@OLD_CHARACTER_SET_CLIENT */;
/*!40101 SET CHARACTER_SET_RESULTS=@OLD_CHARACTER_SET_RESULTS */;
/*!40101 SET COLLATION_CONNECTION=@OLD_COLLATION_CONNECTION */;
