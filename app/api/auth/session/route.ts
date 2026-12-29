import { NextResponse } from "next/server";
import { createSupabaseServerClient } from "../../../../lib/supabase/server";

export async function GET() {
  try {
    const supabase = await createSupabaseServerClient();
    const { data: { user } } = await supabase.auth.getUser();
    if (!user) {
      return NextResponse.json({ user: null });
    }

    const { data: profile, error } = await supabase
      .from("profiles")
      .select("id,email,display_name,handle,role,email_verified")
      .eq("id", user.id)
      .maybeSingle();

    if (error) {
      console.error("Session profile error", error.message);
      return NextResponse.json({ error: "تعذر تحميل الحساب." }, { status: 500 });
    }

    return NextResponse.json({ user: { id: user.id, email: user.email }, profile });
  } catch (error) {
    if (error instanceof Error && error.message === "SUPABASE_NOT_CONFIGURED") {
      return NextResponse.json({ user: null });
    }
    console.error("Session route error", error);
    return NextResponse.json({ error: "تعذر التحقق من الجلسة." }, { status: 500 });
  }
}
