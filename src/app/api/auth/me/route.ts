import { NextResponse } from "next/server";
import { getCurrentUser, isGoogleOAuthConfigured } from "@/lib/auth";

export async function GET() {
  const session = await getCurrentUser();
  return NextResponse.json({
    authenticated: Boolean(session),
    user: session?.user ?? null,
    settings: session?.settings ?? null,
    capabilities: {
      googleOAuthConfigured: isGoogleOAuthConfigured(),
      resendConfigured: Boolean(process.env.RESEND_API_KEY?.trim()),
    },
  });
}
