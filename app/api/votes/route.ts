import { NextResponse } from "next/server";
import { createSupabaseServerClient } from "../../../lib/supabase/server";

export async function POST(request: Request) {
  try {
    const supabase = await createSupabaseServerClient();
    const { data: { user } } = await supabase.auth.getUser();
    if (!user) {
      return NextResponse.json({ error: "يجب تسجيل الدخول للتصويت." }, { status: 401 });
    }

    const { postId, categoryKey } = await request.json();
    if (typeof postId !== "string" || typeof categoryKey !== "string") {
      return NextResponse.json({ error: "بيانات التصويت غير صالحة." }, { status: 400 });
    }

    const { data, error } = await supabase.rpc("cast_vote", {
      p_post_id: postId,
      p_category_key: categoryKey,
    });

    if (error) {
      console.error("Vote RPC failed", error.message);
      return NextResponse.json({ error: "تعذر تسجيل التصويت." }, { status: 400 });
    }

    const result = Array.isArray(data) ? data[0] : data;
    if (!result?.success) {
      return NextResponse.json({ error: result?.message || "لا يمكن تسجيل التصويت." }, { status: 409 });
    }

    return NextResponse.json({ message: result.message });
  } catch (error) {
    if (error instanceof Error && error.message === "SUPABASE_NOT_CONFIGURED") {
      return NextResponse.json({ error: "قاعدة Supabase غير مهيأة بعد." }, { status: 503 });
    }
    console.error("Vote route error", error);
    return NextResponse.json({ error: "تعذر تسجيل التصويت." }, { status: 500 });
  }
}
