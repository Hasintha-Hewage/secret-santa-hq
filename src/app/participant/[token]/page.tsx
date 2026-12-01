"use client";

import React, { useCallback, useEffect, useState } from "react";
import { useParams } from "next/navigation";
import confetti from "canvas-confetti";
import { motion } from "framer-motion";
import {
  Calendar,
  CheckCircle2,
  Coins,
  Gift,
  Heart,
  Lock,
  MessageCircleQuestion,
  Plus,
  Save,
  Send,
  ShieldCheck,
  Sparkles,
  Trash2,
} from "lucide-react";
import { useApp } from "@/components/AppProvider";
import { FunnyLoader } from "@/components/FunnyLoader";
import { GiftUnwrapBox } from "@/components/GiftUnwrapBox";
import type { ParticipantPortalData, WishlistItem } from "@/types";

export default function ParticipantPortalPage() {
  const params = useParams<{ token: string }>();
  const token = params.token;
  const { copy, playSound, toast } = useApp();

  const [portal, setPortal] = useState<ParticipantPortalData | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  // Spoiler-safe identity confirmation gate
  const [identityConfirmed, setIdentityConfirmed] = useState(false);

  // Active portal tab
  const [activeTab, setActiveTab] = useState<"match" | "wishlist" | "qa">("match");

  // Acknowledgement state
  const [acknowledging, setAcknowledging] = useState(false);

  // Self-service Wishlist editor state
  const [myItems, setMyItems] = useState<WishlistItem[]>([]);
  const [myAvoidNotes, setMyAvoidNotes] = useState("");
  const [newTitle, setNewTitle] = useState("");
  const [newUrl, setNewUrl] = useState("");
  const [newNotes, setNewNotes] = useState("");
  const [newPriority, setNewPriority] = useState<"high" | "medium" | "low">("medium");
  const [savingWishlist, setSavingWishlist] = useState(false);

  // Anonymous Elf Q&A state
  const [questionToGiftee, setQuestionToGiftee] = useState("");
  const [replyToSanta, setReplyToSanta] = useState("");
  const [sendingMsg, setSendingMsg] = useState(false);

  const loadPortal = useCallback(
    async (silent = false) => {
      if (!silent) setLoading(true);
      try {
        const res = await fetch(`/api/participant/${token}`, { cache: "no-store" });
        const json = await res.json();
        if (!res.ok) {
          setError(json.error || "Invalid or expired magic link.");
          return;
        }
        const data = json as ParticipantPortalData;
        setPortal(data);
        if (!silent) {
          setMyItems(data.me.wishlist || []);
          setMyAvoidNotes(data.me.avoid_notes || "");
        }
      } catch {
        setError("Unable to reach the North Pole right now. Please try again.");
      } finally {
        setLoading(false);
      }
    },
    [token]
  );

  useEffect(() => {
    loadPortal(false);
  }, [loadPortal]);

  const handleAcknowledge = async () => {
    setAcknowledging(true);
    try {
      const res = await fetch(`/api/participant/${token}/acknowledge`, {
        method: "POST",
      });
      if (!res.ok) {
        toast("Could not confirm mission. Please retry.", "error");
        return;
      }
      playSound("success");
      confetti({
        particleCount: 70,
        spread: 65,
        origin: { y: 0.65 },
        colors: ["#16a34a", "#f59e0b", "#dc2626"],
      });
      toast("Mission accepted! Your organizer's dashboard has been updated.", "success");
      await loadPortal(true);
    } finally {
      setAcknowledging(false);
    }
  };

  const handleAddWishlistItem = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newTitle.trim()) return;
    playSound("pop");
    const item: WishlistItem = {
      id: `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
      title: newTitle.trim(),
      url: newUrl.trim() || undefined,
      notes: newNotes.trim() || undefined,
      priority: newPriority,
    };
    setMyItems((prev) => [...prev, item]);
    setNewTitle("");
    setNewUrl("");
    setNewNotes("");
    setNewPriority("medium");
  };

  const handleRemoveWishlistItem = (id: string) => {
    playSound("click");
    setMyItems((prev) => prev.filter((item) => item.id !== id));
  };

  const handleSaveWishlist = async () => {
    setSavingWishlist(true);
    playSound("click");
    try {
      const res = await fetch(`/api/participant/${token}/wishlist`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          items: myItems,
          avoid_notes: myAvoidNotes,
        }),
      });
      const json = await res.json();
      if (!res.ok) {
        toast(json.error || "Could not save wishlist.", "error");
        return;
      }
      setMyItems(json.wishlist || myItems);
      playSound("success");
      toast(
        "Wishlist saved! Your Secret Santa can now see your updated ideas.",
        "success"
      );
      await loadPortal(true);
    } finally {
      setSavingWishlist(false);
    }
  };

  const handleSendAnonymous = async (
    channel: "to_giftee" | "to_santa",
    e: React.FormEvent
  ) => {
    e.preventDefault();
    const text =
      channel === "to_giftee" ? questionToGiftee.trim() : replyToSanta.trim();
    if (!text) return;

    setSendingMsg(true);
    playSound("pop");
    try {
      const res = await fetch(`/api/participant/${token}/messages`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ channel, body: text }),
      });
      const json = await res.json();
      if (!res.ok) {
        toast(json.error || "Could not send anonymous note.", "error");
        return;
      }
      if (channel === "to_giftee") setQuestionToGiftee("");
      else setReplyToSanta("");
      toast("Anonymous Elf Note delivered!", "success");
      await loadPortal(true);
    } finally {
      setSendingMsg(false);
    }
  };

  if (loading) return <FunnyLoader />;

  if (error || !portal) {
    return (
      <div className="max-w-lg mx-auto px-4 py-16">
        <div className="santa-card rounded-3xl p-8 text-center space-y-4">
          <div className="text-5xl">🧊</div>
          <h1 className="font-display text-2xl font-bold">
            Magic Link Not Found
          </h1>
          <p className="text-sm text-[var(--text-muted)]">
            {error ||
              "This Secret Santa link is invalid or was replaced after a re-shuffle. Ask your organizer for your latest invite link!"}
          </p>
        </div>
      </div>
    );
  }

  // Spoiler-Safe Identity Gate
  if (!identityConfirmed) {
    return (
      <div className="max-w-lg mx-auto px-4 py-12 sm:py-20">
        <motion.div
          initial={{ opacity: 0, y: 18 }}
          animate={{ opacity: 1, y: 0 }}
          className="santa-card rounded-3xl p-7 sm:p-10 text-center space-y-6"
        >
          <div className="h-2 w-full candy-stripe rounded-full" />
          <div className="text-5xl animate-float-slow">🤫🎅</div>
          <div className="space-y-2">
            <span className="inline-flex items-center gap-1.5 text-xs font-extrabold uppercase tracking-widest text-[var(--primary)]">
              <Lock className="w-3.5 h-3.5" />
              Spoiler Protection Checkpoint
            </span>
            <h1 className="font-display text-2xl sm:text-3xl font-bold">
              Hold On! Are You {portal.me.name}?
            </h1>
            <p className="text-sm text-[var(--text-muted)] leading-relaxed">
              This private portal for <strong>{portal.event.title}</strong> contains{" "}
              <strong>{portal.me.name}&apos;s</strong> top-secret Secret Santa match.
              If you&apos;re the organizer or someone else, close this tab to keep the magic intact!
            </p>
          </div>
          <button
            type="button"
            onClick={() => {
              playSound("jingle");
              setIdentityConfirmed(true);
            }}
            className="btn-primary w-full py-3.5 rounded-2xl text-base inline-flex items-center justify-center gap-2"
          >
            <Sparkles className="w-5 h-5" />
            Yes, I&apos;m {portal.me.name}! Open My Portal
          </button>
        </motion.div>
      </div>
    );
  }

  const unreadSantaMsgs = portal.messages_from_my_santa.length;

  return (
    <div className="max-w-4xl mx-auto px-4 sm:px-6 py-8 space-y-6">
      {/* Event Info Header */}
      <div className="santa-card rounded-3xl p-6 sm:p-8 space-y-4">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div>
            <p className="text-xs font-extrabold uppercase tracking-widest text-[var(--primary)]">
              Welcome, {portal.me.name} • Hosted by {portal.event.organizer_name}
            </p>
            <h1 className="font-display text-3xl sm:text-4xl font-bold mt-1">
              {portal.event.title}
            </h1>
          </div>

          <span
            className={`inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full text-xs font-bold ${
              portal.me.acknowledged
                ? "bg-emerald-500/15 text-emerald-700 dark:text-emerald-300"
                : "bg-amber-500/15 text-amber-700 dark:text-amber-300"
            }`}
          >
            {portal.me.acknowledged ? (
              <>
                <CheckCircle2 className="w-4 h-4" />
                {copy.missionAcceptedBadge}
              </>
            ) : (
              <>
                <Gift className="w-4 h-4" />
                Unwrap &amp; Accept Mission
              </>
            )}
          </span>
        </div>

        <div className="flex flex-wrap gap-2.5 text-xs font-semibold">
          {portal.event.budget && (
            <span className="px-3 py-1.5 rounded-full bg-[var(--surface-muted)] inline-flex items-center gap-1.5">
              <Coins className="w-3.5 h-3.5 text-amber-500" />
              Budget: {portal.event.budget}
            </span>
          )}
          {portal.event.exchange_date && (
            <span className="px-3 py-1.5 rounded-full bg-[var(--surface-muted)] inline-flex items-center gap-1.5">
              <Calendar className="w-3.5 h-3.5 text-[var(--primary)]" />
              Exchange:{" "}
              {new Date(portal.event.exchange_date).toLocaleDateString()}
            </span>
          )}
          <span className="px-3 py-1.5 rounded-full bg-[var(--surface-muted)] inline-flex items-center gap-1.5">
            <ShieldCheck className="w-3.5 h-3.5 text-emerald-500" />
            Private Magic Link Session
          </span>
        </div>

        {portal.event.custom_note && (
          <div className="rounded-2xl bg-[var(--surface-muted)] px-4 py-3 text-sm">
            <strong>📜 Organizer Note:</strong> {portal.event.custom_note}
          </div>
        )}
      </div>

      {/* Portal Tabs */}
      <div className="grid grid-cols-3 gap-2 p-1.5 rounded-2xl bg-[var(--surface-muted)] border border-[var(--border)]">
        <button
          type="button"
          onClick={() => {
            playSound("click");
            setActiveTab("match");
          }}
          className={`py-2.5 px-3 rounded-xl text-xs sm:text-sm font-bold flex items-center justify-center gap-2 transition-all ${
            activeTab === "match"
              ? "bg-[var(--surface)] shadow-sm text-[var(--primary)]"
              : "text-[var(--text-muted)]"
          }`}
        >
          <Gift className="w-4 h-4" />
          <span>My Match</span>
        </button>

        <button
          type="button"
          onClick={() => {
            playSound("click");
            setActiveTab("wishlist");
          }}
          className={`py-2.5 px-3 rounded-xl text-xs sm:text-sm font-bold flex items-center justify-center gap-2 transition-all ${
            activeTab === "wishlist"
              ? "bg-[var(--surface)] shadow-sm text-[var(--primary)]"
              : "text-[var(--text-muted)]"
          }`}
        >
          <Heart className="w-4 h-4" />
          <span>My Wishlist ({myItems.length})</span>
        </button>

        <button
          type="button"
          onClick={() => {
            playSound("click");
            setActiveTab("qa");
          }}
          className={`py-2.5 px-3 rounded-xl text-xs sm:text-sm font-bold flex items-center justify-center gap-2 transition-all ${
            activeTab === "qa"
              ? "bg-[var(--surface)] shadow-sm text-[var(--primary)]"
              : "text-[var(--text-muted)]"
          }`}
        >
          <MessageCircleQuestion className="w-4 h-4" />
          <span>
            Elf Notes
            {unreadSantaMsgs > 0 ? ` (${unreadSantaMsgs})` : ""}
          </span>
        </button>
      </div>

      {/* TAB 1: MY SECRET MATCH */}
      {activeTab === "match" && portal.assigned_recipient && (
        <GiftUnwrapBox
          recipientName={portal.assigned_recipient.name}
          recipientWishlist={portal.assigned_recipient.wishlist}
          recipientAvoidNotes={portal.assigned_recipient.avoid_notes}
          recipientUpdatedAt={portal.assigned_recipient.updated_at}
          acknowledged={portal.me.acknowledged}
          acknowledging={acknowledging}
          onAcknowledge={handleAcknowledge}
          onRefresh={() => loadPortal(true)}
        />
      )}

      {/* TAB 2: MY WISHLIST EDITOR */}
      {activeTab === "wishlist" && (
        <div className="santa-card rounded-3xl p-6 sm:p-8 space-y-6">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div>
              <h2 className="font-display text-2xl font-bold">
                Your Personal Wishlist
              </h2>
              <p className="text-sm text-[var(--text-muted)]">
                Give your Secret Santa great ideas! Any updates appear on their portal immediately.
              </p>
            </div>
            <button
              type="button"
              disabled={savingWishlist}
              onClick={handleSaveWishlist}
              className="btn-primary px-5 py-2.5 rounded-2xl text-sm inline-flex items-center justify-center gap-2 shrink-0"
            >
              <Save className="w-4 h-4" />
              {savingWishlist ? "Saving..." : "Save Wishlist"}
            </button>
          </div>

          {/* Add New Wishlist Item Form */}
          <form
            onSubmit={handleAddWishlistItem}
            className="rounded-2xl bg-[var(--surface-muted)] p-4 sm:p-5 space-y-3 border border-[var(--border)]"
          >
            <p className="text-xs font-extrabold uppercase tracking-wider text-[var(--text-muted)]">
              Add a Gift Idea
            </p>
            <div className="grid sm:grid-cols-3 gap-3">
              <input
                type="text"
                required
                value={newTitle}
                onChange={(e) => setNewTitle(e.target.value)}
                placeholder="Gift idea * (e.g. Cozy fleece throw)"
                className="input-festive sm:col-span-2 px-3.5 py-2.5 rounded-xl text-sm"
              />
              <select
                value={newPriority}
                onChange={(e) =>
                  setNewPriority(e.target.value as "high" | "medium" | "low")
                }
                className="input-festive px-3.5 py-2.5 rounded-xl text-sm font-semibold"
              >
                <option value="high">🔥 Top Pick</option>
                <option value="medium">✨ Would Love</option>
                <option value="low">🎁 Nice Bonus</option>
              </select>
            </div>
            <div className="grid sm:grid-cols-2 gap-3">
              <input
                type="text"
                value={newUrl}
                onChange={(e) => setNewUrl(e.target.value)}
                placeholder="Optional link (e.g. https://...)"
                className="input-festive px-3.5 py-2.5 rounded-xl text-sm"
              />
              <input
                type="text"
                value={newNotes}
                onChange={(e) => setNewNotes(e.target.value)}
                placeholder="Optional note (size, color, brand...)"
                className="input-festive px-3.5 py-2.5 rounded-xl text-sm"
              />
            </div>
            <div className="flex justify-end">
              <button
                type="submit"
                className="btn-secondary px-4 py-2 rounded-xl text-xs inline-flex items-center gap-1.5"
              >
                <Plus className="w-4 h-4" />
                Add to List
              </button>
            </div>
          </form>

          {/* Current Items */}
          {myItems.length === 0 ? (
            <div className="text-center py-8 text-sm text-[var(--text-muted)]">
              <p className="font-semibold">{copy.emptyWishlist}</p>
              <p className="text-xs mt-1">
                Add a couple ideas above and click <strong>Save Wishlist</strong>!
              </p>
            </div>
          ) : (
            <div className="space-y-2.5">
              {myItems.map((item) => (
                <div
                  key={item.id}
                  className="rounded-2xl border border-[var(--border)] bg-[var(--surface-elevated)] p-4 flex items-start justify-between gap-3"
                >
                  <div className="space-y-1 min-w-0">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="font-bold text-sm">{item.title}</span>
                      <span className="text-[10px] font-bold uppercase px-2 py-0.5 rounded-full bg-[var(--surface-muted)] text-[var(--text-muted)]">
                        {item.priority || "medium"}
                      </span>
                    </div>
                    {item.notes && (
                      <p className="text-xs text-[var(--text-muted)]">{item.notes}</p>
                    )}
                    {item.url && (
                      <p className="text-xs text-[var(--primary)] truncate">
                        {item.url}
                      </p>
                    )}
                  </div>
                  <button
                    type="button"
                    onClick={() => handleRemoveWishlistItem(item.id)}
                    className="p-2 rounded-lg text-[var(--text-muted)] hover:text-rose-500 hover:bg-rose-500/10"
                    aria-label={`Remove ${item.title}`}
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              ))}
            </div>
          )}

          {/* Allergies / Sizes / Avoid Notes */}
          <div className="space-y-2 pt-2 border-t border-[var(--border)]">
            <label className="text-xs font-bold uppercase tracking-wider text-[var(--text-muted)] block">
              Allergies, Clothing Sizes, or &ldquo;Please Don&apos;t Buy Me...&rdquo; Notes
            </label>
            <textarea
              rows={3}
              value={myAvoidNotes}
              onChange={(e) => setMyAvoidNotes(e.target.value)}
              placeholder="e.g. Hoodie size L, love dark chocolate, allergic to hazelnuts, please no coffee mugs!"
              className="input-festive w-full px-4 py-3 rounded-2xl text-sm resize-none"
            />
          </div>

          <div className="flex justify-end">
            <button
              type="button"
              disabled={savingWishlist}
              onClick={handleSaveWishlist}
              className="btn-primary px-6 py-3 rounded-2xl text-sm inline-flex items-center gap-2"
            >
              <Save className="w-4 h-4" />
              {savingWishlist ? "Saving Wishlist..." : "Save All Wishlist Changes"}
            </button>
          </div>
        </div>
      )}

      {/* TAB 3: ANONYMOUS ELF NOTES */}
      {activeTab === "qa" && (
        <div className="grid md:grid-cols-2 gap-6">
          {/* Panel A: Ask Your Assigned Giftee Anonymously */}
          <div className="santa-card rounded-3xl p-6 flex flex-col justify-between space-y-4">
            <div className="space-y-4">
              <div>
                <span className="text-[11px] font-extrabold uppercase tracking-wider text-[var(--primary)]">
                  You Are Their Secret Santa 🤫
                </span>
                <h3 className="font-display text-xl font-bold">
                  Ask {portal.assigned_recipient?.name} Anonymously
                </h3>
                <p className="text-xs text-[var(--text-muted)]">
                  Your name is never shown—they only see &ldquo;Your Secret Santa&rdquo;.
                </p>
              </div>

              <div className="space-y-2.5 max-h-64 overflow-y-auto pr-1">
                {portal.messages_with_my_giftee.length === 0 ? (
                  <p className="text-xs text-[var(--text-muted)] italic py-4 text-center">
                    No notes sent yet. Ask about sizes, favorite flavors, or wishlist hints!
                  </p>
                ) : (
                  portal.messages_with_my_giftee.map((m) => (
                    <div
                      key={m.id}
                      className={`p-3 rounded-2xl text-xs leading-relaxed ${
                        m.sender_role === "SANTA"
                          ? "bg-[var(--primary)] text-white ml-6"
                          : "bg-[var(--surface-muted)] mr-6"
                      }`}
                    >
                      <p className="font-bold text-[10px] uppercase opacity-80 mb-0.5">
                        {m.sender_role === "SANTA"
                          ? "You (Secret Santa)"
                          : portal.assigned_recipient?.name}
                      </p>
                      <p>{m.body}</p>
                    </div>
                  ))
                )}
              </div>
            </div>

            <form
              onSubmit={(e) => handleSendAnonymous("to_giftee", e)}
              className="flex gap-2 pt-2 border-t border-[var(--border)]"
            >
              <input
                type="text"
                value={questionToGiftee}
                onChange={(e) => setQuestionToGiftee(e.target.value)}
                placeholder="Ask a sneaky gift question..."
                className="input-festive flex-1 px-3.5 py-2.5 rounded-xl text-xs"
              />
              <button
                type="submit"
                disabled={sendingMsg || !questionToGiftee.trim()}
                className="btn-primary px-4 py-2.5 rounded-xl text-xs inline-flex items-center gap-1"
              >
                <Send className="w-3.5 h-3.5" />
                Send
              </button>
            </form>
          </div>

          {/* Panel B: Reply to Your Anonymous Secret Santa */}
          <div className="santa-card rounded-3xl p-6 flex flex-col justify-between space-y-4">
            <div className="space-y-4">
              <div>
                <span className="text-[11px] font-extrabold uppercase tracking-wider text-[var(--secondary)]">
                  From Your Mystery Santa 🎅
                </span>
                <h3 className="font-display text-xl font-bold">
                  Messages From Your Santa
                </h3>
                <p className="text-xs text-[var(--text-muted)]">
                  If your Secret Santa needs a hint for your gift, their anonymous questions show up here.
                </p>
              </div>

              <div className="space-y-2.5 max-h-64 overflow-y-auto pr-1">
                {portal.messages_from_my_santa.length === 0 ? (
                  <p className="text-xs text-[var(--text-muted)] italic py-4 text-center">
                    No messages from your Secret Santa yet — or leave them a helpful note below!
                  </p>
                ) : (
                  portal.messages_from_my_santa.map((m) => (
                    <div
                      key={m.id}
                      className={`p-3 rounded-2xl text-xs leading-relaxed ${
                        m.sender_role === "GIFTEE"
                          ? "bg-[var(--secondary)] text-white ml-6"
                          : "bg-[var(--surface-muted)] mr-6"
                      }`}
                    >
                      <p className="font-bold text-[10px] uppercase opacity-80 mb-0.5">
                        {m.sender_role === "GIFTEE" ? "You" : "Your Secret Santa 🎅"}
                      </p>
                      <p>{m.body}</p>
                    </div>
                  ))
                )}
              </div>
            </div>

            <form
              onSubmit={(e) => handleSendAnonymous("to_santa", e)}
              className="flex gap-2 pt-2 border-t border-[var(--border)]"
            >
              <input
                type="text"
                value={replyToSanta}
                onChange={(e) => setReplyToSanta(e.target.value)}
                placeholder="Reply or drop a hint for your Santa..."
                className="input-festive flex-1 px-3.5 py-2.5 rounded-xl text-xs"
              />
              <button
                type="submit"
                disabled={sendingMsg || !replyToSanta.trim()}
                className="btn-secondary px-4 py-2.5 rounded-xl text-xs inline-flex items-center gap-1"
              >
                <Send className="w-3.5 h-3.5" />
                Reply
              </button>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
