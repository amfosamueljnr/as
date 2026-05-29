import "dotenv/config";
import express from "express";
import cors from "cors";
import bodyParser from "body-parser";
import bcrypt from "bcryptjs";
import jwt from "jsonwebtoken";
import { randomUUID } from "node:crypto";
import { z } from "zod";

const app = express();
const PORT = Number(process.env.PORT || 3001);
const JWT_SECRET = process.env.JWT_SECRET || "dev-only-change-me-minimum-32-characters";
const ADMIN_EMAIL = process.env.ADMIN_EMAIL || "admin@astrovotes.com";
const ADMIN_PASSWORD = process.env.ADMIN_PASSWORD || "admin123";
const PLATFORM_FEE_RATE = 0.1;
const now = () => new Date().toISOString();
const money = (value) => Number(value).toFixed(2);
const hash = bcrypt.hashSync(ADMIN_PASSWORD, 10);

app.use(cors({ origin: process.env.FRONTEND_ORIGIN || true, credentials: true }));
app.use(bodyParser.json({ limit: "50mb" }));
app.use(bodyParser.urlencoded({ limit: "50mb", extended: true }));

const db = {
  users: [
    {
      id: "00000000-0000-4000-8000-000000000001",
      email: ADMIN_EMAIL,
      password_hash: hash,
      user_type: "super_admin",
      created_at: now(),
      updated_at: now(),
      last_login: null,
    },
  ],
  organizers: [],
  events: [],
  event_options: [],
  votes: [],
  payment_logs: [],
  admin_logs: [],
  withdrawal_requests: [],
};

const signToken = (user) =>
  jwt.sign({ sub: user.id, email: user.email, role: user.user_type }, JWT_SECRET, { expiresIn: process.env.JWT_EXPIRATION || "24h" });

const auth = (roles) => (req, res, next) => {
  const token = (req.headers.authorization || "").replace(/^Bearer\s+/i, "");
  if (!token) return res.status(401).json({ success: false, message: "Missing authorization token" });
  try {
    const payload = jwt.verify(token, JWT_SECRET);
    if (!roles.includes(payload.role)) return res.status(403).json({ success: false, message: "Insufficient permissions" });
    req.user = payload;
    next();
  } catch {
    res.status(401).json({ success: false, message: "Invalid or expired token" });
  }
};

const logAdmin = (req, action, action_type, target_type = null, target_id = null, details = null) => {
  db.admin_logs.unshift({
    id: randomUUID(),
    admin_email: req.user?.email || ADMIN_EMAIL,
    action,
    action_type,
    target_type,
    target_id,
    details,
    ip_address: req.ip,
    created_at: now(),
  });
};

const eventOptions = (eventId) => db.event_options.filter((option) => option.event_id === eventId).sort((a, b) => a.order - b.order);

const normalizeCategoryList = (categories, fallbackCategory) => {
  const from = categories?.length ? categories : [fallbackCategory || "General"];
  const seen = new Set();
  const out = [];
  for (const c of from) {
    const t = String(c ?? "").trim();
    if (!t || seen.has(t)) continue;
    seen.add(t);
    out.push(t);
  }
  return out.length ? out : ["General"];
};

/** Prefer explicit fields so category titles can contain " - " without breaking grouping. */
const optionCategoryName = (option, event) => {
  if (option.category_name != null && String(option.category_name).trim()) return String(option.category_name).trim();
  if (option.option_text.includes(" - ")) return option.option_text.split(" - ", 2)[0].trim();
  return String(event.category || "General").trim();
};
const optionNomineeName = (option, event) => {
  if (option.nominee_name != null && String(option.nominee_name).trim()) return String(option.nominee_name).trim();
  if (option.option_text.includes(" - ")) return option.option_text.split(" - ", 2)[1].trim();
  return String(option.option_text).trim();
};

