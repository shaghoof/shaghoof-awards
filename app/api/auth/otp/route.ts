import { NextResponse } from "next/server";
import { createSupabaseServerClient } from "../../../../lib/supabase/server";

export async function POST(request: Request) {
  try {
    const { email } = await request.json();
    const normalizedEmail = String(email ?? "").trim().toLowerCase();

    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(normalizedEmail)) {
      return NextResponse.json({ error: "أدخل إيميل صالحاً." }, { status: 400 });
    }

    const supabase = await createSupabaseServerClient();
    const { error } = await supabase.auth.signInWithOtp({
      email: normalizedEmail,
      options: {
        emailRedirectTo: `${new URL(request.url).origin}/auth/callback`,
      },
    });

    if (error) {
      console.error("OTP request failed", error.message);
      return NextResponse.json({ error: "تعذر إرسال رابط التحقق. حاول مرة أخرى." }, { status: 400 });
    }

    return NextResponse.json({
      message: "تم إرسال رابط تحقق حقيقي إلى بريدك الإلكتروني.",
    });
  } catch (error) {
    if (error instanceof Error && error.message === "SUPABASE_NOT_CONFIGURED") {
      return NextResponse.json({ error: "قاعدة Supabase غير مهيأة بعد." }, { status: 503 });
    }
    console.error("OTP route error", error);
    return NextResponse.json({ error: "تعذر بدء تسجيل الدخول." }, { status: 500 });
  }
}
