import { useEffect, useState } from "react";
import { motion } from "framer-motion";
import { Button } from "@/components/ui/button";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Eye, StopCircle } from "lucide-react";
import { cn } from "@/lib/utils";
import { toast } from "sonner";
import { api, getAdminToken } from "@/lib/api";

interface Event {
  id: string;
  name: string;
  creator: string;
  startDate: string;
  endDate: string;
  status: "live" | "ended";
}

export const AdminEventsTab = () => {
  const [events, setEvents] = useState<Event[]>([]);

  const loadEvents = async () => {
    try {
      const response = await api<{ data: Event[] }>("/api/admin/events", { token: getAdminToken() });
      setEvents(response.data);
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Unable to load events");
    }
  };

  useEffect(() => {
    loadEvents();
  }, []);

  const handleForceEnd = async (eventId: string) => {
    try {
      await api(`/api/admin/events/${eventId}/end`, { method: "POST", token: getAdminToken() });
      const event = events.find(e => e.id === eventId);
      toast.success(`Event "${event?.name}" has been force-ended and deleted`);
      loadEvents();
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Unable to end event");
    }
  };

  const handleViewEvent = (eventId: string) => {
    const event = events.find(e => e.id === eventId);
    toast.info(`Viewing event: ${event?.name}`);
  };

  return (
    <div className="space-y-6">
      <h2 className="text-2xl font-bold text-foreground">Events Management</h2>

      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        className="bg-card border border-border rounded-xl overflow-hidden"
      >
        <Table>
          <TableHeader>
            <TableRow className="hover:bg-transparent">
              <TableHead>Event Name</TableHead>
              <TableHead>Creator</TableHead>
              <TableHead>Start Date</TableHead>
              <TableHead>End Date</TableHead>
              <TableHead>Status</TableHead>
              <TableHead>Actions</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {events.map((event) => (
              <TableRow key={event.id}>
                <TableCell className="font-medium">{event.name}</TableCell>
                <TableCell>{event.creator}</TableCell>
                <TableCell>{event.startDate}</TableCell>
                <TableCell>{event.endDate}</TableCell>
                <TableCell>
                  <span className={cn(
                    "inline-flex items-center gap-1.5 px-2 py-0.5 rounded-full text-xs font-medium",
                    event.status === "live"
                      ? "bg-foreground/10 text-foreground"
                      : "bg-muted text-muted-foreground"
                  )}>
                    <div className={cn(
                      "w-1.5 h-1.5 rounded-full",
                      event.status === "live" ? "bg-foreground" : "bg-muted-foreground"
                    )} />
                    {event.status === "live" ? "Live" : "Ended"}
                  </span>
                </TableCell>
                <TableCell>
                  <div className="flex gap-2">
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() => handleViewEvent(event.id)}
                    >
                      <Eye className="w-4 h-4 mr-1" />
                      View
                    </Button>
                    {event.status === "live" && (
                      <Button
                        variant="outline"
                        size="sm"
                        onClick={() => handleForceEnd(event.id)}
                        className="text-destructive hover:text-destructive"
                      >
                        <StopCircle className="w-4 h-4 mr-1" />
                        Force End
                      </Button>
                    )}
                  </div>
                </TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </motion.div>
    </div>
  );
};
