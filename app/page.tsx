"use client";

import Image from "next/image";
import { useEffect, useMemo, useState } from "react";
import { ArrowLeft, Check, ChevronDown, ExternalLink, Heart, LogIn, Plus, Trophy, Upload, Users, X } from "lucide-react";
import LinkedInPostCard from "../components/posts/LinkedInPostCard";
import LinkedInPostForm from "../components/posts/LinkedInPostForm";
import { getLinkedInEmbedUrl, normalizeLinkedInUrl, type PostSubmission } from "../components/posts/linkedin-post";

type Nominee = { id: number; name: string; handle: string; title: string; description: string; category: string | string[]; url: string; visual: string; initials: string; avatarData?: string };
type RegisteredMember = { name: string; handle: string; email: string };
type SubmittedPost = Nominee & { memberId: string; postText?: string; imageData?: string };

const ADMIN_EMAIL = "zein531246@gmail.com";

const categories = [
  { id: "post", name: "أفضل منشور", en: "BEST POST", description: "منشور متكامل جمع بين الفكرة والمحتوى وطريقة التقديم.", color: "blue", icon: "✦" },
  { id: "visual", name: "أفضل تصميم", en: "BEST VISUAL", description: "أفضل توظيف للصورة والتصميم لخدمة الفكرة.", color: "pink", icon: "◈" },
  { id: "hook", name: "أفضل Hook", en: "BEST HOOK", description: "افتتاحية خطفت الانتباه من أول سطر.", color: "yellow", icon: "↗" },
  { id: "story", name: "أفضل قصة", en: "BEST STORYTELLING", description: "قصة أو تجربة وصلت فكرتها بطريقة مؤثرة.", color: "mint", icon: "❝" },
  { id: "idea", name: "الفكرة الأكثر إبداعاً", en: "MOST CREATIVE IDEA", description: "زاوية مختلفة وفكرة تستحق التوقف عندها.", color: "sky", icon: "✳" },
  { id: "value", name: "الأكثر قيمة وفائدة", en: "MOST VALUABLE", description: "محتوى يترك لدى القارئ معرفة قابلة للاستخدام.", color: "navy", icon: "⌘" },
  { id: "impact", name: "صانع الأثر", en: "IMPACT MAKER", description: "منشور فتح نقاشاً أو ترك أثراً واضحاً.", color: "blue", icon: "♡" },
];

const nominees: Nominee[] = [
  { id: 1, name: "ليان أحمد", handle: "layan.dev", title: "أول خطوة بمجال البرمجة", description: "تجربة شخصية عن بداية الطريق، وكيف تتحول الحيرة إلى خطة واضحة.", category: "post", url: "https://www.linkedin.com/", visual: "linear-gradient(135deg,#d9f3fb,#8bd5eb)", initials: "ل" },
  { id: 2, name: "عمر خالد", handle: "omar.codes", title: "شو تعلمت من أول مشروع؟", description: "دروس عملية من تجربة بناء مشروع حقيقي للمرة الأولى.", category: "post", url: "https://www.linkedin.com/", visual: "linear-gradient(135deg,#0b2540,#1aa8d3)", initials: "ع" },
  { id: 3, name: "سارة محمود", handle: "sara.ui", title: "التصميم مو ألوان وبس", description: "تصميم بصري يشرح الفكرة قبل أن يبدأ القارئ بالقراءة.", category: "visual", url: "https://www.linkedin.com/", visual: "linear-gradient(135deg,#ff6f91,#ffc83d)", initials: "س" },
  { id: 4, name: "محمد ياسين", handle: "m.yaseen", title: "خليني اسألك سؤال...", description: "افتتاحية بسيطة جعلت القارئ يعيد التفكير بمفهوم التعلم.", category: "hook", url: "https://www.linkedin.com/", visual: "linear-gradient(135deg,#ffc83d,#fff0b5)", initials: "م" },
  { id: 5, name: "نور الحسن", handle: "nour.learns", title: "من أول محاولة إلى أول إنجاز", description: "قصة صادقة عن المحاولات الصغيرة التي صنعت فرقاً.", category: "story", url: "https://www.linkedin.com/", visual: "linear-gradient(135deg,#35d6a5,#bde9f7)", initials: "ن" },
  { id: 6, name: "كريم مصطفى", handle: "karim.builds", title: "فكرة مشروع من مشكلة يومية", description: "تحويل مشكلة بسيطة إلى فكرة قابلة للتنفيذ.", category: "idea", url: "https://www.linkedin.com/", visual: "linear-gradient(135deg,#bde9f7,#1aa8d3)", initials: "ك" },
  { id: 7, name: "ريم علي", handle: "reem.tech", title: "أدوات مجانية وفرت علي وقت", description: "مجموعة أدوات مع شرح متى ولماذا نستخدم كل واحدة.", category: "value", url: "https://www.linkedin.com/", visual: "linear-gradient(135deg,#0b2540,#315b7c)", initials: "ر" },
  { id: 8, name: "عبدالله عمر", handle: "abdullah.dev", title: "خلينا نتعلم مع بعض", description: "منشور شجع المبتدئين على مشاركة تجاربهم والتواصل.", category: "impact", url: "https://www.linkedin.com/", visual: "linear-gradient(135deg,#d9f3fb,#35d6a5)", initials: "ع" },
];

