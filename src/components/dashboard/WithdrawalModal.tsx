import { useEffect, useState } from "react";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { toast } from "sonner";
import { api, formatGhs, getOrganizerToken } from "@/lib/api";

interface WithdrawalModalProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onWithdrawalComplete?: (amount: number) => void;
}

const networks = [
  { value: "mtn", label: "MTN" },
  { value: "vodafone", label: "Vodafone" },
  { value: "airteltigo", label: "AirtelTigo" },
];

type EarningsPayload = {
  available_balance: number;
};

export const WithdrawalModal = ({ open, onOpenChange, onWithdrawalComplete }: WithdrawalModalProps) => {
  const [amount, setAmount] = useState("");
  const [phoneNumber, setPhoneNumber] = useState("");
  const [selectedNetwork, setSelectedNetwork] = useState("");
  const [availableBalance, setAvailableBalance] = useState<number | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

  useEffect(() => {
    if (!open) return;
    let cancelled = false;
    api<{ data: EarningsPayload }>("/api/organizer/earnings", { token: getOrganizerToken() })
      .then((res) => {
        if (!cancelled) setAvailableBalance(Number(res.data.available_balance));
      })
      .catch((error) => {
        if (!cancelled) {
          setAvailableBalance(null);
          toast.error(error instanceof Error ? error.message : "Unable to load balance");
        }
      });
    return () => {
      cancelled = true;
    };
  }, [open]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    if (availableBalance == null) {
      toast.error("Balance not loaded yet — try again in a moment");
      return;
    }

    const numAmount = parseFloat(amount);
    if (isNaN(numAmount) || numAmount <= 0) {
      toast.error("Please enter a valid amount");
      return;
    }

    if (numAmount > availableBalance) {
      toast.error("Amount exceeds available balance");
      return;
    }

    const phone = phoneNumber.trim();
    if (!phone) {
      toast.error("Enter the mobile money number to receive the payout");
      return;
    }

    if (!selectedNetwork) {
      toast.error("Select a network");
      return;
    }

    setIsSubmitting(true);
    try {
      await api("/api/organizer/payout-request", {
        method: "POST",
        token: getOrganizerToken(),
        body: JSON.stringify({
          amount: numAmount,
          network: selectedNetwork,
          phone_number: phone,
        }),
      });
      toast.success("Withdrawal request submitted!", {
        description: `GHS ${numAmount.toFixed(2)} will be sent to your mobile money account.`,
      });

      onWithdrawalComplete?.(numAmount);
      setAmount("");
      setPhoneNumber("");
      setSelectedNetwork("");
      onOpenChange(false);
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Unable to submit withdrawal");
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-md">
        <DialogHeader>
          <DialogTitle>Request Withdrawal</DialogTitle>
        </DialogHeader>

        <form onSubmit={handleSubmit} className="space-y-5 pt-4">
          <div>
            <Label htmlFor="amount">Amount (GHS)</Label>
            <Input
              id="amount"
              type="number"
              placeholder="Enter amount"
              value={amount}
              onChange={(e) => setAmount(e.target.value)}
              className="mt-1.5"
              min={0.01}
              step={0.01}
              max={availableBalance ?? undefined}
              required
            />
            <p className="text-xs text-muted-foreground mt-1.5">
              Available balance:{" "}
              {availableBalance != null ? formatGhs(availableBalance) : "Loading…"}
            </p>
          </div>

          <div>
            <Label htmlFor="phone">Mobile money number</Label>
            <Input
              id="phone"
              type="tel"
              placeholder="e.g. 0244123456"
              value={phoneNumber}
              onChange={(e) => setPhoneNumber(e.target.value)}
              className="mt-1.5"
              autoComplete="tel"
              required
            />
          </div>

          <div>
            <Label htmlFor="network">Network</Label>
            <Select value={selectedNetwork} onValueChange={setSelectedNetwork}>
              <SelectTrigger id="network" className="mt-1.5">
                <SelectValue placeholder="Select network" />
              </SelectTrigger>
              <SelectContent>
                {networks.map((network) => (
                  <SelectItem key={network.value} value={network.value}>
                    {network.label}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          <div className="flex gap-3 pt-2">
            <Button type="button" variant="outline" className="flex-1" onClick={() => onOpenChange(false)}>
              Cancel
            </Button>
            <Button type="submit" className="flex-1" disabled={isSubmitting || availableBalance == null}>
              {isSubmitting ? "Submitting…" : "Submit request"}
            </Button>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  );
};
