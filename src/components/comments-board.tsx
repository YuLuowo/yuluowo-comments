"use client";

import {
  ChevronLeft,
  ChevronRight,
  Loader2,
  LogOut,
  MessageSquare,
  Trash2,
} from "lucide-react";
import { useCallback, useEffect, useRef, useState } from "react";
import { Button } from "@/components/ui/button";
import { UserAvatar } from "@/components/user-avatar";
import {
  COMMENTS_PER_PAGE,
  type CommentsPageResponse,
  MAX_COMMENT_LENGTH,
  type SessionUser,
} from "@/lib/discord";
import { createClient } from "@/lib/supabase/client";

interface CommentsBoardProps {
  initialUser: SessionUser | null;
  initialData: CommentsPageResponse;
}

function DiscordIcon({ className }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 640 512"
      fill="currentColor"
      className={className}
      aria-hidden="true"
    >
      <path d="M524.531 69.836a1.5 1.5 0 0 0-.764-.7A485.065 485.065 0 0 0 404.081 32.03a1.816 1.816 0 0 0-1.923.91 337.461 337.461 0 0 0-14.9 30.6 447.848 447.848 0 0 0-134.426 0 309.541 309.541 0 0 0-15.135-30.6 1.89 1.89 0 0 0-1.924-.91 483.689 483.689 0 0 0-119.688 37.107 1.712 1.712 0 0 0-.788.676C39.068 183.651 18.186 294.69 28.43 404.354a2.016 2.016 0 0 0 .765 1.375 487.666 487.666 0 0 0 146.825 74.189 1.9 1.9 0 0 0 2.063-.676A348.2 348.2 0 0 0 208.12 430.4a1.86 1.86 0 0 0-1.019-2.588 321.173 321.173 0 0 1-45.868-21.853 1.885 1.885 0 0 1-.185-3.126 251.047 251.047 0 0 0 9.109-7.137 1.819 1.819 0 0 1 1.9-.256c96.229 43.917 200.41 43.917 295.5 0a1.812 1.812 0 0 1 1.924.233 234.533 234.533 0 0 0 9.132 7.16 1.884 1.884 0 0 1-.162 3.126 301.407 301.407 0 0 1-45.89 21.83 1.875 1.875 0 0 0-1 2.611 391.055 391.055 0 0 0 30.014 48.815 1.864 1.864 0 0 0 2.063.7 486.048 486.048 0 0 0 146.942-74.189 1.992 1.992 0 0 0 .788-1.352c12.4-128.431-20.9-238.556-88.081-334.541ZM222.491 337.58c-28.972 0-52.844-26.587-52.844-59.239s23.409-59.241 52.844-59.241c29.665 0 53.306 26.82 52.843 59.239 0 32.654-23.41 59.241-52.843 59.241Zm195.38 0c-28.971 0-52.843-26.587-52.843-59.239s23.409-59.241 52.843-59.241c29.667 0 53.307 26.82 52.844 59.239 0 32.654-23.177 59.241-52.844 59.241Z" />
    </svg>
  );
}

function formatTimestamp(isoString: string): string {
  const date = new Date(isoString);
  if (Number.isNaN(date.getTime())) return "";
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");
  const hours = String(date.getHours()).padStart(2, "0");
  const minutes = String(date.getMinutes()).padStart(2, "0");
  return `${year}/${month}/${day} ${hours}:${minutes}`;
}

function buildPaginationSlots(
  current: number,
  total: number,
): (number | "ellipsis-left" | "ellipsis-right")[] {
  if (total <= 7) {
    return Array.from({ length: total }, (_, index) => index + 1);
  }
  const slots: (number | "ellipsis-left" | "ellipsis-right")[] = [1];
  if (current > 3) slots.push("ellipsis-left");
  const start = Math.max(2, current - 1);
  const end = Math.min(total - 1, current + 1);
  for (let p = start; p <= end; p += 1) {
    slots.push(p);
  }
  if (current < total - 2) slots.push("ellipsis-right");
  slots.push(total);
  return slots;
}

