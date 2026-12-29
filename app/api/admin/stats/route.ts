import { NextResponse } from "next/server";
import { createSupabaseServerClient } from "../../../../lib/supabase/server";

export async function GET() {
  try {
    const supabase = await createSupabaseServerClient();
    const { data: { user } } = await supabase.auth.getUser();
    if (!user) {
      return NextResponse.json({ error: "غير مصرح." }, { status: 401 });
    }

    const { data, error } = await supabase.rpc("get_vote_stats");
    if (error) {
      if (error.message.includes("super admin")) {
        return NextResponse.json({ error: "غير مصرح. الإحصائيات متاحة لـ Super Admin فقط." }, { status: 403 });
      }
      console.error("Vote stats failed", error.message);
      return NextResponse.json({ error: "تعذر تحميل الإحصائيات." }, { status: 500 });
    }

    return NextResponse.json({ stats: data });
  } catch (error) {
    if (error instanceof Error && error.message === "SUPABASE_NOT_CONFIGURED") {
      return NextResponse.json({ error: "قاعدة Supabase غير مهيأة بعد." }, { status: 503 });
    }
    return NextResponse.json({ error: "تعذر تحميل الإحصائيات." }, { status: 500 });
  }
}
