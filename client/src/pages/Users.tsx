import DashboardLayout from "@/components/DashboardLayout";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Plus, Trash2, UserPlus, Shield, User as UserIcon } from "lucide-react";
import { useState, useEffect } from "react";
import { User, AuthService } from "@/services/api";
import { toast } from "sonner";
import { useLocation } from "wouter";
import { useTranslation } from "react-i18next";

export default function Users() {
  const [users, setUsers] = useState<User[]>([]);
  const [loading, setLoading] = useState(true);
  const [isAddDialogOpen, setIsAddDialogOpen] = useState(false);
  // Add password field to local state since it's not in User type
  const [newUser, setNewUser] = useState<Partial<User> & { password?: string }>({ role: 'doctor' });
  const [_, setLocation] = useLocation();
  const { t, i18n } = useTranslation();
  const isRTL = i18n.language === 'ar';

  useEffect(() => {
    const currentUser = AuthService.getCurrentUser();
    if (currentUser?.role?.toLowerCase() !== 'admin') {
      toast.error("Access Denied: Admins only");
      setLocation("/dashboard");
      return;
    }
    loadUsers();
  }, []);

  const loadUsers = async () => {
    try {
      const data = await AuthService.getUsers();
      setUsers(data);
    } catch (error) {
      toast.error("Failed to load users");
    } finally {
      setLoading(false);
    }
  };

  const handleAddUser = async () => {
    if (!newUser.username || !newUser.password || !newUser.full_name) {
      toast.error("Please fill in all fields");
      return;
    }

    try {
      await AuthService.addUser(newUser as User);
      toast.success("User created successfully");
      setIsAddDialogOpen(false);
      setNewUser({ role: 'doctor' });
      loadUsers();
    } catch (error) {
      toast.error("Failed to create user");
    }
  };

  const handleDeleteUser = async (id: number) => {
    if (confirm(t('users_page.delete_confirm'))) {
      try {
        await AuthService.deleteUser(id);
        toast.success("User deleted successfully");
        loadUsers();
      } catch (error) {
        toast.error("Failed to delete user");
      }
    }
  };

  return (
    <DashboardLayout>
      <div className="space-y-6">
        <div className="flex justify-between items-center border-b border-border pb-4">
          <div>
            <h1 className="text-2xl font-bold tracking-tight text-foreground uppercase">{t('users_page.title')}</h1>
            <p className="text-sm text-muted-foreground">{t('users_page.subtitle')}</p>
          </div>
          <Dialog open={isAddDialogOpen} onOpenChange={setIsAddDialogOpen}>
            <DialogTrigger asChild>
              <Button className="gap-2">
                <UserPlus className="h-4 w-4" /> {t('users_page.add_user')}
              </Button>
            </DialogTrigger>
            <DialogContent>
              <DialogHeader>
                <DialogTitle>{t('users_page.add_user')}</DialogTitle>
                <DialogDescription>
                  {t('users_page.subtitle')}
                </DialogDescription>
              </DialogHeader>
              <div className="grid gap-4 py-4">
                <div className="grid gap-2">
                  <Label htmlFor="fullname">{t('users_page.full_name')}</Label>
                  <Input
                    id="fullname"
                    placeholder={t('users_page.placeholders.fullname')}
                    value={newUser.full_name || ''}
                    onChange={(e) => setNewUser({ ...newUser, full_name: e.target.value })}
                  />
                </div>
                <div className="grid gap-2">
                  <Label htmlFor="username">{t('login_page.username')}</Label>
                  <Input
                    id="username"
                    placeholder={t('users_page.placeholders.username')}
                    value={newUser.username || ''}
                    onChange={(e) => setNewUser({ ...newUser, username: e.target.value })}
                  />
                </div>
                <div className="grid gap-2">
                  <Label htmlFor="password">{t('login_page.password')}</Label>
                  <Input
                    id="password"
                    type="password"
                    placeholder={t('users_page.placeholders.password')}
                    value={newUser.password || ''}
                    onChange={(e) => setNewUser({ ...newUser, password: e.target.value })}
                  />
                </div>
                <div className="grid gap-2">
                  <Label htmlFor="role">{t('users_page.role')}</Label>
                  <Select
                    value={newUser.role}
                    onValueChange={(value: any) => setNewUser({ ...newUser, role: value })}
                  >
                    <SelectTrigger>
                      <SelectValue placeholder={t('users_page.placeholders.select_role')} />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="doctor">{t('users_page.roles.doctor')}</SelectItem>
                      <SelectItem value="radiologist">{t('users_page.roles.radiologist')}</SelectItem>
                      <SelectItem value="admin">{t('users_page.roles.admin')}</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
              </div>
              <DialogFooter>
                <Button variant="outline" onClick={() => setIsAddDialogOpen(false)}>{t('users_page.cancel')}</Button>
                <Button onClick={handleAddUser}>{t('users_page.create_user')}</Button>
              </DialogFooter>
            </DialogContent>
          </Dialog>
        </div>

        <Card className="border border-border shadow-sm rounded-sm">
          <CardHeader className="border-b border-border py-3 px-4 bg-muted/20">
            <CardTitle className="text-sm font-bold uppercase tracking-wider">{t('users_page.system_users')}</CardTitle>
          </CardHeader>
          <CardContent className="p-0">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead className={isRTL ? "text-right" : "text-left"}>{t('users_page.full_name')}</TableHead>
                  <TableHead className={isRTL ? "text-right" : "text-left"}>{t('login_page.username')}</TableHead>
                  <TableHead className={isRTL ? "text-right" : "text-left"}>{t('users_page.role')}</TableHead>
                  <TableHead className={isRTL ? "text-left" : "text-right"}>{t('actions')}</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {loading ? (
                  <TableRow>
                    <TableCell colSpan={4} className="text-center py-8 text-muted-foreground">
                      {t('processing')}
                    </TableCell>
                  </TableRow>
                ) : users.length === 0 ? (
                  <TableRow>
                    <TableCell colSpan={4} className="text-center py-8 text-muted-foreground">
                      No users found.
                    </TableCell>
                  </TableRow>
                ) : (
                  users.map((user) => (
                    <TableRow key={user.id}>
                      <TableCell className="font-medium flex items-center gap-2">
                        <div className="h-8 w-8 rounded-full bg-primary/10 flex items-center justify-center text-primary">
                          <UserIcon className="h-4 w-4" />
                        </div>
                        {user.full_name}
                      </TableCell>
                      <TableCell className="font-mono text-xs">{user.username}</TableCell>
                      <TableCell>
                        <span className={`inline-flex items-center px-2 py-1 rounded-full text-xs font-medium ${user.role === 'admin' ? 'bg-purple-100 text-purple-700 dark:bg-purple-900/30' :
                          user.role === 'radiologist' ? 'bg-blue-100 text-blue-700 dark:bg-blue-900/30' :
                            'bg-green-100 text-green-700 dark:bg-green-900/30'
                          }`}>
                          {user.role === 'admin' && <Shield className="w-3 h-3 mr-1" />}
                          {t(`users_page.roles.${user.role}`)}
                        </span>
                      </TableCell>
                      <TableCell className={isRTL ? "text-left" : "text-right"}>
                        {user.username !== 'admin' && (
                          <Button
                            variant="ghost"
                            size="icon"
                            className="h-8 w-8 text-destructive hover:text-destructive hover:bg-destructive/10"
                            onClick={() => handleDeleteUser(user.id)}
                          >
                            <Trash2 className="h-4 w-4" />
                          </Button>
                        )}
                      </TableCell>
                    </TableRow>
                  ))
                )}
              </TableBody>
            </Table>
          </CardContent>
        </Card>
      </div>
    </DashboardLayout>
  );
}
