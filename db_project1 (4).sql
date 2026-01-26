-- phpMyAdmin SQL Dump
-- version 5.2.1
-- https://www.phpmyadmin.net/
--
-- Host: 127.0.0.1
-- Generation Time: Jan 06, 2026 at 06:32 PM
-- Server version: 10.4.32-MariaDB
-- PHP Version: 8.2.12

SET SQL_MODE = "NO_AUTO_VALUE_ON_ZERO";
START TRANSACTION;
SET time_zone = "+00:00";


/*!40101 SET @OLD_CHARACTER_SET_CLIENT=@@CHARACTER_SET_CLIENT */;
/*!40101 SET @OLD_CHARACTER_SET_RESULTS=@@CHARACTER_SET_RESULTS */;
/*!40101 SET @OLD_COLLATION_CONNECTION=@@COLLATION_CONNECTION */;
/*!40101 SET NAMES utf8mb4 */;

--
-- Database: `db project1`
--

-- --------------------------------------------------------

--
-- Table structure for table `ai_models`
--

CREATE TABLE `ai_models` (
  `model_id` int(11) NOT NULL,
  `model_name` varchar(100) NOT NULL,
  `model_type` varchar(50) DEFAULT NULL,
  `accuracy` decimal(5,4) DEFAULT NULL,
  `training_date` date DEFAULT NULL,
  `model_path` varchar(500) DEFAULT NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci;

--
-- Dumping data for table `ai_models`
--

INSERT INTO `ai_models` (`model_id`, `model_name`, `model_type`, `accuracy`, `training_date`, `model_path`) VALUES
(1, 'U-Net MS Segmentation', 'Segmentation', 0.9200, '2024-01-01', '/models/unet_ms.pth'),
(2, 'ResNet Classifier', 'Classification', 0.8800, '2024-01-10', '/models/resnet.pth');

-- --------------------------------------------------------

--
-- Table structure for table `diagnoses`
--

CREATE TABLE `diagnoses` (
  `diagnosis_id` int(11) NOT NULL,
  `patient_id` int(11) DEFAULT NULL,
  `diagnosis_date` date NOT NULL,
  `patient_status` varchar(50) DEFAULT NULL,
  `Notes` text NOT NULL,
  `doctor_id` int(11) DEFAULT NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci;

--
-- Dumping data for table `diagnoses`
--

INSERT INTO `diagnoses` (`diagnosis_id`, `patient_id`, `diagnosis_date`, `patient_status`, `Notes`, `doctor_id`) VALUES
(1, 1, '2024-01-20', 'Confirmed MS', 'Multiple periventricular lesions detected', 1),
(2, 2, '2024-01-25', 'Under Observation', 'Few small lesions, needs follow-up', 1),
(3, 3, '2024-02-05', 'Healthy', 'No significant findings', 2);

-- --------------------------------------------------------

--
-- Table structure for table `doctor`
--

CREATE TABLE `doctor` (
  `Doctor_id` int(11) NOT NULL,
  `First_name` varchar(50) NOT NULL,
  `Last_name` varchar(50) NOT NULL,
  `Medical_license` varchar(50) DEFAULT NULL,
  `Specialty` varchar(100) DEFAULT NULL,
  `contact_info` varchar(100) DEFAULT NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci;

--
-- Dumping data for table `doctor`
--

INSERT INTO `doctor` (`Doctor_id`, `First_name`, `Last_name`, `Medical_license`, `Specialty`, `contact_info`) VALUES
(1, 'أحمد', 'علي', 'MED12345', 'Neurology', 'ahmed.ali@hospital.com'),
(2, 'سارة', 'محمد', 'MED12346', 'Radiology', 'sara.mohamed@hospital.com'),
(3, 'خالد', 'عمر', 'MED12347', 'Neurosurgery', 'khaled.omar@hospital.com');

-- --------------------------------------------------------

--
-- Table structure for table `examinations`
--

CREATE TABLE `examinations` (
  `examination_id` int(11) NOT NULL,
  `patient_id` int(11) DEFAULT NULL,
  `examination_date` date NOT NULL,
  `examination_type` varchar(50) DEFAULT NULL,
  `Result` varchar(100) DEFAULT NULL,
  `Notes` text DEFAULT NULL,
  `technician_id` int(11) DEFAULT NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci;

--
-- Dumping data for table `examinations`
--

INSERT INTO `examinations` (`examination_id`, `patient_id`, `examination_date`, `examination_type`, `Result`, `Notes`, `technician_id`) VALUES
(1, 1, '2024-01-15', 'MRI Brain', 'Pending', 'Routine check-up for MS symptoms', 1),
(2, 2, '2024-01-20', 'MRI Brain with Contrast', 'Completed', 'Follow-up examination', 1),
(3, 3, '2024-02-01', 'MRI Brain', 'Completed', 'Initial diagnosis scan', 2);

-- --------------------------------------------------------

--
-- Table structure for table `image`
--

CREATE TABLE `image` (
  `image_id` int(11) NOT NULL,
  `examination_id` int(11) DEFAULT NULL,
  `image_path` varchar(500) NOT NULL,
  `capture_date` date DEFAULT NULL,
  `image_type` varchar(50) DEFAULT NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci;

--
-- Dumping data for table `image`
--

INSERT INTO `image` (`image_id`, `examination_id`, `image_path`, `capture_date`, `image_type`) VALUES
(1, 1, '/data/mri/patient1_scan1.nii', '2024-01-15', 'FLAIR'),
(2, 1, '/data/mri/patient1_scan2.nii', '2024-01-15', 'T2'),
(3, 2, '/data/mri/patient2_scan1.nii', '2024-01-20', 'FLAIR'),
(4, 3, '/data/mri/patient3_scan1.nii', '2024-02-01', 'FLAIR');

-- --------------------------------------------------------

--
-- Table structure for table `image_processing`
--

CREATE TABLE `image_processing` (
  `processing_id` int(11) NOT NULL,
  `image_id` int(11) DEFAULT NULL,
  `processing_method` varchar(100) DEFAULT NULL,
  `processing_results` text DEFAULT NULL,
  `processing_date` date DEFAULT curdate()
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci;

--
-- Dumping data for table `image_processing`
--

INSERT INTO `image_processing` (`processing_id`, `image_id`, `processing_method`, `processing_results`, `processing_date`) VALUES
(1, 1, 'Skull Stripping', 'Successfully completed', '2024-01-16'),
(2, 1, 'Bias Correction', 'N4 bias correction applied', '2024-01-16'),
(3, 2, 'Intensity Normalization', 'Normalization completed', '2024-01-16');

-- --------------------------------------------------------

--
-- Table structure for table `lesions`
--

CREATE TABLE `lesions` (
  `lesion_id` int(11) NOT NULL,
  `prediction_id` int(11) DEFAULT NULL,
  `lesion_volume` decimal(10,4) DEFAULT NULL,
  `x_coordinate` int(11) DEFAULT NULL,
  `y_coordinate` int(11) DEFAULT NULL,
  `z_coordinate` int(11) DEFAULT NULL,
  `brain_region` varchar(100) DEFAULT NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci;

--
-- Dumping data for table `lesions`
--

INSERT INTO `lesions` (`lesion_id`, `prediction_id`, `lesion_volume`, `x_coordinate`, `y_coordinate`, `z_coordinate`, `brain_region`) VALUES
(1, 1, 45.2300, 120, 85, 15, 'Periventricular'),
(2, 1, 12.5600, 95, 110, 12, 'Juxtacortical'),
(3, 2, 8.9000, 105, 95, 18, 'Subcortical');

-- --------------------------------------------------------

--
-- Table structure for table `patients`
--

CREATE TABLE `patients` (
  `Patient_id` int(11) NOT NULL,
  `First_name` varchar(50) NOT NULL,
  `Last_name` varchar(50) NOT NULL,
  `Age` int(11) DEFAULT NULL,
  `Date_of_birth` date DEFAULT NULL,
  `Gender` varchar(10) DEFAULT NULL,
  `registration_date` date DEFAULT curdate()
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci;

--
-- Dumping data for table `patients`
--

INSERT INTO `patients` (`Patient_id`, `First_name`, `Last_name`, `Age`, `Date_of_birth`, `Gender`, `registration_date`) VALUES
(1, 'محمد', 'خالد', 35, '1988-05-15', 'Male', '2023-01-10'),
(2, 'فاطمة', 'عبدالله', 42, '1981-08-22', 'Female', '2023-02-15'),
(3, 'علي', 'سعيد', 28, '1995-03-30', 'Male', '2023-03-20');

-- --------------------------------------------------------

--
-- Table structure for table `predictions`
--

CREATE TABLE `predictions` (
  `prediction_id` int(11) NOT NULL,
  `image_id` int(11) DEFAULT NULL,
  `model_id` int(11) DEFAULT NULL,
  `prediction_result` varchar(50) DEFAULT NULL,
  `confidence_score` decimal(5,4) DEFAULT NULL,
  `prediction_date` timestamp NOT NULL DEFAULT current_timestamp()
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci;

--
-- Dumping data for table `predictions`
--

INSERT INTO `predictions` (`prediction_id`, `image_id`, `model_id`, `prediction_result`, `confidence_score`, `prediction_date`) VALUES
(1, 1, 1, 'MS', 0.8900, '2026-01-06 17:03:36'),
(2, 2, 1, 'MS', 0.7600, '2026-01-06 17:03:36'),
(3, 3, 2, 'Healthy', 0.8200, '2026-01-06 17:03:36'),
(4, 4, 2, 'Uncertain', 0.6500, '2026-01-06 17:03:36');

-- --------------------------------------------------------

--
-- Table structure for table `technician`
--

CREATE TABLE `technician` (
  `Technician_id` int(11) NOT NULL,
  `First_name` varchar(50) NOT NULL,
  `Last_name` varchar(50) NOT NULL,
  `Specialty` varchar(100) DEFAULT NULL,
  `contact_info` varchar(100) DEFAULT NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci;

--
-- Dumping data for table `technician`
--

INSERT INTO `technician` (`Technician_id`, `First_name`, `Last_name`, `Specialty`, `contact_info`) VALUES
(1, 'مريم', 'حسن', 'MRI Technician', 'maryam.hassan@hospital.com'),
(2, 'عبدالله', 'فارس', 'CT Scan Technician', 'abdullah.fares@hospital.com'),
(3, 'نور', 'ياسين', 'X-Ray Technician', 'noor.yaseen@hospital.com');

--
-- Indexes for dumped tables
--

--
-- Indexes for table `ai_models`
--
ALTER TABLE `ai_models`
  ADD PRIMARY KEY (`model_id`);

--
-- Indexes for table `diagnoses`
--
ALTER TABLE `diagnoses`
  ADD PRIMARY KEY (`diagnosis_id`),
  ADD KEY `patient_id` (`patient_id`),
  ADD KEY `doctor_id` (`doctor_id`);

--
-- Indexes for table `doctor`
--
ALTER TABLE `doctor`
  ADD PRIMARY KEY (`Doctor_id`),
  ADD UNIQUE KEY `Medical_license` (`Medical_license`);

--
-- Indexes for table `examinations`
--
ALTER TABLE `examinations`
  ADD PRIMARY KEY (`examination_id`),
  ADD KEY `patient_id` (`patient_id`),
  ADD KEY `technician_id` (`technician_id`);

--
-- Indexes for table `image`
--
ALTER TABLE `image`
  ADD PRIMARY KEY (`image_id`),
  ADD KEY `examination_id` (`examination_id`);

--
-- Indexes for table `image_processing`
--
ALTER TABLE `image_processing`
  ADD PRIMARY KEY (`processing_id`),
  ADD KEY `image_id` (`image_id`);

--
-- Indexes for table `lesions`
--
ALTER TABLE `lesions`
  ADD PRIMARY KEY (`lesion_id`),
  ADD KEY `prediction_id` (`prediction_id`);

--
-- Indexes for table `patients`
--
ALTER TABLE `patients`
  ADD PRIMARY KEY (`Patient_id`);

--
-- Indexes for table `predictions`
--
ALTER TABLE `predictions`
  ADD PRIMARY KEY (`prediction_id`),
  ADD KEY `image_id` (`image_id`),
  ADD KEY `model_id` (`model_id`);

--
-- Indexes for table `technician`
--
ALTER TABLE `technician`
  ADD PRIMARY KEY (`Technician_id`);

--
-- AUTO_INCREMENT for dumped tables
--

--
-- AUTO_INCREMENT for table `ai_models`
--
ALTER TABLE `ai_models`
  MODIFY `model_id` int(11) NOT NULL AUTO_INCREMENT, AUTO_INCREMENT=3;

--
-- AUTO_INCREMENT for table `diagnoses`
--
ALTER TABLE `diagnoses`
  MODIFY `diagnosis_id` int(11) NOT NULL AUTO_INCREMENT, AUTO_INCREMENT=4;

--
-- AUTO_INCREMENT for table `doctor`
--
ALTER TABLE `doctor`
  MODIFY `Doctor_id` int(11) NOT NULL AUTO_INCREMENT, AUTO_INCREMENT=4;

--
-- AUTO_INCREMENT for table `examinations`
--
ALTER TABLE `examinations`
  MODIFY `examination_id` int(11) NOT NULL AUTO_INCREMENT, AUTO_INCREMENT=4;

--
-- AUTO_INCREMENT for table `image`
--
ALTER TABLE `image`
  MODIFY `image_id` int(11) NOT NULL AUTO_INCREMENT, AUTO_INCREMENT=5;

--
-- AUTO_INCREMENT for table `image_processing`
--
ALTER TABLE `image_processing`
  MODIFY `processing_id` int(11) NOT NULL AUTO_INCREMENT, AUTO_INCREMENT=4;

--
-- AUTO_INCREMENT for table `lesions`
--
ALTER TABLE `lesions`
  MODIFY `lesion_id` int(11) NOT NULL AUTO_INCREMENT, AUTO_INCREMENT=4;

--
-- AUTO_INCREMENT for table `patients`
--
ALTER TABLE `patients`
  MODIFY `Patient_id` int(11) NOT NULL AUTO_INCREMENT, AUTO_INCREMENT=4;

--
-- AUTO_INCREMENT for table `predictions`
--
ALTER TABLE `predictions`
  MODIFY `prediction_id` int(11) NOT NULL AUTO_INCREMENT, AUTO_INCREMENT=5;

--
-- AUTO_INCREMENT for table `technician`
--
ALTER TABLE `technician`
  MODIFY `Technician_id` int(11) NOT NULL AUTO_INCREMENT, AUTO_INCREMENT=4;

--
-- Constraints for dumped tables
--

--
-- Constraints for table `diagnoses`
--
ALTER TABLE `diagnoses`
  ADD CONSTRAINT `diagnoses_ibfk_1` FOREIGN KEY (`patient_id`) REFERENCES `patients` (`Patient_id`),
  ADD CONSTRAINT `diagnoses_ibfk_2` FOREIGN KEY (`doctor_id`) REFERENCES `doctor` (`Doctor_id`);

--
-- Constraints for table `examinations`
--
ALTER TABLE `examinations`
  ADD CONSTRAINT `examinations_ibfk_1` FOREIGN KEY (`patient_id`) REFERENCES `patients` (`Patient_id`),
  ADD CONSTRAINT `examinations_ibfk_2` FOREIGN KEY (`technician_id`) REFERENCES `technician` (`Technician_id`);

--
-- Constraints for table `image`
--
ALTER TABLE `image`
  ADD CONSTRAINT `image_ibfk_1` FOREIGN KEY (`examination_id`) REFERENCES `examinations` (`examination_id`);

--
-- Constraints for table `image_processing`
--
ALTER TABLE `image_processing`
  ADD CONSTRAINT `image_processing_ibfk_1` FOREIGN KEY (`image_id`) REFERENCES `image` (`image_id`);

--
-- Constraints for table `lesions`
--
ALTER TABLE `lesions`
  ADD CONSTRAINT `lesions_ibfk_1` FOREIGN KEY (`prediction_id`) REFERENCES `predictions` (`prediction_id`);

--
-- Constraints for table `predictions`
--
ALTER TABLE `predictions`
  ADD CONSTRAINT `predictions_ibfk_1` FOREIGN KEY (`image_id`) REFERENCES `image` (`image_id`),
  ADD CONSTRAINT `predictions_ibfk_2` FOREIGN KEY (`model_id`) REFERENCES `ai_models` (`model_id`);
COMMIT;

/*!40101 SET CHARACTER_SET_CLIENT=@OLD_CHARACTER_SET_CLIENT */;
/*!40101 SET CHARACTER_SET_RESULTS=@OLD_CHARACTER_SET_RESULTS */;
/*!40101 SET COLLATION_CONNECTION=@OLD_COLLATION_CONNECTION */;


-- جدول المستخدمين
CREATE TABLE IF NOT EXISTS users (
    id INT AUTO_INCREMENT PRIMARY KEY,
    username VARCHAR(50) NOT NULL UNIQUE,
    password_hash VARCHAR(255) NOT NULL,
    full_name VARCHAR(100),
    role ENUM('Admin', 'Doctor', 'Radiologist') DEFAULT 'Doctor',
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- جدول التقارير
CREATE TABLE IF NOT EXISTS reports (
    report_id INT AUTO_INCREMENT PRIMARY KEY,
    patient_id INT NOT NULL,
    diagnosis_result VARCHAR(50),
    lesion_count INT,
    total_volume FLOAT,
    report_date DATETIME DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT fk_patient FOREIGN KEY (patient_id)
        REFERENCES patients(Patient_id)
        ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- إضافة admin افتراضي
INSERT INTO users (username, password_hash, full_name, role) 
VALUES ('admin', 'admin123', 'System Administrator', 'Admin')
ON DUPLICATE KEY UPDATE username=username;
