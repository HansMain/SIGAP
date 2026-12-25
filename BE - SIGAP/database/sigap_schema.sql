-- ============================================================================
-- SIGAP (Sarana Informasi Gerakan Aktivitas Pendampingan)
-- Skema Basis Data Relasional MySQL — Arsitektur Universal Multi-Sekolah Dasar
-- ============================================================================

CREATE DATABASE IF NOT EXISTS `sigap_db`
  CHARACTER SET utf8mb4
  COLLATE utf8mb4_unicode_ci;

USE `sigap_db`;

CREATE TABLE IF NOT EXISTS `schools` (
  `id` INT NOT NULL AUTO_INCREMENT,
  `code` VARCHAR(50) NOT NULL,
  `name` VARCHAR(150) NOT NULL,
  `npsn` VARCHAR(30) NULL,
  `address` TEXT NULL,
  `phone` VARCHAR(30) NULL,
  `email` VARCHAR(120) NULL,
  `defaultKkm` INT NOT NULL DEFAULT 75,
  `isActive` BOOLEAN NOT NULL DEFAULT TRUE,
  `createdAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
  `updatedAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3) ON UPDATE CURRENT_TIMESTAMP(3),
  PRIMARY KEY (`id`),
  UNIQUE KEY `schools_code_key` (`code`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS `users` (
  `id` INT NOT NULL AUTO_INCREMENT,
  `schoolId` INT NOT NULL,
  `name` VARCHAR(120) NOT NULL,
  `email` VARCHAR(150) NOT NULL,
  `passwordHash` VARCHAR(255) NOT NULL,
  `role` ENUM('ADMIN_SEKOLAH', 'GURU', 'ORANG_TUA', 'KEPALA_SEKOLAH') NOT NULL,
  `phone` VARCHAR(30) NULL,
  `nip` VARCHAR(40) NULL,
  `isActive` BOOLEAN NOT NULL DEFAULT TRUE,
  `lastLoginAt` DATETIME(3) NULL,
  `createdAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
  `updatedAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3) ON UPDATE CURRENT_TIMESTAMP(3),
  PRIMARY KEY (`id`),
  UNIQUE KEY `users_email_key` (`email`),
  KEY `users_schoolId_role_idx` (`schoolId`, `role`),
  CONSTRAINT `users_schoolId_fkey` FOREIGN KEY (`schoolId`) REFERENCES `schools` (`id`) ON DELETE CASCADE ON UPDATE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS `academic_years` (
  `id` INT NOT NULL AUTO_INCREMENT,
  `schoolId` INT NOT NULL,
  `name` VARCHAR(30) NOT NULL,
  `semester` ENUM('GANJIL', 'GENAP') NOT NULL DEFAULT 'GANJIL',
  `startDate` DATETIME(3) NOT NULL,
  `endDate` DATETIME(3) NOT NULL,
  `isActive` BOOLEAN NOT NULL DEFAULT FALSE,
  `createdAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
  `updatedAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3) ON UPDATE CURRENT_TIMESTAMP(3),
  PRIMARY KEY (`id`),
  UNIQUE KEY `academic_years_schoolId_name_semester_key` (`schoolId`, `name`, `semester`),
  CONSTRAINT `academic_years_schoolId_fkey` FOREIGN KEY (`schoolId`) REFERENCES `schools` (`id`) ON DELETE CASCADE ON UPDATE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS `classrooms` (
  `id` INT NOT NULL AUTO_INCREMENT,
  `schoolId` INT NOT NULL,
  `academicYearId` INT NOT NULL,
  `name` VARCHAR(50) NOT NULL,
  `gradeLevel` INT NOT NULL,
  `kkmDefault` INT NOT NULL DEFAULT 75,
  `homeroomTeacherId` INT NULL,
  `createdAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
  `updatedAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3) ON UPDATE CURRENT_TIMESTAMP(3),
  PRIMARY KEY (`id`),
  KEY `classrooms_schoolId_gradeLevel_idx` (`schoolId`, `gradeLevel`),
  KEY `classrooms_homeroomTeacherId_idx` (`homeroomTeacherId`),
  CONSTRAINT `classrooms_schoolId_fkey` FOREIGN KEY (`schoolId`) REFERENCES `schools` (`id`) ON DELETE CASCADE ON UPDATE CASCADE,
  CONSTRAINT `classrooms_academicYearId_fkey` FOREIGN KEY (`academicYearId`) REFERENCES `academic_years` (`id`) ON DELETE CASCADE ON UPDATE CASCADE,
  CONSTRAINT `classrooms_homeroomTeacherId_fkey` FOREIGN KEY (`homeroomTeacherId`) REFERENCES `users` (`id`) ON DELETE SET NULL ON UPDATE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS `classroom_subjects` (
  `id` INT NOT NULL AUTO_INCREMENT,
  `schoolId` INT NOT NULL,
  `classroomId` INT NOT NULL,
  `name` VARCHAR(100) NOT NULL,
  `kkm` INT NOT NULL DEFAULT 75,
  `description` TEXT NULL,
  `createdById` INT NOT NULL,
  `createdAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
  `updatedAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3) ON UPDATE CURRENT_TIMESTAMP(3),
  PRIMARY KEY (`id`),
  UNIQUE KEY `classroom_subjects_classroomId_name_key` (`classroomId`, `name`),
  KEY `classroom_subjects_schoolId_classroomId_idx` (`schoolId`, `classroomId`),
  CONSTRAINT `classroom_subjects_schoolId_fkey` FOREIGN KEY (`schoolId`) REFERENCES `schools` (`id`) ON DELETE CASCADE ON UPDATE CASCADE,
  CONSTRAINT `classroom_subjects_classroomId_fkey` FOREIGN KEY (`classroomId`) REFERENCES `classrooms` (`id`) ON DELETE CASCADE ON UPDATE CASCADE,
  CONSTRAINT `classroom_subjects_createdById_fkey` FOREIGN KEY (`createdById`) REFERENCES `users` (`id`) ON DELETE RESTRICT ON UPDATE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS `students` (
  `id` INT NOT NULL AUTO_INCREMENT,
  `schoolId` INT NOT NULL,
  `nisn` VARCHAR(30) NOT NULL,
  `name` VARCHAR(120) NOT NULL,
  `birthDate` DATETIME(3) NOT NULL,
  `gender` ENUM('L', 'P') NOT NULL,
  `classroomId` INT NOT NULL,
  `parentId` INT NOT NULL,
  `isActive` BOOLEAN NOT NULL DEFAULT TRUE,
  `createdAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
  `updatedAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3) ON UPDATE CURRENT_TIMESTAMP(3),
  PRIMARY KEY (`id`),
  UNIQUE KEY `students_nisn_key` (`nisn`),
  KEY `students_schoolId_classroomId_idx` (`schoolId`, `classroomId`),
  KEY `students_parentId_idx` (`parentId`),
  CONSTRAINT `students_schoolId_fkey` FOREIGN KEY (`schoolId`) REFERENCES `schools` (`id`) ON DELETE CASCADE ON UPDATE CASCADE,
  CONSTRAINT `students_classroomId_fkey` FOREIGN KEY (`classroomId`) REFERENCES `classrooms` (`id`) ON DELETE RESTRICT ON UPDATE CASCADE,
  CONSTRAINT `students_parentId_fkey` FOREIGN KEY (`parentId`) REFERENCES `users` (`id`) ON DELETE RESTRICT ON UPDATE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS `student_assessments` (
  `id` INT NOT NULL AUTO_INCREMENT,
  `schoolId` INT NOT NULL,
  `studentId` INT NOT NULL,
  `classroomId` INT NOT NULL,
  `subjectId` INT NOT NULL,
  `teacherId` INT NOT NULL,
  `assessmentType` ENUM('TUGAS', 'ULANGAN_HARIAN', 'PTS', 'PAS', 'PRAKTIK') NOT NULL DEFAULT 'TUGAS',
  `title` VARCHAR(180) NOT NULL,
  `score` INT NOT NULL,
  `kkm` INT NOT NULL,
  `assessmentDate` DATETIME(3) NOT NULL,
  `teacherNote` TEXT NOT NULL,
  `createdAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
  `updatedAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3) ON UPDATE CURRENT_TIMESTAMP(3),
  PRIMARY KEY (`id`),
  KEY `student_assessments_schoolId_studentId_assessmentDate_idx` (`schoolId`, `studentId`, `assessmentDate`),
  KEY `student_assessments_classroomId_subjectId_idx` (`classroomId`, `subjectId`),
  CONSTRAINT `student_assessments_schoolId_fkey` FOREIGN KEY (`schoolId`) REFERENCES `schools` (`id`) ON DELETE CASCADE ON UPDATE CASCADE,
  CONSTRAINT `student_assessments_studentId_fkey` FOREIGN KEY (`studentId`) REFERENCES `students` (`id`) ON DELETE CASCADE ON UPDATE CASCADE,
  CONSTRAINT `student_assessments_classroomId_fkey` FOREIGN KEY (`classroomId`) REFERENCES `classrooms` (`id`) ON DELETE CASCADE ON UPDATE CASCADE,
  CONSTRAINT `student_assessments_subjectId_fkey` FOREIGN KEY (`subjectId`) REFERENCES `classroom_subjects` (`id`) ON DELETE CASCADE ON UPDATE CASCADE,
  CONSTRAINT `student_assessments_teacherId_fkey` FOREIGN KEY (`teacherId`) REFERENCES `users` (`id`) ON DELETE RESTRICT ON UPDATE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS `announcements` (
  `id` INT NOT NULL AUTO_INCREMENT,
  `schoolId` INT NOT NULL,
  `authorId` INT NOT NULL,
  `classroomId` INT NULL,
  `category` ENUM('PENGUMUMAN_SEKOLAH', 'KALENDER_AKADEMIK', 'AGENDA_KELAS') NOT NULL,
  `title` VARCHAR(200) NOT NULL,
  `content` TEXT NOT NULL,
  `eventDate` DATETIME(3) NULL,
  `isPinned` BOOLEAN NOT NULL DEFAULT FALSE,
  `isPublished` BOOLEAN NOT NULL DEFAULT TRUE,
  `createdAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
  `updatedAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3) ON UPDATE CURRENT_TIMESTAMP(3),
  PRIMARY KEY (`id`),
  KEY `announcements_schoolId_category_isPublished_idx` (`schoolId`, `category`, `isPublished`),
  KEY `announcements_classroomId_idx` (`classroomId`),
  CONSTRAINT `announcements_schoolId_fkey` FOREIGN KEY (`schoolId`) REFERENCES `schools` (`id`) ON DELETE CASCADE ON UPDATE CASCADE,
  CONSTRAINT `announcements_authorId_fkey` FOREIGN KEY (`authorId`) REFERENCES `users` (`id`) ON DELETE CASCADE ON UPDATE CASCADE,
  CONSTRAINT `announcements_classroomId_fkey` FOREIGN KEY (`classroomId`) REFERENCES `classrooms` (`id`) ON DELETE SET NULL ON UPDATE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS `literacy_rules` (
  `id` INT NOT NULL AUTO_INCREMENT,
  `schoolId` INT NOT NULL,
  `code` VARCHAR(20) NOT NULL,
  `title` VARCHAR(180) NOT NULL,
  `description` TEXT NOT NULL,
  `guidanceSteps` TEXT NOT NULL,
  `literacyFocus` VARCHAR(100) NOT NULL,
  `subjectTopic` VARCHAR(100) NULL,
  `sourceBookTitle` VARCHAR(200) NULL,
  `sourceBookAuthor` VARCHAR(150) NULL,
  `sourceBookUrl` VARCHAR(500) NULL,
  `sourceBookCover` VARCHAR(500) NULL,
  `durationMinutes` INT NOT NULL DEFAULT 20,
  `minAge` INT NOT NULL,
  `maxAge` INT NOT NULL,
  `minGrade` INT NOT NULL,
  `maxGrade` INT NOT NULL,
  `kkmTarget` ENUM('SEMUA', 'DI_BAWAH_KKM', 'DI_ATAS_KKM') NOT NULL DEFAULT 'SEMUA',
  `matchLogic` ENUM('AND', 'OR') NOT NULL DEFAULT 'AND',
  `priority` INT NOT NULL DEFAULT 1,
  `verificationStatus` ENUM('MENUNGGU_VERIFIKASI', 'TERVERIFIKASI', 'PERLU_REVISI') NOT NULL DEFAULT 'MENUNGGU_VERIFIKASI',
  `verifiedById` INT NULL,
  `verifiedAt` DATETIME(3) NULL,
  `verificationNote` TEXT NULL,
  `createdById` INT NOT NULL,
  `isActive` BOOLEAN NOT NULL DEFAULT TRUE,
  `createdAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
  `updatedAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3) ON UPDATE CURRENT_TIMESTAMP(3),
  PRIMARY KEY (`id`),
  UNIQUE KEY `literacy_rules_schoolId_code_key` (`schoolId`, `code`),
  KEY `literacy_rules_schoolId_isActive_minGrade_maxGrade_kkmTarget_idx` (`schoolId`, `isActive`, `minGrade`, `maxGrade`, `kkmTarget`),
  CONSTRAINT `literacy_rules_schoolId_fkey` FOREIGN KEY (`schoolId`) REFERENCES `schools` (`id`) ON DELETE CASCADE ON UPDATE CASCADE,
  CONSTRAINT `literacy_rules_createdById_fkey` FOREIGN KEY (`createdById`) REFERENCES `users` (`id`) ON DELETE RESTRICT ON UPDATE CASCADE,
  CONSTRAINT `literacy_rules_verifiedById_fkey` FOREIGN KEY (`verifiedById`) REFERENCES `users` (`id`) ON DELETE SET NULL ON UPDATE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS `literacy_journals` (
  `id` INT NOT NULL AUTO_INCREMENT,
  `schoolId` INT NOT NULL,
  `studentId` INT NOT NULL,
  `parentId` INT NOT NULL,
  `ruleId` INT NULL,
  `activityTitle` VARCHAR(180) NOT NULL,
  `activityDate` DATETIME(3) NOT NULL,
  `durationMinutes` INT NOT NULL DEFAULT 20,
  `completionStatus` ENUM('SELESAI', 'PROGRES') NOT NULL DEFAULT 'SELESAI',
  `parentNotes` TEXT NOT NULL,
  `childResponse` ENUM('SANGAT_ANTUSIAS', 'ANTUSIAS', 'CUKUP', 'PERLU_BIMBINGAN') NOT NULL DEFAULT 'ANTUSIAS',
  `verificationStatus` ENUM('MENUNGGU', 'TERVERIFIKASI', 'PERLU_CATATAN') NOT NULL DEFAULT 'MENUNGGU',
  `verifiedById` INT NULL,
  `verifiedAt` DATETIME(3) NULL,
  `teacherFeedback` TEXT NULL,
  `appreciationBadge` VARCHAR(60) NULL,
  `createdAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
  `updatedAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3) ON UPDATE CURRENT_TIMESTAMP(3),
  PRIMARY KEY (`id`),
  KEY `literacy_journals_schoolId_studentId_activityDate_idx` (`schoolId`, `studentId`, `activityDate`),
  KEY `literacy_journals_verificationStatus_idx` (`verificationStatus`),
  CONSTRAINT `literacy_journals_schoolId_fkey` FOREIGN KEY (`schoolId`) REFERENCES `schools` (`id`) ON DELETE CASCADE ON UPDATE CASCADE,
  CONSTRAINT `literacy_journals_studentId_fkey` FOREIGN KEY (`studentId`) REFERENCES `students` (`id`) ON DELETE CASCADE ON UPDATE CASCADE,
  CONSTRAINT `literacy_journals_parentId_fkey` FOREIGN KEY (`parentId`) REFERENCES `users` (`id`) ON DELETE RESTRICT ON UPDATE CASCADE,
  CONSTRAINT `literacy_journals_ruleId_fkey` FOREIGN KEY (`ruleId`) REFERENCES `literacy_rules` (`id`) ON DELETE SET NULL ON UPDATE CASCADE,
  CONSTRAINT `literacy_journals_verifiedById_fkey` FOREIGN KEY (`verifiedById`) REFERENCES `users` (`id`) ON DELETE SET NULL ON UPDATE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
