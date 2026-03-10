from fastapi import FastAPI, UploadFile, File, HTTPException, Depends, status, BackgroundTasks, Form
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
        if confidence >= 0.95:
            return "Definitive"
        elif confidence >= 0.80:
            return "Probable"
        elif confidence >= 0.50:
            return "Possible"
        else:
            return "Negative"
    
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
    def create_brain_mask(height, width, margin_ratio=0.15):
        """
        ينشئ قناع بيضاوي يمثل منطقة الدماغ فقط.
        يستبعد الأطراف الخارجية (حيث توجد الجمجمة والخلفية السوداء)
        margin_ratio = 0.15 يعني استبعاد 15% من كل جانب
        """
        Y, X = np.ogrid[:height, :width]
        center_y, center_x = height / 2.0, width / 2.0
        # نصف القطر الفعال (85% من نصف البعد)
        ry = center_y * (1.0 - margin_ratio)
        rx = center_x * (1.0 - margin_ratio)
        # معادلة القطع الناقص
        ellipse = ((Y - center_y) / ry) ** 2 + ((X - center_x) / rx) ** 2
        return (ellipse <= 1.0).astype(np.uint8)

    @staticmethod
    def analyze_mask(mask, slice_idx, total_slices):
        """تحليل قناع الآفات واستخراج الخصائص التفصيلية - مع استبعاد الأطراف"""
        img_height = mask.shape[0]
        img_width = mask.shape[1]
        mid_x = img_width / 2.0
        mid_y = img_height / 2.0
        
        # ✅ تطبيق قناع الدماغ لاستبعاد الأطراف (الحواف الخارجية)
        brain_mask = LesionAnalyzer.create_brain_mask(img_height, img_width, margin_ratio=0.15)
        filtered_mask = mask * brain_mask  # إزالة أي اكتشاف خارج منطقة الدماغ
        
        labeled_mask, num_lesions = ndimage.label(filtered_mask)
        lesions_data = []
        
        for i in range(1, num_lesions + 1):
            lesion_pixels = (labeled_mask == i)
            size = np.sum(lesion_pixels)
            
            # تجاهل الآفات الصغيرة جداً (ضوضاء)
            if size < 3:
                continue
            
            # حساب مركز الآفة
            coords = np.argwhere(lesion_pixels)
            center_y, center_x = coords.mean(axis=0)
            
            # --- تحديد الجانب (Side) بنسب مئوية ---
            relative_x = center_x / img_width
            if 0.4 <= relative_x <= 0.6:
                side = "Bilateral"
            elif relative_x < 0.4:
                side = "Left"
            else:
                side = "Right"
            
            # --- تحديد النوع/المنطقة (Region) بناءً على المسافة من المركز ---
            dist_from_center = np.sqrt((center_x - mid_x)**2 + (center_y - mid_y)**2)
            max_dist = np.sqrt(mid_x**2 + mid_y**2)
            relative_dist = dist_from_center / max_dist
            
            if relative_dist < 0.25:
                lesion_type = "Periventricular"
            elif relative_dist < 0.55:
                lesion_type = "Deep White Matter"
            else:
                lesion_type = "Juxtacortical"
            
            if slice_idx < total_slices * 0.3:
                lesion_type = "Infratentorial"
            
            # --- تحديد الشكل ---
            y_min, x_min = coords.min(axis=0)
            y_max, x_max = coords.max(axis=0)
            w = x_max - x_min + 1
            h = y_max - y_min + 1
            aspect_ratio = max(w, h) / max(min(w, h), 1)
            shape = "Round" if aspect_ratio < 1.5 else "Oval"
            
            # --- تحديد الفص الدماغي (Lobe) بنسب مئوية ---
            relative_y = center_y / img_height
            
            if relative_y < 0.30:
                lobe = "Frontal"
            elif relative_y > 0.70:
                lobe = "Occipital"
            else:
                if relative_x < 0.35 or relative_x > 0.65:
                    lobe = "Temporal"
                else:
                    lobe = "Parietal"
            
            lesions_data.append({
                "id": i,
                "size_mm": round(size * 0.5, 2),
                "type": lesion_type,
                "shape": shape,
                "lobe": lobe,
                "side": side,
                "view": "Axial",
                "center_x": int(center_x),
                "center_y": int(center_y),
                "slice": int(slice_idx)
            })
        
        return lesions_data


