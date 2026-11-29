import { type NextRequest, NextResponse } from "next/server";
import { extractDiscordProfile } from "@/lib/discord";
import { createAdminClient, createClient } from "@/lib/supabase/server";

function buildPopupCloseHtml(origin: string, success: boolean, error?: string) {
  const safeError = (error ?? "").replace(/[<>"'&]/g, "");
  const payload = JSON.stringify({
    type: "yuluowo:auth-complete",
    success,
    error: safeError || undefined,
  });

  return `<!doctype html>
<html lang="en">
  <head>
    <meta charset="utf-8" />
    <meta name="viewport" content="width=device-width, initial-scale=1" />
    <title>Signing in — comments.yuluowo.com</title>
    <style>
      body {
        margin: 0;
        min-height: 100vh;
        display: grid;
        place-items: center;
        background: #0b0b0b;
        color: #e5e5e5;
        font-family: ui-monospace, SFMono-Regular, Menlo, monospace;
        font-size: 13px;
      }
      a { color: #a3a3a3; }
    </style>
  </head>
  <body>
    <p>${success ? "Signed in. Closing window..." : `Sign-in failed${safeError ? `: ${safeError}` : ""}. You can close this window.`}</p>
    <script>
      (function () {
        try {
          if (window.opener && !window.opener.closed) {
            window.opener.postMessage(${payload}, ${JSON.stringify(origin)});
            window.close();
            return;
          }
        } catch (_) {}
        window.location.replace(${JSON.stringify(success ? "/" : "/?auth_error=1")});
      })();
    </script>
  </body>
</html>`;
}

export async function GET(request: NextRequest) {
  const { searchParams, origin } = new URL(request.url);
  const code = searchParams.get("code");
  const isPopup = searchParams.get("popup") === "1";
  const authError =
    searchParams.get("error_description") ?? searchParams.get("error");

  if (authError || !code) {
    if (isPopup) {
      return new NextResponse(
        buildPopupCloseHtml(origin, false, authError ?? "Missing auth code"),
        {
          headers: { "Content-Type": "text/html; charset=utf-8" },
        },
      );
    }
    return NextResponse.redirect(`${origin}/?auth_error=1`);
  }

  const supabase = await createClient();
  const { data, error } = await supabase.auth.exchangeCodeForSession(code);

  if (error || !data.user) {
    if (isPopup) {
      return new NextResponse(
        buildPopupCloseHtml(origin, false, error?.message ?? "Auth failed"),
        {
          headers: { "Content-Type": "text/html; charset=utf-8" },
        },
      );
    }
    return NextResponse.redirect(`${origin}/?auth_error=1`);
  }

  // Refresh avatar & display name on any past comments by this user
  try {
    const admin = createAdminClient();
    if (admin) {
      const profile = extractDiscordProfile(data.user);
      await admin
        .from("comments")
        .update({
          username: profile.username,
          display_name: profile.displayName,
          avatar_url: profile.avatarUrl,
        })
        .eq("user_id", data.user.id);
    }
  } catch {
    // Non-fatal: do not block login if profile sync fails
  }

  if (isPopup) {
    return new NextResponse(buildPopupCloseHtml(origin, true), {
      headers: { "Content-Type": "text/html; charset=utf-8" },
    });
  }

  return NextResponse.redirect(`${origin}/`);
}
