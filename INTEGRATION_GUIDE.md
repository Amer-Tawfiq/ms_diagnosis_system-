# دليل الربط والتشغيل الشامل (Integration Guide)

هذا الدليل يشرح خطوة بخطوة كيفية ربط أجزاء مشروع نظام تشخيص التصلب اللويحي (MS Diagnosis System) مع بعضها البعض: الواجهة الأمامية (React)، قاعدة البيانات (MySQL)، والذكاء الاصطناعي (Google Colab).

## 1. المتطلبات المسبقة (Prerequisites)

قبل البدء، تأكد من تثبيت البرامج التالية على جهازك:
*   **Python 3.8+**: لتشغيل الخادم الوسيط.
*   **Node.js & npm**: لتشغيل الواجهة الأمامية.
*   **MySQL Server**: قاعدة البيانات (يمكن استخدام XAMPP أو MySQL Workbench).
*   **حساب Google Colab**: لتشغيل نماذج الذكاء الاصطناعي.
*   **حساب Ngrok**: للحصول على `authtoken` لربط Colab.

---

## 2. إعداد قاعدة البيانات (MySQL)

1.  افتح برنامج إدارة قواعد البيانات (مثل phpMyAdmin في XAMPP أو MySQL Workbench).
2.  قم بإنشاء قاعدة بيانات جديدة باسم `ms_diagnosis_db`.
3.  استخدم الكود الموجود في ملف `backend_middleware/init_db.sql` لإنشاء الجداول المطلوبة. يمكنك نسخ محتوى الملف ولصقه في نافذة SQL وتنفيذه.

---

## 3. تشغيل الخادم الوسيط (Middleware API)

هذا الخادم يعمل كجسر بين React و MySQL و Colab.

1.  انتقل إلى المجلد `backend_middleware`.
2.  قم بتثبيت المكتبات المطلوبة:
    ```bash
    pip install fastapi uvicorn mysql-connector-python requests python-multipart pydantic
    ```
3.  افتح ملف `main.py` وتأكد من إعدادات الاتصال بقاعدة البيانات:
    ```python
    DB_CONFIG = {
        'host': 'localhost',
        'user': 'root',
        'password': '',  # ضع كلمة مرور MySQL هنا إذا وجدت
        'database': 'ms_diagnosis_db'
    }
    ```
4.  شغل الخادم بالأمر التالي:
    ```bash
    uvicorn main:app --reload --host 0.0.0.0 --port 8000
    ```
    *الآن الخادم يعمل على الرابط: `http://localhost:8000`*

---

## 4. إعداد وتشغيل نماذج الذكاء الاصطناعي (Google Colab)

1.  افتح ملف `colab_integration/colab_api.ipynb` وقم برفعه إلى Google Colab.
2.  في الخلية الأخيرة، ضع رمز المصادقة الخاص بك من Ngrok:
    ```python
    ngrok.set_auth_token("YOUR_AUTHTOKEN_HERE")
    ```
3.  قم بتشغيل جميع الخلايا (Run All).
4.  في المخرجات، ستحصل على رابط عام يشبه: `http://xxxx-xx-xx-xx-xx.ngrok.io`.
5.  **هام جداً**: انسخ هذا الرابط وقم بتحديثه في ملف `backend_middleware/main.py` في المتغير `COLAB_API_URL`، أو قم بتعيينه كمتغير بيئة قبل تشغيل الخادم الوسيط.

---

## 5. ربط الواجهة الأمامية (React Frontend)

1.  لقد قمنا بالفعل بإنشاء ملف `client/src/services/api.ts` الذي يتصل بـ `http://localhost:8000`.
2.  لتفعيل الاتصال الحقيقي بدلاً من البيانات الوهمية، ستحتاج إلى تعديل ملف `client/src/pages/Patients.tsx` (وغيره من الصفحات) لاستخدام `PatientService` بدلاً من `initialPatients`.

**مثال للتعديل في `Patients.tsx`:**

```typescript
import { PatientService, Patient } from "@/services/api";

// داخل المكون:
const [patients, setPatients] = useState<Patient[]>([]);

useEffect(() => {
  loadPatients();
}, []);

const loadPatients = async () => {
  try {
    const data = await PatientService.getAll();
    setPatients(data);
  } catch (error) {
    toast.error("Failed to load patients");
  }
};
```

---

## ملخص تدفق البيانات (Data Flow)

1.  **المستخدم** يرفع صورة MRI في صفحة التشخيص (React).
2.  **React** يرسل الصورة إلى `http://localhost:8000/predict/{id}` (FastAPI).
3.  **FastAPI** يقوم بـ:
    *   حفظ طلب التحليل مؤقتاً.
    *   إرسال الصورة إلى رابط **Ngrok** (Google Colab).
4.  **Google Colab** يستقبل الصورة، يحللها بالنماذج (U-Net/CNN)، ويعيد النتيجة (JSON).
5.  **FastAPI** يستقبل النتيجة، يحفظها في **MySQL**، ويعيدها إلى **React**.
6.  **React** يعرض النتيجة للمستخدم ويحدث الواجهة.
