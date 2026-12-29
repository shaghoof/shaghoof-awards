import { NextResponse } from "next/server";
import { createSupabaseServerClient } from "../../../lib/supabase/server";

export async function GET() {
  try {
    const supabase = await createSupabaseServerClient();
    const { data, error } = await supabase
      .from("posts")
      .select("id,name,handle,title,description,url,visual,initials,avatar_url,post_text,image_url,created_at,post_categories(category_key)")
      .eq("approved", true)
      .order("created_at", { ascending: false });

    if (error) {
      console.error("Posts fetch failed", error.message);
      return NextResponse.json({ error: "تعذر تحميل المنشورات." }, { status: 500 });
    }

    const posts = (data ?? []).map((post) => ({
      ...post,
      category: post.post_categories.map((item: { category_key: string }) => item.category_key),
      avatarData: post.avatar_url,
      postText: post.post_text,
      imageData: post.image_url,
    }));

    return NextResponse.json({ posts });
  } catch (error) {
    if (error instanceof Error && error.message === "SUPABASE_NOT_CONFIGURED") {
      return NextResponse.json({ posts: [] });
    }
    return NextResponse.json({ error: "تعذر تحميل المنشورات." }, { status: 500 });
  }
}

export async function POST(request: Request) {
  try {
    const supabase = await createSupabaseServerClient();
    const { data: { user } } = await supabase.auth.getUser();
    if (!user) {
      return NextResponse.json({ error: "يجب تسجيل الدخول قبل رفع منشور." }, { status: 401 });
    }

    const { data: profile, error: profileError } = await supabase
      .from("profiles")
      .select("id,email,display_name,handle,email_verified")
      .eq("id", user.id)
      .maybeSingle();

    if (profileError || !profile?.email_verified) {
      return NextResponse.json({ error: "يجب تأكيد الإيميل أولاً." }, { status: 403 });
    }

    const form = await request.formData();
    const title = String(form.get("title") ?? "").trim();
    const url = String(form.get("url") ?? "").trim();
    const description = String(form.get("description") ?? "").trim();
    const postText = String(form.get("postText") ?? "").trim();
    const categories = JSON.parse(String(form.get("categories") ?? "[]")) as string[];

    if (!title || title.length > 200 || !/^https:\/\/(www\.)?(linkedin\.com|lnkd\.in)\//i.test(url)) {
      return NextResponse.json({ error: "تحقق من عنوان المنشور ورابط LinkedIn." }, { status: 400 });
    }
    if (!Array.isArray(categories) || categories.length === 0 || categories.length > 7) {
      return NextResponse.json({ error: "اختر فئة واحدة على الأقل." }, { status: 400 });
    }

    const { data: validCategories, error: categoriesError } = await supabase
      .from("categories")
      .select("key")
      .in("key", categories)
      .eq("active", true);

    if (categoriesError || validCategories?.length !== categories.length) {
      return NextResponse.json({ error: "تحتوي البيانات على فئات غير صالحة." }, { status: 400 });
    }

    let avatarUrl: string | null = null;
    let imageUrl: string | null = null;
    const avatar = form.get("avatar");
    const image = form.get("image");

    async function uploadMedia(file: unknown, folder: "avatars" | "images") {
      if (!(file instanceof File)) return null;
      if (file.size > 1024 * 1024) throw new Error("MEDIA_TOO_LARGE");
      if (!["image/jpeg", "image/png", "image/webp"].includes(file.type)) throw new Error("MEDIA_TYPE");

      const extension = file.type === "image/png" ? "png" : file.type === "image/webp" ? "webp" : "jpg";
      const path = `${user!.id}/${folder}/${crypto.randomUUID()}.${extension}`;
      const { error } = await supabase.storage.from("shaghoof-posts").upload(path, file, {
        contentType: file.type,
        upsert: false,
      });
      if (error) throw error;

      const { data } = supabase.storage.from("shaghoof-posts").getPublicUrl(path);
      return data.publicUrl;
    }

    try {
      avatarUrl = await uploadMedia(avatar, "avatars");
      imageUrl = await uploadMedia(image, "images");
    } catch (error) {
      if (error instanceof Error && (error.message === "MEDIA_TOO_LARGE" || error.message === "MEDIA_TYPE")) {
        return NextResponse.json({ error: "الصورة يجب أن تكون JPG أو PNG أو WebP ولا تتجاوز 1 ميغابايت." }, { status: 400 });
      }
      console.error("Post media upload failed", error);
      return NextResponse.json({ error: "تعذر رفع صورة المنشور." }, { status: 500 });
    }

    const { data: post, error: postError } = await supabase
      .from("posts")
      .insert({
        author_id: profile.id,
        name: profile.display_name || "شغوف",
        handle: profile.handle || "",
        title,
        description: description || "منشور مضاف من مجتمع شغوف.",
        url,
        initials: (profile.display_name || "ش").trim().charAt(0),
        avatar_url: avatarUrl,
        post_text: postText,
        image_url: imageUrl,
        approved: true,
      })
      .select("id")
      .single();

    if (postError) {
      console.error("Post insert failed", postError.message);
      return NextResponse.json({ error: "تعذر حفظ المنشور." }, { status: 400 });
    }

    const { error: categoryError } = await supabase
      .from("post_categories")
      .insert(categories.map((categoryKey) => ({ post_id: post.id, category_key: categoryKey })));

    if (categoryError) {
      console.error("Post categories insert failed", categoryError.message);
      await supabase.from("posts").delete().eq("id", post.id);
      return NextResponse.json({ error: "تعذر ربط المنشور بالفئات." }, { status: 400 });
    }

    return NextResponse.json({ postId: post.id });
  } catch (error) {
    if (error instanceof Error && error.message === "SUPABASE_NOT_CONFIGURED") {
      return NextResponse.json({ error: "قاعدة Supabase غير مهيأة بعد." }, { status: 503 });
    }
    console.error("Post route error", error);
    return NextResponse.json({ error: "تعذر رفع المنشور." }, { status: 500 });
  }
}
