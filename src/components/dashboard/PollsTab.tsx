import { useState, useMemo, useEffect } from "react";
import { motion } from "framer-motion";
import { Search, ArrowUpDown, Trophy, Copy } from "lucide-react";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, Cell } from "recharts";
import { cn } from "@/lib/utils";
import { toast } from "sonner";
import { api, getOrganizerToken } from "@/lib/api";

type SortOption = "highest" | "lowest";

interface NomineeRow {
  id: string;
  name: string;
  code: string;
  category: string;
  event: string;
  votes: number;
  isLeading: boolean;
}

interface CategoryBarRow {
  category: string;
  votes: number;
  event: string;
}

interface PollsApiResponse {
  success?: boolean;
  data: NomineeRow[];
  category_chart?: CategoryBarRow[];
}

const BAR_COLORS = ["hsl(var(--foreground))", "hsl(24 95% 53%)", "hsl(142 76% 36%)", "hsl(221 83% 53%)", "hsl(280 65% 48%)"];

export const PollsTab = () => {
  const [searchQuery, setSearchQuery] = useState("");
  const [sortOption, setSortOption] = useState<SortOption>("highest");
  const [allNominees, setAllNominees] = useState<NomineeRow[]>([]);
  const [categoryChart, setCategoryChart] = useState<CategoryBarRow[]>([]);

  useEffect(() => {
    api<PollsApiResponse>("/api/organizer/polls", { token: getOrganizerToken() })
      .then((response) => {
        setAllNominees(response.data ?? []);
        setCategoryChart(response.category_chart ?? []);
      })
      .catch((error) => toast.error(error instanceof Error ? error.message : "Unable to load polls"));
  }, []);

  const filteredAndSortedNominees = useMemo(() => {
    const filtered = allNominees.filter((nominee) => {
      const query = searchQuery.toLowerCase();
      return (
        nominee.name.toLowerCase().includes(query) ||
        nominee.code.toLowerCase().includes(query) ||
        nominee.category.toLowerCase().includes(query)
      );
    });

    filtered.sort((a, b) => {
      if (sortOption === "highest") return b.votes - a.votes;
      return a.votes - b.votes;
    });

    return filtered;
  }, [searchQuery, sortOption, allNominees]);

  const copyCode = (code: string) => {
    navigator.clipboard.writeText(code);
    toast.success("Code copied to clipboard");
  };

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-2xl font-bold text-foreground">Polls</h2>
        <p className="text-muted-foreground mt-1">Standings for your current live event, by category and nominee</p>
      </div>

      {categoryChart.length > 0 && (
        <motion.div
          initial={{ opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          className="bg-card border border-border rounded-xl p-6"
        >
          <h3 className="text-lg font-semibold text-foreground mb-1">Votes by category</h3>
          <p className="text-sm text-muted-foreground mb-4">Total votes cast in each category (live program)</p>
          <div className="h-[280px] w-full min-w-0">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={categoryChart} margin={{ top: 8, right: 8, left: 0, bottom: 48 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="hsl(var(--border))" vertical={false} />
                <XAxis
                  dataKey="category"
                  stroke="hsl(var(--muted-foreground))"
                  fontSize={11}
                  interval={0}
                  angle={-25}
                  textAnchor="end"
                  height={70}
                />
                <YAxis stroke="hsl(var(--muted-foreground))" fontSize={12} allowDecimals={false} />
                <Tooltip
                  contentStyle={{
                    backgroundColor: "hsl(var(--card))",
                    border: "1px solid hsl(var(--border))",
                    borderRadius: "8px",
                  }}
                  formatter={(value: number) => [value.toLocaleString(), "Votes"]}
                  labelFormatter={(label) => `Category: ${label}`}
                />
                <Bar dataKey="votes" radius={[6, 6, 0, 0]} maxBarSize={56}>
                  {categoryChart.map((_, i) => (
                    <Cell key={i} fill={BAR_COLORS[i % BAR_COLORS.length]} />
                  ))}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          </div>
        </motion.div>
      )}

      <div className="sticky top-0 z-10 bg-background py-4 -mx-6 px-6 lg:-mx-8 lg:px-8 border-b border-border">
        <div className="flex flex-col sm:flex-row gap-4">
          <div className="relative flex-1">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
            <Input
              placeholder="Search by nominee, code, or category"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="pl-10"
            />
          </div>
          <Select value={sortOption} onValueChange={(v) => setSortOption(v as SortOption)}>
            <SelectTrigger className="w-full sm:w-[200px]">
              <ArrowUpDown className="w-4 h-4 mr-2" />
              <SelectValue placeholder="Sort by" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="highest">Highest Votes → Lowest</SelectItem>
              <SelectItem value="lowest">Lowest Votes → Highest</SelectItem>
            </SelectContent>
          </Select>
        </div>
      </div>

      <div className="bg-card border border-border rounded-xl overflow-hidden">
        <div className="hidden md:grid md:grid-cols-5 gap-4 p-4 bg-muted/50 border-b border-border text-sm font-medium text-muted-foreground">
          <div>Nominee Name</div>
          <div>Unique Code</div>
          <div>Category</div>
          <div>Event Name</div>
          <div className="text-right">Total Votes</div>
        </div>

        <div className="divide-y divide-border">
          {filteredAndSortedNominees.map((nominee, index) => (
            <motion.div
              key={nominee.id}
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.2, delay: index * 0.02 }}
              className={cn("p-4 hover:bg-muted/30 transition-colors", nominee.isLeading && "bg-primary/5")}
            >
              <div className="md:hidden space-y-3">
                <div className="flex items-start justify-between">
                  <div className="flex items-center gap-3">
                    {nominee.isLeading && (
                      <div className="w-8 h-8 rounded-full bg-primary flex items-center justify-center">
                        <Trophy className="w-4 h-4 text-primary-foreground" />
                      </div>
                    )}
                    <div>
                      <p className={cn("font-medium text-foreground", nominee.isLeading && "font-bold")}>{nominee.name}</p>
                      <div className="flex items-center gap-2 mt-1">
                        <code className="text-xs bg-muted px-2 py-0.5 rounded">{nominee.code}</code>
                        <button
                          type="button"
                          onClick={() => copyCode(nominee.code)}
                          className="text-muted-foreground hover:text-foreground"
                        >
                          <Copy className="w-3 h-3" />
                        </button>
                        {nominee.isLeading && (
                          <span className="text-xs bg-primary/10 text-primary px-2 py-0.5 rounded-full font-medium">
                            Leading
                          </span>
                        )}
                      </div>
                    </div>
                  </div>
                  <div className="text-right">
                    <motion.p
                      key={nominee.votes}
                      initial={{ scale: 1.1 }}
                      animate={{ scale: 1 }}
                      className="text-xl font-bold text-foreground"
                    >
                      {nominee.votes.toLocaleString()}
                    </motion.p>
                    <p className="text-xs text-muted-foreground">votes</p>
                  </div>
                </div>
                <div className="text-sm text-muted-foreground">
                  <p>{nominee.category}</p>
                  <p className="text-xs">{nominee.event}</p>
                </div>
              </div>

              <div className="hidden md:grid md:grid-cols-5 gap-4 items-center">
                <div className="flex items-center gap-3">
                  {nominee.isLeading && (
                    <div className="w-8 h-8 rounded-full bg-primary flex items-center justify-center shrink-0">
                      <Trophy className="w-4 h-4 text-primary-foreground" />
                    </div>
                  )}
                  <div>
                    <p className={cn("font-medium text-foreground", nominee.isLeading && "font-bold")}>{nominee.name}</p>
                    {nominee.isLeading && (
                      <span className="text-xs bg-primary/10 text-primary px-2 py-0.5 rounded-full font-medium">
                        Leading
                      </span>
                    )}
                  </div>
                </div>

                <div className="flex items-center gap-2">
                  <code className="text-sm bg-muted px-2 py-1 rounded">{nominee.code}</code>
                  <button
                    type="button"
                    onClick={() => copyCode(nominee.code)}
                    className="text-muted-foreground hover:text-foreground"
                  >
                    <Copy className="w-3.5 h-3.5" />
                  </button>
                </div>

                <div className="text-sm text-muted-foreground">{nominee.category}</div>

                <div className="text-sm text-muted-foreground">{nominee.event}</div>

                <div className="text-right">
                  <motion.p
                    key={nominee.votes}
                    initial={{ scale: 1.05 }}
                    animate={{ scale: 1 }}
                    className="text-lg font-bold text-foreground"
                  >
                    {nominee.votes.toLocaleString()}
                  </motion.p>
                </div>
              </div>
            </motion.div>
          ))}
        </div>

        {filteredAndSortedNominees.length === 0 && (
          <div className="p-8 text-center text-muted-foreground">
            {allNominees.length === 0
              ? "No live event or nominees yet. Go live with an event and add nominees to see polls here."
              : "No nominees match your search."}
          </div>
        )}
      </div>
    </div>
  );
};
