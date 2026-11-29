import { type NextRequest, NextResponse } from "next/server";
import { extractDiscordProfile, isOwnerDiscordId } from "@/lib/discord";
import { createAdminClient, createClient } from "@/lib/supabase/server";

const UUID_REGEX =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export async function DELETE(
  _request: NextRequest,
  context: { params: Promise<{ id: string }> },
) {
  const { id } = await context.params;
  if (!UUID_REGEX.test(id)) {
    return NextResponse.json({ error: "Invalid comment ID." }, { status: 400 });
  }

  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    return NextResponse.json(
      { error: "Authentication required." },
      { status: 401 },
    );
  }

  const profile = extractDiscordProfile(user);
  const viewerIsOwner = isOwnerDiscordId(profile.discordId);

  if (viewerIsOwner) {
    const admin = createAdminClient();
    if (admin) {
      const { data, error } = await admin
        .from("comments")
        .delete()
        .eq("id", id)
        .select("id");

      if (error) {
        return NextResponse.json(
          { error: "Failed to delete comment." },
          { status: 500 },
        );
      }

      if (!data || data.length === 0) {
        return NextResponse.json(
          { error: "Comment not found." },
          { status: 404 },
        );
      }

      return NextResponse.json({ ok: true });
    }
  }

  const { data, error } = await supabase
    .from("comments")
    .delete()
    .eq("id", id)
    .eq("user_id", user.id)
    .select("id");

  if (error) {
    return NextResponse.json(
      { error: "Failed to delete comment." },
      { status: 500 },
    );
  }

  if (!data || data.length === 0) {
    return NextResponse.json(
      {
        error: "Comment not found or you do not have permission to delete it.",
      },
      { status: 403 },
    );
  }

  return NextResponse.json({ ok: true });
}
