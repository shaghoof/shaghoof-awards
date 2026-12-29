"use client";

import Image from "next/image";
import { useState, type ChangeEvent, type FormEvent } from "react";
import { ImagePlus, Plus, Upload, UserRound } from "lucide-react";
import { getLinkedInEmbedUrl, normalizeLinkedInUrl, type PostSubmission } from "./linkedin-post";

type CategoryOption = { id: string; name: string };

type LinkedInPostFormProps = {
  categories: CategoryOption[];
  onSubmit: (submission: PostSubmission) => void;
};

const MAX_IMAGE_SIZE = 1024 * 1024;

export default function LinkedInPostForm({ categories, onSubmit }: LinkedInPostFormProps) {
  const [values, setValues] = useState<PostSubmission>({
    title: "",
    url: "",
    description: "",
    categories: ["post"],
    avatarData: "",
    postText: "",
    imageData: "",
  });
  const [error, setError] = useState("");

  function update<K extends keyof PostSubmission>(key: K, value: PostSubmission[K]) {
    setValues((current) => ({ ...current, [key]: value }));
    setError("");
  }

  function readImage(event: ChangeEvent<HTMLInputElement>, field: "avatarData" | "imageData") {
    const file = event.target.files?.[0];
    if (!file) return;
    if (!["image/jpeg", "image/png", "image/webp"].includes(file.type)) {
      setError("استخدم صورة بصيغة JPG أو PNG أو WebP.");
      event.target.value = "";
      return;
    }
    if (file.size > MAX_IMAGE_SIZE) {
      setError("حجم الصورة يجب ألا يتجاوز 1 ميغابايت للحفظ في مساحة المتصفح الحالية.");
      event.target.value = "";
      return;
    }

    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result !== "string") {
        setError("تعذرت قراءة الصورة. حاول اختيار ملف آخر.");
        return;
      }
      update(field, reader.result);
    };
    reader.onerror = () => setError("تعذرت قراءة الصورة. تحقق من الملف وحاول مجدداً.");
    reader.readAsDataURL(file);
  }

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const url = normalizeLinkedInUrl(values.url);
    if (!url) {
      setError("أدخل رابط منشور صالحاً من LinkedIn.");
      return;
    }
    if (values.categories.length === 0) {
      setError("اختر فئة واحدة على الأقل للمنشور.");
      return;
    }
    if (!getLinkedInEmbedUrl(url) && !values.postText.trim() && !values.imageData) {
      setError("تعذر تحديد رابط التضمين الرسمي. أضف نص المنشور أو صورته يدوياً.");
      return;
    }

    onSubmit({ ...values, title: values.title.trim(), url });
  }

  const hasOfficialEmbed = getLinkedInEmbedUrl(values.url);

  return (
    <form onSubmit={submit}>
      <label>عنوان المنشور<input value={values.title} onChange={(event) => update("title", event.target.value)} required /></label>
      <label>رابط منشور LinkedIn<input type="url" value={values.url} onChange={(event) => update("url", event.target.value)} placeholder="https://www.linkedin.com/posts/..." required /></label>
      {values.url && (
        <p className={normalizeLinkedInUrl(values.url) ? "post-link-status" : "post-link-status invalid"}>
          {normalizeLinkedInUrl(values.url)
            ? hasOfficialEmbed ? "سيُعرض التضمين الرسمي عند توفره." : "لم يُعثر على معرّف منشور للتضمين؛ أضف المحتوى يدوياً أدناه."
            : "يجب أن يكون الرابط من LinkedIn."}
        </p>
      )}
      <fieldset className="category-choice-group">
        <legend>الفئات <span>يمكن اختيار أكثر من فئة</span></legend>
        <div className="category-choice-list">
          {categories.map((category) => (
            <label key={category.id}>
              <input
                type="checkbox"
                checked={values.categories.includes(category.id)}
                onChange={(event) => {
                  const nextCategories = event.target.checked
                    ? [...values.categories, category.id]
                    : values.categories.filter((id) => id !== category.id);
                  update("categories", nextCategories);
                }}
              />
              {category.name}
            </label>
          ))}
        </div>
      </fieldset>
      <label>وصف مختصر<textarea value={values.description} onChange={(event) => update("description", event.target.value)} rows={2} /></label>
      <div className="manual-entry-heading">
        <strong>المحتوى اليدوي عند تعذّر التضمين</strong>
        <span>يمكنك إضافة النص والصورة كنسخة بديلة مع الاحتفاظ برابط المصدر.</span>
      </div>
      <label className="image-upload-label">
        <span><UserRound size={17} /> صورة الحساب (اختيارية، حتى 1 ميغابايت)</span>
        <input type="file" accept="image/jpeg,image/png,image/webp" onChange={(event) => readImage(event, "avatarData")} />
      </label>
      {values.avatarData && <Image className="avatar-image-preview" src={values.avatarData} alt="معاينة صورة الحساب" width={72} height={72} unoptimized />}
      <label>نص المنشور<textarea value={values.postText} onChange={(event) => update("postText", event.target.value)} rows={5} /></label>
      <label className="image-upload-label">
        <span><ImagePlus size={17} /> إرفاق صورة المنشور (حتى 1 ميغابايت)</span>
        <input type="file" accept="image/jpeg,image/png,image/webp" onChange={(event) => readImage(event, "imageData")} />
      </label>
      {values.imageData && <Image className="post-image-preview" src={values.imageData} alt="معاينة الصورة المرفقة" width={720} height={180} unoptimized />}
      {error && <p className="post-form-error" role="alert">{error}</p>}
      <button className="primary-btn" type="submit">رفع المنشور <Upload size={17} /><Plus size={16} /></button>
    </form>
  );
}
