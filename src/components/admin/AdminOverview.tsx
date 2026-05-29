import { useEffect, useState } from "react";
import { motion } from "framer-motion";
import { Users, Calendar, Vote, DollarSign } from "lucide-react";
import { api, formatGhs, getAdminToken } from "@/lib/api";
import { toast } from "sonner";

export const AdminOverview = () => {
  const [data, setData] = useState<any>(null);

  useEffect(() => {
    api<{ data: any }>("/api/admin/dashboard", { token: getAdminToken() })
      .then((response) => setData(response.data))
      .catch((error) => toast.error(error instanceof Error ? error.message : "Unable to load admin dashboard"));
  }, []);

  const stats = data ? [
    { label: "Total Creators", value: data.stats.total_creators.toLocaleString(), icon: Users },
    { label: "Total Events", value: data.stats.total_events.toLocaleString(), icon: Calendar },
    { label: "Total Votes", value: data.stats.total_votes.toLocaleString(), icon: Vote },
    { label: "Total Revenue", value: formatGhs(data.stats.total_revenue), icon: DollarSign },
  ] : [];
  const recentActivity = data?.recentActivity || [];

  return (
    <div className="space-y-6">
      <h2 className="text-2xl font-bold text-foreground">Overview</h2>
      {!data && <p className="text-sm text-muted-foreground">Loading admin dashboard...</p>}

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
        {stats.map((stat, index) => {
          const Icon = stat.icon;
          return (
            <motion.div
              key={stat.label}
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.3, delay: index * 0.05 }}
              className="bg-card border border-border rounded-xl p-5"
            >
              <div className="flex items-center justify-between mb-3">
                <span className="text-sm text-muted-foreground">{stat.label}</span>
                <div className="w-10 h-10 rounded-lg bg-muted flex items-center justify-center">
                  <Icon className="w-5 h-5 text-foreground" />
                </div>
              </div>
              <p className="text-2xl font-bold text-foreground">{stat.value}</p>
            </motion.div>
          );
        })}
      </div>

      <div className="bg-card border border-border rounded-xl p-6">
        <h3 className="font-semibold text-foreground mb-4">Recent Activity</h3>
        <div className="space-y-4">
          {recentActivity.map((activity: any, index: number) => (
            <motion.div
              key={activity.id}
              initial={{ opacity: 0, x: -10 }}
              animate={{ opacity: 1, x: 0 }}
              transition={{ duration: 0.3, delay: index * 0.05 }}
              className="flex items-center justify-between py-3 border-b border-border last:border-0"
            >
              <div>
                <p className="font-medium text-foreground">{activity.action}</p>
                <p className="text-sm text-muted-foreground">{activity.details}</p>
              </div>
              <span className="text-xs text-muted-foreground">{activity.time}</span>
            </motion.div>
          ))}
        </div>
      </div>
    </div>
  );
};
