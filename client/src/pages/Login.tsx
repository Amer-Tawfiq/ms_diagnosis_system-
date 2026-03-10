import { useState } from "react";
import { useLocation, Link } from "wouter";
import { useTranslation } from "react-i18next";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Brain, Lock, User, ArrowRight } from "lucide-react";
import { motion } from "framer-motion";
import { AuthService } from "@/services/api";
import { toast } from "sonner";
import { LanguageToggle } from "@/components/LanguageToggle";
import { ThemeToggle } from "@/components/ThemeToggle";

export default function Login() {
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [isLoading, setIsLoading] = useState(false);
  const [, setLocation] = useLocation();
  const { t, i18n } = useTranslation();
  const isRTL = i18n.language === 'ar';
  let tring = 0;
  const handleLogin = async (e: React.FormEvent) => {
    if (tring > 3) return;
    tring++;
    e.preventDefault();

    if (!username || !password) {
      toast.error(t('login_page.required_fields'));
      return;
    }

    setIsLoading(true);

    try {
      const loginData = await AuthService.login(username, password);
      if (loginData && loginData.access_token) {
        // *** حفظ التوكن بالاسم الصحيح ***
        localStorage.setItem('accessToken', loginData.access_token);
        
        // (اختياري ولكن موصى به) حفظ بيانات المستخدم للوصول السريع
        if (loginData.user) {
          localStorage.setItem('user', JSON.stringify(loginData.user));
        }

      toast.success(t('login_page.success'));
      setLocation("/dashboard");
      }else{
        throw new Error("Login response did not include an access token.");
      }

    } catch (error) {
      toast.error(t('login_page.invalid_credentials'));
      console.error(error);
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="min-h-screen w-full flex items-center justify-center bg-[url('/images/hero-medical.jpg')] bg-cover bg-center relative overflow-hidden">
      {/* Overlay */}
      <div className="absolute inset-0 bg-background/40 backdrop-blur-sm dark:bg-background/60" />

      {/* Language/Theme Toggles */}
      <div className="absolute top-4 right-4 z-50 flex gap-2">
        <LanguageToggle />
        <ThemeToggle />
      </div>

      {/* Animated Background Elements */}
      <div className="absolute inset-0 overflow-hidden pointer-events-none">
        <motion.div
          animate={{
            scale: [1, 1.2, 1],
            opacity: [0.3, 0.5, 0.3],
          }}
          transition={{ duration: 8, repeat: Infinity }}
          className="absolute -top-20 -left-20 w-96 h-96 bg-primary/30 rounded-full blur-3xl"
        />
        <motion.div
          animate={{
            scale: [1, 1.1, 1],
            opacity: [0.2, 0.4, 0.2],
          }}
          transition={{ duration: 10, repeat: Infinity, delay: 1 }}
          className="absolute -bottom-20 -right-20 w-96 h-96 bg-secondary/30 rounded-full blur-3xl"
        />
      </div>

      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.5 }}
        className="relative z-10 w-full max-w-md p-8 mx-4"
      >
        <div className="glass rounded-3xl p-8 shadow-2xl border border-white/20 dark:border-white/10">
          <div className="flex flex-col items-center mb-8">
            <div className="w-16 h-16 bg-primary/10 rounded-2xl flex items-center justify-center mb-4 backdrop-blur-md border border-primary/20">
              <Brain className="w-10 h-10 text-primary" />
            </div>
            <h1 className="text-3xl font-bold text-foreground tracking-tight">{t('app_name')}</h1>
            <p className="text-muted-foreground mt-2 text-center">
              {t('app_subtitle')}
            </p>
          </div>

          <form onSubmit={handleLogin} className="space-y-6">
            <div className="space-y-2">
              <Label htmlFor="username">{t('login_page.username')}</Label>
              <div className="relative">
                <User className={`absolute ${isRTL ? 'right-3' : 'left-3'} top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground`} />
                <Input
                  id="username"
                  placeholder="admin"
                  className={`${isRTL ? 'pr-10' : 'pl-10'} bg-background/50 border-white/20 focus:bg-background`}
                  value={username}
                  onChange={(e) => setUsername(e.target.value)}
                  required
                  disabled={isLoading}
                />
              </div>
            </div>

            <div className="space-y-2">
              <Label htmlFor="password">{t('login_page.password')}</Label>
              <div className="relative">
                <Lock className={`absolute ${isRTL ? 'right-3' : 'left-3'} top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground`} />
                <Input
                  id="password"
                  type="password"
                  placeholder="••••••••"
                  className={`${isRTL ? 'pr-10' : 'pl-10'} bg-background/50 border-white/20 focus:bg-background`}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  required
                  disabled={isLoading}
                />
              </div>
            </div>

            <Button
              type="submit"
              className="w-full h-12 text-lg font-medium shadow-lg shadow-primary/25 hover:shadow-primary/40 transition-all"
              disabled={isLoading}
            >
              {isLoading ? (
                <div className="flex items-center gap-2">
                  <div className="h-4 w-4 border-2 border-white border-t-transparent rounded-full animate-spin" />
                  <span>{t('login_page.signing_in')}</span>
                </div>
              ) : (
                <div className="flex items-center gap-2">
                  <span>{t('login_page.sign_in')}</span>
                  <ArrowRight className={`h-4 w-4 ${isRTL ? 'rotate-180' : ''}`} />
                </div>
              )}
            </Button>
          </form>

          <div className="mt-6 text-center space-y-4">
            <Link href="/forgot-password">
              <a className="text-sm text-primary hover:underline block">
                {t('login_page.forgot_password')}
              </a>
            </Link>
            <p className="text-sm text-muted-foreground">
              {t('login_page.default_admin')}: <span className="font-mono font-bold">admin / admin123</span>
            </p>
          </div>
        </div>

        <p className="text-center text-white/60 text-xs mt-8">
          {t('copyright')}
        </p>
      </motion.div>
    </div>
  );
}
