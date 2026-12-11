import { createFileRoute } from "@tanstack/react-router";
import { useEffect, useRef, useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import { Checkbox } from "@/components/ui/checkbox";
import { toast } from "sonner";
import { MessageSquareText, Send, Search, Inbox, Trash2 } from "lucide-react";
import {
  listConversations,
  getConversation,
  sendReply,
  deleteInboxMessages,
  syncInboxReplies,
} from "@/lib/inbox.functions";
import { supabase } from "@/integrations/supabase/client";

export const Route = createFileRoute("/_authenticated/app/inbox")({
  head: () => ({ meta: [
    { title: "SMS Inbox — Xellvio" },
    { name: "description", content: "View incoming SMS replies and follow up with your Xellvio contacts." },
    { property: "og:title", content: "SMS Inbox — Xellvio" },
    { property: "og:description", content: "View incoming SMS replies and follow up with your Xellvio contacts." },
    { property: "og:type", content: "website" },
    { name: "twitter:card", content: "summary" },
  ] }),
  component: InboxPage,
});

function formatTime(iso: string) {
  const d = new Date(iso);
  const today = new Date();
  if (d.toDateString() === today.toDateString()) {
    return d.toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" });
  }
  return d.toLocaleDateString([], { month: "short", day: "numeric" });
}

function InboxPage() {
  const qc = useQueryClient();
  const listFn = useServerFn(listConversations);
  const getFn = useServerFn(getConversation);
  const replyFn = useServerFn(sendReply);
  const deleteFn = useServerFn(deleteInboxMessages);
  const syncFn = useServerFn(syncInboxReplies);

  const [selected, setSelected] = useState<string | null>(null);
  const [checkedPhones, setCheckedPhones] = useState<Set<string>>(new Set());
  const [search, setSearch] = useState("");
  const [leadsOnly, setLeadsOnly] = useState(false);
  const [draft, setDraft] = useState("");
  const [manualPhone, setManualPhone] = useState("");
  const [readMap, setReadMap] = useState<Record<string, string>>(() => {
    if (typeof window === "undefined") return {};
    try {
      return JSON.parse(localStorage.getItem("inbox_read_map") ?? "{}");
    } catch {
      return {};
    }
  });
  const markRead = (phone: string, at: string) => {
    setReadMap((prev) => {
      if (prev[phone] && prev[phone] >= at) return prev;
      const next = { ...prev, [phone]: at };
      try {
        localStorage.setItem("inbox_read_map", JSON.stringify(next));
      } catch {
        /* ignore */
      }
      return next;
    });
  };
  const isUnread = (phone: string, lastAt: string, lastDir: "inbound" | "outbound") =>
    lastDir === "inbound" && (!readMap[phone] || readMap[phone] < lastAt);
  const scrollRef = useRef<HTMLDivElement>(null);

  const convos = useQuery({
    queryKey: ["inbox", "conversations"],
    queryFn: () => listFn(),
    refetchInterval: 15000,
  });
  // Refresh carrier-held replies separately so history reads never delay the inbox list.
  const sync = useQuery({
    queryKey: ["inbox-recovery"], queryFn: () => syncFn(), refetchInterval: 60000, retry: 1,
  });
  useEffect(() => {
    if (sync.dataUpdatedAt) qc.invalidateQueries({ queryKey: ["inbox"] });
  }, [sync.dataUpdatedAt, qc]);

  // Track last-seen timestamp per account so the sidebar badge clears on visit.
  const lastSeenKeyRef = useRef<string | null>(null);
  useEffect(() => {
    // Use the newest inbound timestamp we can see, otherwise now.
    const newestInbound = (convos.data ?? [])
      .filter((c) => c.lastDirection === "inbound")
      .map((c) => c.lastAt)
      .sort()
      .pop();
    const stamp = newestInbound ?? new Date().toISOString();
    try {
      // Save under both possible account keys so the sidebar query picks it up.
      const keys = Object.keys(localStorage).filter((k) => k.startsWith("inbox_last_seen_"));
      for (const k of keys) localStorage.setItem(k, stamp);
      // Also write a generic self key.
      localStorage.setItem("inbox_last_seen_self", stamp);
      lastSeenKeyRef.current = stamp;
      qc.invalidateQueries({ queryKey: ["inbox-unread"] });
    } catch {
      /* ignore */
    }
  }, [convos.data, qc]);

  // Count new inbound replies since page opened.
  const openedAtRef = useRef<string>(new Date(Date.now() - 60_000).toISOString());
  const newRepliesSinceOpen = (convos.data ?? []).filter(
    (c) => c.lastDirection === "inbound" && c.lastAt > openedAtRef.current,
  ).length;

  const thread = useQuery({
    queryKey: ["inbox", "thread", selected],
    queryFn: () => {
      if (!selected) return { phone: "", messages: [] };
      return getFn({ data: { phone: selected } });
    },
    enabled: !!selected,
    refetchInterval: selected ? 8000 : false,
  });

  const reply = useMutation({
    mutationFn: (vars: { phone: string; body: string }) => replyFn({ data: vars }),
    onSuccess: () => {
      setDraft("");
      qc.invalidateQueries({ queryKey: ["inbox"] });
      toast.success("Reply sent");
    },
    onError: (e: any) => toast.error(e?.message ?? "Failed to send"),
  });

  const deleteMessages = useMutation({
    mutationFn: (vars: { ids?: string[]; phones?: string[] }) => deleteFn({ data: vars }),
    onSuccess: (_data, vars) => {
      if (vars.phones?.some((phone) => phone === selected)) setSelected(null);
      setCheckedPhones(new Set());
      qc.invalidateQueries({ queryKey: ["inbox"] });
      toast.success("Deleted");
    },
    onError: (e: any) => toast.error(e?.message ?? "Failed to delete"),
  });

  // Auto-select first conversation
  useEffect(() => {
    if (!selected && convos.data && convos.data.length > 0) {
      setSelected(convos.data[0].phone);
    }
  }, [convos.data, selected]);

  // Scroll to bottom on new messages, mark selected as read
  useEffect(() => {
    if (scrollRef.current) scrollRef.current.scrollTop = scrollRef.current.scrollHeight;
    if (selected && convos.data) {
      const c = convos.data.find((x) => x.phone === selected);
      if (c) markRead(selected, c.lastAt);
    }
  }, [thread.data?.messages.length, selected, convos.data]);

  // Realtime: refresh on new inbound messages for this account
  useEffect(() => {
    const channel = supabase
      .channel("inbox-thread")
      .on(
        "postgres_changes",
        { event: "INSERT", schema: "public", table: "sms_thread_messages" },
        () => {
          qc.invalidateQueries({ queryKey: ["inbox"] });
        },
      )
      .subscribe();
    return () => {
      supabase.removeChannel(channel);
    };
  }, [qc]);

  const OPT_OUT = /^\s*(stop|stopall|unsubscribe|cancel|end|quit|optout|opt out|revoke)\s*\.?\s*$/i;
  const leadCount = (convos.data ?? []).filter(
    (c) => Boolean(c.lastInboundAt) && !OPT_OUT.test(c.lastInboundBody ?? ""),
  ).length;
  const filtered = (convos.data ?? [])
    .filter((c) => (search ? c.phone.includes(search) : true))
    .filter((c) =>
      leadsOnly ? Boolean(c.lastInboundAt) && !OPT_OUT.test(c.lastInboundBody ?? "") : true,
    );
  const allFilteredChecked =
    filtered.length > 0 && filtered.every((c) => checkedPhones.has(c.phone));

  function togglePhone(phone: string, checked: boolean) {
    setCheckedPhones((prev) => {
      const next = new Set(prev);
      if (checked) next.add(phone);
      else next.delete(phone);
      return next;
    });
  }

  function startNewConversation() {
    const phone = manualPhone.trim();
    if (!/^\+[1-9][0-9]{6,14}$/.test(phone)) {
      toast.error("Use E.164 format, e.g. +15551234567");
      return;
    }
    setSelected(phone);
    setManualPhone("");
  }

  return (
    <div className="flex flex-col gap-4 h-[calc(100vh-8rem)]">
      <div>
        <h1 className="text-2xl font-semibold flex items-center gap-2">
          <Inbox className="size-6" /> Inbox
          {newRepliesSinceOpen > 0 && (
            <Badge className="ml-1 animate-pulse">
              {newRepliesSinceOpen} new {newRepliesSinceOpen === 1 ? "reply" : "replies"}
            </Badge>
          )}
        </h1>
        <p className="text-sm text-muted-foreground">
          Two-way SMS conversations. Replies from contacts land here in real time.
        </p>
      </div>

      {/* Background carrier recovery is best-effort and retried every minute, so its failures never show this banner. */}
      {(convos.isError || thread.isError) && (
        <div role="alert" className="flex items-center justify-between gap-3 border border-destructive/30 bg-destructive/5 p-3 text-sm">
          <span>Some replies could not be loaded. Please try again.</span>
          <Button variant="outline" size="sm" onClick={() => { void convos.refetch(); if (selected) void thread.refetch(); }}>Retry</Button>
        </div>
      )}

      <div className="grid grid-cols-1 md:grid-cols-[320px_1fr] gap-4 flex-1 min-h-0">
        {/* Conversation list */}
        <Card className="flex flex-col min-h-0">
          <div className="p-3 border-b space-y-2">
            <div className="relative">
              <Search className="size-4 absolute left-2 top-1/2 -translate-y-1/2 text-muted-foreground" />
              <Input
                placeholder="Search phone…"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                className="pl-8 h-9"
              />
            </div>
            <div className="flex gap-2">
              <Button size="sm" className="flex-1" variant={leadsOnly ? "secondary" : "default"} onClick={() => setLeadsOnly(false)}>
                All replies
              </Button>
              <Button size="sm" className="flex-1" variant={leadsOnly ? "default" : "secondary"} onClick={() => setLeadsOnly(true)}>
                Leads ({leadCount})
              </Button>
            </div>
            <div className="flex gap-2">
              <Input
                placeholder="+15551234567"
                value={manualPhone}
                onChange={(e) => setManualPhone(e.target.value)}
                className="h-9"
              />
              <Button size="sm" onClick={startNewConversation} variant="secondary">
                New
              </Button>
            </div>
            {filtered.length > 0 && (
              <div className="flex items-center justify-between gap-2 rounded-md border px-2 py-1.5">
                <label className="flex items-center gap-2 text-xs text-muted-foreground">
                  <Checkbox
                    checked={allFilteredChecked}
                    onCheckedChange={(value) => {
                      setCheckedPhones((prev) => {
                        const next = new Set(prev);
                        if (value) filtered.forEach((conversation) => next.add(conversation.phone));
                        else filtered.forEach((conversation) => next.delete(conversation.phone));
                        return next;
                      });
                    }}
                  />
                  Select all
                </label>
                {checkedPhones.size > 0 && (
                  <Button
                    size="sm"
                    variant="destructive"
                    disabled={deleteMessages.isPending}
                    onClick={() => {
                      if (
                        confirm(
                          `Delete ${checkedPhones.size} conversation${checkedPhones.size === 1 ? "" : "s"}?`,
                        )
                      ) {
                        deleteMessages.mutate({ phones: Array.from(checkedPhones) });
                      }
                    }}
                  >
                    <Trash2 className="size-3.5 mr-1" />
                    Delete
                  </Button>
                )}
              </div>
            )}
          </div>
          <div className="flex-1 overflow-y-auto">
            {convos.isLoading ? (
              <div className="p-3 space-y-2">
                <Skeleton className="h-14 w-full" />
                <Skeleton className="h-14 w-full" />
                <Skeleton className="h-14 w-full" />
              </div>
            ) : convos.isError ? (
              <div className="p-6 text-center text-sm text-muted-foreground">Replies are temporarily unavailable.</div>
            ) : filtered.length === 0 ? (
              <div className="p-6 text-center text-sm text-muted-foreground">
                <MessageSquareText className="size-8 mx-auto mb-2 opacity-50" />
                No conversations yet. Replies from your SMS campaigns will appear here.
              </div>
            ) : (
              filtered.map((c) => {
                const unread = isUnread(c.phone, c.lastAt, c.lastDirection);
                const isActive = selected === c.phone;
                return (
                  <div
                    key={c.phone}
                    role="button"
                    tabIndex={0}
                    onClick={(e) => {
                      if ((e.target as HTMLElement).closest('[role="checkbox"]')) return;
                      setSelected(c.phone);
                      markRead(c.phone, c.lastAt);
                    }}
                    onKeyDown={(e) => {
                      if (e.key === "Enter") { setSelected(c.phone); markRead(c.phone, c.lastAt); }
                    }}
                    className={`w-full text-left px-3 py-2.5 border-b transition relative cursor-pointer ${
                      isActive
                        ? "bg-muted"
                        : unread
                          ? "bg-primary/5 hover:bg-primary/10"
                          : "hover:bg-muted/50"
                    }`}
                  >
                    {unread && !isActive && (
                      <span className="absolute left-1 top-1/2 -translate-y-1/2 size-2 rounded-full bg-primary" />
                    )}
                    <div className={`flex items-center gap-2 ${unread ? "pl-3" : ""}`}>
                      <Checkbox
                        checked={checkedPhones.has(c.phone)}
                        onCheckedChange={(value) => togglePhone(c.phone, Boolean(value))}
                        aria-label={`Select ${c.phone}`}
                      />
                      <button
                        type="button"
                        onClick={() => {
                          setSelected(c.phone);
                          markRead(c.phone, c.lastAt);
                        }}
                        className="min-w-0 flex-1 text-left"
                      >
                        <div className="flex items-center justify-between gap-2">
                          <span
                            className={`text-sm truncate ${unread ? "font-bold text-foreground" : "font-medium"}`}
                          >
                            {c.phone}
                          </span>
                          <span
                            className={`text-xs shrink-0 ${unread ? "text-primary font-semibold" : "text-muted-foreground"}`}
                          >
                            {formatTime(c.lastAt)}
                          </span>
                        </div>
                      </button>
                    </div>
                    <div className={`flex items-center gap-1.5 mt-0.5 ${unread ? "pl-3" : ""}`}>
                      {c.lastDirection === "inbound" && (
                        <Badge
                          variant={unread ? "default" : "secondary"}
                          className="text-[10px] h-4 px-1"
                        >
                          {unread ? "new" : "reply"}
                        </Badge>
                      )}
                      <p
                        className={`text-xs truncate ${unread ? "text-foreground font-medium" : "text-muted-foreground"}`}
                      >
                        {c.lastBody}
                      </p>
                    </div>
                  </div>
                );
              })
            )}
          </div>
        </Card>

        {/* Thread view */}
        <Card className="flex flex-col min-h-0">
          {!selected ? (
            <div className="flex-1 flex items-center justify-center text-sm text-muted-foreground">
              Select a conversation to view messages.
            </div>
          ) : (
            <>
              <div className="px-4 py-3 border-b flex items-center justify-between gap-3">
                <div>
                  <div className="font-semibold">{selected}</div>
                  <div className="text-xs text-muted-foreground">SMS conversation</div>
                </div>
                <Button
                  variant="outline"
                  size="sm"
                  disabled={deleteMessages.isPending}
                  onClick={() => {
                    if (selected && confirm(`Delete this conversation with ${selected}?`)) {
                      deleteMessages.mutate({ phones: [selected] });
                    }
                  }}
                >
                  <Trash2 className="size-4 mr-1" />
                  Delete
                </Button>
              </div>
              <div ref={scrollRef} className="flex-1 overflow-y-auto p-4 space-y-2">
                {thread.isLoading ? (
                  <Skeleton className="h-20 w-full" />
                ) : thread.data?.messages.length === 0 ? (
                  <div className="text-center text-sm text-muted-foreground py-8">
                    No messages yet. Send the first one below.
                  </div>
                ) : (
                  thread.data?.messages.map((m) => (
                    <div
                      key={m.id}
                      className={`flex ${m.direction === "outbound" ? "justify-end" : "justify-start"}`}
                    >
                      <div
                        className={`max-w-[75%] rounded-lg px-3 py-2 text-sm ${
                          m.direction === "outbound"
                            ? "bg-primary text-primary-foreground"
                            : "bg-muted"
                        }`}
                      >
                        {m.mediaUrl && /^https?:\/\//i.test(m.mediaUrl) && (
                          <a
                            href={m.mediaUrl}
                            target="_blank"
                            rel="noreferrer"
                            className="mb-2 block overflow-hidden rounded-md border border-primary-foreground/20 bg-background"
                            aria-label="Open sent image"
                          >
                            <img
                              src={m.mediaUrl}
                              alt="Sent attachment"
                              loading="lazy"
                              decoding="async"
                              className="max-h-72 w-full object-contain"
                            />
                          </a>
                        )}
                        <div className="whitespace-pre-wrap break-words">{m.body}</div>
                        <div
                          className={`text-[10px] mt-1 ${
                            m.direction === "outbound"
                              ? "text-primary-foreground/70"
                              : "text-muted-foreground"
                          }`}
                        >
                          {formatTime(m.created_at)}
                          {m.status ? ` · ${m.status}` : ""}
                        </div>
                        {m.source === "thread" && (
                          <Button
                            variant="ghost"
                            size="sm"
                            className={`mt-1 h-6 px-1.5 ${m.direction === "outbound" ? "text-primary-foreground/80 hover:text-primary-foreground hover:bg-primary-foreground/10" : "text-muted-foreground"}`}
                            disabled={deleteMessages.isPending}
                            onClick={() => deleteMessages.mutate({ ids: [m.id] })}
                          >
                            <Trash2 className="size-3" />
                          </Button>
                        )}
                      </div>
                    </div>
                  ))
                )}
              </div>
              <div className="border-t p-3 flex gap-2 items-end">
                <Textarea
                  value={draft}
                  onChange={(e) => setDraft(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === "Enter" && (e.metaKey || e.ctrlKey) && draft.trim()) {
                      reply.mutate({ phone: selected, body: draft.trim() });
                    }
                  }}
                  placeholder="Type a reply… (⌘/Ctrl + Enter to send)"
                  className="min-h-[60px] resize-none"
                />
                <Button
                  onClick={() => reply.mutate({ phone: selected, body: draft.trim() })}
                  disabled={!draft.trim() || reply.isPending}
                >
                  <Send className="size-4 mr-1" />
                  {reply.isPending ? "Sending…" : "Send"}
                </Button>
              </div>
            </>
          )}
        </Card>
      </div>
    </div>
  );
}