const groupCategories = (event) => {
  const catOrder = normalizeCategoryList(event.categories, event.category);
  const groups = new Map();
  catOrder.forEach((c) => groups.set(c, []));
  eventOptions(event.id).forEach((option) => {
    const category = optionCategoryName(option, event);
    const nominee = optionNomineeName(option, event);
    if (!groups.has(category)) groups.set(category, []);
    groups.get(category).push({
      id: option.id,
      name: nominee,
      code: option.id.slice(0, 8).toUpperCase(),
      votes: option.vote_count,
      photoUrl: option.photo_url || null,
    });
  });
  const seen = new Set();
  const ordered = [];
  for (const name of catOrder) {
    if (groups.has(name)) {
      ordered.push({ name, nominees: groups.get(name) });
      seen.add(name);
    }
  }
  for (const [name, nominees] of groups.entries()) {
    if (!seen.has(name)) ordered.push({ name, nominees });
  }
  return ordered;
};

const voteQuantity = (vote) => (typeof vote.quantity === "number" && vote.quantity > 0 ? vote.quantity : 1);

const chartVotesLast7Days = (votes) => {
  const slots = [];
  const now = new Date();
  for (let i = 6; i >= 0; i--) {
    const d = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate() - i));
    const key = d.toISOString().slice(0, 10);
    slots.push({ day: key.slice(5), votes: 0, _key: key });
  }
  votes.forEach((vote) => {
    if (vote.payment_status !== "completed") return;
    const key = vote.created_at.slice(0, 10);
    const slot = slots.find((s) => s._key === key);
    if (slot) slot.votes += voteQuantity(vote);
  });
  return slots.map(({ day, votes }) => ({ day, votes: Math.round(votes) }));
};
const eventForUi = (event) => ({
  id: event.id,
  name: event.title,
  title: event.title,
  description: event.description,
  startDate: event.started_at?.slice(0, 10) || event.created_at.slice(0, 10),
  endDate: event.program_ends_at ? event.program_ends_at.slice(0, 10) : event.ended_at?.slice(0, 10) || "",
  programEndsAt: event.program_ends_at || null,
  status: event.status,
  pricePerVote: Number(event.vote_price),
  vote_price: money(event.vote_price),
  total_votes: event.total_votes,
  total_revenue: money(event.total_revenue),
  categories: groupCategories(event),
});
const optionLookup = (code) => db.event_options.find((option) => option.id.toUpperCase().startsWith(code.toUpperCase()) || option.id === code);
const purgeEventData = (eventId) => {
  const event = db.events.find((item) => item.id === eventId);
  if (!event) return null;
  const voteIds = new Set(db.votes.filter((vote) => vote.event_id === eventId).map((vote) => vote.id));
  db.organizers.forEach((organizer) => {
    if (organizer.current_live_event_id === eventId) organizer.current_live_event_id = null;
  });
  db.payment_logs = db.payment_logs.filter((log) => log.event_id !== eventId && !voteIds.has(log.vote_id));
  db.votes = db.votes.filter((vote) => vote.event_id !== eventId);
  db.event_options = db.event_options.filter((option) => option.event_id !== eventId);
  db.events = db.events.filter((item) => item.id !== eventId);
  return event;
};

/** Remove live events whose program end time has passed (same data cleanup as manual end). */
const purgeExpiredPrograms = () => {
  const t = Date.now();
  for (const event of [...db.events]) {
    if (event.status !== "live" || !event.program_ends_at) continue;
    if (Date.parse(event.program_ends_at) <= t) purgeEventData(event.id);
  }
};

app.get("/api/health", (_req, res) => res.json({ success: true, service: "astrovotes-api", timestamp: now() }));

app.post("/api/admin/login", (req, res) => {
  const body = z.object({ email: z.string().email(), password: z.string().min(1) }).safeParse(req.body);
  if (!body.success) return res.status(400).json({ success: false, message: "Valid email and password are required" });
  const user = db.users.find((item) => item.email === body.data.email && item.user_type === "super_admin");
  if (!user || !bcrypt.compareSync(body.data.password, user.password_hash)) {
    return res.status(401).json({ success: false, message: "Invalid admin credentials" });
  }
  user.last_login = now();
  const token = signToken(user);
  db.admin_logs.unshift({ id: randomUUID(), admin_email: user.email, action: "login", action_type: "login", target_type: null, target_id: null, details: null, ip_address: req.ip, created_at: now() });
  res.json({ success: true, token, user: { id: user.id, email: user.email, user_type: user.user_type }, expires_in: "24h" });
});

