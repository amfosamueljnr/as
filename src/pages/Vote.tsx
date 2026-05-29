import { useState } from "react";
import { Link } from "react-router-dom";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group";
import { motion } from "framer-motion";
import { ArrowLeft, CheckCircle, User, Award, Calendar } from "lucide-react";
import { api } from "@/lib/api";
import { toast } from "sonner";

const Vote = () => {
  const [nomineeCode, setNomineeCode] = useState("");
  const [voterEmail, setVoterEmail] = useState("");
  const [voterPhone, setVoterPhone] = useState("");
  const [nominee, setNominee] = useState<any>(null);
  const [voteType, setVoteType] = useState<"single" | "bulk">("single");
  const [bulkVotes, setBulkVotes] = useState(10);
  const [isLooking, setIsLooking] = useState(false);

  const handleLookup = async () => {
    setIsLooking(true);
    try {
      const response = await api<{ data: any }>(`/api/nominees/${nomineeCode}`);
      setNominee(response.data);
    } catch (error) {
      setNominee(null);
      toast.error(error instanceof Error ? error.message : "Nominee not found");
    } finally {
      setIsLooking(false);
    }
  };

  const handleVote = async () => {
    if (!nominee || !voterEmail) {
      toast.error("Enter your email before payment");
      return;
    }
    try {
      const response = await api<{ message: string; payment_reference: string }>("/api/votes", {
        method: "POST",
        body: JSON.stringify({
          event_id: nominee.event_id,
          option_id: nominee.option_id,
          voter_email: voterEmail,
          voter_phone: voterPhone || undefined,
          quantity: voteType === "single" ? 1 : bulkVotes,
        }),
      });
      toast.success(response.message, { description: response.payment_reference });
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Payment failed");
    }
  };

  const totalAmount = voteType === "single" 
    ? (nominee?.pricePerVote || 0) 
    : (nominee?.pricePerVote || 0) * bulkVotes;

  return (
    <div className="min-h-screen bg-gradient-hero flex items-center justify-center p-4">
      <div className="w-full max-w-md">
        {/* Back Link */}
        <Link
          to="/"
          className="inline-flex items-center gap-2 text-muted-foreground hover:text-foreground mb-6 transition-colors"
        >
          <ArrowLeft className="w-4 h-4" />
          Back to Home
        </Link>

        {/* Main Card */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.5 }}
          className="bg-card border border-border rounded-2xl p-8 shadow-lg"
        >
          {/* Header */}
          <div className="text-center mb-8">
            <div className="w-16 h-16 rounded-2xl gradient-primary flex items-center justify-center mx-auto mb-4">
              <CheckCircle className="w-8 h-8 text-primary-foreground" />
            </div>
            <h1 className="text-2xl font-bold text-foreground mb-2">Cast Your Vote</h1>
            <p className="text-muted-foreground">Enter the nominee code to get started</p>
          </div>

          {/* Nominee Code Input */}
          <div className="space-y-4 mb-6">
            <div>
              <Label htmlFor="code">Nominee Unique Code</Label>
              <div className="flex gap-2 mt-1.5">
                <Input
                  id="code"
                  placeholder="e.g., NOM-2024-001"
                  value={nomineeCode}
                  onChange={(e) => setNomineeCode(e.target.value.toUpperCase())}
                  className="flex-1"
                />
                <Button onClick={handleLookup} disabled={!nomineeCode || isLooking}>
                  {isLooking ? "Looking..." : "Lookup"}
                </Button>
              </div>
            </div>
          </div>

          {/* Nominee Info */}
          {nominee && (
            <motion.div
              initial={{ opacity: 0, height: 0 }}
              animate={{ opacity: 1, height: "auto" }}
              className="space-y-6"
            >
              {/* Nominee Card */}
              <div className="bg-muted/50 rounded-xl p-4 space-y-3">
                {nominee.photoUrl && (
                  <img
                    src={nominee.photoUrl}
                    alt={nominee.name}
                    className="w-full aspect-square rounded-xl object-cover border border-border"
                  />
                )}
                <div className="flex items-center gap-3">
                  {nominee.photoUrl ? (
                    <img src={nominee.photoUrl} alt="" className="w-10 h-10 rounded-full object-cover border border-border" />
                  ) : (
                    <div className="w-10 h-10 rounded-full bg-primary/10 flex items-center justify-center">
                      <User className="w-5 h-5 text-primary" />
                    </div>
                  )}
                  <div>
                    <p className="font-semibold text-foreground">{nominee.name}</p>
                    <p className="text-xs text-muted-foreground">Nominee</p>
                  </div>
                </div>
                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 rounded-full bg-primary/10 flex items-center justify-center">
                    <Award className="w-5 h-5 text-primary" />
                  </div>
                  <div>
                    <p className="font-semibold text-foreground">{nominee.category}</p>
                    <p className="text-xs text-muted-foreground">Category</p>
                  </div>
                </div>
                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 rounded-full bg-primary/10 flex items-center justify-center">
                    <Calendar className="w-5 h-5 text-primary" />
                  </div>
                  <div>
                    <p className="font-semibold text-foreground">{nominee.event}</p>
                    <p className="text-xs text-muted-foreground">Event</p>
                  </div>
                </div>
              </div>

              {/* Vote Type Selection */}
              <div className="space-y-3">
                <div>
                  <Label htmlFor="voterEmail">Email Address</Label>
                  <Input
                    id="voterEmail"
                    type="email"
                    placeholder="you@example.com"
                    value={voterEmail}
                    onChange={(e) => setVoterEmail(e.target.value)}
                    className="mt-1.5"
                  />
                </div>
                <div>
                  <Label htmlFor="voterPhone">Phone Number (optional)</Label>
                  <Input
                    id="voterPhone"
                    placeholder="+233..."
                    value={voterPhone}
                    onChange={(e) => setVoterPhone(e.target.value)}
                    className="mt-1.5"
                  />
                </div>
              </div>

              {/* Vote Type Selection */}
              <div>
                <Label>Vote Type</Label>
                <RadioGroup
                  value={voteType}
                  onValueChange={(v) => setVoteType(v as "single" | "bulk")}
                  className="grid grid-cols-2 gap-3 mt-2"
                >
                  <div className={`flex items-center gap-2 p-3 rounded-lg border cursor-pointer transition-colors ${voteType === "single" ? "border-primary bg-primary/5" : "border-border"}`}>
                    <RadioGroupItem value="single" id="single" />
                    <Label htmlFor="single" className="cursor-pointer">Single Vote</Label>
                  </div>
                  <div className={`flex items-center gap-2 p-3 rounded-lg border cursor-pointer transition-colors ${voteType === "bulk" ? "border-primary bg-primary/5" : "border-border"}`}>
                    <RadioGroupItem value="bulk" id="bulk" />
                    <Label htmlFor="bulk" className="cursor-pointer">Bulk Votes</Label>
                  </div>
                </RadioGroup>
              </div>

              {/* Bulk Votes Input */}
              {voteType === "bulk" && (
                <div>
                  <Label htmlFor="bulkVotes">Number of Votes</Label>
                  <Input
                    id="bulkVotes"
                    type="number"
                    min={2}
                    max={1000}
                    value={bulkVotes}
                    onChange={(e) => setBulkVotes(parseInt(e.target.value) || 2)}
                    className="mt-1.5"
                  />
                </div>
              )}

              {/* Amount Display */}
              <div className="bg-primary/5 rounded-xl p-4 flex items-center justify-between">
                <div>
                  <p className="text-sm text-muted-foreground">Total Amount</p>
                  <p className="text-2xl font-bold text-foreground">GHS {totalAmount.toFixed(2)}</p>
                  <p className="text-xs text-muted-foreground mt-0.5">GHS {(nominee?.pricePerVote || 0).toFixed(2)} per vote</p>
                </div>
                <p className="text-sm text-muted-foreground">
                  {voteType === "single" ? "1 vote" : `${bulkVotes} votes`}
                </p>
              </div>

              {/* Submit Button */}
              <Button variant="hero" size="lg" className="w-full" onClick={handleVote}>
                Proceed to Payment
              </Button>
            </motion.div>
          )}
        </motion.div>
      </div>
    </div>
  );
};

export default Vote;
