import { createFileRoute, Navigate, Outlet } from "@tanstack/react-router";
import { useAuth } from "@/lib/auth";
import { Loader2, ShieldAlert } from "lucide-react";

export const Route = createFileRoute("/_authenticated/admin")({
  component: AdminLayout,
});

function AdminLayout() {
  const { role, loading } = useAuth();
  if (loading) return <Loader2 className="size-5 animate-spin text-muted-foreground" />;
  if (role !== "admin") {
    return (
      <div className="max-w-md mx-auto mt-12 text-center space-y-3">
        <ShieldAlert className="size-10 mx-auto text-warning" />
        <h2 className="text-lg font-semibold">เฉพาะผู้ดูแลระบบ</h2>
        <p className="text-sm text-muted-foreground">
          บัญชีของคุณยังไม่มีสิทธิ์ admin หากต้องการสิทธิ์ ผู้ดูแลต้องเพิ่มบัญชีของคุณในตาราง
          user_roles
        </p>
        <Navigate to="/me" />
      </div>
    );
  }
  return <Outlet />;
}
