import { NextResponse } from "next/server";
import { createSupabaseServerClient } from "../../../lib/supabase/server";

export async function GET(request: Request) {
  const requestUrl = new URL(request.url);
  const code = requestUrl.searchParams.get("code");

  if (!code) {
    return NextResponse.redirect(new URL("/?auth_error=missing_code", requestUrl.origin));
  }

  try {
    const supabase = await createSupabaseServerClient();
    const { error } = await supabase.auth.exchangeCodeForSession(code);
    if (error) {
      console.error("Auth callback failed", error.message);
      return NextResponse.redirect(new URL("/?auth_error=invalid_link", requestUrl.origin));
    }
  } catch (error) {
    console.error("Auth callback error", error);
    return NextResponse.redirect(new URL("/?auth_error=config", requestUrl.origin));
  }

  return NextResponse.redirect(new URL("/?auth=verified", requestUrl.origin));
}
