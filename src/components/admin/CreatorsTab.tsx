import { useEffect, useState } from "react";
import { motion } from "framer-motion";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Edit } from "lucide-react";
import { toast } from "sonner";
import { api, getAdminToken } from "@/lib/api";

interface Creator {
  id: string;
  name: string;
  email: string;
  totalEvents: number;
  totalRevenue: string;
  platformFee: number;
}

export const CreatorsTab = () => {
  const [creators, setCreators] = useState<Creator[]>([]);
  const [editingCreator, setEditingCreator] = useState<Creator | null>(null);
  const [newFee, setNewFee] = useState("");

  const handleEditFee = (creator: Creator) => {
    setEditingCreator(creator);
    setNewFee(creator.platformFee.toString());
  };

  useEffect(() => {
    api<{ data: Creator[] }>("/api/admin/organizers", { token: getAdminToken() })
      .then((response) => setCreators(response.data))
      .catch((error) => toast.error(error instanceof Error ? error.message : "Unable to load creators"));
  }, []);

  const handleSaveFee = () => {
    if (!editingCreator) return;
    
    const feeValue = parseInt(newFee);
    if (isNaN(feeValue) || feeValue < 0 || feeValue > 100) {
      toast.error("Please enter a valid percentage (0-100)");
      return;
    }

    setCreators(prev =>
      prev.map(c =>
        c.id === editingCreator.id ? { ...c, platformFee: feeValue } : c
      )
    );
    setEditingCreator(null);
    setNewFee("");
    toast.success(`Platform fee updated for ${editingCreator.name}`);
  };

  return (
    <div className="space-y-6">
      <h2 className="text-2xl font-bold text-foreground">Creators Management</h2>

      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        className="bg-card border border-border rounded-xl overflow-hidden"
      >
        <Table>
          <TableHeader>
            <TableRow className="hover:bg-transparent">
              <TableHead>Creator Name</TableHead>
              <TableHead>Email</TableHead>
              <TableHead>Total Events</TableHead>
              <TableHead>Total Revenue</TableHead>
              <TableHead>Platform Fee (%)</TableHead>
              <TableHead>Actions</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {creators.map((creator) => (
              <TableRow key={creator.id}>
                <TableCell className="font-medium">{creator.name}</TableCell>
                <TableCell>{creator.email}</TableCell>
                <TableCell>{creator.totalEvents}</TableCell>
                <TableCell>{creator.totalRevenue}</TableCell>
                <TableCell>{creator.platformFee}%</TableCell>
                <TableCell>
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() => handleEditFee(creator)}
                  >
                    <Edit className="w-4 h-4 mr-1" />
                    Edit Fee
                  </Button>
                </TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </motion.div>

      {/* Edit Fee Modal */}
      <Dialog open={!!editingCreator} onOpenChange={() => setEditingCreator(null)}>
        <DialogContent className="max-w-sm">
          <DialogHeader>
            <DialogTitle>Edit Platform Fee</DialogTitle>
          </DialogHeader>
          <div className="space-y-4 pt-4">
            <p className="text-sm text-muted-foreground">
              Update platform fee for <strong>{editingCreator?.name}</strong>
            </p>
            <div>
              <Label htmlFor="platformFee">Platform Fee Percentage</Label>
              <Input
                id="platformFee"
                type="number"
                min="0"
                max="100"
                value={newFee}
                onChange={(e) => setNewFee(e.target.value)}
                className="mt-1.5"
                placeholder="e.g., 10"
              />
            </div>
            <div className="flex gap-3">
              <Button variant="outline" className="flex-1" onClick={() => setEditingCreator(null)}>
                Cancel
              </Button>
              <Button className="flex-1" onClick={handleSaveFee}>
                Save
              </Button>
            </div>
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
};