app.post("/api/organizer/login", (req, res) => {
  const body = z.object({ email: z.string().trim().toLowerCase().email(), password: z.string().min(1) }).safeParse(req.body);
  if (!body.success) return res.status(400).json({ success: false, message: "Valid email and password are required" });
  const user = db.users.find((item) => item.email === body.data.email && item.user_type === "organizer");
  if (!user || !bcrypt.compareSync(body.data.password, user.password_hash)) {
    return res.status(401).json({ success: false, message: "Invalid organizer credentials" });
  }
  user.last_login = now();
  res.json({ success: true, token: signToken(user), user: { id: user.id, email: user.email, user_type: user.user_type } });
});

app.post("/api/organizer/signup", (req, res) => {
  const body = z
    .object({
      name: z.string().trim().min(1),
      email: z.string().trim().toLowerCase().email(),
      phone: z
        .union([z.string(), z.undefined(), z.null()])
        .optional()
        .transform((v) => {
          if (v == null || typeof v !== "string") return undefined;
          const t = v.trim();
          return t.length ? t : undefined;
        }),
      password: z.string().min(6),
    })
    .safeParse(req.body);
  if (!body.success) return res.status(400).json({ success: false, message: "Name, valid email, and 6+ character password are required" });
  if (db.users.some((user) => user.email === body.data.email)) return res.status(409).json({ success: false, message: "Email already exists" });
  const id = randomUUID();
  const user = { id, email: body.data.email, password_hash: bcrypt.hashSync(body.data.password, 10), user_type: "organizer", created_at: now(), updated_at: now(), last_login: now() };
  db.users.push(user);
  db.organizers.push({ id, business_name: body.data.name, description: null, phone: body.data.phone || null, current_live_event_id: null, total_earnings: 0, total_withdrawn: 0, created_at: now(), updated_at: now() });
  res.status(201).json({ success: true, token: signToken(user), user: { id, email: user.email, user_type: user.user_type } });
});

app.get("/api/events", (_req, res) => {
  const events = db.events.filter((event) => event.status === "live").map(eventForUi);
  res.json({ success: true, data: events, pagination: { page: 1, limit: events.length, total: events.length } });
});

app.get("/api/events/:id", (req, res) => {
  const event = db.events.find((item) => item.id === req.params.id);
  if (!event || event.status !== "live") return res.status(404).json({ success: false, message: "Live event not found" });
  res.json({ success: true, data: eventForUi(event) });
});

app.get("/api/events/:id/results", (req, res) => {
  const event = db.events.find((item) => item.id === req.params.id);
  if (!event) return res.status(404).json({ success: false, message: "Event not found" });
  res.json({ success: true, data: { event_id: event.id, total_votes: event.total_votes, options: eventOptions(event.id) } });
});

app.get("/api/nominees/:code", (req, res) => {
  const option = optionLookup(req.params.code);
  if (!option) return res.status(404).json({ success: false, message: "Nominee code not found" });
  const event = db.events.find((item) => item.id === option.event_id && item.status === "live");
  if (!event) return res.status(404).json({ success: false, message: "Nominee is not attached to a live event" });
  const category = optionCategoryName(option, event);
  const nominee = optionNomineeName(option, event);
  res.json({ success: true, data: { event_id: event.id, option_id: option.id, code: option.id.slice(0, 8).toUpperCase(), name: nominee, category, event: event.title, pricePerVote: Number(event.vote_price), votes: option.vote_count, photoUrl: option.photo_url || null } });
});

