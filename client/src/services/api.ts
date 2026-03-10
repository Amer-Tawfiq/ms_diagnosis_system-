import { toast } from "sonner";
import axios, { AxiosInstance } from "axios";

const API_URL = "http://localhost:5000";

const api: AxiosInstance = axios.create({
  baseURL: API_URL,
  timeout: 30000,
  headers: {
    'Accept': 'application/json',
  }
});

// إعداد interceptor لاضافة التوكن تلقائياً من التخزين
api.interceptors.request.use(
  (config) => {
    const token = localStorage.getItem("auth_token");
    if (token && config.headers) {
      config.headers.Authorization = `Bearer ${token}`;
    }
    return config;
  },
  (error) => Promise.reject(error)
);

// --- Interfaces ---
export interface Patient {
  Patient_id: number;
  First_name: string;
  Last_name: string;
  Age: number | null;
  Date_of_birth?: string | null;
  Gender: string;
  registration_date?: string;
  phone?: string;
  email?: string;
  diagnosis?: "Pending" | "Definitive" | "Probable" | "Possible" | "Negative";
  diagnosis_date?: string;
  status?: string;
  notes?: string;
}

// ### واجهة جديدة للتقرير ###
export interface Report {
  report_id: number;
  patient_id: number;
  diagnosis_result: string;
  lesion_count: number;
  total_volume: number;
  confidence: number;
  image_url: string | null;
  image_urls?: string[]; // قد يكون لديك مصفوفة صور
  recommendations: string;
  report_date: string;
  report_summary?: any[]; // تفاصيل التقرير
  lesion_locations?: any[]; // مواقع الآفات
  doctor_id?: number; // إضافي
  doctor_name?: string; // إضافي
}
export interface ReportSummary {
  report_id: number;
  patient_id: number;
  First_name: string;
  Last_name: string;
  diagnosis_result: string;
  report_date: string;
}

export interface User {
  id: number;
  username: string;
  role: 'admin' | 'doctor' | 'radiologist';
  email?: string;
  full_name?: string;
}
export type Doctor = User;

export interface FastAPITokenResponse {
  access_token: string;
  token_type: string;
  user: {
    username: string;
    full_name: string | null;
    role: string;
  };
}

export interface DiagnosisResult {
  patient_id: string;
  diagnosis_score: number;
  status: string;
  confidence: number;
  model_used: string;
  timestamp: string;
}


// ========== PATIENT SERVICE (Real Data Only) ==========
export const PatientService = {

  // جلب كافة المرضى من قاعدة البيانات مباشرة
  getAll: async (): Promise<Patient[]> => {
    try {
      const response = await api.get("/patients");
      return response.data;
    } catch (error: any) {
      console.error("Failed to fetch patients:", error);
      toast.error("Could not load patients from server");
      throw error;
    }
  },

  // تشخيص حقيقي وإرسال الملف للسيرفر
  diagnoseMRI: async (patientId: string, file: File, doctorId?: string): Promise<DiagnosisResult> => {
    toast.info("🔬 Analyzing MRI scan with AI model...");
    try {
      const formData = new FormData();
      formData.append("file", file);
      if (doctorId) {
        formData.append("doctor_id", doctorId);
      }

      const response = await api.post<DiagnosisResult>(
        `/predict_local/${patientId}`,
        formData,
        { headers: { "Content-Type": "multipart/form-data" } }
      );

      toast.success(`✅ Analysis complete: ${response.data.status}`);
      return response.data;
    } catch (error: any) {
      const msg = error.response?.data?.detail || "Analysis failed";
      toast.error(`❌ ${msg}`);
      throw error;
    }
  },

  // ### تعديل: تقبل string من useParams ###
  getById: async (id: string): Promise<Patient> => {
    try {
      const response = await api.get(`/patients/${id}`);
      return response.data;
    } catch (error) {
      console.error(`Failed to fetch patient with ID ${id}:`, error);
      throw error;
    }
  },

  create: async (patient: Omit<Patient, 'Patient_id'>): Promise<Patient> => {
    // --- تحقق من الحقول المطلوبة ---
    if (!patient.First_name || !patient.Last_name || !patient.Gender) {
      toast.error("First name, Last name, and Gender are required");
      throw new Error("Validation failed");
    }

    if (!["Male", "Female", "Other"].includes(patient.Gender)) {
      toast.error("Gender must be Male, Female, or Other");
      throw new Error("Validation failed");
    }

    if (patient.Age !== null && typeof patient.Age !== "number") {
      toast.error("Age must be a number or null");
      throw new Error("Validation failed");
    }

    if (patient.Date_of_birth && isNaN(Date.parse(patient.Date_of_birth))) {
      toast.error("Date of birth must be a valid date (YYYY-MM-DD)");
      throw new Error("Validation failed");
    }

    try {
      const response = await api.post("/patients", patient);
      toast.success("Patient added successfully");
      return response.data;
    } catch (error: any) {
      // تحويل رسائل الخطأ من 422 إلى string
      let msg = "Failed to create patient";

      if (error.response?.data?.detail) {
        if (Array.isArray(error.response.data.detail)) {
          msg = error.response.data.detail.map((d: any) => `${d.loc.join(".")}: ${d.msg}`).join("\n");
        } else {
          msg = error.response.data.detail;
        }
      }

      toast.error(msg);
      throw error;
    }
  },

  update: async (id: number, data: Partial<Patient>): Promise<Patient> => {
    try {
      const response = await api.put(`/patients/${id}`, data);
      toast.success("Patient updated");
      return response.data;
    } catch (error) {
      toast.error("Update failed");
      throw error;
    }
  },

  delete: async (id: number): Promise<void> => {
    try {
      await api.delete(`/patients/${id}`);
      toast.success("Patient deleted");
    } catch (error) {
      toast.error("Delete operation failed");
      throw error;
    }
  },

  uploadMRI: async (file: File): Promise<string> => {
    // للعرض فقط في الواجهة قبل الإرسال النهائي
    return URL.createObjectURL(file);
  }
};
export const ReportService = {
  // ### دالة جديدة لجلب كل التقارير ###
  delete: async (id: number): Promise<void> => {
    try {
      await api.delete(`/reports/${id}`);
      toast.success("Report deleted successfully");
    } catch (error: any) {
      console.error("Failed to delete report:", error);
      toast.error(error.response?.data?.detail || "Failed to delete report");
      throw error;
    }
  },

  getAll: async (): Promise<ReportSummary[]> => {
    try {
      const response = await api.get("/reports");
      return response.data;
    } catch (error) {
      console.error("Failed to fetch all reports:", error);
      toast.error("Could not load reports from server.");
      throw error;
    }
  },

  getByPatientId: async (patientId: string): Promise<Report | null> => {
    try {
      const response = await api.get(`/reports/patient/${patientId}`);
      // الخادم قد يرجع 200 مع بيانات فارغة أو 404
      if (response.status === 200 && response.data) {
        return response.data;
      }
      return null;
    } catch (error: any) {
      // إذا كان الخطأ 404، فهذا يعني عدم وجود تقرير، وهذه حالة متوقعة
      if (error.response && error.response.status === 404) {
        console.log(`No report found for patient ID ${patientId}.`);
        return null; // إرجاع null بشكل صريح
      }
      // للأخطاء الأخرى، قم بطباعتها ورميها
      console.error(`Failed to fetch report for patient ID ${patientId}:`, error);
      throw error;
    }
  },
  // src/services/api.ts

  shareWithDoctor: async (reportId: number, doctorId: number): Promise<void> => {
    try {
      // التعديل هنا: يجب إرسال كائن JSON يحتوي على doctor_id
      await api.post(`/reports/${reportId}/share`, {
        doctor_id: Number(doctorId) // التأكد من أنه رقم وليس نص
      });
    } catch (error: any) {
      // معالجة الخطأ لاستخراج الرسالة النصية فقط
      const errorData = error.response?.data?.detail;
      let message = "Failed to share report";

      if (Array.isArray(errorData)) {
        message = errorData[0]?.msg || message;
      } else if (typeof errorData === 'string') {
        message = errorData;
      }

      throw new Error(message);
    }
  }

};
export const DoctorService = {
  // جلب المستخدمين الذين لديهم دور "doctor"
  getAll: async (): Promise<Doctor[]> => {
    try {
      // نفترض أن الـ API يدعم الفلترة حسب الدور
      const response = await api.get('/users', { params: { role: 'doctor' } });
      return response.data;
    } catch (error) {
      console.error("Failed to fetch doctors:", error);
      toast.error("Could not load the list of doctors.");
      throw error;
    }
  }
};

