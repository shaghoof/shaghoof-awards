import { NextResponse } from "next/server";
import { createSupabaseServerClient } from "../../../../lib/supabase/server";

export async function PATCH(request: Request) {
  try {
    const supabase = await createSupabaseServerClient();
    const { data: { user } } = await supabase.auth.getUser();
    if (!user) return NextResponse.json({ error: "غير مصرح." }, { status: 401 });

    const { key, value, en, description, active } = await request.json();
    const { data, error } = await supabase.rpc("admin_update_category", {
      p_key: key,
      p_value: value,
      p_en: en,
      p_description: description,
      p_active: active !== false,
    });
    if (error) return NextResponse.json({ error: "تعذر تعديل الفئة أو لا تملك صلاحية." }, { status: 403 });
    return NextResponse.json({ category: data });
  } catch (error) {
    return NextResponse.json({ error: "تعذر تعديل الفئة." }, { status: 500 });
  }
}
