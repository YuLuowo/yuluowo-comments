import { CommentsBoard } from "@/components/comments-board";
import {
  COMMENTS_PER_PAGE,
  type CommentItem,
  type CommentsPageResponse,
  extractDiscordProfile,
  isOwnerDiscordId,
  type SessionUser,
} from "@/lib/discord";
import { createClient } from "@/lib/supabase/server";

export const dynamic = "force-dynamic";

interface CommentRow {
  id: string;
  user_id: string;
  discord_id: string;
  username: string;
  display_name: string;
  avatar_url: string | null;
  content: string;
  created_at: string;
}

async function getInitialBoardState(): Promise<{
  user: SessionUser | null;
  data: CommentsPageResponse;
}> {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  const profile = user ? extractDiscordProfile(user) : null;
  const viewerIsOwner = isOwnerDiscordId(profile?.discordId);

  const sessionUser: SessionUser | null =
    user && profile
      ? {
          id: user.id,
          discordId: profile.discordId,
          username: profile.username,
          displayName: profile.displayName,
          avatarUrl: profile.avatarUrl,
          isOwner: viewerIsOwner,
        }
      : null;

  const [{ count }, { data: rows }] = await Promise.all([
    supabase.from("comments").select("*", { count: "exact", head: true }),
    supabase
      .from("comments")
      .select(
        "id, user_id, discord_id, username, display_name, avatar_url, content, created_at",
      )
      .order("created_at", { ascending: false })
      .range(0, COMMENTS_PER_PAGE - 1),
  ]);

  const totalCount = count ?? 0;
  const totalPages = Math.max(1, Math.ceil(totalCount / COMMENTS_PER_PAGE));

  const comments: CommentItem[] = ((rows ?? []) as CommentRow[]).map((row) => ({
    id: row.id,
    discordId: row.discord_id,
    username: row.username,
    displayName: row.display_name,
    avatarUrl: row.avatar_url,
    content: row.content,
    createdAt: row.created_at,
    isOwner: isOwnerDiscordId(row.discord_id),
    canDelete: Boolean(user && (user.id === row.user_id || viewerIsOwner)),
  }));

  return {
    user: sessionUser,
    data: {
      comments,
      page: 1,
      pageSize: COMMENTS_PER_PAGE,
      totalCount,
      totalPages,
    },
  };
}

export default async function HomePage() {
  const { user, data } = await getInitialBoardState();

  return (
    <main className="mx-auto max-w-4xl px-6 pt-28 pb-20 sm:pt-36">
      <CommentsBoard initialUser={user} initialData={data} />

      <footer className="mt-16 flex flex-wrap items-center justify-between gap-4 border-t border-foreground/10 pt-6 font-mono text-xs text-muted-foreground">
        <span>© 2026 YuLuo</span>
        <a
          href="https://yuluowo.com"
          className="transition-colors hover:text-foreground"
        >
          yuluowo.com
        </a>
      </footer>
    </main>
  );
}