// ========== AUTH SERVICE (No Demo Mode) ==========
export const AuthService = {

  login: async (username: string, password: string): Promise<FastAPITokenResponse> => {
    const formData = new URLSearchParams();
    formData.append('username', username);
    formData.append('password', password);

    try {
      const response = await api.post<FastAPITokenResponse>(
        "/token",
        formData,
        { headers: { 'Content-Type': 'application/x-www-form-urlencoded' } }
      );

      localStorage.setItem("auth_token", response.data.access_token);
      localStorage.setItem("user", JSON.stringify(response.data.user));
      toast.success("✅ Welcome back!");
      return response.data;

    } catch (error: any) {
      console.error("Login error:", error);

      // Network error أو CORS
      if (!error.response) {
        toast.error("⚠️ Cannot connect to server. Is FastAPI running?");
        throw new Error("Cannot connect to server");
      }

      // Authentication failed
      if (error.response.status === 401) {
        toast.error("❌ Invalid username or password");
        throw new Error("Invalid credentials");
      }

      // أي خطأ آخر
      toast.error("❌ Login failed");
      throw new Error("Login failed");
    }
  },

  logout: () => {
    localStorage.clear(); // مسح كافة البيانات عند تسجيل الخروج
    window.location.href = '/login';
  },
  // *** تأكد من إضافة هذه الدالة ***
  forgotPassword: async (email: string) => {
    const response = await fetch('http://localhost:5000/forgot-password', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({ email }),
    });

    if (!response.ok) {
      // حاول قراءة رسالة الخطأ من الخادم إذا كانت موجودة
      const errorData = await response.json().catch(() => ({ detail: "An unknown error occurred." }));
      throw new Error(errorData.detail);
    }

    return response.json();
  },

  getCurrentUser: () => {
    const user = localStorage.getItem("user");
    return user ? JSON.parse(user) : null;
  },

  isAuthenticated: (): boolean => !!localStorage.getItem("auth_token"),

  // إدارة المستخدمين من قاعدة البيانات
  getUsers: async (): Promise<User[]> => {
    const response = await api.get('/users');
    return response.data;
  },

  addUser: async (user: User): Promise<User> => {
    const response = await api.post('/users', user);
    return response.data;
  },

  deleteUser: async (id: number): Promise<void> => {
    await api.delete(`/users/${id}`);
  }
};

// ========== API HEALTH CHECK ==========
export const checkServerHealth = async (): Promise<boolean> => {
  try {
    const response = await api.get('/health');
    return response.data.status === "healthy";
  } catch {
    return false;
  }
};