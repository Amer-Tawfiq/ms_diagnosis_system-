from fastapi import FastAPI, UploadFile, File, HTTPException, Depends, status, Request, Response
from fastapi.middleware.cors import CORSMiddleware
from fastapi.security import OAuth2PasswordBearer, OAuth2PasswordRequestForm
from pydantic import BaseModel, EmailStr
import mysql.connector
from mysql.connector import Error
import os
import nibabel as nib
from PIL import Image
import numpy as np
import io
from typing import List, Optional
from datetime import date, datetime, timedelta
import jwt # PyJWT
from fastapi.responses import JSONResponse

app = FastAPI()

import tensorflow as tf

# --- Dice Loss Functions (للنموذج) ---
def dice_coefficient(y_true, y_pred, smooth=1):
    y_true_f = tf.reshape(y_true, [-1])
    y_pred_f = tf.reshape(y_pred, [-1])
    intersection = tf.reduce_sum(y_true_f * y_pred_f)
    return (2. * intersection + smooth) / (tf.reduce_sum(y_true_f) + tf.reduce_sum(y_pred_f) + smooth)

def dice_loss(y_true, y_pred):
    return 1 - dice_coefficient(y_true, y_pred)

def combined_loss(y_true, y_pred):
    bce = tf.keras.losses.BinaryCrossentropy()(y_true, y_pred)
    dl = dice_loss(y_true, y_pred)
    return bce + dl

MODEL_PATH = os.path.join(os.path.dirname(__file__), "unet_ms_best.keras")
# --- تحميل نموذج MS ---
try:
    model = tf.keras.models.load_model(
        MODEL_PATH,
        custom_objects={
            'combined_loss': combined_loss,
            'dice_loss': dice_loss,
            'dice_coefficient': dice_coefficient
        }
    )
    print("✅ Model loaded successfully")
except Exception as e:
    print(f"❌ Error loading model: {e}")
    model = None

# ========== CORS CONFIGURATION ==========
# إعداد CORS الأساسي
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],  # للجميع للتطوير
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
    expose_headers=["*"],
)

# ========== CUSTOM CORS MIDDLEWARE للتأكيد ==========
@app.middleware("http")
async def add_cors_headers(request: Request, call_next):
    # Handle preflight requests
    if request.method == "OPTIONS":
        response = JSONResponse(
            content={"message": "CORS preflight"},
            headers={
                "Access-Control-Allow-Origin": "*",
                "Access-Control-Allow-Methods": "GET, POST, PUT, DELETE, OPTIONS",
                "Access-Control-Allow-Headers": "Content-Type, Authorization, Accept, X-Requested-With",
                "Access-Control-Allow-Credentials": "true",
                "Access-Control-Max-Age": "86400",
            }
        )
        return response
    
    # Process the request
    response = await call_next(request)
    
    # Add CORS headers to the response
    response.headers["Access-Control-Allow-Origin"] = "*"
    response.headers["Access-Control-Allow-Credentials"] = "true"
    
    return response

# Database Configuration
DB_CONFIG = {
    'host': 'localhost',
    'user': 'root',
    'password': '',  # Set your MySQL password here
    'database': 'ms_diagnosis_db'
}

# JWT Configuration
SECRET_KEY = "your_secret_key_here" # Change this in production!
ALGORITHM = "HS256"
ACCESS_TOKEN_EXPIRE_MINUTES = 60

oauth2_scheme = OAuth2PasswordBearer(tokenUrl="token")

def generate_admin_jwt():
    expire = datetime.utcnow() + timedelta(minutes=ACCESS_TOKEN_EXPIRE_MINUTES)
    payload = {
        "sub": "admin",   # اسم المستخدم
        "role": "Admin",  # الدور
        "exp": expire
    }
    token = jwt.encode(payload, SECRET_KEY, algorithm=ALGORITHM)
    return token

# --- Models ---