app.post("/api/votes", (req, res) => {
  const body = z.object({
    event_id: z.string().uuid(),
    option_id: z.string().uuid(),
    voter_email: z.string().email(),
    voter_phone: z.string().optional(),
    quantity: z.number().int().min(1).max(1000).optional().default(1),
    force_success: z.boolean().optional(),
  }).safeParse(req.body);
  if (!body.success) return res.status(400).json({ success: false, message: "Invalid vote payload" });

  const event = db.events.find((item) => item.id === body.data.event_id && item.status === "live");
  if (!event) return res.status(400).json({ success: false, message: "Event must exist and be live" });
  const organizer = db.organizers.find((item) => item.id === event.organizer_id);
  if (organizer?.current_live_event_id !== event.id) return res.status(400).json({ success: false, message: "Organizer live event validation failed" });
  const option = db.event_options.find((item) => item.id === body.data.option_id && item.event_id === event.id);
  if (!option) return res.status(400).json({ success: false, message: "Option does not belong to event" });
  if (db.votes.some((vote) => vote.event_id === event.id && vote.voter_email === body.data.voter_email)) {
    return res.status(409).json({ success: false, message: "This email has already voted in this event" });
  }

  const quantity = body.data.quantity;
  const votePrice = Number(event.vote_price) * quantity;
  const platformFee = votePrice * PLATFORM_FEE_RATE;
  const organizerEarnings = votePrice - platformFee;
  const vote = {
    id: randomUUID(),
    event_id: event.id,
    option_id: option.id,
    voter_email: body.data.voter_email,
    voter_phone: body.data.voter_phone || null,
    vote_price: votePrice,
    platform_fee: platformFee,
    organizer_earnings: organizerEarnings,
    payment_reference: null,
    payment_status: "pending",
    payment_method: "simulated",
    created_at: now(),
    updated_at: now(),
    quantity,
  };
  db.votes.push(vote);

  const success = typeof body.data.force_success === "boolean" ? body.data.force_success : Math.random() < 0.9;
  const reference = `SIM_${Date.now()}_${randomUUID().slice(0, 8)}`;
  vote.payment_reference = reference;
  vote.payment_status = success ? "completed" : "failed";
  vote.updated_at = now();
  db.payment_logs.unshift({ id: randomUUID(), vote_id: vote.id, voter_email: vote.voter_email, amount: votePrice, payment_reference: reference, status: vote.payment_status, event_id: event.id, created_at: now(), updated_at: now(), processed_at: now() });

  if (!success) return res.status(402).json({ success: false, message: "Simulated payment failed", vote_id: vote.id, payment_reference: reference });

  event.total_votes += quantity;
  event.total_revenue += votePrice;
  event.updated_at = now();
  option.vote_count += quantity;
  organizer.total_earnings += organizerEarnings;
  organizer.updated_at = now();

  res.status(201).json({
    success: true,
    message: "Vote recorded successfully",
    vote_id: vote.id,
    payment_reference: reference,
    vote_price: money(votePrice),
    platform_fee: money(platformFee),
    organizer_earnings: money(organizerEarnings),
    currency: "GHS",
    timestamp: now(),
  });
});

app.get("/api/votes/:voter_email", (req, res) => {
  res.json({ success: true, data: db.votes.filter((vote) => vote.voter_email === req.params.voter_email) });
});

app.get("/api/organizer/events", auth(["organizer"]), (req, res) => {
  const status = req.query.status;
  const events = db.events.filter((event) => event.organizer_id === req.user.sub && (!status || event.status === status)).map(eventForUi);
  res.json({ success: true, data: events });
});

app.post("/api/events", auth(["organizer"]), (req, res) => {
  const body = z.object({
    title: z.string().min(1),
    description: z.string().optional(),
    vote_price: z.coerce.number().positive(),
    category: z.string().optional(),
    categories: z.array(z.string()).optional().default([]),
    options: z.array(z.string().min(1)).optional().default([]),
    start_live: z.boolean().optional().default(false),
    program_ends_at: z.string().datetime({ offset: true }).optional(),
  }).safeParse(req.body);
  if (!body.success) return res.status(400).json({ success: false, message: "Title and vote price are required" });
  const organizer = db.organizers.find((item) => item.id === req.user.sub);
  if (!organizer) return res.status(404).json({ success: false, message: "Organizer profile not found" });
  if (body.data.start_live && organizer.current_live_event_id) return res.status(409).json({ success: false, message: "You can only have one live event at a time" });
  if (body.data.start_live) {
    if (!body.data.program_ends_at) return res.status(400).json({ success: false, message: "Program end date and time are required for a live event" });
    if (Date.parse(body.data.program_ends_at) <= Date.now()) {
      return res.status(400).json({ success: false, message: "Program end time must be in the future" });
    }
  }

  const event = {
    id: randomUUID(),
    organizer_id: req.user.sub,
    title: body.data.title,
    description: body.data.description || null,
    event_type: "poll",
    vote_price: body.data.vote_price,
    platform_fee_amount: body.data.vote_price * PLATFORM_FEE_RATE,
    organizer_payout_amount: body.data.vote_price * (1 - PLATFORM_FEE_RATE),
    status: body.data.start_live ? "live" : "draft",
    category: normalizeCategoryList(body.data.categories, body.data.category)[0] || "General",
    category_color: "#f97316",
    category_icon: null,
    categories: normalizeCategoryList(body.data.categories, body.data.category),
    created_at: now(),
    updated_at: now(),
    started_at: body.data.start_live ? now() : null,
    ended_at: null,
    program_ends_at: body.data.program_ends_at || null,
    total_votes: 0,
    total_revenue: 0,
    image_url: null,
  };
  db.events.unshift(event);
  body.data.options.forEach((option, index) => db.event_options.push({ id: randomUUID(), event_id: event.id, option_text: option, photo_url: null, order: index + 1, vote_count: 0, created_at: now() }));
  if (body.data.start_live) organizer.current_live_event_id = event.id;
  res.status(201).json({ success: true, data: eventForUi(event) });
});

