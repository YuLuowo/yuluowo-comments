import { type NextRequest, NextResponse } from "next/server";
import {
  COMMENT_COOLDOWN_SECONDS,
  COMMENTS_PER_PAGE,
  type CommentItem,
  type CommentsPageResponse,
  extractDiscordProfile,
  isOwnerDiscordId,
  MAX_COMMENT_LENGTH,
} from "@/lib/discord";
import { createClient } from "@/lib/supabase/server";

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

export async function GET(request: NextRequest) {
  const { searchParams } = new URL(request.url);
  const rawPage = Number.parseInt(searchParams.get("page") ?? "1", 10);
  const rawLimit = Number.parseInt(
    searchParams.get("limit") ?? String(COMMENTS_PER_PAGE),
    10,
  );

  const pageSize = Math.min(
    Math.max(Number.isNaN(rawLimit) ? COMMENTS_PER_PAGE : rawLimit, 1),
    20,
  );
  const requestedPage = Math.max(Number.isNaN(rawPage) ? 1 : rawPage, 1);

  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  const currentUserProfile = user ? extractDiscordProfile(user) : null;
  const viewerIsOwner = isOwnerDiscordId(currentUserProfile?.discordId);

  const { count, error: countError } = await supabase
    .from("comments")
    .select("*", { count: "exact", head: true });

  if (countError) {
    return NextResponse.json(
      { error: "Failed to load comments" },
      { status: 500 },
    );
  }

  const totalCount = count ?? 0;
  const totalPages = Math.max(1, Math.ceil(totalCount / pageSize));
  const page = Math.min(requestedPage, totalPages);
  const from = (page - 1) * pageSize;
  const to = from + pageSize - 1;

  const { data, error } = await supabase
    .from("comments")
    .select(
      "id, user_id, discord_id, username, display_name, avatar_url, content, created_at",
    )
    .order("created_at", { ascending: false })
    .range(from, to);

  if (error) {
    return NextResponse.json(
      { error: "Failed to load comments" },
      { status: 500 },
    );
  }

  const comments: CommentItem[] = ((data ?? []) as CommentRow[]).map((row) => ({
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

  const payload: CommentsPageResponse = {
    comments,
    page,
    pageSize,
    totalCount,
    totalPages,
  };

  return NextResponse.json(payload);
}

export async function POST(request: NextRequest) {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    return NextResponse.json(
      { error: "Please sign in with Discord before commenting." },
      { status: 401 },
    );
  }

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json(
      { error: "Invalid request payload." },
      { status: 400 },
    );
  }

  const rawContent =
    typeof body === "object" && body !== null && "content" in body
      ? (body as { content: unknown }).content
      : "";

  if (typeof rawContent !== "string") {
    return NextResponse.json(
      { error: "Comment content must be text." },
      { status: 400 },
    );
  }

  const content = rawContent.trim();
  if (content.length === 0) {
    return NextResponse.json(
      { error: "Comment cannot be empty." },
      { status: 400 },
    );
  }

  if (content.length > MAX_COMMENT_LENGTH) {
    return NextResponse.json(
      { error: `Comment must be ${MAX_COMMENT_LENGTH} characters or fewer.` },
      { status: 400 },
    );
  }

  // Basic spam cooldown per authenticated user
  const { data: recentRows } = await supabase
    .from("comments")
    .select("created_at")
    .eq("user_id", user.id)
    .order("created_at", { ascending: false })
    .limit(1);

  if (recentRows && recentRows.length > 0) {
    const lastCreatedAt = new Date(recentRows[0].created_at).getTime();
    const elapsedSeconds = (Date.now() - lastCreatedAt) / 1000;
    if (elapsedSeconds < COMMENT_COOLDOWN_SECONDS) {
      const waitSeconds = Math.ceil(COMMENT_COOLDOWN_SECONDS - elapsedSeconds);
      return NextResponse.json(
        {
          error: `Please wait ${waitSeconds}s before posting another comment.`,
        },
        { status: 429 },
      );
    }
  }

  const profile = extractDiscordProfile(user);

  const { data: inserted, error: insertError } = await supabase
    .from("comments")
    .insert({
      user_id: user.id,
      discord_id: profile.discordId,
      username: profile.username,
      display_name: profile.displayName,
      avatar_url: profile.avatarUrl,
      content,
    })
    .select(
      "id, user_id, discord_id, username, display_name, avatar_url, content, created_at",
    )
    .single();

  if (insertError || !inserted) {
    return NextResponse.json(
      { error: "Failed to save comment. Please try again." },
      { status: 500 },
    );
  }

  const row = inserted as CommentRow;
  const comment: CommentItem = {
    id: row.id,
    discordId: row.discord_id,
    username: row.username,
    displayName: row.display_name,
    avatarUrl: row.avatar_url,
    content: row.content,
    createdAt: row.created_at,
    isOwner: isOwnerDiscordId(row.discord_id),
    canDelete: true,
  };

  return NextResponse.json({ comment }, { status: 201 });
}
