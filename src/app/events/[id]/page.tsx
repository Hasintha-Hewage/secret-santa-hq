"use client";

import React, { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { useParams, useRouter } from "next/navigation";
import confetti from "canvas-confetti";
import { motion } from "framer-motion";
import {
  ArrowLeft,
  Ban,
  Bell,
  Calendar,
  Check,
  CheckCircle2,
  Clock,
  Coins,
  Copy,
  Edit3,
  Eye,
  EyeOff,
  Gift,
  Heart,
  Link2,
  Mail,
  Plus,
  RefreshCw,
  Send,
  ShieldCheck,
  Shuffle,
  Sparkles,
  Trash2,
  UserPlus,
  Users,
  X,
} from "lucide-react";
import { useApp } from "@/components/AppProvider";
import { FunnyLoader } from "@/components/FunnyLoader";
import { ShuffleAnimationModal } from "@/components/ShuffleAnimationModal";
import { GrandRevealModal } from "@/components/GrandRevealModal";
import { RevealedPairingsMatrix } from "@/components/RevealedPairingsMatrix";
import type {
  EventNotification,
  ExclusionRule,
  OrganizerParticipantView,
  RevealedPairing,
  SantaEvent,
} from "@/types";

interface EventDetailPayload {
  event: SantaEvent;
  participants: OrganizerParticipantView[];
  exclusions: ExclusionRule[];
  notifications: EventNotification[];
  pairings: RevealedPairing[] | null;
  stats: {
    total: number;
    acknowledged: number;
    with_wishlist: number;
  };
}

const SAMPLE_ELVES = [
  {
    name: "Maya Lin",
    email: "maya.lin@example.com",
    initial_wishlist: "Pour-over coffee dripper, Cozy wool socks",
  },
  {
    name: "Devon Brooks",
    email: "devon.brooks@example.com",
    initial_wishlist: "Desk plant, Board game expansion",
  },
  {
    name: "Priya Nair",
    email: "priya.nair@example.com",
    initial_wishlist: "Artisan dark chocolate, Scented pine candle",
  },
  {
    name: "Lucas Vance",
    email: "lucas.vance@example.com",
    initial_wishlist: "Insulated travel mug, Funny holiday sweater",
  },
  {
    name: "Chloe Morales",
    email: "chloe.morales@example.com",
    initial_wishlist: "Matcha whisk set, Watercolor sketchbook",
  },
];

export default function EventDetailPage() {
  const params = useParams<{ id: string }>();
  const eventId = params.id;
  const router = useRouter();
  const { user, loadingAuth, copy, capabilities, playSound, toast } = useApp();

  const [data, setData] = useState<EventDetailPayload | null>(null);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);

  // Add Participant form state
  const [addMode, setAddMode] = useState<"single" | "bulk">("single");
  const [pName, setPName] = useState("");
  const [pEmail, setPEmail] = useState("");
  const [pWishlist, setPWishlist] = useState("");
  const [bulkText, setBulkText] = useState("");
  const [addingParticipant, setAddingParticipant] = useState(false);

  // Edit Participant state
  const [editingPid, setEditingPid] = useState<string | null>(null);
  const [editName, setEditName] = useState("");
  const [editEmail, setEditEmail] = useState("");
  const [editWishlist, setEditWishlist] = useState("");

  // Edit Event details state
  const [editingEvent, setEditingEvent] = useState(false);
  const [evTitle, setEvTitle] = useState("");
  const [evBudget, setEvBudget] = useState("");
  const [evDate, setEvDate] = useState("");
  const [evNote, setEvNote] = useState("");

  // Exclusions state
  const [exclA, setExclA] = useState("");
  const [exclB, setExclB] = useState("");

  // Shuffle & Reveal modals
  const [shuffling, setShuffling] = useState(false);
  const [revealOpen, setRevealOpen] = useState(false);
  const [nudgingId, setNudgingId] = useState<string | null>(null);
  const [copiedId, setCopiedId] = useState<string | null>(null);

  const loadEvent = useCallback(
    async (silent = false) => {
      if (!silent) setLoading(true);
      else setRefreshing(true);
      try {
        const res = await fetch(`/api/events/${eventId}`, { cache: "no-store" });
        if (res.status === 401) {
          router.replace("/auth");
          return;
        }
        if (res.status === 404) {
          toast("Event not found.", "error");
          router.replace("/dashboard");
          return;
        }
        const json = (await res.json()) as EventDetailPayload;
        setData(json);
        setEvTitle(json.event.title);
        setEvBudget(json.event.budget || "");
        setEvDate(json.event.exchange_date || "");
        setEvNote(json.event.custom_note || "");
      } catch {
        if (!silent) toast("Failed to load event.", "error");
      } finally {
        setLoading(false);
        setRefreshing(false);
      }
    },
    [eventId, router, toast]
  );

  useEffect(() => {
    if (loadingAuth) return;
    if (!user) {
      router.replace("/auth");
      return;
    }
    loadEvent(false);
  }, [loadingAuth, user, router, loadEvent]);

  // Auto-poll acknowledgement updates every 12 seconds while SHUFFLED
  useEffect(() => {
    if (data?.event.status !== "SHUFFLED") return;
    const timer = setInterval(() => {
      loadEvent(true);
    }, 12000);
    return () => clearInterval(timer);
  }, [data?.event.status, loadEvent]);

  const handleAddSingle = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!pName.trim() || !pEmail.trim()) return;
    setAddingParticipant(true);
    playSound("pop");

    try {
      const res = await fetch(`/api/events/${eventId}/participants`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name: pName.trim(),
          email: pEmail.trim(),
          initial_wishlist: pWishlist.trim() || undefined,
        }),
      });
      const json = await res.json();
      if (!res.ok) {
        toast(json.error || "Could not add participant.", "error");
        return;
      }
      setPName("");
      setPEmail("");
      setPWishlist("");
      toast(`Added ${pName.trim()} to the sleigh!`, "success");
      await loadEvent(true);
    } finally {
      setAddingParticipant(false);
    }
  };

  const handleBulkAdd = async (e: React.FormEvent) => {
    e.preventDefault();
    const lines = bulkText
      .split("\n")
      .map((l) => l.trim())
      .filter(Boolean);

    const parsed = lines
      .map((line) => {
        const parts = line.split(",").map((s) => s.trim());
        return {
          name: parts[0] || "",
          email: parts[1] || "",
          initial_wishlist: parts.slice(2).join(", ") || undefined,
        };
      })
      .filter((p) => p.name && p.email);

    if (parsed.length === 0) {
      toast("Enter at least one valid line formatted as: Name, email@example.com", "error");
      return;
    }

    setAddingParticipant(true);
    playSound("pop");
    try {
      const res = await fetch(`/api/events/${eventId}/participants`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ participants: parsed }),
      });
      const json = await res.json();
      if (!res.ok) {
        toast(json.error || "Bulk add failed.", "error");
        return;
      }
      setBulkText("");
      toast(
        `Added ${json.added?.length || 0} participants${
          json.skipped?.length ? ` (${json.skipped.length} duplicate skipped)` : ""
        }!`,
        "success"
      );
      await loadEvent(true);
    } finally {
      setAddingParticipant(false);
    }
  };

  const handleLoadSampleElves = async () => {
    setAddingParticipant(true);
    playSound("jingle");
    try {
      const res = await fetch(`/api/events/${eventId}/participants`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ participants: SAMPLE_ELVES }),
      });
      const json = await res.json();
      if (!res.ok) {
        toast(json.error || "Could not load sample elves.", "error");
        return;
      }
      toast(`Loaded ${json.added?.length || 0} sample elves! Ready to shuffle.`, "success");
      await loadEvent(true);
    } finally {
      setAddingParticipant(false);
    }
  };

  const startEditParticipant = (p: OrganizerParticipantView) => {
    setEditingPid(p.id);
    setEditName(p.name);
    setEditEmail(p.email);
    setEditWishlist(
      (p.initial_wishlist || []).map((w) => w.title).join(", ")
    );
  };

  const saveEditParticipant = async (pid: string) => {
    playSound("click");
    const res = await fetch(`/api/events/${eventId}/participants/${pid}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        name: editName.trim(),
        email: editEmail.trim(),
        initial_wishlist: editWishlist.trim(),
      }),
    });
    const json = await res.json();
    if (!res.ok) {
      toast(json.error || "Update failed.", "error");
      return;
    }
    setEditingPid(null);
    toast("Participant updated.", "success");
    await loadEvent(true);
  };

  const handleDeleteParticipant = async (pid: string, name: string) => {
    playSound("click");
    const res = await fetch(`/api/events/${eventId}/participants/${pid}`, {
      method: "DELETE",
    });
    if (res.ok) {
      toast(`Removed ${name}.`, "info");
      await loadEvent(true);
    } else {
      const json = await res.json();
      toast(json.error || "Unable to delete.", "error");
    }
  };

  const handleAddExclusion = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!exclA || !exclB || exclA === exclB) {
      toast("Pick two different participants to exclude.", "error");
      return;
    }
    playSound("pop");
    const res = await fetch(`/api/events/${eventId}/exclusions`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        participant_a_id: exclA,
        participant_b_id: exclB,
        mutual: true,
      }),
    });
    const json = await res.json();
    if (!res.ok) {
      toast(json.error || "Unable to add exclusion.", "error");
      return;
    }
    setExclA("");
    setExclB("");
    toast("Added 'Do Not Pair' rule!", "success");
    await loadEvent(true);
  };

  const handleDeleteExclusion = async (eid: string) => {
    playSound("click");
    const res = await fetch(`/api/events/${eventId}/exclusions/${eid}`, {
      method: "DELETE",
    });
    if (res.ok) {
      await loadEvent(true);
    }
  };

  const handleSaveEventDetails = async (e: React.FormEvent) => {
    e.preventDefault();
    playSound("click");
    const res = await fetch(`/api/events/${eventId}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        title: evTitle.trim(),
        budget: evBudget.trim() || null,
        exchange_date: evDate || null,
        custom_note: evNote.trim() || null,
      }),
    });
    if (res.ok) {
      setEditingEvent(false);
      toast("Event details saved.", "success");
      await loadEvent(true);
    } else {
      toast("Unable to save changes.", "error");
    }
  };

  const handleShuffle = async (confirmReshuffle = false) => {
    if (
      confirmReshuffle &&
      !window.confirm(
        "Re-shuffling will generate brand-new secret pairings, invalidate all old magic links, reset acknowledgements, and send fresh emails. Continue?"
      )
    ) {
      return;
    }

    setShuffling(true);
    const minAnimDelay = new Promise((resolve) => setTimeout(resolve, 2100));

    try {
      const [res] = await Promise.all([
        fetch(`/api/events/${eventId}/shuffle`, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ confirmReshuffle }),
        }),
        minAnimDelay,
      ]);

      const json = await res.json();
      setShuffling(false);

      if (!res.ok) {
        toast(json.error || "Shuffle failed.", "error");
        return;
      }

      playSound("jingle");
      confetti({
        particleCount: 80,
        spread: 70,
        origin: { y: 0.6 },
        colors: ["#dc2626", "#16a34a", "#f59e0b"],
      });

      toast(
        json.emailMode === "RESEND"
          ? `Shuffled ${json.participantCount} elves & dispatched emails via Resend!`
          : `Shuffled ${json.participantCount} elves! Inspect spoiler-free invites in the North Pole Mailroom.`,
        "success"
      );
      await loadEvent(true);
    } catch {
      setShuffling(false);
      toast("Network error while shuffling.", "error");
    }
  };

  const handleNudge = async (pid: string) => {
    setNudgingId(pid);
    playSound("jingle");
    try {
      const res = await fetch(`/api/events/${eventId}/participants/${pid}/nudge`, {
        method: "POST",
      });
      const json = await res.json();
      if (!res.ok) {
        toast(json.error || "Could not send reminder.", "error");
        return;
      }
      toast(`Sent a festive reminder email to ${json.participantName}!`, "success");
      await loadEvent(true);
    } finally {
      setNudgingId(null);
    }
  };

  const handleCopyMagicLink = async (pid: string) => {
    playSound("pop");
    try {
      const res = await fetch(
        `/api/events/${eventId}/participants/${pid}/invite-link`,
        { method: "POST" }
      );
      const json = await res.json();
      if (!res.ok) {
        toast(json.error || "Unable to fetch link.", "error");
        return;
      }
      await navigator.clipboard.writeText(json.inviteUrl);
      setCopiedId(pid);
      setTimeout(() => setCopiedId(null), 2200);
      toast(
        `Copied ${json.name}'s private link! Share only with ${json.name} (don't peek!).`,
        "info"
      );
    } catch {
      toast("Failed to copy link.", "error");
    }
  };

  const markNotificationsRead = async () => {
    await fetch(`/api/events/${eventId}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ markNotificationsRead: true }),
    });
    loadEvent(true);
  };

  if (loadingAuth || loading || !data) {
    return <FunnyLoader />;
  }

  const { event, participants, exclusions, notifications, pairings, stats } = data;
  const needed = Math.max(0, 3 - stats.total);
  const progressPct =
    stats.total > 0 ? Math.round((stats.acknowledged / stats.total) * 100) : 0;
  const unreadCount = notifications.filter((n) => !n.read).length;

  return (
    <div className="max-w-6xl mx-auto px-4 sm:px-6 py-8 space-y-8">
      {/* Top Breadcrumb & Event Header */}
      <div className="space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <Link
            href="/dashboard"
            className="inline-flex items-center gap-1.5 text-xs font-bold text-[var(--text-muted)] hover:text-[var(--primary)]"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            All Events
          </Link>

          <div className="flex items-center gap-2">
            {event.status !== "DRAFT" && (
              <Link
                href="/mailroom"
                onClick={() => playSound("click")}
                className="btn-outline px-3.5 py-2 rounded-xl text-xs inline-flex items-center gap-1.5"
              >
                <Mail className="w-3.5 h-3.5" />
                {capabilities.resendConfigured ? "Sent Emails" : "Open Dev Mailroom"}
              </Link>
            )}
            <button
              onClick={() => loadEvent(true)}
              className="btn-outline px-3 py-2 rounded-xl text-xs inline-flex items-center gap-1.5"
              title="Refresh live status"
            >
              <RefreshCw className={`w-3.5 h-3.5 ${refreshing ? "animate-spin" : ""}`} />
              Refresh
            </button>
          </div>
        </div>

        {/* Event Banner Card */}
        <div className="santa-card rounded-3xl p-6 sm:p-8">
          {!editingEvent ? (
            <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-6">
              <div className="space-y-3">
                <div className="flex flex-wrap items-center gap-2">
                  <span
                    className={`text-xs font-extrabold uppercase tracking-wider px-3 py-1 rounded-full ${
                      event.status === "DRAFT"
                        ? "bg-amber-500/15 text-amber-700 dark:text-amber-300"
                        : event.status === "SHUFFLED"
                          ? "bg-emerald-500/15 text-emerald-700 dark:text-emerald-300"
                          : "bg-purple-500/15 text-purple-700 dark:text-purple-300"
                    }`}
                  >
                    {event.status === "DRAFT"
                      ? "📝 Draft Setup"
                      : event.status === "SHUFFLED"
                        ? "🔒 Shuffled • Blind Mode"
                        : "🎉 Grand Reveal Complete"}
                  </span>
                  {event.budget && (
                    <span className="text-xs font-semibold px-3 py-1 rounded-full bg-[var(--surface-muted)] inline-flex items-center gap-1.5">
                      <Coins className="w-3.5 h-3.5 text-amber-500" />
                      {event.budget}
                    </span>
                  )}
                  {event.exchange_date && (
                    <span className="text-xs font-semibold px-3 py-1 rounded-full bg-[var(--surface-muted)] inline-flex items-center gap-1.5">
                      <Calendar className="w-3.5 h-3.5 text-[var(--primary)]" />
                      {new Date(event.exchange_date).toLocaleDateString()}
                    </span>
                  )}
                </div>

                <div className="flex items-center gap-3">
                  <h1 className="font-display text-3xl sm:text-4xl font-bold">
                    {event.title}
                  </h1>
                  {event.status !== "REVEALED" && (
                    <button
                      onClick={() => setEditingEvent(true)}
                      className="p-2 rounded-xl text-[var(--text-muted)] hover:bg-[var(--surface-muted)] hover:text-[var(--text-main)]"
                      title="Edit event details"
                    >
                      <Edit3 className="w-4 h-4" />
                    </button>
                  )}
                </div>

                {event.custom_note && (
                  <p className="text-sm text-[var(--text-muted)] max-w-2xl">
                    📜 {event.custom_note}
                  </p>
                )}
              </div>

              {/* Primary Lifecycle Action */}
              <div className="flex flex-col sm:flex-row lg:flex-col items-stretch sm:items-center lg:items-end gap-2.5 shrink-0">
                {event.status === "DRAFT" && (
                  <>
                    <button
                      disabled={stats.total < 3 || shuffling}
                      onClick={() => handleShuffle(false)}
                      className="btn-primary px-6 py-3.5 rounded-2xl text-sm inline-flex items-center justify-center gap-2"
                    >
                      <Shuffle className="w-4 h-4" />
                      {copy.shuffleButton}
                    </button>
                    {needed > 0 && (
                      <p className="text-xs text-[var(--text-muted)] text-center lg:text-right">
                        {copy.minParticipantsHint(needed)}
                      </p>
                    )}
                  </>
                )}

                {event.status === "SHUFFLED" && (
                  <div className="flex flex-wrap items-center gap-2.5">
                    <button
                      onClick={() => handleShuffle(true)}
                      disabled={shuffling}
                      className="btn-outline px-4 py-3 rounded-2xl text-xs font-bold inline-flex items-center gap-1.5"
                    >
                      <Shuffle className="w-3.5 h-3.5" />
                      Re-Shuffle
                    </button>
                    <button
                      onClick={() => {
                        playSound("pop");
                        setRevealOpen(true);
                      }}
                      className="btn-primary px-6 py-3 rounded-2xl text-sm inline-flex items-center gap-2"
                    >
                      <Eye className="w-4 h-4" />
                      {copy.revealButton} 🎄
                    </button>
                  </div>
                )}
              </div>
            </div>
          ) : (
            <form onSubmit={handleSaveEventDetails} className="space-y-4">
              <div className="flex items-center justify-between">
                <h2 className="font-display text-lg font-bold">Edit Event Details</h2>
                <button
                  type="button"
                  onClick={() => setEditingEvent(false)}
                  className="p-1.5 rounded-lg hover:bg-[var(--surface-muted)]"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
              <div className="grid sm:grid-cols-3 gap-3">
                <input
                  type="text"
                  required
                  value={evTitle}
                  onChange={(e) => setEvTitle(e.target.value)}
                  placeholder="Event title"
                  className="input-festive px-3.5 py-2.5 rounded-xl text-sm"
                />
                <input
                  type="text"
                  value={evBudget}
                  onChange={(e) => setEvBudget(e.target.value)}
                  placeholder="Budget (e.g. $30)"
                  className="input-festive px-3.5 py-2.5 rounded-xl text-sm"
                />
                <input
                  type="date"
                  value={evDate}
                  onChange={(e) => setEvDate(e.target.value)}
                  className="input-festive px-3.5 py-2.5 rounded-xl text-sm"
                />
              </div>
              <textarea
                rows={2}
                value={evNote}
                onChange={(e) => setEvNote(e.target.value)}
                placeholder="Custom holiday note for participants..."
                className="input-festive w-full px-3.5 py-2.5 rounded-xl text-sm resize-none"
              />
              <div className="flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setEditingEvent(false)}
                  className="btn-outline px-4 py-2 rounded-xl text-xs"
                >
                  Cancel
                </button>
                <button type="submit" className="btn-primary px-5 py-2 rounded-xl text-xs">
                  Save Changes
                </button>
              </div>
            </form>
          )}
        </div>
      </div>

      {/* BLIND ORGANIZER SHIELD BANNER (when SHUFFLED) */}
      {event.status === "SHUFFLED" && (
        <motion.div
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          className="santa-card rounded-3xl p-5 sm:p-6 border-emerald-500/40 space-y-4"
        >
          <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
            <div className="flex items-start gap-3.5">
              <div className="w-12 h-12 rounded-2xl bg-emerald-500/15 text-emerald-600 dark:text-emerald-400 flex items-center justify-center shrink-0">
                <EyeOff className="w-6 h-6" />
              </div>
              <div>
                <h2 className="font-display text-lg font-bold flex items-center gap-2">
                  {copy.blindBannerTitle}
                  <ShieldCheck className="w-4 h-4 text-emerald-500" />
                </h2>
                <p className="text-xs sm:text-sm text-[var(--text-muted)]">
                  {copy.blindBannerDesc}
                </p>
              </div>
            </div>

            <div className="flex items-center gap-4 shrink-0">
              <div className="text-right">
                <p className="font-display text-2xl font-bold text-[var(--secondary)]">
                  {copy.readyCounter(stats.acknowledged, stats.total)}
                </p>
                <p className="text-xs text-[var(--text-muted)]">
                  {stats.with_wishlist}/{stats.total} wishlists filled
                </p>
              </div>
            </div>
          </div>

          <div className="space-y-1.5">
            <div className="h-3 rounded-full bg-[var(--surface-muted)] overflow-hidden">
              <motion.div
                initial={{ width: 0 }}
                animate={{ width: `${progressPct}%` }}
                transition={{ duration: 0.6 }}
                className="h-full rounded-full bg-gradient-to-r from-[var(--primary)] via-amber-500 to-[var(--secondary)]"
              />
            </div>
            <div className="flex justify-between text-[11px] font-semibold text-[var(--text-muted)]">
              <span>{progressPct}% Acknowledged</span>
              <span>
                {stats.acknowledged === stats.total && stats.total > 0
                  ? "🎉 Everyone is ready for gift shopping!"
                  : "Waiting for remaining elves to accept their mission"}
              </span>
            </div>
          </div>
        </motion.div>
      )}

      {/* REVEALED MATRIX (only when REVEALED) */}
      {event.status === "REVEALED" && pairings && (
        <RevealedPairingsMatrix eventTitle={event.title} pairings={pairings} />
      )}

      {/* MAIN TWO-COLUMN WORKSPACE */}
      <div className="grid lg:grid-cols-12 gap-6 items-start">
        {/* Left/Main: Participants Roster */}
        <div className="lg:col-span-8 space-y-6">
          {/* Add Participants Card (DRAFT only) */}
          {event.status === "DRAFT" && (
            <div className="santa-card rounded-3xl p-6 space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div className="flex items-center gap-2">
                  <UserPlus className="w-5 h-5 text-[var(--primary)]" />
                  <h2 className="font-display text-xl font-bold">
                    Add Participants
                  </h2>
                </div>

                <div className="flex items-center gap-2">
                  {stats.total === 0 && (
                    <button
                      type="button"
                      disabled={addingParticipant}
                      onClick={handleLoadSampleElves}
                      className="btn-outline px-3 py-1.5 rounded-xl text-xs font-bold inline-flex items-center gap-1.5"
                    >
                      <Sparkles className="w-3.5 h-3.5 text-amber-500" />
                      Quick-Fill 5 Sample Elves
                    </button>
                  )}
                  <div className="inline-flex p-1 rounded-xl bg-[var(--surface-muted)] text-xs font-bold">
                    <button
                      type="button"
                      onClick={() => setAddMode("single")}
                      className={`px-3 py-1 rounded-lg ${
                        addMode === "single"
                          ? "bg-[var(--surface)] shadow-xs"
                          : "text-[var(--text-muted)]"
                      }`}
                    >
                      Single
                    </button>
                    <button
                      type="button"
                      onClick={() => setAddMode("bulk")}
                      className={`px-3 py-1 rounded-lg ${
                        addMode === "bulk"
                          ? "bg-[var(--surface)] shadow-xs"
                          : "text-[var(--text-muted)]"
                      }`}
                    >
                      Bulk Paste
                    </button>
                  </div>
                </div>
              </div>

              {addMode === "single" ? (
                <form onSubmit={handleAddSingle} className="space-y-3">
                  <div className="grid sm:grid-cols-2 gap-3">
                    <input
                      type="text"
                      required
                      value={pName}
                      onChange={(e) => setPName(e.target.value)}
                      placeholder="Participant Name *"
                      className="input-festive px-4 py-2.5 rounded-xl text-sm"
                    />
                    <input
                      type="email"
                      required
                      value={pEmail}
                      onChange={(e) => setPEmail(e.target.value)}
                      placeholder="Email Address *"
                      className="input-festive px-4 py-2.5 rounded-xl text-sm"
                    />
                  </div>
                  <div className="flex flex-col sm:flex-row gap-3">
                    <input
                      type="text"
                      value={pWishlist}
                      onChange={(e) => setPWishlist(e.target.value)}
                      placeholder="Optional initial wishlist (comma separated, e.g. Coffee beans, Wool socks)"
                      className="input-festive flex-1 px-4 py-2.5 rounded-xl text-sm"
                    />
                    <button
                      type="submit"
                      disabled={addingParticipant}
                      className="btn-secondary px-5 py-2.5 rounded-xl text-sm inline-flex items-center justify-center gap-1.5 shrink-0"
                    >
                      <Plus className="w-4 h-4" />
                      Add Elf
                    </button>
                  </div>
                </form>
              ) : (
                <form onSubmit={handleBulkAdd} className="space-y-3">
                  <p className="text-xs text-[var(--text-muted)]">
                    Paste one person per line:{" "}
                    <code className="font-mono">
                      Name, email@example.com, Optional wishlist item
                    </code>
                  </p>
                  <textarea
                    rows={5}
                    value={bulkText}
                    onChange={(e) => setBulkText(e.target.value)}
                    placeholder={`Alice Wonderland, alice@example.com, Tea sampler\nBob Builder, bob@example.com, Cool mug\nCharlie Snow, charlie@example.com`}
                    className="input-festive w-full px-4 py-3 rounded-xl text-sm font-mono"
                  />
                  <div className="flex justify-end">
                    <button
                      type="submit"
                      disabled={addingParticipant}
                      className="btn-secondary px-5 py-2.5 rounded-xl text-sm inline-flex items-center gap-1.5"
                    >
                      <UserPlus className="w-4 h-4" />
                      Import All
                    </button>
                  </div>
                </form>
              )}
            </div>
          )}

          {/* Participants List */}
          <div className="santa-card rounded-3xl p-6 space-y-4">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <Users className="w-5 h-5 text-[var(--secondary)]" />
                <h2 className="font-display text-xl font-bold">
                  Participant Roster ({stats.total})
                </h2>
              </div>
              {event.status === "SHUFFLED" && (
                <span className="text-xs font-semibold text-[var(--text-muted)]">
                  Matches hidden 🔒
                </span>
              )}
            </div>

            {participants.length === 0 ? (
              <div className="py-10 text-center space-y-2 text-[var(--text-muted)]">
                <div className="text-4xl">🧝‍♀️</div>
                <p className="text-sm font-semibold">
                  No participants yet! Add at least 3 people above to begin.
                </p>
              </div>
            ) : (
              <div className="space-y-2.5">
                {participants.map((p) => {
                  const isEditing = editingPid === p.id;
                  return (
                    <div
                      key={p.id}
                      className="rounded-2xl border border-[var(--border)] bg-[var(--surface-elevated)] p-4 transition-all"
                    >
                      {isEditing ? (
                        <div className="space-y-2.5">
                          <div className="grid sm:grid-cols-2 gap-2.5">
                            <input
                              type="text"
                              value={editName}
                              onChange={(e) => setEditName(e.target.value)}
                              className="input-festive px-3 py-2 rounded-xl text-sm"
                              placeholder="Name"
                            />
                            <input
                              type="email"
                              value={editEmail}
                              onChange={(e) => setEditEmail(e.target.value)}
                              className="input-festive px-3 py-2 rounded-xl text-sm"
                              placeholder="Email"
                            />
                          </div>
                          <input
                            type="text"
                            value={editWishlist}
                            onChange={(e) => setEditWishlist(e.target.value)}
                            className="input-festive w-full px-3 py-2 rounded-xl text-sm"
                            placeholder="Initial wishlist (comma separated)"
                          />
                          <div className="flex justify-end gap-2">
                            <button
                              type="button"
                              onClick={() => setEditingPid(null)}
                              className="btn-outline px-3 py-1.5 rounded-lg text-xs"
                            >
                              Cancel
                            </button>
                            <button
                              type="button"
                              onClick={() => saveEditParticipant(p.id)}
                              className="btn-primary px-4 py-1.5 rounded-lg text-xs"
                            >
                              Save
                            </button>
                          </div>
                        </div>
                      ) : (
                        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                          <div className="flex items-center gap-3 min-w-0">
                            <span className="w-10 h-10 rounded-full bg-[var(--primary)]/14 text-[var(--primary)] font-bold text-sm flex items-center justify-center shrink-0">
                              {p.name.slice(0, 2).toUpperCase()}
                            </span>
                            <div className="min-w-0">
                              <p className="font-bold text-sm truncate">{p.name}</p>
                              <p className="text-xs text-[var(--text-muted)] truncate">
                                {p.email}
                              </p>
                              <p className="text-[11px] text-[var(--text-muted)] mt-0.5 flex items-center gap-1">
                                <Heart className="w-3 h-3 text-rose-400 shrink-0" />
                                {p.has_wishlist
                                  ? `Wishlist updated (${p.wishlist_count} ${
                                      p.wishlist_count === 1 ? "item" : "items"
                                    })`
                                  : copy.emptyWishlist}
                              </p>
                            </div>
                          </div>

                          <div className="flex flex-wrap items-center gap-2 shrink-0">
                            {event.status === "DRAFT" ? (
                              <>
                                <button
                                  onClick={() => startEditParticipant(p)}
                                  className="btn-outline px-2.5 py-1.5 rounded-lg text-xs inline-flex items-center gap-1"
                                >
                                  <Edit3 className="w-3.5 h-3.5" />
                                  Edit
                                </button>
                                <button
                                  onClick={() => handleDeleteParticipant(p.id, p.name)}
                                  className="p-1.5 rounded-lg text-[var(--text-muted)] hover:text-rose-500 hover:bg-rose-500/10"
                                  title="Remove participant"
                                >
                                  <Trash2 className="w-4 h-4" />
                                </button>
                              </>
                            ) : (
                              <>
                                <span
                                  className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-xs font-bold ${
                                    p.acknowledged
                                      ? "bg-emerald-500/15 text-emerald-700 dark:text-emerald-300"
                                      : "bg-amber-500/15 text-amber-700 dark:text-amber-300"
                                  }`}
                                >
                                  {p.acknowledged ? (
                                    <>
                                      <CheckCircle2 className="w-3.5 h-3.5" />
                                      Acknowledged
                                    </>
                                  ) : (
                                    <>
                                      <Clock className="w-3.5 h-3.5" />
                                      Pending
                                    </>
                                  )}
                                </span>

                                <button
                                  onClick={() => handleCopyMagicLink(p.id)}
                                  className="btn-outline px-2.5 py-1.5 rounded-lg text-xs inline-flex items-center gap-1"
                                  title={`Copy private magic link to share with ${p.name}`}
                                >
                                  {copiedId === p.id ? (
                                    <>
                                      <Check className="w-3.5 h-3.5 text-emerald-500" />
                                      Copied
                                    </>
                                  ) : (
                                    <>
                                      <Link2 className="w-3.5 h-3.5" />
                                      Copy Link
                                    </>
                                  )}
                                </button>

                                {!p.acknowledged && event.status === "SHUFFLED" && (
                                  <button
                                    disabled={nudgingId === p.id}
                                    onClick={() => handleNudge(p.id)}
                                    className="btn-outline px-2.5 py-1.5 rounded-lg text-xs inline-flex items-center gap-1 text-[var(--primary)] border-[var(--primary)]/35 hover:bg-[var(--primary)]/10"
                                  >
                                    <Send className="w-3 h-3" />
                                    {nudgingId === p.id
                                      ? "Sending..."
                                      : copy.nudgeButton}
                                  </button>
                                )}
                              </>
                            )}
                          </div>
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        </div>

        {/* Right Sidebar: Exclusions (DRAFT) + Live Activity Feed */}
        <div className="lg:col-span-4 space-y-6">
          {/* Exclusion Rules Panel */}
          <div className="santa-card rounded-3xl p-6 space-y-4">
            <div className="flex items-center gap-2">
              <Ban className="w-5 h-5 text-[var(--primary)]" />
              <div>
                <h3 className="font-display text-lg font-bold leading-tight">
                  Do Not Pair Rules
                </h3>
                <p className="text-xs text-[var(--text-muted)]">
                  Keep spouses, partners, or siblings from drawing each other.
                </p>
              </div>
            </div>

            {event.status === "DRAFT" && participants.length >= 2 && (
              <form onSubmit={handleAddExclusion} className="space-y-2.5">
                <select
                  value={exclA}
                  onChange={(e) => setExclA(e.target.value)}
                  className="input-festive w-full px-3 py-2.5 rounded-xl text-xs font-semibold"
                >
                  <option value="">Select Person A...</option>
                  {participants.map((p) => (
                    <option key={p.id} value={p.id}>
                      {p.name}
                    </option>
                  ))}
                </select>
                <select
                  value={exclB}
                  onChange={(e) => setExclB(e.target.value)}
                  className="input-festive w-full px-3 py-2.5 rounded-xl text-xs font-semibold"
                >
                  <option value="">Cannot match with Person B...</option>
                  {participants
                    .filter((p) => p.id !== exclA)
                    .map((p) => (
                      <option key={p.id} value={p.id}>
                        {p.name}
                      </option>
                    ))}
                </select>
                <button
                  type="submit"
                  disabled={!exclA || !exclB}
                  className="btn-outline w-full py-2 rounded-xl text-xs font-bold"
                >
                  + Add Mutual Exclusion
                </button>
              </form>
            )}

            {exclusions.length === 0 ? (
              <p className="text-xs text-[var(--text-muted)] italic">
                No custom exclusions — everyone can draw anyone except themselves.
              </p>
            ) : (
              <div className="space-y-2">
                {exclusions.map((ex) => (
                  <div
                    key={ex.id}
                    className="flex items-center justify-between gap-2 px-3 py-2 rounded-xl bg-[var(--surface-muted)] text-xs font-semibold"
                  >
                    <span className="truncate">
                      {ex.participant_a_name} ⇄ {ex.participant_b_name}
                    </span>
                    {event.status === "DRAFT" && (
                      <button
                        onClick={() => handleDeleteExclusion(ex.id)}
                        className="text-[var(--text-muted)] hover:text-rose-500"
                        aria-label="Remove exclusion"
                      >
                        <X className="w-3.5 h-3.5" />
                      </button>
                    )}
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* Organizer Activity Feed */}
          <div className="santa-card rounded-3xl p-6 space-y-4">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <Bell className="w-5 h-5 text-amber-500" />
                <h3 className="font-display text-lg font-bold">Activity Feed</h3>
                {unreadCount > 0 && (
                  <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-[var(--primary)] text-white">
                    {unreadCount} new
                  </span>
                )}
              </div>
              {unreadCount > 0 && (
                <button
                  onClick={markNotificationsRead}
                  className="text-[11px] font-bold text-[var(--primary)] hover:underline"
                >
                  Mark read
                </button>
              )}
            </div>

            {notifications.length === 0 ? (
              <div className="text-center py-6 space-y-1.5 text-xs text-[var(--text-muted)]">
                <Gift className="w-6 h-6 mx-auto opacity-50" />
                <p>Acknowledgements and milestones will appear here live.</p>
              </div>
            ) : (
              <div className="space-y-2.5 max-h-72 overflow-y-auto pr-1">
                {notifications.map((n) => (
                  <div
                    key={n.id}
                    className={`p-3 rounded-2xl text-xs leading-relaxed border ${
                      n.read
                        ? "bg-[var(--surface-elevated)] border-[var(--border)]"
                        : "bg-[var(--primary)]/8 border-[var(--primary)]/30 font-medium"
                    }`}
                  >
                    <p>{n.message}</p>
                    <p className="text-[10px] text-[var(--text-muted)] mt-1">
                      {new Date(n.created_at + (n.created_at.endsWith("Z") ? "" : "Z")).toLocaleString()}
                    </p>
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* Helpful Hint for Local Testing */}
          {event.status === "SHUFFLED" && (
            <div className="santa-card-muted rounded-3xl p-5 space-y-2 text-xs">
              <p className="font-bold flex items-center gap-1.5">
                <Copy className="w-3.5 h-3.5 text-[var(--primary)]" />
                Sharing Links Outside Email?
              </p>
              <p className="text-[var(--text-muted)] leading-relaxed">
                Click <strong>Copy Link</strong> next to any participant to send their
                magic link via WhatsApp, Slack, or Discord — or check the{" "}
                <Link
                  href="/mailroom"
                  className="text-[var(--primary)] font-bold underline"
                >
                  North Pole Mailroom
                </Link>{" "}
                to preview every festive email.
              </p>
            </div>
          )}
        </div>
      </div>

      {/* Shuffle Animation Modal */}
      <ShuffleAnimationModal
        open={shuffling}
        participantNames={participants.map((p) => p.name)}
      />

      {/* Grand Reveal Modal */}
      <GrandRevealModal
        open={revealOpen}
        eventId={event.id}
        eventTitle={event.title}
        onClose={() => setRevealOpen(false)}
        onRevealed={(revealedPairings) => {
          setRevealOpen(false);
          setData((prev) =>
            prev
              ? {
                  ...prev,
                  event: { ...prev.event, status: "REVEALED" },
                  pairings: revealedPairings,
                }
              : prev
          );
          loadEvent(true);
        }}
      />
    </div>
  );
}
