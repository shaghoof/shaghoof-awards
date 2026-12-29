import { NextResponse } from "next/server";
import { createSupabaseServerClient } from "../../../../lib/supabase/server";

export async function GET() {
  try {
    const supabase = await createSupabaseServerClient();
    const { data: { user } } = await supabase.auth.getUser();
    if (!user) {
      return NextResponse.json({ votes: [] });
    }

    const { data, error } = await supabase.rpc("get_my_votes");
    if (error) {
      console.error("Vote status failed", error.message);
      return NextResponse.json({ error: "تعذر تحميل حالة التصويت." }, { status: 500 });
    }

    return NextResponse.json({ votes: data ?? [] });
  } catch (error) {
    if (error instanceof Error && error.message === "SUPABASE_NOT_CONFIGURED") {
      return NextResponse.json({ votes: [] });
    }
    return NextResponse.json({ error: "تعذر تحميل حالة التصويت." }, { status: 500 });
  }
}
