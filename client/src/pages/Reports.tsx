import DashboardLayout from "@/components/DashboardLayout";
import { useTranslation } from "react-i18next";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import {
  Printer,
  Share2,
  Download,
  FileText,
  Calendar,
  User,
  Activity,
  Stethoscope,
  Microscope,
} from "lucide-react";
import { toast } from "sonner";
import { useRef, useState } from "react";
// @ts-ignore
import html2pdf from 'html2pdf.js';

export default function Reports() {
  const { t, i18n } = useTranslation();
  const isRTL = i18n.language === 'ar';
  const reportRef = useRef<HTMLDivElement>(null);
  const [isGenerating, setIsGenerating] = useState(false);



  // Load data from localStorage (saved by ResultsViewer or Diagnosis page)
  const savedData = JSON.parse(localStorage.getItem('lastDiagnosisResult') || '{}');
  const patient = savedData.patient || { id: 'N/A', name: 'Unknown Patient', age: 0, gender: 'N/A' };
  const result = savedData.result || {};

  // Extract real data from backend response
  const reportSummary = result.report_summary || [];
  const lesionLocations = result.lesion_locations || [];
  const imageUrls = result.image_urls || [];

  // Fallback to basic display if no report_summary
  const displayImage = imageUrls[0] || result.image_url || savedData.image || "/images/mri-scan-sample.jpg";

  const handlePrint = () => {
    window.print();
  };

  const handleShare = () => {
    toast.success("Report link copied to clipboard");
  };

  const handleDownload = async () => {
    if (!reportRef.current) return;

    setIsGenerating(true);
    toast.info("Generating PDF...");

    const element = reportRef.current;
    const opt = {
      margin: 5,
      filename: `NeuroScan_Report_${patient.id}_${new Date().toISOString().split('T')[0]}.pdf`,
      image: { type: 'jpeg' as const, quality: 0.98 },
      html2canvas: { scale: 2, useCORS: true },
      jsPDF: { unit: 'mm' as const, format: 'a4' as const, orientation: 'portrait' as const }
    };

    try {
      await html2pdf().set(opt).from(element).save();
      toast.success("PDF downloaded successfully");
    } catch (error) {
      console.error(error);
      toast.error("Failed to generate PDF");
    } finally {
      setIsGenerating(false);
    }
  };

  return (
    <DashboardLayout>
      <div className="max-w-5xl mx-auto space-y-6 print:space-y-0 print:max-w-none print:w-full">
        {/* Actions Bar - Hidden in Print */}
        <div className="flex justify-between items-center print:hidden">
          <div>
            <h1 className="text-2xl font-bold tracking-tight uppercase flex items-center gap-2">
              <FileText className="h-6 w-6 text-primary" />
              Diagnosis Report
            </h1>
            <p className="text-sm text-muted-foreground font-mono mt-1">
              ID: {patient.id} | DATE: {new Date().toLocaleDateString()}
            </p>
          </div>
          <div className="flex gap-2">
            <Button variant="outline" onClick={handleShare}>
              <Share2 className={`h-4 w-4 ${isRTL ? 'ml-2' : 'mr-2'}`} /> Share
            </Button>
            <Button variant="outline" onClick={handleDownload} disabled={isGenerating}>
              <Download className={`h-4 w-4 ${isRTL ? 'ml-2' : 'mr-2'}`} />
              {isGenerating ? t('processing') : 'PDF'}
            </Button>
            <Button onClick={handlePrint}>
              <Printer className={`h-4 w-4 ${isRTL ? 'ml-2' : 'mr-2'}`} /> Print
            </Button>
          </div>
        </div>

        {/* Report Content - Optimized for Single Page A4 */}
        <div ref={reportRef} className="bg-white text-black p-0 print:m-0">
          <Card className="border-border shadow-sm rounded-none print:border-none print:shadow-none">

            {/* 1. Header */}
            <CardHeader className="border-b-2 border-black pb-4 pt-6 px-8 flex flex-row justify-between items-end bg-gray-50 print:bg-transparent">
              <div className="flex items-center gap-4">
                <div className="w-14 h-14 bg-blue-900 text-white rounded flex items-center justify-center font-bold text-2xl print:bg-transparent print:text-black print:border-2 print:border-black">
                  NS
                </div>
                <div>
                  <CardTitle className="text-2xl font-bold uppercase tracking-wider text-blue-900 print:text-black">NeuroScan AI</CardTitle>
                  <p className="text-xs font-bold text-gray-500 uppercase tracking-[0.2em] print:text-black">Advanced MS Diagnosis System</p>
                </div>
              </div>
              <div className="text-right text-sm">
                <p className="font-bold text-lg text-blue-900 print:text-black">Specialist City Hospital</p>
                <p className="text-gray-600 print:text-black">Neurology Department</p>
                <p className="text-gray-600 print:text-black">Sana'a, Yemen | +967 1 234 567</p>
              </div>
            </CardHeader>

            <CardContent className="px-8 py-6 space-y-6 print:space-y-4">

              {/* 2. Patient & Exam Info - Compact Grid */}
              <div className="grid grid-cols-2 gap-x-12 gap-y-4 text-sm border-b border-gray-200 padding-b-6 pb-6">
                <div>
                  <h3 className="text-xs font-bold uppercase text-gray-500 mb-3 flex items-center gap-2">
                    <User className="h-3 w-3" /> Patient Information
                  </h3>
                  <div className="grid grid-cols-[80px_1fr] gap-y-1">
                    <span className="text-gray-500">Name:</span>
                    <span className="font-bold">{patient.First_name ? `${patient.First_name} ${patient.Last_name}` : patient.name}</span>

                    <span className="text-gray-500">ID:</span>
                    <span className="font-mono">{patient.Patient_id || patient.id}</span>

                    <span className="text-gray-500">Age/Sex:</span>
                    <span>{patient.Age || patient.age} Years / {patient.Gender || patient.gender}</span>
                  </div>
                </div>
                <div>
                  <h3 className="text-xs font-bold uppercase text-gray-500 mb-3 flex items-center gap-2">
                    <Calendar className="h-3 w-3" /> Examination Details
                  </h3>
                  <div className="grid grid-cols-[80px_1fr] gap-y-1">
                    <span className="text-gray-500">Date:</span>
                    <span>{new Date().toLocaleDateString()}</span>

                    <span className="text-gray-500">Modality:</span>
                    <span>MRI (Sequence: T2-FLAIR)</span>

                    <span className="text-gray-500">Physician:</span>
                    <span>Dr. Sarah Ahmed</span>
                  </div>
                </div>
              </div>

              {/* 3. Analysis Results Table - Using REAL DATA from Backend */}
              <div>
                <h3 className="text-sm font-bold uppercase text-blue-900 mb-3 flex items-center gap-2 print:text-black">
                  <Activity className="h-4 w-4" /> Quantitative Analysis Results
                </h3>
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
                        // Display REAL data from backend (report_summary)
                        reportSummary.map((item: any, index: number) => (
                          <tr key={index}>
                            <td className="py-2 px-4 font-medium border-r border-gray-200">{item.parameter}</td>
                            <td className={`py-2 px-4 border-r border-gray-200 ${item.parameter === 'Diagnosis Classification' ? 'font-bold text-red-600 print:text-black' : ''}`}>
                              {item.result}
                            </td>
                            <td className="py-2 px-4 text-gray-600">{item.interpretation}</td>
                          </tr>
                        ))
                      ) : (
                        // Fallback if no report_summary (shouldn't happen with new backend)
                        <>
                          <tr>
                            <td className="py-2 px-4 font-medium border-r border-gray-200">Diagnosis Classification</td>
                            <td className="py-2 px-4 font-bold text-red-600 border-r border-gray-200 print:text-black">
                              {result.status || 'N/A'}
                            </td>
                            <td className="py-2 px-4 text-gray-600">Based on McDonald Criteria</td>
                          </tr>
                          <tr>
                            <td className="py-2 px-4 font-medium border-r border-gray-200">Match Confidence</td>
                            <td className="py-2 px-4 border-r border-gray-200">
                              {((result.confidence || 0) * 100).toFixed(1)}%
                            </td>
                            <td className="py-2 px-4 text-gray-600">Diagnostic threshold assessment</td>
                          </tr>
                        </>
                      )}

                      {/* Lesion Locations Row - Using REAL DATA from Backend */}
                      {lesionLocations.length > 0 && (
                        <tr>
                          <td className="py-2 px-4 font-medium border-r border-gray-200 align-top">Lesion Locations</td>
                          <td className="py-2 px-4 border-r border-gray-200" colSpan={2}>
                            <table className="w-full text-xs border border-gray-200 mt-1">
                              <thead>
                                <tr className="bg-gray-50">
                                  <th className="p-1 border-r text-left">Lobe</th>
                                  <th className="p-1 border-r text-left">Side</th>
                                  <th className="p-1 border-r text-left">Region</th>
                                  <th className="p-1 text-left">View</th>
                                </tr>
                              </thead>
                              <tbody>
                                {lesionLocations.map((lesion: any, idx: number) => (
                                  <tr key={idx} className="border-t border-gray-100">
                                    <td className="p-1 border-r font-medium">{lesion.lobe}</td>
                                    <td className="p-1 border-r">{lesion.side}</td>
                                    <td className="p-1 border-r">{lesion.region}</td>
                                    <td className="p-1">{lesion.view}</td>
                                  </tr>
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

              {/* 4. MRI Visual Evidence (3 Images) */}
              <div>
                <h3 className="text-sm font-bold uppercase text-blue-900 mb-3 flex items-center gap-2 print:text-black">
                  <Microscope className="h-4 w-4" /> Visual Evidence (Key Slices)
                </h3>
                <div className="grid grid-cols-3 gap-4">
                  {[1, 2, 3].map((i) => (
                    <div key={i} className="space-y-1">
                      <div className="aspect-[4/3] bg-black rounded border border-gray-300 overflow-hidden relative print:border-black">
                        {/* Using the same image for demo, in real app would be different slices */}
                        <img
                          src={displayImage}
                          alt={`Slice ${i}`}
                          className={`w-full h-full object-cover opacity-90 ${i === 2 ? 'scale-125' : i === 3 ? 'scale-150' : ''}`}
                        />
                        {/* Mock overlay for lesions */}
                        <div className={`absolute w-6 h-6 bg-red-500/30 border border-red-500/60 rounded-full blur-[1px] ${i === 1 ? 'top-10 left-10' : i === 2 ? 'top-1/2 left-1/2' : 'top-8 right-12'}`} />

                        <div className="absolute bottom-0 left-0 w-full bg-black/60 text-white text-[10px] px-2 py-0.5">
                          Slice #{10 + i} - {i === 1 ? 'Axial' : i === 2 ? 'Sagittal' : 'Coronal'}
                        </div>
                      </div>
                    </div>
                  ))}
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
                    <p>Electronically generated by NeuroScan AI System v2.0</p>
                    <p>This report is an assistive diagnostics tool and not a final medical judgment.</p>
                  </div>

                  <div className="flex flex-col items-center justify-center text-center">
                    <div className="h-12 w-32 border-b-2 border-blue-900/20 mb-1 flex items-end justify-center print:border-black">
                      <span className="font-script text-xl text-blue-800 rotate-[-5deg] print:text-black">Dr Sarah</span>
                    </div>
                    <p className="font-bold text-sm text-blue-900 print:text-black">Dr. Sarah Ahmed</p>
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