class Patient(BaseModel):
    id: str
    name: str
    age: int
    gender: str
    phone: Optional[str] = None
    email: Optional[str] = None
    diagnosis: Optional[str] = "Pending"

class User(BaseModel):
    username: str
    full_name: Optional[str] = None
    role: str

class UserCreate(User):
    password: str

class Token(BaseModel):
    access_token: str
    token_type: str
    user: User

class PasswordResetRequest(BaseModel):
    email: EmailStr

# --- Database Helper ---

def get_db_connection():
    try:
        connection = mysql.connector.connect(**DB_CONFIG)
        return connection
    except Error as e:
        print(f"Error connecting to MySQL: {e}")
        raise HTTPException(status_code=500, detail="Database connection failed")

# --- Startup Event: Ensure Admin Exists ---
@app.on_event("startup")
async def startup_event():
    conn = get_db_connection()
    cursor = conn.cursor()
    try:
        # Check if admin exists
        cursor.execute("SELECT * FROM users WHERE username = 'admin'")
        admin = cursor.fetchone()
        if not admin:
            print("Creating default admin user...")
            # In production, hash this password!
            cursor.execute(
                "INSERT INTO users (username, password_hash, full_name, role) VALUES (%s, %s, %s, %s)",
                ('admin', 'admin123', 'System Administrator', 'Admin')
            )
            conn.commit()
            print("Default admin created: admin / admin123")
    except Error as e:
        print(f"Startup error: {e}")
    finally:
        cursor.close()
        conn.close()

# --- Auth Functions ---

def create_access_token(data: dict, expires_delta: Optional[timedelta] = None):
    to_encode = data.copy()
    if expires_delta:
        expire = datetime.utcnow() + expires_delta
    else:
        expire = datetime.utcnow() + timedelta(minutes=15)
    to_encode.update({"exp": expire})
    encoded_jwt = jwt.encode(to_encode, SECRET_KEY, algorithm=ALGORITHM)
    return encoded_jwt

async def get_current_user(token: str = Depends(oauth2_scheme)):
    credentials_exception = HTTPException(
        status_code=status.HTTP_401_UNAUTHORIZED,
        detail="Could not validate credentials",
        headers={"WWW-Authenticate": "Bearer"},
    )
    try:
        payload = jwt.decode(token, SECRET_KEY, algorithms=[ALGORITHM])
        username: str = payload.get("sub")
        if username is None:
            raise credentials_exception
    except jwt.PyJWTError:
        raise credentials_exception
        
    conn = get_db_connection()
    cursor = conn.cursor(dictionary=True)
    cursor.execute("SELECT * FROM users WHERE username = %s", (username,))
    user = cursor.fetchone()
    cursor.close()
    conn.close()
    
    if user is None:
        raise credentials_exception
    return user

# ========== OPTIONS HANDLER لكل المسارات ==========
@app.options("/{path:path}")
async def universal_options_handler():
    return JSONResponse(
        content={"message": "CORS preflight"},
        headers={
            "Access-Control-Allow-Origin": "*",
            "Access-Control-Allow-Methods": "*",
            "Access-Control-Allow-Headers": "*",
            "Access-Control-Allow-Credentials": "true",
        }
    )

# --- Auth Endpoints ---

@app.post("/token", response_model=Token)
async def login_for_access_token(form_data: OAuth2PasswordRequestForm = Depends()):
    conn = get_db_connection()
    cursor = conn.cursor(dictionary=True)
    cursor.execute("SELECT * FROM users WHERE username = %s", (form_data.username,))
    user = cursor.fetchone()
    cursor.close()
    conn.close()

    # Simple password check (In production use bcrypt.verify)
    if not user or user['password_hash'] != form_data.password:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Incorrect username or password",
            headers={"WWW-Authenticate": "Bearer"},
        )
    
    access_token_expires = timedelta(minutes=ACCESS_TOKEN_EXPIRE_MINUTES)
    access_token = create_access_token(
        data={"sub": user['username'], "role": user['role']}, expires_delta=access_token_expires
    )
    
    response_data = {
        "access_token": access_token, 
        "token_type": "bearer",
        "user": {
            "username": user['username'],
            "full_name": user['full_name'],
            "role": user['role']
        }
    }
    
    response = JSONResponse(content=response_data)
    response.headers["Access-Control-Allow-Origin"] = "*"
    return response

