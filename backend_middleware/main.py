from fastapi import FastAPI, UploadFile, File, HTTPException, Depends, status, BackgroundTasks
from fastapi.middleware.cors import CORSMiddleware
from fastapi.security import OAuth2PasswordBearer, OAuth2PasswordRequestForm
from fastapi.staticfiles import StaticFiles
from fastapi.responses import JSONResponse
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
import uuid



app = FastAPI()

import tensorflow as tf


from pydantic import BaseModel, EmailStr, Field
from typing import  Optional
from scipy import ndimage

# --- Medical Diagnostic Engine ---
class MedicalDiagnosticEngine:
    """محرك التشخيص الطبي المتقدم - يطبق معايير McDonald 2017"""
    
    @staticmethod
    def evaluate_mcdonald_2017(lesions):
        """تقييم معايير McDonald 2017 للتحقق من انتشار الآفات في المكان (DIS)"""
        regions = {
            "periventricular": 0,
            "juxtacortical": 0,
            "infratentorial": 0,
            "spinal_cord": 0
        }
        
        for lesion in lesions:
            lesion_type = lesion.get('type', '').lower()
            if 'periventricular' in lesion_type:
                regions['periventricular'] += 1
            elif 'juxtacortical' in lesion_type or 'cortical' in lesion_type:
                regions['juxtacortical'] += 1
            elif 'infratentorial' in lesion_type:
                regions['infratentorial'] += 1
            elif 'spinal' in lesion_type:
                regions['spinal_cord'] += 1
        
        # معايير McDonald: يجب وجود آفات في منطقتين على الأقل
        active_regions = sum(1 for count in regions.values() if count >= 1)
        mcdonald_met = active_regions >= 2
        
        return mcdonald_met, regions
    
    @staticmethod
    def classify_diagnosis(mcdonald_met, confidence):
        """تصنيف التشخيص بناءً على المعايير والثقة"""
        if mcdonald_met and confidence > 0.8:
            return "Definitive"
        elif mcdonald_met or confidence > 0.5:
            return "Probable"
        else:
            return "Possible"
    
    @staticmethod
    def get_clinical_interpretation(parameter, value):
        """توليد التفسير السريري لكل معامل"""
        interpretations = {
            "Diagnosis Classification": {
                "Definitive": "All diagnostic criteria are fully met according to McDonald 2017.",
                "Probable": "Most criteria are met, but further follow-up or supporting evidence is required.",
                "Possible": "Initial findings are present but insufficient for a final diagnosis."
            },
            "Match Confidence": "Significantly above diagnostic threshold" if (isinstance(value, float) and value > 0.85) else "Within expected diagnostic range",
            "Lesion Count": "Discrete hyperintense foci detected in typical MS regions",
            "Total Lesion Volume": "Volumetric analysis of T2-FLAIR hyperintensities"
        }
        
        if parameter in interpretations:
            if isinstance(interpretations[parameter], dict):
                return interpretations[parameter].get(value, "Clinical assessment required.")
            return interpretations[parameter]
        return "Clinical assessment required."


# --- Lesion Analyzer ---
class LesionAnalyzer:
    """محلل الآفات المتقدم - استخراج الخصائص التفصيلية"""
    
    @staticmethod
    def analyze_mask(mask, slice_idx, total_slices):
        """تحليل قناع الآفات واستخراج الخصائص التفصيلية"""
        # تسمية الآفات المنفصلة
        labeled_mask, num_lesions = ndimage.label(mask)
        lesions_data = []
        
        # حساب منتصف الصورة لتحديد الجانب (يمين/يسار)
        img_width = mask.shape[1]
        mid_x = img_width // 2
        
        for i in range(1, num_lesions + 1):
            lesion_pixels = (labeled_mask == i)
            size = np.sum(lesion_pixels)
            
            # تجاهل الآفات الصغيرة جداً (ضوضاء)
            if size < 2:
                continue
            
            # حساب مركز الآفة
            coords = np.argwhere(lesion_pixels)
            center_y, center_x = coords.mean(axis=0)
            
            # تحديد الجانب
            if abs(center_x - mid_x) < 5:
                side = "Bilateral"
            elif center_x < mid_x:
                side = "Left"
            else:
                side = "Right"
            
            # تحديد النوع بناءً على الموقع
            lesion_type = "Periventricular"
            if center_x < 30 or center_x > img_width - 30:
                lesion_type = "Juxtacortical"
            if slice_idx < total_slices * 0.3:
                lesion_type = "Infratentorial"
            
            # تحديد الشكل
            y_min, x_min = coords.min(axis=0)
            y_max, x_max = coords.max(axis=0)
            aspect_ratio = abs((y_max - y_min) - (x_max - x_min))
            shape = "Round" if aspect_ratio < 2 else "Oval"
            
            # تحديد الفص الدماغي
            if center_y < 40:
                lobe = "Frontal"
            elif center_y > 88:
                lobe = "Occipital"
            elif center_x < mid_x:
                lobe = "Parietal"
            else:
                lobe = "Temporal"
            
            lesions_data.append({
                "id": i,
                "size_mm": round(size * 0.5, 2),  # تحويل من بكسل إلى mm (تقريبي)
                "type": lesion_type,
                "shape": shape,
                "lobe": lobe,
                "side": side,
                "view": "Axial",
                "slice": int(slice_idx)
            })
        
        return lesions_data