app.post("/api/organizer/events/:id/options", auth(["organizer"]), (req, res) => {
  try {
    const body = z.object({
      category: z.string().trim().min(1),
      name: z.string().trim().min(1),
    }).safeParse(req.body);
    if (!body.success) {
      console.error("Validation error:", body.error);
      return res.status(400).json({ success: false, message: "Category and nominee name are required", errors: body.error.errors });
    }
    const event = db.events.find((item) => item.id === req.params.id && item.organizer_id === req.user.sub);
    if (!event) return res.status(404).json({ success: false, message: "Event not found" });
    const allowedCategories = normalizeCategoryList(event.categories, event.category);
    if (!allowedCategories.includes(body.data.category)) {
      return res.status(400).json({ success: false, message: "Nominee category must match one of this event's categories" });
    }
    const option = {
      id: randomUUID(),
      event_id: event.id,
      option_text: `${body.data.category} - ${body.data.name}`,
      category_name: body.data.category,
      nominee_name: body.data.name,
      photo_url: null,
      order: eventOptions(event.id).length + 1,
      vote_count: 0,
      created_at: now(),
    };
    db.event_options.push(option);
    res.status(201).json({ success: true, data: eventForUi(event), option });
  } catch (error) {
    console.error("Error adding nominee:", error);
    res.status(500).json({ success: false, message: "Failed to add nominee", error: error instanceof Error ? error.message : "Unknown error" });
  }
});

app.get("/api/organizer/events/:id", auth(["organizer"]), (req, res) => {
  const event = db.events.find((item) => item.id === req.params.id && item.organizer_id === req.user.sub);
  if (!event) return res.status(404).json({ success: false, message: "Event not found" });
  res.json({ success: true, data: eventForUi(event) });
});

app.patch("/api/organizer/events/:id", auth(["organizer"]), (req, res) => {
  const event = db.events.find((item) => item.id === req.params.id && item.organizer_id === req.user.sub);
  if (!event) return res.status(404).json({ success: false, message: "Event not found" });
  if (event.status === "ended") return res.status(409).json({ success: false, message: "Ended events cannot be edited" });
  ["title", "description", "category"].forEach((key) => {
    if (req.body[key] !== undefined) event[key] = req.body[key];
  });
  if (req.body.program_ends_at !== undefined) {
    const ends = req.body.program_ends_at;
    if (ends === null || ends === "") {
      if (event.status === "live") return res.status(400).json({ success: false, message: "Live events must keep a program end time" });
      event.program_ends_at = null;
    } else {
      const parsed = z.string().datetime({ offset: true }).safeParse(ends);
      if (!parsed.success) return res.status(400).json({ success: false, message: "Invalid program end time" });
      if (event.status === "live" && Date.parse(parsed.data) <= Date.now()) {
        return res.status(400).json({ success: false, message: "Program end time must be in the future for live events" });
      }
      event.program_ends_at = parsed.data;
    }
  }
  if (Array.isArray(req.body.categories)) event.categories = normalizeCategoryList(req.body.categories.filter(Boolean), event.category);
  if (event.status !== "live" && req.body.vote_price !== undefined) {
    const price = Number(req.body.vote_price);
    if (price > 0) {
      event.vote_price = price;
      event.platform_fee_amount = price * PLATFORM_FEE_RATE;
      event.organizer_payout_amount = price * (1 - PLATFORM_FEE_RATE);
    }
  }
  event.updated_at = now();
  res.json({ success: true, data: eventForUi(event) });
});

