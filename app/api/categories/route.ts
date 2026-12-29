import { NextResponse } from "next/server";
import { createSupabaseServerClient } from "../../../lib/supabase/server";

export async function GET() {
  try {
    const supabase = await createSupabaseServerClient();
    const { data, error } = await supabase
      .from("categories")
      .select("key,value,en,description,color,icon,sort_order")
      .eq("active", true)
      .order("sort_order");

    if (error) {
      console.error("Categories fetch failed", error.message);
      return NextResponse.json({ error: "تعذر تحميل الفئات." }, { status: 500 });
    }

    return NextResponse.json({ categories: data ?? [] });
  } catch (error) {
    if (error instanceof Error && error.message === "SUPABASE_NOT_CONFIGURED") {
      return NextResponse.json({ categories: [] });
    }
    return NextResponse.json({ error: "تعذر تحميل الفئات." }, { status: 500 });
  }
}
