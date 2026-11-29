import type { User } from "@supabase/supabase-js";

export const MAX_COMMENT_LENGTH = 300;
export const COMMENTS_PER_PAGE = 5;
export const COMMENT_COOLDOWN_SECONDS = 15;

export interface SessionUser {
  id: string;
  discordId: string;
  username: string;
  displayName: string;
  avatarUrl: string | null;
  isOwner: boolean;
}

export interface CommentItem {
  id: string;
  discordId: string;
  username: string;
  displayName: string;
  avatarUrl: string | null;
  content: string;
  createdAt: string;
  isOwner: boolean;
  canDelete: boolean;
}

export interface CommentsPageResponse {
  comments: CommentItem[];
  page: number;
  pageSize: number;
  totalCount: number;
  totalPages: number;
}

export interface DiscordProfile {
  discordId: string;
  username: string;
  displayName: string;
  avatarUrl: string | null;
}

export function extractDiscordProfile(user: User): DiscordProfile {
  const meta = (user.user_metadata ?? {}) as Record<string, unknown>;
  const discordIdentity = user.identities?.find(
    (identity) => identity.provider === "discord",
  );
  const identityData = (discordIdentity?.identity_data ?? {}) as Record<
    string,
    unknown
  >;

  const rawDiscordId =
    meta.provider_id ??
    meta.sub ??
    identityData.provider_id ??
    identityData.sub ??
    discordIdentity?.id ??
    user.id;

  const customClaims = (meta.custom_claims ??
    identityData.custom_claims ??
    {}) as Record<string, unknown>;

  const rawUsername =
    meta.full_name ??
    meta.name ??
    identityData.full_name ??
    identityData.name ??
    "discord_user";

  const rawDisplayName =
    customClaims.global_name ??
    meta.global_name ??
    identityData.global_name ??
    rawUsername;

  const rawAvatar =
    meta.avatar_url ??
    meta.picture ??
    identityData.avatar_url ??
    identityData.picture ??
    null;

  const username = String(rawUsername).replace(/#0$/, "");
  const displayName = String(rawDisplayName || username).replace(/#0$/, "");

  return {
    discordId: String(rawDiscordId),
    username,
    displayName,
    avatarUrl:
      typeof rawAvatar === "string" && rawAvatar.length > 0 ? rawAvatar : null,
  };
}

export function isOwnerDiscordId(
  discordId: string | null | undefined,
): boolean {
  const ownerId = process.env.OWNER_DISCORD_ID?.trim();
  if (!ownerId || !discordId) return false;
  return ownerId === discordId.trim();
}
