import { useState, useEffect } from "react";
import { useLocation } from "wouter";
import DashboardLayout from "@/components/DashboardLayout";
import { useTranslation } from "react-i18next";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { 
  Table, 
  TableBody, 
  TableCell, 
  TableHead, 
  TableHeader, 
  TableRow 
} from "@/components/ui/table";
import { 
  Dialog, 
  DialogContent, 
  DialogHeader, 
  DialogTitle, 
  DialogFooter
} from "@/components/ui/dialog";
import { Label } from "@/components/ui/label";
import { 
  Search, 
  Plus, 
  Edit, 
  Trash2, 
  UserPlus,
  Phone,
  Mail,
  Loader2,
  AlertCircle,
  Calendar
} from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { toast } from "sonner";
import { PatientService, Patient } from "@/services/api";

// تعريف واجهة الأخطاء
interface FormErrors {
  First_name?: string;
  Last_name?: string;
  Age?: string;
  Date_of_birth?: string;
  Gender?: string;
  phone?: string;
  email?: string;
  general?: string;
}

// نوع الحالة للمريض الجديد
interface NewPatientData {
  First_name: string;
  Last_name: string;
  Age: string; // string للتخزين المؤقت
  Date_of_birth: string;
  Gender: string;
  phone: string;
  email: string;
}