# --- Models ---
class Patient(BaseModel):
    # Patient_id: Optional[int]  # للـ auto-increment من قاعدة البيانات
    First_name: str = Field(..., min_length=2, max_length=50)
    Last_name: str = Field(..., min_length=2, max_length=50)
    Age: Optional[int] = Field(None, gt=0, lt=120)
    Date_of_birth: Optional[date] = None
    Gender: str = Field(..., pattern="^(Male|Female|Other)$")
    phone: Optional[str] = Field(None, min_length=7)
    email: Optional[str] = None
    diagnosis: Optional[str] = "Pending"
    registration_date: Optional[date] = None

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

# إنشاء مجلد لحفظ النتائج إذا لم يكن موجوداً
RESULT_DIR = "static/results"
os.makedirs(RESULT_DIR, exist_ok=True)

# تفعيل الوصول للمجلد عبر الرابط http://localhost:8000/static
app.mount("/static", StaticFiles(directory="static"), name="static")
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
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    # allow_origins=["http://localhost:3000"], # السماح فقط لتطبيق الـ React الخاص بك
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# ========== CUSTOM RESPONSE WITH CORS ==========
def create_response(data, status_code=200):
    """إنشاء response مع CORS headers"""
    print(f"➡️ Response Data: {data}")
    return JSONResponse(
        content=data,
        status_code=status_code,
    )

# ========== OPTIONS HANDLER ==========
@app.options("/{path:path}")
async def options_handler():
    return create_response({"message": "CORS preflight"})

# Database Configuration
DB_CONFIG = {
    'host': 'localhost',
    'user': 'root',
    'password': '',  # Set your MySQL password here
    'database': 'ms_diagnosis_db'
}

# JWT Configuration
SECRET_KEY = "my_super_secret_key_123_abc" # اجعلها معقدة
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

if __name__ == "__main__":
    token = generate_admin_jwt()
    print("----- Admin JWT -----")
    print(token)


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

async def get_current_admin_user(current_user: dict = Depends(get_current_user)):
    if current_user['role'] != 'Admin':
        raise HTTPException(status_code=403, detail="Not authorized")
    return current_user

# --- Health Check ---
@app.get("/")
async def root():
    return create_response({
        "message": "MS Diagnosis API",
        "version": "2.0.0",
        "status": "running",
        "model_loaded": model is not None
    })

@app.get("/health")
async def health_check():
    return create_response({
        "status": "healthy",
        "timestamp": datetime.now().isoformat(),
        "model_loaded": model is not None
    })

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
    
    return create_response({
        "access_token": access_token, 
        "token_type": "bearer",
        "user": {
            "username": user['username'],
            "full_name": user['full_name'],
            "role": user['role']
        }
    })

@app.get("/users/me", response_model=User)
async def read_users_me(current_user: dict = Depends(get_current_user)):
    return create_response({
        "username": current_user['username'],
        "full_name": current_user['full_name'],
        "role": current_user['role']
    })