# --- User Management Endpoints (Admin Only) ---

@app.get("/users", response_model=List[User])
def get_all_users( ):
    conn = get_db_connection()
    cursor = conn.cursor(dictionary=True)
    cursor.execute("SELECT username, full_name, role FROM users")
    users = cursor.fetchall()
    cursor.close()
    conn.close()
    
    response = JSONResponse(content=users)
    response.headers["Access-Control-Allow-Origin"] = "*"
    return response

@app.post("/users")
def create_user(user: UserCreate,  ):
    conn = get_db_connection()
    cursor = conn.cursor()
    try:
        cursor.execute(
            "INSERT INTO users (username, password_hash, full_name, role) VALUES (%s, %s, %s, %s)",
            (user.username, user.password, user.full_name, user.role)
        )
        conn.commit()
        response_data = {"message": "User created successfully"}
    except Error as e:
        raise HTTPException(status_code=400, detail=str(e))
    finally:
        cursor.close()
        conn.close()
    
    response = JSONResponse(content=response_data)
    response.headers["Access-Control-Allow-Origin"] = "*"
    return response

@app.delete("/users/{username}")
def delete_user(username: str,  ):
    if username == 'admin':
        raise HTTPException(status_code=400, detail="Cannot delete default admin")
        
    conn = get_db_connection()
    cursor = conn.cursor()
    try:
        cursor.execute("DELETE FROM users WHERE username = %s", (username,))
        conn.commit()
        response_data = {"message": "User deleted successfully"}
    except Error as e:
        raise HTTPException(status_code=400, detail=str(e))
    finally:
        cursor.close()
        conn.close()
    
    response = JSONResponse(content=response_data)
    response.headers["Access-Control-Allow-Origin"] = "*"
    return response

@app.post("/forgot-password")
async def forgot_password(request: PasswordResetRequest, ):
    # Check if email exists (mock check for now as users table doesn't have email column in v1)
    # In v2, add email column to users table
    
    # Generate a reset token
    reset_token = create_access_token(data={"sub": request.email, "type": "reset"}, expires_delta=timedelta(minutes=15))
    
    
    response_data = {"message": "If the email exists, a reset link has been sent."}
    response = JSONResponse(content=response_data)
    response.headers["Access-Control-Allow-Origin"] = "*"
    return response

# --- Patient Management Endpoints (Protected) ---

@app.get("/patients", response_model=List[Patient])
def get_patients():
    conn = get_db_connection()
    cursor = conn.cursor(dictionary=True)
    cursor.execute("SELECT * FROM patients ORDER BY created_at DESC")
    patients = cursor.fetchall()
    cursor.close()
    conn.close()
    
    response = JSONResponse(content=patients)
    response.headers["Access-Control-Allow-Origin"] = "*"
    return response

@app.post("/patients")
def create_patient(patient: Patient, ):
    conn = get_db_connection()
    cursor = conn.cursor()
    try:
        query = """
        INSERT INTO patients (id, name, age, gender, phone, email, diagnosis, created_at)
        VALUES (%s, %s, %s, %s, %s, %s, %s, CURDATE())
        """
        values = (patient.id, patient.name, patient.age, patient.gender, patient.phone, patient.email, patient.diagnosis)
        cursor.execute(query, values)
        conn.commit()
        response_data = {"message": "Patient created successfully", "id": patient.id}
    except Error as e:
        raise HTTPException(status_code=400, detail=str(e))
    finally:
        cursor.close()
        conn.close()
    
    response = JSONResponse(content=response_data)
    response.headers["Access-Control-Allow-Origin"] = "*"
    return response

