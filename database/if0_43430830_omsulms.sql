-- phpMyAdmin SQL Dump
-- version 5.2.3
-- https://www.phpmyadmin.net/
--
-- Host: sql206.infinityfree.com
-- Generation Time: Dec 09, 2026 at 10:00 AM
-- Server version: 11.8.10-MariaDB
-- PHP Version: 8.4.28

SET SQL_MODE = "NO_AUTO_VALUE_ON_ZERO";
START TRANSACTION;
SET time_zone = "+00:00";


/*!40101 SET @OLD_CHARACTER_SET_CLIENT=@@CHARACTER_SET_CLIENT */;
/*!40101 SET @OLD_CHARACTER_SET_RESULTS=@@CHARACTER_SET_RESULTS */;
/*!40101 SET @OLD_COLLATION_CONNECTION=@@COLLATION_CONNECTION */;
/*!40101 SET NAMES utf8mb4 */;

--
-- Database: `if0_43430830_omsulms`
--

-- --------------------------------------------------------

--
-- Table structure for table `auth_users`
--

CREATE TABLE `auth_users` (
  `id` int(11) NOT NULL,
  `google_sub` varchar(255) NOT NULL,
  `student_id` varchar(50) DEFAULT NULL,
  `fullname` varchar(150) NOT NULL,
  `email` varchar(254) NOT NULL,
  `picture_url` text DEFAULT NULL,
  `role` enum('student','instructor','admin') NOT NULL DEFAULT 'student',
  `status` enum('pending','active','disabled') NOT NULL DEFAULT 'pending',
  `created_at` timestamp NULL DEFAULT current_timestamp(),
  `last_login` datetime DEFAULT NULL
) ENGINE=InnoDB DEFAULT CHARSET=latin1 COLLATE=latin1_swedish_ci;

-- --------------------------------------------------------

--
-- Table structure for table `examinations`
--

