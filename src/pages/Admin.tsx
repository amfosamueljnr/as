import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { AdminSidebar } from "@/components/admin/AdminSidebar";
import { AdminOverview } from "@/components/admin/AdminOverview";
import { CreatorsTab } from "@/components/admin/CreatorsTab";
import { AdminEventsTab } from "@/components/admin/AdminEventsTab";
import { WithdrawalsTab } from "@/components/admin/WithdrawalsTab";
import { PlatformSettingsTab } from "@/components/admin/PlatformSettingsTab";
import { api, getAdminToken, setAdminToken } from "@/lib/api";
import { toast } from "sonner";

const Admin = () => {
  const [activeTab, setActiveTab] = useState("overview");
  const [token, setToken] = useState(getAdminToken());
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [isLoading, setIsLoading] = useState(false);

  const handleLogin = async (event: React.FormEvent) => {
    event.preventDefault();
    setIsLoading(true);
    try {
      const response = await api<{ token: string }>("/api/admin/login", {
        method: "POST",
        body: JSON.stringify({ email, password }),
      });
      setAdminToken(response.token);
      setToken(response.token);
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Admin login failed");
    } finally {
      setIsLoading(false);
    }
  };

  const renderContent = () => {
    switch (activeTab) {
      case "overview":
        return <AdminOverview />;
      case "creators":
        return <CreatorsTab />;
      case "events":
        return <AdminEventsTab />;
      case "withdrawals":
        return <WithdrawalsTab />;
      case "settings":
        return <PlatformSettingsTab />;
      default:
        return <AdminOverview />;
    }
  };

  if (!token) {
    return (
      <div className="min-h-screen bg-muted/30 flex items-center justify-center p-4">
        <form onSubmit={handleLogin} className="w-full max-w-sm bg-card border border-border rounded-xl p-6 shadow-sm space-y-5">
          <div>
            <h1 className="text-2xl font-bold text-foreground">Admin Login</h1>
            <p className="text-sm text-muted-foreground mt-1">Sign in with the super admin account configured on the API server.</p>
          </div>
          <div>
            <Label htmlFor="admin-email">Email</Label>
            <Input id="admin-email" type="email" value={email} onChange={(e) => setEmail(e.target.value)} className="mt-1.5" />
          </div>
          <div>
            <Label htmlFor="admin-password">Password</Label>
            <Input id="admin-password" type="password" value={password} onChange={(e) => setPassword(e.target.value)} className="mt-1.5" autoComplete="current-password" />
          </div>
          <Button type="submit" className="w-full" disabled={isLoading}>
            {isLoading ? "Signing in..." : "Sign In"}
          </Button>
        </form>
      </div>
    );
  }

  return (
    <div className="flex min-h-screen bg-background">
      <AdminSidebar activeTab={activeTab} setActiveTab={setActiveTab} />
      <main className="flex-1 p-8 overflow-auto">
        {renderContent()}
      </main>
    </div>
  );
};

export default Admin;
