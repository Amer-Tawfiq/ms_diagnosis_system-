import DashboardLayout from "@/components/DashboardLayout";
import { useTranslation } from "react-i18next";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle, CardDescription, CardFooter } from "@/components/ui/card";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Progress } from "@/components/ui/progress";
import { Upload, FileImage, Play, CheckCircle2, User, ArrowRight, ArrowLeft, Loader2 } from "lucide-react";
import { useState, useEffect } from "react";
import { toast } from "sonner";
import { useLocation } from "wouter";
import { PatientService, Patient, DoctorService, Doctor } from "@/services/api";

export default function Diagnosis() {
  const { t } = useTranslation();
  const [location, setLocation] = useLocation();
  const [step, setStep] = useState(1);
  const [patients, setPatients] = useState<Patient[]>([]);
  const [selectedPatientId, setSelectedPatientId] = useState("");

  // ### إضافة حالة الأطباء ###
  const [doctors, setDoctors] = useState<Doctor[]>([]);
  const [selectedDoctorId, setSelectedDoctorId] = useState("");

  const [files, setFiles] = useState<File[]>([]);
  const [isAnalyzing, setIsAnalyzing] = useState(false);
  const [progress, setProgress] = useState(0);

  // Load patients AND doctors for selection
  useEffect(() => {
    const fetchData = async () => {
      try {
        const patientsData = await PatientService.getAll();
        setPatients(patientsData);

        // جلب قائمة الأطباء
        const doctorsData = await DoctorService.getAll();
        setDoctors(doctorsData);

        // Auto-select logged-in doctor
        const storedUser = localStorage.getItem('user');
        if (storedUser) {
          const user = JSON.parse(storedUser);
          if (user.role === 'Doctor') {
            setSelectedDoctorId(user.id.toString());
          }
        }
      } catch (error) {
      }
    };
    fetchData();
  }, []);

  const selectedPatient = patients.find(p => p.Patient_id.toString() === selectedPatientId);
  const selectedDoctor = doctors.find(d => d.id.toString() === selectedDoctorId);

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files) {
      setFiles(Array.from(e.target.files));
    }
  };

  const startAnalysis = async () => {
    if (!selectedPatientId || !selectedDoctorId || files.length === 0) {
      toast.error("Please select a patient, a doctor, and upload MRI scans first.");
      return;
    }

    setIsAnalyzing(true);
    setProgress(10);

    try {
      // إظهار التقدم للـ UX
      const progressInterval = setInterval(() => {
        setProgress(prev => {
          if (prev >= 90) return 90;
          return prev + 5;
        });
      }, 500);

      // ✅ استخدام دالة التشخيص الحقيقية مع تمرير الطبيب
      const result = await PatientService.diagnoseMRI(
        selectedPatientId.toString(),
        files[0],
        selectedDoctorId // تمرير معرف الطبيب (اختياري)
      );

      clearInterval(progressInterval);
      setProgress(100);
      setIsAnalyzing(false);

      // تأكد أن البيانات حقيقية
      if (!result.is_real_data) {
        toast.error("Received mock data instead of real analysis");
        throw new Error("Mock data received");
      }

      toast.success("Analysis completed with real data");

      // حفظ النتيجة
      localStorage.removeItem('lastDiagnosisResult'); // إزالة أي بيانات قديمة
      localStorage.setItem('lastDiagnosisResult', JSON.stringify({
        patient: selectedPatient,
        result: result,
        image: URL.createObjectURL(files[0]),
        timestamp: new Date().toISOString(),
        isRealData: true
      }));

      setTimeout(() => {
        setLocation("/results");
      }, 1000);

    } catch (error: any) {
      setIsAnalyzing(false);
      setProgress(0);

      // لا نستخدم البيانات التجريبية - نعرض خطأ فقط
      toast.error(`Analysis failed: ${error.message || "Unknown error"}`);
      console.error("Diagnosis error:", error);
    }
  };

  return (
    <DashboardLayout>
      <div className="max-w-3xl mx-auto space-y-8 py-8">
        {/* Header */}
        <div className="text-center space-y-2">
          <h1 className="text-3xl font-bold tracking-tight">New Diagnosis Session</h1>
          <p className="text-muted-foreground">Follow the steps below to analyze MRI scans for Multiple Sclerosis.</p>
        </div>

        {/* Stepper Indicator */}
        <div className="flex justify-center items-center gap-4">
          <div className={`flex items-center gap-2 ${step >= 1 ? 'text-primary' : 'text-muted-foreground'}`}>
            <div className={`w-8 h-8 rounded-full flex items-center justify-center border-2 ${step >= 1 ? 'border-primary bg-primary text-primary-foreground' : 'border-muted-foreground'}`}>1</div>
            <span className="font-medium">Selection</span>
          </div>
          <div className="w-12 h-px bg-border" />
          <div className={`flex items-center gap-2 ${step >= 2 ? 'text-primary' : 'text-muted-foreground'}`}>
            <div className={`w-8 h-8 rounded-full flex items-center justify-center border-2 ${step >= 2 ? 'border-primary bg-primary text-primary-foreground' : 'border-muted-foreground'}`}>2</div>
            <span className="font-medium">Upload Scans</span>
          </div>
          <div className="w-12 h-px bg-border" />
          <div className={`flex items-center gap-2 ${step >= 3 ? 'text-primary' : 'text-muted-foreground'}`}>
            <div className={`w-8 h-8 rounded-full flex items-center justify-center border-2 ${step >= 3 ? 'border-primary bg-primary text-primary-foreground' : 'border-muted-foreground'}`}>3</div>
            <span className="font-medium">Analyze</span>
          </div>
        </div>

        {/* Step 1: Select Patient AND Doctor */}
        {step === 1 && (
          <Card className="border-border shadow-md">
            <CardHeader>
              <CardTitle>Step 1: Clinical Details</CardTitle>
              <CardDescription>Select the patient and the attending physician.</CardDescription>
            </CardHeader>
            <CardContent className="space-y-6">

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {/* Patient Selection */}
                <div className="space-y-2">
                  <Label>Patient Name / ID</Label>
                  <Select onValueChange={setSelectedPatientId} value={selectedPatientId}>
                    <SelectTrigger className="h-12">
                      <SelectValue placeholder="Select a patient..." />
                    </SelectTrigger>
                    <SelectContent>
                      {patients.map(p => (
                        <SelectItem key={p.Patient_id} value={p.Patient_id.toString()}>
                          {p.First_name} {p.Last_name} (ID: {p.Patient_id})
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>

                {/* Doctor Selection - New Field */}
                <div className="space-y-2">
                  <Label>Attending Physician (Doctor)</Label>
                  <Select onValueChange={setSelectedDoctorId} value={selectedDoctorId}>
                    <SelectTrigger className="h-12">
                      <SelectValue placeholder="Select a doctor..." />
                    </SelectTrigger>
                    <SelectContent>
                      {doctors.map(d => (
                        <SelectItem key={d.id} value={d.id.toString()}>
                          Dr. {d.full_name || d.username}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
              </div>

              {selectedPatient && (
                <div className="bg-muted/50 p-4 rounded-lg flex items-center gap-4 border border-border">
                  <div className="bg-primary/10 p-3 rounded-full">
                    <User className="h-6 w-6 text-primary" />
                  </div>
                  <div>
                    <p className="font-bold">Patient: {selectedPatient.First_name} {selectedPatient.Last_name}</p>
                    <p className="text-sm text-muted-foreground">
                      Age: {selectedPatient.Age} | Gender: {selectedPatient.Gender}
                    </p>
                    {selectedDoctor && (
                      <p className="text-sm text-blue-600 mt-1 font-medium">
                        Doctor: Dr. {selectedDoctor.full_name || selectedDoctor.username}
                      </p>
                    )}
                  </div>
                </div>
              )}
            </CardContent>
            <CardFooter className="flex justify-end">
              <Button
                onClick={() => setStep(2)}
                disabled={!selectedPatientId || !selectedDoctorId}
                className="gap-2"
              >
                Next Step <ArrowRight className="h-4 w-4" />
              </Button>
            </CardFooter>
          </Card>
        )}

        {/* Step 2: Upload Scans */}
        {step === 2 && (
          <Card className="border-border shadow-md">
            <CardHeader>
              <CardTitle>Step 2: Upload MRI Scans</CardTitle>
              <CardDescription>Upload DICOM or NIfTI files (T2-FLAIR sequence recommended).</CardDescription>
            </CardHeader>
            <CardContent className="space-y-6">
              <div className="border-2 border-dashed border-border rounded-xl p-8 text-center hover:bg-muted/50 transition-colors cursor-pointer relative">
                <Input
                  type="file"
                  multiple
                  accept=".dcm,.nii,.nii.gz,.jpg,.jpeg,.png"
                  className="absolute inset-0 w-full h-full opacity-0 cursor-pointer"
                  onChange={handleFileChange}
                />
                <div className="flex flex-col items-center justify-center pt-5 pb-6 text-center">
                  <div className="bg-primary/10 p-4 rounded-full mb-3">
                    <Upload className="h-8 w-8 text-primary" />
                  </div>
                  <p className="font-medium text-lg">Click to upload or drag and drop</p>
                  <p className="text-sm text-muted-foreground">Supported formats: DICOM, NIfTI, PNG, JPG, JPEG (Max 50MB)</p>
                </div>
              </div>

              {files.length > 0 && (
                <div className="space-y-2">
                  <Label>Uploaded Files ({files.length})</Label>
                  <div className="space-y-2 max-h-40 overflow-y-auto pr-2">
                    {files.map((file, idx) => (
                      <div key={idx} className="flex items-center justify-between p-3 bg-card border border-border rounded-lg">
                        <div className="flex items-center gap-3">
                          <FileImage className="h-5 w-5 text-blue-500" />
                          <span className="text-sm font-medium truncate max-w-[200px]">{file.name}</span>
                        </div>
                        <span className="text-xs text-muted-foreground">{(file.size / 1024 / 1024).toFixed(2)} MB</span>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </CardContent>
            <CardFooter className="flex justify-between">
              <Button variant="outline" onClick={() => setStep(1)} className="gap-2">
                <ArrowLeft className="h-4 w-4" /> Back
              </Button>
              <Button onClick={() => setStep(3)} disabled={files.length === 0} className="gap-2">
                Next Step <ArrowRight className="h-4 w-4" />
              </Button>
            </CardFooter>
          </Card>
        )}

        {/* Step 3: Analyze */}
        {step === 3 && (
          <Card className="border-border shadow-md">
            <CardHeader>
              <CardTitle>Step 3: AI Analysis</CardTitle>
              <CardDescription>Run the Deep Learning models (U-Net & CNN) to detect MS lesions.</CardDescription>
            </CardHeader>
            <CardContent className="space-y-6 py-8">
              {!isAnalyzing && progress === 0 && (
                <div className="text-center space-y-4">
                  <div className="bg-primary/5 p-6 rounded-full inline-block">
                    <Play className="h-12 w-12 text-primary ml-1" />
                  </div>
                  <div>
                    <h3 className="text-lg font-bold">Ready to Start</h3>
                    <p className="text-muted-foreground">The system will process {files.length} files using the v2.0 model.</p>
                  </div>
                </div>
              )}

              {(isAnalyzing || progress > 0) && (
                <div className="space-y-6">
                  <div className="flex justify-between text-sm font-medium">
                    <span>Processing...</span>
                    <span>{progress}%</span>
                  </div>
                  <Progress value={progress} className="h-3" />
                  <div className="grid grid-cols-3 gap-4 text-center text-xs text-muted-foreground">
                    <div className={progress > 20 ? "text-primary font-bold" : ""}>Preprocessing</div>
                    <div className={progress > 50 ? "text-primary font-bold" : ""}>Segmentation (U-Net)</div>
                    <div className={progress > 80 ? "text-primary font-bold" : ""}>Classification (CNN)</div>
                  </div>
                </div>
              )}
            </CardContent>
            <CardFooter className="flex justify-between">
              <Button variant="outline" onClick={() => setStep(2)} disabled={isAnalyzing} className="gap-2">
                <ArrowLeft className="h-4 w-4" /> Back
              </Button>
              {!isAnalyzing && progress === 0 && (
                <Button onClick={startAnalysis} className="gap-2 w-32">
                  Start Analysis
                </Button>
              )}
              {isAnalyzing && (
                <Button disabled className="gap-2 w-32">
                  <Loader2 className="h-4 w-4 animate-spin" /> Analyzing
                </Button>
              )}
              {progress === 100 && (
                <Button disabled className="gap-2 bg-green-600 text-white">
                  <CheckCircle2 className="h-4 w-4" /> Completed
                </Button>
              )}
            </CardFooter>
          </Card>
        )}
      </div>
    </DashboardLayout>
  );
}
