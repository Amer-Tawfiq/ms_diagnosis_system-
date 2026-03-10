// src/pages/ReportsList.tsx

import { useState, useEffect } from "react";
import { useLocation } from "wouter";
import DashboardLayout from "@/components/DashboardLayout";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Search, FileText, Eye, Loader2, ChevronRight, Trash2 } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { toast } from "sonner";

import { ReportService, ReportSummary } from "@/services/api";

export default function ReportsList() {
  const [, setLocation] = useLocation();
  const [reports, setReports] = useState<ReportSummary[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState("");

  useEffect(() => {
    const loadReports = async () => {
      setLoading(true);
      try {
        const data = await ReportService.getAll();
        setReports(data);
      } catch (error) {
        // تم عرض الخطأ بالفعل بواسطة الخدمة
      } finally {
        setLoading(false);
      }
    };
    loadReports();
  }, []);

  const handleViewReport = (patientId: number) => {
    setLocation(`/reports/${patientId}`);
  };

  const handleDeleteReport = async (reportId: number, e: React.MouseEvent) => {
    e.stopPropagation();
    if (!confirm("Are you sure you want to delete this report? This action cannot be undone.")) return;

    try {
      await ReportService.delete(reportId);
      // Update state to remove deleted report
      setReports(reports.filter(r => r.report_id !== reportId));
    } catch (error) {
      // Error handled in service
    }
  };

  const filteredReports = reports.filter(report =>
    `${report.First_name} ${report.Last_name}`.toLowerCase().includes(searchTerm.toLowerCase()) ||
    String(report.patient_id).toLowerCase().includes(searchTerm.toLowerCase()) ||
    String(report.report_id).toLowerCase().includes(searchTerm.toLowerCase())
  );

  const formatDate = (dateString: string) => {
    if (!dateString) return "N/A";
    // تنسيق أكثر احترافية للوقت النسبي
    const date = new Date(dateString);
    const now = new Date();
    const diffInSeconds = Math.floor((now.getTime() - date.getTime()) / 1000);

    if (diffInSeconds < 60) return "just now";
    if (diffInSeconds < 3600) return `${Math.floor(diffInSeconds / 60)}m ago`;
    if (diffInSeconds < 86400) return `${Math.floor(diffInSeconds / 3600)}h ago`;

    return date.toLocaleDateString('en-US', {
      year: 'numeric', month: 'short', day: 'numeric'
    });
  };

  // دالة لتلوين الشارة (Badge) بناءً على التشخيص
  const getBadgeVariant = (diagnosis: string) => {
    switch (diagnosis) {
      case 'Definitive': return 'bg-red-100 text-red-700 border-red-200 dark:bg-red-900/30 dark:text-red-400';
      case 'Probable': return 'bg-orange-100 text-orange-700 border-orange-200 dark:bg-orange-900/30 dark:text-orange-400';
      case 'Possible': return 'bg-yellow-100 text-yellow-700 border-yellow-200 dark:bg-yellow-900/30 dark:text-yellow-400';
      case 'Negative': return 'bg-green-100 text-green-700 border-green-200 dark:bg-green-900/30 dark:text-green-400';
      default: return 'bg-slate-100 text-slate-700 border-slate-200 dark:bg-slate-800 dark:text-slate-400';
    }
  };

  return (
    <DashboardLayout>
      <div className="space-y-6">
        {/* 1. Header */}
        <div>
          <h1 className="text-3xl font-bold tracking-tight flex items-center gap-3">
            <FileText className="h-8 w-8 text-primary" />
            <span>Reports Archive</span>
          </h1>
          <p className="text-muted-foreground mt-1">
            Browse and search all generated diagnosis reports.
          </p>
        </div>

        {/* 2. Main Card containing Search and Table */}
        <Card>
          <CardHeader>
            <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
              <div>
                <CardTitle>All Generated Reports</CardTitle>
                <CardDescription>
                  Found {filteredReports.length} report(s) out of {reports.length} total.
                </CardDescription>
              </div>
              <div className="relative w-full sm:w-64">
                <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                <Input
                  placeholder="Search reports..."
                  className="pl-10"
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                />
              </div>
            </div>
          </CardHeader>
          <CardContent>
            <div className="border rounded-md overflow-hidden">
              <Table>
                <TableHeader className="bg-muted/50">
                  <TableRow>
                    <TableHead className="w-[120px]">Report ID</TableHead>
                    <TableHead>Patient</TableHead>
                    <TableHead>Diagnosis</TableHead>
                    <TableHead>Date</TableHead>
                    <TableHead className="text-right w-[120px]">Action</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {loading ? (
                    <TableRow><TableCell colSpan={5} className="h-48 text-center"><div className="flex justify-center items-center gap-2"><Loader2 className="h-5 w-5 animate-spin" /><span>Loading Reports...</span></div></TableCell></TableRow>
                  ) : filteredReports.length === 0 ? (
                    <TableRow><TableCell colSpan={5} className="h-48 text-center text-muted-foreground">No reports match your search.</TableCell></TableRow>
                  ) : (
                    filteredReports.map((report) => (
                      <TableRow key={report.report_id} className="hover:bg-muted/50 cursor-pointer" onClick={() => handleViewReport(report.patient_id)}>
                        <TableCell className="font-mono text-xs text-muted-foreground">#{report.report_id}</TableCell>
                        <TableCell>
                          <div className="font-medium">{report.First_name} {report.Last_name}</div>
                          <div className="text-xs text-muted-foreground">Patient ID: {report.patient_id}</div>
                        </TableCell>
                        <TableCell>
                          <Badge variant="outline" className={getBadgeVariant(report.diagnosis_result)}>
                            {report.diagnosis_result}
                          </Badge>
                        </TableCell>
                        <TableCell className="text-sm text-muted-foreground" title={new Date(report.report_date).toLocaleString()}>
                          {formatDate(report.report_date)}
                        </TableCell>
                        {/* <TableCell className="text-right">
                          <Button variant="ghost" size="icon" className="h-8 w-8">
                            <ChevronRight className="h-5 w-5" />
                          </Button>
                        </TableCell> */}
                        <TableCell className="text-right">
                          <div className="flex justify-end gap-2">
                            <Button variant="ghost" size="sm" onClick={() => handleViewReport(report.patient_id)}>
                              <Eye className="mr-2 h-4 w-4" /> View
                            </Button>
                            <Button
                              variant="ghost"
                              size="sm"
                              className="text-red-600 hover:text-red-700 hover:bg-red-50"
                              onClick={(e) => handleDeleteReport(report.report_id, e)}
                              title="Delete Report"
                            >
                              <Trash2 className="h-4 w-4" />
                            </Button>
                          </div>
                        </TableCell>
                      </TableRow>
                    ))
                  )}
                </TableBody>
              </Table>
            </div>
          </CardContent>
        </Card>
      </div>
    </DashboardLayout>
  );
}
