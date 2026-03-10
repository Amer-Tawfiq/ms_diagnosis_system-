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
    cursor.execute("DESCRIBE reports")
    columns = [row[0] for row in cursor.fetchall()]
    print(f"Columns in reports table: {columns}")
    
    if 'doctor_id' not in columns:
        print("doctor_id column MISSING in reports table")
    else:
        print("doctor_id column EXISTS in reports table")
        
except Exception as e:
    print(f"Error: {e}")
finally:
    if 'conn' in locals() and conn.is_connected():
        conn.close()
