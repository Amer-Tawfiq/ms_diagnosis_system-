// src/pages/ForgotPassword.tsx
import { useState } from "react";
import { useLocation } from "wouter";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { toast } from "sonner";
import { Loader2, Mail, ArrowLeft } from "lucide-react";

// تعريف الخدمة للتوافق مع الخادم
const AuthService = {
    forgotPassword: async (email: string) => {
        const response = await fetch('http://localhost:5000/forgot-password', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ email } )
        });
        const data = await response.json();
        if (!response.ok) {
            throw new Error(data.detail || "Failed to process request.");
        }
        return data; // ستحتوي على { reset_token: "..." }
    }
};

export default function ForgotPassword() {
  const [email, setEmail] = useState("");
  const [isLoading, setIsLoading] = useState(false);
  const [, setLocation] = useLocation();

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!email) {
      toast.error("Please enter your email address.");
      return;
    }
    setIsLoading(true);
    try {
      const response = await AuthService.forgotPassword(email);
      
      // التحقق من وجود الرمز في الاستجابة
      if (response && response.reset_token) {
        toast.success("Email verified! Redirecting to reset page...");
        // توجيه المستخدم مباشرة إلى صفحة إعادة التعيين مع الرمز
        setLocation(`/reset-password?token=${response.reset_token}`);
      } else {
        throw new Error("Could not retrieve reset token from server.");
      }

    } catch (error) {
      toast.error((error as Error).message);
      setIsLoading(false); // أوقف التحميل فقط عند حدوث خطأ
    }
  };

  return (
    <div className="min-h-screen flex items-center justify-center bg-gray-100 dark:bg-gray-900">
      <div className="w-full max-w-md p-8 space-y-6 bg-white dark:bg-gray-800 shadow-lg rounded-lg">
        <div className="text-center">
          <h1 className="text-3xl font-bold">Forgot Password</h1>
          <p className="text-muted-foreground mt-2">Enter your email to begin the reset process.</p>
        </div>
        
        <form onSubmit={handleSubmit} className="space-y-6">
          <div className="space-y-2">
            <Label htmlFor="email">Email Address</Label>
            <div className="relative">
              <Mail className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
              <Input
                id="email"
                type="email"
                placeholder="you@example.com"
                className="pl-10"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                required
                disabled={isLoading}
              />
            </div>
          </div>
          <Button type="submit" className="w-full" disabled={isLoading}>
            {isLoading ? <Loader2 className="animate-spin" /> : "Verify Email"}
          </Button>
        </form>
        <div className="text-center">
            <a href="/login" className="text-sm text-muted-foreground hover:text-primary flex items-center justify-center gap-2">
                <ArrowLeft className="h-4 w-4" /> Back to Login
            </a>
        </div>
      </div>
      <p className="text-center text-white/60 text-xs mt-8">
          © 2026 MS-DIAG AI. Secure Medical System.
        </p>
    </div>
  );
}
