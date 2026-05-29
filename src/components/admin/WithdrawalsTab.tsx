import { useEffect, useState } from "react";
import { motion } from "framer-motion";
import { Button } from "@/components/ui/button";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Check, X } from "lucide-react";
import { cn } from "@/lib/utils";
import { toast } from "sonner";
import { api, getAdminToken } from "@/lib/api";

interface Withdrawal {
  id: string;
  creatorName: string;
  amount: string;
  network: string;
  phoneNumber: string;
  status: "pending" | "approved" | "rejected";
  requestedDate: string;
}

export const WithdrawalsTab = () => {
  const [withdrawals, setWithdrawals] = useState<Withdrawal[]>([]);

  const loadWithdrawals = async () => {
    try {
      const response = await api<{ data: Withdrawal[] }>("/api/admin/withdrawals", { token: getAdminToken() });
      setWithdrawals(response.data);
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Unable to load withdrawals");
    }
  };

  useEffect(() => {
    loadWithdrawals();
  }, []);

  const handleApprove = async (withdrawalId: string) => {
    const withdrawal = withdrawals.find(w => w.id === withdrawalId);
    await api(`/api/admin/withdrawals/${withdrawalId}`, { method: "PATCH", token: getAdminToken(), body: JSON.stringify({ status: "approved" }) });
    toast.success(`Withdrawal of ${withdrawal?.amount} for ${withdrawal?.creatorName} approved`);
    loadWithdrawals();
  };

  const handleReject = async (withdrawalId: string) => {
    const withdrawal = withdrawals.find(w => w.id === withdrawalId);
    await api(`/api/admin/withdrawals/${withdrawalId}`, { method: "PATCH", token: getAdminToken(), body: JSON.stringify({ status: "rejected" }) });
    toast.error(`Withdrawal of ${withdrawal?.amount} for ${withdrawal?.creatorName} rejected`);
    loadWithdrawals();
  };

  return (
    <div className="space-y-6">
      <h2 className="text-2xl font-bold text-foreground">Withdrawals Management</h2>

      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        className="bg-card border border-border rounded-xl overflow-hidden"
      >
        <Table>
          <TableHeader>
            <TableRow className="hover:bg-transparent">
              <TableHead>Creator Name</TableHead>
              <TableHead>Amount</TableHead>
              <TableHead>Network</TableHead>
              <TableHead>Phone Number</TableHead>
              <TableHead>Status</TableHead>
              <TableHead>Requested Date</TableHead>
              <TableHead>Actions</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {withdrawals.map((withdrawal) => (
              <TableRow key={withdrawal.id}>
                <TableCell className="font-medium">{withdrawal.creatorName}</TableCell>
                <TableCell>{withdrawal.amount}</TableCell>
                <TableCell>{withdrawal.network}</TableCell>
                <TableCell>{withdrawal.phoneNumber}</TableCell>
                <TableCell>
                  <span className={cn(
                    "inline-flex items-center px-2 py-0.5 rounded-full text-xs font-medium",
                    withdrawal.status === "pending" && "bg-amber-100 text-amber-800",
                    withdrawal.status === "approved" && "bg-green-100 text-green-800",
                    withdrawal.status === "rejected" && "bg-red-100 text-red-800"
                  )}>
                    {withdrawal.status.charAt(0).toUpperCase() + withdrawal.status.slice(1)}
                  </span>
                </TableCell>
                <TableCell>{withdrawal.requestedDate}</TableCell>
                <TableCell>
                  {withdrawal.status === "pending" && (
                    <div className="flex gap-2">
                      <Button
                        variant="outline"
                        size="sm"
                        onClick={() => handleApprove(withdrawal.id)}
                        className="text-green-600 hover:text-green-700 hover:bg-green-50"
                      >
                        <Check className="w-4 h-4 mr-1" />
                        Approve
                      </Button>
                      <Button
                        variant="outline"
                        size="sm"
                        onClick={() => handleReject(withdrawal.id)}
                        className="text-red-600 hover:text-red-700 hover:bg-red-50"
                      >
                        <X className="w-4 h-4 mr-1" />
                        Reject
                      </Button>
                    </div>
                  )}
                </TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </motion.div>
    </div>
  );
};