const slides = [
  { eyebrow: "SHAGHOOF COMMUNITY AWARDS", title: "صوّتوا لشغفنا", text: "12 يوماً من النشر، التعلّم والاستمرارية... وهلأ دوركم تختاروا الأفضل.", accent: "شغفنا" },
  { eyebrow: "12 DAYS · ONE COMMUNITY", title: "12 يوم من المنشورات على LinkedIn", text: "طلاب شغوف قرروا يلتزموا بالنشر اليومي، ويشاركوا أفكارهم وتجاربهم مع العالم.", accent: "12 يوم" },
  { eyebrow: "MORE THAN POSTS", title: "مو بس نشرنا... شجعنا بعضنا لنستمر", text: "كل منشور كان خطوة، وكل تفاعل كان دفعة جديدة. هاي التجربة احتفلنا فيها سوا.", accent: "نستمر" },
  { eyebrow: "NOW IT'S YOUR TURN", title: "وهلأ دوركم تختاروا الأفضل!", text: "تصفّحوا الفئات، اكتشفوا المشاركات، وصوّتوا للمنشور اللي ترك عندكم أثر.", accent: "الأفضل" },
];

export default function Home() {
  const [slide, setSlide] = useState(0);
  const [activeCategory, setActiveCategory] = useState("post");
  const [votes, setVotes] = useState<Record<string, number>>({});
  const [voted, setVoted] = useState<string[]>([]);
  const [confirm, setConfirm] = useState<Nominee | null>(null);
  const [notice, setNotice] = useState("");
  const [showIntro, setShowIntro] = useState(true);
  const [showAllCategories, setShowAllCategories] = useState(false);
  const [registeredMembers, setRegisteredMembers] = useState<RegisteredMember[]>([]);
  const [submittedPosts, setSubmittedPosts] = useState<SubmittedPost[]>([]);
  const [activeMember, setActiveMember] = useState<RegisteredMember | null>(null);
  const [showLogin, setShowLogin] = useState(false);
  const [showSubmit, setShowSubmit] = useState(false);
  const [showAdmin, setShowAdmin] = useState(false);
  const [loginValue, setLoginValue] = useState("");
  const [adminMember, setAdminMember] = useState({ name: "", handle: "", email: "" });
  const active = categories.find((item) => item.id === activeCategory)!;
  const isAdmin = normalizeAccount(activeMember?.email || "") === ADMIN_EMAIL;
  const visibleNominees = useMemo(
    () => [...nominees, ...submittedPosts].filter((item) =>
      Array.isArray(item.category) ? item.category.includes(activeCategory) : item.category === activeCategory
    ),
    [activeCategory, submittedPosts]
  );

  useEffect(() => {
    const storedMembers = window.localStorage.getItem("shaghoof_registered_members");
    const storedPosts = window.localStorage.getItem("shaghoof_submitted_posts");
    const storedMember = window.localStorage.getItem("shaghoof_active_member");
    const members: RegisteredMember[] = storedMembers ? JSON.parse(storedMembers) : [];
    const hasAdmin = members.some((item) => normalizeAccount(item.email) === ADMIN_EMAIL);
    const nextMembers = hasAdmin
      ? members
      : [{ name: "Zein", handle: "zein", email: ADMIN_EMAIL }, ...members];
    setRegisteredMembers(nextMembers);
    window.localStorage.setItem("shaghoof_registered_members", JSON.stringify(nextMembers));
    if (storedPosts) setSubmittedPosts(JSON.parse(storedPosts));
    if (storedMember) setActiveMember(JSON.parse(storedMember));
  }, []);

  function saveMembers(members: RegisteredMember[]) {
    setRegisteredMembers(members);
    window.localStorage.setItem("shaghoof_registered_members", JSON.stringify(members));
  }

  function normalizeAccount(value: string) {
    return value.trim().toLowerCase().replace(/^@/, "").replace(/^https?:\/\/(www\.)?linkedin\.com\/in\//, "").replace(/\/$/, "");
  }

  function loginMember(event: React.FormEvent) {
    event.preventDefault();
    const loginKey = normalizeAccount(loginValue);
    const member = registeredMembers.find((item) =>
      normalizeAccount(item.handle) === loginKey || normalizeAccount(item.email) === loginKey
    );
    if (!member) {
      setNotice("الحساب غير مسجل لدى شغوف. لا يظهر خيار رفع منشور للحسابات غير المسجلة.");
      window.setTimeout(() => setNotice(""), 4200);
      return;
    }
    setActiveMember(member);
    window.localStorage.setItem("shaghoof_active_member", JSON.stringify(member));
    setShowLogin(false);
    setLoginValue("");
    setNotice(`أهلاً ${member.name} 💙 يمكنك الآن رفع منشورك.`);
    window.setTimeout(() => setNotice(""), 4200);
  }

  function logoutMember() {
    setActiveMember(null);
    window.localStorage.removeItem("shaghoof_active_member");
  }

  function addRegisteredMember(event: React.FormEvent) {
    event.preventDefault();
    const name = adminMember.name.trim();
    const handle = normalizeAccount(adminMember.handle);
    const email = normalizeAccount(adminMember.email);
    if (!name || (!handle && !email)) return;
    if (registeredMembers.some((item) => normalizeAccount(item.handle) === handle || normalizeAccount(item.email) === email)) {
      setNotice("هذا الحساب مسجل بالفعل.");
      window.setTimeout(() => setNotice(""), 4200);
      return;
    }
    saveMembers([...registeredMembers, { name, handle, email }]);
    setAdminMember({ name: "", handle: "", email: "" });
  }

  function removeRegisteredMember(member: RegisteredMember) {
    if (normalizeAccount(member.email) === ADMIN_EMAIL) return;
    saveMembers(registeredMembers.filter((item) => item.email !== member.email || item.handle !== member.handle));
  }

  function submitPost(submission: PostSubmission) {
    if (!activeMember) return;
    const title = submission.title.trim();
    const url = normalizeLinkedInUrl(submission.url);
    if (!title || !url) {
      setNotice("تحقق من عنوان المنشور ورابط LinkedIn.");
      return;
    }
    if (!getLinkedInEmbedUrl(url) && !submission.postText.trim() && !submission.imageData) {
      setNotice("أضف نص المنشور أو صورته لأن التضمين الرسمي غير متاح لهذا الرابط.");
      return;
    }
    const nextPost: SubmittedPost = {
      id: Math.max(0, ...nominees.map((item) => item.id), ...submittedPosts.map((item) => item.id)) + 1,
      name: activeMember.name,
      handle: activeMember.handle,
      title,
      description: submission.description.trim() || "منشور مضاف من أحد أعضاء مجتمع شغوف.",
      category: submission.categories,
      url,
      visual: "linear-gradient(135deg,#d9f3fb,#35d6a5)",
      initials: activeMember.name.trim().charAt(0),
      memberId: activeMember.email || activeMember.handle,
      avatarData: submission.avatarData || undefined,
      postText: submission.postText.trim(),
      imageData: submission.imageData || undefined,
    };
    const nextPosts = [...submittedPosts, nextPost];
    try {
      window.localStorage.setItem("shaghoof_submitted_posts", JSON.stringify(nextPosts));
    } catch (error) {
      console.error("Unable to save submitted LinkedIn post", error);
      setNotice("تعذر حفظ المنشور في مساحة المتصفح. جرّب صورة أصغر أو أزل بيانات قديمة.");
      return;
    }
    setSubmittedPosts(nextPosts);
    setShowSubmit(false);
    setActiveCategory(submission.categories[0]);
    setNotice("تم رفع منشورك وإضافته إلى المرشحين 💙");
    window.setTimeout(() => setNotice(""), 4200);
  }

  function castVote(nominee: Nominee) {
    if (voted.includes(activeCategory)) return;
    setVotes((current) => ({ ...current, [nominee.id]: (current[nominee.id] || 0) + 1 }));
    setVoted((current) => [...current, activeCategory]);
    setConfirm(null);
    setNotice(`تم تسجيل صوتك لـ ${nominee.name} في فئة ${active.name} 💙`);
    window.setTimeout(() => setNotice(""), 4200);
  }

  function chooseCategory(id: string) {
    setActiveCategory(id);
    setNotice("");
    document.getElementById("nominees")?.scrollIntoView({ behavior: "smooth", block: "start" });
  }

  return (
    <main>
      <header className="topbar">
        <a className="brand" href="#top" aria-label="شغوف"><Image src="/shaghoof-logo.webp" alt="شعار شغوف" width={54} height={72} priority /><span>جوائز شغوف</span></a>
        <nav><a href="#story">عن التحدي</a><a href="#categories">فئات الجوائز</a><a href="#nominees">التصويت</a></nav>
        {activeMember ? (
          <div className="account-actions">
            <button className="nav-cta" onClick={() => setShowSubmit(true)}>ضيف منشورك <Upload size={16}/></button>
            {isAdmin && <button className="admin-nav-button" onClick={() => setShowAdmin(true)}>إدارة الحسابات</button>}
            <button className="account-button" onClick={logoutMember} title="تسجيل الخروج">{activeMember.name}</button>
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
          <div className="hero-meta"><span><Users size={16}/> مجتمع شغوف</span><i/><span><Trophy size={16}/> 7 فئات</span><i/><span><Heart size={16}/> صوتك بيفرق</span></div>
        </div>
        <div className="hero-character"><div className="character-halo"/><Image src="/shaghoof-logo.webp" alt="شخصية شغوف" width={290} height={383} priority/><div className="speech-bubble">يلا نحتفل! <span>✦</span></div><div className="floating-chip chip-top">12 يوم من الشغف</div><div className="floating-chip chip-bottom">Your vote matters</div></div>
        <div className="hero-bottom"><span>SCROLL TO EXPLORE</span><span className="scroll-line"/></div>
      </section>

      <section className="story-section section-wrap" id="story">
        <div className="section-kicker">01 / THE STORY</div>
        <div className="story-grid"><div><h2>مو مجرد تحدّي نشر.<br/><span>هاي حكاية استمرارية.</span></h2></div><div className="story-copy"><p>مجتمع شغوف قرر يخوض تحدّي 12 يوم على LinkedIn. كل يوم منشور جديد، فكرة جديدة، وتجربة تنشارك.</p><p>والأحلى؟ إننا ما كنا لحالنا. كنا نشجع بعض، نتابع بعض، ونذكّر بعض إن الاستمرارية بتبدأ بخطوة صغيرة.</p><div className="story-sign">من شغوف، لكل شخص آمن إن صوته يستحق ينسمع. <span>💙</span></div></div></div>
        <div className="stats-strip"><div><strong>12</strong><span>يوم من النشر</span></div><div><strong>01</strong><span>مجتمع واحد</span></div><div><strong>∞</strong><span>أفكار وتجارب</span></div><div className="stats-mascot">✳</div></div>
      </section>

      <section className="categories-section" id="categories"><div className="section-wrap"><div className="section-heading"><div><div className="section-kicker">02 / THE AWARDS</div><h2>كل شغف إله <span>مساحته.</span></h2><p>اختاروا الفئة، وشوفوا المشاركات المرشّحة إلها.</p></div><div className="category-count"><strong>07</strong><span>AWARD CATEGORIES</span></div></div>
        <div className="category-grid">{(showAllCategories ? categories : categories.slice(0, 6)).map((category, index) => <button key={category.id} className={`category-card ${category.color} ${activeCategory === category.id ? "selected" : ""}`} onClick={() => chooseCategory(category.id)}><div className="category-top"><span className="category-number">0{index + 1}</span><span className="category-icon">{category.icon}</span></div><div><div className="category-en">{category.en}</div><h3>{category.name}</h3><p>{category.description}</p></div><span className="category-link">شاهد المرشحين <ArrowLeft size={16}/></span></button>)}</div>
        {!showAllCategories && <button className="show-more" onClick={() => setShowAllCategories(true)}>عرض كل الفئات <ChevronDown size={17}/></button>}
      </div></section>

      <section className="nominees-section section-wrap" id="nominees"><div className="section-kicker">03 / THE NOMINEES</div><div className="section-heading nominees-heading"><div><h2>مين بياخد <span>الجائزة؟</span></h2><p>تصفّحوا المشاركات وصوّتوا للمنشور اللي عجبكم.</p></div><div className="voting-note"><span className="note-dot"/> صوت واحد لكل فئة</div></div>
        <div className="category-tabs">{categories.map((category) => <button key={category.id} className={activeCategory === category.id ? "active" : ""} onClick={() => setActiveCategory(category.id)}>{category.name}</button>)}</div>
        <div className="active-category-info"><div><span>{active.en}</span><h3>{active.name}</h3><p>{active.description}</p></div><div className="nominee-total">{visibleNominees.length.toString().padStart(2, "0")} <small>مرشحين</small></div></div>
        <div className="nominee-grid">{visibleNominees.map((nominee) => <LinkedInPostCard key={nominee.id} post={nominee}><button className={`vote-btn ${voted.includes(activeCategory) ? "voted" : ""}`} onClick={() => setConfirm(nominee)} disabled={voted.includes(activeCategory)}>{voted.includes(activeCategory) ? <><Check size={16}/> تم التصويت</> : <>صوّت لهذا المنشور <Heart size={16}/></>}</button></LinkedInPostCard>)}</div>
        {visibleNominees.length === 0 && <div className="empty-state">قريباً رح نضيف المرشحين لهالفئة. خليك قريب 💙</div>}
        {voted.includes(activeCategory) && <div className="voted-banner"><Check size={18}/> شكراً! تم تسجيل صوتك في فئة {active.name}. <button onClick={() => setActiveCategory(categories.find((item) => !voted.includes(item.id))?.id || "post")}>صوّت بفئة ثانية <ArrowLeft size={15}/></button></div>}
      </section>

      <section className="closing-section"><div className="closing-inner"><div className="closing-spark">✳</div><div className="section-kicker">ONE COMMUNITY · MANY STORIES</div><h2>كل منشور وراه<br/><span>شغف حقيقي.</span></h2><p>شكراً لأنكم كنتوا جزء من رحلتنا، وصوتكم جزء من احتفالنا.</p><a className="primary-btn light" href="#categories">ارجع لفئات الجوائز <ArrowLeft size={18}/></a><Image src="/shaghoof-logo.webp" alt="شغوف" width={105} height={139}/></div></section>
      <footer><div className="footer-brand"><Image src="/shaghoof-logo.webp" alt="شغوف" width={36} height={48}/><span>شغوف</span></div><span>صُنع بشغف من مجتمع شغوف © 2026</span><div className="footer-actions">{isAdmin && <button onClick={() => setShowAdmin(true)}>إدارة الحسابات</button>}<a href="#top">للأعلى ↑</a></div></footer>

      {showLogin && <div className="modal-backdrop" onClick={() => setShowLogin(false)}><div className="account-modal" onClick={(event) => event.stopPropagation()}><button className="modal-close" onClick={() => setShowLogin(false)} aria-label="إغلاق"><X size={19}/></button><div className="modal-icon"><LogIn size={25}/></div><div className="section-kicker">SHAGHOOF MEMBERS</div><h3>تسجيل دخول الحسابات</h3><p>أدخل الإيميل أو اسم حساب LinkedIn المسجل لدى شغوف.</p><form onSubmit={loginMember}><label>الإيميل أو حساب LinkedIn<input value={loginValue} onChange={(event) => setLoginValue(event.target.value)} placeholder="name@email.com أو layan.dev" required/></label><button className="primary-btn" type="submit">تسجيل الدخول <ArrowLeft size={17}/></button></form></div></div>}

      {showSubmit && activeMember && <div className="modal-backdrop" onClick={() => setShowSubmit(false)}><div className="account-modal submit-modal" onClick={(event) => event.stopPropagation()}><button className="modal-close" onClick={() => setShowSubmit(false)} aria-label="إغلاق"><X size={19}/></button><div className="modal-icon"><Upload size={25}/></div><div className="section-kicker">ADD YOUR POST</div><h3>ضيف منشورك</h3><LinkedInPostForm categories={categories} onSubmit={submitPost} /></div></div>}

      {showAdmin && isAdmin && <div className="modal-backdrop" onClick={() => setShowAdmin(false)}><div className="account-modal admin-modal" onClick={(event) => event.stopPropagation()}><button className="modal-close" onClick={() => setShowAdmin(false)} aria-label="إغلاق"><X size={19}/></button><div className="modal-icon"><Users size={25}/></div><div className="section-kicker">ADMIN · MEMBERS</div><h3>إدارة حسابات شغوف</h3><form className="admin-form" onSubmit={addRegisteredMember}><label>الاسم<input value={adminMember.name} onChange={(event) => setAdminMember({ ...adminMember, name: event.target.value })} required/></label><label>حساب LinkedIn<input value={adminMember.handle} onChange={(event) => setAdminMember({ ...adminMember, handle: event.target.value })} placeholder="layan.dev"/></label><label>الإيميل<input type="email" value={adminMember.email} onChange={(event) => setAdminMember({ ...adminMember, email: event.target.value })} placeholder="name@email.com"/></label><button className="primary-btn" type="submit">إضافة الحساب <Plus size={17}/></button></form><div className="member-list"><h4>الحسابات المسجلة ({registeredMembers.length})</h4>{registeredMembers.length === 0 ? <p>لا توجد حسابات مسجلة بعد.</p> : registeredMembers.map((member) => <div className="member-row" key={`${member.handle}-${member.email}`}><div><strong>{member.name}</strong><span>{member.email || `@${member.handle}`}</span></div>{normalizeAccount(member.email) !== ADMIN_EMAIL && <button onClick={() => removeRegisteredMember(member)} aria-label={`حذف ${member.name}`}><X size={16}/></button>}</div>)}</div></div></div>}

      {confirm && <div className="modal-backdrop vote-confirm-backdrop" onClick={() => setConfirm(null)}><div className="vote-modal" onClick={(event) => event.stopPropagation()}><button className="modal-close" onClick={() => setConfirm(null)} aria-label="إغلاق"><X size={19}/></button><div className="modal-icon"><Trophy size={25}/></div><div className="section-kicker">CONFIRM YOUR VOTE</div><h3>متأكد من اختيارك؟</h3><p>رح تصوّت لـ <strong>{confirm.name}</strong> ضمن فئة <strong>{active.name}</strong>.</p><div className="modal-actions"><button className="primary-btn" onClick={() => castVote(confirm)}>تأكيد التصويت <Check size={17}/></button><button className="cancel-btn" onClick={() => setConfirm(null)}>رجوع</button></div><small>تأكد من اختيارك، ما في تعديل بعد التأكيد.</small></div></div>}
      {notice && <div className="toast"><Check size={18}/>{notice}</div>}
      {showIntro && <div className="intro-overlay"><div className="intro-panel"><button className="intro-skip" onClick={() => setShowIntro(false)}>تخطي <ArrowLeft size={15}/></button><div className="intro-brand"><Image src="/shaghoof-logo.webp" alt="شغوف" width={62} height={82}/><span>SHAGHOOF AWARDS</span></div><div className="slide-content"><div className="section-kicker">{slides[slide].eyebrow}</div><h2>{slides[slide].title.split(slides[slide].accent)[0]}<span>{slides[slide].accent}</span>{slides[slide].title.split(slides[slide].accent)[1]}</h2><p>{slides[slide].text}</p></div><div className="slide-footer"><div className="slide-dots">{slides.map((item, index) => <button key={item.eyebrow} className={slide === index ? "current" : ""} onClick={() => setSlide(index)} aria-label={`الشريحة ${index + 1}`}/>)}</div><div className="slide-controls"><span>0{slide + 1} <i>/</i> 04</span><button onClick={() => slide === slides.length - 1 ? setShowIntro(false) : setSlide((current) => current + 1)}>{slide === slides.length - 1 ? "ابدأ التصويت" : "التالي"} <ArrowLeft size={17}/></button></div></div><div className="intro-deco">✳</div></div></div>}
    </main>
  );
}
