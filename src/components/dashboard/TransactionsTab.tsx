import { useEffect, useState } from "react";
import { motion } from "framer-motion";
import { Button } from "@/components/ui/button";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { DollarSign, ArrowUpRight, Wallet, TrendingUp } from "lucide-react";
import { cn } from "@/lib/utils";
import { WithdrawalModal } from "./WithdrawalModal";
import { api, formatGhs, getOrganizerToken } from "@/lib/api";
import { toast } from "sonner";

export const TransactionsTab = () => {
  const [showWithdrawalModal, setShowWithdrawalModal] = useState(false);
  const [earnings, setEarnings] = useState<any>(null);
  const [transactions, setTransactions] = useState<any[]>([]);

  const loadEarnings = async () => {
    try {
      const response = await api<{ data: any }>("/api/organizer/earnings", { token: getOrganizerToken() });
      setEarnings(response.data);
      setTransactions(response.data.transactions);
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Unable to load transactions");
    }
  };

  useEffect(() => {
    loadEarnings();
  }, []);

  const handleWithdrawalComplete = (amount: number) => {
    const newTransaction = {
      id: `TXN${String(transactions.length + 1).padStart(3, '0')}`,
      date: new Date().toISOString().split('T')[0],
      amount: `GHS ${amount.toFixed(2)}`,
      type: "Withdrawal",
      status: "pending",
    };
    setTransactions([newTransaction, ...transactions]);
    loadEarnings();
  };

  const stats = earnings ? [
    { label: "Total Gross Amount", value: formatGhs(earnings.total_gross), icon: DollarSign },
    { label: "Net Amount", value: formatGhs(earnings.net_amount), icon: TrendingUp },
    { label: "Total Withdrawn", value: formatGhs(earnings.total_withdrawn), icon: Wallet },
  ] : [];

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <h2 className="text-2xl font-bold text-foreground">Transactions</h2>
        <Button onClick={() => setShowWithdrawalModal(true)}>
          <Wallet className="w-4 h-4 mr-2" />
          Request Withdrawal
        </Button>
      </div>

      {/* Stats */}
      {!earnings && <div className="text-sm text-muted-foreground">Loading transactions...</div>}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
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
          </motion.div>
        ))}
      </div>

      {/* Table */}
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.4, delay: 0.2 }}
        className="bg-card border border-border rounded-xl overflow-hidden"
      >
        <Table>
          <TableHeader>
            <TableRow className="bg-muted/50">
              <TableHead>Transaction ID</TableHead>
              <TableHead>Date</TableHead>
              <TableHead>Amount</TableHead>
              <TableHead>Type</TableHead>
              <TableHead>Status</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {transactions.map((txn) => (
              <TableRow key={txn.id} className="hover:bg-muted/30">
                <TableCell className="font-mono text-sm">{txn.id}</TableCell>
                <TableCell>{txn.date}</TableCell>
                <TableCell className="font-semibold">{txn.amount}</TableCell>
                <TableCell>
                  <span className={cn(
                    "inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium",
                    txn.type === "Vote" 
                      ? "bg-muted text-foreground" 
                      : "bg-muted text-muted-foreground"
                  )}>
                    {txn.type === "Vote" && <ArrowUpRight className="w-3 h-3 mr-1" />}
                    {txn.type}
                  </span>
                </TableCell>
                <TableCell>
                  <span className={cn(
                    "inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium",
                    txn.status === "completed" 
                      ? "bg-success/10 text-success" 
                      : "bg-warning/10 text-warning"
                  )}>
                    {txn.status}
                  </span>
                </TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </motion.div>

      {/* Withdrawal Modal */}
      <WithdrawalModal 
        open={showWithdrawalModal} 
        onOpenChange={setShowWithdrawalModal}
        onWithdrawalComplete={handleWithdrawalComplete}
      />
    </div>
  );
};
