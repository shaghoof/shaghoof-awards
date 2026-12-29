"use client";

import Image from "next/image";
import { useEffect, useMemo, useState } from "react";
import { ArrowLeft, Check, ChevronDown, Heart, LogIn, Plus, Trophy, Upload, Users, X } from "lucide-react";
import LinkedInPostCard from "../components/posts/LinkedInPostCard";
import LinkedInPostForm from "../components/posts/LinkedInPostForm";
import type { PostSubmission } from "../components/posts/linkedin-post";

type Category = {
  key: string;
  value: string;
  en: string;
  description: string;
  color: string;
  icon: string;
  sort_order: number;
};

type Post = {
  id: string;
  name: string;
  handle: string;
  title: string;
  description: string;
  category: string[];
  url: string;
  visual: string;
  initials: string;
  avatarData?: string;
  postText?: string;
  imageData?: string;
};

type Profile = {
  id: string;
  email: string;
  display_name: string | null;
  handle: string | null;
  role: "super_admin" | "member" | "guest";
  email_verified: boolean;
};

type VoteStatus = {
  category_key: string;
  post_id: string;
};

const slides = [
  { eyebrow: "SHAGHOOF COMMUNITY AWARDS", title: "صوّتوا لشغفنا", text: "12 يوماً من النشر، التعلّم والاستمرارية... وهلأ دوركم تختاروا الأفضل.", accent: "شغفنا" },
  { eyebrow: "12 DAYS · ONE COMMUNITY", title: "12 يوم من المنشورات على LinkedIn", text: "طلاب شغوف قرروا يلتزموا بالنشر اليومي، ويشاركوا أفكارهم وتجاربهم مع العالم.", accent: "12 يوم" },
  { eyebrow: "MORE THAN POSTS", title: "مو بس نشرنا... شجعنا بعضنا لنستمر", text: "كل منشور كان خطوة، وكل تفاعل كان دفعة جديدة. هاي التجربة احتفلنا فيها سوا.", accent: "نستمر" },
  { eyebrow: "NOW IT'S YOUR TURN", title: "وهلأ دوركم تختاروا الأفضل!", text: "تصفّحوا الفئات، اكتشفوا المشاركات، وصوّتوا للمنشور اللي ترك عندكم أثر.", accent: "الأفضل" },
];

