"use client";

import React, { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  ArrowLeft,
  ExternalLink,
  Mail,
  RefreshCw,
  ShieldCheck,
  Sparkles,
} from "lucide-react";
import { useApp } from "@/components/AppProvider";
import { FunnyLoader } from "@/components/FunnyLoader";
import type { DispatchedEmail } from "@/types";

export default function MailroomPage() {
  const { user, loadingAuth, playSound, toast } = useApp();
  const router = useRouter();
  const [emails, setEmails] = useState<DispatchedEmail[]>([]);
  const [resendConfigured, setResendConfigured] = useState(false);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);

  const loadEmails = useCallback(async () => {
    setLoading(true);
    try {
      const res = await fetch("/api/mailroom", { cache: "no-store" });
      if (res.status === 401) {
        router.replace("/auth");
        return;
      }
      const data = await res.json();
      setEmails(data.emails || []);
      setResendConfigured(Boolean(data.resendConfigured));
      if (data.emails?.length && !selectedId) {
        setSelectedId(data.emails[0].id);
      }
    } catch {
      toast("Failed to load North Pole Mailroom.", "error");
    } finally {
      setLoading(false);
    }
  }, [router, selectedId, toast]);

  useEffect(() => {
    if (loadingAuth) return;
    if (!user) {
      router.replace("/auth");
      return;
    }
    loadEmails();
  }, [loadingAuth, user, router, loadEmails]);

  const selected = emails.find((e) => e.id === selectedId) || emails[0] || null;

  // Extract magic link if present so developer/tester can click it cleanly
  const magicLinkMatch = selected?.text_body.match(
    /https?:\/\/[^\s]+\/participant\/[A-Za-z0-9_-]+/
  );

  if (loadingAuth || loading) return <FunnyLoader />;

  return (
    <div className="max-w-6xl mx-auto px-4 sm:px-6 py-8 space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <Link
            href="/dashboard"
            className="inline-flex items-center gap-1.5 text-xs font-bold text-[var(--text-muted)] hover:text-[var(--primary)] mb-2"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            Back to Dashboard
          </Link>
          <h1 className="font-display text-3xl font-bold flex items-center gap-2.5">
            <Mail className="w-7 h-7 text-[var(--primary)]" />
            North Pole Mailroom
          </h1>
          <p className="text-sm text-[var(--text-muted)] mt-1">
            {resendConfigured
              ? "Live Resend delivery is active! Copies of dispatched emails appear here."
              : "Local Outbox Mode: No RESEND_API_KEY needed! Preview festive HTML emails and test participant magic links right here."}
          </p>
        </div>

        <button
          onClick={() => {
            playSound("click");
            loadEmails();
          }}
          className="btn-outline px-4 py-2.5 rounded-xl text-sm inline-flex items-center gap-2 self-start sm:self-auto"
        >
          <RefreshCw className="w-4 h-4" />
          Refresh Outbox
        </button>
      </div>

      <div className="santa-card-muted rounded-2xl px-4 py-3 flex items-center gap-3 text-xs sm:text-sm">
        <ShieldCheck className="w-5 h-5 text-emerald-600 dark:text-emerald-400 shrink-0" />
        <span>
          <strong>100% Spoiler-Safe Emails:</strong> Notice that recipient names are
          never written in email bodies—the secret stays locked inside the interactive
          gift box behind each magic link!
        </span>
      </div>

      {emails.length === 0 ? (
        <div className="santa-card rounded-3xl p-12 text-center space-y-3">
          <div className="text-5xl">📮</div>
          <h2 className="font-display text-xl font-bold">No emails dispatched yet</h2>
          <p className="text-sm text-[var(--text-muted)] max-w-md mx-auto">
            Create an event, add at least 3 participants, and hit Shuffle to see festive
            HTML invitations arrive here!
          </p>
        </div>
      ) : (
        <div className="grid lg:grid-cols-12 gap-5">
          {/* Email List */}
          <div className="lg:col-span-4 santa-card rounded-3xl p-3 space-y-1.5 max-h-[680px] overflow-y-auto">
            {emails.map((em) => (
              <button
                key={em.id}
                onClick={() => {
                  playSound("click");
                  setSelectedId(em.id);
                }}
                className={`w-full text-left p-3.5 rounded-2xl transition-all border ${
                  selected?.id === em.id
                    ? "bg-[var(--primary)]/10 border-[var(--primary)]/40"
                    : "border-transparent hover:bg-[var(--surface-muted)]"
                }`}
              >
                <div className="flex items-center justify-between gap-2 mb-1">
                  <span className="font-bold text-sm truncate">{em.to_name}</span>
                  <span
                    className={`text-[10px] font-extrabold px-2 py-0.5 rounded-full uppercase ${
                      em.mode === "RESEND"
                        ? "bg-emerald-500/15 text-emerald-700 dark:text-emerald-300"
                        : "bg-sky-500/15 text-sky-700 dark:text-sky-300"
                    }`}
                  >
                    {em.mode === "RESEND" ? "Resend" : "Local"}
                  </span>
                </div>
                <p className="text-xs text-[var(--text-muted)] truncate">
                  {em.to_email}
                </p>
                <p className="text-xs font-medium mt-1 line-clamp-1">{em.subject}</p>
              </button>
            ))}
          </div>

          {/* Email Preview */}
          <div className="lg:col-span-8 santa-card rounded-3xl overflow-hidden flex flex-col">
            {selected && (
              <>
                <div className="p-5 border-b border-[var(--border)] space-y-2.5 bg-[var(--surface-elevated)]">
                  <div className="flex flex-wrap items-start justify-between gap-3">
                    <div>
                      <h2 className="font-display text-lg font-bold">
                        {selected.subject}
                      </h2>
                      <p className="text-xs text-[var(--text-muted)] mt-0.5">
                        To: <strong>{selected.to_name}</strong> &lt;{selected.to_email}
                        &gt; • {new Date(selected.created_at + "Z").toLocaleString()}
                      </p>
                    </div>
                    {magicLinkMatch && (
                      <Link
                        href={new URL(magicLinkMatch[0]).pathname}
                        target="_blank"
                        onClick={() => playSound("pop")}
                        className="btn-primary px-3.5 py-2 rounded-xl text-xs inline-flex items-center gap-1.5"
                      >
                        <Sparkles className="w-3.5 h-3.5" />
                        Open {selected.to_name}&apos;s Portal
                        <ExternalLink className="w-3.5 h-3.5" />
                      </Link>
                    )}
                  </div>
                </div>
                <div className="bg-[#fdf6ec] flex-1 min-h-[520px]">
                  <iframe
                    title={`Email preview for ${selected.to_name}`}
                    srcDoc={selected.html}
                    className="w-full h-[540px] border-0"
                    sandbox="allow-popups allow-popups-to-escape-sandbox"
                  />
                </div>
              </>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
