import { useEffect, useState } from "react";
import { motion } from "framer-motion";
import { Button } from "@/components/ui/button";
import { Plus, ArrowUpRight, TrendingUp, Wallet, Vote, DollarSign } from "lucide-react";
import { LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer } from "recharts";
import { WithdrawalModal } from "./WithdrawalModal";
import { api, formatGhs, getOrganizerToken } from "@/lib/api";
import { toast } from "sonner";

interface DashboardOverviewProps {
  onCreateEvent: () => void;
}

export const DashboardOverview = ({ onCreateEvent }: DashboardOverviewProps) => {
  const [showWithdrawalModal, setShowWithdrawalModal] = useState(false);
  const [data, setData] = useState<any>(null);

  useEffect(() => {
    api<{ data: any }>("/api/organizer/dashboard", { token: getOrganizerToken() })
      .then((response) => setData(response.data))
      .catch((error) => toast.error(error instanceof Error ? error.message : "Unable to load dashboard"));
  }, []);

  const stats = data
    ? [
        { label: "Live event votes", value: data.stats.total_votes.toLocaleString(), icon: Vote, change: "+0%" },
        { label: "Live gross received", value: formatGhs(data.stats.total_received), icon: DollarSign, change: "+0%" },
        { label: "Live net (after 10% fee)", value: formatGhs(data.stats.net_amount), icon: TrendingUp, change: "+0%" },
        { label: "Wallet balance", value: formatGhs(data.stats.wallet_balance), icon: Wallet, change: "+0%" },
      ]
    : [];
  const chartData = data?.chart || [];
  const topPerformers = data?.topPerformers || [];
  const recentActivities = data?.recentActivities || [];

  if (!data) {
    return <div className="text-sm text-muted-foreground">Loading dashboard...</div>;
  }

  return (
    <div className="space-y-6">
      <p className="text-sm text-muted-foreground">
        Vote totals, revenue, and chart reflect your <strong>current live program</strong> only. Wallet balance is your full
        withdrawable balance across all activity.
      </p>

      {/* Stats Grid */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {stats.map((stat, index) => (
          <motion.div
            key={stat.label}
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.3, delay: index * 0.05 }}
            className="bg-card border border-border rounded-xl p-5"
          >
            <div className="flex items-start justify-between">
              <div>
                <p className="text-sm text-muted-foreground">{stat.label}</p>
                <p className="text-2xl font-bold text-foreground mt-1">{stat.value}</p>
              </div>
              <div className="w-10 h-10 rounded-lg bg-muted flex items-center justify-center">
                <stat.icon className="w-5 h-5 text-foreground" />
              </div>
            </div>
            <p className="text-xs text-success mt-2 flex items-center gap-1">
              <ArrowUpRight className="w-3 h-3" />
              {stat.change} from last week
            </p>
          </motion.div>
        ))}
      </div>

      {/* Actions */}
      <div className="flex flex-wrap gap-3">
        <Button onClick={onCreateEvent}>
          <Plus className="w-4 h-4 mr-2" />
          Create Event
        </Button>
        <Button variant="outline" onClick={() => setShowWithdrawalModal(true)}>
          <Wallet className="w-4 h-4 mr-2" />
          Request Withdrawal
        </Button>
      </div>

      {/* Chart */}
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.4, delay: 0.2 }}
        className="bg-card border border-border rounded-xl p-6"
      >
        <h3 className="text-lg font-semibold text-foreground mb-4">Live votes (last 7 days)</h3>
        <div className="h-[300px]">
          <ResponsiveContainer width="100%" height="100%">
            <LineChart data={chartData}>
              <CartesianGrid strokeDasharray="3 3" stroke="hsl(var(--border))" />
              <XAxis dataKey="day" stroke="hsl(var(--muted-foreground))" fontSize={12} />
              <YAxis stroke="hsl(var(--muted-foreground))" fontSize={12} />
              <Tooltip
                contentStyle={{
                  backgroundColor: "hsl(var(--card))",
                  border: "1px solid hsl(var(--border))",
                  borderRadius: "8px",
                }}
              />
              <Line
                type="monotone"
                dataKey="votes"
                stroke="hsl(var(--foreground))"
                strokeWidth={2}
                dot={{ fill: "hsl(var(--foreground))", strokeWidth: 2, r: 4 }}
                activeDot={{ r: 6, fill: "hsl(var(--foreground))" }}
              />
            </LineChart>
          </ResponsiveContainer>
        </div>
      </motion.div>

      {/* Bottom Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Top Performers */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.4, delay: 0.3 }}
          className="bg-card border border-border rounded-xl p-6"
        >
          <h3 className="text-lg font-semibold text-foreground mb-4">Top Performers</h3>
          <div className="space-y-3">
            {topPerformers.map((performer, index) => (
              <div key={`${performer.name}-${index}`} className="flex items-center justify-between p-3 bg-muted/50 rounded-lg">
                <div className="flex items-center gap-3">
                  <span className="w-6 h-6 rounded-full bg-foreground flex items-center justify-center text-xs text-background font-bold">
                    {index + 1}
                  </span>
                  <span className="font-medium text-foreground">{performer.name}</span>
                </div>
                <span className="text-sm text-muted-foreground">{performer.votes.toLocaleString()} votes</span>
              </div>
            ))}
          </div>
        </motion.div>

        {/* Recent Activities */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.4, delay: 0.4 }}
          className="bg-card border border-border rounded-xl p-6"
        >
          <h3 className="text-lg font-semibold text-foreground mb-4">Recent Activities</h3>
          <div className="space-y-3">
            {recentActivities.map((activity, index) => (
              <div key={index} className="flex items-start gap-3 p-3 bg-muted/50 rounded-lg">
                <div className="w-2 h-2 rounded-full bg-foreground mt-2" />
                <div className="flex-1">
                  <p className="text-sm text-foreground">{activity.text}</p>
                  <p className="text-xs text-muted-foreground mt-1">{activity.time}</p>
                </div>
              </div>
            ))}
          </div>
        </motion.div>
      </div>

      {/* Withdrawal Modal */}
      <WithdrawalModal 
        open={showWithdrawalModal} 
        onOpenChange={setShowWithdrawalModal} 
      />
    </div>
  );
};
