import { NextResponse } from "next/server";
import { createSupabaseServerClient } from "../../../../lib/supabase/server";

export async function GET() {
  try {
    const supabase = await createSupabaseServerClient();
    const { data: { user } } = await supabase.auth.getUser();
    if (!user) return NextResponse.json({ error: "غير مصرح." }, { status: 401 });

    const { data, error } = await supabase.rpc("admin_get_members");
    if (error) return NextResponse.json({ error: "غير مصرح." }, { status: 403 });
    return NextResponse.json({ members: data ?? [] });
  } catch (error) {
    return NextResponse.json({ error: "تعذر تحميل الحسابات." }, { status: 500 });
  }
}

export async function POST(request: Request) {
  try {
    const supabase = await createSupabaseServerClient();
    const { data: { user } } = await supabase.auth.getUser();
    if (!user) return NextResponse.json({ error: "غير مصرح." }, { status: 401 });

    const { name, handle, email } = await request.json();
    const { data, error } = await supabase.rpc("admin_add_member", {
      p_name: String(name ?? "").trim(),
      p_handle: String(handle ?? "").trim(),
      p_email: String(email ?? "").trim(),
    });
    if (error) return NextResponse.json({ error: "تعذر إضافة الشغوف أو لا تملك صلاحية." }, { status: 403 });
    return NextResponse.json({ member: data });
  } catch (error) {
    return NextResponse.json({ error: "تعذر إضافة الحساب." }, { status: 500 });
  }
}

export async function DELETE(request: Request) {
  try {
    const supabase = await createSupabaseServerClient();
    const { data: { user } } = await supabase.auth.getUser();
    if (!user) return NextResponse.json({ error: "غير مصرح." }, { status: 401 });

    const { memberId } = await request.json();
    const { data, error } = await supabase.rpc("admin_remove_member", {
      p_member_id: memberId,
    });
    if (error) return NextResponse.json({ error: "غير مصرح." }, { status: 403 });
    return NextResponse.json({ removed: data });
  } catch (error) {
    return NextResponse.json({ error: "تعذر حذف الحساب." }, { status: 500 });
  }
}