CREATE TABLE `examinations` (
  `id` int(10) UNSIGNED NOT NULL,
  `teacher_id` int(10) UNSIGNED DEFAULT NULL,
  `subject_code` varchar(30) NOT NULL DEFAULT 'PL1101',
  `title` varchar(150) NOT NULL,
  `mc_total_items` int(10) UNSIGNED NOT NULL DEFAULT 30,
  `code_total_items` int(10) UNSIGNED NOT NULL DEFAULT 30,
  `max_score` int(10) UNSIGNED NOT NULL DEFAULT 60,
  `duration_minutes` int(10) UNSIGNED NOT NULL DEFAULT 60,
  `status` enum('published','not published') NOT NULL DEFAULT 'not published',
  `created_at` timestamp NOT NULL DEFAULT current_timestamp()
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

--
-- Dumping data for table `examinations`
--

INSERT INTO `examinations` (`id`, `teacher_id`, `subject_code`, `title`, `mc_total_items`, `code_total_items`, `max_score`, `duration_minutes`, `status`, `created_at`) VALUES
(1, 4, 'PL1101', 'Final examination', 30, 30, 60, 60, 'published', '2026-11-28 07:48:09');

-- --------------------------------------------------------

--
-- Table structure for table `examination_summary`
--

CREATE TABLE `examination_summary` (
  `id` int(10) UNSIGNED NOT NULL,
  `exam_id` int(10) UNSIGNED NOT NULL,
  `student_id` int(10) UNSIGNED NOT NULL,
  `status` enum('not published','published') NOT NULL DEFAULT 'not published',
  `attempt_status` enum('in_progress','submitted','auto_submitted') NOT NULL DEFAULT 'in_progress',
  `started_at` datetime DEFAULT NULL,
  `mc_score` decimal(5,2) NOT NULL DEFAULT 0.00,
  `code_score` decimal(5,2) NOT NULL DEFAULT 0.00,
  `score` decimal(5,2) NOT NULL DEFAULT 0.00,
  `violation_count` int(10) UNSIGNED NOT NULL DEFAULT 0,
  `submitted_at` datetime DEFAULT NULL,
  `created_at` timestamp NOT NULL DEFAULT current_timestamp(),
  `updated_at` timestamp NOT NULL DEFAULT current_timestamp() ON UPDATE current_timestamp()
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

--
-- Dumping data for table `examination_summary`
--

INSERT INTO `examination_summary` (`id`, `exam_id`, `student_id`, `status`, `attempt_status`, `started_at`, `mc_score`, `code_score`, `score`, `violation_count`, `submitted_at`, `created_at`, `updated_at`) VALUES
(10, 1, 29, 'published', 'submitted', '2026-12-09 03:14:52', 21.00, 10.00, 31.00, 0, '2026-12-09 04:10:02', '2026-12-09 11:14:52', '2026-12-09 12:10:02'),
(11, 1, 15, 'published', 'submitted', '2026-12-09 03:19:11', 22.00, 10.00, 32.00, 1, '2026-12-09 04:09:54', '2026-12-09 11:19:11', '2026-12-09 12:09:54'),
(12, 1, 6, 'published', 'submitted', '2026-12-09 03:19:11', 14.00, 6.00, 20.00, 0, '2026-12-09 04:02:01', '2026-12-09 11:19:11', '2026-12-09 12:02:01'),
(13, 1, 2, 'published', 'submitted', '2026-12-09 03:19:12', 16.00, 18.00, 34.00, 0, '2026-12-09 04:07:49', '2026-12-09 11:19:12', '2026-12-09 12:07:49'),
(14, 1, 13, 'published', 'submitted', '2026-12-09 03:19:12', 22.00, 21.00, 43.00, 11, '2026-12-09 04:07:12', '2026-12-09 11:19:12', '2026-12-09 12:07:12'),
(15, 1, 33, 'published', 'submitted', '2026-12-09 03:19:12', 23.00, 8.00, 31.00, 1, '2026-12-09 04:07:13', '2026-12-09 11:19:12', '2026-12-09 12:07:13'),
(16, 1, 8, 'published', 'submitted', '2026-12-09 03:19:12', 21.00, 8.00, 29.00, 7, '2026-12-09 03:52:08', '2026-12-09 11:19:12', '2026-12-09 11:52:08'),
(17, 1, 42, 'not published', 'in_progress', '2026-12-09 03:19:12', 0.00, 0.00, 0.00, 0, NULL, '2026-12-09 11:19:12', '2026-12-09 11:19:12'),
(18, 1, 19, 'published', 'submitted', '2026-12-09 03:19:13', 19.00, 6.00, 25.00, 0, '2026-12-09 04:10:57', '2026-12-09 11:19:13', '2026-12-09 12:10:57'),
(19, 1, 1, 'published', 'submitted', '2026-12-09 03:19:13', 12.00, 20.00, 32.00, 2, '2026-12-09 04:03:12', '2026-12-09 11:19:13', '2026-12-09 12:03:12'),
(20, 1, 36, 'published', 'submitted', '2026-12-09 03:19:13', 16.00, 15.00, 31.00, 8, '2026-12-09 04:11:15', '2026-12-09 11:19:13', '2026-12-09 12:11:15'),
(21, 1, 32, 'published', 'submitted', '2026-12-09 03:19:13', 19.00, 18.00, 37.00, 8, '2026-12-09 04:07:03', '2026-12-09 11:19:13', '2026-12-09 12:07:03'),
(22, 1, 37, 'published', 'submitted', '2026-12-09 03:19:13', 18.00, 26.00, 44.00, 44, '2026-12-09 03:52:10', '2026-12-09 11:19:13', '2026-12-09 11:52:10'),
(23, 1, 17, 'published', 'submitted', '2026-12-09 03:19:15', 17.00, 8.00, 25.00, 0, '2026-12-09 04:03:27', '2026-12-09 11:19:15', '2026-12-09 12:03:27'),
(24, 1, 26, 'published', 'submitted', '2026-12-09 03:19:17', 16.00, 6.00, 22.00, 0, '2026-12-09 04:12:35', '2026-12-09 11:19:17', '2026-12-09 12:12:35'),
(25, 1, 9, 'published', 'submitted', '2026-12-09 03:19:17', 21.00, 11.00, 32.00, 17, '2026-12-09 03:51:17', '2026-12-09 11:19:17', '2026-12-09 11:51:17'),
(26, 1, 20, 'published', 'submitted', '2026-12-09 03:19:19', 13.00, 6.00, 19.00, 0, '2026-12-09 04:01:48', '2026-12-09 11:19:19', '2026-12-09 12:01:48'),
(27, 1, 50, 'published', 'submitted', '2026-12-09 03:19:22', 27.00, 9.00, 36.00, 0, '2026-12-09 04:14:41', '2026-12-09 11:19:22', '2026-12-09 12:14:41'),
(28, 1, 10, 'published', 'submitted', '2026-12-09 03:19:49', 18.00, 8.00, 26.00, 1, '2026-12-09 04:00:00', '2026-12-09 11:19:49', '2026-12-09 12:00:00'),
(29, 1, 25, 'published', 'submitted', '2026-12-09 03:19:50', 17.00, 6.00, 23.00, 5, '2026-12-09 04:04:01', '2026-12-09 11:19:50', '2026-12-09 12:04:01'),
(30, 1, 11, 'published', 'submitted', '2026-12-09 03:19:55', 18.00, 26.00, 44.00, 10, '2026-12-09 04:00:27', '2026-12-09 11:19:55', '2026-12-09 12:00:27'),
(31, 1, 46, 'published', 'submitted', '2026-12-09 03:19:55', 19.00, 18.00, 37.00, 3, '2026-12-09 04:06:45', '2026-12-09 11:19:55', '2026-12-09 12:06:45'),
(32, 1, 5, 'published', 'submitted', '2026-12-09 03:20:09', 17.00, 23.00, 40.00, 13, '2026-12-09 04:05:18', '2026-12-09 11:20:09', '2026-12-09 12:05:18'),
(33, 1, 39, 'published', 'submitted', '2026-12-09 03:20:14', 16.00, 21.00, 37.00, 0, '2026-12-09 03:55:06', '2026-12-09 11:20:14', '2026-12-09 11:55:06'),
(35, 1, 30, 'published', 'submitted', '2026-12-09 03:20:42', 17.00, 12.00, 29.00, 0, '2026-12-09 04:01:41', '2026-12-09 11:20:42', '2026-12-09 12:01:41'),
(36, 1, 40, 'published', 'submitted', '2026-12-09 03:20:57', 18.00, 17.00, 35.00, 1, '2026-12-09 03:55:02', '2026-12-09 11:20:57', '2026-12-09 11:55:02'),
(37, 1, 21, 'published', 'submitted', '2026-12-09 03:21:00', 17.00, 25.00, 42.00, 1, '2026-12-09 04:07:33', '2026-12-09 11:21:00', '2026-12-09 12:07:33'),
(38, 1, 7, 'published', 'submitted', '2026-12-09 03:21:04', 12.00, 6.00, 18.00, 1, '2026-12-09 03:49:02', '2026-12-09 11:21:04', '2026-12-09 11:49:02'),
(39, 1, 43, 'published', 'submitted', '2026-12-09 03:21:07', 23.00, 15.00, 38.00, 0, '2026-12-09 04:12:21', '2026-12-09 11:21:07', '2026-12-09 12:12:21'),
(40, 1, 41, 'published', 'submitted', '2026-12-09 03:21:16', 19.00, 20.00, 39.00, 1, '2026-12-09 04:05:30', '2026-12-09 11:21:16', '2026-12-09 12:05:30'),
(41, 1, 44, 'published', 'submitted', '2026-12-09 03:21:17', 19.00, 10.00, 29.00, 0, '2026-12-09 04:05:50', '2026-12-09 11:21:17', '2026-12-09 12:05:50'),
(42, 1, 35, 'published', 'submitted', '2026-12-09 03:21:45', 19.00, 11.00, 30.00, 1, '2026-12-09 04:11:11', '2026-12-09 11:21:45', '2026-12-09 12:11:11'),
(43, 1, 12, 'published', 'submitted', '2026-12-09 03:21:58', 17.00, 19.00, 36.00, 0, '2026-12-09 04:05:17', '2026-12-09 11:21:58', '2026-12-09 12:05:17'),
(44, 1, 23, 'published', 'submitted', '2026-12-09 03:22:01', 25.00, 8.00, 33.00, 120, '2026-12-09 04:07:44', '2026-12-09 11:22:01', '2026-12-09 12:07:44'),
(45, 1, 48, 'published', 'submitted', '2026-12-09 03:24:08', 21.00, 6.00, 27.00, 0, '2026-12-09 03:38:06', '2026-12-09 11:24:08', '2026-12-09 11:38:06'),
(46, 1, 27, 'published', 'submitted', '2026-12-09 03:24:30', 18.00, 13.00, 31.00, 12, '2026-12-09 04:07:53', '2026-12-09 11:24:30', '2026-12-09 12:07:53'),
(47, 1, 24, 'published', 'submitted', '2026-12-09 03:25:44', 20.00, 6.00, 26.00, 5, '2026-12-09 04:11:00', '2026-12-09 11:25:44', '2026-12-09 12:11:00'),
(48, 1, 22, 'not published', 'in_progress', '2026-12-09 03:25:55', 0.00, 0.00, 0.00, 0, NULL, '2026-12-09 11:25:55', '2026-12-09 11:25:55'),
(49, 1, 28, 'published', 'submitted', '2026-12-09 03:25:55', 15.00, 21.00, 36.00, 2, '2026-12-09 04:01:10', '2026-12-09 11:25:55', '2026-12-09 12:01:10'),
(50, 1, 14, 'published', 'submitted', '2026-12-09 03:26:45', 24.00, 8.00, 32.00, 0, '2026-12-09 04:12:29', '2026-12-09 11:26:45', '2026-12-09 12:12:29'),
(51, 1, 38, 'published', 'submitted', '2026-12-09 03:26:55', 21.00, 10.00, 31.00, 1, '2026-12-09 03:59:29', '2026-12-09 11:26:55', '2026-12-09 11:59:29'),
(52, 1, 34, 'not published', 'in_progress', '2026-12-09 03:27:23', 0.00, 0.00, 0.00, 0, NULL, '2026-12-09 11:27:23', '2026-12-09 11:27:23'),
(53, 1, 18, 'published', 'submitted', '2026-12-09 03:27:58', 15.00, 6.00, 21.00, 0, '2026-12-09 04:01:58', '2026-12-09 11:27:58', '2026-12-09 12:01:58'),
(54, 1, 3, 'published', 'submitted', '2026-12-09 03:28:05', 13.00, 6.00, 19.00, 0, '2026-12-09 04:13:55', '2026-12-09 11:28:05', '2026-12-09 12:13:55'),
(55, 1, 49, 'published', 'submitted', '2026-12-09 03:30:06', 16.00, 11.00, 27.00, 0, '2026-12-09 04:01:14', '2026-12-09 11:30:06', '2026-12-09 12:01:14'),
(56, 1, 16, 'published', 'submitted', '2026-12-09 03:33:03', 17.00, 8.00, 25.00, 1, '2026-12-09 04:12:08', '2026-12-09 11:33:03', '2026-12-09 12:12:08'),
(57, 1, 31, 'published', 'submitted', '2026-12-09 03:33:14', 21.00, 13.00, 34.00, 0, '2026-12-09 04:05:18', '2026-12-09 11:33:14', '2026-12-09 12:05:18');

-- --------------------------------------------------------

--
-- Table structure for table `exam_questions`
--

CREATE TABLE `exam_questions` (
  `id` int(10) UNSIGNED NOT NULL,
  `exam_id` int(10) UNSIGNED NOT NULL,
  `question_type` enum('multiple_choice','code_challenge') NOT NULL,
  `item_number` tinyint(3) UNSIGNED NOT NULL,
  `question_text` text NOT NULL,
  `option_a` text DEFAULT NULL,
  `option_b` text DEFAULT NULL,
  `option_c` text DEFAULT NULL,
  `option_d` text DEFAULT NULL,
  `correct_option` enum('A','B','C','D') DEFAULT NULL,
  `correct_answer` text DEFAULT NULL,
  `starter_code` mediumtext DEFAULT NULL,
  `expected_solution` mediumtext DEFAULT NULL,
  `grading_rubric` text DEFAULT NULL,
  `points` decimal(5,2) NOT NULL DEFAULT 1.00,
  `created_at` timestamp NOT NULL DEFAULT current_timestamp()
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

--
-- Dumping data for table `exam_questions`
--

INSERT INTO `exam_questions` (`id`, `exam_id`, `question_type`, `item_number`, `question_text`, `option_a`, `option_b`, `option_c`, `option_d`, `correct_option`, `correct_answer`, `starter_code`, `expected_solution`, `grading_rubric`, `points`, `created_at`) VALUES
(1, 1, 'multiple_choice', 1, 'sdsadsad', 'aaa', 'aaaaaaaaa', 'aaaa', 'aa', 'A', NULL, NULL, NULL, NULL, 1.00, '2026-11-28 07:48:48');

-- --------------------------------------------------------

--
-- Table structure for table `exam_violations`
--

CREATE TABLE `exam_violations` (
  `id` int(10) UNSIGNED NOT NULL,
  `exam_id` int(10) UNSIGNED NOT NULL,
  `student_id` int(10) UNSIGNED NOT NULL,
  `summary_id` int(10) UNSIGNED DEFAULT NULL,
  `violation_type` enum('changing_tabs','alt_tab','right_click','page_refresh','copy_paste','window_blur','other') NOT NULL,
  `violation_details` varchar(255) DEFAULT NULL,
  `strike_number` tinyint(3) UNSIGNED NOT NULL DEFAULT 1,
  `occurred_at` timestamp NOT NULL DEFAULT current_timestamp()
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- --------------------------------------------------------

--
-- Table structure for table `students`
--

CREATE TABLE `students` (
  `id` int(10) UNSIGNED NOT NULL,
  `firstname` varchar(100) NOT NULL,
  `lastname` varchar(100) NOT NULL,
  `studentid` varchar(50) NOT NULL,
  `yearandsection` varchar(50) NOT NULL,
  `sex` enum('Male','Female','Other') NOT NULL,
  `email` varchar(150) NOT NULL,
  `password` varchar(255) NOT NULL,
  `created_at` timestamp NOT NULL DEFAULT current_timestamp(),
  `updated_at` timestamp NOT NULL DEFAULT current_timestamp() ON UPDATE current_timestamp()
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

--
-- Dumping data for table `students`
--

INSERT INTO `students` (`id`, `firstname`, `lastname`, `studentid`, `yearandsection`, `sex`, `email`, `password`, `created_at`, `updated_at`) VALUES
(1, 'ANDREW DANAO', 'ACOSTA', '26-1-02613', 'MB BSIT 1-A', 'Male', '26-1-02613@omsu.edu.ph', '$2y$10$92IXUNpkjO0rOQ5byMi.Ye4oKoEa3Ro9llC/.og/at2.uheWG/igi', '2026-11-28 05:40:39', '2026-11-28 05:40:39'),
(2, 'JOHN GEMREY RODRIGUEZ', 'ALCAIDE', '26-1-02579', 'MB BSIT 1-A', 'Male', '26-1-02579@omsu.edu.ph', '$2y$10$92IXUNpkjO0rOQ5byMi.Ye4oKoEa3Ro9llC/.og/at2.uheWG/igi', '2026-11-28 05:40:39', '2026-11-28 05:40:39'),
(3, 'RAVEN JADEE MONTALBO', 'ALCAIDE', '26-1-02752', 'MB BSIT 1-A', 'Male', '26-1-02752@omsu.edu.ph', '$2y$10$92IXUNpkjO0rOQ5byMi.Ye4oKoEa3Ro9llC/.og/at2.uheWG/igi', '2026-11-28 05:40:39', '2026-11-28 05:40:39'),
(4, 'JOHN CARLO ARO', 'ANILAO', '26-1-02763', 'MB BSIT 1-A', 'Male', '26-1-02763@omsu.edu.ph', '$2y$10$92IXUNpkjO0rOQ5byMi.Ye4oKoEa3Ro9llC/.og/at2.uheWG/igi', '2026-11-28 05:40:39', '2026-11-28 05:40:39'),
(5, 'CEJEY ANTOLIN', 'ANTALAN', '25-1-01274', 'MB BSIT 1-A', 'Male', '25-1-01274@omsu.edu.ph', '$2y$10$92IXUNpkjO0rOQ5byMi.Ye4oKoEa3Ro9llC/.og/at2.uheWG/igi', '2026-11-28 05:40:39', '2026-11-28 05:40:39'),
(6, 'MARK JHON MORES', 'ARNAIZ', '26-1-02614', 'MB BSIT 1-A', 'Male', '26-1-02614@omsu.edu.ph', '$2y$10$92IXUNpkjO0rOQ5byMi.Ye4oKoEa3Ro9llC/.og/at2.uheWG/igi', '2026-11-28 05:40:39', '2026-11-28 05:40:39'),
(7, 'JHOMAR MATRICIO', 'ASMA', '26-1-02560', 'MB BSIT 1-A', 'Male', '26-1-02560@omsu.edu.ph', '$2y$10$92IXUNpkjO0rOQ5byMi.Ye4oKoEa3Ro9llC/.og/at2.uheWG/igi', '2026-11-28 05:40:39', '2026-11-28 05:40:39'),
(8, 'KELMHER JAMES LUZON', 'BRAZIL', '26-1-02601', 'MB BSIT 1-A', 'Male', '26-1-02601@omsu.edu.ph', '$2y$10$92IXUNpkjO0rOQ5byMi.Ye4oKoEa3Ro9llC/.og/at2.uheWG/igi', '2026-11-28 05:40:39', '2026-11-28 05:40:39'),
(9, 'CYRUS JOHN TUPAS', 'BRIONES', '26-1-02569', 'MB BSIT 1-A', 'Male', '26-1-02569@omsu.edu.ph', '$2y$10$92IXUNpkjO0rOQ5byMi.Ye4oKoEa3Ro9llC/.og/at2.uheWG/igi', '2026-11-28 05:40:39', '2026-11-28 05:40:39'),
(10, 'JOHN CARL ESPIRITU', 'DE PADUA', '26-1-02599', 'MB BSIT 1-A', 'Male', '26-1-02599@omsu.edu.ph', '$2y$10$92IXUNpkjO0rOQ5byMi.Ye4oKoEa3Ro9llC/.og/at2.uheWG/igi', '2026-11-28 05:40:39', '2026-11-28 05:40:39'),
(11, 'INMENZO MARK JOSEPH', 'DEL MUNDO', '26-1-02610', 'MB BSIT 1-A', 'Male', '26-1-02610@omsu.edu.ph', '$2y$10$92IXUNpkjO0rOQ5byMi.Ye4oKoEa3Ro9llC/.og/at2.uheWG/igi', '2026-11-28 05:40:39', '2026-11-28 05:40:39'),
(12, 'GIAN CARLO VALLESTERO', 'DELOS REYES', '26-1-02571', 'MB BSIT 1-A', 'Male', '26-1-02571@omsu.edu.ph', '$2y$10$92IXUNpkjO0rOQ5byMi.Ye4oKoEa3Ro9llC/.og/at2.uheWG/igi', '2026-11-28 05:40:39', '2026-11-28 05:40:39'),
(13, 'JHON MIRO VILLAFUERTE', 'ESPIRITU', '26-1-02612', 'MB BSIT 1-A', 'Male', '26-1-02612@omsu.edu.ph', '$2y$10$92IXUNpkjO0rOQ5byMi.Ye4oKoEa3Ro9llC/.og/at2.uheWG/igi', '2026-11-28 05:40:39', '2026-11-28 05:40:39'),
(14, 'ARNOLD MONTAÑO', 'FLORES', '26-1-02590', 'MB BSIT 1-A', 'Male', '26-1-02590@omsu.edu.ph', '$2y$10$92IXUNpkjO0rOQ5byMi.Ye4oKoEa3Ro9llC/.og/at2.uheWG/igi', '2026-11-28 05:40:39', '2026-11-28 05:40:39'),
(15, 'MARK JOSHUA PENALES', 'GREGORIO', '26-1-02760', 'MB BSIT 1-A', 'Male', '26-1-02760@omsu.edu.ph', '$2y$10$92IXUNpkjO0rOQ5byMi.Ye4oKoEa3Ro9llC/.og/at2.uheWG/igi', '2026-11-28 05:40:39', '2026-11-28 05:40:39'),
(16, 'CALELL IBABAO', 'HAEL', '26-1-02759', 'MB BSIT 1-A', 'Male', '26-1-02759@omsu.edu.ph', '$2y$10$92IXUNpkjO0rOQ5byMi.Ye4oKoEa3Ro9llC/.og/at2.uheWG/igi', '2026-11-28 05:40:39', '2026-11-28 05:40:39'),
(17, 'JOHN MICHAEL', 'HERBA', '26-1-02567', 'MB BSIT 1-A', 'Male', '26-1-02567@omsu.edu.ph', '$2y$10$92IXUNpkjO0rOQ5byMi.Ye4oKoEa3Ro9llC/.og/at2.uheWG/igi', '2026-11-28 05:40:39', '2026-11-28 05:40:39'),
(18, 'JOHN-LLOYD GAYO', 'MANALO', '26-1-02754', 'MB BSIT 1-A', 'Male', '26-1-02754@omsu.edu.ph', '$2y$10$92IXUNpkjO0rOQ5byMi.Ye4oKoEa3Ro9llC/.og/at2.uheWG/igi', '2026-11-28 05:40:39', '2026-11-28 05:40:39'),
(19, 'JAYVEE CAYETANO', 'MISTAL', '26-1-02572', 'MB BSIT 1-A', 'Male', '26-1-02572@omsu.edu.ph', '$2y$10$92IXUNpkjO0rOQ5byMi.Ye4oKoEa3Ro9llC/.og/at2.uheWG/igi', '2026-11-28 05:40:39', '2026-11-28 05:40:39'),
(20, 'RENZ CORDERO', 'PANINGBATAN', '26-1-02751', 'MB BSIT 1-A', 'Male', '26-1-02751@omsu.edu.ph', '$2y$10$92IXUNpkjO0rOQ5byMi.Ye4oKoEa3Ro9llC/.og/at2.uheWG/igi', '2026-11-28 05:40:39', '2026-11-28 05:40:39'),
(21, 'JOHN PATRICK MARINAO', 'PATRON', '26-1-02606', 'MB BSIT 1-A', 'Male', '26-1-02606@omsu.edu.ph', '$2y$10$92IXUNpkjO0rOQ5byMi.Ye4oKoEa3Ro9llC/.og/at2.uheWG/igi', '2026-11-28 05:40:39', '2026-11-28 05:40:39'),
(22, 'JERREMIE TORREGOZA', 'QUIÑONES', '26-1-02762', 'MB BSIT 1-A', 'Male', '26-1-02762@omsu.edu.ph', '$2y$10$92IXUNpkjO0rOQ5byMi.Ye4oKoEa3Ro9llC/.og/at2.uheWG/igi', '2026-11-28 05:40:39', '2026-11-28 05:40:39'),
(23, 'BHRICKZ ROLE', 'SOLIS', '26-1-04836', 'MB BSIT 1-A', 'Male', '26-1-04836@omsu.edu.ph', '$2y$10$92IXUNpkjO0rOQ5byMi.Ye4oKoEa3Ro9llC/.og/at2.uheWG/igi', '2026-11-28 05:40:39', '2026-11-28 05:40:39'),
(24, 'SHANE XIAN UNKNOWN', 'STA. ANA', '26-1-02616', 'MB BSIT 1-A', 'Male', '26-1-02616@omsu.edu.ph', '$2y$10$92IXUNpkjO0rOQ5byMi.Ye4oKoEa3Ro9llC/.og/at2.uheWG/igi', '2026-11-28 05:40:39', '2026-11-28 05:40:39'),
(25, 'JOHN MARVIN CARPENTER', 'TINALIGA', '26-1-02755', 'MB BSIT 1-A', 'Male', '26-1-02755@omsu.edu.ph', '$2y$10$92IXUNpkjO0rOQ5byMi.Ye4oKoEa3Ro9llC/.og/at2.uheWG/igi', '2026-11-28 05:40:39', '2026-11-28 05:40:39'),
(26, 'JULLIE ANN MENDOZA', 'ALFARO', '26-1-02592', 'MB BSIT 1-A', 'Female', '26-1-02592@omsu.edu.ph', '$2y$10$92IXUNpkjO0rOQ5byMi.Ye4oKoEa3Ro9llC/.og/at2.uheWG/igi', '2026-11-28 05:40:39', '2026-11-28 05:40:39'),
(27, 'ANTOINETTE DANIELLE DEPADUA', 'ARZADON', '26-1-05268', 'MB BSIT 1-A', 'Female', '26-1-05268@omsu.edu.ph', '$2y$10$92IXUNpkjO0rOQ5byMi.Ye4oKoEa3Ro9llC/.og/at2.uheWG/igi', '2026-11-28 05:40:39', '2026-11-28 05:40:39'),
(28, 'CHRYSTINE JOYCE VILLACETE', 'BAMBICO', '26-1-02565', 'MB BSIT 1-A', 'Female', '26-1-02565@omsu.edu.ph', '$2y$10$92IXUNpkjO0rOQ5byMi.Ye4oKoEa3Ro9llC/.og/at2.uheWG/igi', '2026-11-28 05:40:39', '2026-11-28 05:40:39'),
(29, 'KYLEN GUSTILO', 'BANGCAYA', '26-1-02608', 'MB BSIT 1-A', 'Female', '26-1-02608@omsu.edu.ph', '$2y$10$92IXUNpkjO0rOQ5byMi.Ye4oKoEa3Ro9llC/.og/at2.uheWG/igi', '2026-11-28 05:40:39', '2026-11-28 05:40:39'),
(30, 'ANGELA ALABADO', 'BASILA', '26-1-02615', 'MB BSIT 1-A', 'Female', '26-1-02615@omsu.edu.ph', '$2y$10$92IXUNpkjO0rOQ5byMi.Ye4oKoEa3Ro9llC/.og/at2.uheWG/igi', '2026-11-28 05:40:39', '2026-11-28 05:40:39'),
(31, 'JULIE ANTONETE DEQUIÑA', 'BONGBONGA', '26-1-02607', 'MB BSIT 1-A', 'Female', '26-1-02607@omsu.edu.ph', '$2y$10$92IXUNpkjO0rOQ5byMi.Ye4oKoEa3Ro9llC/.og/at2.uheWG/igi', '2026-11-28 05:40:39', '2026-11-28 05:40:39'),
(32, 'GIAN KARL LATIVO', 'CABERIO', '26-1-02570', 'MB BSIT 1-A', 'Female', '26-1-02570@omsu.edu.ph', '$2y$10$92IXUNpkjO0rOQ5byMi.Ye4oKoEa3Ro9llC/.og/at2.uheWG/igi', '2026-11-28 05:40:39', '2026-11-28 05:40:39'),
(33, 'ARA MAE TAÑEDO', 'CAMUS', '26-1-02573', 'MB BSIT 1-A', 'Female', '26-1-02573@omsu.edu.ph', '$2y$10$92IXUNpkjO0rOQ5byMi.Ye4oKoEa3Ro9llC/.og/at2.uheWG/igi', '2026-11-28 05:40:39', '2026-11-28 05:40:39'),
(34, 'PRINCESS KIANA MARIBONG', 'CASTILLO', '26-1-02563', 'MB BSIT 1-A', 'Female', '26-1-02563@omsu.edu.ph', '$2y$10$92IXUNpkjO0rOQ5byMi.Ye4oKoEa3Ro9llC/.og/at2.uheWG/igi', '2026-11-28 05:40:39', '2026-11-28 05:40:39'),
(35, 'JHONA MEL VILLANUEVA', 'CORPORAL', '26-1-02742', 'MB BSIT 1-A', 'Female', '26-1-02742@omsu.edu.ph', '$2y$10$92IXUNpkjO0rOQ5byMi.Ye4oKoEa3Ro9llC/.og/at2.uheWG/igi', '2026-11-28 05:40:39', '2026-11-28 05:40:39'),
(36, 'JEAN KAIZER MORENO', 'DE JESUS', '26-1-02741', 'MB BSIT 1-A', 'Female', '26-1-02741@omsu.edu.ph', '$2y$10$92IXUNpkjO0rOQ5byMi.Ye4oKoEa3Ro9llC/.og/at2.uheWG/igi', '2026-11-28 05:40:39', '2026-11-28 05:40:39'),
(37, 'RIALYN AQUINO', 'ESQUILLO', '26-1-02611', 'MB BSIT 1-A', 'Female', '26-1-02611@omsu.edu.ph', '$2y$10$92IXUNpkjO0rOQ5byMi.Ye4oKoEa3Ro9llC/.og/at2.uheWG/igi', '2026-11-28 05:40:39', '2026-11-28 05:40:39'),
(38, 'EMHYRALD JESTYN ABARCA', 'FERRER', '26-1-02561', 'MB BSIT 1-A', 'Female', '26-1-02561@omsu.edu.ph', '$2y$10$92IXUNpkjO0rOQ5byMi.Ye4oKoEa3Ro9llC/.og/at2.uheWG/igi', '2026-11-28 05:40:39', '2026-11-28 05:40:39'),
(39, 'JESSA DELOS SANTOS', 'FERRER', '26-1-02568', 'MB BSIT 1-A', 'Female', '26-1-02568@omsu.edu.ph', '$2y$10$92IXUNpkjO0rOQ5byMi.Ye4oKoEa3Ro9llC/.og/at2.uheWG/igi', '2026-11-28 05:40:39', '2026-11-28 05:40:39'),
(40, 'ANGEL OSMENA', 'GALINATO', '25-1-04907', 'MB BSIT 1-A', 'Female', '25-1-04907@omsu.edu.ph', '$2y$10$92IXUNpkjO0rOQ5byMi.Ye4oKoEa3Ro9llC/.og/at2.uheWG/igi', '2026-11-28 05:40:39', '2026-11-28 05:40:39'),
(41, 'JOANAH DENISSE MAPILI', 'GIMENO', '26-1-02575', 'MB BSIT 1-A', 'Female', '26-1-02575@omsu.edu.ph', '$2y$10$92IXUNpkjO0rOQ5byMi.Ye4oKoEa3Ro9llC/.og/at2.uheWG/igi', '2026-11-28 05:40:39', '2026-11-28 05:40:39'),
(42, 'MA. ABEGAIL GALLANO', 'GONZALES', '26-1-02603', 'MB BSIT 1-A', 'Female', '26-1-02603@omsu.edu.ph', '$2y$10$92IXUNpkjO0rOQ5byMi.Ye4oKoEa3Ro9llC/.og/at2.uheWG/igi', '2026-11-28 05:40:39', '2026-11-28 05:40:39'),
(43, 'GIAREL KEY TAPALES', 'LICUDAN', '26-1-02564', 'MB BSIT 1-A', 'Female', '26-1-02564@omsu.edu.ph', '$2y$10$92IXUNpkjO0rOQ5byMi.Ye4oKoEa3Ro9llC/.og/at2.uheWG/igi', '2026-11-28 05:40:39', '2026-11-28 05:40:39'),
(44, 'ANGIELA GABATINO', 'LOPEZ', '26-1-02731', 'MB BSIT 1-A', 'Female', '26-1-02731@omsu.edu.ph', '$2y$10$92IXUNpkjO0rOQ5byMi.Ye4oKoEa3Ro9llC/.og/at2.uheWG/igi', '2026-11-28 05:40:39', '2026-11-28 05:40:39'),
(45, 'ZYANN MAY CARPENTERO', 'MARIÑO', '26-1-02562', 'MB BSIT 1-A', 'Female', '26-1-02562@omsu.edu.ph', '$2y$10$92IXUNpkjO0rOQ5byMi.Ye4oKoEa3Ro9llC/.og/at2.uheWG/igi', '2026-11-28 05:40:39', '2026-11-28 05:40:39'),
(46, 'MARIA NICOLE DIMASACAT', 'MORENTE', '26-1-02598', 'MB BSIT 1-A', 'Female', '26-1-02598@omsu.edu.ph', '$2y$10$92IXUNpkjO0rOQ5byMi.Ye4oKoEa3Ro9llC/.og/at2.uheWG/igi', '2026-11-28 05:40:39', '2026-11-28 05:40:39'),
(47, 'JHOPAY DELA CRUZ', 'PARAHINOG', '26-1-02602', 'MB BSIT 1-A', 'Female', '26-1-02602@omsu.edu.ph', '$2y$10$92IXUNpkjO0rOQ5byMi.Ye4oKoEa3Ro9llC/.og/at2.uheWG/igi', '2026-11-28 05:40:39', '2026-11-28 05:40:39'),
(48, 'MARIELLE JANE MANAYAM', 'QUIÑONES', '26-1-02604', 'MB BSIT 1-A', 'Female', '26-1-02604@omsu.edu.ph', '$2y$10$92IXUNpkjO0rOQ5byMi.Ye4oKoEa3Ro9llC/.og/at2.uheWG/igi', '2026-11-28 05:40:39', '2026-11-28 05:40:39'),
(49, 'PERLIN ZOLETA', 'SAMBUTAN', '26-1-02604-B', 'MB BSIT 1-A', 'Female', '26-1-02604-B@omsu.edu.ph', '$2y$10$92IXUNpkjO0rOQ5byMi.Ye4oKoEa3Ro9llC/.og/at2.uheWG/igi', '2026-11-28 05:40:39', '2026-11-28 05:40:39'),
(50, 'HONEY CHEL', 'ZABANAL', '26-1-02605', 'MB BSIT 1-A', 'Female', '26-1-02605@omsu.edu.ph', '$2y$10$92IXUNpkjO0rOQ5byMi.Ye4oKoEa3Ro9llC/.og/at2.uheWG/igi', '2026-11-28 05:40:39', '2026-11-28 05:40:39'),
(51, 'CARL LORENZ CADUNGON', 'ALASTRE', '26-1-02678', 'MB BSIT 1-B', 'Male', '26-1-02678@omsu.edu.ph', '$2y$10$92IXUNpkjO0rOQ5byMi.Ye4oKoEa3Ro9llC/.og/at2.uheWG/igi', '2026-11-28 05:58:15', '2026-11-28 05:58:15'),
(52, 'ALEIXANDRE IVAN BANGALAN', 'ALCAIDE', '25-1-02281', 'MB BSIT 1-B', 'Male', '25-1-02281@omsu.edu.ph', '$2y$10$92IXUNpkjO0rOQ5byMi.Ye4oKoEa3Ro9llC/.og/at2.uheWG/igi', '2026-11-28 05:58:15', '2026-11-28 05:58:15'),
(53, 'DALE MAR CERA', 'BONGCAWIL', '26-1-02716', 'MB BSIT 1-B', 'Male', '26-1-02716@omsu.edu.ph', '$2y$10$92IXUNpkjO0rOQ5byMi.Ye4oKoEa3Ro9llC/.og/at2.uheWG/igi', '2026-11-28 05:58:15', '2026-11-28 05:58:15'),
(54, 'MARK ZANDER DARATO', 'CARINGAL', '26-1-02761', 'MB BSIT 1-B', 'Male', '26-1-02761@omsu.edu.ph', '$2y$10$92IXUNpkjO0rOQ5byMi.Ye4oKoEa3Ro9llC/.og/at2.uheWG/igi', '2026-11-28 05:58:15', '2026-11-28 05:58:15'),
(55, 'MILBERT RUGAS', 'DE JESUS', '26-1-02663', 'MB BSIT 1-B', 'Male', '26-1-02663@omsu.edu.ph', '$2y$10$92IXUNpkjO0rOQ5byMi.Ye4oKoEa3Ro9llC/.og/at2.uheWG/igi', '2026-11-28 05:58:15', '2026-11-28 05:58:15'),
(56, 'RENALD INSIGNE', 'DEYTA', '26-1-02595', 'MB BSIT 1-B', 'Male', '26-1-02595@omsu.edu.ph', '$2y$10$92IXUNpkjO0rOQ5byMi.Ye4oKoEa3Ro9llC/.og/at2.uheWG/igi', '2026-11-28 05:58:15', '2026-11-28 05:58:15'),
(57, 'MARK BRYLE SALAVEDRA', 'DIMACULANGAN', '26-1-02654', 'MB BSIT 1-B', 'Male', '26-1-02654@omsu.edu.ph', '$2y$10$92IXUNpkjO0rOQ5byMi.Ye4oKoEa3Ro9llC/.og/at2.uheWG/igi', '2026-11-28 05:58:15', '2026-11-28 05:58:15'),
(58, 'JHONCENT CHARLES VASQUEZ', 'FANCUBIT', '26-1-02582', 'MB BSIT 1-B', 'Male', '26-1-02582@omsu.edu.ph', '$2y$10$92IXUNpkjO0rOQ5byMi.Ye4oKoEa3Ro9llC/.og/at2.uheWG/igi', '2026-11-28 05:58:15', '2026-11-28 05:58:15'),
(59, 'JOHN ARIEL ROBLES', 'GEMAOL', '26-1-02669', 'MB BSIT 1-B', 'Male', '26-1-02669@omsu.edu.ph', '$2y$10$92IXUNpkjO0rOQ5byMi.Ye4oKoEa3Ro9llC/.og/at2.uheWG/igi', '2026-11-28 05:58:15', '2026-11-28 05:58:15'),
(60, 'EDMUND DAVE TOBIAS', 'HERBA', '26-1-02683', 'MB BSIT 1-B', 'Male', '26-1-02683@omsu.edu.ph', '$2y$10$92IXUNpkjO0rOQ5byMi.Ye4oKoEa3Ro9llC/.og/at2.uheWG/igi', '2026-11-28 05:58:15', '2026-11-28 05:58:15'),
(61, 'DARYL JAMES MARIBONG', 'JORDAN', '26-1-02701', 'MB BSIT 1-B', 'Male', '26-1-02701@omsu.edu.ph', '$2y$10$92IXUNpkjO0rOQ5byMi.Ye4oKoEa3Ro9llC/.og/at2.uheWG/igi', '2026-11-28 05:58:15', '2026-11-28 05:58:15'),
(62, 'STEPHEN CARL MULINGBAYAN', 'MACAYAN', '26-1-02681', 'MB BSIT 1-B', 'Male', '26-1-02681@omsu.edu.ph', '$2y$10$92IXUNpkjO0rOQ5byMi.Ye4oKoEa3Ro9llC/.og/at2.uheWG/igi', '2026-11-28 05:58:15', '2026-11-28 05:58:15'),
(63, 'LEMUEL ANTONIO MERCADO', 'MANONGSONG', '26-1-02725', 'MB BSIT 1-B', 'Male', '26-1-02725@omsu.edu.ph', '$2y$10$92IXUNpkjO0rOQ5byMi.Ye4oKoEa3Ro9llC/.og/at2.uheWG/igi', '2026-11-28 05:58:15', '2026-11-28 05:58:15'),
(64, 'JOHN RB MANALO', 'MULINGBAYAN', '26-1-02593', 'MB BSIT 1-B', 'Male', '26-1-02593@omsu.edu.ph', '$2y$10$92IXUNpkjO0rOQ5byMi.Ye4oKoEa3Ro9llC/.og/at2.uheWG/igi', '2026-11-28 05:58:15', '2026-11-28 05:58:15'),
(65, 'JEIAN CARLO TRILLANA', 'PASCASIO', '26-1-02730', 'MB BSIT 1-B', 'Male', '26-1-02730@omsu.edu.ph', '$2y$10$92IXUNpkjO0rOQ5byMi.Ye4oKoEa3Ro9llC/.og/at2.uheWG/igi', '2026-11-28 05:58:15', '2026-11-28 05:58:15'),
(66, 'JOHN RICH TESALUNA', 'PASCUAL', '26-1-02617', 'MB BSIT 1-B', 'Male', '26-1-02617@omsu.edu.ph', '$2y$10$92IXUNpkjO0rOQ5byMi.Ye4oKoEa3Ro9llC/.og/at2.uheWG/igi', '2026-11-28 05:58:15', '2026-11-28 05:58:15'),
(67, 'ULYMARK GURO', 'PENES', '26-1-02699', 'MB BSIT 1-B', 'Male', '26-1-02699@omsu.edu.ph', '$2y$10$92IXUNpkjO0rOQ5byMi.Ye4oKoEa3Ro9llC/.og/at2.uheWG/igi', '2026-11-28 05:58:15', '2026-11-28 05:58:15'),
(68, 'MARK KEVIN', 'RAMOS', '26-1-02728', 'MB BSIT 1-B', 'Male', '26-1-02728@omsu.edu.ph', '$2y$10$92IXUNpkjO0rOQ5byMi.Ye4oKoEa3Ro9llC/.og/at2.uheWG/igi', '2026-11-28 05:58:15', '2026-11-28 05:58:15'),
(69, 'KAL - EL KENJIE LEONOR', 'ROSALES', '26-1-02739', 'MB BSIT 1-B', 'Male', '26-1-02739@omsu.edu.ph', '$2y$10$92IXUNpkjO0rOQ5byMi.Ye4oKoEa3Ro9llC/.og/at2.uheWG/igi', '2026-11-28 05:58:15', '2026-11-28 05:58:15'),
(70, 'CHRISTIAN CHICHIRITA', 'ROSARIO', '26-1-02700', 'MB BSIT 1-B', 'Male', '26-1-02700@omsu.edu.ph', '$2y$10$92IXUNpkjO0rOQ5byMi.Ye4oKoEa3Ro9llC/.og/at2.uheWG/igi', '2026-11-28 05:58:15', '2026-11-28 05:58:15'),
(71, 'VINZ GERALD RIVERA', 'TAÑECA', '26-1-02685', 'MB BSIT 1-B', 'Male', '26-1-02685@omsu.edu.ph', '$2y$10$92IXUNpkjO0rOQ5byMi.Ye4oKoEa3Ro9llC/.og/at2.uheWG/igi', '2026-11-28 05:58:15', '2026-11-28 05:58:15'),
(72, 'GEROME FELICIANO', 'TEMIO', '26-1-02702', 'MB BSIT 1-B', 'Male', '26-1-02702@omsu.edu.ph', '$2y$10$92IXUNpkjO0rOQ5byMi.Ye4oKoEa3Ro9llC/.og/at2.uheWG/igi', '2026-11-28 05:58:15', '2026-11-28 05:58:15'),
(73, 'JOHN MAVERICK ESPERAR', 'VIAÑA', '26-1-02680', 'MB BSIT 1-B', 'Male', '26-1-02680@omsu.edu.ph', '$2y$10$92IXUNpkjO0rOQ5byMi.Ye4oKoEa3Ro9llC/.og/at2.uheWG/igi', '2026-11-28 05:58:15', '2026-11-28 05:58:15'),
(74, 'KENT LAWRENCE PUA', 'VICTORIO', '26-1-02686', 'MB BSIT 1-B', 'Male', '26-1-02686@omsu.edu.ph', '$2y$10$92IXUNpkjO0rOQ5byMi.Ye4oKoEa3Ro9llC/.og/at2.uheWG/igi', '2026-11-28 05:58:15', '2026-11-28 05:58:15'),
(75, 'PRINCESS MHAY DALISAY', 'ALBO', '26-1-02588', 'MB BSIT 1-B', 'Female', '26-1-02588@omsu.edu.ph', '$2y$10$92IXUNpkjO0rOQ5byMi.Ye4oKoEa3Ro9llC/.og/at2.uheWG/igi', '2026-11-28 05:58:15', '2026-11-28 05:58:15'),
(76, 'PRINCESS LORENZO', 'ARBO', '26-1-02581', 'MB BSIT 1-B', 'Female', '26-1-02581@omsu.edu.ph', '$2y$10$92IXUNpkjO0rOQ5byMi.Ye4oKoEa3Ro9llC/.og/at2.uheWG/igi', '2026-11-28 05:58:15', '2026-11-28 05:58:15'),
(77, 'CHERRY ANN TINDAN', 'BERAMO', '26-1-02729', 'MB BSIT 1-B', 'Female', '26-1-02729@omsu.edu.ph', '$2y$10$92IXUNpkjO0rOQ5byMi.Ye4oKoEa3Ro9llC/.og/at2.uheWG/igi', '2026-11-28 05:58:15', '2026-11-28 05:58:15'),
(78, 'ASHLY JANE JAPON', 'BLANCA', '26-1-02682', 'MB BSIT 1-B', 'Female', '26-1-02682@omsu.edu.ph', '$2y$10$92IXUNpkjO0rOQ5byMi.Ye4oKoEa3Ro9llC/.og/at2.uheWG/igi', '2026-11-28 05:58:15', '2026-11-28 05:58:15'),
(79, 'MICHELLE TINDAY', 'DORADO', '26-1-02719', 'MB BSIT 1-B', 'Female', '26-1-02719@omsu.edu.ph', '$2y$10$92IXUNpkjO0rOQ5byMi.Ye4oKoEa3Ro9llC/.og/at2.uheWG/igi', '2026-11-28 05:58:15', '2026-11-28 05:58:15'),
(80, 'PATRICIA CASSANDRA CASTILLO', 'FAROL', '26-1-02736', 'MB BSIT 1-B', 'Female', '26-1-02736@omsu.edu.ph', '$2y$10$92IXUNpkjO0rOQ5byMi.Ye4oKoEa3Ro9llC/.og/at2.uheWG/igi', '2026-11-28 05:58:15', '2026-11-28 05:58:15'),
(81, 'KRISTELA CAMAE GREGORIO', 'GABAT', '26-1-02576', 'MB BSIT 1-B', 'Female', '26-1-02576@omsu.edu.ph', '$2y$10$92IXUNpkjO0rOQ5byMi.Ye4oKoEa3Ro9llC/.og/at2.uheWG/igi', '2026-11-28 05:58:15', '2026-11-28 05:58:15'),
(82, 'RIZZA MAE ACOSTA', 'LACANDAZO', 'MBO22-IT-00113', 'MB BSIT 1-B', 'Female', 'MBO22-IT-00113@omsu.edu.ph', '$2y$10$92IXUNpkjO0rOQ5byMi.Ye4oKoEa3Ro9llC/.og/at2.uheWG/igi', '2026-11-28 05:58:15', '2026-11-28 05:58:15'),
(83, 'PRINCESS JOYCE VILLAROSA', 'MANUZON', '26-1-02735', 'MB BSIT 1-B', 'Female', '26-1-02735@omsu.edu.ph', '$2y$10$92IXUNpkjO0rOQ5byMi.Ye4oKoEa3Ro9llC/.og/at2.uheWG/igi', '2026-11-28 05:58:15', '2026-11-28 05:58:15'),
(84, 'AIRISH FAITH PATRICIO', 'MEÑA', '26-1-02580', 'MB BSIT 1-B', 'Female', '26-1-02580@omsu.edu.ph', '$2y$10$92IXUNpkjO0rOQ5byMi.Ye4oKoEa3Ro9llC/.og/at2.uheWG/igi', '2026-11-28 05:58:15', '2026-11-28 05:58:15'),
(85, 'CHRISTINE JANE VELASCO', 'OYO-A', '26-1-02589', 'MB BSIT 1-B', 'Female', '26-1-02589@omsu.edu.ph', '$2y$10$92IXUNpkjO0rOQ5byMi.Ye4oKoEa3Ro9llC/.og/at2.uheWG/igi', '2026-11-28 05:58:15', '2026-11-28 05:58:15'),
(86, 'JESSA MAY VILLAR', 'PEDRAZA', '26-1-02577', 'MB BSIT 1-B', 'Female', '26-1-02577@omsu.edu.ph', '$2y$10$92IXUNpkjO0rOQ5byMi.Ye4oKoEa3Ro9llC/.og/at2.uheWG/igi', '2026-11-28 05:58:15', '2026-11-28 05:58:15'),
(87, 'LYKA MARIE SALTERAS', 'RECTO', '26-1-02591', 'MB BSIT 1-B', 'Female', '26-1-02591@omsu.edu.ph', '$2y$10$92IXUNpkjO0rOQ5byMi.Ye4oKoEa3Ro9llC/.og/at2.uheWG/igi', '2026-11-28 05:58:15', '2026-11-28 05:58:15'),
(88, 'CHARIZE JANE ESPALLARDO', 'RIVERA', '26-1-02583', 'MB BSIT 1-B', 'Female', '26-1-02583@omsu.edu.ph', '$2y$10$92IXUNpkjO0rOQ5byMi.Ye4oKoEa3Ro9llC/.og/at2.uheWG/igi', '2026-11-28 05:58:15', '2026-11-28 05:58:15'),
(89, 'ROXETTE JEAN VISILLAS', 'ROSAS', '26-1-02578', 'MB BSIT 1-B', 'Female', '26-1-02578@omsu.edu.ph', '$2y$10$92IXUNpkjO0rOQ5byMi.Ye4oKoEa3Ro9llC/.og/at2.uheWG/igi', '2026-11-28 05:58:15', '2026-11-28 05:58:15'),
(90, 'ELYJANE TIMENIA', 'ROSASIÑAS', '23-1-03851', 'MB BSIT 1-B', 'Female', '23-1-03851@omsu.edu.ph', '$2y$10$92IXUNpkjO0rOQ5byMi.Ye4oKoEa3Ro9llC/.og/at2.uheWG/igi', '2026-11-28 05:58:15', '2026-11-28 05:58:15'),
(91, 'KEY ANN DE JOSE', 'RUBITI', '26-1-02734', 'MB BSIT 1-B', 'Female', '26-1-02734@omsu.edu.ph', '$2y$10$92IXUNpkjO0rOQ5byMi.Ye4oKoEa3Ro9llC/.og/at2.uheWG/igi', '2026-11-28 05:58:15', '2026-11-28 05:58:15'),
(92, 'ANN KATHLEEN BULADO', 'SALES', '26-1-02585', 'MB BSIT 1-B', 'Female', '26-1-02585@omsu.edu.ph', '$2y$10$92IXUNpkjO0rOQ5byMi.Ye4oKoEa3Ro9llC/.og/at2.uheWG/igi', '2026-11-28 05:58:15', '2026-11-28 05:58:15'),
(93, 'TRISHA MAY BACILA', 'SALES', '23-1-03169', 'MB BSIT 1-B', 'Female', '23-1-03169@omsu.edu.ph', '$2y$10$92IXUNpkjO0rOQ5byMi.Ye4oKoEa3Ro9llC/.og/at2.uheWG/igi', '2026-11-28 05:58:15', '2026-11-28 05:58:15'),
(94, 'ANGEL CARLA DEL ROSARIO', 'SALTERAS', '26-1-02733', 'MB BSIT 1-B', 'Female', '26-1-02733@omsu.edu.ph', '$2y$10$92IXUNpkjO0rOQ5byMi.Ye4oKoEa3Ro9llC/.og/at2.uheWG/igi', '2026-11-28 05:58:15', '2026-11-28 05:58:15');
INSERT INTO `students` (`id`, `firstname`, `lastname`, `studentid`, `yearandsection`, `sex`, `email`, `password`, `created_at`, `updated_at`) VALUES
(95, 'PRINCESS JANE MECCA', 'TAGBAK', '26-1-02655', 'MB BSIT 1-B', 'Female', '26-1-02655@omsu.edu.ph', '$2y$10$92IXUNpkjO0rOQ5byMi.Ye4oKoEa3Ro9llC/.og/at2.uheWG/igi', '2026-11-28 05:58:15', '2026-11-28 05:58:15'),
(96, 'KLEIYN LEE ALBESTOR', 'TALIGATOS', '26-1-02594', 'MB BSIT 1-B', 'Female', '26-1-02594@omsu.edu.ph', '$2y$10$92IXUNpkjO0rOQ5byMi.Ye4oKoEa3Ro9llC/.og/at2.uheWG/igi', '2026-11-28 05:58:15', '2026-11-28 05:58:15'),
(97, 'CLEO BEATRIX RAS', 'TANGLAO', '26-1-02732', 'MB BSIT 1-B', 'Female', '26-1-02732@omsu.edu.ph', '$2y$10$92IXUNpkjO0rOQ5byMi.Ye4oKoEa3Ro9llC/.og/at2.uheWG/igi', '2026-11-28 05:58:15', '2026-11-28 05:58:15'),
(98, 'MYRA MAE LICUDAN', 'TAPALES', '26-1-02584', 'MB BSIT 1-B', 'Female', '26-1-02584@omsu.edu.ph', '$2y$10$92IXUNpkjO0rOQ5byMi.Ye4oKoEa3Ro9llC/.og/at2.uheWG/igi', '2026-11-28 05:58:15', '2026-11-28 05:58:15'),
(99, 'IRISH JANE YGAR', 'VALES', '26-1-05375', 'MB BSIT 1-B', 'Female', '26-1-05375@omsu.edu.ph', '$2y$10$92IXUNpkjO0rOQ5byMi.Ye4oKoEa3Ro9llC/.og/at2.uheWG/igi', '2026-11-28 05:58:15', '2026-11-28 05:58:15'),
(100, 'JAMAICA BASA', 'VILLANUEVA', '26-1-02724', 'MB BSIT 1-B', 'Female', '26-1-02724@omsu.edu.ph', '$2y$10$92IXUNpkjO0rOQ5byMi.Ye4oKoEa3Ro9llC/.og/at2.uheWG/igi', '2026-11-28 05:58:15', '2026-11-28 05:58:15'),
(101, 'CHESTER TAPERI', 'ADOPTANTE', '26-1-02720', 'MB BSIT 1-C', 'Male', '26-1-02720@omsu.edu.ph', '$2y$10$92IXUNpkjO0rOQ5byMi.Ye4oKoEa3Ro9llC/.og/at2.uheWG/igi', '2026-11-28 05:58:15', '2026-11-28 05:58:15'),
(102, 'NEL-JOHN MAGALLANES', 'ARCAYOS', '26-1-02662', 'MB BSIT 1-C', 'Male', '26-1-02662@omsu.edu.ph', '$2y$10$92IXUNpkjO0rOQ5byMi.Ye4oKoEa3Ro9llC/.og/at2.uheWG/igi', '2026-11-28 05:58:15', '2026-11-28 05:58:15'),
(103, 'JOHN RENIERR MASALANSAN', 'CONSTANTINO', '26-1-02672', 'MB BSIT 1-C', 'Male', '26-1-02672@omsu.edu.ph', '$2y$10$92IXUNpkjO0rOQ5byMi.Ye4oKoEa3Ro9llC/.og/at2.uheWG/igi', '2026-11-28 05:58:15', '2026-11-28 05:58:15'),
(104, 'JOHN ERICK MAPALO', 'DELA CRUZ', '26-1-02668', 'MB BSIT 1-C', 'Male', '26-1-02668@omsu.edu.ph', '$2y$10$92IXUNpkjO0rOQ5byMi.Ye4oKoEa3Ro9llC/.og/at2.uheWG/igi', '2026-11-28 05:58:15', '2026-11-28 05:58:15'),
(105, 'TEDDY TAMPASON', 'DIALINO', '26-1-02694', 'MB BSIT 1-C', 'Male', '26-1-02694@omsu.edu.ph', '$2y$10$92IXUNpkjO0rOQ5byMi.Ye4oKoEa3Ro9llC/.og/at2.uheWG/igi', '2026-11-28 05:58:15', '2026-11-28 05:58:15'),
(106, 'RICO JOHN SABADO', 'ESQUILLO', '26-1-02635', 'MB BSIT 1-C', 'Male', '26-1-02635@omsu.edu.ph', '$2y$10$92IXUNpkjO0rOQ5byMi.Ye4oKoEa3Ro9llC/.og/at2.uheWG/igi', '2026-11-28 05:58:15', '2026-11-28 05:58:15'),
(107, 'GIAN CARLO TESALONA', 'EVANGELISTA', '26-1-02714', 'MB BSIT 1-C', 'Male', '26-1-02714@omsu.edu.ph', '$2y$10$92IXUNpkjO0rOQ5byMi.Ye4oKoEa3Ro9llC/.og/at2.uheWG/igi', '2026-11-28 05:58:15', '2026-11-28 05:58:15'),
(108, 'JENESIS AQUINO', 'GAMIDO', '26-1-02673', 'MB BSIT 1-C', 'Male', '26-1-02673@omsu.edu.ph', '$2y$10$92IXUNpkjO0rOQ5byMi.Ye4oKoEa3Ro9llC/.og/at2.uheWG/igi', '2026-11-28 05:58:15', '2026-11-28 05:58:15'),
(109, 'DANIEL CORPUZ', 'MARTICIO', '26-1-02698', 'MB BSIT 1-C', 'Male', '26-1-02698@omsu.edu.ph', '$2y$10$92IXUNpkjO0rOQ5byMi.Ye4oKoEa3Ro9llC/.og/at2.uheWG/igi', '2026-11-28 05:58:15', '2026-11-28 05:58:15'),
(110, 'JOHN ALEXIS TEPICO', 'MOCORO', '26-1-02596', 'MB BSIT 1-C', 'Male', '26-1-02596@omsu.edu.ph', '$2y$10$92IXUNpkjO0rOQ5byMi.Ye4oKoEa3Ro9llC/.og/at2.uheWG/igi', '2026-11-28 05:58:15', '2026-11-28 05:58:15'),
(111, 'JOHN LUIS OBALES', 'NAPILAY', '26-1-05378', 'MB BSIT 1-C', 'Male', '26-1-05378@omsu.edu.ph', '$2y$10$92IXUNpkjO0rOQ5byMi.Ye4oKoEa3Ro9llC/.og/at2.uheWG/igi', '2026-11-28 05:58:15', '2026-11-28 05:58:15'),
(112, 'GIL DASHIEL VIOS', 'NOCEDA', '26-1-02715', 'MB BSIT 1-C', 'Male', '26-1-02715@omsu.edu.ph', '$2y$10$92IXUNpkjO0rOQ5byMi.Ye4oKoEa3Ro9llC/.og/at2.uheWG/igi', '2026-11-28 05:58:15', '2026-11-28 05:58:15'),
(113, 'JEFTY LORENZO', 'PABLO', '26-1-02695', 'MB BSIT 1-C', 'Male', '26-1-02695@omsu.edu.ph', '$2y$10$92IXUNpkjO0rOQ5byMi.Ye4oKoEa3Ro9llC/.og/at2.uheWG/igi', '2026-11-28 05:58:15', '2026-11-28 05:58:15'),
(114, 'REYIEL JAY CUMAYAS', 'PILAPIL', '26-1-02718', 'MB BSIT 1-C', 'Male', '26-1-02718@omsu.edu.ph', '$2y$10$92IXUNpkjO0rOQ5byMi.Ye4oKoEa3Ro9llC/.og/at2.uheWG/igi', '2026-11-28 05:58:15', '2026-11-28 05:58:15'),
(115, 'JAYLORD VALENCIA', 'REYES', '26-1-02697', 'MB BSIT 1-C', 'Male', '26-1-02697@omsu.edu.ph', '$2y$10$92IXUNpkjO0rOQ5byMi.Ye4oKoEa3Ro9llC/.og/at2.uheWG/igi', '2026-11-28 05:58:15', '2026-11-28 05:58:15'),
(116, 'VON JEMUEL VILLAR', 'REYES', '26-1-02670', 'MB BSIT 1-C', 'Male', '26-1-02670@omsu.edu.ph', '$2y$10$92IXUNpkjO0rOQ5byMi.Ye4oKoEa3Ro9llC/.og/at2.uheWG/igi', '2026-11-28 05:58:15', '2026-11-28 05:58:15'),
(117, 'JEROME BALAES', 'RONQUILLO', '26-1-02665', 'MB BSIT 1-C', 'Male', '26-1-02665@omsu.edu.ph', '$2y$10$92IXUNpkjO0rOQ5byMi.Ye4oKoEa3Ro9llC/.og/at2.uheWG/igi', '2026-11-28 05:58:15', '2026-11-28 05:58:15'),
(118, 'JERIK ARO', 'ROSALES', '26-1-02674', 'MB BSIT 1-C', 'Male', '26-1-02674@omsu.edu.ph', '$2y$10$92IXUNpkjO0rOQ5byMi.Ye4oKoEa3Ro9llC/.og/at2.uheWG/igi', '2026-11-28 05:58:15', '2026-11-28 05:58:15'),
(119, 'JHON MARK ROQUERO', 'SAMILLANO', '26-1-02667', 'MB BSIT 1-C', 'Male', '26-1-02667@omsu.edu.ph', '$2y$10$92IXUNpkjO0rOQ5byMi.Ye4oKoEa3Ro9llC/.og/at2.uheWG/igi', '2026-11-28 05:58:15', '2026-11-28 05:58:15'),
(120, 'AERON ANGELO DAUZ', 'TAPALES', '26-1-02666', 'MB BSIT 1-C', 'Male', '26-1-02666@omsu.edu.ph', '$2y$10$92IXUNpkjO0rOQ5byMi.Ye4oKoEa3Ro9llC/.og/at2.uheWG/igi', '2026-11-28 05:58:15', '2026-11-28 05:58:15'),
(121, 'JADE IVAN ESTIGOY', 'TAPIA', '26-1-02636', 'MB BSIT 1-C', 'Male', '26-1-02636@omsu.edu.ph', '$2y$10$92IXUNpkjO0rOQ5byMi.Ye4oKoEa3Ro9llC/.og/at2.uheWG/igi', '2026-11-28 05:58:15', '2026-11-28 05:58:15'),
(122, 'JOHN RAYMOND VIROLA', 'VALLESTERO', '26-1-02660', 'MB BSIT 1-C', 'Male', '26-1-02660@omsu.edu.ph', '$2y$10$92IXUNpkjO0rOQ5byMi.Ye4oKoEa3Ro9llC/.og/at2.uheWG/igi', '2026-11-28 05:58:15', '2026-11-28 05:58:15'),
(123, 'JOHN LEE GADON', 'VILLALUNA', '26-1-02661', 'MB BSIT 1-C', 'Male', '26-1-02661@omsu.edu.ph', '$2y$10$92IXUNpkjO0rOQ5byMi.Ye4oKoEa3Ro9llC/.og/at2.uheWG/igi', '2026-11-28 05:58:15', '2026-11-28 05:58:15'),
(124, 'JHOJO SAMBUTAN', 'VILLANUEVA', '26-1-05481', 'MB BSIT 1-C', 'Male', '26-1-05481@omsu.edu.ph', '$2y$10$92IXUNpkjO0rOQ5byMi.Ye4oKoEa3Ro9llC/.og/at2.uheWG/igi', '2026-11-28 05:58:15', '2026-11-28 05:58:15'),
(125, 'RHYZL JZYLLE MONTALBO', 'ALCAIDE', '26-1-02726', 'MB BSIT 1-C', 'Female', '26-1-02726@omsu.edu.ph', '$2y$10$92IXUNpkjO0rOQ5byMi.Ye4oKoEa3Ro9llC/.og/at2.uheWG/igi', '2026-11-28 05:58:15', '2026-11-28 05:58:15'),
(126, 'KRYSTAL MIENE MACATANGAY', 'ARBO', '26-1-02692', 'MB BSIT 1-C', 'Female', '26-1-02692@omsu.edu.ph', '$2y$10$92IXUNpkjO0rOQ5byMi.Ye4oKoEa3Ro9llC/.og/at2.uheWG/igi', '2026-11-28 05:58:15', '2026-11-28 05:58:15'),
(127, 'ELYZA LALONG-ISIP', 'BACSA', '26-1-02691', 'MB BSIT 1-C', 'Female', '26-1-02691@omsu.edu.ph', '$2y$10$92IXUNpkjO0rOQ5byMi.Ye4oKoEa3Ro9llC/.og/at2.uheWG/igi', '2026-11-28 05:58:15', '2026-11-28 05:58:15'),
(128, 'MA. NORBIE ARAJA', 'BANDALES', '26-1-05267', 'MB BSIT 1-C', 'Female', '26-1-05267@omsu.edu.ph', '$2y$10$92IXUNpkjO0rOQ5byMi.Ye4oKoEa3Ro9llC/.og/at2.uheWG/igi', '2026-11-28 05:58:15', '2026-11-28 05:58:15'),
(129, 'MENCH JELSHA SANCHEZ', 'BANTINAN', '26-1-02743', 'MB BSIT 1-C', 'Female', '26-1-02743@omsu.edu.ph', '$2y$10$92IXUNpkjO0rOQ5byMi.Ye4oKoEa3Ro9llC/.og/at2.uheWG/igi', '2026-11-28 05:58:15', '2026-11-28 05:58:15'),
(130, 'MICHELLE BALANZA', 'BERIONG', '26-1-02640', 'MB BSIT 1-C', 'Female', '26-1-02640@omsu.edu.ph', '$2y$10$92IXUNpkjO0rOQ5byMi.Ye4oKoEa3Ro9llC/.og/at2.uheWG/igi', '2026-11-28 05:58:15', '2026-11-28 05:58:15'),
(131, 'ANGELA DELA CRUZ', 'BUNQUIN', '26-1-02696', 'MB BSIT 1-C', 'Female', '26-1-02696@omsu.edu.ph', '$2y$10$92IXUNpkjO0rOQ5byMi.Ye4oKoEa3Ro9llC/.og/at2.uheWG/igi', '2026-11-28 05:58:15', '2026-11-28 05:58:15'),
(132, 'JENNY LOPEZ', 'BUNSUAN', '24-1-05184', 'MB BSIT 1-C', 'Female', '24-1-05184@omsu.edu.ph', '$2y$10$92IXUNpkjO0rOQ5byMi.Ye4oKoEa3Ro9llC/.og/at2.uheWG/igi', '2026-11-28 05:58:15', '2026-11-28 05:58:15'),
(133, 'JESSA LOPEZ', 'BUNSUAN', '24-1-05185', 'MB BSIT 1-C', 'Female', '24-1-05185@omsu.edu.ph', '$2y$10$92IXUNpkjO0rOQ5byMi.Ye4oKoEa3Ro9llC/.og/at2.uheWG/igi', '2026-11-28 05:58:15', '2026-11-28 05:58:15'),
(134, 'ERICCKA PARISAN', 'CARCULAN', '26-1-02748', 'MB BSIT 1-C', 'Female', '26-1-02748@omsu.edu.ph', '$2y$10$92IXUNpkjO0rOQ5byMi.Ye4oKoEa3Ro9llC/.og/at2.uheWG/igi', '2026-11-28 05:58:15', '2026-11-28 05:58:15'),
(135, 'ANGELA BELANGEL', 'CASTILLO', '26-1-02652', 'MB BSIT 1-C', 'Female', '26-1-02652@omsu.edu.ph', '$2y$10$92IXUNpkjO0rOQ5byMi.Ye4oKoEa3Ro9llC/.og/at2.uheWG/igi', '2026-11-28 05:58:15', '2026-11-28 05:58:15'),
(136, 'TRISHA ALAINE GUARIN', 'CORTUNA', '26-1-02684', 'MB BSIT 1-C', 'Female', '26-1-02684@omsu.edu.ph', '$2y$10$92IXUNpkjO0rOQ5byMi.Ye4oKoEa3Ro9llC/.og/at2.uheWG/igi', '2026-11-28 05:58:15', '2026-11-28 05:58:15'),
(137, 'SHERLIZA FAYE', 'DAMPITAN', '26-1-02693', 'MB BSIT 1-C', 'Female', '26-1-02693@omsu.edu.ph', '$2y$10$92IXUNpkjO0rOQ5byMi.Ye4oKoEa3Ro9llC/.og/at2.uheWG/igi', '2026-11-28 05:58:15', '2026-11-28 05:58:15'),
(138, 'JULIA POSTO', 'DIMAPALTAN', '26-1-02690', 'MB BSIT 1-C', 'Female', '26-1-02690@omsu.edu.ph', '$2y$10$92IXUNpkjO0rOQ5byMi.Ye4oKoEa3Ro9llC/.og/at2.uheWG/igi', '2026-11-28 05:58:15', '2026-11-28 05:58:15'),
(139, 'IRA MAE LIPATA', 'FUENTES', '26-1-02703', 'MB BSIT 1-C', 'Female', '26-1-02703@omsu.edu.ph', '$2y$10$92IXUNpkjO0rOQ5byMi.Ye4oKoEa3Ro9llC/.og/at2.uheWG/igi', '2026-11-28 05:58:15', '2026-11-28 05:58:15'),
(140, 'JENNYLENE GURO', 'MARIANO', '26-1-02675', 'MB BSIT 1-C', 'Female', '26-1-02675@omsu.edu.ph', '$2y$10$92IXUNpkjO0rOQ5byMi.Ye4oKoEa3Ro9llC/.og/at2.uheWG/igi', '2026-11-28 05:58:15', '2026-11-28 05:58:15'),
(141, 'ANGELIE GARIGUEZ', 'MARQUINA', '26-1-02758', 'MB BSIT 1-C', 'Female', '26-1-02758@omsu.edu.ph', '$2y$10$92IXUNpkjO0rOQ5byMi.Ye4oKoEa3Ro9llC/.og/at2.uheWG/igi', '2026-11-28 05:58:15', '2026-11-28 05:58:15'),
(142, 'MICA ROSE ALFONSO', 'PLAZA', '26-1-02749', 'MB BSIT 1-C', 'Female', '26-1-02749@omsu.edu.ph', '$2y$10$92IXUNpkjO0rOQ5byMi.Ye4oKoEa3Ro9llC/.og/at2.uheWG/igi', '2026-11-28 05:58:15', '2026-11-28 05:58:15'),
(143, 'ANNA MARIE MANILA', 'ROGA', '26-1-02631', 'MB BSIT 1-C', 'Female', '26-1-02631@omsu.edu.ph', '$2y$10$92IXUNpkjO0rOQ5byMi.Ye4oKoEa3Ro9llC/.og/at2.uheWG/igi', '2026-11-28 05:58:15', '2026-11-28 05:58:15'),
(144, 'JHERLEIN INOGACIO', 'SALES', '26-1-02676', 'MB BSIT 1-C', 'Female', '26-1-02676@omsu.edu.ph', '$2y$10$92IXUNpkjO0rOQ5byMi.Ye4oKoEa3Ro9llC/.og/at2.uheWG/igi', '2026-11-28 05:58:15', '2026-11-28 05:58:15'),
(145, 'MARIELLE LITERAL', 'SERNA', '26-1-02609', 'MB BSIT 1-C', 'Female', '26-1-02609@omsu.edu.ph', '$2y$10$92IXUNpkjO0rOQ5byMi.Ye4oKoEa3Ro9llC/.og/at2.uheWG/igi', '2026-11-28 05:58:15', '2026-11-28 05:58:15'),
(146, 'JHANELLE KC FLORES', 'TAÑEDO', '26-1-02689', 'MB BSIT 1-C', 'Female', '26-1-02689@omsu.edu.ph', '$2y$10$92IXUNpkjO0rOQ5byMi.Ye4oKoEa3Ro9llC/.og/at2.uheWG/igi', '2026-11-28 05:58:15', '2026-11-28 05:58:15'),
(147, 'KHYLLE CHRISTINE ACERON', 'TENDIDO', '26-1-02688', 'MB BSIT 1-C', 'Female', '26-1-02688@omsu.edu.ph', '$2y$10$92IXUNpkjO0rOQ5byMi.Ye4oKoEa3Ro9llC/.og/at2.uheWG/igi', '2026-11-28 05:58:15', '2026-11-28 05:58:15'),
(148, 'JOVELYN PARISAN', 'VILLANUEVA', '26-1-04838', 'MB BSIT 1-C', 'Female', '26-1-04838@omsu.edu.ph', '$2y$10$92IXUNpkjO0rOQ5byMi.Ye4oKoEa3Ro9llC/.og/at2.uheWG/igi', '2026-11-28 05:58:15', '2026-11-28 05:58:15'),
(149, 'ROWEN ALASTRE', 'VILLEGAS', '26-1-02687', 'MB BSIT 1-C', 'Female', '26-1-02687@omsu.edu.ph', '$2y$10$92IXUNpkjO0rOQ5byMi.Ye4oKoEa3Ro9llC/.og/at2.uheWG/igi', '2026-11-28 05:58:15', '2026-11-28 05:58:15'),
(150, 'ANDELO CABRESTANTE', 'AGROMERAN', '26-1-02627', 'MB BSIT 1-D', 'Male', '26-1-02627@omsu.edu.ph', '$2y$10$92IXUNpkjO0rOQ5byMi.Ye4oKoEa3Ro9llC/.og/at2.uheWG/igi', '2026-11-28 05:58:15', '2026-11-28 05:58:15'),
(151, 'RENZ AERON DELA FUENTE', 'BERNABE', '26-1-02624', 'MB BSIT 1-D', 'Male', '26-1-02624@omsu.edu.ph', '$2y$10$92IXUNpkjO0rOQ5byMi.Ye4oKoEa3Ro9llC/.og/at2.uheWG/igi', '2026-11-28 05:58:15', '2026-11-28 05:58:15'),
(152, 'GIAN JETHRO', 'BUÑAG', '26-1-02623', 'MB BSIT 1-D', 'Male', '26-1-02623@omsu.edu.ph', '$2y$10$92IXUNpkjO0rOQ5byMi.Ye4oKoEa3Ro9llC/.og/at2.uheWG/igi', '2026-11-28 05:58:15', '2026-11-28 05:58:15'),
(153, 'JAMES MENDOZA', 'CATAYTAY', '26-1-02625', 'MB BSIT 1-D', 'Male', '26-1-02625@omsu.edu.ph', '$2y$10$92IXUNpkjO0rOQ5byMi.Ye4oKoEa3Ro9llC/.og/at2.uheWG/igi', '2026-11-28 05:58:15', '2026-11-28 05:58:15'),
(154, 'CONRAD JOHN WILSON ALCAIDE', 'CUSTODIO', '26-1-02597', 'MB BSIT 1-D', 'Male', '26-1-02597@omsu.edu.ph', '$2y$10$92IXUNpkjO0rOQ5byMi.Ye4oKoEa3Ro9llC/.og/at2.uheWG/igi', '2026-11-28 05:58:15', '2026-11-28 05:58:15'),
(155, 'JOLO ARILE', 'DAMIRAY', '24-1-05191', 'MB BSIT 1-D', 'Male', '24-1-05191@omsu.edu.ph', '$2y$10$92IXUNpkjO0rOQ5byMi.Ye4oKoEa3Ro9llC/.og/at2.uheWG/igi', '2026-11-28 05:58:15', '2026-11-28 05:58:15'),
(156, 'RYOCHEN LAWIG', 'DANTAYANA', '26-1-02619', 'MB BSIT 1-D', 'Male', '26-1-02619@omsu.edu.ph', '$2y$10$92IXUNpkjO0rOQ5byMi.Ye4oKoEa3Ro9llC/.og/at2.uheWG/igi', '2026-11-28 05:58:15', '2026-11-28 05:58:15'),
(157, 'JHON CRISTOPHER CATAYTAY', 'DE GUITO', '26-1-02622', 'MB BSIT 1-D', 'Male', '26-1-02622@omsu.edu.ph', '$2y$10$92IXUNpkjO0rOQ5byMi.Ye4oKoEa3Ro9llC/.og/at2.uheWG/igi', '2026-11-28 05:58:15', '2026-11-28 05:58:15'),
(158, 'ERJIM GUANSING', 'FERNANDO', '26-1-05373', 'MB BSIT 1-D', 'Male', '26-1-05373@omsu.edu.ph', '$2y$10$92IXUNpkjO0rOQ5byMi.Ye4oKoEa3Ro9llC/.og/at2.uheWG/igi', '2026-11-28 05:58:15', '2026-11-28 05:58:15'),
(159, 'JORREN EVANGELISTA', 'FLORES', '26-1-02630', 'MB BSIT 1-D', 'Male', '26-1-02630@omsu.edu.ph', '$2y$10$92IXUNpkjO0rOQ5byMi.Ye4oKoEa3Ro9llC/.og/at2.uheWG/igi', '2026-11-28 05:58:15', '2026-11-28 05:58:15'),
(160, 'GRIFFEY TANGLAO', 'GABA', '26-1-02620', 'MB BSIT 1-D', 'Male', '26-1-02620@omsu.edu.ph', '$2y$10$92IXUNpkjO0rOQ5byMi.Ye4oKoEa3Ro9llC/.og/at2.uheWG/igi', '2026-11-28 05:58:15', '2026-11-28 05:58:15'),
(161, 'REYMALOU AMRAD', 'GENEROSO', '26-1-02744', 'MB BSIT 1-D', 'Male', '26-1-02744@omsu.edu.ph', '$2y$10$92IXUNpkjO0rOQ5byMi.Ye4oKoEa3Ro9llC/.og/at2.uheWG/igi', '2026-11-28 05:58:15', '2026-11-28 05:58:15'),
(162, 'JOHN ANDREI NENOLIA', 'HILOT', '26-1-02587', 'MB BSIT 1-D', 'Male', '26-1-02587@omsu.edu.ph', '$2y$10$92IXUNpkjO0rOQ5byMi.Ye4oKoEa3Ro9llC/.og/at2.uheWG/igi', '2026-11-28 05:58:15', '2026-11-28 05:58:15'),
(163, 'AXCEL JUDE DIOSO', 'LASQUITE', '26-1-02626', 'MB BSIT 1-D', 'Male', '26-1-02626@omsu.edu.ph', '$2y$10$92IXUNpkjO0rOQ5byMi.Ye4oKoEa3Ro9llC/.og/at2.uheWG/igi', '2026-11-28 05:58:15', '2026-11-28 05:58:15'),
(164, 'JADE LORENZO', 'OSCADO', '26-1-02586', 'MB BSIT 1-D', 'Male', '26-1-02586@omsu.edu.ph', '$2y$10$92IXUNpkjO0rOQ5byMi.Ye4oKoEa3Ro9llC/.og/at2.uheWG/igi', '2026-11-28 05:58:15', '2026-11-28 05:58:15'),
(165, 'JAYLO SALVADOR', 'PANTILO', '26-1-02664', 'MB BSIT 1-D', 'Male', '26-1-02664@omsu.edu.ph', '$2y$10$92IXUNpkjO0rOQ5byMi.Ye4oKoEa3Ro9llC/.og/at2.uheWG/igi', '2026-11-28 05:58:15', '2026-11-28 05:58:15'),
(166, 'ISMAEL MAMILDANG', 'PARISAN', '26-1-02600', 'MB BSIT 1-D', 'Male', '26-1-02600@omsu.edu.ph', '$2y$10$92IXUNpkjO0rOQ5byMi.Ye4oKoEa3Ro9llC/.og/at2.uheWG/igi', '2026-11-28 05:58:15', '2026-11-28 05:58:15'),
(167, 'ARVEE JAY SADURAL', 'SALAZAR', '26-1-02629', 'MB BSIT 1-D', 'Male', '26-1-02629@omsu.edu.ph', '$2y$10$92IXUNpkjO0rOQ5byMi.Ye4oKoEa3Ro9llC/.og/at2.uheWG/igi', '2026-11-28 05:58:15', '2026-11-28 05:58:15'),
(168, 'MARK JERWIN RICO', 'SANCHEZ', '26-1-03288', 'MB BSIT 1-D', 'Male', '26-1-03288@omsu.edu.ph', '$2y$10$92IXUNpkjO0rOQ5byMi.Ye4oKoEa3Ro9llC/.og/at2.uheWG/igi', '2026-11-28 05:58:15', '2026-11-28 05:58:15'),
(169, 'ARVIN DATILES', 'TAÑALA', '26-1-02618', 'MB BSIT 1-D', 'Male', '26-1-02618@omsu.edu.ph', '$2y$10$92IXUNpkjO0rOQ5byMi.Ye4oKoEa3Ro9llC/.og/at2.uheWG/igi', '2026-11-28 05:58:15', '2026-11-28 05:58:15'),
(170, 'MARK ANTHONY FULGAR', 'UCOL', '26-1-02566', 'MB BSIT 1-D', 'Male', '26-1-02566@omsu.edu.ph', '$2y$10$92IXUNpkjO0rOQ5byMi.Ye4oKoEa3Ro9llC/.og/at2.uheWG/igi', '2026-11-28 05:58:15', '2026-11-28 05:58:15'),
(171, 'KING PARCO', 'ULAYAO', '26-1-02621', 'MB BSIT 1-D', 'Male', '26-1-02621@omsu.edu.ph', '$2y$10$92IXUNpkjO0rOQ5byMi.Ye4oKoEa3Ro9llC/.og/at2.uheWG/igi', '2026-11-28 05:58:15', '2026-11-28 05:58:15'),
(172, 'JOHN LESTER REYES', 'VILLARES', '24-1-04294', 'MB BSIT 1-D', 'Male', '24-1-04294@omsu.edu.ph', '$2y$10$92IXUNpkjO0rOQ5byMi.Ye4oKoEa3Ro9llC/.og/at2.uheWG/igi', '2026-11-28 05:58:15', '2026-11-28 05:58:15'),
(173, 'JOANA', 'ANIBAN', '26-1-02645', 'MB BSIT 1-D', 'Female', '26-1-02645@omsu.edu.ph', '$2y$10$92IXUNpkjO0rOQ5byMi.Ye4oKoEa3Ro9llC/.og/at2.uheWG/igi', '2026-11-28 05:58:15', '2026-11-28 05:58:15'),
(174, 'KATHLYN SUICO', 'ARIATE', '26-1-02628', 'MB BSIT 1-D', 'Female', '26-1-02628@omsu.edu.ph', '$2y$10$92IXUNpkjO0rOQ5byMi.Ye4oKoEa3Ro9llC/.og/at2.uheWG/igi', '2026-11-28 05:58:15', '2026-11-28 05:58:15'),
(175, 'APPLE JOY RABINO', 'ARIZALA', '26-1-02639', 'MB BSIT 1-D', 'Female', '26-1-02639@omsu.edu.ph', '$2y$10$92IXUNpkjO0rOQ5byMi.Ye4oKoEa3Ro9llC/.og/at2.uheWG/igi', '2026-11-28 05:58:15', '2026-11-28 05:58:15'),
(176, 'ARIANNE JOYCE TECSON', 'BANDALES', '26-1-02649', 'MB BSIT 1-D', 'Female', '26-1-02649@omsu.edu.ph', '$2y$10$92IXUNpkjO0rOQ5byMi.Ye4oKoEa3Ro9llC/.og/at2.uheWG/igi', '2026-11-28 05:58:15', '2026-11-28 05:58:15'),
(177, 'TRIXIE MAE GOLINGAN', 'CABRERA', '25-1-01732', 'MB BSIT 1-D', 'Female', '25-1-01732@omsu.edu.ph', '$2y$10$92IXUNpkjO0rOQ5byMi.Ye4oKoEa3Ro9llC/.og/at2.uheWG/igi', '2026-11-28 05:58:15', '2026-11-28 05:58:15'),
(178, 'MICHELLE MARRIANO', 'CARCULAN', '26-1-03284', 'MB BSIT 1-D', 'Female', '26-1-03284@omsu.edu.ph', '$2y$10$92IXUNpkjO0rOQ5byMi.Ye4oKoEa3Ro9llC/.og/at2.uheWG/igi', '2026-11-28 05:58:15', '2026-11-28 05:58:15'),
(179, 'MILDRED REYES', 'CRISOSTOMO', '26-1-02653', 'MB BSIT 1-D', 'Female', '26-1-02653@omsu.edu.ph', '$2y$10$92IXUNpkjO0rOQ5byMi.Ye4oKoEa3Ro9llC/.og/at2.uheWG/igi', '2026-11-28 05:58:15', '2026-11-28 05:58:15'),
(180, 'JULIA ZAPATA', 'DIANZON', '26-1-02644', 'MB BSIT 1-D', 'Female', '26-1-02644@omsu.edu.ph', '$2y$10$92IXUNpkjO0rOQ5byMi.Ye4oKoEa3Ro9llC/.og/at2.uheWG/igi', '2026-11-28 05:58:15', '2026-11-28 05:58:15'),
(181, 'AHZIEL BASIT', 'GRAGASIN', '26-1-02657', 'MB BSIT 1-D', 'Female', '26-1-02657@omsu.edu.ph', '$2y$10$92IXUNpkjO0rOQ5byMi.Ye4oKoEa3Ro9llC/.og/at2.uheWG/igi', '2026-11-28 05:58:15', '2026-11-28 05:58:15'),
(182, 'NODILYN ANTIPOLO', 'HERES', '23-1-03427', 'MB BSIT 1-D', 'Female', '23-1-03427@omsu.edu.ph', '$2y$10$92IXUNpkjO0rOQ5byMi.Ye4oKoEa3Ro9llC/.og/at2.uheWG/igi', '2026-11-28 05:58:15', '2026-11-28 05:58:15'),
(183, 'KIEHL ALTHEA RAMIREZ', 'LOTERIÑA', '26-1-02643', 'MB BSIT 1-D', 'Female', '26-1-02643@omsu.edu.ph', '$2y$10$92IXUNpkjO0rOQ5byMi.Ye4oKoEa3Ro9llC/.og/at2.uheWG/igi', '2026-11-28 05:58:15', '2026-11-28 05:58:15'),
(184, 'MICHELLE ANN LALONGISIP', 'MORENO', '26-1-02638', 'MB BSIT 1-D', 'Female', '26-1-02638@omsu.edu.ph', '$2y$10$92IXUNpkjO0rOQ5byMi.Ye4oKoEa3Ro9llC/.og/at2.uheWG/igi', '2026-11-28 05:58:15', '2026-11-28 05:58:15'),
(185, 'KRISTINE KATE GUTIERREZ', 'NAA', '26-1-02641', 'MB BSIT 1-D', 'Female', '26-1-02641@omsu.edu.ph', '$2y$10$92IXUNpkjO0rOQ5byMi.Ye4oKoEa3Ro9llC/.og/at2.uheWG/igi', '2026-11-28 05:58:15', '2026-11-28 05:58:15'),
(186, 'STEFANY JOY SORIANO', 'NATIVIDAD', '26-1-02757', 'MB BSIT 1-D', 'Female', '26-1-02757@omsu.edu.ph', '$2y$10$92IXUNpkjO0rOQ5byMi.Ye4oKoEa3Ro9llC/.og/at2.uheWG/igi', '2026-11-28 05:58:15', '2026-11-28 05:58:15'),
(187, 'ANNA NEÑA FERNANDO', 'PAMANILAY', '26-1-02659', 'MB BSIT 1-D', 'Female', '26-1-02659@omsu.edu.ph', '$2y$10$92IXUNpkjO0rOQ5byMi.Ye4oKoEa3Ro9llC/.og/at2.uheWG/igi', '2026-11-28 05:58:15', '2026-11-28 05:58:15'),
(188, 'CARMINA PACIFICO', 'PANAGSAGAN', 'MBO16-IT-0087', 'MB BSIT 1-D', 'Female', 'MBO16-IT-0087@omsu.edu.ph', '$2y$10$92IXUNpkjO0rOQ5byMi.Ye4oKoEa3Ro9llC/.og/at2.uheWG/igi', '2026-11-28 05:58:15', '2026-11-28 05:58:15');
INSERT INTO `students` (`id`, `firstname`, `lastname`, `studentid`, `yearandsection`, `sex`, `email`, `password`, `created_at`, `updated_at`) VALUES
(189, 'JESSICA SANDRA DELA VIRGEN', 'PATOY', '26-1-02658', 'MB BSIT 1-D', 'Female', '26-1-02658@omsu.edu.ph', '$2y$10$92IXUNpkjO0rOQ5byMi.Ye4oKoEa3Ro9llC/.og/at2.uheWG/igi', '2026-11-28 05:58:15', '2026-11-28 05:58:15'),
(190, 'KIM LESHLY ABON', 'PISOS', '26-1-02646', 'MB BSIT 1-D', 'Female', '26-1-02646@omsu.edu.ph', '$2y$10$92IXUNpkjO0rOQ5byMi.Ye4oKoEa3Ro9llC/.og/at2.uheWG/igi', '2026-11-28 05:58:15', '2026-11-28 05:58:15'),
(191, 'BLESSED PRINCESS IBABAO', 'RAGODON', '26-1-02642', 'MB BSIT 1-D', 'Female', '26-1-02642@omsu.edu.ph', '$2y$10$92IXUNpkjO0rOQ5byMi.Ye4oKoEa3Ro9llC/.og/at2.uheWG/igi', '2026-11-28 05:58:15', '2026-11-28 05:58:15'),
(192, 'REALYN ROSITE', 'RIVERA', '26-1-02648', 'MB BSIT 1-D', 'Female', '26-1-02648@omsu.edu.ph', '$2y$10$92IXUNpkjO0rOQ5byMi.Ye4oKoEa3Ro9llC/.og/at2.uheWG/igi', '2026-11-28 05:58:15', '2026-11-28 05:58:15'),
(193, 'LAIZA CORTEZ', 'SALTERAS', '26-1-02637', 'MB BSIT 1-D', 'Female', '26-1-02637@omsu.edu.ph', '$2y$10$92IXUNpkjO0rOQ5byMi.Ye4oKoEa3Ro9llC/.og/at2.uheWG/igi', '2026-11-28 05:58:15', '2026-11-28 05:58:15'),
(194, 'BABY ROSE DELA CRUZ', 'SARON', '26-1-05379', 'MB BSIT 1-D', 'Female', '26-1-05379@omsu.edu.ph', '$2y$10$92IXUNpkjO0rOQ5byMi.Ye4oKoEa3Ro9llC/.og/at2.uheWG/igi', '2026-11-28 05:58:15', '2026-11-28 05:58:15'),
(195, 'MAYBELLE PARISAN', 'SINIGMAYON', '26-1-02651', 'MB BSIT 1-D', 'Female', '26-1-02651@omsu.edu.ph', '$2y$10$92IXUNpkjO0rOQ5byMi.Ye4oKoEa3Ro9llC/.og/at2.uheWG/igi', '2026-11-28 05:58:15', '2026-11-28 05:58:15'),
(196, 'PRINCESS MAE RECTO', 'TADENA', '26-1-02656', 'MB BSIT 1-D', 'Female', '26-1-02656@omsu.edu.ph', '$2y$10$92IXUNpkjO0rOQ5byMi.Ye4oKoEa3Ro9llC/.og/at2.uheWG/igi', '2026-11-28 05:58:15', '2026-11-28 05:58:15'),
(197, 'SHIRLYN MARIÑO', 'TANGLAO', '26-1-04835', 'MB BSIT 1-D', 'Female', '26-1-04835@omsu.edu.ph', '$2y$10$92IXUNpkjO0rOQ5byMi.Ye4oKoEa3Ro9llC/.og/at2.uheWG/igi', '2026-11-28 05:58:15', '2026-11-28 05:58:15'),
(198, 'PRINCESS SARAH RABIANO', 'VENTURERO', '26-1-02647', 'MB BSIT 1-D', 'Female', '26-1-02647@omsu.edu.ph', '$2y$10$92IXUNpkjO0rOQ5byMi.Ye4oKoEa3Ro9llC/.og/at2.uheWG/igi', '2026-11-28 05:58:15', '2026-11-28 05:58:15'),
(199, 'MARIA CHESEL MASANGKAY', 'VILLAROZA', '26-1-03285', 'MB BSIT 1-D', 'Female', '26-1-03285@omsu.edu.ph', '$2y$10$92IXUNpkjO0rOQ5byMi.Ye4oKoEa3Ro9llC/.og/at2.uheWG/igi', '2026-11-28 05:58:15', '2026-11-28 05:58:15'),
(200, 'SAFRULLAH ESMAIL', 'ALILANG', '26-1-03292', 'MB BSIT 1-E', 'Male', '26-1-03292@omsu.edu.ph', '$2y$10$92IXUNpkjO0rOQ5byMi.Ye4oKoEa3Ro9llC/.og/at2.uheWG/igi', '2026-11-28 05:58:15', '2026-11-28 05:58:15'),
(201, 'DON EUGENE REYES', 'CANDAVA', '26-1-03860', 'MB BSIT 1-E', 'Male', '26-1-03860@omsu.edu.ph', '$2y$10$92IXUNpkjO0rOQ5byMi.Ye4oKoEa3Ro9llC/.og/at2.uheWG/igi', '2026-11-28 05:58:15', '2026-11-28 05:58:15'),
(202, 'CHRISTIAN JAMES MAHINAY', 'DE GUITO', '26-1-03701', 'MB BSIT 1-E', 'Male', '26-1-03701@omsu.edu.ph', '$2y$10$92IXUNpkjO0rOQ5byMi.Ye4oKoEa3Ro9llC/.og/at2.uheWG/igi', '2026-11-28 05:58:15', '2026-11-28 05:58:15'),
(203, 'JOSHUA MARASIGAN', 'DELA ROSA', '26-1-03703', 'MB BSIT 1-E', 'Male', '26-1-03703@omsu.edu.ph', '$2y$10$92IXUNpkjO0rOQ5byMi.Ye4oKoEa3Ro9llC/.og/at2.uheWG/igi', '2026-11-28 05:58:15', '2026-11-28 05:58:15'),
(204, 'ARNOLD JR, REYES', 'ESPINAS', '26-1-03336', 'MB BSIT 1-E', 'Male', '26-1-03336@omsu.edu.ph', '$2y$10$92IXUNpkjO0rOQ5byMi.Ye4oKoEa3Ro9llC/.og/at2.uheWG/igi', '2026-11-28 05:58:15', '2026-11-28 05:58:15'),
(205, 'RUSEL DIEGO TAMAYO', 'GARCIA', 'MBO22-IT-00082', 'MB BSIT 1-E', 'Male', 'MBO22-IT-00082@omsu.edu.ph', '$2y$10$92IXUNpkjO0rOQ5byMi.Ye4oKoEa3Ro9llC/.og/at2.uheWG/igi', '2026-11-28 05:58:15', '2026-11-28 05:58:15'),
(206, 'ASREL JAMES DORADO', 'MASANGKAY', '26-1-03291', 'MB BSIT 1-E', 'Male', '26-1-03291@omsu.edu.ph', '$2y$10$92IXUNpkjO0rOQ5byMi.Ye4oKoEa3Ro9llC/.og/at2.uheWG/igi', '2026-11-28 05:58:15', '2026-11-28 05:58:15'),
(207, 'JUDE MICHAEL VENTURA', 'PALOMAR', '25-2-05735', 'MB BSIT 1-E', 'Male', '25-2-05735@omsu.edu.ph', '$2y$10$92IXUNpkjO0rOQ5byMi.Ye4oKoEa3Ro9llC/.og/at2.uheWG/igi', '2026-11-28 05:58:15', '2026-11-28 05:58:15'),
(208, 'JOHNMARK DAVE VILLAN', 'ROSETE', '26-1-03702', 'MB BSIT 1-E', 'Male', '26-1-03702@omsu.edu.ph', '$2y$10$92IXUNpkjO0rOQ5byMi.Ye4oKoEa3Ro9llC/.og/at2.uheWG/igi', '2026-11-28 05:58:15', '2026-11-28 05:58:15'),
(209, 'EDCEL CONCEPCION', 'RUBIO', '26-1-03286', 'MB BSIT 1-E', 'Male', '26-1-03286@omsu.edu.ph', '$2y$10$92IXUNpkjO0rOQ5byMi.Ye4oKoEa3Ro9llC/.og/at2.uheWG/igi', '2026-11-28 05:58:15', '2026-11-28 05:58:15'),
(210, 'RANDOLPH DELA VIRGIN', 'SERRA', '26-1-03335', 'MB BSIT 1-E', 'Male', '26-1-03335@omsu.edu.ph', '$2y$10$92IXUNpkjO0rOQ5byMi.Ye4oKoEa3Ro9llC/.og/at2.uheWG/igi', '2026-11-28 05:58:15', '2026-11-28 05:58:15'),
(211, 'PRINCE RUZZEL GERON', 'VALENCIA', '26-1-03023', 'MB BSIT 1-E', 'Male', '26-1-03023@omsu.edu.ph', '$2y$10$92IXUNpkjO0rOQ5byMi.Ye4oKoEa3Ro9llC/.og/at2.uheWG/igi', '2026-11-28 05:58:15', '2026-11-28 05:58:15'),
(212, 'BRYAN TAÑEDO', 'VICENCIO', '25-1-01356', 'MB BSIT 1-E', 'Male', '25-1-01356@omsu.edu.ph', '$2y$10$92IXUNpkjO0rOQ5byMi.Ye4oKoEa3Ro9llC/.og/at2.uheWG/igi', '2026-11-28 05:58:15', '2026-11-28 05:58:15'),
(213, 'DWIGHT BRENDAN GUNA', 'VILLARIN', '26-1-03705', 'MB BSIT 1-E', 'Male', '26-1-03705@omsu.edu.ph', '$2y$10$92IXUNpkjO0rOQ5byMi.Ye4oKoEa3Ro9llC/.og/at2.uheWG/igi', '2026-11-28 05:58:15', '2026-11-28 05:58:15'),
(214, 'JAYDEN JAMES LAMBOSON', 'VILLAROSA', '26-1-03704', 'MB BSIT 1-E', 'Male', '26-1-03704@omsu.edu.ph', '$2y$10$92IXUNpkjO0rOQ5byMi.Ye4oKoEa3Ro9llC/.og/at2.uheWG/igi', '2026-11-28 05:58:15', '2026-11-28 05:58:15'),
(215, 'LENARD BARON', 'YBANEZ', '26-1-03706', 'MB BSIT 1-E', 'Male', '26-1-03706@omsu.edu.ph', '$2y$10$92IXUNpkjO0rOQ5byMi.Ye4oKoEa3Ro9llC/.og/at2.uheWG/igi', '2026-11-28 05:58:15', '2026-11-28 05:58:15'),
(216, 'PATRICK TANEO', 'ZAPATA', 'MBO22-IT-00089', 'MB BSIT 1-E', 'Male', 'MBO22-IT-00089@omsu.edu.ph', '$2y$10$92IXUNpkjO0rOQ5byMi.Ye4oKoEa3Ro9llC/.og/at2.uheWG/igi', '2026-11-28 05:58:15', '2026-11-28 05:58:15'),
(217, 'LEZLY SOPHIA AGUILAR', 'ABARQUEZ', '26-1-03338', 'MB BSIT 1-E', 'Female', '26-1-03338@omsu.edu.ph', '$2y$10$92IXUNpkjO0rOQ5byMi.Ye4oKoEa3Ro9llC/.og/at2.uheWG/igi', '2026-11-28 05:58:15', '2026-11-28 05:58:15'),
(218, 'PAULINE BOLASCO', 'AGUILAR', '26-1-05124', 'MB BSIT 1-E', 'Female', '26-1-05124@omsu.edu.ph', '$2y$10$92IXUNpkjO0rOQ5byMi.Ye4oKoEa3Ro9llC/.og/at2.uheWG/igi', '2026-11-28 05:58:15', '2026-11-28 05:58:15'),
(219, 'CRYSTAL HANNAH BARCENA', 'ALABADO', '26-1-02753', 'MB BSIT 1-E', 'Female', '26-1-02753@omsu.edu.ph', '$2y$10$92IXUNpkjO0rOQ5byMi.Ye4oKoEa3Ro9llC/.og/at2.uheWG/igi', '2026-11-28 05:58:15', '2026-11-28 05:58:15'),
(220, 'JAYCEL SAULONG', 'BARTOLO', '26-1-02738', 'MB BSIT 1-E', 'Female', '26-1-02738@omsu.edu.ph', '$2y$10$92IXUNpkjO0rOQ5byMi.Ye4oKoEa3Ro9llC/.og/at2.uheWG/igi', '2026-11-28 05:58:15', '2026-11-28 05:58:15'),
(221, 'JENNYLYN REGUDO', 'BORJE', '25-1-02270', 'MB BSIT 1-E', 'Female', '25-1-02270@omsu.edu.ph', '$2y$10$92IXUNpkjO0rOQ5byMi.Ye4oKoEa3Ro9llC/.og/at2.uheWG/igi', '2026-11-28 05:58:15', '2026-11-28 05:58:15'),
(222, 'PRINCESS JANE IGNACIO', 'CAHILO', '26-1-03708', 'MB BSIT 1-E', 'Female', '26-1-03708@omsu.edu.ph', '$2y$10$92IXUNpkjO0rOQ5byMi.Ye4oKoEa3Ro9llC/.og/at2.uheWG/igi', '2026-11-28 05:58:15', '2026-11-28 05:58:15'),
(223, 'CRIZZA DEANE ESHLEY ROLE', 'DE JESUS', '26-1-03707', 'MB BSIT 1-E', 'Female', '26-1-03707@omsu.edu.ph', '$2y$10$92IXUNpkjO0rOQ5byMi.Ye4oKoEa3Ro9llC/.og/at2.uheWG/igi', '2026-11-28 05:58:15', '2026-11-28 05:58:15'),
(224, 'QUEEN ZHEIL RABINO', 'DE OCAMPO', '26-1-02756', 'MB BSIT 1-E', 'Female', '26-1-02756@omsu.edu.ph', '$2y$10$92IXUNpkjO0rOQ5byMi.Ye4oKoEa3Ro9llC/.og/at2.uheWG/igi', '2026-11-28 05:58:15', '2026-11-28 05:58:15'),
(225, 'ROXANE RIVAS', 'DOCTOR', '26-1-03287', 'MB BSIT 1-E', 'Female', '26-1-03287@omsu.edu.ph', '$2y$10$92IXUNpkjO0rOQ5byMi.Ye4oKoEa3Ro9llC/.og/at2.uheWG/igi', '2026-11-28 05:58:15', '2026-11-28 05:58:15'),
(226, 'ANGEL MORRIS', 'ESPINOSA', '26-1-02677', 'MB BSIT 1-E', 'Female', '26-1-02677@omsu.edu.ph', '$2y$10$92IXUNpkjO0rOQ5byMi.Ye4oKoEa3Ro9llC/.og/at2.uheWG/igi', '2026-11-28 05:58:15', '2026-11-28 05:58:15'),
(227, 'MERIEL CAPARINO', 'FERNANDO', '26-1-02679', 'MB BSIT 1-E', 'Female', '26-1-02679@omsu.edu.ph', '$2y$10$92IXUNpkjO0rOQ5byMi.Ye4oKoEa3Ro9llC/.og/at2.uheWG/igi', '2026-11-28 05:58:15', '2026-11-28 05:58:15'),
(228, 'ANDREA MARIZ BASAS', 'FLORES', '26-1-03339', 'MB BSIT 1-E', 'Female', '26-1-03339@omsu.edu.ph', '$2y$10$92IXUNpkjO0rOQ5byMi.Ye4oKoEa3Ro9llC/.og/at2.uheWG/igi', '2026-11-28 05:58:15', '2026-11-28 05:58:15'),
(229, 'REVEMAE GONZALES', 'GARACHICO', '26-1-02740', 'MB BSIT 1-E', 'Female', '26-1-02740@omsu.edu.ph', '$2y$10$92IXUNpkjO0rOQ5byMi.Ye4oKoEa3Ro9llC/.og/at2.uheWG/igi', '2026-11-28 05:58:15', '2026-11-28 05:58:15'),
(230, 'NICOLE ANN HERBA', 'GUEVARRA', '26-1-02747', 'MB BSIT 1-E', 'Female', '26-1-02747@omsu.edu.ph', '$2y$10$92IXUNpkjO0rOQ5byMi.Ye4oKoEa3Ro9llC/.og/at2.uheWG/igi', '2026-11-28 05:58:15', '2026-11-28 05:58:15'),
(231, 'RHEA MHAY VARGAS', 'JUSAY', '26-1-02737', 'MB BSIT 1-E', 'Female', '26-1-02737@omsu.edu.ph', '$2y$10$92IXUNpkjO0rOQ5byMi.Ye4oKoEa3Ro9llC/.og/at2.uheWG/igi', '2026-11-28 05:58:15', '2026-11-28 05:58:15'),
(232, 'FULLYSSA JANE MANONGSONG', 'LIMOS', '26-1-02723', 'MB BSIT 1-E', 'Female', '26-1-02723@omsu.edu.ph', '$2y$10$92IXUNpkjO0rOQ5byMi.Ye4oKoEa3Ro9llC/.og/at2.uheWG/igi', '2026-11-28 05:58:15', '2026-11-28 05:58:15'),
(233, 'ANGELA TAÑEDO', 'MAGALSO', '26-1-03725', 'MB BSIT 1-E', 'Female', '26-1-03725@omsu.edu.ph', '$2y$10$92IXUNpkjO0rOQ5byMi.Ye4oKoEa3Ro9llC/.og/at2.uheWG/igi', '2026-11-28 05:58:15', '2026-11-28 05:58:15'),
(234, 'LESLEE ROSS', 'MARTINEZ', '26-1-02727', 'MB BSIT 1-E', 'Female', '26-1-02727@omsu.edu.ph', '$2y$10$92IXUNpkjO0rOQ5byMi.Ye4oKoEa3Ro9llC/.og/at2.uheWG/igi', '2026-11-28 05:58:15', '2026-11-28 05:58:15'),
(235, 'LAILABETH SARUBAY', 'PABLO', '24-1-05194', 'MB BSIT 1-E', 'Female', '24-1-05194@omsu.edu.ph', '$2y$10$92IXUNpkjO0rOQ5byMi.Ye4oKoEa3Ro9llC/.og/at2.uheWG/igi', '2026-11-28 05:58:15', '2026-11-28 05:58:15'),
(236, 'PRINCESS RANNA TABALI', 'PAR', '23-1-03915', 'MB BSIT 1-E', 'Female', '23-1-03915@omsu.edu.ph', '$2y$10$92IXUNpkjO0rOQ5byMi.Ye4oKoEa3Ro9llC/.og/at2.uheWG/igi', '2026-11-28 05:58:15', '2026-11-28 05:58:15'),
(237, 'WILMA PAGISPAY', 'PARANCIAL', '23-1-05204', 'MB BSIT 1-E', 'Female', '23-1-05204@omsu.edu.ph', '$2y$10$92IXUNpkjO0rOQ5byMi.Ye4oKoEa3Ro9llC/.og/at2.uheWG/igi', '2026-11-28 05:58:15', '2026-11-28 05:58:15'),
(238, 'GELLA MASALDANG', 'PARISAN', '26-1-03337', 'MB BSIT 1-E', 'Female', '26-1-03337@omsu.edu.ph', '$2y$10$92IXUNpkjO0rOQ5byMi.Ye4oKoEa3Ro9llC/.og/at2.uheWG/igi', '2026-11-28 05:58:15', '2026-11-28 05:58:15'),
(239, 'SHELLA MAY TOBIAS', 'PARISAN', '26-1-03726', 'MB BSIT 1-E', 'Female', '26-1-03726@omsu.edu.ph', '$2y$10$92IXUNpkjO0rOQ5byMi.Ye4oKoEa3Ro9llC/.og/at2.uheWG/igi', '2026-11-28 05:58:15', '2026-11-28 05:58:15'),
(240, 'MICHAELLA ALVARICO', 'PATRICIO', '26-1-03290', 'MB BSIT 1-E', 'Female', '26-1-03290@omsu.edu.ph', '$2y$10$92IXUNpkjO0rOQ5byMi.Ye4oKoEa3Ro9llC/.og/at2.uheWG/igi', '2026-11-28 05:58:15', '2026-11-28 05:58:15'),
(241, 'MARY ANTONETTE TAPIL', 'RAGUDO', '26-1-02745', 'MB BSIT 1-E', 'Female', '26-1-02745@omsu.edu.ph', '$2y$10$92IXUNpkjO0rOQ5byMi.Ye4oKoEa3Ro9llC/.og/at2.uheWG/igi', '2026-11-28 05:58:15', '2026-11-28 05:58:15'),
(242, 'ERA MAY CORTUNA', 'ROXAS', '26-1-02746', 'MB BSIT 1-E', 'Female', '26-1-02746@omsu.edu.ph', '$2y$10$92IXUNpkjO0rOQ5byMi.Ye4oKoEa3Ro9llC/.og/at2.uheWG/igi', '2026-11-28 05:58:15', '2026-11-28 05:58:15'),
(243, 'JINKY MAGDAY', 'TABUCOL', '26-1-02721', 'MB BSIT 1-E', 'Female', '26-1-02721@omsu.edu.ph', '$2y$10$92IXUNpkjO0rOQ5byMi.Ye4oKoEa3Ro9llC/.og/at2.uheWG/igi', '2026-11-28 05:58:15', '2026-11-28 05:58:15'),
(244, 'JERLYN AGAN', 'TANGILON', '26-1-03334', 'MB BSIT 1-E', 'Female', '26-1-03334@omsu.edu.ph', '$2y$10$92IXUNpkjO0rOQ5byMi.Ye4oKoEa3Ro9llC/.og/at2.uheWG/igi', '2026-11-28 05:58:15', '2026-11-28 05:58:15'),
(245, 'CRISHA MAE EVANGELISTA', 'TARCENA', '26-1-03289', 'MB BSIT 1-E', 'Female', '26-1-03289@omsu.edu.ph', '$2y$10$92IXUNpkjO0rOQ5byMi.Ye4oKoEa3Ro9llC/.og/at2.uheWG/igi', '2026-11-28 05:58:15', '2026-11-28 05:58:15'),
(246, 'SHANE MADALI', 'TUÑACAO', '26-1-02722', 'MB BSIT 1-E', 'Female', '26-1-02722@omsu.edu.ph', '$2y$10$92IXUNpkjO0rOQ5byMi.Ye4oKoEa3Ro9llC/.og/at2.uheWG/igi', '2026-11-28 05:58:15', '2026-11-28 05:58:15'),
(247, 'JOCELYN CAJURAO', 'VILLALUNA', '26-1-03727', 'MB BSIT 1-E', 'Female', '26-1-03727@omsu.edu.ph', '$2y$10$92IXUNpkjO0rOQ5byMi.Ye4oKoEa3Ro9llC/.og/at2.uheWG/igi', '2026-11-28 05:58:15', '2026-11-28 05:58:15'),
(248, 'MARGIE MASANGKAY', 'VILLAROZA', '26-1-05144', 'MB BSIT 1-E', 'Female', '26-1-05144@omsu.edu.ph', '$2y$10$92IXUNpkjO0rOQ5byMi.Ye4oKoEa3Ro9llC/.og/at2.uheWG/igi', '2026-11-28 05:58:15', '2026-11-28 05:58:15'),
(249, 'AARON PAUL ARILE', 'ABDON', '25-1-03197', 'MB BSIT 2-D', 'Male', '25-1-03197@omsu.edu.ph', '$2y$10$92IXUNpkjO0rOQ5byMi.Ye4oKoEa3Ro9llC/.og/at2.uheWG/igi', '2026-11-28 05:58:15', '2026-11-28 05:58:15'),
(250, 'RON RAINIEL LINGA', 'AGUILA', '25-1-02666', 'MB BSIT 2-D', 'Male', '25-1-02666@omsu.edu.ph', '$2y$10$92IXUNpkjO0rOQ5byMi.Ye4oKoEa3Ro9llC/.og/at2.uheWG/igi', '2026-11-28 05:58:15', '2026-11-28 05:58:15'),
(251, 'JERIC CARIAGA', 'ANDEO', '25-1-03061', 'MB BSIT 2-D', 'Male', '25-1-03061@omsu.edu.ph', '$2y$10$92IXUNpkjO0rOQ5byMi.Ye4oKoEa3Ro9llC/.og/at2.uheWG/igi', '2026-11-28 05:58:15', '2026-11-28 05:58:15'),
(252, 'ROGELIO BANDOL', 'ARTEZUELA', '25-1-05004', 'MB BSIT 2-D', 'Male', '25-1-05004@omsu.edu.ph', '$2y$10$92IXUNpkjO0rOQ5byMi.Ye4oKoEa3Ro9llC/.og/at2.uheWG/igi', '2026-11-28 05:58:15', '2026-11-28 05:58:15'),
(253, 'TRISTAN JAMES MALIBIRAN', 'BANAL', '25-1-02272', 'MB BSIT 2-D', 'Male', '25-1-02272@omsu.edu.ph', '$2y$10$92IXUNpkjO0rOQ5byMi.Ye4oKoEa3Ro9llC/.og/at2.uheWG/igi', '2026-11-28 05:58:15', '2026-11-28 05:58:15'),
(254, 'JIMRICK AVILA', 'BUSTAMANTE', '25-1-01611', 'MB BSIT 2-D', 'Male', '25-1-01611@omsu.edu.ph', '$2y$10$92IXUNpkjO0rOQ5byMi.Ye4oKoEa3Ro9llC/.og/at2.uheWG/igi', '2026-11-28 05:58:15', '2026-11-28 05:58:15'),
(255, 'MICO MIÑON', 'CAÑA', '25-1-05000', 'MB BSIT 2-D', 'Male', '25-1-05000@omsu.edu.ph', '$2y$10$92IXUNpkjO0rOQ5byMi.Ye4oKoEa3Ro9llC/.og/at2.uheWG/igi', '2026-11-28 05:58:15', '2026-11-28 05:58:15'),
(256, 'DAVERSON BELTRAN', 'EGAÑA', '25-1-02257', 'MB BSIT 2-D', 'Male', '25-1-02257@omsu.edu.ph', '$2y$10$92IXUNpkjO0rOQ5byMi.Ye4oKoEa3Ro9llC/.og/at2.uheWG/igi', '2026-11-28 05:58:15', '2026-11-28 05:58:15'),
(257, 'JACHO MACATANGAY', 'FACTUAR', '25-1-01729', 'MB BSIT 2-D', 'Male', '25-1-01729@omsu.edu.ph', '$2y$10$92IXUNpkjO0rOQ5byMi.Ye4oKoEa3Ro9llC/.og/at2.uheWG/igi', '2026-11-28 05:58:15', '2026-11-28 05:58:15'),
(258, 'ARNEL ROCAMORA', 'FLORES JR.', '25-1-01382', 'MB BSIT 2-D', 'Male', '25-1-01382@omsu.edu.ph', '$2y$10$92IXUNpkjO0rOQ5byMi.Ye4oKoEa3Ro9llC/.og/at2.uheWG/igi', '2026-11-28 05:58:15', '2026-11-28 05:58:15'),
(259, 'BRYAN DATILES', 'HILOT', 'MBO22-IT-00176', 'MB BSIT 2-D', 'Male', 'MBO22-IT-00176@omsu.edu.ph', '$2y$10$92IXUNpkjO0rOQ5byMi.Ye4oKoEa3Ro9llC/.og/at2.uheWG/igi', '2026-11-28 05:58:15', '2026-11-28 05:58:15'),
(260, 'EXCEL ACE FUENTES', 'LACSON', '25-1-00858', 'MB BSIT 2-D', 'Male', '25-1-00858@omsu.edu.ph', '$2y$10$92IXUNpkjO0rOQ5byMi.Ye4oKoEa3Ro9llC/.og/at2.uheWG/igi', '2026-11-28 05:58:15', '2026-11-28 05:58:15'),
(261, 'ALDRED ACE ESTEVES', 'MAGRAMO', '25-1-04144', 'MB BSIT 2-D', 'Male', '25-1-04144@omsu.edu.ph', '$2y$10$92IXUNpkjO0rOQ5byMi.Ye4oKoEa3Ro9llC/.og/at2.uheWG/igi', '2026-11-28 05:58:15', '2026-11-28 05:58:15'),
(262, 'JHON RAFAEL FURTO', 'MENDOZA', '25-1-02282', 'MB BSIT 2-D', 'Male', '25-1-02282@omsu.edu.ph', '$2y$10$92IXUNpkjO0rOQ5byMi.Ye4oKoEa3Ro9llC/.og/at2.uheWG/igi', '2026-11-28 05:58:15', '2026-11-28 05:58:15'),
(263, 'RHINCE RHAZEL FURTO', 'MENDOZA', '25-1-02284', 'MB BSIT 2-D', 'Male', '25-1-02284@omsu.edu.ph', '$2y$10$92IXUNpkjO0rOQ5byMi.Ye4oKoEa3Ro9llC/.og/at2.uheWG/igi', '2026-11-28 05:58:15', '2026-11-28 05:58:15'),
(264, 'JAYSON ESCONDO', 'OPALLA', '25-1-02267', 'MB BSIT 2-D', 'Male', '25-1-02267@omsu.edu.ph', '$2y$10$92IXUNpkjO0rOQ5byMi.Ye4oKoEa3Ro9llC/.og/at2.uheWG/igi', '2026-11-28 05:58:15', '2026-11-28 05:58:15'),
(265, 'JAMES MATTHEW VILLAR', 'PAGLICAWAN', '23-1-02199', 'MB BSIT 2-D', 'Male', '23-1-02199@omsu.edu.ph', '$2y$10$92IXUNpkjO0rOQ5byMi.Ye4oKoEa3Ro9llC/.og/at2.uheWG/igi', '2026-11-28 05:58:15', '2026-11-28 05:58:15'),
(266, 'PRINCE JOHN LENON DELA CRUZ', 'PEDRAZA', '25-1-02276', 'MB BSIT 2-D', 'Male', '25-1-02276@omsu.edu.ph', '$2y$10$92IXUNpkjO0rOQ5byMi.Ye4oKoEa3Ro9llC/.og/at2.uheWG/igi', '2026-11-28 05:58:15', '2026-11-28 05:58:15'),
(267, 'JAY-AR ALBERT PANSALIN', 'PRADO', '25-1-01394', 'MB BSIT 2-D', 'Male', '25-1-01394@omsu.edu.ph', '$2y$10$92IXUNpkjO0rOQ5byMi.Ye4oKoEa3Ro9llC/.og/at2.uheWG/igi', '2026-11-28 05:58:15', '2026-11-28 05:58:15'),
(268, 'JOHN PIOLO MULINGBAYAN', 'RAMOS', '25-1-01565', 'MB BSIT 2-D', 'Male', '25-1-01565@omsu.edu.ph', '$2y$10$92IXUNpkjO0rOQ5byMi.Ye4oKoEa3Ro9llC/.og/at2.uheWG/igi', '2026-11-28 05:58:15', '2026-11-28 05:58:15'),
(269, 'NATHANIEL, JR. TAÑALA', 'RAMOS', '25-1-03045', 'MB BSIT 2-D', 'Male', '25-1-03045@omsu.edu.ph', '$2y$10$92IXUNpkjO0rOQ5byMi.Ye4oKoEa3Ro9llC/.og/at2.uheWG/igi', '2026-11-28 05:58:15', '2026-11-28 05:58:15'),
(270, 'JOHN ARON SOLIS', 'RODRIGUEZ', '23-1-01482', 'MB BSIT 2-D', 'Male', '23-1-01482@omsu.edu.ph', '$2y$10$92IXUNpkjO0rOQ5byMi.Ye4oKoEa3Ro9llC/.og/at2.uheWG/igi', '2026-11-28 05:58:15', '2026-11-28 05:58:15'),
(271, 'DENZEL BRIX RAS', 'TANGLAO', '25-1-05016', 'MB BSIT 2-D', 'Male', '25-1-05016@omsu.edu.ph', '$2y$10$92IXUNpkjO0rOQ5byMi.Ye4oKoEa3Ro9llC/.og/at2.uheWG/igi', '2026-11-28 05:58:15', '2026-11-28 05:58:15'),
(272, 'FRANCIS JAMES ROTONI', 'TENORIO', '25-1-03351', 'MB BSIT 2-D', 'Male', '25-1-03351@omsu.edu.ph', '$2y$10$92IXUNpkjO0rOQ5byMi.Ye4oKoEa3Ro9llC/.og/at2.uheWG/igi', '2026-11-28 05:58:15', '2026-11-28 05:58:15'),
(273, 'PURISIMO CONSUL', 'TUPAS III', '25-1-04145', 'MB BSIT 2-D', 'Male', '25-1-04145@omsu.edu.ph', '$2y$10$92IXUNpkjO0rOQ5byMi.Ye4oKoEa3Ro9llC/.og/at2.uheWG/igi', '2026-11-28 05:58:15', '2026-11-28 05:58:15'),
(274, 'AGUSTIN JR TUGAS', 'VILLA', '25-1-04143', 'MB BSIT 2-D', 'Male', '25-1-04143@omsu.edu.ph', '$2y$10$92IXUNpkjO0rOQ5byMi.Ye4oKoEa3Ro9llC/.og/at2.uheWG/igi', '2026-11-28 05:58:15', '2026-11-28 05:58:15'),
(275, 'JENNY MAE PEDRAZA', 'ANDRADE', '25-1-03352', 'MB BSIT 2-D', 'Female', '25-1-03352@omsu.edu.ph', '$2y$10$92IXUNpkjO0rOQ5byMi.Ye4oKoEa3Ro9llC/.og/at2.uheWG/igi', '2026-11-28 05:58:15', '2026-11-28 05:58:15'),
(276, 'MA.LORRAINE', 'AVILA', '25-1-03023', 'MB BSIT 2-D', 'Female', '25-1-03023@omsu.edu.ph', '$2y$10$92IXUNpkjO0rOQ5byMi.Ye4oKoEa3Ro9llC/.og/at2.uheWG/igi', '2026-11-28 05:58:15', '2026-11-28 05:58:15'),
(277, 'ALEXANDRA TECSON', 'BANDALES', '25-1-05011', 'MB BSIT 2-D', 'Female', '25-1-05011@omsu.edu.ph', '$2y$10$92IXUNpkjO0rOQ5byMi.Ye4oKoEa3Ro9llC/.og/at2.uheWG/igi', '2026-11-28 05:58:15', '2026-11-28 05:58:15'),
(278, 'GILLIAN CRISOSTOMO', 'BERSAMINA', '25-1-01753', 'MB BSIT 2-D', 'Female', '25-1-01753@omsu.edu.ph', '$2y$10$92IXUNpkjO0rOQ5byMi.Ye4oKoEa3Ro9llC/.og/at2.uheWG/igi', '2026-11-28 05:58:15', '2026-11-28 05:58:15'),
(279, 'JESSICA MARIANO', 'CANUYAN', 'MBO22-IT-00165', 'MB BSIT 2-D', 'Female', 'MBO22-IT-00165@omsu.edu.ph', '$2y$10$92IXUNpkjO0rOQ5byMi.Ye4oKoEa3Ro9llC/.og/at2.uheWG/igi', '2026-11-28 05:58:15', '2026-11-28 05:58:15'),
(280, 'MARA PARISAN', 'CONDE', '23-1-03917', 'MB BSIT 2-D', 'Female', '23-1-03917@omsu.edu.ph', '$2y$10$92IXUNpkjO0rOQ5byMi.Ye4oKoEa3Ro9llC/.og/at2.uheWG/igi', '2026-11-28 05:58:15', '2026-11-28 05:58:15'),
(281, 'LYKA MAE FUGNIT', 'FORTU', '24-1-02015', 'MB BSIT 2-D', 'Female', '24-1-02015@omsu.edu.ph', '$2y$10$92IXUNpkjO0rOQ5byMi.Ye4oKoEa3Ro9llC/.og/at2.uheWG/igi', '2026-11-28 05:58:15', '2026-11-28 05:58:15');
INSERT INTO `students` (`id`, `firstname`, `lastname`, `studentid`, `yearandsection`, `sex`, `email`, `password`, `created_at`, `updated_at`) VALUES
(282, 'LOVELY GIYAHN PAMADICO', 'GALLARDO', '25-1-05031', 'MB BSIT 2-D', 'Female', '25-1-05031@omsu.edu.ph', '$2y$10$92IXUNpkjO0rOQ5byMi.Ye4oKoEa3Ro9llC/.og/at2.uheWG/igi', '2026-11-28 05:58:15', '2026-11-28 05:58:15'),
(283, 'JENIFFER QUIDON', 'GRAPANI', '25-1-03034', 'MB BSIT 2-D', 'Female', '25-1-03034@omsu.edu.ph', '$2y$10$92IXUNpkjO0rOQ5byMi.Ye4oKoEa3Ro9llC/.og/at2.uheWG/igi', '2026-11-28 05:58:15', '2026-11-28 05:58:15'),
(284, 'STEPHANIE SHANE NAPILI', 'HERNANDEZ', '25-1-05019', 'MB BSIT 2-D', 'Female', '25-1-05019@omsu.edu.ph', '$2y$10$92IXUNpkjO0rOQ5byMi.Ye4oKoEa3Ro9llC/.og/at2.uheWG/igi', '2026-11-28 05:58:15', '2026-11-28 05:58:15'),
(285, 'RUTH AIRA BUNSUAN', 'JOMONONG', '25-1-01722', 'MB BSIT 2-D', 'Female', '25-1-01722@omsu.edu.ph', '$2y$10$92IXUNpkjO0rOQ5byMi.Ye4oKoEa3Ro9llC/.og/at2.uheWG/igi', '2026-11-28 05:58:15', '2026-11-28 05:58:15'),
(286, 'JENNIFER BASADA', 'LAS', '25-1-05003', 'MB BSIT 2-D', 'Female', '25-1-05003@omsu.edu.ph', '$2y$10$92IXUNpkjO0rOQ5byMi.Ye4oKoEa3Ro9llC/.og/at2.uheWG/igi', '2026-11-28 05:58:15', '2026-11-28 05:58:15'),
(287, 'BABYLYN UMALI', 'MENDOZA', '25-1-01551', 'MB BSIT 2-D', 'Female', '25-1-01551@omsu.edu.ph', '$2y$10$92IXUNpkjO0rOQ5byMi.Ye4oKoEa3Ro9llC/.og/at2.uheWG/igi', '2026-11-28 05:58:15', '2026-11-28 05:58:15'),
(288, 'LEA SARUBAY', 'PABLO', '25-1-05010', 'MB BSIT 2-D', 'Female', '25-1-05010@omsu.edu.ph', '$2y$10$92IXUNpkjO0rOQ5byMi.Ye4oKoEa3Ro9llC/.og/at2.uheWG/igi', '2026-11-28 05:58:15', '2026-11-28 05:58:15'),
(289, 'JENALYN ESPAÑOL', 'PADUA', '25-1-02258', 'MB BSIT 2-D', 'Female', '25-1-02258@omsu.edu.ph', '$2y$10$92IXUNpkjO0rOQ5byMi.Ye4oKoEa3Ro9llC/.og/at2.uheWG/igi', '2026-11-28 05:58:15', '2026-11-28 05:58:15'),
(290, 'JESSICA AMISTOSO', 'PERTUDO', '25-1-05029', 'MB BSIT 2-D', 'Female', '25-1-05029@omsu.edu.ph', '$2y$10$92IXUNpkjO0rOQ5byMi.Ye4oKoEa3Ro9llC/.og/at2.uheWG/igi', '2026-11-28 05:58:15', '2026-11-28 05:58:15'),
(291, 'ANGEL MERA EUSTAQUIO', 'USARAGA', '25-1-02269', 'MB BSIT 2-D', 'Female', '25-1-02269@omsu.edu.ph', '$2y$10$92IXUNpkjO0rOQ5byMi.Ye4oKoEa3Ro9llC/.og/at2.uheWG/igi', '2026-11-28 05:58:15', '2026-11-28 05:58:15');

-- --------------------------------------------------------

--
-- Table structure for table `teachers`
--

CREATE TABLE `teachers` (
  `id` int(10) UNSIGNED NOT NULL,
  `fullname` varchar(150) NOT NULL,
  `email` varchar(150) NOT NULL,
  `password` varchar(255) NOT NULL,
  `department` varchar(100) DEFAULT 'BSIT',
  `created_at` timestamp NOT NULL DEFAULT current_timestamp(),
  `instructor_id` varchar(20) NOT NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

--
-- Dumping data for table `teachers`
--

INSERT INTO `teachers` (`id`, `fullname`, `email`, `password`, `department`, `created_at`, `instructor_id`) VALUES
(1, 'Instructor PL1101', 'teacher@omsu.edu.ph', '$2y$10$92IXUNpkjO0rOQ5byMi.Ye4oKoEa3Ro9llC/.og/at2.uheWG/igi', 'BSIT', '2026-11-28 07:17:10', '0'),
(4, 'New Instructor', 'instructor2@omsu.edu.ph', '$2y$10$8AVP0fzwW.4t8lu/ta67wecZ1gag7ODGCmQC1sq.ZVamWgiaw70Fy', 'BSIT', '2026-11-28 07:37:04', 'INST-1002'),
(6, 'Juan Dela Cruz', 'jdelacruz@omsu.edu.ph', '$2y$10$TKPUi4d9ABs1z0Sv.qslBuchSS2nAY4IOYLSS8o.QmGLKI1/OVDcG', 'BSIT', '2026-12-09 14:59:25', 'INST-1003');

-- --------------------------------------------------------

--
-- Table structure for table `users`
--

CREATE TABLE `users` (
  `id` int(11) NOT NULL,
  `firstname` varchar(255) NOT NULL,
  `lastname` varchar(255) NOT NULL,
  `studentid` varchar(100) NOT NULL,
  `yearandsection` varchar(100) NOT NULL,
  `sex` varchar(100) NOT NULL,
  `email` varchar(100) NOT NULL,
  `password` varchar(100) NOT NULL
) ENGINE=InnoDB DEFAULT CHARSET=latin1 COLLATE=latin1_swedish_ci;

--
-- Indexes for dumped tables
--

--
-- Indexes for table `auth_users`
--
ALTER TABLE `auth_users`
  ADD PRIMARY KEY (`id`),
  ADD UNIQUE KEY `google_sub` (`google_sub`),
  ADD UNIQUE KEY `email` (`email`),
  ADD UNIQUE KEY `student_id` (`student_id`);

--
-- Indexes for table `examinations`
--
ALTER TABLE `examinations`
  ADD PRIMARY KEY (`id`);

--
-- Indexes for table `examination_summary`
--
ALTER TABLE `examination_summary`
  ADD PRIMARY KEY (`id`),
  ADD UNIQUE KEY `uq_exam_student_attempt` (`exam_id`,`student_id`),
  ADD KEY `fk_summary_student` (`student_id`);

--
-- Indexes for table `exam_questions`
--
ALTER TABLE `exam_questions`
  ADD PRIMARY KEY (`id`),
  ADD UNIQUE KEY `uq_exam_type_item` (`exam_id`,`question_type`,`item_number`);

--
-- Indexes for table `exam_violations`
--
ALTER TABLE `exam_violations`
  ADD PRIMARY KEY (`id`),
  ADD KEY `idx_violations_student_exam` (`student_id`,`exam_id`),
  ADD KEY `fk_violations_exam` (`exam_id`),
  ADD KEY `fk_violations_summary` (`summary_id`);

--
-- Indexes for table `students`
--
ALTER TABLE `students`
  ADD PRIMARY KEY (`id`),
  ADD UNIQUE KEY `uq_student_id` (`studentid`),
  ADD UNIQUE KEY `uq_student_email` (`email`);

--
-- Indexes for table `teachers`
--
ALTER TABLE `teachers`
  ADD PRIMARY KEY (`id`),
  ADD UNIQUE KEY `uq_teacher_email` (`email`),
  ADD UNIQUE KEY `instructor_id` (`instructor_id`);

--
-- Indexes for table `users`
--
ALTER TABLE `users`
  ADD PRIMARY KEY (`id`),
  ADD UNIQUE KEY `studentid` (`studentid`),
  ADD UNIQUE KEY `email` (`email`);

--
-- AUTO_INCREMENT for dumped tables
--

--
-- AUTO_INCREMENT for table `auth_users`
--
ALTER TABLE `auth_users`
  MODIFY `id` int(11) NOT NULL AUTO_INCREMENT;

--
-- AUTO_INCREMENT for table `examinations`
--
ALTER TABLE `examinations`
  MODIFY `id` int(10) UNSIGNED NOT NULL AUTO_INCREMENT, AUTO_INCREMENT=2;

--
-- AUTO_INCREMENT for table `examination_summary`
--
ALTER TABLE `examination_summary`
  MODIFY `id` int(10) UNSIGNED NOT NULL AUTO_INCREMENT, AUTO_INCREMENT=58;

--
-- AUTO_INCREMENT for table `exam_questions`
--
ALTER TABLE `exam_questions`
  MODIFY `id` int(10) UNSIGNED NOT NULL AUTO_INCREMENT, AUTO_INCREMENT=2;

--
-- AUTO_INCREMENT for table `exam_violations`
--
ALTER TABLE `exam_violations`
  MODIFY `id` int(10) UNSIGNED NOT NULL AUTO_INCREMENT;

--
-- AUTO_INCREMENT for table `students`
--
ALTER TABLE `students`
  MODIFY `id` int(10) UNSIGNED NOT NULL AUTO_INCREMENT, AUTO_INCREMENT=292;

--
-- AUTO_INCREMENT for table `teachers`
--
ALTER TABLE `teachers`
  MODIFY `id` int(10) UNSIGNED NOT NULL AUTO_INCREMENT, AUTO_INCREMENT=7;

--
-- AUTO_INCREMENT for table `users`
--
ALTER TABLE `users`
  MODIFY `id` int(11) NOT NULL AUTO_INCREMENT;

--
-- Constraints for dumped tables
--

--
-- Constraints for table `examination_summary`
--
ALTER TABLE `examination_summary`
  ADD CONSTRAINT `fk_summary_exam` FOREIGN KEY (`exam_id`) REFERENCES `examinations` (`id`) ON DELETE CASCADE ON UPDATE CASCADE,
  ADD CONSTRAINT `fk_summary_student` FOREIGN KEY (`student_id`) REFERENCES `students` (`id`) ON DELETE CASCADE ON UPDATE CASCADE;

--
-- Constraints for table `exam_questions`
--
ALTER TABLE `exam_questions`
  ADD CONSTRAINT `fk_questions_exam` FOREIGN KEY (`exam_id`) REFERENCES `examinations` (`id`) ON DELETE CASCADE ON UPDATE CASCADE;

--
-- Constraints for table `exam_violations`
--
ALTER TABLE `exam_violations`
  ADD CONSTRAINT `fk_violations_exam` FOREIGN KEY (`exam_id`) REFERENCES `examinations` (`id`) ON DELETE CASCADE ON UPDATE CASCADE,
  ADD CONSTRAINT `fk_violations_student` FOREIGN KEY (`student_id`) REFERENCES `students` (`id`) ON DELETE CASCADE ON UPDATE CASCADE,
  ADD CONSTRAINT `fk_violations_summary` FOREIGN KEY (`summary_id`) REFERENCES `examination_summary` (`id`) ON DELETE SET NULL ON UPDATE CASCADE;
COMMIT;

/*!40101 SET CHARACTER_SET_CLIENT=@OLD_CHARACTER_SET_CLIENT */;
/*!40101 SET CHARACTER_SET_RESULTS=@OLD_CHARACTER_SET_RESULTS */;
/*!40101 SET COLLATION_CONNECTION=@OLD_COLLATION_CONNECTION */;
