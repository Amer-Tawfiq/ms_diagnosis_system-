CREATE DATABASE IF NOT EXISTS ms_diagnosis_db;
USE ms_diagnosis_db;


CREATE TABLE IF NOT EXISTS patients (
    id VARCHAR(50) NOT NULL PRIMARY KEY,
    name VARCHAR(100) NOT NULL,
    age INT,
    gender VARCHAR(10),
    phone VARCHAR(20),
    email VARCHAR(100),
    diagnosis ENUM('Definitive', 'Probable', 'Possible', 'Negative', 'Pending') DEFAULT 'Pending',
    last_exam DATE,
    created_at DATE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;


CREATE TABLE IF NOT EXISTS reports (
    report_id INT AUTO_INCREMENT PRIMARY KEY,
    patient_id VARCHAR(50) NOT NULL,
    diagnosis_result VARCHAR(50),
    lesion_count INT,
    total_volume FLOAT,
    confidence FLOAT,
    image_url VARCHAR(255),
    recommendations TEXT,
    report_summary JSON,
    lesion_locations JSON,
    doctor_id INT,
    report_date DATETIME DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT fk_patient FOREIGN KEY (patient_id) 
        REFERENCES patients(Patient_id) 
        ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

CREATE TABLE IF NOT EXISTS users (
    id INT AUTO_INCREMENT PRIMARY KEY,
    username VARCHAR(50) NOT NULL UNIQUE,
    password_hash VARCHAR(255) NOT NULL,
    full_name VARCHAR(100),
    role ENUM('Admin', 'Doctor', 'Radiologist') DEFAULT 'Doctor',
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP
);


-- Insert a default admin user (Password: admin123)
-- Note: In production, use a proper password hashing library like bcrypt
INSERT INTO users (username, password_hash, full_name, role) 
VALUES ('admin', 'admin123', 'System Administrator', 'Admin')
ON DUPLICATE KEY UPDATE username=username;