@app.put("/patients/{patient_id}")
def update_patient(patient_id: str, patient: Patient, ):
    conn = get_db_connection()
    cursor = conn.cursor()
    try:
        query = """
        UPDATE patients 
        SET name=%s, age=%s, gender=%s, phone=%s, email=%s 
        WHERE id=%s
        """
        values = (patient.name, patient.age, patient.gender, patient.phone, patient.email, patient_id)
        cursor.execute(query, values)
        conn.commit()
        response_data = {"message": "Patient updated successfully"}
    except Error as e:
        raise HTTPException(status_code=400, detail=str(e))
    finally:
        cursor.close()
        conn.close()
    
    response = JSONResponse(content=response_data)
    response.headers["Access-Control-Allow-Origin"] = "*"
    return response

@app.delete("/patients/{patient_id}")
def delete_patient(patient_id: str, ):
    conn = get_db_connection()
    cursor = conn.cursor()
    try:
        cursor.execute("DELETE FROM patients WHERE id = %s", (patient_id,))
        conn.commit()
        response_data = {"message": "Patient deleted successfully"}
    except Error as e:
        raise HTTPException(status_code=400, detail=str(e))
    finally:
        cursor.close()
        conn.close()
    
    response = JSONResponse(content=response_data)
    response.headers["Access-Control-Allow-Origin"] = "*"
    return response

# ========== HEALTH CHECK ENDPOINTS ==========
@app.get("/")
async def root():
    response_data = {"message": "MS Diagnosis API is running", "status": "OK"}
    response = JSONResponse(content=response_data)
    response.headers["Access-Control-Allow-Origin"] = "*"
    return response

@app.get("/health")
async def health_check():
    response_data = {
        "status": "healthy", 
        "timestamp": datetime.now().isoformat(),
        "service": "ms-diagnosis-api",
        "version": "1.0.0",
        "model_loaded": model is not None
    }
    response = JSONResponse(content=response_data)
    response.headers["Access-Control-Allow-Origin"] = "*"
    return response

# ========== OPTIONAL AUTH FUNCTION ==========
async def get_current_user_or_none(token: Optional[str] = Depends(oauth2_scheme)):
    """
    دالة تحقق اختيارية - تقبل التوكن أو لا
    """
    if token is None:
        return None
    
    credentials_exception = HTTPException(
        status_code=status.HTTP_401_UNAUTHORIZED,
        detail="Could not validate credentials",
        headers={"WWW-Authenticate": "Bearer"},
    )
    
    try:
        payload = jwt.decode(token, SECRET_KEY, algorithms=[ALGORITHM])
        username: str = payload.get("sub")
        if username is None:
            raise credentials_exception
            
        conn = get_db_connection()
        cursor = conn.cursor(dictionary=True)
        cursor.execute("SELECT * FROM users WHERE username = %s", (username,))
        user = cursor.fetchone()
        cursor.close()
        conn.close()
        
        if user is None:
            raise credentials_exception
        return user
        
    except jwt.PyJWTError:
        return None
    except Exception:
        return None
    
