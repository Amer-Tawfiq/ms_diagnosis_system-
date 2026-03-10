import { useState, useEffect } from "react";
import DashboardLayout from "@/components/DashboardLayout";
import { useTranslation } from "react-i18next";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Card,
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Settings as SettingsIcon, User, Bell, Shield, Monitor, Loader2, Eye, EyeOff } from "lucide-react";
import { useTheme } from "@/contexts/ThemeContext";
import { toast } from "sonner";

// --- واجهة لبيانات المستخدم من قاعدة البيانات ---
interface UserProfile {
  id: number;
  username: string;
  full_name: string;
  email: string | null;
  phone: string | null;
  role: 'Admin' | 'Doctor' | 'Radiologist';
}

// --- خدمات API حقيقية للاتصال بالواجهة الخلفية ---
const ApiService = {
  getMe: async (token: string): Promise<UserProfile> => {
    const response = await fetch('http://localhost:5000/users/me', {
      headers: { 'Authorization': `Bearer ${token}` }
    } );
    if (!response.ok) throw new Error('Failed to fetch user data');
    const data = await response.json();
    // تأكد من أن الواجهة الخلفية تُرجع البيانات مباشرة أو داخل مفتاح
    return data.user || data; 
  },
  updateMe: async (token: string, data: Partial<UserProfile>) => {
    const response = await fetch('http://localhost:5000/users/me', {
      method: 'PUT',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${token}`
      },
      body: JSON.stringify(data )
    });
    if (!response.ok) {
        const errorData = await response.json();
        throw new Error(errorData.detail || 'Failed to update profile');
    }
    return response.json();
  },
  changePassword: async (token: string, passwords: any) => {
    const response = await fetch('http://localhost:5000/users/me/change-password', { // افترض أن هذا هو الرابط الصحيح
        method: 'POST',
        headers: {
            'Content-Type': 'application/json',
            'Authorization': `Bearer ${token}`
        },
        body: JSON.stringify(passwords )
    });
    if (!response.ok) {
        const errorData = await response.json();
        throw new Error(errorData.detail || 'Failed to change password');
    }
    return response.json();
  }
};

export default function Settings() {
  const { t, i18n } = useTranslation();
  const { theme, setTheme } = useTheme();

  const [profile, setProfile] = useState<Partial<UserProfile>>({});
  const [passwordData, setPasswordData] = useState({ currentPassword: "", newPassword: "", confirmPassword: "" });
  const [showCurrentPassword, setShowCurrentPassword] = useState(false);
  const [showNewPassword, setShowNewPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);

  const [isLoading, setIsLoading] = useState(true);
  const [isSavingProfile, setIsSavingProfile] = useState(false);
  const [isSavingPassword, setIsSavingPassword] = useState(false);

  useEffect(() => {
    const fetchUserData = async () => {
      const token = localStorage.getItem('accessToken');
      if (!token) {
        toast.error("Authentication error. Please log in again.");
        setIsLoading(false);
        return;
      }

      try {
        const userData = await ApiService.getMe(token);
        setProfile(userData);
      } catch (error) {
        toast.error("Failed to load your profile data.");
        console.error(error);
      } finally {
        setIsLoading(false);
      }
    };
    fetchUserData();
  }, []);

  const handleProfileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const { id, value } = e.target;
    setProfile((prev) => ({ ...prev, [id]: value }));
  };

  const handlePasswordChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const { id, value } = e.target;
    setPasswordData((prev) => ({ ...prev, [id]: value }));
  };

  const handleProfileSave = async () => {
    const token = localStorage.getItem('accessToken');
    if (!token) {
        toast.error("Authentication error.");
        return;
    }

    setIsSavingProfile(true);
    try {
      await ApiService.updateMe(token, {
        full_name: profile.full_name,
        username: profile.username,
        email: profile.email,
        phone: profile.phone,
      });
      toast.success("Profile updated successfully!");
    } catch (error) {
      toast.error((error as Error).message || "An error occurred while saving.");
    } finally {
      setIsSavingProfile(false);
    }
  };

  const handlePasswordUpdate = async () => {
    if (passwordData.newPassword !== passwordData.confirmPassword) {
      toast.error("New passwords do not match.");
      return;
    }
    if (passwordData.newPassword.length < 8) {
      toast.error("New password must be at least 8 characters long.");
      return;
    }

    const token = localStorage.getItem('accessToken');
    if (!token) {
        toast.error("Authentication error.");
        return;
    }

    setIsSavingPassword(true);
    try {
      await ApiService.changePassword(token, passwordData);
      toast.success("Password updated successfully!");
      setPasswordData({ currentPassword: "", newPassword: "", confirmPassword: "" });
    } catch (error) {
      toast.error((error as Error).message || "An error occurred while updating password.");
    } finally {
      setIsSavingPassword(false);
    }
  };

  const changeLanguage = (lng: string) => {
    i18n.changeLanguage(lng);
  };

  if (isLoading) {
    return (
      <DashboardLayout>
        <div className="flex justify-center items-center h-64">
          <Loader2 className="h-8 w-8 animate-spin text-primary" />
        </div>
      </DashboardLayout>
    );
  }

  return (
    <DashboardLayout>
      <div className="space-y-6 max-w-4xl mx-auto">
        <div>
          <h1 className="text-2xl font-bold tracking-tight uppercase flex items-center gap-2">
            <SettingsIcon className="h-6 w-6 text-primary" />
            {t("settings")}
          </h1>
          <p className="text-muted-foreground">
            Manage your account settings and system preferences.
          </p>
        </div>

        <Tabs defaultValue="general" className="space-y-4">
          <TabsList>
            <TabsTrigger value="general" className="gap-2"><User className="h-4 w-4" /> General</TabsTrigger>
            <TabsTrigger value="appearance" className="gap-2"><Monitor className="h-4 w-4" /> Appearance</TabsTrigger>
            <TabsTrigger value="security" className="gap-2"><Shield className="h-4 w-4" /> Security</TabsTrigger>
          </TabsList>

          {/* General Settings */}
          <TabsContent value="general">
            <Card>
              <CardHeader>
                <CardTitle>Profile Information</CardTitle>
                <CardDescription>Update your personal details and contact info.</CardDescription>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="grid grid-cols-2 gap-4">
                  <div className="space-y-2">
                    <Label htmlFor="full_name">Full Name</Label>
                    <Input id="full_name" value={profile.full_name || ''} onChange={handleProfileChange} />
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="username">Username</Label>
                    <Input id="username" value={profile.username || ''} onChange={handleProfileChange} />
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="email">Email</Label>
                    <Input id="email" type="email" value={profile.email || ''} onChange={handleProfileChange} />
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="phone">Phone</Label>
                    <Input id="phone" value={profile.phone || ''} onChange={handleProfileChange} />
                  </div>
                   <div className="space-y-2">
                    <Label htmlFor="role">Role</Label>
                    <Input id="role" value={profile.role || ''} disabled />
                  </div>
                </div>
              </CardContent>
              <CardFooter>
                <Button onClick={handleProfileSave} disabled={isSavingProfile}>
                  {isSavingProfile ? (
                    <><Loader2 className="mr-2 h-4 w-4 animate-spin" />Saving...</>
                  ) : (
                    "Save Changes"
                  )}
                </Button>
              </CardFooter>
            </Card>
          </TabsContent>

          {/* Appearance Settings */}
 <TabsContent value="appearance">
            <Card>
              <CardHeader>
                <CardTitle>System Appearance</CardTitle>
                <CardDescription>Customize how the system looks and feels.</CardDescription>
              </CardHeader>
              <CardContent className="space-y-6">
                <div className="flex items-center justify-between">
                  <div className="space-y-0.5">
                    <Label className="text-base">Theme Mode</Label>
                    <p className="text-sm text-muted-foreground">Select between light and dark mode.</p>
                  </div>
                  <div className="flex items-center gap-2 bg-muted p-1 rounded-lg">
                    <Button variant={theme === 'light' ? 'default' : 'ghost'} size="sm" onClick={() => setTheme('light')} className="h-8">Light</Button>
                    <Button variant={theme === 'dark' ? 'default' : 'ghost'} size="sm" onClick={() => setTheme('dark')} className="h-8">Dark</Button>
                  </div>
                </div>
                <div className="flex items-center justify-between">
                  <div className="space-y-0.5">
                    <Label className="text-base">Language</Label>
                    <p className="text-sm text-muted-foreground">Choose your preferred language.</p>
                  </div>
                  <div className="flex items-center gap-2 bg-muted p-1 rounded-lg">
                    <Button variant={i18n.language === 'en' ? 'default' : 'ghost'} size="sm" onClick={() => changeLanguage('en')} className="h-8">English</Button>
                    <Button variant={i18n.language === 'ar' ? 'default' : 'ghost'} size="sm" onClick={() => changeLanguage('ar')} className="h-8">العربية</Button>
                  </div>
                </div>
              </CardContent>
            </Card>
          </TabsContent>


          {/* Security Settings */}
          <TabsContent value="security">
            <Card>
              <CardHeader>
                <CardTitle>Security & Privacy</CardTitle>
                <CardDescription>Manage your password and session security.</CardDescription>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="space-y-2">
                  <Label htmlFor="currentPassword">Current Password</Label>
                  <div className="relative">
                    <Input id="currentPassword" type={showCurrentPassword ? "text" : "password"} value={passwordData.currentPassword} onChange={handlePasswordChange} className="pr-10" />
                    <button type="button" onClick={() => setShowCurrentPassword(!showCurrentPassword)} className="absolute inset-y-0 right-0 flex items-center px-3 text-muted-foreground">
                      {showCurrentPassword ? <EyeOff className="h-5 w-5" /> : <Eye className="h-5 w-5" />}
                    </button>
                  </div>
                </div>
                <div className="space-y-2">
                  <Label htmlFor="newPassword">New Password</Label>
                  <div className="relative">
                    <Input id="newPassword" type={showNewPassword ? "text" : "password"} value={passwordData.newPassword} onChange={handlePasswordChange} className="pr-10" />
                    <button type="button" onClick={() => setShowNewPassword(!showNewPassword)} className="absolute inset-y-0 right-0 flex items-center px-3 text-muted-foreground">
                      {showNewPassword ? <EyeOff className="h-5 w-5" /> : <Eye className="h-5 w-5" />}
                    </button>
                  </div>
                </div>
                <div className="space-y-2">
                  <Label htmlFor="confirmPassword">Confirm New Password</Label>
                  <div className="relative">
                    <Input id="confirmPassword" type={showConfirmPassword ? "text" : "password"} value={passwordData.confirmPassword} onChange={handlePasswordChange} className="pr-10" />
                    <button type="button" onClick={() => setShowConfirmPassword(!showConfirmPassword)} className="absolute inset-y-0 right-0 flex items-center px-3 text-muted-foreground">
                      {showConfirmPassword ? <EyeOff className="h-5 w-5" /> : <Eye className="h-5 w-5" />}
                    </button>
                  </div>
                </div>
              </CardContent>
              <CardFooter>
                <Button onClick={handlePasswordUpdate} disabled={isSavingPassword}>
                  {isSavingPassword ? (
                    <><Loader2 className="mr-2 h-4 w-4 animate-spin" />Updating...</>
                  ) : (
                    "Update Password"
                  )}
                </Button>
              </CardFooter>
            </Card>
          </TabsContent>
        </Tabs>
      </div>
    </DashboardLayout>
  );
}
