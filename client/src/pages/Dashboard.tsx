import DashboardLayout from "@/components/DashboardLayout";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { useTranslation } from "react-i18next";
import { Button } from "@/components/ui/button";
import { 
  Users, 
  Activity, 
  Plus, 
  Upload,
  ArrowRight,
  Loader2,
  PieChart as PieChartIcon
} from "lucide-react";
import { 
  PieChart, 
  Pie, 
  Cell, 
  ResponsiveContainer,
  Tooltip, 
  Legend,
  Label
} from "recharts";
import { Link } from "wouter";
import { useEffect, useState } from "react";
import { PatientService, Patient } from "@/services/api"; // تأكد من أن واجهة Patient هنا صحيحة
import { toast } from "sonner";

export default function Dashboard() {
  const { t } = useTranslation();
  const [patients, setPatients] = useState<Patient[]>([]);
  const [loading, setLoading] = useState(true);
  const [stats, setStats] = useState({
    total: 0,
    definitive: 0,
    probable: 0,
    possible: 0,
    negative: 0,
    pending: 0, // إضافة الحالات المعلقة
  });

  useEffect(() => {
    const loadData = async () => {
      try {
        const data = await PatientService.getAll();
        setPatients(data);
        
        // *** الخطوة 1: تعديل منطق حساب الإحصائيات ليكون أكثر مرونة ***
        const newStats = {
          total: data.length,
          // استخدام includes للبحث عن الكلمة الأساسية في التشخيص
          definitive: data.filter(p => p.diagnosis?.includes('Definitive')).length,
          probable: data.filter(p => p.diagnosis?.includes('Probable')).length,
          possible: data.filter(p => p.diagnosis?.includes('Possible')).length,
          negative: data.filter(p => p.diagnosis?.includes('Negative')).length,
          pending: data.filter(p => !p.diagnosis || p.diagnosis === 'Pending').length,
        };
        setStats(newStats);

      } catch (error) {
        console.error("Failed to load dashboard data", error);
        toast.error("Failed to load dashboard data");
      } finally {
        setLoading(false);
      }
    };
    loadData();
  }, []);

  // إعداد بيانات المخطط الدائري (مع إضافة الحالات المعلقة)
  const chartData = [
    { name: 'Definitive', value: stats.definitive, color: '#ef4444' }, // red-500
    { name: 'Probable', value: stats.probable, color: '#f97316' },   // orange-500
    { name: 'Possible', value: stats.possible, color: '#eab308' },   // yellow-500
    { name: 'Negative', value: stats.negative, color: '#22c55e' },   // green-500
    { name: 'Pending', value: stats.pending, color: '#64748b' },      // slate-500
  ].filter(item => item.value > 0); // عرض الفئات التي لها قيمة فقط

  const totalCasesForChart = stats.total;

  // *** الخطوة 2: دالة لتجميع الاسم الكامل ***
  const getFullName = (patient: Patient) => {
    return `${patient.First_name || ''} ${patient.Last_name || ''}`.trim();
  };

  return (
    <DashboardLayout>
      <div className="space-y-6 h-[calc(100vh-80px)] overflow-hidden flex flex-col">
        {/* Header */}
        <div className="flex justify-between items-center border-b border-border pb-4 shrink-0">
          <div>
            <h1 className="text-2xl font-bold tracking-tight text-foreground uppercase">Clinical Dashboard</h1>
            <p className="text-sm text-muted-foreground">Overview of patient statistics and recent activities</p>
          </div>
          <div className="text-right flex items-center gap-4">
            <div className="bg-primary/10 px-3 py-1 rounded-full border border-primary/20">
              <p className="text-sm font-mono font-bold text-primary flex items-center gap-2">
                <span className="h-2 w-2 rounded-full bg-green-500 animate-pulse"></span>
                System Online
              </p>
            </div>
          </div>
        </div>

        {/* Quick Stats & Actions Row */}
        <div className="grid grid-cols-1 md:grid-cols-4 gap-4 shrink-0">
          <Card className="border border-border shadow-sm rounded-sm">
            <CardContent className="p-4 flex items-center justify-between">
              <div>
                <p className="text-xs font-bold uppercase text-muted-foreground tracking-wider">Total Patients</p>
                <div className="text-2xl font-mono font-bold mt-1">
                  {loading ? <Loader2 className="h-6 w-6 animate-spin" /> : stats.total}
                </div>
                <p className="text-[10px] text-green-600 font-bold mt-1 flex items-center gap-1">
                  <Activity className="h-3 w-3" /> Active Database
                </p>
              </div>
              <div className="p-3 rounded-full bg-blue-100 dark:bg-blue-900/20 text-blue-600">
                <Users className="h-5 w-5" />
              </div>
            </CardContent>
          </Card>

          <Card className="border border-border shadow-sm rounded-sm">
            <CardContent className="p-4 flex items-center justify-between">
              <div>
                <p className="text-xs font-bold uppercase text-muted-foreground tracking-wider">Definitive MS</p>
                <div className="text-2xl font-mono font-bold mt-1 text-red-600">
                  {loading ? <Loader2 className="h-6 w-6 animate-spin" /> : stats.definitive}
                </div>
                <p className="text-[10px] text-muted-foreground mt-1">
                  {loading ? '' : `${((stats.definitive / stats.total) * 100 || 0).toFixed(1)}% of total`}
                </p>
              </div>
              <div className="p-3 rounded-full bg-red-100 dark:bg-red-900/20 text-red-600">
                <PieChartIcon className="h-5 w-5" />
              </div>
            </CardContent>
          </Card>

          <Link href="/patients" className="col-span-1">
            <Button variant="outline" className="w-full h-full min-h-[80px] flex flex-col gap-2 border-dashed border-2 hover:border-primary hover:bg-primary/5 transition-all">
              <Plus className="h-6 w-6 text-primary" />
              <span className="font-bold text-sm">Add New Patient</span>
            </Button>
          </Link>

          <Link href="/diagnosis" className="col-span-1">
            <Button className="w-full h-full min-h-[80px] flex flex-col gap-2 bg-primary hover:bg-primary/90 transition-all shadow-md">
              <Upload className="h-6 w-6" />
              <span className="font-bold text-sm">Start New Diagnosis</span>
            </Button>
          </Link>
        </div>

        {/* Main Content Area */}
        <div className="grid gap-4 md:grid-cols-3 flex-1 min-h-0">
          <Card className="col-span-2 border border-border shadow-sm rounded-sm flex flex-col">
            <CardHeader className="border-b border-border py-3 px-4 bg-muted/20 shrink-0">
              <CardTitle className="text-sm font-bold uppercase tracking-wider flex items-center gap-2">
                <PieChartIcon className="h-4 w-4" />
                Diagnosis Distribution
              </CardTitle>
            </CardHeader>
            <CardContent className="p-4 flex-1 min-h-0">
              {loading ? (
                <div className="flex items-center justify-center h-full"><Loader2 className="h-8 w-8 animate-spin text-primary" /></div>
              ) : stats.total === 0 ? (
                <div className="flex items-center justify-center h-full flex-col gap-4">
                  <div className="h-64 w-64 rounded-full border-4 border-dashed border-muted flex items-center justify-center">
                    <p className="text-muted-foreground text-center p-8">No patient data available  
Add patients to see distribution</p>
                  </div>
                </div>
              ) : (
                <ResponsiveContainer width="100%" height="100%">
                  <PieChart>
                    <Pie data={chartData} cx="50%" cy="50%" innerRadius="50%" outerRadius="80%" paddingAngle={2} dataKey="value" labelLine={false} stroke="none">
                      {chartData.map((entry, index) => (<Cell key={`cell-${index}`} fill={entry.color} />))}
                      <Label value={totalCasesForChart.toString()} position="center" className="font-bold text-3xl" fill="hsl(var(--foreground))" style={{ fontSize: '32px', fontWeight: 'bold' }} />
                    </Pie>
                    <Tooltip formatter={(value, name) => {
                      const percentage = totalCasesForChart > 0 ? ((Number(value) / totalCasesForChart) * 100).toFixed(1) : '0.0';
                      return [`${value} cases (${percentage}%)`, name];
                    }} contentStyle={{ backgroundColor: 'hsl(var(--card))', border: '1px solid hsl(var(--border))' }} />
                    <Legend layout="vertical" verticalAlign="middle" align="right" wrapperStyle={{ fontSize: '14px', paddingLeft: '20px' }} />
                  </PieChart>
                </ResponsiveContainer>
              )}
            </CardContent>
          </Card>

          {/* Recent Activity List */}
          <Card className="col-span-1 border border-border shadow-sm rounded-sm flex flex-col">
            <CardHeader className="border-b border-border py-3 px-4 bg-muted/20 shrink-0 flex flex-row items-center justify-between">
              <CardTitle className="text-sm font-bold uppercase tracking-wider">Recent Patients</CardTitle>
              <Link href="/patients">
                <Button variant="ghost" size="sm" className="h-6 text-xs">View All <ArrowRight className="ml-1 h-3 w-3" /></Button>
              </Link>
            </CardHeader>
            <CardContent className="p-0 flex-1 overflow-auto">
              <div className="divide-y divide-border">
                {loading ? (
                  <div className="p-4 text-center text-muted-foreground">Loading...</div>
                ) : patients.length === 0 ? (
                  <div className="p-4 text-center text-muted-foreground">No recent patients</div>
                ) : (
                  // *** الخطوة 2: تعديل عرض قائمة المرضى الجدد ***
                  patients.slice(-5).reverse().map((patient) => (
                    <div key={patient.Patient_id} className="p-3 hover:bg-muted/10 transition-colors flex items-start gap-3">
                      <div className={`mt-1 h-3 w-3 rounded-full shrink-0 ${
                        patient.diagnosis?.includes('Definitive') ? 'bg-red-500' :
                        patient.diagnosis?.includes('Probable') ? 'bg-orange-500' :
                        patient.diagnosis?.includes('Possible') ? 'bg-yellow-500' :
                        patient.diagnosis?.includes('Negative') ? 'bg-green-500' :
                        'bg-slate-500'
                      }`} />
                      <div className="flex-1">
                        <p className="text-sm font-medium">{getFullName(patient)}</p>
                        <p className="text-xs text-muted-foreground">ID: {patient.Patient_id}</p>
                      </div>
                      <div className={`text-xs font-bold text-right ${
                        patient.diagnosis?.includes('Definitive') ? 'text-red-600' :
                        patient.diagnosis?.includes('Probable') ? 'text-orange-600' :
                        patient.diagnosis?.includes('Possible') ? 'text-yellow-600' :
                        patient.diagnosis?.includes('Negative') ? 'text-green-600' :
                        'text-slate-600'
                      }`}>
                        {patient.diagnosis || 'Pending'}
                      </div>
                    </div>
                  ))
                )}
              </div>
            </CardContent>
          </Card>
        </div>
      </div>
    </DashboardLayout>
  );
}
