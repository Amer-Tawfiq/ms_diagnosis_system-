import { useEffect } from "react";
import { useLocation } from "wouter";
import { AuthService } from "@/services/api";

interface ProtectedRouteProps {
  component: React.ComponentType<any>;
  [key: string]: any;
}

export default function ProtectedRoute({ component: Component, ...rest }: ProtectedRouteProps) {
  const [location, setLocation] = useLocation();
  const isAuthenticated = AuthService.isAuthenticated();

  useEffect(() => {
    if (!isAuthenticated) {
      setLocation("/login");
    }
  }, [isAuthenticated, setLocation]);

  if (!isAuthenticated) {
    return null;
  }

  // Return the component directly without wrapping it in a layout
  // The individual pages will wrap themselves in DashboardLayout, creating the nested effect
  return <Component {...rest} />;
}
