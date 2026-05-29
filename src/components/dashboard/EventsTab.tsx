import { useEffect, useState } from "react";
import { motion } from "framer-motion";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Plus, Calendar, Users, Trash2, ChevronRight, Copy, Pencil, StopCircle } from "lucide-react";
import { cn } from "@/lib/utils";
import { toast } from "sonner";
import { api, getOrganizerToken } from "@/lib/api";

interface Nominee {
  name: string;
  code: string;
  votes: number;
}

interface Category {
  name: string;
  nominees: Nominee[];
}

interface Event {
  id: string;
  name: string;
  startDate: string;
  endDate: string;
  programEndsAt?: string | null;
  status: "draft" | "live" | "ended";
  pricePerVote: number;
  categories: Category[];
}

interface EventsTabProps {
  onCreateEvent: () => void;
  showCreateModal: boolean;
  setShowCreateModal: (show: boolean) => void;
}

export const EventsTab = ({ onCreateEvent, showCreateModal, setShowCreateModal }: EventsTabProps) => {
  const [events, setEvents] = useState<Event[]>([]);
  const [selectedEvent, setSelectedEvent] = useState<Event | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [newEvent, setNewEvent] = useState({
    name: "",
    startDate: "",
    endDate: "",
    pricePerVote: "1.00",
    categories: [""],
    collaborators: ["", ""],
  });

  const hasLiveEvent = events.some((e) => e.status === "live");

  const loadEvents = async () => {
    setIsLoading(true);
    try {
      const response = await api<{ data: Event[] }>("/api/organizer/events", {
        token: getOrganizerToken(),
      });
      setEvents(response.data);
      if (selectedEvent) {
        setSelectedEvent(response.data.find((event) => event.id === selectedEvent.id) || null);
      }
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Unable to load events");
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    loadEvents();
  }, []);

  // Add Nominee Modal State
  const [showAddNomineeModal, setShowAddNomineeModal] = useState(false);
  const [showEditEventModal, setShowEditEventModal] = useState(false);
  const [addNomineeCategory, setAddNomineeCategory] = useState<string | null>(null);
  const [newNomineeName, setNewNomineeName] = useState("");
  const [editEvent, setEditEvent] = useState({
    name: "",
    pricePerVote: "1.00",
    categories: [""],
  });

  const handleAddCategory = () => {
    setNewEvent(prev => ({
      ...prev,
      categories: [...prev.categories, ""],
    }));
  };

  const handleRemoveCategory = (index: number) => {
    setNewEvent(prev => ({
      ...prev,
      categories: prev.categories.filter((_, i) => i !== index),
    }));
  };

  const handleCategoryChange = (index: number, value: string) => {
    setNewEvent(prev => ({
      ...prev,
      categories: prev.categories.map((cat, i) => i === index ? value : cat),
    }));
  };

  const handleCreateEvent = async () => {
    if (hasLiveEvent) {
      toast.error("You can only have one live event at a time. End your current event to create a new one.");
      return;
    }
    const price = parseFloat(newEvent.pricePerVote);
    if (!newEvent.name.trim() || isNaN(price) || price <= 0) {
      toast.error("Please enter a valid event name and vote price");
      return;
    }
    if (!newEvent.endDate) {
      toast.error("Program end date is required so the event can close and be removed automatically");
      return;
    }
    if (newEvent.startDate && newEvent.endDate && newEvent.startDate > newEvent.endDate) {
      toast.error("End date must be on or after the start date");
      return;
    }
    const programEndsAt = new Date(`${newEvent.endDate}T23:59:59`).toISOString();
    if (Date.parse(programEndsAt) <= Date.now()) {
      toast.error("Program end must be in the future");
      return;
    }
    try {
      const response = await api<{ data: Event }>("/api/events", {
        method: "POST",
        token: getOrganizerToken(),
        body: JSON.stringify({
          title: newEvent.name,
          vote_price: price,
          category: newEvent.categories.filter(Boolean)[0] || "General",
          categories: newEvent.categories.filter(Boolean),
          options: [],
          start_live: true,
          program_ends_at: programEndsAt,
        }),
      });
      const categories = newEvent.categories.filter(Boolean).map((c) => ({ name: c, nominees: [] }));
      const created = { ...response.data, categories: categories.length ? categories : response.data.categories };
      setEvents((prev) => [created, ...prev]);
      setShowCreateModal(false);
      setNewEvent({
        name: "",
        startDate: "",
        endDate: "",
        pricePerVote: "1.00",
        categories: [""],
        collaborators: ["", ""],
      });
      toast.success(`Event "${created.name}" created`);
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Unable to create event");
    }
  };

  const copyCode = (code: string) => {
    navigator.clipboard.writeText(code);
    toast.success("Code copied to clipboard");
  };

  const handleOpenAddNominee = (categoryName: string) => {
    setAddNomineeCategory(categoryName);
    setNewNomineeName("");
    setShowAddNomineeModal(true);
  };

  const handleOpenEditEvent = () => {
    if (!selectedEvent) return;
    setEditEvent({
      name: selectedEvent.name,
      pricePerVote: selectedEvent.pricePerVote.toFixed(2),
      categories: selectedEvent.categories.map((category) => category.name),
    });
    setShowEditEventModal(true);
  };

  const handleAddNominee = async () => {
    if (!newNomineeName.trim() || !addNomineeCategory || !selectedEvent) {
      toast.error("Please enter a nominee name");
      return;
    }

    try {
      const response = await api<{ data: Event }>(`/api/organizer/events/${selectedEvent.id}/options`, {
        method: "POST",
        token: getOrganizerToken(),
        body: JSON.stringify({ category: addNomineeCategory, name: newNomineeName.trim() }),
      });
      setEvents(prev => prev.map(e => (e.id === selectedEvent.id ? response.data : e)));
      setSelectedEvent(response.data);
      setShowAddNomineeModal(false);
      setNewNomineeName("");
      setAddNomineeCategory(null);
      toast.success(`Nominee "${newNomineeName.trim()}" added`);
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Unable to add nominee");
    }
  };

  const handleEditCategoryChange = (index: number, value: string) => {
    setEditEvent((prev) => ({
      ...prev,
      categories: prev.categories.map((category, i) => (i === index ? value : category)),
    }));
  };

  const handleSaveEvent = async () => {
    if (!selectedEvent || !editEvent.name.trim()) {
      toast.error("Event name is required");
      return;
    }
    try {
      const response = await api<{ data: Event }>(`/api/organizer/events/${selectedEvent.id}`, {
        method: "PATCH",
        token: getOrganizerToken(),
        body: JSON.stringify({
          title: editEvent.name.trim(),
          vote_price: editEvent.pricePerVote,
          category: editEvent.categories.filter(Boolean)[0] || "General",
          categories: editEvent.categories.filter(Boolean),
        }),
      });
      setEvents((prev) => prev.map((event) => (event.id === selectedEvent.id ? response.data : event)));
      setSelectedEvent(response.data);
      setShowEditEventModal(false);
      toast.success("Event updated");
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Unable to update event");
    }
  };

  const handleEndEvent = async () => {
    if (!selectedEvent) return;
    const eventToDelete = selectedEvent;
    try {
      await api<{ message: string; deleted_event_id: string }>(`/api/organizer/events/${selectedEvent.id}/end`, {
        method: "POST",
        token: getOrganizerToken(),
      });
      setEvents((prev) => prev.filter((event) => event.id !== eventToDelete.id));
      setSelectedEvent(null);
      toast.success(`Event "${eventToDelete.name}" ended and deleted`);
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Unable to end event");
    }
  };

  if (selectedEvent) {
    return (
      <motion.div
        initial={{ opacity: 0, x: 20 }}
        animate={{ opacity: 1, x: 0 }}
        className="space-y-6"
      >
        {/* Back Button */}
        <button
          onClick={() => setSelectedEvent(null)}
          className="text-sm text-muted-foreground hover:text-foreground flex items-center gap-1"
        >
          ← Back to Events
        </button>

        {/* Event Header */}
        <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <h2 className="text-2xl font-bold text-foreground">{selectedEvent.name}</h2>
            <p className="text-muted-foreground text-sm mt-1">
              {selectedEvent.startDate} - {selectedEvent.endDate || (selectedEvent.programEndsAt ? selectedEvent.programEndsAt.slice(0, 10) : "—")} · GHS{" "}
              {selectedEvent.pricePerVote.toFixed(2)} per vote
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <Button variant="outline" size="sm" onClick={handleOpenEditEvent} disabled={selectedEvent.status === "ended"}>
              <Pencil className="w-4 h-4 mr-1" />
              Edit Event
            </Button>
            {selectedEvent.status === "live" && (
              <Button variant="outline" size="sm" onClick={handleEndEvent} className="text-destructive hover:text-destructive">
                <StopCircle className="w-4 h-4 mr-1" />
                End Event
              </Button>
            )}
            <div className={cn(
              "px-3 py-1 rounded-full text-xs font-medium flex items-center gap-1.5",
              selectedEvent.status === "live" 
                ? "bg-foreground/10 text-foreground" 
                : "bg-muted text-muted-foreground"
            )}>
              <div className={cn(
                "w-2 h-2 rounded-full",
                selectedEvent.status === "live" ? "bg-foreground animate-pulse" : "bg-muted-foreground"
              )} />
              {selectedEvent.status === "live" ? "Live" : selectedEvent.status === "draft" ? "Draft" : "Ended"}
            </div>
          </div>
        </div>

        {/* Categories */}
        <div className="space-y-6">
          {selectedEvent.categories.map((category, catIndex) => (
            <div key={catIndex} className="bg-card border border-border rounded-xl p-6">
              <div className="flex items-center justify-between mb-4">
                <h3 className="font-semibold text-foreground">{category.name}</h3>
                <Button size="sm" variant="outline" onClick={() => handleOpenAddNominee(category.name)}>
                  <Plus className="w-4 h-4 mr-1" />
                  Add Nominee
                </Button>
              </div>
              
              <div className="space-y-3">
                {category.nominees.map((nominee, nomIndex) => (
                  <div key={nomIndex} className="flex items-center justify-between p-4 bg-muted/50 rounded-lg">
                    <div className="flex items-center gap-3">
                      <div className="w-12 h-12 rounded-full bg-primary/10 flex items-center justify-center">
                        <Users className="w-5 h-5 text-primary" />
                      </div>
                      <div>
                        <p className="font-medium text-foreground">{nominee.name}</p>
                        <div className="flex items-center gap-2 mt-0.5">
                          <code className="text-xs bg-muted px-2 py-0.5 rounded">{nominee.code}</code>
                          <button onClick={() => copyCode(nominee.code)} className="text-muted-foreground hover:text-foreground">
                            <Copy className="w-3 h-3" />
                          </button>
                        </div>
                      </div>
                    </div>
                    <div className="text-right">
                      <p className="font-semibold text-foreground">{nominee.votes.toLocaleString()}</p>
                      <p className="text-xs text-muted-foreground">votes</p>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          ))}
        </div>

        {/* Add Nominee Modal */}
        <Dialog open={showAddNomineeModal} onOpenChange={setShowAddNomineeModal}>
          <DialogContent className="max-w-md">
            <DialogHeader>
              <DialogTitle>Add Nominee</DialogTitle>
            </DialogHeader>
            <div className="space-y-4 pt-4">
              <p className="text-sm text-muted-foreground">
                Adding nominee to category: <strong>{addNomineeCategory}</strong>
              </p>
              <div>
                <Label htmlFor="nomineeName">Nominee Name</Label>
                <Input
                  id="nomineeName"
                  placeholder="Enter nominee name"
                  value={newNomineeName}
                  onChange={(e) => setNewNomineeName(e.target.value)}
                  className="mt-1.5"
                />
              </div>
              <div>
                <Label>Unique Code</Label>
                <p className="text-sm text-muted-foreground mt-1">
                  A unique code will be auto-generated upon submission.
                </p>
              </div>
              <div className="flex gap-3">
                <Button variant="outline" className="flex-1" onClick={() => setShowAddNomineeModal(false)}>
                  Cancel
                </Button>
                <Button className="flex-1" onClick={handleAddNominee}>
                  Add Nominee
                </Button>
              </div>
            </div>
          </DialogContent>
        </Dialog>

        <Dialog open={showEditEventModal} onOpenChange={setShowEditEventModal}>
          <DialogContent className="max-w-md max-h-[90vh] overflow-y-auto">
            <DialogHeader>
              <DialogTitle>Edit Event</DialogTitle>
            </DialogHeader>
            <div className="space-y-4 pt-4">
              <div>
                <Label htmlFor="editEventName">Event Name</Label>
                <Input
                  id="editEventName"
                  value={editEvent.name}
                  onChange={(e) => setEditEvent((prev) => ({ ...prev, name: e.target.value }))}
                  className="mt-1.5"
                />
              </div>
              <div>
                <Label htmlFor="editPricePerVote">Price per Vote (GHS)</Label>
                <Input
                  id="editPricePerVote"
                  type="number"
                  min="0.01"
                  step="0.01"
                  value={editEvent.pricePerVote}
                  onChange={(e) => setEditEvent((prev) => ({ ...prev, pricePerVote: e.target.value }))}
                  className="mt-1.5"
                  disabled={selectedEvent.status === "live"}
                />
                {selectedEvent.status === "live" && (
                  <p className="text-xs text-muted-foreground mt-1">Vote price cannot be changed after an event goes live.</p>
                )}
              </div>
              <div>
                <div className="flex items-center justify-between mb-2">
                  <Label>Categories</Label>
                  <button
                    type="button"
                    onClick={() => setEditEvent((prev) => ({ ...prev, categories: [...prev.categories, ""] }))}
                    className="text-sm text-primary hover:underline"
                  >
                    + Add Category
                  </button>
                </div>
                <div className="space-y-2">
                  {editEvent.categories.map((category, index) => (
                    <div key={index} className="flex gap-2">
                      <Input value={category} onChange={(e) => handleEditCategoryChange(index, e.target.value)} />
                      {editEvent.categories.length > 1 && (
                        <Button
                          type="button"
                          variant="ghost"
                          size="icon"
                          onClick={() => setEditEvent((prev) => ({ ...prev, categories: prev.categories.filter((_, i) => i !== index) }))}
                          className="shrink-0"
                        >
                          <Trash2 className="w-4 h-4 text-destructive" />
                        </Button>
                      )}
                    </div>
                  ))}
                </div>
              </div>
              <div className="flex gap-3">
                <Button variant="outline" className="flex-1" onClick={() => setShowEditEventModal(false)}>
                  Cancel
                </Button>
                <Button className="flex-1" onClick={handleSaveEvent}>
                  Save Event
                </Button>
              </div>
            </div>
          </DialogContent>
        </Dialog>
      </motion.div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <h2 className="text-2xl font-bold text-foreground">Events</h2>
        <Button
          variant="hero"
          onClick={onCreateEvent}
          disabled={hasLiveEvent}
          title={hasLiveEvent ? "You already have a live event" : undefined}
        >
          <Plus className="w-4 h-4 mr-2" />
          Create Event
        </Button>
      </div>

      {hasLiveEvent && (
        <div className="bg-muted border border-border rounded-lg p-4 text-sm text-muted-foreground">
          You can only have one live event at a time. End your current event to create a new one.
        </div>
      )}

      {/* Events Grid */}
      {isLoading && <div className="text-sm text-muted-foreground">Loading events...</div>}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
        {events.map((event, index) => (
          <motion.div
            key={event.id}
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.3, delay: index * 0.05 }}
            onClick={() => setSelectedEvent(event)}
            className="bg-card border border-border rounded-xl p-5 cursor-pointer hover:shadow-md hover:border-primary/30 transition-all"
          >
            <div className="flex items-start justify-between mb-3">
              <h3 className="font-semibold text-foreground">{event.name}</h3>
              <div className={cn(
                "px-2 py-0.5 rounded-full text-xs font-medium flex items-center gap-1",
                event.status === "live"
                  ? "bg-foreground/10 text-foreground"
                  : event.status === "draft"
                    ? "bg-muted text-muted-foreground"
                    : "bg-muted text-muted-foreground"
              )}>
                <div className={cn(
                  "w-1.5 h-1.5 rounded-full",
                  event.status === "live" ? "bg-foreground" : "bg-muted-foreground"
                )} />
                {event.status === "live" ? "Live" : event.status === "draft" ? "Draft" : "Ended"}
              </div>
            </div>
            <div className="flex items-center gap-2 text-sm text-muted-foreground">
              <Calendar className="w-4 h-4" />
              <span>{event.startDate} - {event.endDate}</span>
            </div>
            <div className="flex items-center gap-2 text-sm text-muted-foreground mt-2">
              <Users className="w-4 h-4" />
              <span>{event.categories.length} categories</span>
            </div>
            <div className="mt-4 flex items-center justify-end text-primary text-sm font-medium">
              View Details
              <ChevronRight className="w-4 h-4 ml-1" />
            </div>
          </motion.div>
        ))}
      </div>

      {/* Create Event Modal */}
      <Dialog open={showCreateModal} onOpenChange={setShowCreateModal}>
        <DialogContent className="max-w-md max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle>Create New Event</DialogTitle>
          </DialogHeader>
          <div className="space-y-4 pt-4">
            <div>
              <Label htmlFor="eventName">Event Name</Label>
              <Input
                id="eventName"
                placeholder="e.g., Music Awards 2024"
                value={newEvent.name}
                onChange={(e) => setNewEvent(prev => ({ ...prev, name: e.target.value }))}
                className="mt-1.5"
              />
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <Label htmlFor="startDate">Start date (optional)</Label>
                <Input
                  id="startDate"
                  type="date"
                  value={newEvent.startDate}
                  onChange={(e) => setNewEvent(prev => ({ ...prev, startDate: e.target.value }))}
                  className="mt-1.5"
                />
                <p className="text-xs text-muted-foreground mt-1">For your records only.</p>
              </div>
              <div>
                <Label htmlFor="endDate">Program end date</Label>
                <Input
                  id="endDate"
                  type="date"
                  value={newEvent.endDate}
                  onChange={(e) => setNewEvent(prev => ({ ...prev, endDate: e.target.value }))}
                  className="mt-1.5"
                  required
                />
              </div>
            </div>
            <p className="text-xs text-muted-foreground -mt-2">
              Voting closes at the end of the program end date (local time). The event is then removed from the system automatically.
            </p>

            <div>
              <Label htmlFor="pricePerVote">Price per Vote (GHS)</Label>
              <Input
                id="pricePerVote"
                type="number"
                min="0.01"
                step="0.01"
                placeholder="1.00"
                value={newEvent.pricePerVote}
                onChange={(e) => setNewEvent(prev => ({ ...prev, pricePerVote: e.target.value }))}
                className="mt-1.5"
              />
              <p className="text-xs text-muted-foreground mt-1">
                Preview: GHS {(parseFloat(newEvent.pricePerVote) || 0).toFixed(2)} per vote
              </p>
            </div>

            <div>
              <div className="flex items-center justify-between mb-2">
                <Label>Categories</Label>
                <button
                  type="button"
                  onClick={handleAddCategory}
                  className="text-sm text-primary hover:underline"
                >
                  + Add Category
                </button>
              </div>
              <div className="space-y-2">
                {newEvent.categories.map((cat, index) => (
                  <div key={index} className="flex gap-2">
                    <Input
                      placeholder={`Category ${index + 1}`}
                      value={cat}
                      onChange={(e) => handleCategoryChange(index, e.target.value)}
                    />
                    {newEvent.categories.length > 1 && (
                      <Button
                        type="button"
                        variant="ghost"
                        size="icon"
                        onClick={() => handleRemoveCategory(index)}
                        className="shrink-0"
                      >
                        <Trash2 className="w-4 h-4 text-destructive" />
                      </Button>
                    )}
                  </div>
                ))}
              </div>
            </div>

            <div>
              <Label>Collaborator Phone Numbers</Label>
              <div className="space-y-2 mt-1.5">
                <Input
                  placeholder="Collaborator 1 phone"
                  value={newEvent.collaborators[0]}
                  onChange={(e) => setNewEvent(prev => ({
                    ...prev,
                    collaborators: [e.target.value, prev.collaborators[1]]
                  }))}
                />
                <Input
                  placeholder="Collaborator 2 phone (optional)"
                  value={newEvent.collaborators[1]}
                  onChange={(e) => setNewEvent(prev => ({
                    ...prev,
                    collaborators: [prev.collaborators[0], e.target.value]
                  }))}
                />
              </div>
            </div>

            <Button variant="hero" className="w-full" onClick={handleCreateEvent}>
              Create Event
            </Button>
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
};
