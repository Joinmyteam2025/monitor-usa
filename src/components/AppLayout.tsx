import { useMutation } from "convex/react";
import { useEffect } from "react";
import { useNoIndex } from "@/seo/PageMeta";
import { Outlet } from "react-router-dom";
import { api } from "../../convex/_generated/api";
import { AppSidebar } from "./AppSidebar";
import { Header } from "./Header";
import { SidebarInset, SidebarProvider } from "./ui/sidebar";

export function AppLayout() {
  useNoIndex();
  const ensureAccess = useMutation(api.users.ensureAccess);
  useEffect(() => {
    void ensureAccess().catch(() => {
      // Role sync retries on the next visit. Sign-in still works.
    });
  }, [ensureAccess]);

  return (
    <SidebarProvider>
      <AppSidebar />
      <SidebarInset>
        <Header />
        <main className="flex-1 p-4 lg:p-6">
          <Outlet />
        </main>
      </SidebarInset>
    </SidebarProvider>
  );
}
