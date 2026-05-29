import { useState } from "react";
import { Link } from "react-router-dom";
import { Button } from "@/components/ui/button";
import { DashboardSidebar } from "@/components/dashboard/DashboardSidebar";
import { DashboardOverview } from "@/components/dashboard/DashboardOverview";
import { EventsTab } from "@/components/dashboard/EventsTab";
import { TransactionsTab } from "@/components/dashboard/TransactionsTab";
import { PollsTab } from "@/components/dashboard/PollsTab";
import { SettingsTab } from "@/components/dashboard/SettingsTab";
import { getOrganizerToken } from "@/lib/api";

const Dashboard = () => {
  const [activeTab, setActiveTab] = useState("dashboard");
  const [showCreateModal, setShowCreateModal] = useState(false);
  const token = getOrganizerToken();

  const handleCreateEvent = () => {
    setActiveTab("events");
    setShowCreateModal(true);
  };

  const renderContent = () => {
    switch (activeTab) {
      case "dashboard":
        return <DashboardOverview onCreateEvent={handleCreateEvent} />;
      case "events":
        return (
          <EventsTab 
            onCreateEvent={() => setShowCreateModal(true)} 
            showCreateModal={showCreateModal}
            setShowCreateModal={setShowCreateModal}
          />
        );
      case "transactions":
        return <TransactionsTab />;
      case "polls":
        return <PollsTab />;
      case "settings":
        return <SettingsTab />;
      default:
        return <DashboardOverview onCreateEvent={handleCreateEvent} />;
    }
  };

  if (!token) {
    return (
      <div className="min-h-screen bg-muted/30 flex items-center justify-center p-4">
        <div className="max-w-md bg-card border border-border rounded-xl p-6 text-center space-y-4">
          <h1 className="text-2xl font-bold text-foreground">Organizer Login Required</h1>
          <p className="text-muted-foreground">Sign in to load your real events, earnings, polls, and transactions.</p>
          <Button asChild>
            <Link to="/login">Go to Login</Link>
          </Button>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-muted/30">
      <DashboardSidebar activeTab={activeTab} onTabChange={setActiveTab} />
      
      {/* Main Content */}
      <main className="lg:pl-64 pt-16 lg:pt-0">
        <div className="p-6 lg:p-8">
          {renderContent()}
        </div>
      </main>
    </div>
  );
};

export default Dashboard;
