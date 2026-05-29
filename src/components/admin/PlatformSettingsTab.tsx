import { useState } from "react";
import { motion } from "framer-motion";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import { toast } from "sonner";

export const PlatformSettingsTab = () => {
  const [settings, setSettings] = useState({
    defaultPlatformFee: 10,
    minimumWithdrawal: 50,
    ussdVotingEnabled: true,
  });

  const handleSave = () => {
    toast.success("Platform settings updated successfully");
  };

  return (
    <div className="space-y-6">
      <h2 className="text-2xl font-bold text-foreground">Platform Settings</h2>

      <div className="grid gap-6 max-w-2xl">
        {/* Default Platform Fee */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0 }}
          className="bg-card border border-border rounded-xl p-6"
        >
          <Label htmlFor="defaultFee" className="text-base font-medium">
            Default Platform Fee (%)
          </Label>
          <p className="text-sm text-muted-foreground mt-1 mb-3">
            The default percentage taken from each vote payment for new creators.
          </p>
          <Input
            id="defaultFee"
            type="number"
            min="0"
            max="100"
            value={settings.defaultPlatformFee}
            onChange={(e) => setSettings(prev => ({ ...prev, defaultPlatformFee: parseInt(e.target.value) || 0 }))}
            className="max-w-32"
          />
        </motion.div>

        {/* Minimum Withdrawal */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.1 }}
          className="bg-card border border-border rounded-xl p-6"
        >
          <Label htmlFor="minWithdrawal" className="text-base font-medium">
            Minimum Withdrawal Amount (₵)
          </Label>
          <p className="text-sm text-muted-foreground mt-1 mb-3">
            The minimum amount creators can request for withdrawal.
          </p>
          <Input
            id="minWithdrawal"
            type="number"
            min="0"
            value={settings.minimumWithdrawal}
            onChange={(e) => setSettings(prev => ({ ...prev, minimumWithdrawal: parseInt(e.target.value) || 0 }))}
            className="max-w-32"
          />
        </motion.div>

        {/* USSD Voting Toggle */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.2 }}
          className="bg-card border border-border rounded-xl p-6"
        >
          <div className="flex items-center justify-between">
            <div>
              <Label className="text-base font-medium">Enable USSD Voting</Label>
              <p className="text-sm text-muted-foreground mt-1">
                Allow users to vote via USSD codes on mobile devices.
              </p>
            </div>
            <Switch
              checked={settings.ussdVotingEnabled}
              onCheckedChange={(checked) => setSettings(prev => ({ ...prev, ussdVotingEnabled: checked }))}
            />
          </div>
        </motion.div>

        {/* Save Button */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.3 }}
        >
          <Button onClick={handleSave} className="px-8">
            Save Changes
          </Button>
        </motion.div>
      </div>
    </div>
  );
};
