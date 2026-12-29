import { NextResponse } from "next/server";
import { createSupabaseServerClient } from "../../../../lib/supabase/server";

export async function POST(request: Request) {
  try {
    const supabase = await createSupabaseServerClient();
    const { data: { user } } = await supabase.auth.getUser();
    if (!user) {
      return NextResponse.json({ error: "يجب تسجيل الدخول أولاً." }, { status: 401 });
    }

    const { name } = await request.json();
    const { data: profile } = await supabase
      .from("profiles")
      .select("id,role,display_name,email_verified")
      .eq("id", user.id)
      .maybeSingle();

    if (!profile) {
      return NextResponse.json({ error: "تعذر العثور على الحساب." }, { status: 404 });
    }
    if (!profile.email_verified) {
      return NextResponse.json({ error: "يجب تأكيد ملكية الإيميل أولاً." }, { status: 403 });
    }

    if (profile.role === "guest") {
      const cleanName = String(name ?? "").trim();
      if (!cleanName || cleanName.length > 80) {
        return NextResponse.json({ error: "أدخل اسم الضيف بشكل صحيح." }, { status: 400 });
      }
      const { data, error } = await supabase.rpc("complete_guest_profile", {
        p_display_name: cleanName,
      });
      if (error) {
        return NextResponse.json({ error: "تعذر حفظ اسم الضيف." }, { status: 400 });
      }
      return NextResponse.json({ profile: data });
    }

    return NextResponse.json({ profile });
  } catch (error) {
    if (error instanceof Error && error.message === "SUPABASE_NOT_CONFIGURED") {
      return NextResponse.json({ error: "قاعدة Supabase غير مهيأة بعد." }, { status: 503 });
    }
    console.error("Complete profile route error", error);
    return NextResponse.json({ error: "تعذر إكمال الحساب." }, { status: 500 });
  }
}