export function CommentsBoard({
  initialUser,
  initialData,
}: CommentsBoardProps) {
  const [user, setUser] = useState<SessionUser | null>(initialUser);
  const [data, setData] = useState<CommentsPageResponse>(initialData);
  const [content, setContent] = useState("");
  const [mounted, setMounted] = useState(false);

  const [loadingPage, setLoadingPage] = useState(false);
  const [authBusy, setAuthBusy] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [deletingId, setDeletingId] = useState<string | null>(null);
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  const popupRef = useRef<Window | null>(null);

  useEffect(() => {
    setMounted(true);
  }, []);

  const fetchSession = useCallback(async () => {
    const res = await fetch("/api/auth/session", { cache: "no-store" });
    if (!res.ok) return null;
    const json = (await res.json()) as { user: SessionUser | null };
    setUser(json.user);
    return json.user;
  }, []);

  const fetchComments = useCallback(async (page: number) => {
    setLoadingPage(true);
    try {
      const res = await fetch(
        `/api/comments?page=${page}&limit=${COMMENTS_PER_PAGE}`,
        { cache: "no-store" },
      );
      if (!res.ok) {
        throw new Error("Failed to load comments.");
      }
      const json = (await res.json()) as CommentsPageResponse;
      setData(json);
    } catch {
      setErrorMessage("Could not refresh comments. Please try again.");
    } finally {
      setLoadingPage(false);
    }
  }, []);

  useEffect(() => {
    const handleMessage = async (event: MessageEvent) => {
      if (event.origin !== window.location.origin) return;
      if (
        typeof event.data === "object" &&
        event.data !== null &&
        event.data.type === "yuluowo:auth-complete"
      ) {
        setAuthBusy(false);
        if (event.data.success) {
          setErrorMessage(null);
          await Promise.all([fetchSession(), fetchComments(data.page)]);
        } else {
          setErrorMessage(
            event.data.error || "Discord sign-in did not complete.",
          );
        }
      }
    };

    window.addEventListener("message", handleMessage);
    return () => window.removeEventListener("message", handleMessage);
  }, [data.page, fetchComments, fetchSession]);

  const handleSignInWithDiscord = async () => {
    setErrorMessage(null);
    setAuthBusy(true);

    try {
      const supabase = createClient();
      const redirectTo = `${window.location.origin}/auth/callback?popup=1`;
      const { data: oauthData, error } = await supabase.auth.signInWithOAuth({
        provider: "discord",
        options: {
          redirectTo,
          skipBrowserRedirect: true,
        },
      });

      if (error || !oauthData?.url) {
        setAuthBusy(false);
        setErrorMessage(
          error?.message || "Unable to start Discord sign-in right now.",
        );
        return;
      }

      const width = 500;
      const height = 700;
      const left = window.screenX + (window.outerWidth - width) / 2;
      const top = window.screenY + (window.outerHeight - height) / 2;

      const popup = window.open(
        oauthData.url,
        "yuluowo-discord-auth",
        `width=${width},height=${height},left=${Math.max(0, Math.round(left))},top=${Math.max(0, Math.round(top))},resizable=yes,scrollbars=yes`,
      );

      if (!popup) {
        // Popup was blocked by the browser — fall back seamlessly to same-tab OAuth
        const fallback = await supabase.auth.signInWithOAuth({
          provider: "discord",
          options: {
            redirectTo: `${window.location.origin}/auth/callback`,
          },
        });
        if (fallback.error) {
          setAuthBusy(false);
          setErrorMessage(fallback.error.message);
        }
        return;
      }

      popupRef.current = popup;
      popup.focus();

      // Detect if the user closes the popup manually without finishing login
      const checkClosed = window.setInterval(() => {
        if (popupRef.current?.closed) {
          window.clearInterval(checkClosed);
          setAuthBusy(false);
        }
      }, 600);
    } catch {
      setAuthBusy(false);
      setErrorMessage("Unexpected error starting Discord sign-in.");
    }
  };

  const handleSignOut = async () => {
    setErrorMessage(null);
    setAuthBusy(true);
    try {
      const res = await fetch("/api/auth/session", { method: "DELETE" });
      if (!res.ok) {
        throw new Error("Sign out failed");
      }
      setUser(null);
      setConfirmDeleteId(null);
      await fetchComments(data.page);
    } catch {
      setErrorMessage("Failed to sign out. Please try again.");
    } finally {
      setAuthBusy(false);
    }
  };

  const handleSubmit = async (e?: React.FormEvent) => {
    e?.preventDefault();
    if (!user || submitting) return;

    const trimmed = content.trim();
    if (!trimmed) {
      setErrorMessage("Please write something before posting.");
      return;
    }

    setErrorMessage(null);
    setSubmitting(true);

    try {
      const res = await fetch("/api/comments", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ content: trimmed }),
      });

      const json = (await res.json()) as { error?: string };
      if (!res.ok) {
        setErrorMessage(json.error || "Failed to post comment.");
        return;
      }

      setContent("");
      await fetchComments(1);
    } catch {
      setErrorMessage("Network error while posting comment.");
    } finally {
      setSubmitting(false);
    }
  };

  const handleDelete = async (id: string) => {
    if (deletingId) return;
    setErrorMessage(null);
    setDeletingId(id);

    try {
      const res = await fetch(`/api/comments/${id}`, { method: "DELETE" });
      if (!res.ok) {
        const json = (await res.json()) as { error?: string };
        setErrorMessage(json.error || "Failed to delete comment.");
        return;
      }

      setConfirmDeleteId(null);
      const nextPage =
        data.comments.length === 1 && data.page > 1 ? data.page - 1 : data.page;
      await fetchComments(nextPage);
    } catch {
      setErrorMessage("Network error while deleting comment.");
    } finally {
      setDeletingId(null);
    }
  };

  const remainingChars = MAX_COMMENT_LENGTH - content.length;
  const paginationSlots = buildPaginationSlots(data.page, data.totalPages);

  return (
    <div className="space-y-8">
      {/* Header */}
      <section className="space-y-2">
        <div className="flex items-center justify-between gap-4">
          <h1 className="text-3xl font-medium tracking-tight text-foreground sm:text-4xl">
            Comments
          </h1>
          <div className="rounded border border-foreground/12 bg-background/55 px-2.5 py-0.5 font-mono text-[11px] text-muted-foreground">
            {data.totalCount} {data.totalCount === 1 ? "comment" : "comments"}
          </div>
        </div>

        <p className="max-w-xl text-[15px] leading-relaxed text-muted-foreground">
          Want to tell me something? Sign in with Discord and leave a note
          below.
        </p>
      </section>

      {/* Comments List Card */}
      <section
        aria-label="Comments list"
        className="overflow-hidden rounded-lg border border-foreground/12 bg-background/60 backdrop-blur-md"
      >
        {loadingPage && data.comments.length === 0 ? (
          <div className="flex items-center justify-center gap-2 py-16 font-mono text-xs text-muted-foreground">
            <Loader2 className="h-3.5 w-3.5 animate-spin" />
            <span>Loading comments...</span>
          </div>
        ) : data.comments.length === 0 ? (
          <div className="flex flex-col items-center justify-center gap-3 px-6 py-16 text-center">
            <div className="flex h-10 w-10 items-center justify-center rounded-full border border-foreground/12 bg-foreground/[0.03] text-muted-foreground">
              <MessageSquare className="h-4 w-4" />
            </div>
            <div className="space-y-1">
              <p className="text-sm font-medium text-foreground">
                No comments yet
              </p>
              <p className="font-mono text-xs text-muted-foreground">
                Be the first to say hello.
              </p>
            </div>
          </div>
        ) : (
          <ul
            className={`divide-y divide-foreground/10 transition-opacity duration-150 ${
              loadingPage ? "opacity-55" : "opacity-100"
            }`}
          >
            {data.comments.map((comment) => {
              const isConfirming = confirmDeleteId === comment.id;
              const isDeleting = deletingId === comment.id;

              return (
                <li
                  key={comment.id}
                  className="group flex items-start gap-3.5 px-5 py-4 transition-colors hover:bg-foreground/[0.02]"
                >
                  <UserAvatar
                    src={comment.avatarUrl}
                    name={comment.displayName || comment.username}
                  />

                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div className="flex flex-wrap items-center gap-x-2 gap-y-1">
                        <span className="text-sm font-medium text-foreground">
                          {comment.displayName}
                        </span>
                        {comment.username &&
                          comment.username.toLowerCase() !==
                            comment.displayName.toLowerCase() && (
                            <span className="font-mono text-[11px] text-muted-foreground/75">
                              @{comment.username}
                            </span>
                          )}
                        {comment.isOwner && (
                          <span className="rounded border border-foreground/20 bg-foreground/[0.08] px-1.5 py-px font-mono text-[10px] uppercase tracking-wider text-foreground">
                            Owner
                          </span>
                        )}
                        <time
                          dateTime={comment.createdAt}
                          suppressHydrationWarning
                          className="font-mono text-[11px] text-muted-foreground/75"
                        >
                          {mounted ? formatTimestamp(comment.createdAt) : ""}
                        </time>
                      </div>

                      {comment.canDelete && (
                        <div className="flex items-center gap-1.5">
                          {isConfirming ? (
                            <>
                              <button
                                type="button"
                                disabled={isDeleting}
                                onClick={() => handleDelete(comment.id)}
                                className="cursor-pointer rounded border border-foreground/25 bg-foreground px-2 py-0.5 font-mono text-[11px] text-background transition-opacity hover:opacity-85 disabled:opacity-50"
                              >
                                {isDeleting ? "Deleting..." : "Confirm"}
                              </button>
                              <button
                                type="button"
                                disabled={isDeleting}
                                onClick={() => setConfirmDeleteId(null)}
                                className="cursor-pointer rounded border border-foreground/12 px-2 py-0.5 font-mono text-[11px] text-muted-foreground transition-colors hover:text-foreground"
                              >
                                Cancel
                              </button>
                            </>
                          ) : (
                            <button
                              type="button"
                              onClick={() => setConfirmDeleteId(comment.id)}
                              aria-label="Delete comment"
                              className="inline-flex h-7 w-7 cursor-pointer items-center justify-center rounded-md text-muted-foreground/60 opacity-70 transition-all hover:bg-foreground/[0.06] hover:text-foreground group-hover:opacity-100"
                            >
                              <Trash2 className="h-3.5 w-3.5" />
                            </button>
                          )}
                        </div>
                      )}
                    </div>

                    <p className="mt-1.5 whitespace-pre-wrap break-words text-[14.5px] leading-relaxed text-foreground/88">
                      {comment.content}
                    </p>
                  </div>
                </li>
              );
            })}
          </ul>
        )}

        {/* Pagination */}
        {data.totalPages > 1 && (
          <div className="flex items-center justify-center gap-1.5 border-t border-foreground/10 px-5 py-3.5">
            <button
              type="button"
              disabled={loadingPage || data.page <= 1}
              onClick={() => fetchComments(data.page - 1)}
              aria-label="Previous page"
              className="inline-flex h-8 w-8 cursor-pointer items-center justify-center rounded-md border border-foreground/12 text-muted-foreground transition-colors hover:bg-foreground/[0.06] hover:text-foreground disabled:cursor-not-allowed disabled:opacity-35"
            >
              <ChevronLeft className="h-3.5 w-3.5" />
            </button>

            {paginationSlots.map((slot) =>
              typeof slot === "string" ? (
                <span
                  key={slot}
                  className="px-1.5 font-mono text-xs text-muted-foreground/60"
                >
                  ...
                </span>
              ) : (
                <button
                  key={slot}
                  type="button"
                  disabled={loadingPage}
                  onClick={() => fetchComments(slot)}
                  aria-current={slot === data.page ? "page" : undefined}
                  className={`inline-flex h-8 min-w-8 cursor-pointer items-center justify-center rounded-md border px-2 font-mono text-xs transition-colors ${
                    slot === data.page
                      ? "border-foreground bg-foreground text-background"
                      : "border-foreground/12 text-muted-foreground hover:bg-foreground/[0.06] hover:text-foreground"
                  }`}
                >
                  {slot}
                </button>
              ),
            )}

            <button
              type="button"
              disabled={loadingPage || data.page >= data.totalPages}
              onClick={() => fetchComments(data.page + 1)}
              aria-label="Next page"
              className="inline-flex h-8 w-8 cursor-pointer items-center justify-center rounded-md border border-foreground/12 text-muted-foreground transition-colors hover:bg-foreground/[0.06] hover:text-foreground disabled:cursor-not-allowed disabled:opacity-35"
            >
              <ChevronRight className="h-3.5 w-3.5" />
            </button>
          </div>
        )}
      </section>

      {/* Composer Card */}
      <section
        aria-label="Write a comment"
        className="rounded-lg border border-foreground/12 bg-background/60 p-5 backdrop-blur-md"
      >
        <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            {user ? (
              <UserAvatar
                src={user.avatarUrl}
                name={user.displayName || user.username}
                size="sm"
              />
            ) : (
              <div className="flex h-8 w-8 items-center justify-center rounded-full border border-foreground/12 bg-foreground/[0.05] font-mono text-[11px] text-muted-foreground">
                ?
              </div>
            )}

            <div className="leading-tight">
              <div className="flex items-center gap-2">
                <span className="text-sm font-medium text-foreground">
                  {user ? user.displayName : "Guest"}
                </span>
                {user?.isOwner && (
                  <span className="rounded border border-foreground/20 bg-foreground/[0.08] px-1.5 py-px font-mono text-[10px] uppercase tracking-wider text-foreground">
                    Owner
                  </span>
                )}
              </div>
              <p className="mt-0.5 font-mono text-[11px] text-muted-foreground">
                {user ? `@${user.username}` : "Sign in with Discord to comment"}
              </p>
            </div>
          </div>

          {user ? (
            <Button
              type="button"
              variant="outline"
              size="sm"
              disabled={authBusy}
              onClick={handleSignOut}
              className="h-8 gap-1.5 border-foreground/15 bg-transparent px-3 font-mono text-xs font-normal text-muted-foreground hover:bg-foreground/[0.06] hover:text-foreground"
            >
              {authBusy ? (
                <Loader2 className="h-3.5 w-3.5 animate-spin" />
              ) : (
                <LogOut className="h-3.5 w-3.5" />
              )}
              <span>Sign out</span>
            </Button>
          ) : (
            <Button
              type="button"
              size="sm"
              disabled={authBusy}
              onClick={handleSignInWithDiscord}
              className="h-8 gap-2 px-3.5 text-xs font-normal"
            >
              {authBusy ? (
                <Loader2 className="h-3.5 w-3.5 animate-spin" />
              ) : (
                <DiscordIcon className="h-3.5 w-3.5" />
              )}
              <span>
                {authBusy ? "Waiting for Discord..." : "Sign in with Discord"}
              </span>
            </Button>
          )}
        </div>

        <form onSubmit={handleSubmit} className="space-y-3">
          <textarea
            value={content}
            onChange={(e) => {
              if (e.target.value.length <= MAX_COMMENT_LENGTH) {
                setContent(e.target.value);
              }
              if (errorMessage) setErrorMessage(null);
            }}
            onKeyDown={(e) => {
              if ((e.metaKey || e.ctrlKey) && e.key === "Enter") {
                e.preventDefault();
                handleSubmit();
              }
            }}
            maxLength={MAX_COMMENT_LENGTH}
            rows={4}
            placeholder={
              user
                ? "Write your comment... (Cmd/Ctrl + Enter to post)"
                : "Write your comment..."
            }
            className="min-h-[112px] w-full resize-y rounded-md border border-foreground/12 bg-background/70 px-3.5 py-3 text-sm leading-relaxed text-foreground placeholder:text-muted-foreground/60 transition-colors focus:border-foreground/35 focus:outline-none"
          />

          {errorMessage && (
            <p
              role="alert"
              className="rounded-md border border-foreground/20 bg-foreground/[0.05] px-3 py-2 font-mono text-xs text-foreground/90"
            >
              {errorMessage}
            </p>
          )}

          <div className="flex flex-wrap items-center justify-between gap-3 pt-0.5">
            <span
              className={`font-mono text-xs ${
                remainingChars <= 30
                  ? "text-foreground"
                  : "text-muted-foreground"
              }`}
            >
              {remainingChars} characters left
            </span>

            <div className="flex items-center gap-2">
              {!user && (
                <span className="mr-1 font-mono text-xs text-muted-foreground/75">
                  Sign in to comment
                </span>
              )}
              <Button
                type="button"
                variant="outline"
                size="sm"
                disabled={!content.length || submitting}
                onClick={() => {
                  setContent("");
                  setErrorMessage(null);
                }}
                className="h-8 border-foreground/15 bg-transparent px-3.5 text-xs font-normal hover:bg-foreground/[0.06]"
              >
                Clear
              </Button>
              <Button
                type="submit"
                size="sm"
                disabled={!user || !content.trim() || submitting}
                className="h-8 gap-1.5 px-4 text-xs font-normal"
              >
                {submitting && <Loader2 className="h-3.5 w-3.5 animate-spin" />}
                <span>{submitting ? "Posting..." : "Post Comment"}</span>
              </Button>
            </div>
          </div>
        </form>
      </section>
    </div>
  );
}