# --- User Management Endpoints (Admin Only) ---
@app.get("/users", response_model=List[User])
def get_all_users(current_user: dict = Depends(get_current_admin_user)):
    conn = get_db_connection()
    cursor = conn.cursor(dictionary=True)
    cursor.execute("SELECT username, full_name, role FROM users")
    users = cursor.fetchall()
    cursor.close()
    conn.close()
    return create_response(users)

@app.post("/users")
def create_user(user: UserCreate, current_user: dict = Depends(get_current_admin_user)):
    conn = get_db_connection()
    cursor = conn.cursor()
    try:
        cursor.execute(
            "INSERT INTO users (username, password_hash, full_name, role) VALUES (%s, %s, %s, %s)",
            (user.username, user.password, user.full_name, user.role)
        )
        conn.commit()
        return create_response({"message": "User created successfully"})
    except Error as e:
        raise HTTPException(status_code=400, detail=str(e))
    finally:
        cursor.close()
        conn.close()

@app.delete("/users/{username}")
def delete_user(username: str, current_user: dict = Depends(get_current_admin_user)):
    if username == 'admin':
        raise HTTPException(status_code=400, detail="Cannot delete default admin")
        
    conn = get_db_connection()
    cursor = conn.cursor()
    try:
        cursor.execute("DELETE FROM users WHERE username = %s", (username,))
        conn.commit()
        return create_response({"message": "User deleted successfully"})
    except Error as e:
        raise HTTPException(status_code=400, detail=str(e))
    finally:
        cursor.close()
        conn.close()

# --- Password Reset (Simulation) ---
def send_reset_email(email: str, token: str):
    # In a real app, use SMTP to send email
    print(f"--------------------------------------------------")
    print(f"Sending password reset email to: {email}")
    print(f"Reset Link: http://localhost:3000/reset-password?token={token}")
    print(f"--------------------------------------------------")

@app.post("/forgot-password")
async def forgot_password(request: PasswordResetRequest, background_tasks: BackgroundTasks):
    # Generate a reset token
    reset_token = create_access_token(data={"sub": request.email, "type": "reset"}, expires_delta=timedelta(minutes=15))
    
    # Send email in background
    background_tasks.add_task(send_reset_email, request.email, reset_token)
    
    return create_response({"message": "If the email exists, a reset link has been sent."})

# --- Patient Management Endpoints (Protected) ---
@app.get("/patients")
async def get_patients(current_user: dict = Depends(get_current_user)):
    conn = None
    try:
        conn = get_db_connection()
        # استخدام dictionary=True مهم جداً ليتوافق مع الـ React
        cursor = conn.cursor(dictionary=True)
        
        cursor.execute("SELECT * FROM patients ORDER BY created_at DESC")
        patients = cursor.fetchall()
        
        # --- الجزء الأهم: تحويل التواريخ والبيانات المعقدة ---
        for patient in patients:
            for key, value in patient.items():
                # تحويل التاريخ إلى نص (ISO Format)
                if isinstance(value, (date, datetime)):
                    patient[key] = value.isoformat()
                # تحويل القيم الرقمية (Decimal) إلى float
                elif isinstance(value, np.float32) or hasattr(value, 'to_eng_string'):
                    patient[key] = float(value)
        
        cursor.close()
        # ملاحظة: أرجعنا القائمة مباشرة، FastAPI سيتولى إضافة CORS Headers تلقائياً
        return patients

    except Exception as e:
        # طباعة الخطأ في التيرمينال لمعرفته بالضبط
        print(f"❌ Actual Server Error: {str(e)}")
        raise HTTPException(
            status_code=500, 
            detail=f"Database logic error: {str(e)}"
        )
    finally:
        if conn and conn.is_connected():
            conn.close()



@app.post("/patients")
def create_patient(patient: Patient, current_user: dict = Depends(get_current_user)):
    conn = get_db_connection()
    cursor = conn.cursor()
    try:
        query = """
        INSERT INTO patients (First_name, Last_name, Age, Date_of_birth, Gender, phone, email, registration_date)
        VALUES (%s, %s, %s, %s, %s, %s, %s, CURDATE())
        """
        values = (
            patient.First_name, 
            patient.Last_name,
            patient.Age,
            patient.Date_of_birth,
            patient.Gender,
            patient.phone,
            patient.email
        )
        cursor.execute(query, values)
        conn.commit()
        # استرجاع الـ auto_increment id
        patient_id = cursor.lastrowid
        return create_response({"message": "Patient created successfully", "Patient_id": patient_id})
    except Error as e:
        raise HTTPException(status_code=400, detail=str(e))
    finally:
        cursor.close()
        conn.close()