export default function Patients() {
  const [, setLocation] = useLocation();
  const { t } = useTranslation();
  const [patients, setPatients] = useState<Patient[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState("");
  const [isDialogOpen, setIsDialogOpen] = useState(false);
  const [editingPatient, setEditingPatient] = useState<Patient | null>(null);
  const [formData, setFormData] = useState<NewPatientData>({
    First_name: "", 
    Last_name: "",
    Age: "", 
    Date_of_birth: new Date().toISOString().split('T')[0], // تاريخ اليوم كقيمة افتراضية
    Gender: "Male", 
    phone: "", 
    email: ""
  });
  const [formErrors, setFormErrors] = useState<FormErrors>({});
  const [isSubmitting, setIsSubmitting] = useState(false);
  
  // Load patients from API on mount
  useEffect(() => {
    loadPatients();
  }, []);

  // *** الإضافة الجديدة: Hook لمزامنة تاريخ الميلاد مع العمر ***
  useEffect(() => {
    // التحقق مما إذا كان هناك قيمة في حقل العمر
    if (formData.Age && formData.Age.trim() !== "") {
      const ageNum = parseInt(formData.Age);
      
      // التحقق من أن العمر هو رقم صالح وموجب
      if (!isNaN(ageNum) && ageNum >= 0 && ageNum <= 150) {
        const today = new Date();
        // حساب سنة الميلاد بطرح العمر من السنة الحالية
        const birthYear = today.getFullYear() - ageNum;
        
        // إنشاء تاريخ ميلاد جديد (بنفس اليوم والشهر الحاليين، ولكن بسنة الميلاد المحسوبة)
        const birthDate = new Date(birthYear, today.getMonth(), today.getDate());
        
        // تحويل التاريخ إلى الصيغة المطلوبة (YYYY-MM-DD)
        const birthDateString = birthDate.toISOString().split('T')[0];
        
        // تحديث حقل تاريخ الميلاد في الحالة
        setFormData(prev => ({
          ...prev,
          Date_of_birth: birthDateString
        }));
      }
    }
  }, [formData.Age]); // هذا الـ Hook سيعمل فقط عند تغيير قيمة formData.Age

  const loadPatients = async () => {
    setLoading(true);
    try {
      const data = await PatientService.getAll();
      setPatients(data);
    } catch (error) {
      toast.error("Failed to load patients from server");
      console.error(error);
    } finally {
      setLoading(false);
    }
  };

  const handleOpenAdd = () => {
    setEditingPatient(null);
    setFormData({ 
      First_name: "", 
      Last_name: "",
      Age: "",
      Date_of_birth: new Date().toISOString().split('T')[0],
      Gender: "Male", 
      phone: "", 
      email: "" 
    });
    setFormErrors({});
    setIsDialogOpen(true);
  };

  const handleOpenEdit = (patient: Patient) => {
    setEditingPatient(patient);
    setFormData({
      First_name: patient.First_name,
      Last_name: patient.Last_name,
      Age: patient.Age?.toString() || "",
      Date_of_birth: patient.Date_of_birth || new Date().toISOString().split('T')[0],
      Gender: patient.Gender,
      phone: patient.phone || "",
      email: patient.email || ""
    });
    setFormErrors({});
    setIsDialogOpen(true);
  };

  // دالة التحقق من صحة البيانات
  const validateForm = (): boolean => {
    const errors: FormErrors = {};
    
    if (!formData.First_name || formData.First_name.trim() === "") {
      errors.First_name = "First name is required";
    } else if (formData.First_name.trim().length < 2) {
      errors.First_name = "First name must be at least 2 characters";
    }
    
    if (!formData.Last_name || formData.Last_name.trim() === "") {
      errors.Last_name = "Last name is required";
    } else if (formData.Last_name.trim().length < 2) {
      errors.Last_name = "Last name must be at least 2 characters";
    }
    
    const ageNumber = parseInt(formData.Age);
    if (formData.Age && formData.Age.trim() !== "") {
      if (isNaN(ageNumber)) {
        errors.Age = "Age must be a number";
      } else if (ageNumber < 0) {
        errors.Age = "Age cannot be negative";
      } else if (ageNumber > 150) {
        errors.Age = "Please enter a valid age (0-150)";
      }
    }
    
    if (formData.Date_of_birth) {
      const birthDate = new Date(formData.Date_of_birth);
      const today = new Date();
      if (birthDate > today) {
        errors.Date_of_birth = "Date of birth cannot be in the future";
      }
    }
    
    if (formData.phone && formData.phone.trim() !== "") {
  // تنظيف رقم الهاتف من أي رموز غير رقمية
  const cleanedPhone = formData.phone.replace(/\D/g, '');
  
  if (cleanedPhone.length !== 9) {
    errors.phone = "Phone number must be exactly 9 digits";
  } else if (!/^7[0-9]{8}$/.test(cleanedPhone)) {
    errors.phone = "Phone number must start with 7 and contain 9 digits";
  }
}
    
    if (formData.email && formData.email.trim() !== "") {
      const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
      if (!emailRegex.test(formData.email.trim())) {
        errors.email = "Please enter a valid email address";
      }
    }
    
    setFormErrors(errors);
    return Object.keys(errors).length === 0;
  };

  // *** تعديل: التحقق في الوقت الحقيقي عند تغيير الحقول ***
  const handleFieldChange = (field: keyof NewPatientData, value: string) => {
    const newFormData = { ...formData, [field]: value };

    // إذا قام المستخدم بتغيير تاريخ الميلاد يدويًا، قم بإفراغ حقل العمر لمنع التضارب
    if (field === 'Date_of_birth') {
      const dob = new Date(value);
      const today = new Date();
      if (dob <= today) {
        let age = today.getFullYear() - dob.getFullYear();
        const m = today.getMonth() - dob.getMonth();
        if (m < 0 || (m === 0 && today.getDate() < dob.getDate())) {
            age--;
        }
        newFormData.Age = age.toString();
      } else {
        newFormData.Age = "";
      }
    }

    setFormData(newFormData);
    
    if (formErrors[field as keyof FormErrors]) {
      setFormErrors(prev => ({ ...prev, [field]: undefined }));
    }
  };

  const handleSave = async () => {
    if (!validateForm()) {
      toast.error("Please fix the errors in the form before saving");
      return;
    }
    
    setIsSubmitting(true);
    try {
      const patientData = {
        First_name: formData.First_name.trim(),
        Last_name: formData.Last_name.trim(),
        Age: formData.Age ? parseInt(formData.Age) : null,
        Date_of_birth: formData.Date_of_birth || null,
        Gender: formData.Gender,
        phone: formData.phone.trim() || undefined,
        email: formData.email.trim() || undefined,
        diagnosis: "Pending" as const
      };
      
      if (editingPatient) {
        await PatientService.update(editingPatient.Patient_id, patientData);
        toast.success("Patient record updated successfully");
      } else {
        await PatientService.create(patientData);
        toast.success("New patient added successfully");
      }
      
      setIsDialogOpen(false);
      setFormErrors({});
      loadPatients();
    } catch (error) {
      toast.error("Failed to save patient record");
      console.error(error);
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleDelete = async (id: number) => {
    if (confirm("Are you sure you want to delete this patient record?")) {
      try {
        await PatientService.delete(id);
        setPatients(patients.filter(p => p.Patient_id !== id));
        toast.success("Patient record deleted");
      } catch (error) {
        toast.error("Failed to delete patient");
        console.error(error);
      }
    }
  };

  const getFullName = (patient: Patient) => {
    return `${patient.First_name} ${patient.Last_name}`;
  };

  const formatDate = (dateString?: string) => {
    if (!dateString) return "N/A";
    return new Date(dateString).toLocaleDateString('en-US', {
      year: 'numeric',
      month: 'short',
      day: 'numeric'
    });
  };

  const filteredPatients = patients.filter(p => 
    getFullName(p).toLowerCase().includes(searchTerm.toLowerCase()) || 
    String(p.Patient_id).toLowerCase().includes(searchTerm.toLowerCase())
  );
  const handleRowClick = (patientId: number) => {
  // استخدم المسار الذي سنعرفه في الخطوة التالية
  setLocation(`/reports/${patientId}`); 
};

  return (
    <DashboardLayout>
      <div className="space-y-6">
        <div className="flex justify-between items-center">
          <div>
            <h1 className="text-2xl font-bold tracking-tight uppercase flex items-center gap-2">
              <UserPlus className="h-6 w-6 text-primary" />
              {t("patients")} Management
            </h1>
            <p className="text-sm text-muted-foreground font-mono mt-1">
              TOTAL RECORDS: {patients.length}
            </p>
          </div>
          <Button className="gap-2" onClick={handleOpenAdd}>
            <Plus className="h-4 w-4" /> Add New Patient
          </Button>
        </div>

        <Dialog open={isDialogOpen} onOpenChange={(open) => {
          setIsDialogOpen(open);
          if (!open) {
            setFormErrors({});
            setIsSubmitting(false);
          }
        }}>
          <DialogContent className="sm:max-w-[550px]">
            <DialogHeader>
              <DialogTitle>{editingPatient ? "Edit Patient Record" : "Add New Patient Record"}</DialogTitle>
            </DialogHeader>
            
            {formErrors.general && (
              <div className="bg-red-50 border border-red-200 text-red-700 px-4 py-3 rounded-md flex items-start gap-2">
                <AlertCircle className="h-5 w-5 flex-shrink-0 mt-0.5" />
                <span className="text-sm">{formErrors.general}</span>
              </div>
            )}
            
            <div className="grid gap-4 py-4">
              {/* حقل الاسم الأول */}
              <div className="grid grid-cols-4 items-start gap-4">
                <Label htmlFor="First_name" className="text-right pt-2">
                  First Name <span className="text-red-500">*</span>
                </Label>
                <div className="col-span-3 space-y-1">
                  <Input 
                    id="First_name" 
                    value={formData.First_name}
                    onChange={(e) => handleFieldChange('First_name', e.target.value)}
                    className={formErrors.First_name ? "border-red-500 focus-visible:ring-red-500" : ""}
                    placeholder="Enter first name"
                    required
                  />
                  {formErrors.First_name && (
                    <p className="text-sm text-red-600 flex items-center gap-1">
                      <AlertCircle className="h-3 w-3" />
                      {formErrors.First_name}
                    </p>
                  )}
                </div>
              </div>
              
              {/* حقل الاسم الأخير */}
              <div className="grid grid-cols-4 items-start gap-4">
                <Label htmlFor="Last_name" className="text-right pt-2">
                  Last Name <span className="text-red-500">*</span>
                </Label>
                <div className="col-span-3 space-y-1">
                  <Input 
                    id="Last_name" 
                    value={formData.Last_name}
                    onChange={(e) => handleFieldChange('Last_name', e.target.value)}
                    className={formErrors.Last_name ? "border-red-500 focus-visible:ring-red-500" : ""}
                    placeholder="Enter last name"
                    required
                  />
                  {formErrors.Last_name && (
                    <p className="text-sm text-red-600 flex items-center gap-1">
                      <AlertCircle className="h-3 w-3" />
                      {formErrors.Last_name}
                    </p>
                  )}
                </div>
              </div>
              
              {/* حقل العمر */}
              <div className="grid grid-cols-4 items-start gap-4">
                <Label htmlFor="Age" className="text-right pt-2">
                  Age
                </Label>
                <div className="col-span-3 space-y-1">
                  <Input 
                    id="Age" 
                    type="number"
                    min="0"
                    max="150"
                    step="1"
                    value={formData.Age}
                    onChange={(e) => handleFieldChange('Age', e.target.value)}
                    className={formErrors.Age ? "border-red-500 focus-visible:ring-red-500" : ""}
                    placeholder="Enter age (auto-calculates DOB)"
                  />
                  {formErrors.Age && (
                    <p className="text-sm text-red-600 flex items-center gap-1">
                      <AlertCircle className="h-3 w-3" />
                      {formErrors.Age}
                    </p>
                  )}
                </div>
              </div>
              
              {/* حقل تاريخ الميلاد */}
              <div className="grid grid-cols-4 items-start gap-4">
                <Label htmlFor="Date_of_birth" className="text-right pt-2">
                  Date of Birth
                </Label>
                <div className="col-span-3 space-y-1">
                  <Input 
                    id="Date_of_birth" 
                    type="date"
                    value={formData.Date_of_birth}
                    onChange={(e) => handleFieldChange('Date_of_birth', e.target.value)}
                    className={formErrors.Date_of_birth ? "border-red-500 focus-visible:ring-red-500" : ""}
                  />
                  {formErrors.Date_of_birth && (
                    <p className="text-sm text-red-600 flex items-center gap-1">
                      <AlertCircle className="h-3 w-3" />
                      {formErrors.Date_of_birth}
                    </p>
                  )}
                </div>
              </div>
              
              {/* حقل الجنس */}
              <div className="grid grid-cols-4 items-center gap-4">
                <Label htmlFor="Gender" className="text-right">
                  Gender <span className="text-red-500">*</span>
                </Label>
                <select 
                  id="Gender"
                  className="col-span-3 flex h-10 w-full items-center justify-between rounded-md border border-input bg-background px-3 py-2 text-sm"
                  value={formData.Gender}
                  onChange={(e) => handleFieldChange('Gender', e.target.value)}
                  required
                >
                  <option value="Male">Male</option>
                  <option value="Female">Female</option>
                  <option value="Other">Other</option>
                </select>
              </div>
              
              {/* حقل الهاتف */}
              <div className="grid grid-cols-4 items-start gap-4">
                <Label htmlFor="phone" className="text-right pt-2">
                  Phone
                </Label>
                <div className="col-span-3 space-y-1">
                  <Input 
                    id="phone" 
                    value={formData.phone}
                    onChange={(e) => handleFieldChange('phone', e.target.value)}
                    className={formErrors.phone ? "border-red-500 focus-visible:ring-red-500" : ""}
                    placeholder="Enter phone number (optional)"
                  />
                  {formErrors.phone && (
                    <p className="text-sm text-red-600 flex items-center gap-1">
                      <AlertCircle className="h-3 w-3" />
                      {formErrors.phone}
                    </p>
                  )}
                </div>
              </div>
              
              {/* حقل البريد الإلكتروني */}
              <div className="grid grid-cols-4 items-start gap-4">
                <Label htmlFor="email" className="text-right pt-2">
                  Email
                </Label>
                <div className="col-span-3 space-y-1">
                  <Input 
                    id="email" 
                    type="email"
                    value={formData.email}
                    onChange={(e) => handleFieldChange('email', e.target.value)}
                    className={formErrors.email ? "border-red-500 focus-visible:ring-red-500" : ""}
                    placeholder="Enter email address (optional)"
                  />
                  {formErrors.email && (
                    <p className="text-sm text-red-600 flex items-center gap-1">
                      <AlertCircle className="h-3 w-3" />
                      {formErrors.email}
                    </p>
                  )}
                </div>
              </div>
            </div>
            
            <DialogFooter>
              <Button variant="outline" onClick={() => setIsDialogOpen(false)}>Cancel</Button>
              <Button 
                onClick={handleSave} 
                disabled={isSubmitting}
                className="min-w-[100px]"
              >
                {isSubmitting ? (
                  <>
                    <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                    Saving...
                  </>
                ) : (
                  "Save Record"
                )}
              </Button>
            </DialogFooter>
            
            <div className="text-xs text-muted-foreground border-t pt-3">
              <p className="flex items-center gap-1">
                <span className="text-red-500">*</span> Required fields
              </p>
              <p className="mt-1">
                Required: First Name, Last Name, and Gender.
              </p>
            </div>
          </DialogContent>
        </Dialog>

        <div className="flex items-center gap-4 bg-card p-4 rounded-sm border border-border shadow-sm">
          <div className="relative flex-1">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
            <Input 
              placeholder="Search by Name or Patient ID..." 
              className="pl-10"
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
            />
          </div>
        </div>

        <div className="rounded-sm border border-border bg-card shadow-sm overflow-hidden">
          <Table>
            <TableHeader className="bg-muted/50">
              <TableRow>
                <TableHead className="font-bold uppercase text-xs">ID</TableHead>
                <TableHead className="font-bold uppercase text-xs">Patient Name</TableHead>
                <TableHead className="font-bold uppercase text-xs">Contact</TableHead>
                <TableHead className="font-bold uppercase text-xs">Age/Gender</TableHead>
                <TableHead className="font-bold uppercase text-xs">Date of Birth</TableHead>
                <TableHead className="font-bold uppercase text-xs">Registration</TableHead>
                <TableHead className="font-bold uppercase text-xs">Status</TableHead>
                <TableHead className="font-bold uppercase text-xs text-right">Actions</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {loading ? (
                <TableRow>
                  <TableCell colSpan={8} className="h-24 text-center">
                    <div className="flex items-center justify-center gap-2 text-muted-foreground">
                      <Loader2 className="h-4 w-4 animate-spin" />
                      Loading patients data...
                    </div>
                  </TableCell>
                </TableRow>
              ) : filteredPatients.length === 0 ? (
                <TableRow>
                  <TableCell colSpan={8} className="h-24 text-center text-muted-foreground">
                    No patients found. Add a new patient to get started.
                  </TableCell>
                </TableRow>
              ) : (
                filteredPatients.map((patient) => (
                  <TableRow key={patient.Patient_id} onClick={() => handleRowClick(patient.Patient_id)} className="cursor-pointer hover:bg-muted/50 transition-colors">
                    <TableCell className="font-mono font-medium">
                      {patient.Patient_id}
                    </TableCell>
                    <TableCell className="font-medium">
                      {getFullName(patient)}
                    </TableCell>
                    <TableCell>
                      <div className="flex flex-col text-xs text-muted-foreground">
                        {patient.phone && (
                          <span className="flex items-center gap-1">
                            <Phone className="h-3 w-3" /> {patient.phone}
                          </span>
                        )}
                        {patient.email && (
                          <span className="flex items-center gap-1">
                            <Mail className="h-3 w-3" /> {patient.email}
                          </span>
                        )}
                        {!patient.phone && !patient.email && (
                          <span className="text-muted-foreground text-xs">No contact info</span>
                        )}
                      </div>
                    </TableCell>
                    <TableCell>
                      {patient.Age ? `${patient.Age} / ${patient.Gender?.charAt(0)}` : patient.Gender}
                    </TableCell>
                    <TableCell className="text-sm">
                      {patient.Date_of_birth ? formatDate(patient.Date_of_birth) : "N/A"}
                    </TableCell>
                    <TableCell className="text-sm">
                      {patient.registration_date ? formatDate(patient.registration_date) : "N/A"}
                    </TableCell>
                    <TableCell>
                      <Badge variant="outline" className={`
                        ${patient.diagnosis === 'Definitive' ? 'bg-red-100 text-red-700 border-red-200 dark:bg-red-900/20 dark:text-red-400' : 
                          patient.diagnosis === 'Probable' ? 'bg-orange-100 text-orange-700 border-orange-200 dark:bg-orange-900/20 dark:text-orange-400' :
                          patient.diagnosis === 'Possible' ? 'bg-yellow-100 text-yellow-700 border-yellow-200 dark:bg-yellow-900/20 dark:text-yellow-400' :
                          patient.diagnosis === 'Negative' ? 'bg-green-100 text-green-700 border-green-200 dark:bg-green-900/20 dark:text-green-400' :
                          'bg-slate-100 text-slate-700 border-slate-200 dark:bg-slate-800 dark:text-slate-400'}
                      `}>
                        {patient.diagnosis || 'Pending'}
                      </Badge>
                    </TableCell>
                    <TableCell className="text-right">
                      <div className="flex justify-end gap-2">
                        <Button variant="ghost" size="icon" onClick={() => handleOpenEdit(patient)}>
                          <Edit className="h-4 w-4 text-blue-500" />
                        </Button>
                        <Button variant="ghost" size="icon" onClick={() => handleDelete(patient.Patient_id)}>
                          <Trash2 className="h-4 w-4 text-red-500" />
                        </Button>
                      </div>
                    </TableCell>
                  </TableRow>
                ))
              )}
            </TableBody>
          </Table>
        </div>
      </div>
    </DashboardLayout>
  );
}
