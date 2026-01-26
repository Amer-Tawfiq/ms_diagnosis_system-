import { createRoot } from "react-dom/client";
import App from "./App";
import "./index.css";
import "./lib/i18n";
import axios from "axios";

// ========== إعداد Axios Interceptor ==========
// URL الخاص بـ FastAPI
const API_URL = "http://127.0.0.1:8000";

// Interceptor لإضافة التوكن تلقائياً
axios.interceptors.request.use(
  (config) => {
    // لا نضيف التوكن لطلبات login
    if (config.url?.includes("/token")) {
      return config;
    }
    
    // جلب التوكن من localStorage
    const token = localStorage.getItem("auth_token");
    
    // إذا كان التوكن موجوداً، أضفه إلى الheaders
    if (token && config.headers) {
      config.headers.Authorization = `Bearer ${token}`;
    }
    
    return config;
  },
  (error) => {
    return Promise.reject(error);
  }
);

// Interceptor للتعامل مع الأخطاء
axios.interceptors.response.use(
  (response) => {
    return response;
  },
  (error) => {
    // إذا كان الخطأ 401 (غير مصرح)، أرسل المستخدم إلى صفحة تسجيل الدخول
    if (error.response?.status === 401) {
      localStorage.removeItem("auth_token");
      localStorage.removeItem("current_user");
      
      // إذا لم تكن في صفحة login، أرسل إلى login
      if (!window.location.pathname.includes("/login")) {
        window.location.href = "/login";
      }
    }
    
    return Promise.reject(error);
  }
);

// ========== إعداد التوكن الافتراضي (للتطوير) ==========
// يمكنك تعليق هذا الجزء إذا كنت تريد نظام مصادقة كامل
const setupDefaultToken = () => {
  const currentToken = localStorage.getItem("auth_token");
  
  // إذا لم يكن هناك توكن، استخدم التوكن الافتراضي
  if (!currentToken) {
    const defaultToken = "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJzdWIiOiJhZG1pbiIsInJvbGUiOiJBZG1pbiIsImV4cCI6MTc2NzkwNjY0M30.vYsceez_ZjGdbaH6uILuB7UZhOwSsvEwzQ4P0JDQ3Yw";
    localStorage.setItem("auth_token", defaultToken);
    localStorage.setItem("current_user", JSON.stringify({
      username: "admin",
      role: "Admin",
      full_name: "System Administrator"
    }));
    
    console.log("✅ تم إعداد التوكن الافتراضي للمصادقة");
  }
};

// استدعاء الدالة لإعداد التوكن الافتراضي
setupDefaultToken();

createRoot(document.getElementById("root")!).render(<App />);