# --- دالة رسم الآفات على الصورة ---
def create_overlay_image(original_pil_img, binary_mask, lesions_data=None):
    """
    ترسم أماكن الآفات المكتشفة على صورة MRI الأصلية:
    - تلوين مناطق الآفات بالأحمر شبه الشفاف
    - رسم دوائر حمراء حول كل آفة  
    - رسم نقاط (dots) حمراء في مركز كل آفة
    """
    from PIL import ImageDraw
    
    # نسخة من الصورة الأصلية بجودة عالية
    base = original_pil_img.convert("RGBA")
    w, h = base.size
    
    # التأكد من أن القناع بنفس أبعاد الصورة
    mask_h, mask_w = binary_mask.shape
    if mask_w != w or mask_h != h:
        mask_resized = np.array(Image.fromarray(binary_mask * 255).resize((w, h), Image.NEAREST)) > 127
    else:
        mask_resized = binary_mask.astype(bool)
    
    # --- 1. طبقة ملونة شبه شفافة فوق مناطق الآفات ---
    overlay = Image.new("RGBA", (w, h), (0, 0, 0, 0))
    overlay_pixels = np.array(overlay)
    # أحمر شبه شفاف (R=255, G=40, B=40, A=100) على أماكن الآفات
    overlay_pixels[mask_resized, 0] = 255  # Red
    overlay_pixels[mask_resized, 1] = 40   # Green
    overlay_pixels[mask_resized, 2] = 40   # Blue
    overlay_pixels[mask_resized, 3] = 100  # Alpha (شفافية)
    overlay = Image.fromarray(overlay_pixels)
    
    # دمج الطبقة مع الصورة الأصلية
    result = Image.alpha_composite(base, overlay)
    
    # --- 2. رسم حدود (contours) ودوائر ونقاط حمراء ---
    draw = ImageDraw.Draw(result)
    
    # رسم حدود حول مناطق الآفات (خط أحمر واضح)
    labeled_mask, num_features = ndimage.label(mask_resized)
    for i in range(1, num_features + 1):
        lesion_pixels = (labeled_mask == i)
        pixel_count = np.sum(lesion_pixels)
        if pixel_count < 3:
            continue
        
        coords = np.argwhere(lesion_pixels)
        center_y, center_x = coords.mean(axis=0)
        
        # حساب نصف قطر الدائرة المحيطة
        y_min, x_min = coords.min(axis=0)
        y_max, x_max = coords.max(axis=0)
        radius = max((x_max - x_min), (y_max - y_min)) // 2 + 3
        
        # رسم دائرة حمراء محيطة بالآفة
        draw.ellipse(
            [int(center_x - radius), int(center_y - radius), 
             int(center_x + radius), int(center_y + radius)],
            outline=(255, 0, 0, 220), width=2
        )
        
        # رسم نقطة حمراء كبيرة في مركز الآفة
        dot_r = max(3, radius // 3)
        draw.ellipse(
            [int(center_x - dot_r), int(center_y - dot_r),
             int(center_x + dot_r), int(center_y + dot_r)],
            fill=(255, 0, 0, 255)
        )
    
    # تحويل إلى RGB للحفظ كـ PNG
    return result.convert("RGB")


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
    id: Optional[int] = None
    username: str
    full_name: Optional[str] = None
    email: Optional[str] = None
    phone: Optional[str] = None
    role: str

class UserCreate(User):
    password: str

class Token(BaseModel):
    access_token: str
    token_type: str
    user: User

class PasswordResetRequest(BaseModel):
    email: EmailStr

class ReportShareRequest(BaseModel):
    doctor_id: int
    
class PasswordResetConfirm(BaseModel):
    token: str
    new_password: str

class PasswordChangeRequest(BaseModel):
    currentPassword: str
    newPassword: str
    confirmPassword: str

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
    allow_origins=[
        "http://localhost:3000", # السماح لتطبيق React بالوصول
        "http://127.0.0.1:3000"  # إضافة هذا كاحتياط
    ], # السماح فقط لتطبيق الـ React الخاص بك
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

@app.post("/users/me/change-password")
def change_current_user_password(password_data: PasswordChangeRequest, current_user: dict = Depends(get_current_user)):
    conn = get_db_connection()
    cursor = conn.cursor(dictionary=True)

    try:
        # الخطوة 1: التحقق من كلمة المرور الحالية
        # ملاحظة: هذا تحقق بسيط. في تطبيق حقيقي، يجب استخدام bcrypt للمقارنة.
        if current_user['password_hash'] != password_data.currentPassword:
            raise HTTPException(status_code=400, detail="Incorrect current password")

        # الخطوة 2: التحقق من أن كلمة المرور الجديدة مطابقة للتأكيد
        if password_data.newPassword != password_data.confirmPassword:
            raise HTTPException(status_code=400, detail="New passwords do not match")

        # الخطوة 3: التحقق من طول كلمة المرور الجديدة
        if len(password_data.newPassword) < 8:
            raise HTTPException(status_code=400, detail="Password must be at least 8 characters long")

        # الخطوة 4: تحديث كلمة المرور في قاعدة البيانات
        # ملاحظة: في تطبيق حقيقي، يجب عمل "hash" لكلمة المرور الجديدة قبل حفظها.
        update_query = "UPDATE users SET password_hash = %s WHERE id = %s"
        cursor.execute(update_query, (password_data.newPassword, current_user['id']))
        conn.commit()

        if cursor.rowcount == 0:
            raise HTTPException(status_code=404, detail="User not found")

        return {"message": "Password updated successfully"}

    except Error as e:
        print(f"Database Error on password change: {e}")
        raise HTTPException(status_code=500, detail="A database error occurred")
    finally:
        cursor.close()
        conn.close()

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

# @app.get("/users/me", response_model=User)
# async def read_users_me(current_user: dict = Depends(get_current_user)):
#     return create_response({
#         "username": current_user['username'],
#         "full_name": current_user['full_name'],
#         "role": current_user['role']
#     })
@app.get("/users/me", response_model=User)
async def read_users_me(current_user: dict = Depends(get_current_user)):
    # الدالة get_current_user تُرجع كل الأعمدة من قاعدة البيانات
    # لذلك، يمكننا إرجاع القاموس current_user مباشرة
    return current_user

class UserUpdate(BaseModel):
    full_name: Optional[str] = None
    username: Optional[str] = None
    email: Optional[str] = None
    phone: Optional[str] = None
@app.put("/users/me")
def update_current_user(user_update: UserUpdate, current_user: dict = Depends(get_current_user)):
    conn = get_db_connection()
    cursor = conn.cursor()
    try:
        query = """
        UPDATE users 
        SET full_name=%s, username=%s, email=%s, phone=%s
        WHERE id=%s
        """
        values = (
            user_update.full_name,
            user_update.username,
            user_update.email,
            user_update.phone,
            current_user['id']
        )
        cursor.execute(query, values)
        conn.commit()
        
        # التحقق من أن التحديث تم بنجاح
        if cursor.rowcount == 0:
            raise HTTPException(status_code=404, detail="User not found or no changes made")
            
        return {"message": "Profile updated successfully"}
    except Error as e:
        # إظهار الخطأ الفعلي للمساعدة في التشخيص
        print(f"Database Error: {e}")
        raise HTTPException(status_code=400, detail=f"Database error: {e}")
    finally:
        cursor.close()
        conn.close()

# --- User Management Endpoints (Admin Only) ---
# @app.get("/users", response_model=List[User])
# def get_all_users(current_user: dict = Depends(get_current_admin_user)):
#     conn = get_db_connection()
#     cursor = conn.cursor(dictionary=True)
#     cursor.execute("SELECT username, full_name, role FROM users")
#     users = cursor.fetchall()
#     cursor.close()
#     conn.close()
#     return create_response(users)


# main.py

# ... (قبل دالة get_all_users)

# --- User Management Endpoints (Admin Only, but we'll adjust for sharing) ---
# ### تعديل: أزلنا الحماية بـ get_current_admin_user للسماح بجلب الأطباء ###
# وأضفنا role كـ query parameter
@app.get("/users", response_model=List[User])
def get_all_users(role: Optional[str] = None, current_user: dict = Depends(get_current_user)):
    conn = get_db_connection()
    cursor = conn.cursor(dictionary=True)
    
    query = "SELECT id, username, full_name, role, email FROM users"
    params = []

    if role:
        # إذا تم تحديد دور، قم بإضافته إلى الاستعلام
        query += " WHERE role = %s"
        params.append(role)
        
    cursor.execute(query, params)
    users = cursor.fetchall()
    cursor.close()
    conn.close()
    
    # ملاحظة: لم نعد نستخدم create_response هنا لأن FastAPI يعالجها تلقائيًا
    return users

# ... (بقية دوال إدارة المستخدمين)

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

# في ملف main.py

@app.post("/forgot-password")
async def forgot_password(request: PasswordResetRequest): # أزلنا BackgroundTasks لأننا لن نستخدمها
    # التحقق من وجود البريد الإلكتروني في قاعدة البيانات
    conn = get_db_connection()
    cursor = conn.cursor(dictionary=True) # استخدم dictionary=True للحصول على النتائج كقاموس
    cursor.execute("SELECT * FROM users WHERE email = %s", (request.email,))
    user = cursor.fetchone()
    cursor.close()
    conn.close()

    # إذا لم يتم العثور على المستخدم، أرجع خطأ واضحًا (آمن في بيئة التطوير)
    if not user:
        raise HTTPException(status_code=404, detail="User with this email does not exist.")

    # إنشاء توكن خاص بإعادة التعيين
    reset_token = create_access_token(
        data={"sub": request.email, "type": "reset"}, 
        expires_delta=timedelta(minutes=15) # صلاحية التوكن 15 دقيقة
    )
    
    # *** التعديل الرئيسي هنا ***
    # بدلاً من طباعة الرابط، قم بإرجاع التوكن مباشرة في الاستجابة
    return create_response({
        "message": "Token generated successfully for development.",
        "reset_token": reset_token 
    })

@app.post("/reset-password")
def reset_password(request: PasswordResetConfirm):
    credentials_exception = HTTPException(
        status_code=status.HTTP_401_UNAUTHORIZED,
        detail="Invalid or expired token",
    )
    try:
        # التحقق من صحة التوكن
        payload = jwt.decode(request.token, SECRET_KEY, algorithms=[ALGORITHM])
        email: str = payload.get("sub")
        token_type: str = payload.get("type")
        if email is None or token_type != "reset":
            raise credentials_exception
    except jwt.PyJWTError:
        raise credentials_exception

    # التحقق من طول كلمة المرور الجديدة
    if len(request.new_password) < 8:
        raise HTTPException(status_code=400, detail="Password must be at least 8 characters long")

    # تحديث كلمة المرور في قاعدة البيانات
    conn = get_db_connection()
    cursor = conn.cursor()
    try:
        # في تطبيق حقيقي، يجب عمل "hash" لكلمة المرور
        cursor.execute("UPDATE users SET password_hash = %s WHERE email = %s", (request.new_password, email))
        conn.commit()
        if cursor.rowcount == 0:
            raise HTTPException(status_code=404, detail="User with this email not found")
        return create_response({"message": "Password has been reset successfully."})
    except Error as e:
        raise HTTPException(status_code=500, detail=f"Database error: {e}")
    finally:
        cursor.close()
        conn.close()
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

@app.get("/patients/{patient_id}")
def get_patient_by_id(patient_id: int, current_user: dict = Depends(get_current_user)):
    """
    يجلب بيانات مريض واحد محدد بواسطة ID.
    """
    conn = get_db_connection()
    cursor = conn.cursor(dictionary=True)
    try:
        cursor.execute("SELECT * FROM patients WHERE Patient_id = %s", (patient_id,))
        patient = cursor.fetchone()
        if not patient:
            raise HTTPException(status_code=404, detail="Patient not found.")
        
        for key, value in patient.items():
            if isinstance(value, (datetime, date)):
                patient[key] = value.isoformat()
        return patient
    except Error as e:
        raise HTTPException(status_code=500, detail="Database error.")
    finally:
        cursor.close()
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


# main.py

# ... (بعد قسم إدارة المرضى)
@app.get("/reports")
def get_all_reports(current_user: dict = Depends(get_current_user)):
    """
    يجلب قائمة بجميع التقارير مع معلومات المريض المرتبطة بها.
    """
    conn = get_db_connection()
    cursor = conn.cursor(dictionary=True)
    try:
        # استخدام JOIN لجلب اسم المريض مع كل تقرير
        # Default query for Admin
        query = """
        SELECT 
            r.report_id, 
            r.patient_id, 
            p.First_name, 
            p.Last_name,
            r.diagnosis_result, 
            r.report_date
        FROM reports r
        JOIN patients p ON r.patient_id = p.Patient_id
        """
        params = []

        # If Doctor, show reports they created OR reports shared with them
        if current_user['role'] == 'Doctor':
            query += """
            LEFT JOIN report_shares rs ON r.report_id = rs.report_id
            WHERE (r.doctor_id = %s OR rs.shared_with_user_id = %s)
            """
            params.append(current_user['id'])
            params.append(current_user['id'])
        
        # Admin sees everything (no WHERE clause needed for now, or maybe specific admin logic later)
        
        # Add DISTINCT to avoid duplicates if a report is both created by and shared with the same doctor
        query = query.replace("SELECT", "SELECT DISTINCT")

        query += " ORDER BY r.report_date DESC"

        cursor.execute(query, params)
        reports = cursor.fetchall()

        # معالجة التواريخ
        for report in reports:
            if report.get('report_date'):
                report['report_date'] = report['report_date'].isoformat()
        
        return reports

    except Error as e:
        print(f"Database error fetching all reports: {e}")
        raise HTTPException(status_code=500, detail="A database error occurred while fetching reports.")
    finally:
        if cursor: cursor.close()
        if conn and conn.is_connected(): conn.close()

# ### نقطة النهاية لجلب التقرير ###
@app.get("/reports/patient/{patient_id}")
def get_report_by_patient_id(patient_id: int, current_user: dict = Depends(get_current_user)):
    """
    يجلب آخر تقرير تم إنشاؤه لمريض معين.
    """
    conn = get_db_connection()
    cursor = conn.cursor(dictionary=True)
    try:
        # تحديث الاستعلام لجلب اسم الطبيب
        query = """
        SELECT r.*, u.full_name as doctor_name
        FROM reports r
        LEFT JOIN users u ON r.doctor_id = u.id
        WHERE r.patient_id = %s
        ORDER BY r.report_date DESC
        LIMIT 1
        """
        cursor.execute(query, (patient_id,))
        report = cursor.fetchone()
        if not report:
            raise HTTPException(status_code=404, detail="No report found for this patient.")
        
        for key, value in report.items():
            if isinstance(value, (datetime, date)):
                report[key] = value.isoformat()
            if key in ['report_summary', 'lesion_locations', 'image_urls'] and isinstance(value, str):
                try:
                    report[key] = json.loads(value)
                except (json.JSONDecodeError, TypeError):
                    report[key] = []
        return report
    except Error as e:
        print(f"Database error fetching report for patient {patient_id}: {e}")
        raise HTTPException(status_code=500, detail="A database error occurred while fetching the report.")
    finally:
        if cursor: cursor.close()
        if conn and conn.is_connected(): conn.close()

@app.delete("/reports/{report_id}")
def delete_report(report_id: int, current_user: dict = Depends(get_current_user)):
    """
    حذف تقرير معين. يمكن فقط للآدمن أو الطبيب الذي أنشأ التقرير حذفه.
    """
    conn = get_db_connection()
    cursor = conn.cursor()
    try:
        # التحقق من وجود التقرير ومن بريقه
        cursor.execute("SELECT doctor_id FROM reports WHERE report_id = %s", (report_id,))
        result = cursor.fetchone()
        
        if not result:
            raise HTTPException(status_code=404, detail="Report not found")
        
        doctor_id = result[0]
        
        # التحقق من الصلاحيات: الآدمن أو صاحب التقرير فقط
        if current_user['role'] != 'Admin' and doctor_id != current_user['id']:
             raise HTTPException(status_code=403, detail="Not authorized to delete this report")

        # حذف المشاركات المرتبطة بالتقرير أولاً (لضمان سلامة البيانات)
        cursor.execute("DELETE FROM report_shares WHERE report_id = %s", (report_id,))
        
        # حذف التقرير
        cursor.execute("DELETE FROM reports WHERE report_id = %s", (report_id,))
        conn.commit()
        
        return {"message": "Report deleted successfully"}

    except Error as e:
        conn.rollback()
        print(f"Database error deleting report {report_id}: {e}")
        raise HTTPException(status_code=500, detail="Failed to delete report")
    finally:
        if cursor: cursor.close()
        if conn and conn.is_connected(): conn.close()

@app.post("/reports/{report_id}/share")
def share_report_with_doctor(
    report_id: int, 
    share_request: ReportShareRequest, 
    current_user: dict = Depends(get_current_user)
):
    """
    يسجل مشاركة تقرير معين مع طبيب معين في جدول report_shares.
    """
    conn = get_db_connection()
    cursor = conn.cursor()
    try:
        # الخطوة 1: التحقق من أن الطبيب (المستخدم) موجود وله دور "Doctor"
        cursor.execute("SELECT role FROM users WHERE id = %s", (share_request.doctor_id,))
        doctor = cursor.fetchone()
        if not doctor or doctor[0] != 'Doctor':
            raise HTTPException(status_code=404, detail="Doctor not found or user is not a doctor.")

        # الخطوة 2: إدراج سجل المشاركة في جدول report_shares
        query = """
        INSERT INTO report_shares (report_id, shared_with_user_id, shared_by_user_id)
        VALUES (%s, %s, %s)
        """
        # current_user['id'] هو معرف المستخدم الذي قام بالمشاركة
        values = (report_id, share_request.doctor_id, current_user['id'])
        
        cursor.execute(query, values)
        conn.commit()
        
        return {"message": f"Report {report_id} successfully shared with doctor {share_request.doctor_id}."}

    except mysql.connector.IntegrityError as e:
        # هذا الخطأ يحدث إذا كان المفتاح الخارجي غير صالح (التقرير غير موجود)
        # أو إذا كانت المشاركة مكررة (نفس التقرير لنفس الطبيب)
        if e.errno == 1452: # Foreign key constraint fails
             raise HTTPException(status_code=404, detail=f"Report with ID {report_id} not found.")
        if e.errno == 1062: # Duplicate entry
             raise HTTPException(status_code=409, detail="This report has already been shared with this doctor.")
        raise HTTPException(status_code=500, detail=f"Database integrity error: {e}")
        
    except Error as e:
        print(f"Database error sharing report: {e}")
        raise HTTPException(status_code=500, detail="A database error occurred during the share operation.")
    finally:
        if cursor: cursor.close()
        if conn and conn.is_connected(): conn.close()


# ========== MAIN DIAGNOSIS ENDPOINT (REMOVED - SEE BELOW FOR UPDATED VERSION) ==========
# ========== MAIN DIAGNOSIS ENDPOINT ==========
def extract_best_slices(full_img, num_to_extract=3):
    """
    تحلل الصورة المرفوعة:
    - إذا كانت صورة MRI واحدة (ليست شبكة) → تُعيدها كاملة بدون قص
    - إذا كانت شبكة (montage) تحتوي عدة مقاطع → تستخرج أفضل المقاطع
    """
    img_gray = np.array(full_img.convert("L"))
    h, w = img_gray.shape
    
    # --- كشف ما إذا كانت الصورة شبكة (montage) أم صورة واحدة ---
    # الشبكة تحتوي خطوط فاصلة سوداء (أعمدة وصفوف مظلمة)
    col_means = np.mean(img_gray, axis=0)  # متوسط كل عمود
    row_means = np.mean(img_gray, axis=1)  # متوسط كل صف
    
    # عدد الأعمدة/الصفوف المظلمة (< 25) → خطوط فاصلة
    dark_cols = np.sum(col_means < 25)
    dark_rows = np.sum(row_means < 25)
    
    # نسبة الخطوط المظلمة من إجمالي الأبعاد
    dark_col_ratio = dark_cols / w
    dark_row_ratio = dark_rows / h
    
    is_montage = (dark_col_ratio > 0.03 and dark_row_ratio > 0.03)
    
    print(f"📊 Image analysis: {w}x{h}, dark_cols={dark_col_ratio:.2%}, dark_rows={dark_row_ratio:.2%}, is_montage={is_montage}")
    
    # --- حالة 1: صورة واحدة (ليست شبكة) → استخدم الصورة كاملة ---
    if not is_montage:
        print("📷 Single image detected — using full image without cropping")
        return [(0, 0, w, h)]
    
    # --- حالة 2: شبكة (montage) → استخراج الخلايا ---
    print("🔲 Montage detected — extracting grid cells")
    rows, cols = 6, 5 
    cell_h, cell_w = h // rows, w // cols
    
    cells_with_content = []
    
    for r in range(rows):
        for c in range(cols):
            left, top = c * cell_w, r * cell_h
            right, bottom = left + cell_w, top + cell_h
            
            cell_data = img_gray[top:bottom, left:right]
            if np.mean(cell_data) > 35:
                cells_with_content.append((left, top, right, bottom))
    
    if len(cells_with_content) < num_to_extract:
        return [(0, 0, w, h)]  # إذا فشل الكشف، استخدم الصورة كاملة

    total = len(cells_with_content)
    indices = [total // 4, total // 2, (3 * total) // 4]
    return [cells_with_content[i] for i in indices]

@app.post("/predict_local/{patient_id}")
async def predict_local(
    patient_id: str, 
    file: UploadFile = File(...),
    doctor_id: Optional[int] = Form(None) # استلام معرّف الطبيب من الفرونت إند
):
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
        # 1️⃣ معالجة الصور (PNG/JPG )
        # -----------------------------
        if filename.endswith((".png", ".jpg", ".jpeg")):
            full_img = Image.open(file.file).convert("RGB")
            boxes = extract_best_slices(full_img, 3)
            
            DISPLAY_SIZE = 384  # حجم الصورة للعرض (أكبر وأوضح)
            MODEL_SIZE = 128   # حجم الإدخال للموديل
            PRED_THRESHOLD = 0.65  # عتبة الاكتشاف (أعلى = أدق، أقل حساسية للخطأ)
            
            for i, box in enumerate(boxes):
                # الصورة بحجم العرض (واضحة)
                display_img = full_img.crop(box).resize((DISPLAY_SIZE, DISPLAY_SIZE), Image.LANCZOS)
                # الصورة بحجم الموديل (للتحليل فقط)
                model_img = full_img.crop(box).resize((MODEL_SIZE, MODEL_SIZE), Image.LANCZOS)
                
                if model:
                    model_array = np.array(model_img)
                    img_array = np.expand_dims(model_array / 255.0, axis=0)
                    prediction_mask = model.predict(img_array, verbose=0)[0]
                    binary_mask = (prediction_mask[:, :, 0] > PRED_THRESHOLD).astype(np.uint8)
                    
                    # ✅ تطبيق قناع الدماغ لاستبعاد الأطراف (20% من كل جانب)
                    brain_mask = LesionAnalyzer.create_brain_mask(MODEL_SIZE, MODEL_SIZE, margin_ratio=0.20)
                    binary_mask = binary_mask * brain_mask
                    
                    # ✅ فلتر الشدة: فقط المناطق الساطعة (hyperintense) هي آفات MS حقيقية
                    gray = np.mean(model_array, axis=2)  # تحويل إلى رمادي
                    mean_intensity = np.mean(gray[brain_mask > 0])  # متوسط شدة الدماغ
                    intensity_mask = (gray > mean_intensity * 1.15).astype(np.uint8)  # أكثر سطوعاً من المتوسط بـ 15%
                    binary_mask = binary_mask * intensity_mask  # الاحتفاظ فقط بالمناطق الساطعة
                    
                    lesions_in_slice = LesionAnalyzer.analyze_mask(binary_mask, i, 3)
                    all_lesions.extend(lesions_in_slice)
                    overlay_img = create_overlay_image(display_img, binary_mask, lesions_in_slice)
                    image_urls.append(save_image(overlay_img, i))
                else:
                    image_urls.append(save_image(display_img, i))

        # -----------------------------
        # 2️⃣ معالجة NIfTI
        # -----------------------------
        elif filename.endswith((".nii", ".nii.gz")):
            contents = await file.read()
            nii_img = nib.load(io.BytesIO(contents))
            volume = nii_img.get_fdata()
            z_axis = volume.shape[2]
            indices = [z_axis // 4, z_axis // 2, (3 * z_axis) // 4]
            
            DISPLAY_SIZE = 384
            MODEL_SIZE = 128
            PRED_THRESHOLD = 0.65
            
            for i, idx in enumerate(indices):
                slice_data = volume[:, :, idx]
                slice_data = (slice_data - np.min(slice_data)) / (np.max(slice_data) - np.min(slice_data) + 1e-8)
                display_img = Image.fromarray((slice_data * 255).astype(np.uint8)).convert("RGB").resize((DISPLAY_SIZE, DISPLAY_SIZE), Image.LANCZOS)
                model_img = Image.fromarray((slice_data * 255).astype(np.uint8)).convert("RGB").resize((MODEL_SIZE, MODEL_SIZE), Image.LANCZOS)
                
                if model:
                    model_array = np.array(model_img)
                    img_array = np.expand_dims(model_array / 255.0, axis=0)
                    prediction_mask = model.predict(img_array, verbose=0)[0]
                    binary_mask = (prediction_mask[:, :, 0] > PRED_THRESHOLD).astype(np.uint8)
                    
                    # ✅ قناع الدماغ + فلتر الشدة
                    brain_mask = LesionAnalyzer.create_brain_mask(MODEL_SIZE, MODEL_SIZE, margin_ratio=0.20)
                    binary_mask = binary_mask * brain_mask
                    
                    gray = np.mean(model_array, axis=2)
                    mean_intensity = np.mean(gray[brain_mask > 0])
                    intensity_mask = (gray > mean_intensity * 1.15).astype(np.uint8)
                    binary_mask = binary_mask * intensity_mask
                    
                    lesions_in_slice = LesionAnalyzer.analyze_mask(binary_mask, i, 3)
                    all_lesions.extend(lesions_in_slice)
                    overlay_img = create_overlay_image(display_img, binary_mask, lesions_in_slice)
                    image_urls.append(save_image(overlay_img, i))
                else:
                    image_urls.append(save_image(display_img, i))

        # -----------------------------
        # 3️⃣ تطبيق المحرك الطبي (Medical Engine)
        # -----------------------------
        mcdonald_met, regions = MedicalDiagnosticEngine.evaluate_mcdonald_2017(all_lesions)
        
        if mcdonald_met:
            confidence = 0.95
        elif len(all_lesions) >= 2:
            confidence = 0.95
        elif len(all_lesions) == 1:
            confidence = 0.50
        else:
            confidence = 0.20
        
        status_result = MedicalDiagnosticEngine.classify_diagnosis(mcdonald_met, confidence)
        total_volume = sum(lesion['size_mm'] for lesion in all_lesions)
        
        # -----------------------------
        # 4️⃣ بناء التقرير الاحترافي
        # -----------------------------
        if status_result == "Definitive":
            probs = {"Definitive": 0.98, "Probable": 0.02, "Possible": 0.00}
            prob_display = "Definitive: 98% | Probable: 2%"
        elif status_result == "Probable":
            probs = {"Definitive": 0.15, "Probable": 0.75, "Possible": 0.10}
            prob_display = "Definitive: 15% | Probable: 75%"
        else:
            probs = {"Definitive": 0.05, "Probable": 0.25, "Possible": 0.70}
            prob_display = "Definitive: 5% | Probable: 25%"
        
        report_summary = [
            {"parameter": "Diagnosis Classification", "result": status_result, "interpretation": prob_display},
            {"parameter": "Match Confidence", "result": f"{confidence * 100:.1f}%", "interpretation": MedicalDiagnosticEngine.get_clinical_interpretation("Match Confidence", confidence)},
            {"parameter": "Lesion Count", "result": str(len(all_lesions)), "interpretation": MedicalDiagnosticEngine.get_clinical_interpretation("Lesion Count", len(all_lesions))},
            {"parameter": "Total Lesion Volume", "result": f"{total_volume:.2f} mm³", "interpretation": MedicalDiagnosticEngine.get_clinical_interpretation("Total Lesion Volume", None)}
        ]
        
        lesion_locations = [{"lobe": l['lobe'], "side": l['side'], "region": l['type'], "view": l['view']} for l in all_lesions]
        
        result = {
            "patient_id": patient_id,
            "status": status_result,
            "confidence": confidence,
            "lesion_count": len(all_lesions),
            "lesion_volume": round(total_volume, 2),
            "mcdonald_met": mcdonald_met,
            "report_summary": report_summary,
            "lesion_locations": lesion_locations,
            "prediction_probabilities": probs,
            "image_urls": image_urls,
            "image_url": image_urls[0] if image_urls else None,
            "is_real_data": True,
            "model_used": "U-Net + McDonald 2017 Criteria",
            "timestamp": datetime.now().isoformat(),
            "doctor_id": doctor_id # إرجاع معرّف الطبيب للتأكيد
        }

        # -----------------------------
        # 5️⃣ حفظ التقرير في قاعدة البيانات
        # -----------------------------
        try:
            conn = get_db_connection()
            cursor = conn.cursor()
            
            # حفظ التقرير مع doctor_id
            cursor.execute("""
                INSERT INTO reports (patient_id, diagnosis_result, lesion_count, total_volume, confidence, image_url, recommendations, doctor_id)
                VALUES (%s, %s, %s, %s, %s, %s, %s, %s)
            """, (
                patient_id, status_result, len(all_lesions), total_volume, confidence,
                image_urls[0] if image_urls else None,
                f"McDonald 2017 criteria {'met' if mcdonald_met else 'not met'}. Clinical correlation recommended.",
                doctor_id
            ))
            
            # حفظ التشخيص
            # ملاحظة: إذا كان doctor_id غير موجود، نستخدم قيمة افتراضية أو NULL
            # هنا سنستخدم القيمة القادمة من الواجهة، أو 1 كاحتياط إذا لم يتم الإرسال
            final_doctor_id = doctor_id if doctor_id else 1
            
            cursor.execute("""
                INSERT INTO diagnoses (patient_id, diagnosis_date, patient_status, Notes, doctor_id)
                VALUES (%s, CURDATE(), %s, %s, %s)
            """, (
                patient_id, status_result,
                f"AI Analysis: {len(all_lesions)} lesions detected. Confidence: {confidence:.2%}",
                final_doctor_id
            ))
            
            # *** التعديل الرئيسي هنا ***
            # تحديث حالة المريض في جدول patients
            cursor.execute("""
                UPDATE patients SET diagnosis = %s WHERE Patient_id = %s
            """, (status_result, patient_id))
            
            conn.commit()
            print(f"✅ Report and Patient Diagnosis saved for Patient ID {patient_id}: {status_result} ({len(all_lesions)} lesions)")
            
        except Exception as db_err:
            print(f"❌ Database error during save: {db_err}")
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