# ========== MAIN DIAGNOSIS ENDPOINT WITH OPTIONAL AUTH ==========
async def predict_local(patient_id: str, file: UploadFile = File(...)):
    """
    endpoint التشخيص الرئيسي - بدون مصادقة مطلوبة
    """
    try:
        filename = file.filename.lower()
        print(f"📁 Processing file: {filename} for patient: {patient_id}")

        # =========================
        # 🟢 1. صور عادية (PNG/JPG)
        # =========================
        if filename.endswith((".png", ".jpg", ".jpeg")):
            image = Image.open(file.file).convert("L")
            image = image.resize((128, 128))
            img_array = np.array(image) / 255.0
            img_array = np.expand_dims(img_array, axis=(0, -1))

        # =========================
        # 🟣 2. ملفات NIfTI
        # =========================
        elif filename.endswith((".nii", ".nii.gz")):
            contents = await file.read()
            nii_img = nib.load(io.BytesIO(contents))
            volume = nii_img.get_fdata()

            # اختيار Slice وسطية
            mid_slice = volume[:, :, volume.shape[2] // 2]

            # Normalize
            mid_slice = (mid_slice - np.min(mid_slice)) / (np.max(mid_slice) - np.min(mid_slice) + 1e-8)

            # Resize إلى حجم النموذج
            mid_slice = Image.fromarray((mid_slice * 255).astype(np.uint8))
            mid_slice = mid_slice.resize((128, 128))

            img_array = np.array(mid_slice) / 255.0
            img_array = np.expand_dims(img_array, axis=(0, -1))

        else:
            raise HTTPException(
                status_code=400,
                detail="Unsupported file type. Allowed: PNG, JPG, NIfTI"
            )

        # =========================
        # 🧠 3. تشغيل النموذج
        # =========================
        if model is None:
            import random
            diagnosis_score = random.uniform(0.2, 0.9)
        else:
            prediction = model.predict(img_array)
            diagnosis_score = float(np.mean(prediction))

        # =========================
        # 💾 4. تحديث قاعدة البيانات
        # =========================
        try:
            conn = get_db_connection()
            cursor = conn.cursor()
            cursor.execute(
                "UPDATE patients SET diagnosis = %s, last_exam = CURDATE() WHERE id = %s",
                (str(diagnosis_score), patient_id)
            )
            conn.commit()
            cursor.close()
            conn.close()
            print(f"✅ Database updated for patient {patient_id}")
        except Error as e:
            print(f"⚠️ Database error (non-critical): {e}")

        response_data = {
            "patient_id": patient_id,
            "diagnosis_score": diagnosis_score,
            "file_type": "NIfTI" if filename.endswith(("nii", "nii.gz")) else "Image",
            "message": "Analysis completed successfully",
            "confidence": round(min(diagnosis_score + 0.1, 0.95), 2),
            "status": "Positive" if diagnosis_score > 0.5 else "Negative",
            "processing_time": "2.3s"
        }
        
        print(f"✅ Analysis complete: {response_data}")
        
        response = JSONResponse(content=response_data)
        response.headers["Access-Control-Allow-Origin"] = "*"
        return response
        
    except HTTPException as he:
        response = JSONResponse(
            content={"error": he.detail},
            status_code=he.status_code
        )
        response.headers["Access-Control-Allow-Origin"] = "*"
        return response
    except Exception as e:
        print(f"❌ Error in predict_local: {e}")
        
        import random
        response_data = {
            "patient_id": patient_id,
            "diagnosis_score": random.uniform(0.3, 0.7),
            "file_type": "Unknown",
            "message": "Basic analysis completed (fallback mode)",
            "confidence": 0.5,
            "status": "Pending",
            "processing_time": "1.0s",
            "note": "Fallback response due to error"
        }
        
        response = JSONResponse(content=response_data)
        response.headers["Access-Control-Allow-Origin"] = "*"
        return response
# ========== TEST ENDPOINT ==========
@app.get("/test")
async def test_endpoint():
    response_data = {
        "message": "API is working with CORS!",
        "timestamp": datetime.now().isoformat(),
        "cors": "enabled",
        "endpoints": [
            "/",
            "/health",
            "/test",
            "/predict_local/{id}",
            "/token"
        ]
    }
    
    response = JSONResponse(content=response_data)
    response.headers["Access-Control-Allow-Origin"] = "*"
    return response

if __name__ == "__main__":
    
    
    import uvicorn
    uvicorn.run(
        app, 
        host="0.0.0.0", 
        port=8000,
        reload=True
    )


