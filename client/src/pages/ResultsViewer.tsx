import DashboardLayout from "@/components/DashboardLayout";
import { useTranslation } from "react-i18next";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Download, Share2, Printer, Activity, Brain, FileText, CheckCircle2, AlertCircle, TrendingUp, Layers } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Link } from "wouter";
import { useState } from "react";
import { toast } from "sonner";
import { generatePDFReport } from "@/lib/pdfGenerator";

export default function ResultsViewer() {
  const { t } = useTranslation();

  // Load Data from localStorage
  const savedData = JSON.parse(localStorage.getItem('lastDiagnosisResult') || '{}');
  const result = savedData.result;
  const patient = savedData.patient;

  // Guard Clause: Check for valid data
  if (!result || !result.status || !patient) {
    return (
      <DashboardLayout>
        <div className="flex flex-col items-center justify-center min-h-[60vh] text-center space-y-4">
          <div className="w-16 h-16 bg-gray-100 rounded-full flex items-center justify-center">
            <Activity className="h-8 w-8 text-gray-400" />
          </div>
          <h2 className="text-xl font-semibold text-gray-900">No Analysis Results Available</h2>
          <p className="text-gray-500 max-w-md">
            Please perform a new MRI diagnosis analysis to view results.
          </p>
          <Button onClick={() => window.location.href = '/diagnosis'}>
            Go to Diagnosis
          </Button>
        </div>
      </DashboardLayout>
    );
  }

  // Extract real data from backend
  const reportSummary = result.report_summary || [];
  const lesionLocations = result.lesion_locations || [];
  const imageUrls = result.image_urls || [];
  const displayImage = imageUrls[0] || result.image_url || savedData.image;

  const confidence = result.confidence ? (result.confidence * 100).toFixed(1) : "0";
  const lesionCount = result.lesion_count !== undefined ? result.lesion_count : 0;
  const lesionVolume = result.lesion_volume !== undefined ? result.lesion_volume : 0;
  const mcdonaldMet = result.mcdonald_met || false;

  const handleSaveReport = async () => {
    const loadingToast = toast.loading("Generating PDF report...");
    const success = await generatePDFReport("results-content", {
      patientName: patient.name || `${patient.First_name} ${patient.Last_name}`,
      patientId: patient.id || patient.Patient_id,
      diagnosis: result.status,
      confidence: result.confidence,
      lesionCount: lesionCount,
      lesionVolume: lesionVolume,
      date: new Date().toLocaleDateString(),
      doctorName: "Dr. Sarah Ahmed"
    });
    toast.dismiss(loadingToast);
    if (success) toast.success("Report downloaded successfully");
    else toast.error("Failed to generate report");
  };

  // Determine status color
  const getStatusColor = (status: string) => {
    if (status === "Definitive") return "destructive";
    if (status === "Probable") return "default";
    return "secondary";
  };

  return (
    <DashboardLayout>
      <div className="space-y-6 pb-8">
        {/* Header Section */}
        <div className="flex items-center justify-between bg-gradient-to-r from-blue-50 to-indigo-50 dark:from-blue-950 dark:to-indigo-950 p-6 rounded-lg border border-border shadow-sm">
          <div className="flex items-center gap-4">
            <div className="bg-primary p-3 rounded-full">
              <Brain className="h-8 w-8 text-white" />
            </div>
            <div>
              <h1 className="text-2xl font-bold">Analysis Results</h1>
              <p className="text-sm text-muted-foreground">
                Patient: {patient.First_name ? `${patient.First_name} ${patient.Last_name}` : patient.name} •
                ID: {patient.Patient_id || patient.id} •
                Date: {new Date().toLocaleDateString()}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-3">
            <Badge variant={getStatusColor(result.status)} className="text-lg px-4 py-2">
              {result.status}
            </Badge>
            <div className="flex gap-2">
              <Button variant="outline" size="sm" onClick={() => window.print()}>
                <Printer className="h-4 w-4 mr-2" /> Print
              </Button>
              <Button variant="outline" size="sm">
                <Share2 className="h-4 w-4 mr-2" /> Share
              </Button>
              <Button size="sm" onClick={handleSaveReport}>
                <Download className="h-4 w-4 mr-2" /> Download
              </Button>
            </div>
          </div>
        </div>

        <div id="results-content" className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          {/* Left Column: Summary Cards */}
          <div className="lg:col-span-1 space-y-6">
            {/* Diagnosis Status Card */}
            <Card className="border-2 border-primary/20 shadow-lg">
              <CardHeader className="pb-3">
                <CardTitle className="text-sm font-medium flex items-center gap-2">
                  <Activity className="h-4 w-4 text-primary" />
                  Diagnosis Status
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="text-center py-4">
                  <div className="text-4xl font-bold text-primary mb-2">{result.status}</div>
                  <div className="text-sm text-muted-foreground">Multiple Sclerosis</div>
                </div>

                <div className="space-y-2">
                  <div className="flex justify-between text-sm">
                    <span className="text-muted-foreground">Confidence</span>
                    <span className="font-bold">{confidence}%</span>
                  </div>
                  <div className="h-3 bg-muted rounded-full overflow-hidden">
                    <div
                      className="h-full bg-gradient-to-r from-blue-500 to-indigo-600 transition-all duration-500"
                      style={{ width: `${confidence}%` }}
                    />
                  </div>
                </div>

                {mcdonaldMet && (
                  <div className="flex items-center gap-2 text-sm bg-green-50 dark:bg-green-950 p-3 rounded-lg border border-green-200 dark:border-green-800">
                    <CheckCircle2 className="h-4 w-4 text-green-600" />
                    <span className="text-green-700 dark:text-green-300 font-medium">McDonald 2017 Criteria Met</span>
                  </div>
                )}
              </CardContent>
            </Card>

            {/* Lesion Statistics Card */}
            <Card className="shadow-md">
              <CardHeader className="pb-3">
                <CardTitle className="text-sm font-medium flex items-center gap-2">
                  <TrendingUp className="h-4 w-4 text-primary" />
                  Lesion Statistics
                </CardTitle>
              </CardHeader>
              <CardContent>
                <div className="grid grid-cols-2 gap-4">
                  <div className="bg-gradient-to-br from-blue-50 to-blue-100 dark:from-blue-950 dark:to-blue-900 p-4 rounded-lg text-center border border-blue-200 dark:border-blue-800">
                    <div className="text-3xl font-bold text-blue-600 dark:text-blue-400">{lesionCount}</div>
                    <div className="text-xs text-blue-700 dark:text-blue-300 uppercase mt-1">Total Lesions</div>
                  </div>
                  <div className="bg-gradient-to-br from-purple-50 to-purple-100 dark:from-purple-950 dark:to-purple-900 p-4 rounded-lg text-center border border-purple-200 dark:border-purple-800">
                    <div className="text-3xl font-bold text-purple-600 dark:text-purple-400">{lesionVolume}</div>
                    <div className="text-xs text-purple-700 dark:text-purple-300 uppercase mt-1">Volume (mm³)</div>
                  </div>
                </div>

                {/* Lesion Locations List */}
                {lesionLocations.length > 0 && (
                  <div className="mt-4 space-y-2">
                    <div className="text-xs font-semibold text-muted-foreground uppercase mb-2">Detected Locations</div>
                    <div className="max-h-[200px] overflow-y-auto space-y-1">
                      {lesionLocations.map((lesion: any, idx: number) => (
                        <div key={idx} className="flex items-center justify-between text-xs bg-muted/50 p-2 rounded border border-border">
                          <div className="flex items-center gap-2">
                            <Layers className="h-3 w-3 text-primary" />
                            <span className="font-medium">{lesion.lobe}</span>
                            <span className="text-muted-foreground">({lesion.side})</span>
                          </div>
                          <Badge variant="outline" className="text-[10px] px-1.5 py-0">
                            {lesion.region}
                          </Badge>
                        </div>
                      ))}
                    </div>
                  </div>
                )}
              </CardContent>
            </Card>

            {/* Quick Actions */}
            <Card className="shadow-md">
              <CardHeader className="pb-3">
                <CardTitle className="text-sm font-medium">Quick Actions</CardTitle>
              </CardHeader>
              <CardContent className="space-y-2">
                <Link href="/reports">
                  <Button variant="outline" className="w-full justify-start" size="sm">
                    <FileText className="h-4 w-4 mr-2" />
                    View Full Report
                  </Button>
                </Link>
                <Button variant="outline" className="w-full justify-start" size="sm" onClick={() => window.location.href = '/diagnosis'}>
                  <Brain className="h-4 w-4 mr-2" />
                  New Analysis
                </Button>
              </CardContent>
            </Card>
          </div>

          {/* Right Column: Detailed Results */}
          <div className="lg:col-span-2 space-y-6">
            {/* Clinical Summary Table */}
            {reportSummary.length > 0 && (
              <Card className="shadow-lg">
                <CardHeader>
                  <CardTitle className="flex items-center gap-2">
                    <Activity className="h-5 w-5 text-primary" />
                    Clinical Summary
                  </CardTitle>
                  <CardDescription>Quantitative analysis results based on McDonald 2017 criteria</CardDescription>
                </CardHeader>
                <CardContent>
                  <div className="border border-border rounded-lg overflow-hidden">
                    <table className="w-full text-sm">
                      <thead className="bg-muted/50">
                        <tr>
                          <th className="py-3 px-4 text-left font-semibold border-r border-border">Parameter</th>
                          <th className="py-3 px-4 text-left font-semibold border-r border-border">Result</th>
                          <th className="py-3 px-4 text-left font-semibold">Clinical Interpretation</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-border">
                        {reportSummary.map((item: any, index: number) => (
                          <tr key={index} className="hover:bg-muted/30 transition-colors">
                            <td className="py-3 px-4 font-medium border-r border-border">{item.parameter}</td>
                            <td className={`py-3 px-4 border-r border-border ${item.parameter === 'Diagnosis Classification' ? 'font-bold text-primary' : ''}`}>
                              {item.result}
                            </td>
                            <td className="py-3 px-4 text-muted-foreground">{item.interpretation}</td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </CardContent>
              </Card>
            )}

            {/* Lesion Locations Table */}
            {lesionLocations.length > 0 && (
              <Card className="shadow-lg">
                <CardHeader>
                  <CardTitle className="flex items-center gap-2">
                    <Layers className="h-5 w-5 text-primary" />
                    Lesion Locations Detail
                  </CardTitle>
                  <CardDescription>Anatomical distribution of detected lesions</CardDescription>
                </CardHeader>
                <CardContent>
                  <div className="border border-border rounded-lg overflow-hidden">
                    <table className="w-full text-sm">
                      <thead className="bg-muted/50">
                        <tr>
                          <th className="py-3 px-4 text-left font-semibold border-r border-border">Lobe</th>
                          <th className="py-3 px-4 text-left font-semibold border-r border-border">Side</th>
                          <th className="py-3 px-4 text-left font-semibold border-r border-border">Region</th>
                          <th className="py-3 px-4 text-left font-semibold">View</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-border">
                        {lesionLocations.map((lesion: any, idx: number) => (
                          <tr key={idx} className="hover:bg-muted/30 transition-colors">
                            <td className="py-3 px-4 font-medium border-r border-border">{lesion.lobe}</td>
                            <td className="py-3 px-4 border-r border-border">{lesion.side}</td>
                            <td className="py-3 px-4 border-r border-border">{lesion.region}</td>
                            <td className="py-3 px-4">{lesion.view}</td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </CardContent>
              </Card>
            )}

            {/* MRI Images */}
            {imageUrls.length > 0 && (
              <Card className="shadow-lg">
                <CardHeader>
                  <CardTitle className="flex items-center gap-2">
                    <Brain className="h-5 w-5 text-primary" />
                    MRI Scan Images
                  </CardTitle>
                  <CardDescription>Processed T2-FLAIR sequences</CardDescription>
                </CardHeader>
                <CardContent>
                  <div className="grid grid-cols-3 gap-4">
                    {imageUrls.map((url: string, idx: number) => (
                      <div key={idx} className="relative group">
                        <div className="aspect-square bg-black rounded-lg overflow-hidden border-2 border-border">
                          <img
                            src={url}
                            alt={`Slice ${idx + 1}`}
                            className="w-full h-full object-cover opacity-90 group-hover:opacity-100 transition-opacity"
                          />
                        </div>
                        <div className="absolute bottom-2 left-2 bg-black/70 text-white text-xs px-2 py-1 rounded">
                          Slice #{idx + 1}
                        </div>
                      </div>
                    ))}
                  </div>
                </CardContent>
              </Card>
            )}
          </div>
        </div>
      </div>
    </DashboardLayout>
  );
}
