// src/pages/Reports.tsx
// الكود الكامل والمحدث

import { useReactToPrint } from "react-to-print";
import { useRef, useState, useEffect } from "react";
import { useParams } from "wouter";
import DashboardLayout from "@/components/DashboardLayout";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader } from "@/components/ui/card";
import {
  Printer, Share2, FileText, Calendar, User, Activity, Stethoscope, Microscope, Loader2, ArrowLeft, AlertTriangle
} from "lucide-react";
import { toast } from "sonner";

// ### التعديلات هنا ###
import { PatientService, ReportService, Patient, Report, DoctorService } from "@/services/api";
import ShareReportModal from '@/components/ShareReportModal'; // 1. استيراد المكون الجديد
import "@/styles/print.css";

export default function Reports() {
  const reportRef = useRef<HTMLDivElement>(null);
  const params = useParams();
  const patientId = params.id;

  const [patient, setPatient] = useState<Patient | null>(null);
  const [report, setReport] = useState<Report | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  // ### التعديلات هنا ###
  const [isShareModalOpen, setShareModalOpen] = useState(false); // 2. State للتحكم بالنافذة

  const handlePrintAction = useReactToPrint({
    contentRef: reportRef,
    documentTitle: `MS-DIAG_Report_${patient?.First_name}_${patient?.Patient_id}_Dr_${report?.doctor_name ? report.doctor_name.replace(/\s+/g, '_') : 'Sarah_Ahmed'}`,
    onAfterPrint: () => toast.success("Report processed successfully"),
  });

  useEffect(() => {
    if (!patientId) {
      setError("Patient ID is missing from the URL.");
      setLoading(false);
      return;
    }

    const fetchData = async () => {
      setLoading(true);
      setError(null);
      try {
        const patientData = await PatientService.getById(patientId);
        setPatient(patientData);

        const reportData = await ReportService.getByPatientId(patientId);
        if (!reportData) {
          // هذه ليست رسالة خطأ، بل حالة متوقعة
          setError("No report found for this patient.");
        } else {
          setReport(reportData);
        }
      } catch (err) {
        const errorMessage = (err as Error).message;
        setError(errorMessage);
        // لا تعرض toast إذا كان الخطأ هو عدم وجود تقرير
        if (!errorMessage.includes("No report found")) {
          toast.error(errorMessage);
        }
        console.error(err);
      } finally {
        setLoading(false);
      }
    };

    fetchData();
  }, [patientId]);

  // ### التعديلات هنا ###
  // 3. تعديل دالة handleShare لتفتح النافذة
  const handleShare = () => {
    setShareModalOpen(true);
  };

  if (loading) {
    return (
      <DashboardLayout>
        <div className="flex justify-center items-center h-64">
          <Loader2 className="h-8 w-8 animate-spin text-primary" />
          <p className="ml-2 text-muted-foreground">Loading Patient Report...</p>
        </div>
      </DashboardLayout>
    );
  }

  // عرض رسالة الخطأ أو عدم وجود تقرير
  if (error || !report || !patient) {
    return (
      <DashboardLayout>
        <div className="text-center p-8 max-w-lg mx-auto bg-card border rounded-lg shadow-sm mt-10">
          <AlertTriangle className="mx-auto h-12 w-12 text-orange-400" />
          <h2 className="mt-4 text-xl font-semibold">
            {error === "No report found for this patient." ? "No Report Available" : "Could Not Load Data"}
          </h2>
          <p className="mt-2 text-muted-foreground">
            {error === "No report found for this patient."
              ? `There is currently no diagnosis report available for patient ${patient?.First_name || ''} ${patient?.Last_name || ''} (ID: ${patientId}).`
              : `An error occurred: ${error || "Unknown error"}`
            }
          </p>
          <Button asChild className="mt-6">
            <a href="/patients"><ArrowLeft className="mr-2 h-4 w-4" /> Go Back to Patients List</a>
          </Button>
        </div>
      </DashboardLayout>
    );
  }

  const reportSummary = report.report_summary || [];
  const lesionLocations = report.lesion_locations || [];
  const displayImage = report.image_urls?.[0] || report.image_url || "/images/mri-scan-sample.jpg";

  return (
    <DashboardLayout>
      {/* ### التعديلات هنا ### */}
      {/* 4. إضافة المكون وتمرير الخصائص اللازمة */}
      <ShareReportModal
        isOpen={isShareModalOpen}
        onClose={() => setShareModalOpen(false)}
        reportId={report.report_id}
      />

      <div className="max-w-5xl mx-auto space-y-6 print:space-y-0 print:max-w-none print:w-full">
        <div className="flex justify-between items-center print:hidden">
          <div>
            <h1 className="text-2xl font-bold tracking-tight uppercase flex items-center gap-2">
              <FileText className="h-6 w-6 text-primary" /> Diagnosis Report
            </h1>
            <p className="text-sm text-muted-foreground font-mono mt-1">
              ID: {patient.Patient_id} | DATE: {new Date(report.report_date).toLocaleDateString()}
            </p>
          </div>
          <div className="flex gap-2">
            {/* زر المشاركة الآن يفتح النافذة المنبثقة */}
            <Button variant="outline" onClick={handleShare}>
              <Share2 className="h-4 w-4 mr-2" /> Share
            </Button>
            <Button onClick={() => handlePrintAction()}>
              <Printer className="h-4 w-4 mr-2" /> Save PDF / Print
            </Button>
          </div>
        </div>

        <div id="report-container" ref={reportRef} className="bg-white text-black p-0 print:m-0">
          <Card className="border-border shadow-sm rounded-none print:border-none print:shadow-none">
            <CardHeader className="border-b-2 border-black pb-4 pt-6 px-8 flex flex-row justify-between items-center bg-gray-50 print:bg-transparent">
              <div className="text-left">
                <h2 className="text-xl font-bold text-gray-900 print:text-black">Specialized Hospital</h2>
                <p className="text-sm text-gray-500 print:text-gray-600">Sanaa City</p>
              </div>
              <div className="text-right">
                <h2 className="text-xl font-bold text-blue-600 print:text-black">MS-DIAG AI</h2>
                <p className="text-xs text-gray-400 print:text-gray-500">Automated Diagnosis System</p>
              </div>
            </CardHeader>

            <CardContent className="px-8 py-6 space-y-6 print:space-y-4">
              <div className="grid grid-cols-2 gap-x-12 gap-y-4 text-sm border-b border-gray-200 pb-6">
                <div>
                  <h3 className="text-xs font-bold uppercase text-gray-500 mb-3 flex items-center gap-2"><User className="h-3 w-3" /> Patient Information</h3>
                  <div className="grid grid-cols-[80px_1fr] gap-y-1">
                    <span className="text-gray-500">Name:</span><span className="font-bold">{patient.First_name} {patient.Last_name}</span>
                    <span className="text-gray-500">ID:</span><span className="font-mono">{patient.Patient_id}</span>
                    <span className="text-gray-500">Age/Sex:</span><span>{patient.Age} Years / {patient.Gender}</span>
                  </div>
                </div>
                <div>
                  <h3 className="text-xs font-bold uppercase text-gray-500 mb-3 flex items-center gap-2"><Calendar className="h-3 w-3" /> Examination Details</h3>
                  <div className="grid grid-cols-[80px_1fr] gap-y-1">
                    <span className="text-gray-500">Date:</span><span>{new Date(report.report_date).toLocaleDateString()}</span>
                    <span className="text-gray-500">Modality:</span><span>MRI (Sequence: T2-FLAIR)</span>
                    <span className="text-gray-500">Physician:</span><span>{report.doctor_name ? `Dr. ${report.doctor_name}` : "Dr. Sarah Ahmed"}</span>
                  </div>
                </div>
              </div>

              {/* ### هذا هو الجزء المهم الذي تم تصحيحه ### */}
              <div>
                <h3 className="text-sm font-bold uppercase text-blue-900 mb-3 flex items-center gap-2 print:text-black"><Activity className="h-4 w-4" /> Quantitative Analysis Results</h3>
                <div className="border border-gray-300 rounded overflow-hidden">
                  <table className="w-full text-sm">
                    <thead className="bg-gray-100/50 text-gray-700 font-bold border-b border-gray-300 print:bg-gray-100">
                      <tr>
                        <th className="py-2 px-4 text-left border-r border-gray-300">Parameter</th>
                        <th className="py-2 px-4 text-left border-r border-gray-300 w-1/3">Result</th>
                        <th className="py-2 px-4 text-left">Clinical Interpretation</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-gray-200">
                      {reportSummary.length > 0 ? (
                        reportSummary.map((item: any, index: number) => (
                          <tr key={index}>
                            <td className="py-2 px-4 font-medium border-r border-gray-200">{item.parameter}</td>
                            <td className={`py-2 px-4 border-r border-gray-200 ${item.parameter === 'Diagnosis Classification' ? 'font-bold text-red-600 print:text-black' : ''}`}>{item.result}</td>
                            <td className="py-2 px-4 text-gray-600">{item.interpretation}</td>
                          </tr>
                        ))
                      ) : (
                        // الجزء الاحتياطي المصحح: يعرض البيانات الأساسية من `report`
                        <>
                          <tr key="fallback-diagnosis">
                            <td className="py-2 px-4 font-medium border-r border-gray-200">Diagnosis Classification</td>
                            <td className="py-2 px-4 font-bold text-red-600 border-r border-gray-200 print:text-black">{report.diagnosis_result || 'N/A'}</td>
                            <td className="py-2 px-4 text-gray-600">Based on McDonald Criteria</td>
                          </tr>
                          <tr key="fallback-confidence">
                            <td className="py-2 px-4 font-medium border-r border-gray-200">Match Confidence</td>
                            <td className="py-2 px-4 border-r border-gray-200">{((report.confidence || 0) * 100).toFixed(1)}%</td>
                            <td className="py-2 px-4 text-gray-600">Diagnostic threshold assessment</td>
                          </tr>
                          <tr key="fallback-lesion-count">
                            <td className="py-2 px-4 font-medium border-r border-gray-200">Lesion Count</td>
                            <td className="py-2 px-4 border-r border-gray-200">{report.lesion_count}</td>
                            <td className="py-2 px-4 text-gray-600">Total number of detected lesions.</td>
                          </tr>
                        </>
                      )}
                      {lesionLocations.length > 0 && (
                        <tr>
                          <td className="py-2 px-4 font-medium border-r border-gray-200 align-top">Lesion Locations</td>
                          <td className="py-2 px-4 border-r border-gray-200" colSpan={2}>
                            <table className="w-full text-xs border border-gray-200 mt-1">
                              <thead>
                                <tr className="bg-gray-50"><th className="p-1 border-r text-left">Lobe</th><th className="p-1 border-r text-left">Side</th><th className="p-1 border-r text-left">Region</th><th className="p-1 text-left">View</th></tr>
                              </thead>
                              <tbody>
                                {lesionLocations.map((lesion: any, idx: number) => (
                                  <tr key={idx} className="border-t border-gray-100"><td className="p-1 border-r font-medium">{lesion.lobe}</td><td className="p-1 border-r">{lesion.side}</td><td className="p-1 border-r">{lesion.region}</td><td className="p-1">{lesion.view}</td></tr>
                                ))}
                              </tbody>
                            </table>
                          </td>
                        </tr>
                      )}
                    </tbody>
                  </table>
                </div>
              </div>

              {/* 4. MRI Visual Evidence (Real Images) */}
              <div>
                <h3 className="text-sm font-bold uppercase text-blue-900 mb-3 flex items-center gap-2 print:text-black">
                  <Microscope className="h-4 w-4" /> Visual Evidence (Key Slices)
                  <span className="text-red-500 font-normal text-xs ml-2">● Red markers = detected lesions</span>
                </h3>
                <div className="flex flex-wrap justify-center gap-3">
                  {(report.image_urls && report.image_urls.length > 0) ? (
                    report.image_urls.map((url: string, idx: number) => (
                      <div key={idx} className="relative">
                        <div className="w-[120px] h-[120px] bg-black rounded border border-gray-300 overflow-hidden flex items-center justify-center print:border-black">
                          <img
                            src={url}
                            alt={`Slice ${idx + 1}`}
                            className="max-w-full max-h-full object-contain"
                          />
                        </div>
                        <div className="absolute bottom-0 left-0 w-full bg-black/60 text-white text-[10px] px-2 py-0.5 text-center">
                          Slice #{idx + 1}
                        </div>
                      </div>
                    ))
                  ) : (
                    <div className="relative">
                      <div className="w-[120px] h-[120px] bg-black rounded border border-gray-300 overflow-hidden flex items-center justify-center">
                        <img src={displayImage} alt="MRI Scan" className="max-w-full max-h-full object-contain" />
                      </div>
                    </div>
                  )}
                </div>
              </div>

              {/* 5. Recommendations */}
              <div className="bg-blue-50/50 p-4 rounded border border-blue-100 print:bg-transparent print:border-gray-300 print:border-dashed">
                <h3 className="text-xs font-bold uppercase text-blue-900 mb-2 flex items-center gap-2 print:text-black">
                  <Stethoscope className="h-3 w-3" /> Clinical Recommendations
                </h3>
                <ul className="list-disc list-inside text-sm space-y-1 text-gray-700 print:text-black">
                  <li><strong>Clinical Correlation required:</strong> Correlate findings with patient's history and EDSS score.</li>
                  <li><strong>Lumbar Puncture:</strong> Recommended to check for oligoclonal bands in CSF.</li>
                  <li><strong>Follow-up:</strong> Repeat MRI in 6 months to monitor lesion dissemination in time.</li>
                </ul>
              </div>

              {/* 6. Footer & Signature */}
              <div className="pt-8 mt-4">
                <div className="grid grid-cols-2 items-end">
                  <div className="text-[10px] text-gray-400 print:text-black">
                    <p>Electronically generated by MS-DIAG AI System v2.0</p>
                    <p>This report is an assistive diagnostics tool and not a final medical judgment.</p>
                  </div>

                  <div className="flex flex-col items-center justify-center text-center">
                    <div className="h-12 w-32 border-b-2 border-blue-900/20 mb-1 flex items-end justify-center print:border-black">
                      <span className="font-script text-xl text-blue-800 print:text-black">
                        Dr. {report.doctor_name ? report.doctor_name.split(' ')[0] : 'Sarah'}
                      </span>
                    </div>
                    <p className="font-bold text-sm text-blue-900 print:text-black">
                      {report.doctor_name ? `Dr. ${report.doctor_name}` : "Dr. Sarah Ahmed"}
                    </p>
                    <p className="text-xs text-gray-500 uppercase tracking-wide print:text-black">Senior Neurologist</p>
                  </div>
                </div>
              </div>
            </CardContent>
          </Card>
        </div>
      </div>
    </DashboardLayout>
  );
}
