import mysql.connector

DB_CONFIG = {
    'host': 'localhost',
    'user': 'root',
    'password': '',
    'database': 'ms_diagnosis_db'
}

try:
    conn = mysql.connector.connect(**DB_CONFIG)
    cursor = conn.cursor()
    
    # Check if column exists first
    cursor.execute("DESCRIBE reports")
    columns = [row[0] for row in cursor.fetchall()]
    
    if 'doctor_id' not in columns:
        print("Adding doctor_id column to reports table...")
        # Add column allowing NULL initially to avoid issues with existing records
        cursor.execute("ALTER TABLE reports ADD COLUMN doctor_id INT NULL")
        # Add foreign key constraint
        cursor.execute("ALTER TABLE reports ADD CONSTRAINT fk_reports_doctor FOREIGN KEY (doctor_id) REFERENCES users(id)")
        conn.commit()
        print("doctor_id column added successfully.")
    else:
        print("doctor_id column already exists.")
        
except Exception as e:
    print(f"Error: {e}")
finally:
    if 'conn' in locals() and conn.is_connected():
        conn.close()
