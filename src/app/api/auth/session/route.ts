import { NextResponse } from "next/server";
import {
  extractDiscordProfile,
  isOwnerDiscordId,
  type SessionUser,
} from "@/lib/discord";
import { createClient } from "@/lib/supabase/server";

export async function GET() {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    return NextResponse.json<{ user: SessionUser | null }>({ user: null });
  }

  const profile = extractDiscordProfile(user);
  const sessionUser: SessionUser = {
    id: user.id,
    discordId: profile.discordId,
    username: profile.username,
    displayName: profile.displayName,
    avatarUrl: profile.avatarUrl,
    isOwner: isOwnerDiscordId(profile.discordId),
  };

  return NextResponse.json<{ user: SessionUser | null }>({ user: sessionUser });
}

export async function DELETE() {
  const supabase = await createClient();
  const { error } = await supabase.auth.signOut();

  if (error) {
    return NextResponse.json({ error: "Failed to sign out" }, { status: 500 });
  }

  return NextResponse.json({ ok: true });
}