app.post("/api/organizer/events/:id/start", auth(["organizer"]), (req, res) => {
  const organizer = db.organizers.find((item) => item.id === req.user.sub);
  const event = db.events.find((item) => item.id === req.params.id && item.organizer_id === req.user.sub);
  if (!event) return res.status(404).json({ success: false, message: "Event not found" });
  if (organizer.current_live_event_id && organizer.current_live_event_id !== event.id) return res.status(409).json({ success: false, message: "You can only have one live event at a time" });
  if (!event.program_ends_at || Number.isNaN(Date.parse(event.program_ends_at)) || Date.parse(event.program_ends_at) <= Date.now()) {
    return res.status(400).json({ success: false, message: "Set a future program end time on the event before going live" });
  }
  event.status = "live";
  event.started_at = event.started_at || now();
  event.updated_at = now();
  organizer.current_live_event_id = event.id;
  res.json({ success: true, data: eventForUi(event) });
});

app.post("/api/organizer/events/:id/end", auth(["organizer"]), (req, res) => {
  const organizer = db.organizers.find((item) => item.id === req.user.sub);
  const event = db.events.find((item) => item.id === req.params.id && item.organizer_id === req.user.sub);
  if (!event) return res.status(404).json({ success: false, message: "Event not found" });
  if (organizer.current_live_event_id === event.id) organizer.current_live_event_id = null;
  purgeEventData(event.id);
  res.json({ success: true, message: "Event ended and deleted from backend", deleted_event_id: event.id, deleted_event_name: event.title });
});

app.get("/api/organizer/events/:id/votes", auth(["organizer"]), (req, res) => {
  const event = db.events.find((item) => item.id === req.params.id && item.organizer_id === req.user.sub);
  if (!event) return res.status(404).json({ success: false, message: "Event not found" });
  res.json({ success: true, data: { event: eventForUi(event), options: eventOptions(event.id) } });
});

app.get("/api/organizer/dashboard", auth(["organizer"]), (req, res) => {
  const organizer = db.organizers.find((item) => item.id === req.user.sub);
  const liveEvents = db.events.filter((event) => event.organizer_id === req.user.sub && event.status === "live");
  const liveIds = new Set(liveEvents.map((e) => e.id));
  const votes = db.votes.filter((vote) => liveIds.has(vote.event_id) && vote.payment_status === "completed");
  const options = liveEvents.flatMap((event) => eventOptions(event.id).map((option) => ({ ...option, event_id: event.id, eventTitle: event.title })));
  const topPerformers = options
    .sort((a, b) => b.vote_count - a.vote_count)
    .slice(0, 5)
    .map((option) => {
      const ev = liveEvents.find((e) => e.id === option.event_id);
      return { name: optionNomineeName(option, ev), votes: option.vote_count };
    });
  const liveTotalVotes = liveEvents.reduce((sum, e) => sum + e.total_votes, 0);
  const liveTotalReceived = liveEvents.reduce((sum, e) => sum + e.total_revenue, 0);
  const liveNetShare = liveEvents.reduce((sum, e) => sum + e.total_revenue * (1 - PLATFORM_FEE_RATE), 0);
  res.json({
    success: true,
    data: {
      stats: {
        total_votes: liveTotalVotes,
        total_received: liveTotalReceived,
        net_amount: liveNetShare,
        wallet_balance: organizer.total_earnings - organizer.total_withdrawn,
      },
      active_event: liveEvents[0] ? eventForUi(liveEvents[0]) : null,
      chart: chartVotesLast7Days(votes),
      topPerformers,
      recentActivities: votes.slice(-6).reverse().map((vote) => {
        const opt = db.event_options.find((o) => o.id === vote.option_id);
        const ev = db.events.find((e) => e.id === vote.event_id);
        const label = opt && ev ? optionNomineeName(opt, ev) : "nominee";
        return { text: `Vote received for ${label}`, time: vote.created_at.slice(0, 10) };
      }),
    },
  });
});

