# 🧠 MS Diagnosis System (نظام تشخيص التصلب المتعدد)

[![License: MIT](https://img.shields.io/badge/License-MIT-yellow.svg)](https://opensource.org/licenses/MIT)
[![Python](https://img.shields.io/badge/Python-3.10+-blue.svg)](https://www.python.org/)
[![React](https://img.shields.io/badge/React-19-61dafb.svg)](https://react.dev/)

**MS Diagnosis System** is an advanced medical diagnostic assistant designed to support neurologists and radiologists in identifying and monitoring Multiple Sclerosis (MS). The system leverages Deep Learning (U-Net) to automate the detection and segmentation of lesions in brain MRI scans (T2-FLAIR) and applies the **2017 McDonald Criteria** for clinical diagnostic classification.

---

## 🌟 Project Vision | رؤية المشروع

### English
The primary goal of this project is to bridge the gap between advanced artificial intelligence and clinical practice. By automating the time-consuming process of lesion identification and volumetric analysis, we provide clinicians with objective, data-driven insights. This ensures faster diagnosis, better monitoring of disease progression, and more personalized treatment plans for patients.

### العربية
الهدف الأساسي من هذا المشروع هو سد الفجوة بين الذكاء الاصطناعي المتقدم والممارسة السريرية. من خلال أتمتة العملية المستهلكة للوقت في تحديد الآفات (lesions) والتحليل الحجمي، نوفر للأطباء رؤى موضوعية قائمة على البيانات. يضمن ذلك تشخيصاً أسرع، ومراقبة أفضل لتطور المرض، وخطط علاجية أكثر ملاءمة للمرضى.

---

## 🚀 Key Features | المميزات الرئيسية

-   **🤖 AI-Powered Detection**: Automated segmentation of MS lesions using a trained U-Net model.
-   **📏 Volumetric Analysis**: Precise calculation of total lesion volume (mm³) and count.
-   **🏥 Diagnostic Scoring**: Automated evaluation of the **2017 McDonald Criteria** (Dissemination in Space/Time).
-   **📍 Anatomical Mapping**: Detailed localization of lesions (Periventricular, Juxtacortical, Infratentorial, etc.).
-   **📊 Interactive Dashboards**: Visual representation of MRI results, trends, and patient history.
-   **🌐 Multi-language Support**: Fully localized in Arabic and English.

---

## 🛠️ Technology Stack | التقنيات المستخدمة

### Frontend
-   **React 19 & TypeScript**: For a robust and type-safe user interface.
-   **Vite**: Next-generation frontend tooling.
-   **Tailwind CSS & Shadcn/UI**: Modern, responsive, and premium design system.
-   **Framer Motion**: Smooth micro-animations and transitions.

### Backend & AI
-   **FastAPI**: High-performance Python API for handling AI inference.
-   **TensorFlow / Keras**: Deep learning framework used for the U-Net model.
-   **Nibabel**: For processing medical imaging formats (NIfTI).
-   **MySQL**: Relational database for patient records and diagnostic history.

---

## 💻 Getting Started | البدء بالتنغيل

### Prerequisites
-   Node.js (v18+)
-   Python (v3.10+)
-   MySQL Server

### Installation

1.  **Clone the repository**:
    ```bash
    git clone https://github.com/Amer-Tawfiq/ms_diagnosis_system-.git
    cd ms_diagnosis_system-
    ```

2.  **Frontend Setup**:
    ```bash
    npm install
    npm run dev
    ```

3.  **Backend Setup**:
    ```bash
    cd backend_middleware
    # Create virtual environment
    python -m venv venv
    source venv/bin/activate  # On Windows: venv\Scripts\activate
    pip install -r requirements.txt
    python main.py
    ```

---

## 📝 License
This project is licensed under the MIT License - see the [LICENSE](LICENSE) file for details.

---

## 📬 Contact
For inquiries or contributions, please contact the repository owner.
