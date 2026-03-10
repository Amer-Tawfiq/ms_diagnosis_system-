import jsPDF from 'jspdf';
import html2canvas from 'html2canvas';

// واجهة لتحديد أنواع البيانات التي يتوقعها التقرير
export interface ReportData {
  patientName: string;
  patientId: string;
  diagnosis: "Definitive" | "Probable" | "Possible" | "Negative" | "Pending";
  confidence: number;
  lesionCount: number;
  lesionVolume: number;
  date: string;
  doctorName: string;
}

/**
 * الدالة الرئيسية لتوليد تقرير PDF
 * @param elementId - معرف (ID) العنصر الذي يحتوي على الصور المراد التقاطها (e.g., 'visual-evidence-section')
 * @param data - كائن يحتوي على كل بيانات التقرير (اسم المريض، التشخيص، إلخ)
 * @returns - Promise<boolean> يُرجع true عند النجاح و false عند الفشل
 */
export const generatePDFReport = async (elementId: string, data: ReportData): Promise<boolean> => {
  const elementToCapture = document.getElementById(elementId);
  
  // التحقق من وجود العنصر المراد تصويره
  if (!elementToCapture) {
    console.error(`PDF Generation Error: Element with id "${elementId}" not found.`);
    return false;
  }

  try {
    // --- الخطوة 1: التقاط صورة للجزء الذي يحتوي على صور الأشعة ---
    // إضافة تأخير بسيط لضمان عرض الصور بالكامل قبل الالتقاط
    await new Promise(resolve => setTimeout(resolve, 200));

    const canvas = await html2canvas(elementToCapture, {
      scale: 2,          // زيادة الدقة لتحسين الجودة
      useCORS: true,     // السماح بتحميل الصور من مصادر أخرى
      logging: true,     // تفعيل تسجيل الأخطاء في الكونسول للمساعدة في التشخيص
      allowTaint: true,
      backgroundColor: '#ffffff', // خلفية بيضاء لضمان عدم وجود شفافية
    });

    const imgData = canvas.toDataURL('image/png');
    const pdf = new jsPDF('p', 'mm', 'a4'); // p: portrait, mm: millimeters, a4: paper size
    const pageWidth = pdf.internal.pageSize.getWidth();
    const pageHeight = pdf.internal.pageSize.getHeight();

    // --- الخطوة 2: رسم التقرير يدويًا باستخدام أوامر jsPDF ---

    // --- Header ---
    pdf.setFillColor(0, 51, 102); // لون أزرق داكن
    pdf.rect(0, 0, pageWidth, 30, 'F'); // شريط علوي
    pdf.setTextColor(255, 255, 255);
    pdf.setFontSize(18);
    pdf.setFont('helvetica', 'bold');
    pdf.text("MS-DIAG AI - Diagnostic Report", pageWidth / 2, 18, { align: 'center' });

    // --- Patient Info Section ---
    pdf.setTextColor(0, 0, 0);
    pdf.setFontSize(14);
    pdf.setFont('helvetica', 'bold');
    pdf.text("Patient & Examination Details", 14, 45);
    pdf.setDrawColor(200, 200, 200);
    pdf.line(14, 48, pageWidth - 14, 48); // خط فاصل

    pdf.setFontSize(11);
    pdf.setFont('helvetica', 'normal');
    // العمود الأيسر
    pdf.text(`Patient Name:`, 14, 58);
    pdf.text(`Patient ID:`, 14, 65);
    pdf.text(`Age / Gender:`, 14, 72);
    // العمود الأيمن
    pdf.text(`Report Date:`, pageWidth / 2, 58);
    pdf.text(`Scan Type:`, pageWidth / 2, 65);
    pdf.text(`Referring Doctor:`, pageWidth / 2, 72);
    
    pdf.setFont('helvetica', 'bold');
    pdf.text(`${data.patientName}`, 45, 58);
    pdf.text(`${data.patientId}`, 45, 65);
    pdf.text(`${data.lesionCount} Years / ${data.diagnosis}`, 45, 72); // يمكنك تعديل هذا
    pdf.text(`${data.date}`, (pageWidth / 2) + 35, 58);
    pdf.text(`MRI (T2-FLAIR)`, (pageWidth / 2) + 35, 65);
    pdf.text(`${data.doctorName}`, (pageWidth / 2) + 35, 72);


    // --- Diagnostic Results Section ---
    pdf.setFontSize(14);
    pdf.setFont('helvetica', 'bold');
    pdf.text("Quantitative Analysis", 14, 90);
    pdf.line(14, 93, pageWidth - 14, 93);

    // جدول النتائج
    const tableStartY = 100;
    pdf.setFontSize(10);
    pdf.setFont('helvetica', 'bold');
    pdf.text("Parameter", 15, tableStartY);
    pdf.text("Result", 80, tableStartY);
    pdf.text("Interpretation", 120, tableStartY);
    pdf.line(14, tableStartY + 3, pageWidth - 14, tableStartY + 3);

    pdf.setFont('helvetica', 'normal');
    let currentY = tableStartY + 10;

    const results = [
        { param: "Diagnosis Classification", result: data.diagnosis, interp: "Based on McDonald 2017 criteria." },
        { param: "Confidence Score", result: `${(data.confidence * 100).toFixed(1)}%`, interp: "Likelihood of correct classification." },
        { param: "Lesion Count", result: `${data.lesionCount} detected`, interp: "Number of hyperintense foci found." },
        { param: "Total Lesion Volume", result: `${data.lesionVolume.toFixed(2)} mm³`, interp: "Total volumetric load of lesions." },
    ];

    results.forEach(item => {
        pdf.setFont('helvetica', 'bold');
        pdf.text(item.param, 15, currentY);
        pdf.setFont('helvetica', 'normal');
        if (item.param === "Diagnosis Classification") {
            pdf.setTextColor(220, 38, 38); // لون أحمر للتشخيص
            pdf.setFont('helvetica', 'bold');
        }
        pdf.text(item.result, 80, currentY);
        pdf.setTextColor(0, 0, 0); // إعادة اللون للأسود
        pdf.setFont('helvetica', 'normal');
        pdf.text(item.interp, 120, currentY);
        currentY += 8;
    });


    // --- Visual Evidence (الصورة الملتقطة) ---
    pdf.setFontSize(14);
    pdf.setFont('helvetica', 'bold');
    pdf.text("Visual Evidence & Lesion Map", 14, currentY + 10);
    pdf.line(14, currentY + 13, pageWidth - 14, currentY + 13);

    // إضافة الصورة الملتقطة من html2canvas
    const imgProps = pdf.getImageProperties(imgData);
    const pdfImgWidth = pageWidth - 28; // عرض الصورة يملأ الصفحة مع هوامش
    const pdfImgHeight = (imgProps.height * pdfImgWidth) / imgProps.width;
    pdf.addImage(imgData, 'PNG', 14, currentY + 18, pdfImgWidth, pdfImgHeight);


    // --- Footer ---
    const footerY = pageHeight - 20;
    pdf.line(14, footerY, pageWidth - 14, footerY);
    pdf.setFontSize(8);
    pdf.setTextColor(150, 150, 150);
    pdf.text(`Report generated by MS-DIAG AI System © ${new Date().getFullYear()}`, 14, footerY + 8);
    pdf.text(`This is an assistive tool. Final diagnosis requires clinical correlation.`, 14, footerY + 12);
    pdf.text(`Page 1 of 1`, pageWidth - 25, footerY + 8);


    // --- الخطوة 3: حفظ الملف ---
    pdf.save(`MS-DIAG_Report_${data.patientId}.pdf`);
    
    return true; // إرجاع true عند النجاح

  } catch (error) {
    // طباعة الخطأ في الكونسول لمعرفة السبب
    console.error("PDF Generation Error:", error);
    return false; // إرجاع false عند حدوث أي خطأ
  }
};