app.get("/api/organizer/earnings", auth(["organizer"]), (req, res) => {
  const organizer = db.organizers.find((item) => item.id === req.user.sub);
  const events = db.events.filter((event) => event.organizer_id === req.user.sub);
  const transactions = db.payment_logs.filter((log) => events.some((event) => event.id === log.event_id)).map((log) => ({
    id: log.payment_reference,
    date: log.created_at.slice(0, 10),
    amount: `GHS ${money(log.amount)}`,
    type: "Vote",
    status: log.status,
  }));
  db.withdrawal_requests.filter((item) => item.organizer_id === req.user.sub).forEach((wd) => transactions.push({ id: wd.id, date: wd.created_at.slice(0, 10), amount: `GHS ${money(wd.amount)}`, type: "Withdrawal", status: wd.status === "approved" ? "completed" : wd.status }));
  res.json({ success: true, data: { total_gross: events.reduce((sum, event) => sum + event.total_revenue, 0), net_amount: organizer.total_earnings, total_withdrawn: organizer.total_withdrawn, available_balance: organizer.total_earnings - organizer.total_withdrawn, transactions } });
});

app.post("/api/organizer/payout-request", auth(["organizer"]), (req, res) => {
  const body = z.object({ amount: z.coerce.number().positive(), network: z.string().min(1), phone_number: z.string().min(1) }).safeParse(req.body);
  if (!body.success) return res.status(400).json({ success: false, message: "Amount, network, and phone number are required" });
  const organizer = db.organizers.find((item) => item.id === req.user.sub);
  const available = organizer.total_earnings - organizer.total_withdrawn;
  if (body.data.amount > available) return res.status(400).json({ success: false, message: "Insufficient available balance" });
  const request = { id: randomUUID(), organizer_id: req.user.sub, amount: body.data.amount, network: body.data.network, phone_number: body.data.phone_number, status: "pending", created_at: now(), updated_at: now() };
  db.withdrawal_requests.unshift(request);
  res.status(201).json({ success: true, data: request });
});

app.get("/api/organizer/polls", auth(["organizer"]), (req, res) => {
  const events = db.events.filter((event) => event.organizer_id === req.user.sub && event.status === "live");
  const rows = events.flatMap((event) => {
    const categories = groupCategories(event);
    return categories.flatMap((category) => {
      const max = Math.max(...category.nominees.map((nominee) => nominee.votes), 0);
      return category.nominees.map((nominee) => ({
        id: nominee.id,
        name: nominee.name,
        code: nominee.code,
        category: category.name,
        event: event.title,
        votes: nominee.votes,
        isLeading: nominee.votes === max && max > 0,
      }));
    });
  });
  const category_chart = events.flatMap((event) => {
    const categories = groupCategories(event);
    return categories.map((category) => ({
      category: category.name,
      votes: category.nominees.reduce((sum, n) => sum + n.votes, 0),
      event: event.title,
    }));
  });
  res.json({ success: true, data: rows, category_chart });
});

app.get("/api/admin/dashboard", auth(["super_admin"]), (req, res) => {
  logAdmin(req, "viewed_dashboard", "view");
  res.json({
    success: true,
    data: {
      stats: {
        total_creators: db.organizers.length,
        total_events: db.events.length,
        total_votes: db.events.reduce((sum, event) => sum + event.total_votes, 0),
        total_revenue: db.events.reduce((sum, event) => sum + event.total_revenue, 0),
      },
      recentActivity: db.admin_logs.slice(0, 10).map((log) => ({ id: log.id, action: log.action, details: log.target_type || "Admin activity", time: log.created_at.slice(0, 19).replace("T", " ") })),
    },
  });
});

app.get("/api/admin/events", auth(["super_admin"]), (req, res) => {
  logAdmin(req, "viewed_events", "view");
  const rows = db.events
    .filter((event) => !req.query.status || event.status === req.query.status)
    .map((event) => ({ ...eventForUi(event), creator: db.organizers.find((org) => org.id === event.organizer_id)?.business_name || "Unknown" }));
  res.json({ success: true, data: rows });
});

app.get("/api/admin/events/:id", auth(["super_admin"]), (req, res) => {
  const event = db.events.find((item) => item.id === req.params.id);
  if (!event) return res.status(404).json({ success: false, message: "Event not found" });
  logAdmin(req, "viewed_event", "view", "event", event.id);
  res.json({
    success: true,
    data: {
      ...eventForUi(event),
      creator: db.organizers.find((org) => org.id === event.organizer_id)?.business_name || "Unknown",
      votes: db.votes.filter((vote) => vote.event_id === event.id),
      payment_logs: db.payment_logs.filter((log) => log.event_id === event.id),
    },
  });
});