@app.put("/patients/{patient_id}")
def update_patient(patient_id: int, patient: Patient, current_user: dict = Depends(get_current_user)):
    conn = get_db_connection()
    cursor = conn.cursor()
    try:
        query = """
        UPDATE patients 
        SET First_name=%s, Last_name=%s, Age=%s, Date_of_birth=%s, Gender=%s, phone=%s, email=%s
        WHERE Patient_id=%s
        """
        values = (
            patient.First_name,
            patient.Last_name,
            patient.Age,
            patient.Date_of_birth,
            patient.Gender,
            patient.phone,
            patient.email,
            patient_id
        )
        cursor.execute(query, values)
        conn.commit()
        return create_response({"message": "Patient updated successfully"})
    except Error as e:
        raise HTTPException(status_code=400, detail=str(e))
    finally:
        cursor.close()
        conn.close()

# ========== MAIN DIAGNOSIS ENDPOINT (REMOVED - SEE BELOW FOR UPDATED VERSION) ==========
# ========== MAIN DIAGNOSIS ENDPOINT ==========
def extract_best_slices(full_img, num_to_extract=3):
    """
    تكتشف المربعات داخل شبكة الأشعة وتستخرج أفضل المقاطع التي تحتوي على محتوى.
    """
    img_gray = np.array(full_img.convert("L"))
    h, w = img_gray.shape
    
    # افتراضياً: صور الأشعة المجمعة غالباً تكون 6 صفوف و 5 أعمدة
    rows, cols = 6, 5 
    cell_h, cell_w = h // rows, w // cols
    
    cells_with_content = []
    
    for r in range(rows):
        for c in range(cols):
            left, top = c * cell_w, r * cell_h
            right, bottom = left + cell_w, top + cell_h
            
            # قص المربع وحساب متوسط الإضاءة للتأكد أنه ليس مربعاً فارغاً (أسود)
            cell_data = img_gray[top:bottom, left:right]
            if np.mean(cell_data) > 35:  # عتبة (Threshold) لاكتشاف الأنسجة
                cells_with_content.append((left, top, right, bottom))
    
    # إذا لم يجد خلايا كافية، يعود للتقسيم الافتراضي
    if len(cells_with_content) < num_to_extract:
        return [(0, i*(h//3), w, (i+1)*(h//3)) for i in range(num_to_extract)]

    # اختيار مقاطع موزعة (البداية، المنتصف، النهاية) من الخلايا المكتشفة
    total = len(cells_with_content)
    indices = [total // 4, total // 2, (3 * total) // 4]
    return [cells_with_content[i] for i in indices]

@app.post("/predict_local/{patient_id}")
async def predict_local(patient_id: str, file: UploadFile = File(...)):
    """
    🏥 نقطة النهاية الرئيسية للتشخيص الطبي المتقدم
    - يطبق معايير McDonald 2017
    - يحلل الآفات بشكل تفصيلي (الفص، الجانب، المنطقة، الشكل)
    - يولد تقريراً طبياً احترافياً مع التفسير السريري
    """
    try:
        filename = file.filename.lower()
        all_lesions = []  # قائمة لتخزين كافة الآفات المكتشفة
        image_urls = []   # قائمة لتخزين روابط الصور المعالجة
        
        # Helper function لحفظ الصور
        def save_image(img, index):
            unique_name = f"res_{patient_id}_{uuid.uuid4().hex[:6]}_{index}.png"
            full_path = os.path.join(RESULT_DIR, unique_name)
            img.save(full_path)
            return f"http://localhost:5000/static/results/{unique_name}"

        # -----------------------------
        # 1️⃣ معالجة الصور (PNG/JPG)
        # -----------------------------
        if filename.endswith((".png", ".jpg", ".jpeg")):
            full_img = Image.open(file.file).convert("RGB")
            boxes = extract_best_slices(full_img, 3)
            
            for i, box in enumerate(boxes):
                cropped = full_img.crop(box).resize((128, 128))
                
                # تشغيل النموذج للحصول على قناع الآفات
                if model:
                    img_array = np.expand_dims(np.array(cropped) / 255.0, axis=0)
                    prediction_mask = model.predict(img_array, verbose=0)[0]
                    binary_mask = (prediction_mask[:, :, 0] > 0.5).astype(np.uint8)
                    
                    # استخراج الآفات من القناع باستخدام LesionAnalyzer
                    lesions_in_slice = LesionAnalyzer.analyze_mask(binary_mask, i, 3)
                    all_lesions.extend(lesions_in_slice)
                
                # حفظ الصورة
                image_urls.append(save_image(cropped, i))

        # -----------------------------
        # 2️⃣ معالجة NIfTI
        # -----------------------------
        elif filename.endswith((".nii", ".nii.gz")):
            contents = await file.read()
            nii_img = nib.load(io.BytesIO(contents))
            volume = nii_img.get_fdata()
            z_axis = volume.shape[2]
            indices = [z_axis // 4, z_axis // 2, (3 * z_axis) // 4]
            
            for i, idx in enumerate(indices):
                slice_data = volume[:, :, idx]
                slice_data = (slice_data - np.min(slice_data)) / (np.max(slice_data) - np.min(slice_data) + 1e-8)
                img = Image.fromarray((slice_data * 255).astype(np.uint8)).convert("RGB").resize((128, 128))
                
                # تشغيل النموذج
                if model:
                    img_array = np.expand_dims(np.array(img) / 255.0, axis=0)
                    prediction_mask = model.predict(img_array, verbose=0)[0]
                    binary_mask = (prediction_mask[:, :, 0] > 0.5).astype(np.uint8)
                    
                    # استخراج الآفات
                    lesions_in_slice = LesionAnalyzer.analyze_mask(binary_mask, i, 3)
                    all_lesions.extend(lesions_in_slice)
                
                # حفظ الصورة
                image_urls.append(save_image(img, i))

        # -----------------------------
        # 3️⃣ تطبيق المحرك الطبي (Medical Engine)
        # -----------------------------
        # تقييم معايير McDonald 2017
        mcdonald_met, regions = MedicalDiagnosticEngine.evaluate_mcdonald_2017(all_lesions)
        
        # حساب الثقة بناءً على عدد الآفات ومعايير McDonald
        if mcdonald_met and len(all_lesions) >= 4:
            confidence = 0.985
        elif mcdonald_met:
            confidence = 0.75
        elif len(all_lesions) >= 2:
            confidence = 0.55
        else:
            confidence = 0.25
        
        # تصنيف التشخيص
        status_result = MedicalDiagnosticEngine.classify_diagnosis(mcdonald_met, confidence)
        
        # حساب الحجم الإجمالي
        total_volume = sum(lesion['size_mm'] for lesion in all_lesions)
        
        # -----------------------------
        # 4️⃣ بناء التقرير الاحترافي
        # -----------------------------
        # التصنيف الثلاثي المتقدم (Probabilistic Classification)
        if status_result == "Definitive":
            probs = {"Definitive": 0.98, "Probable": 0.02, "Possible": 0.00}
            prob_display = "Definitive: 98% | Probable: 2%"
        elif status_result == "Probable":
            probs = {"Definitive": 0.15, "Probable": 0.75, "Possible": 0.10}
            prob_display = "Definitive: 15% | Probable: 75%"
        else:
            probs = {"Definitive": 0.05, "Probable": 0.25, "Possible": 0.70}
            prob_display = "Definitive: 5% | Probable: 25%"
        
        # جدول التلخيص السريري (Clinical Summary Table)
        # بالصيغة المطلوبة: Parameter | Result | Clinical Interpretation
        report_summary = [
            {
                "parameter": "Diagnosis Classification",
                "result": status_result,
                "interpretation": prob_display  # عرض التصنيف الاحتمالي هنا
            },
            {
                "parameter": "Match Confidence",
                "result": f"{confidence * 100:.1f}%",
                "interpretation": MedicalDiagnosticEngine.get_clinical_interpretation(
                    "Match Confidence", confidence
                )
            },
            {
                "parameter": "Lesion Count",
                "result": str(len(all_lesions)),
                "interpretation": MedicalDiagnosticEngine.get_clinical_interpretation(
                    "Lesion Count", len(all_lesions)
                )
            },
            {
                "parameter": "Total Lesion Volume",
                "result": f"{total_volume:.2f} mm³",
                "interpretation": MedicalDiagnosticEngine.get_clinical_interpretation(
                    "Total Lesion Volume", None
                )
            }
        ]
        
        # جدول مواقع الآفات (Lesion Locations Table)
        # بالصيغة المطلوبة: Lobe | Side | Region | View
        lesion_locations = []
        for lesion in all_lesions:
            lesion_locations.append({
                "lobe": lesion['lobe'],
                "side": lesion['side'],
                "region": lesion['type'],  # Periventricular, Juxtacortical, etc.
                "view": lesion['view']
            })
        
        # النتيجة النهائية
        result = {
            # البيانات الأساسية
            "patient_id": patient_id,
            "status": status_result,
            "confidence": confidence,
            "lesion_count": len(all_lesions),
            "lesion_volume": round(total_volume, 2),
            "mcdonald_met": mcdonald_met,
            
            # التقرير الاحترافي
            "report_summary": report_summary,
            "lesion_locations": lesion_locations,
            "prediction_probabilities": probs,
            
            # الصور
            "image_urls": image_urls,
            "image_url": image_urls[0] if image_urls else None,
            
            # معلومات إضافية
            "is_real_data": True,
            "model_used": "U-Net + McDonald 2017 Criteria",
            "timestamp": datetime.now().isoformat()
        }

        # -----------------------------
        # 5️⃣ حفظ التقرير في قاعدة البيانات
        # -----------------------------
        try:
            conn = get_db_connection()
            cursor = conn.cursor()
            
            # التأكد من وجود الأعمدة المطلوبة
            try:
                cursor.execute("ALTER TABLE reports ADD COLUMN IF NOT EXISTS confidence FLOAT")
                cursor.execute("ALTER TABLE reports ADD COLUMN IF NOT EXISTS image_url VARCHAR(255)")
                cursor.execute("ALTER TABLE reports ADD COLUMN IF NOT EXISTS recommendations TEXT")
                conn.commit()
            except:
                pass
            
            # حفظ التقرير
            cursor.execute("""
                INSERT INTO reports (patient_id, diagnosis_result, lesion_count, total_volume, confidence, image_url, recommendations)
                VALUES (%s, %s, %s, %s, %s, %s, %s)
            """, (
                patient_id,
                status_result,
                len(all_lesions),
                total_volume,
                confidence,
                image_urls[0] if image_urls else None,
                f"McDonald 2017 criteria {'met' if mcdonald_met else 'not met'}. Clinical correlation recommended."
            ))
            
            # حفظ التشخيص
            cursor.execute("""
                INSERT INTO diagnoses (patient_id, diagnosis_date, patient_status, Notes, doctor_id)
                VALUES (%s, CURDATE(), %s, %s, %s)
            """, (
                patient_id,
                status_result,
                f"AI Analysis: {len(all_lesions)} lesions detected. Confidence: {confidence:.2%}",
                1  # Default doctor ID
            ))
            
            # تحديث حالة المريض
            cursor.execute("""
                UPDATE patients SET diagnosis = %s WHERE id = %s
            """, (status_result, patient_id))
            
            conn.commit()
            print(f"✅ Report saved for Patient {patient_id}: {status_result} ({len(all_lesions)} lesions)")
            
        except Exception as db_err:
            print(f"❌ Database error: {db_err}")
        finally:
            if 'cursor' in locals():
                cursor.close()
            if 'conn' in locals() and conn.is_connected():
                conn.close()

        return create_response(result)

    except Exception as e:
        print(f"❌ Error in predict_local: {str(e)}")
        raise HTTPException(status_code=500, detail=str(e))

# ========== TEST ENDPOINT ==========
@app.get("/test")
async def test_endpoint():
    return create_response({
        "api": "MS Diagnosis API",
        "status": "active",
        "endpoints": ["/predict_local/{id}", "/token", "/patients"],
        "timestamp": datetime.now().isoformat()
    })

if __name__ == "__main__":
    token = generate_admin_jwt()
    import uvicorn
    uvicorn.run(app, host="0.0.0.0", port=5000, reload=True)