export default function Home() {
  const [slide, setSlide] = useState(0);
  const [categories, setCategories] = useState<Category[]>([]);
  const [activeCategory, setActiveCategory] = useState("");
  const [posts, setPosts] = useState<Post[]>([]);
  const [profile, setProfile] = useState<Profile | null>(null);
  const [votes, setVotes] = useState<VoteStatus[]>([]);
  const [confirm, setConfirm] = useState<Post | null>(null);
  const [notice, setNotice] = useState("");
  const [showIntro, setShowIntro] = useState(true);
  const [showAllCategories, setShowAllCategories] = useState(false);
  const [showLogin, setShowLogin] = useState(false);
  const [showSubmit, setShowSubmit] = useState(false);
  const [showAdmin, setShowAdmin] = useState(false);
  const [needsGuestName, setNeedsGuestName] = useState(false);
  const [loginEmail, setLoginEmail] = useState("");
  const [guestName, setGuestName] = useState("");
  const [otpSent, setOtpSent] = useState(false);
  const [adminTab, setAdminTab] = useState<"stats" | "members" | "categories">("stats");
  const [stats, setStats] = useState<unknown>(null);
  const [members, setMembers] = useState<Array<{ id: string; name: string; handle: string; email: string; active: boolean }>>([]);
  const [adminMember, setAdminMember] = useState({ name: "", handle: "", email: "" });

  const active = categories.find((item) => item.key === activeCategory);
  const isAdmin = profile?.role === "super_admin";
  const votedCategoryKeys = useMemo(() => votes.map((vote) => vote.category_key), [votes]);

  const visiblePosts = useMemo(
    () => posts.filter((post) => post.category.includes(activeCategory)),
    [posts, activeCategory]
  );

  async function refreshProfileAndVotes() {
    const sessionResponse = await fetch("/api/auth/session");
    const session = await sessionResponse.json();
    const nextProfile = session.profile as Profile | null;
    setProfile(nextProfile);

    if (nextProfile?.role === "guest" && !nextProfile.display_name) {
      setNeedsGuestName(true);
    }

    const votesResponse = await fetch("/api/votes/status");
    const voteData = await votesResponse.json();
    setVotes(Array.isArray(voteData.votes) ? voteData.votes : []);
  }

  async function loadPublicData() {
    const [categoryResponse, postsResponse] = await Promise.all([
      fetch("/api/categories"),
      fetch("/api/posts"),
    ]);
    const categoryData = await categoryResponse.json();
    const postData = await postsResponse.json();
    const nextCategories = Array.isArray(categoryData.categories) ? categoryData.categories : [];
    setCategories(nextCategories);
    setPosts(Array.isArray(postData.posts) ? postData.posts : []);
    setActiveCategory((current) => current || nextCategories[0]?.key || "");
  }

  useEffect(() => {
    loadPublicData();
    refreshProfileAndVotes();

    const url = new URL(window.location.href);
    if (url.searchParams.get("auth_error") === "missing_code") {
      setNotice("رابط التحقق غير مكتمل.");
    }
  }, []);

  function showNotice(message: string) {
    setNotice(message);
    window.setTimeout(() => setNotice(""), 4200);
  }

  async function sendLoginOtp(event: React.FormEvent) {
    event.preventDefault();
    const response = await fetch("/api/auth/otp", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ email: loginEmail }),
    });
    const data = await response.json();
    if (!response.ok) {
      showNotice(data.error || "تعذر إرسال رابط التحقق.");
      return;
    }
    setOtpSent(true);
  }

  async function completeGuestName(event: React.FormEvent) {
    event.preventDefault();
    const response = await fetch("/api/auth/complete-profile", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ name: guestName }),
    });
    const data = await response.json();
    if (!response.ok) {
      showNotice(data.error || "تعذر حفظ الاسم.");
      return;
    }
    setNeedsGuestName(false);
    setShowLogin(false);
    showNotice("أهلاً وسهلاً بضيفنا 💙");
    await refreshProfileAndVotes();
  }

  async function logout() {
    await fetch("/api/auth/logout", { method: "POST" });
    setProfile(null);
    setVotes([]);
  }

  async function castVote(post: Post) {
    if (!profile) {
      setShowLogin(true);
      showNotice("سجّل دخولك بالإيميل الموثق للتصويت.");
      return;
    }
    if (votedCategoryKeys.includes(activeCategory)) {
      showNotice("لقد صوّتّ بالفعل في هذه الفئة.");
      return;
    }

    const response = await fetch("/api/votes", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ postId: post.id, categoryKey: activeCategory }),
    });
    const data = await response.json();
    if (!response.ok) {
      showNotice(data.error || "تعذر تسجيل التصويت.");
      setConfirm(null);
      return;
    }

    setConfirm(null);
    await refreshProfileAndVotes();
    showNotice(`تم تسجيل صوتك لـ ${post.name} في فئة ${active?.value || ""} 💙`);
  }

  async function dataUrlToFile(value: string, name: string) {
    if (!value) return null;
    const response = await fetch(value);
    const blob = await response.blob();
    return new File([blob], name, { type: blob.type });
  }

  async function submitPost(submission: PostSubmission) {
    if (!profile) {
      setShowLogin(true);
      return;
    }

    const form = new FormData();
    form.set("title", submission.title);
    form.set("url", submission.url);
    form.set("description", submission.description);
    form.set("postText", submission.postText);
    form.set("categories", JSON.stringify(submission.categories));

    const avatar = await dataUrlToFile(submission.avatarData, "avatar.webp");
    const image = await dataUrlToFile(submission.imageData, "post.webp");
    if (avatar) form.set("avatar", avatar);
    if (image) form.set("image", image);

    const response = await fetch("/api/posts", { method: "POST", body: form });
    const data = await response.json();
    if (!response.ok) {
      showNotice(data.error || "تعذر رفع المنشور.");
      return;
    }

    setShowSubmit(false);
    await loadPublicData();
    setActiveCategory(submission.categories[0]);
    showNotice("تم رفع منشورك وإضافته إلى المرشحين 💙");
  }

  async function openAdmin(tab: "stats" | "members" | "categories") {
    setAdminTab(tab);
    setShowAdmin(true);
    if (tab === "stats") {
      const response = await fetch("/api/admin/stats");
      if (response.ok) setStats(await response.json());
    }
    if (tab === "members") {
      const response = await fetch("/api/admin/members");
      if (response.ok) setMembers((await response.json()).members || []);
    }
  }

  async function addMember(event: React.FormEvent) {
    event.preventDefault();
    const response = await fetch("/api/admin/members", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(adminMember),
    });
    const data = await response.json();
    if (!response.ok) {
      showNotice(data.error || "تعذر إضافة الحساب.");
      return;
    }
    setAdminMember({ name: "", handle: "", email: "" });
    await openAdmin("members");
  }

  async function removeMember(memberId: string) {
    await fetch("/api/admin/members", {
      method: "DELETE",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ memberId }),
    });
    await openAdmin("members");
  }

  async function updateCategory(category: Category) {
    const response = await fetch("/api/admin/categories", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        key: category.key,
        value: category.value,
        en: category.en,
        description: category.description,
        active: true,
      }),
    });
    if (response.ok) {
      await loadPublicData();
      showNotice("تم تحديث الفئة في جميع أجزاء المنصة.");
    }
  }

  function chooseCategory(key: string) {
    setActiveCategory(key);
    document.getElementById("nominees")?.scrollIntoView({ behavior: "smooth", block: "start" });
  }

  return (
    <main>
      <header className="topbar">
        <a className="brand" href="#top" aria-label="شغوف"><Image src="/shaghoof-logo.webp" alt="شعار شغوف" width={54} height={72} priority /><span>جوائز شغوف</span></a>
        <nav><a href="#story">عن التحدي</a><a href="#categories">فئات الجوائز</a><a href="#nominees">التصويت</a></nav>
        {profile ? (
          <div className="account-actions">
            <button className="nav-cta" onClick={() => setShowSubmit(true)}>ضيف منشورك <Upload size={16}/></button>
            {isAdmin && <button className="admin-nav-button" onClick={() => openAdmin("stats")}>لوحة الإدارة</button>}
            <button className="account-button" onClick={logout} title="تسجيل الخروج">{profile.display_name || profile.email}</button>
          </div>
        ) : (
          <button className="nav-cta" onClick={() => setShowLogin(true)}>تسجيل الدخول <LogIn size={16}/></button>
        )}
      </header>

      <section className="hero" id="top">
        <div className="hero-orb orb-one"/><div className="hero-orb orb-two"/>
        <div className="hero-content">
          <div className="eyebrow"><span className="live-dot"/> SHAGHOOF COMMUNITY AWARDS · 2026</div>
          <h1>صوّتوا <span>لشغفنا</span><b className="title-star">✳</b></h1>
          <p className="hero-lead">12 يوم من النشر، التعلّم والاستمرارية.<br/>وهلأ دوركم تختاروا المنشورات اللي استحقت التميّز.</p>
          <div className="hero-actions"><a className="primary-btn" href="#categories">اكتشف الجوائز <ArrowLeft size={18}/></a><a className="text-btn" href="#story">احكولنا عن التحدي <ArrowLeft size={16}/></a></div>
          <div className="hero-meta"><span><Users size={16}/> مجتمع شغوف</span><i/><span><Trophy size={16}/> {categories.length} فئات</span><i/><span><Heart size={16}/> صوتك بيفرق</span></div>
        </div>
        <div className="hero-character"><div className="character-halo"/><Image src="/shaghoof-logo.webp" alt="شخصية شغوف" width={290} height={383} priority/><div className="speech-bubble">يلا نحتفل! <span>✦</span></div><div className="floating-chip chip-top">12 يوم من الشغف</div><div className="floating-chip chip-bottom">Your vote matters</div></div>
      </section>

      <section className="story-section section-wrap" id="story">
        <div className="section-kicker">01 / THE STORY</div>
        <div className="story-grid"><div><h2>مو مجرد تحدّي نشر.<br/><span>هاي حكاية استمرارية.</span></h2></div><div className="story-copy"><p>مجتمع شغوف قرر يخوض تحدّي 12 يوم على LinkedIn. كل يوم منشور جديد، فكرة جديدة، وتجربة تنشارك.</p><p>والأحلى؟ إننا ما كنا لحالنا. كنا نشجع بعض، نتابع بعض، ونذكّر بعض إن الاستمرارية بتبدأ بخطوة صغيرة.</p><div className="story-sign">من شغوف، لكل شخص آمن إن صوته يستحق ينسمع. <span>💙</span></div></div></div>
        <div className="stats-strip"><div><strong>12</strong><span>يوم من النشر</span></div><div><strong>01</strong><span>مجتمع واحد</span></div><div><strong>∞</strong><span>أفكار وتجارب</span></div><div className="stats-mascot">✳</div></div>
      </section>

      <section className="categories-section" id="categories">
        <div className="section-wrap">
          <div className="section-heading"><div><div className="section-kicker">02 / THE AWARDS</div><h2>كل شغف إله <span>مساحته.</span></h2><p>اختاروا الفئة، وشوفوا المشاركات المرشّحة إلها.</p></div><div className="category-count"><strong>{String(categories.length).padStart(2,"0")}</strong><span>AWARD CATEGORIES</span></div></div>
          <div className="category-grid">{(showAllCategories ? categories : categories.slice(0, 6)).map((category, index) =>
            <button key={category.key} className={`category-card ${category.color} ${activeCategory === category.key ? "selected" : ""}`} onClick={() => chooseCategory(category.key)}>
              <div className="category-top"><span className="category-number">{String(index + 1).padStart(2,"0")}</span><span className="category-icon">{category.icon}</span></div>
              <div><div className="category-en">{category.en}</div><h3>{category.value}</h3><p>{category.description}</p></div><span className="category-link">شاهد المرشحين <ArrowLeft size={16}/></span>
            </button>
          )}</div>
          {!showAllCategories && categories.length > 6 && <button className="show-more" onClick={() => setShowAllCategories(true)}>عرض كل الفئات <ChevronDown size={17}/></button>}
        </div>
      </section>

      <section className="nominees-section section-wrap" id="nominees">
        <div className="section-kicker">03 / THE NOMINEES</div>
        <div className="section-heading nominees-heading"><div><h2>مين بياخد <span>الجائزة؟</span></h2><p>تصفّحوا المشاركات وصوّتوا للمنشور اللي عجبكم.</p></div><div className="voting-note"><span className="note-dot"/> صوت واحد لكل فئة</div></div>
        <div className="category-tabs">{categories.map((category) => <button key={category.key} className={activeCategory === category.key ? "active" : ""} onClick={() => setActiveCategory(category.key)}>{category.value}</button>)}</div>
        {active && <div className="active-category-info"><div><span>{active.en}</span><h3>{active.value}</h3><p>{active.description}</p></div><div className="nominee-total">{String(visiblePosts.length).padStart(2,"0")} <small>مرشحين</small></div></div>}
        <div className="nominee-grid">{visiblePosts.map((post) =>
          <LinkedInPostCard key={post.id} post={post}>
            <button className={`vote-btn ${votedCategoryKeys.includes(activeCategory) ? "voted" : ""}`} onClick={() => setConfirm(post)} disabled={votedCategoryKeys.includes(activeCategory)}>
              {votedCategoryKeys.includes(activeCategory) ? <><Check size={16}/> تم التصويت</> : <>صوّت لهذا المنشور <Heart size={16}/></>}
            </button>
          </LinkedInPostCard>
        )}</div>
        {visiblePosts.length === 0 && <div className="empty-state">لا توجد مشاركات اعتمدت لهذه الفئة بعد.</div>}
        {votedCategoryKeys.includes(activeCategory) && <div className="voted-banner"><Check size={18}/> شكراً! تم تسجيل صوتك في فئة {active?.value || ""}. <button onClick={() => setActiveCategory(categories.find((item) => !votedCategoryKeys.includes(item.key))?.key || activeCategory)}>صوّت بفئة ثانية <ArrowLeft size={15}/></button></div>}
      </section>

      <section className="closing-section"><div className="closing-inner"><div className="closing-spark">✳</div><div className="section-kicker">ONE COMMUNITY · MANY STORIES</div><h2>كل منشور وراه<br/><span>شغف حقيقي.</span></h2><p>شكراً لأنكم كنتوا جزء من رحلتنا، وصوتكم جزء من احتفالنا.</p><a className="primary-btn light" href="#categories">ارجع لفئات الجوائز <ArrowLeft size={18}/></a><Image src="/shaghoof-logo.webp" alt="شغوف" width={105} height={139}/></div></section>
      <footer><div className="footer-brand"><Image src="/shaghoof-logo.webp" alt="شغوف" width={36} height={48}/><span>شغوف</span></div><span>صُنع بشغف من مجتمع شغوف © 2026</span><div className="footer-actions">{isAdmin && <button onClick={() => openAdmin("stats")}>لوحة الإدارة</button>}<a href="#top">للأعلى ↑</a></div></footer>

      {showLogin && <div className="modal-backdrop" onClick={() => setShowLogin(false)}><div className="account-modal" onClick={(event) => event.stopPropagation()}><button className="modal-close" onClick={() => setShowLogin(false)} aria-label="إغلاق"><X size={19}/></button><div className="modal-icon"><LogIn size={25}/></div><div className="section-kicker">VERIFIED EMAIL LOGIN</div><h3>تسجيل الدخول بالإيميل</h3>{!otpSent ? <><p>سيُرسل رابط تحقق حقيقي إلى الإيميل، ولا يكفي إدخال الإيميل وحده.</p><form onSubmit={sendLoginOtp}><label>الإيميل<input type="email" value={loginEmail} onChange={(event) => setLoginEmail(event.target.value)} required/></label><button className="primary-btn" type="submit">إرسال رابط التحقق <ArrowLeft size={17}/></button></form></> : <><p>تم إرسال رابط التحقق إلى <strong dir="ltr">{loginEmail}</strong>. افتح الإيميل وافتح الرابط لإكمال تسجيل الدخول.</p><button className="cancel-btn" onClick={() => setOtpSent(false)}>تغيير الإيميل</button></>}</div></div>}

      {needsGuestName && profile?.role === "guest" && <div className="modal-backdrop" onClick={() => setNeedsGuestName(false)}><div className="account-modal" onClick={(event) => event.stopPropagation()}><button className="modal-close" onClick={() => setNeedsGuestName(false)} aria-label="إغلاق"><X size={19}/></button><div className="modal-icon"><Users size={25}/></div><h3>أهلاً وسهلاً بضيفنا</h3><p>اكتب اسمك لكي يظهر مع مشاركاتك وتصويتك.</p><form onSubmit={completeGuestName}><label>الاسم<input value={guestName} onChange={(event) => setGuestName(event.target.value)} maxLength={80} required/></label><button className="primary-btn" type="submit">حفظ ومتابعة <ArrowLeft size={17}/></button></form></div></div>}

      {showSubmit && profile && <div className="modal-backdrop" onClick={() => setShowSubmit(false)}><div className="account-modal submit-modal" onClick={(event) => event.stopPropagation()}><button className="modal-close" onClick={() => setShowSubmit(false)} aria-label="إغلاق"><X size={19}/></button><div className="modal-icon"><Upload size={25}/></div><div className="section-kicker">ADD YOUR POST</div><h3>ضيف منشورك</h3><LinkedInPostForm categories={categories.map((category) => ({ id: category.key, name: category.value }))} onSubmit={submitPost} /></div></div>}

      {showAdmin && isAdmin && <div className="modal-backdrop" onClick={() => setShowAdmin(false)}><div className="account-modal admin-modal" onClick={(event) => event.stopPropagation()}><button className="modal-close" onClick={() => setShowAdmin(false)} aria-label="إغلاق"><X size={19}/></button><div className="modal-icon"><Users size={25}/></div><div className="section-kicker">SUPER ADMIN</div><h3>لوحة التحكم والإحصائيات</h3><div className="admin-tabs"><button className={adminTab === "stats" ? "active" : ""} onClick={() => openAdmin("stats")}>إحصائيات التصويت</button><button className={adminTab === "members" ? "active" : ""} onClick={() => openAdmin("members")}>الشغوفون</button><button className={adminTab === "categories" ? "active" : ""} onClick={() => setAdminTab("categories")}>الفئات</button></div>
        {adminTab === "stats" && <pre className="stats-output">{stats ? JSON.stringify(stats, null, 2) : "جارٍ تحميل الإحصائيات..."}</pre>}
        {adminTab === "members" && <><form className="admin-form" onSubmit={addMember}><label>الاسم<input value={adminMember.name} onChange={(event) => setAdminMember({ ...adminMember, name: event.target.value })} required/></label><label>حساب LinkedIn<input value={adminMember.handle} onChange={(event) => setAdminMember({ ...adminMember, handle: event.target.value })}/></label><label>الإيميل<input type="email" value={adminMember.email} onChange={(event) => setAdminMember({ ...adminMember, email: event.target.value })} required/></label><button className="primary-btn" type="submit">إضافة الشغوف <Plus size={17}/></button></form><div className="member-list">{members.map((member) => <div className="member-row" key={member.id}><div><strong>{member.name}</strong><span>{member.email}</span></div>{member.active && <button onClick={() => removeMember(member.id)} aria-label={`إزالة ${member.name}`}><X size={16}/></button>}</div>)}</div></>}
        {adminTab === "categories" && <div className="admin-category-list">{categories.map((category) => <form className="admin-category-row" key={category.key} onSubmit={(event) => { event.preventDefault(); updateCategory(category); }}><strong>{category.key}</strong><input value={category.value} onChange={(event) => setCategories((current) => current.map((item) => item.key === category.key ? { ...item, value: event.target.value } : item))}/><button className="primary-btn" type="submit">حفظ</button></form>)}</div>}
      </div></div>}

      {confirm && <div className="modal-backdrop vote-confirm-backdrop" onClick={() => setConfirm(null)}><div className="vote-modal" onClick={(event) => event.stopPropagation()}><button className="modal-close" onClick={() => setConfirm(null)} aria-label="إغلاق"><X size={19}/></button><div className="modal-icon"><Trophy size={25}/></div><div className="section-kicker">CONFIRM YOUR VOTE</div><h3>متأكد من اختيارك؟</h3><p>رح تصوّت لـ <strong>{confirm.name}</strong> ضمن فئة <strong>{active?.value}</strong>.</p><div className="modal-actions"><button className="primary-btn" onClick={() => castVote(confirm)}>تأكيد التصويت <Check size={17}/></button><button className="cancel-btn" onClick={() => setConfirm(null)}>رجوع</button></div><small>تأكد من اختيارك، ما في تعديل بعد التأكيد.</small></div></div>}
      {notice && <div className="toast"><Check size={18}/>{notice}</div>}
      {showIntro && <div className="intro-overlay"><div className="intro-panel"><button className="intro-skip" onClick={() => setShowIntro(false)}>تخطي <ArrowLeft size={15}/></button><div className="intro-brand"><Image src="/shaghoof-logo.webp" alt="شغوف" width={62} height={82}/><span>SHAGHOOF AWARDS</span></div><div className="slide-content"><div className="section-kicker">{slides[slide].eyebrow}</div><h2>{slides[slide].title.split(slides[slide].accent)[0]}<span>{slides[slide].accent}</span>{slides[slide].title.split(slides[slide].accent)[1]}</h2><p>{slides[slide].text}</p></div><div className="slide-footer"><div className="slide-dots">{slides.map((item, index) => <button key={item.eyebrow} className={slide === index ? "current" : ""} onClick={() => setSlide(index)} aria-label={`الشريحة ${index + 1}`}/>)}</div><div className="slide-controls"><span>0{slide + 1} <i>/</i> 04</span><button onClick={() => slide === slides.length - 1 ? setShowIntro(false) : setSlide((current) => current + 1)}>{slide === slides.length - 1 ? "ابدأ التصويت" : "التالي"} <ArrowLeft size={17}/></button></div></div><div className="intro-deco">✳</div></div></div>}
    </main>
  );
}