app.post("/api/admin/events/:id/end", auth(["super_admin"]), (req, res) => {
  const event = db.events.find((item) => item.id === req.params.id);
  if (!event) return res.status(404).json({ success: false, message: "Event not found" });
  logAdmin(req, "ended_event", "update", "event", event.id);
  purgeEventData(event.id);
  res.json({ success: true, message: "Event ended and deleted from backend", deleted_event_id: event.id, deleted_event_name: event.title });
});

app.get("/api/admin/organizers", auth(["super_admin"]), (req, res) => {
  logAdmin(req, "viewed_organizers", "view");
  const rows = db.organizers.map((org) => ({
    id: org.id,
    name: org.business_name,
    email: db.users.find((user) => user.id === org.id)?.email,
    totalEvents: db.events.filter((event) => event.organizer_id === org.id).length,
    totalRevenue: `GHS ${money(db.events.filter((event) => event.organizer_id === org.id).reduce((sum, event) => sum + event.total_revenue, 0))}`,
    platformFee: 10,
  }));
  res.json({ success: true, data: rows });
});

app.get("/api/admin/organizers/:id", auth(["super_admin"]), (req, res) => {
  const org = db.organizers.find((item) => item.id === req.params.id);
  if (!org) return res.status(404).json({ success: false, message: "Organizer not found" });
  logAdmin(req, "viewed_organizer", "view", "organizer", org.id);
  const events = db.events.filter((event) => event.organizer_id === org.id);
  res.json({
    success: true,
    data: {
      ...org,
      email: db.users.find((user) => user.id === org.id)?.email,
      events: events.map(eventForUi),
      total_revenue: events.reduce((sum, event) => sum + event.total_revenue, 0),
      available_balance: org.total_earnings - org.total_withdrawn,
    },
  });
});

app.get("/api/admin/payment-logs", auth(["super_admin"]), (req, res) => {
  logAdmin(req, "viewed_payments", "view");
  res.json({ success: true, data: db.payment_logs });
});

app.get("/api/admin/votes", auth(["super_admin"]), (_req, res) => res.json({ success: true, data: db.votes }));
app.get("/api/admin/logs", auth(["super_admin"]), (_req, res) => res.json({ success: true, data: db.admin_logs }));
app.get("/api/admin/analytics", auth(["super_admin"]), (_req, res) => res.json({ success: true, data: { revenue_by_day: [], votes_by_day: [], top_events: db.events.slice(0, 5).map(eventForUi) } }));

app.get("/api/admin/withdrawals", auth(["super_admin"]), (req, res) => {
  logAdmin(req, "viewed_withdrawals", "view");
  res.json({
    success: true,
    data: db.withdrawal_requests.map((request) => ({
      id: request.id,
      creatorName: db.organizers.find((org) => org.id === request.organizer_id)?.business_name || "Unknown",
      amount: `GHS ${money(request.amount)}`,
      network: request.network,
      phoneNumber: request.phone_number,
      status: request.status,
      requestedDate: request.created_at.slice(0, 10),
    })),
  });
});

app.patch("/api/admin/withdrawals/:id", auth(["super_admin"]), (req, res) => {
  const request = db.withdrawal_requests.find((item) => item.id === req.params.id);
  if (!request) return res.status(404).json({ success: false, message: "Withdrawal not found" });
  request.status = req.body.status === "approved" ? "approved" : "rejected";
  request.updated_at = now();
  if (request.status === "approved") {
    const organizer = db.organizers.find((item) => item.id === request.organizer_id);
    organizer.total_withdrawn += request.amount;
  }
  logAdmin(req, `${request.status}_withdrawal`, "update", "withdrawal", request.id);
  res.json({ success: true, data: request });
});

app.post("/api/webhooks/paystack-simulate", (_req, res) => {
  res.json({ success: true, message: "Use POST /api/votes with force_success for local simulation" });
});

app.use((err, _req, res, _next) => {
  console.error(err);
  res.status(500).json({ success: false, message: "Internal server error" });
});

app.listen(PORT, () => {
  console.log(`AstroVotes API listening on http://localhost:${PORT}`);
  purgeExpiredPrograms();
  setInterval(purgeExpiredPrograms, 60_000);
});
