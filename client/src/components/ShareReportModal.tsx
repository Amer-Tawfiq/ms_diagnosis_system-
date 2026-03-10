import { useState, useEffect } from 'react';
import { DoctorService, ReportService } from '@/services/api';
import { Button } from '@/components/ui/button';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
  DialogFooter,
} from '@/components/ui/dialog';
import { Loader2, Send, User, ShieldCheck } from 'lucide-react';
import { toast } from 'sonner';

interface ShareReportModalProps {
  isOpen: boolean;
  onClose: () => void;
  reportId: number;
}

export default function ShareReportModal({ isOpen, onClose, reportId }: ShareReportModalProps) {
  const [doctors, setDoctors] = useState<any[]>([]);
  const [selectedDoctorId, setSelectedDoctorId] = useState<number | null>(null);
  const [loading, setLoading] = useState(true);
  const [sharing, setSharing] = useState(false);

  // جلب قائمة الأطباء عند فتح النافذة
  useEffect(() => {
    if (isOpen) {
      setSelectedDoctorId(null);
      setLoading(true);
      DoctorService.getAll()
        .then(data => {
          // التأكد من أن البيانات مصفوفة وفلترتها حسب الدور (Role)
          if (Array.isArray(data)) {
            const onlyDoctors = data.filter((u: any) => 
              u.role?.toLowerCase() === 'doctor'
            );
            setDoctors(onlyDoctors);
          } else {
            console.error("Data received is not an array:", data);
          }
        })
        .catch(err => {
          console.error("Failed to load doctors:", err);
          toast.error("Error loading doctors list");
        })
        .finally(() => setLoading(false));
    }
  }, [isOpen]);

  const handleShare = async () => {
  if (!selectedDoctorId) {
    toast.warning("Please select a doctor first");
    return;
  }

  setSharing(true);
  try {
    // تأكد أن selectedDoctorId هو رقم المعرف id من جدول users
    await ReportService.shareWithDoctor(reportId, selectedDoctorId);
    toast.success("Report shared successfully!");
    onClose();
  } catch (error: any) {
    console.error("Share failed:", error.message);
    toast.error(error.message); // سيعرض الآن رسالة نصية ولن ينهار التطبيق
  } finally {
    setSharing(false);
  }
};

  return (
    <Dialog open={isOpen} onOpenChange={onClose}>
      <DialogContent className="sm:max-w-[425px]">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <Send className="h-5 w-5" />
            Share Report
          </DialogTitle>
          <DialogDescription>
            Select a doctor to grant them access to this report.
          </DialogDescription>
        </DialogHeader>

        <div className="py-4">
          {loading ? (
            <div className="flex flex-col items-center justify-center p-8 space-y-2">
              <Loader2 className="h-8 w-8 animate-spin text-primary" />
              <p className="text-sm text-muted-foreground">Loading doctors...</p>
            </div>
          ) : doctors.length === 0 ? (
            <div className="text-center py-8 text-muted-foreground border rounded-lg border-dashed">
              No doctors found in the system.
            </div>
          ) : (
            <div className="space-y-2 max-h-64 overflow-y-auto pr-2 custom-scrollbar">
              {doctors.map((doc) => {
                // استخراج الـ ID بناءً على هيكلية جدول users (العمود id)
                const docId = doc.id;
                const isSelected = selectedDoctorId === docId;

                return (
                  <div
                    key={docId}
                    onClick={() => {
                      console.log("Selected Doctor ID:", docId);
                      setSelectedDoctorId(docId);
                    }}
                    className={`p-3 border rounded-lg cursor-pointer transition-all flex items-center justify-between ${
                      isSelected 
                        ? 'bg-primary/10 border-primary ring-1 ring-primary' 
                        : 'hover:bg-muted border-border'
                    }`}
                  >
                    <div className="flex items-center gap-3">
                      <div className={`p-2 rounded-full ${isSelected ? 'bg-primary text-white' : 'bg-secondary'}`}>
                        <User className="h-4 w-4" />
                      </div>
                      <div>
                        <p className="font-medium text-sm">
                          {doc.full_name || doc.username}
                        </p>
                        <p className="text-xs text-muted-foreground">@{doc.username}</p>
                      </div>
                    </div>
                    {isSelected && <ShieldCheck className="h-5 w-5 text-primary" />}
                  </div>
                );
              })}
            </div>
          )}
        </div>

        <DialogFooter className="gap-2 sm:gap-0">
          <Button variant="ghost" onClick={onClose} disabled={sharing}>
            Cancel
          </Button>
          <Button 
            onClick={handleShare} 
            disabled={selectedDoctorId === null || sharing || loading}
            className="min-w-[120px]"
          >
            {sharing ? (
              <>
                <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                Sharing...
              </>
            ) : (
              <>
                <Send className="mr-2 h-4 w-4" />
                Confirm Sharing
              </>
            )}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}