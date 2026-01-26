import DashboardLayout from "@/components/DashboardLayout";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { useTranslation } from "react-i18next";
import { Button } from "@/components/ui/button";
import { 
  Users, 
  Activity, 
  Plus, 
  Upload,
  Clock,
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
import { PatientService, Patient } from "@/services/api";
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
    negative: 0
  });

  useEffect(() => {
    const loadData = async () => {
      try {
        const data = await PatientService.getAll();
        setPatients(data);
        
        // Calculate stats
        const newStats = {
          total: data.length,
          definitive: data.filter(p => p.diagnosis === 'Definitive').length,
          probable: data.filter(p => p.diagnosis === 'Probable').length,
          possible: data.filter(p => p.diagnosis === 'Possible').length,
          negative: data.filter(p => p.diagnosis === 'Negative').length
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

  // إعداد بيانات المخطط الدائري
  const chartData = [
    { name: 'Definitive MS', value: stats.definitive, color: '#dc2626' },
    { name: 'Probable MS', value: stats.probable, color: '#f97316' },
    { name: 'Possible MS', value: stats.possible, color: '#22c55e' },
    { name: 'Negative Cases', value: stats.negative, color: '#3b82f6' },
  ];

  const totalCases = stats.total;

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
          {/* Stat 1: Total Patients */}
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

          {/* Stat 2: Definitive Cases */}
          <Card className="border border-border shadow-sm rounded-sm">
            <CardContent className="p-4 flex items-center justify-between">
              <div>
                <p className="text-xs font-bold uppercase text-muted-foreground tracking-wider">Definitive MS</p>
                <div className="text-2xl font-mono font-bold mt-1 text-red-600">
                  {loading ? <Loader2 className="h-6 w-6 animate-spin" /> : stats.definitive}
                </div>
                <p className="text-[10px] text-muted-foreground mt-1">
                  {loading ? '' : `${((stats.definitive / totalCases) * 100 || 0).toFixed(1)}% of total`}
                </p>
              </div>
              <div className="p-3 rounded-full bg-red-100 dark:bg-red-900/20 text-red-600">
                <PieChartIcon className="h-5 w-5" />
              </div>
            </CardContent>
          </Card>

          {/* Action 1: Add Patient */}
          <Link href="/patients" className="col-span-1">
            <Button variant="outline" className="w-full h-full min-h-[80px] flex flex-col gap-2 border-dashed border-2 hover:border-primary hover:bg-primary/5 transition-all">
              <Plus className="h-6 w-6 text-primary" />
              <span className="font-bold text-sm">Add New Patient</span>
            </Button>
          </Link>

          {/* Action 2: Start Diagnosis */}
          <Link href="/diagnosis" className="col-span-1">
            <Button className="w-full h-full min-h-[80px] flex flex-col gap-2 bg-primary hover:bg-primary/90 transition-all shadow-md">
              <Upload className="h-6 w-6" />
              <span className="font-bold text-sm">Start New Diagnosis</span>
            </Button>
          </Link>
        </div>

        {/* Main Content Area */}
        <div className="grid gap-4 md:grid-cols-3 flex-1 min-h-0">
          {/* Pie Chart */}
          <Card className="col-span-2 border border-border shadow-sm rounded-sm flex flex-col">
            <CardHeader className="border-b border-border py-3 px-4 bg-muted/20 shrink-0">
              <CardTitle className="text-sm font-bold uppercase tracking-wider flex items-center gap-2">
                <PieChartIcon className="h-4 w-4" />
                Diagnosis Distribution
              </CardTitle>
            </CardHeader>
            <CardContent className="p-4 flex-1 min-h-0">
              {loading ? (
                <div className="flex items-center justify-center h-full">
                  <Loader2 className="h-8 w-8 animate-spin text-primary" />
                </div>
              ) : totalCases === 0 ? (
                <div className="flex items-center justify-center h-full flex-col gap-4">
                  <div className="h-64 w-64 rounded-full border-4 border-dashed border-muted flex items-center justify-center">
                    <p className="text-muted-foreground text-center p-8">No patient data available<br/>Add patients to see distribution</p>
                  </div>
                </div>
              ) : (
                <div className="h-full flex flex-col">
                  <div className="flex-1 min-h-0">
                    <ResponsiveContainer width="100%" height="100%">
                      <PieChart>
                        <Pie
                          data={chartData}
                          cx="50%"
                          cy="50%"
                          innerRadius="40%"
                          outerRadius="70%"
                          paddingAngle={2}
                          dataKey="value"
                          labelLine={false}
                          stroke="none"
                        >
                          {chartData.map((entry, index) => (
                            <Cell 
                              key={`cell-${index}`} 
                              fill={entry.color}
                            />
                          ))}
                          <Label
                            value={totalCases.toString()}
                            position="center"
                            className="font-bold text-3xl"
                            fill="hsl(var(--foreground))"
                            style={{ fontSize: '32px', fontWeight: 'bold' }}
                          />
                        </Pie>
                        <Tooltip 
                          formatter={(value, name, props) => {
                            const percentage = totalCases > 0 
                              ? ((Number(value) / totalCases) * 100).toFixed(1) 
                              : '0.0';
                            return [`${value} cases (${percentage}%)`, name];
                          }}
                          contentStyle={{ 
                            backgroundColor: 'hsl(var(--card))',
                            color: 'hsl(var(--card-foreground))',
                            border: '1px solid hsl(var(--border))',
                            borderRadius: '6px',
                          }}
                        />
                        <Legend 
                          layout="vertical"
                          verticalAlign="middle"
                          align="right"
                          wrapperStyle={{
                            fontSize: '12px',
                            paddingLeft: '20px'
                          }}
                        />
                      </PieChart>
                    </ResponsiveContainer>
                  </div>
                  
                  {/* Statistics summary */}
                  <div className="mt-4 grid grid-cols-2 md:grid-cols-4 gap-3 border-t border-border pt-4">
                    {chartData.map((item, index) => {
                      const percentage = totalCases > 0 
                        ? ((item.value / totalCases) * 100).toFixed(1) 
                        : '0.0';
                      return (
                        <div key={index} className="flex flex-col items-center p-2 bg-muted/20 rounded-sm">
                          <div className="flex items-center gap-2 mb-1">
                            <div 
                              className="h-3 w-3 rounded-full" 
                              style={{ backgroundColor: item.color }}
                            />
                            <span className="text-xs font-medium truncate">{item.name}</span>
                          </div>
                          <div className="text-lg font-bold font-mono">{item.value}</div>
                          <div className="text-xs text-muted-foreground">{percentage}%</div>
                        </div>
                      );
                    })}
                  </div>
                </div>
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
                  <div className="p-4 text-center text-muted-foreground">No recent activity</div>
                ) : (
                  patients.slice(0, 6).map((patient, i) => (
                    <div key={i} className="p-3 hover:bg-muted/10 transition-colors flex items-start gap-3">
                      <div className={`mt-1 h-3 w-3 rounded-full ${
                        patient.diagnosis === 'Definitive' ? 'bg-red-500' :
                        patient.diagnosis === 'Probable' ? 'bg-orange-500' :
                        patient.diagnosis === 'Possible' ? 'bg-yellow-500' :
                        'bg-blue-500'
                      }`} />
                      <div className="flex-1">
                        <p className="text-sm font-medium">{patient.name}</p>
                        <p className="text-xs text-muted-foreground">ID: {patient.id}</p>
                      </div>
                      <div className={`text-xs font-bold ${
                        patient.diagnosis === 'Definitive' ? 'text-red-600' :
                        patient.diagnosis === 'Probable' ? 'text-orange-600' :
                        patient.diagnosis === 'Possible' ? 'text-yellow-600' :
                        'text-blue-600'
                      }`}>
                        {patient.diagnosis}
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