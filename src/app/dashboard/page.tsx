"use client";

import React, { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { AnimatePresence, motion } from "framer-motion";
import {
  Bell,
  Calendar,
  ChevronRight,
  Coins,
  Gift,
  Plus,
  Sparkles,
  Trash2,
  Users,
  X,
} from "lucide-react";
import { useApp } from "@/components/AppProvider";
import { FunnyLoader } from "@/components/FunnyLoader";
import type { EventStatus } from "@/types";

interface DashboardEventRow {
  id: string;
  title: string;
  budget: string | null;
  exchange_date: string | null;
  custom_note: string | null;
  status: EventStatus;
  created_at: string;
  participant_count: number;
  acknowledged_count: number;
  unread_notifications: number;
}

export default function DashboardPage() {
  const { user, loadingAuth, copy, playSound, toast } = useApp();
  const router = useRouter();

  const [events, setEvents] = useState<DashboardEventRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [createOpen, setCreateOpen] = useState(false);

  // Create form state
  const [title, setTitle] = useState("");
  const [budget, setBudget] = useState("$25 - $35");
  const [exchangeDate, setExchangeDate] = useState("");
  const [customNote, setCustomNote] = useState("");
  const [creating, setCreating] = useState(false);

  const loadEvents = useCallback(async () => {
    try {
      const res = await fetch("/api/events", { cache: "no-store" });
      if (res.status === 401) {
        router.replace("/auth");
        return;
      }
      const data = await res.json();
      setEvents(data.events || []);
    } catch {
      toast("Failed to load your events.", "error");
    } finally {
      setLoading(false);
    }
  }, [router, toast]);

  useEffect(() => {
    if (loadingAuth) return;
    if (!user) {
      router.replace("/auth");
      return;
    }
    loadEvents();
  }, [loadingAuth, user, router, loadEvents]);

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim()) return;
    setCreating(true);
    playSound("pop");

    try {
      const res = await fetch("/api/events", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          title: title.trim(),
          budget: budget.trim() || null,
          exchange_date: exchangeDate || null,
          custom_note: customNote.trim() || null,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        toast(data.error || "Could not create event.", "error");
        return;
      }

      playSound("success");
      toast(`Created "${data.event.title}"! Add participants next.`, "success");
      setCreateOpen(false);
      setTitle("");
      setCustomNote("");
      router.push(`/events/${data.event.id}`);
    } catch {
      toast("Network error while creating event.", "error");
    } finally {
      setCreating(false);
    }
  };

  const handleDelete = async (
    e: React.MouseEvent,
    eventId: string,
    eventTitle: string
  ) => {
    e.preventDefault();
    e.stopPropagation();
    if (
      !window.confirm(
        `Delete "${eventTitle}" and all its participants? This cannot be undone.`
      )
    ) {
      return;
    }
    playSound("click");
    const res = await fetch(`/api/events/${eventId}`, { method: "DELETE" });
    if (res.ok) {
      setEvents((prev) => prev.filter((ev) => ev.id !== eventId));
      toast(`Deleted "${eventTitle}".`, "info");
    } else {
      toast("Unable to delete event.", "error");
    }
  };

  if (loadingAuth || loading) {
    return <FunnyLoader />;
  }

  const totalElves = events.reduce((acc, ev) => acc + Number(ev.participant_count), 0);
  const activeCount = events.filter((ev) => ev.status === "SHUFFLED").length;
  const revealedCount = events.filter((ev) => ev.status === "REVEALED").length;

  return (
    <div className="max-w-6xl mx-auto px-4 sm:px-6 py-8 sm:py-10 space-y-8">
      {/* Header Banner */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <p className="text-xs font-bold uppercase tracking-widest text-[var(--primary)] mb-1">
            Organizer Command Center
          </p>
          <h1 className="font-display text-3xl sm:text-4xl font-bold">
            {copy.dashboardGreeting(user?.name || "Organizer")}
          </h1>
        </div>
        <button
          onClick={() => {
            playSound("pop");
            setCreateOpen(true);
          }}
          className="btn-primary px-5 py-3 rounded-2xl text-sm inline-flex items-center justify-center gap-2 shrink-0"
        >
          <Plus className="w-4 h-4" />
          New Secret Santa Event
        </button>
      </div>

      {/* Stats Strip */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        {[
          { label: "Total Exchanges", value: events.length, emoji: "🎄" },
          { label: "Active Shuffles", value: activeCount, emoji: "🤫" },
          { label: "Grand Reveals", value: revealedCount, emoji: "🎉" },
          { label: "Total Participants", value: totalElves, emoji: "🧝" },
        ].map((stat) => (
          <div
            key={stat.label}
            className="santa-card rounded-2xl p-4 sm:p-5 flex items-center justify-between"
          >
            <div>
              <p className="text-xs font-semibold text-[var(--text-muted)]">
                {stat.label}
              </p>
              <p className="font-display text-2xl sm:text-3xl font-bold mt-1">
                {stat.value}
              </p>
            </div>
            <span className="text-3xl select-none">{stat.emoji}</span>
          </div>
        ))}
      </div>

      {/* Event Grid */}
      {events.length === 0 ? (
        <motion.div
          initial={{ opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          className="santa-card rounded-3xl p-10 sm:p-14 text-center space-y-4"
        >
          <div className="text-6xl animate-float-slow">🛷</div>
          <h2 className="font-display text-2xl font-bold">
            {copy.noEventsHeadline}
          </h2>
          <p className="text-sm text-[var(--text-muted)] max-w-md mx-auto">
            {copy.noEventsSub}
          </p>
          <button
            onClick={() => {
              playSound("jingle");
              setCreateOpen(true);
            }}
            className="btn-primary px-6 py-3 rounded-2xl text-sm inline-flex items-center gap-2 mt-2"
          >
            <Sparkles className="w-4 h-4" />
            Create Your First Event
          </button>
        </motion.div>
      ) : (
        <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-5">
          {events.map((ev, idx) => {
            const total = Number(ev.participant_count);
            const acked = Number(ev.acknowledged_count);
            const pct = total > 0 ? Math.round((acked / total) * 100) : 0;

            return (
              <motion.div
                key={ev.id}
                initial={{ opacity: 0, y: 14 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: idx * 0.05 }}
              >
                <Link
                  href={`/events/${ev.id}`}
                  onClick={() => playSound("click")}
                  className="block santa-card rounded-3xl p-6 space-y-4 hover:-translate-y-1 transition-all group h-full flex flex-col justify-between"
                >
                  <div className="space-y-3">
                    <div className="flex items-start justify-between gap-2">
                      <span
                        className={`text-[11px] font-extrabold uppercase tracking-wider px-2.5 py-1 rounded-full ${
                          ev.status === "DRAFT"
                            ? "bg-amber-500/15 text-amber-700 dark:text-amber-300"
                            : ev.status === "SHUFFLED"
                              ? "bg-emerald-500/15 text-emerald-700 dark:text-emerald-300"
                              : "bg-purple-500/15 text-purple-700 dark:text-purple-300"
                        }`}
                      >
                        {ev.status === "DRAFT"
                          ? "📝 Draft"
                          : ev.status === "SHUFFLED"
                            ? "🔒 Shuffled (Blind)"
                            : "🎉 Revealed"}
                      </span>
                      <div className="flex items-center gap-1.5">
                        {Number(ev.unread_notifications) > 0 && (
                          <span className="inline-flex items-center gap-1 text-[11px] font-bold px-2 py-0.5 rounded-full bg-[var(--primary)] text-white">
                            <Bell className="w-3 h-3" />
                            {ev.unread_notifications}
                          </span>
                        )}
                        <button
                          onClick={(e) => handleDelete(e, ev.id, ev.title)}
                          className="p-1.5 rounded-lg text-[var(--text-muted)] hover:text-rose-500 hover:bg-rose-500/10 transition-colors"
                          title="Delete event"
                          aria-label={`Delete ${ev.title}`}
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>
                    </div>

                    <h2 className="font-display text-xl font-bold group-hover:text-[var(--primary)] transition-colors line-clamp-2">
                      {ev.title}
                    </h2>

                    <div className="flex flex-wrap gap-3 text-xs text-[var(--text-muted)]">
                      {ev.budget && (
                        <span className="inline-flex items-center gap-1">
                          <Coins className="w-3.5 h-3.5 text-amber-500" />
                          {ev.budget}
                        </span>
                      )}
                      {ev.exchange_date && (
                        <span className="inline-flex items-center gap-1">
                          <Calendar className="w-3.5 h-3.5 text-[var(--primary)]" />
                          {new Date(ev.exchange_date).toLocaleDateString()}
                        </span>
                      )}
                    </div>
                  </div>

                  <div className="space-y-2.5 pt-2 border-t border-[var(--border)]">
                    <div className="flex items-center justify-between text-xs font-semibold">
                      <span className="inline-flex items-center gap-1.5">
                        <Users className="w-3.5 h-3.5 text-[var(--secondary)]" />
                        {ev.status === "DRAFT"
                          ? `${total} ${total === 1 ? "Participant" : "Participants"}`
                          : copy.readyCounter(acked, total)}
                      </span>
                      <span className="inline-flex items-center gap-0.5 text-[var(--primary)] font-bold">
                        Open
                        <ChevronRight className="w-3.5 h-3.5 group-hover:translate-x-0.5 transition-transform" />
                      </span>
                    </div>

                    {ev.status !== "DRAFT" && (
                      <div className="h-2 rounded-full bg-[var(--surface-muted)] overflow-hidden">
                        <div
                          className="h-full rounded-full bg-[var(--secondary)] transition-all duration-500"
                          style={{ width: `${pct}%` }}
                        />
                      </div>
                    )}
                  </div>
                </Link>
              </motion.div>
            );
          })}
        </div>
      )}

      {/* Create Event Modal */}
      <AnimatePresence>
        {createOpen && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-50 bg-black/55 backdrop-blur-sm flex items-center justify-center p-4"
            onClick={() => setCreateOpen(false)}
          >
            <motion.div
              initial={{ opacity: 0, scale: 0.94, y: 12 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.94, y: 12 }}
              onClick={(e) => e.stopPropagation()}
              className="santa-card rounded-3xl p-6 sm:p-8 max-w-lg w-full space-y-5 shadow-2xl"
            >
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2.5">
                  <span className="w-10 h-10 rounded-xl bg-[var(--primary)] text-white flex items-center justify-center">
                    <Gift className="w-5 h-5" />
                  </span>
                  <div>
                    <h2 className="font-display text-xl font-bold">
                      New Secret Santa Exchange
                    </h2>
                    <p className="text-xs text-[var(--text-muted)]">
                      You can add participants &amp; exclusion rules right after.
                    </p>
                  </div>
                </div>
                <button
                  onClick={() => setCreateOpen(false)}
                  className="p-2 rounded-xl hover:bg-[var(--surface-muted)]"
                  aria-label="Close modal"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>

              <form onSubmit={handleCreate} className="space-y-4">
                <div className="space-y-1.5">
                  <label className="text-xs font-bold uppercase tracking-wider text-[var(--text-muted)]">
                    Event Name *
                  </label>
                  <input
                    type="text"
                    required
                    value={title}
                    onChange={(e) => setTitle(e.target.value)}
                    placeholder="e.g. Engineering Team Holiday Swap 2026"
                    className="input-festive w-full px-4 py-3 rounded-xl text-sm"
                  />
                </div>

                <div className="grid sm:grid-cols-2 gap-3.5">
                  <div className="space-y-1.5">
                    <label className="text-xs font-bold uppercase tracking-wider text-[var(--text-muted)]">
                      Budget Limit
                    </label>
                    <input
                      type="text"
                      value={budget}
                      onChange={(e) => setBudget(e.target.value)}
                      placeholder="e.g. $25 max"
                      className="input-festive w-full px-4 py-3 rounded-xl text-sm"
                    />
                  </div>
                  <div className="space-y-1.5">
                    <label className="text-xs font-bold uppercase tracking-wider text-[var(--text-muted)]">
                      Exchange Date
                    </label>
                    <input
                      type="date"
                      value={exchangeDate}
                      onChange={(e) => setExchangeDate(e.target.value)}
                      className="input-festive w-full px-4 py-3 rounded-xl text-sm"
                    />
                  </div>
                </div>

                <div className="space-y-1.5">
                  <label className="text-xs font-bold uppercase tracking-wider text-[var(--text-muted)]">
                    Custom Holiday Note (Shown in Emails &amp; Portal)
                  </label>
                  <textarea
                    rows={3}
                    value={customNote}
                    onChange={(e) => setCustomNote(e.target.value)}
                    placeholder="e.g. Bring wrapped gifts to Friday's cocoa party at 5 PM! Homemade gifts welcome."
                    className="input-festive w-full px-4 py-3 rounded-xl text-sm resize-none"
                  />
                </div>

                <div className="flex items-center justify-end gap-2.5 pt-2">
                  <button
                    type="button"
                    onClick={() => setCreateOpen(false)}
                    className="btn-outline px-4 py-2.5 rounded-xl text-sm"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    disabled={creating}
                    className="btn-primary px-6 py-2.5 rounded-xl text-sm"
                  >
                    {creating ? "Launching Sleigh..." : "Create Event"}
                  </button>
                </div>
              </form>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
