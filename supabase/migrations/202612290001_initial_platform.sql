create extension if not exists pgcrypto;

create table if not exists public.app_settings (
  key text primary key,
  value text not null
);

insert into public.app_settings (key, value)
values ('super_admin_email', 'zein531246@gmail.com')
on conflict (key) do update set value = excluded.value;

create table if not exists public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  email text not null,
  display_name text,
  handle text,
  role text not null default 'guest' check (role in ('super_admin', 'member', 'guest')),
  member_id uuid,
  email_verified boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.whitelisted_members (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  handle text not null default '',
  email text not null,
  active boolean not null default true,
  created_at timestamptz not null default now(),
  unique (email)
);

alter table public.profiles
  add constraint profiles_member_id_fkey
  foreign key (member_id) references public.whitelisted_members(id) on delete set null;

create table if not exists public.categories (
  key text primary key,
  value text not null,
  en text not null default '',
  description text not null default '',
  color text not null default 'blue',
  icon text not null default '✦',
  sort_order integer not null default 0,
  active boolean not null default true,
  updated_at timestamptz not null default now()
);

insert into public.categories (key, value, en, description, color, icon, sort_order)
values
  ('post', 'أفضل منشور', 'BEST POST', 'منشور متكامل جمع بين الفكرة والمحتوى وطريقة التقديم.', 'blue', '✦', 1),
  ('visual', 'أفضل تصميم', 'BEST VISUAL', 'أفضل توظيف للصورة والتصميم لخدمة الفكرة.', 'pink', '◈', 2),
  ('hook', 'أفضل Hook', 'BEST HOOK', 'افتتاحية خطفت الانتباه من أول سطر.', 'yellow', '↗', 3),
  ('story', 'أفضل قصة', 'BEST STORYTELLING', 'قصة أو تجربة وصلت فكرتها بطريقة مؤثرة.', 'mint', '❝', 4),
  ('idea', 'الفكرة الأكثر إبداعاً', 'MOST CREATIVE IDEA', 'زاوية مختلفة وفكرة تستحق التوقف عندها.', 'sky', '✳', 5),
  ('value', 'الأكثر قيمة وفائدة', 'MOST VALUABLE', 'محتوى يترك لدى القارئ معرفة قابلة للاستخدام.', 'navy', '⌘', 6),
  ('impact', 'صانع الأثر', 'IMPACT MAKER', 'منشور فتح نقاشاً أو ترك أثراً واضحاً.', 'blue', '♡', 7)
on conflict (key) do nothing;

create table if not exists public.posts (
  id uuid primary key default gen_random_uuid(),
  author_id uuid not null references public.profiles(id) on delete cascade,
  name text not null,
  handle text not null default '',
  title text not null,
  description text not null default '',
  url text,
  visual text not null default 'linear-gradient(135deg,#d9f3fb,#35d6a5)',
  initials text not null default '',
  avatar_url text,
  post_text text,
  image_url text,
  approved boolean not null default false,
  created_at timestamptz not null default now()
);

create table if not exists public.post_categories (
  post_id uuid not null references public.posts(id) on delete cascade,
  category_key text not null references public.categories(key) on delete restrict,
  primary key (post_id, category_key)
);

create table if not exists public.votes (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles(id) on delete cascade,
  email text not null,
  category_key text not null references public.categories(key) on delete restrict,
  post_id uuid not null references public.posts(id) on delete cascade,
  created_at timestamptz not null default now(),
  unique (user_id, category_key)
);

create index if not exists votes_category_post_idx on public.votes(category_key, post_id);
create index if not exists votes_user_idx on public.votes(user_id);
create index if not exists post_categories_category_idx on public.post_categories(category_key);

create or replace function public.is_super_admin()
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (
    select 1
    from public.profiles
    where id = auth.uid()
      and role = 'super_admin'
  );
$$;

create or replace function public.handle_new_auth_user()
returns trigger
language plpgsql
security definer
set search_path = public, auth
as $$
declare
  normalized_email text := lower(trim(coalesce(new.email, '')));
  admin_email text;
  member_row public.whitelisted_members%rowtype;
begin
  select value into admin_email
  from public.app_settings
  where key = 'super_admin_email';

  select * into member_row
  from public.whitelisted_members
  where lower(trim(email)) = normalized_email
    and active = true
  limit 1;

  insert into public.profiles (
    id, email, display_name, handle, role, member_id, email_verified
  )
  values (
    new.id,
    normalized_email,
    case when member_row.id is not null then member_row.name else null end,
    case when member_row.id is not null then member_row.handle else null end,
    case
      when normalized_email = lower(trim(coalesce(admin_email, ''))) then 'super_admin'
      when member_row.id is not null then 'member'
      else 'guest'
    end,
    member_row.id,
    new.email_confirmed_at is not null
  )
  on conflict (id) do update set
    email = excluded.email,
    display_name = coalesce(profiles.display_name, excluded.display_name),
    handle = coalesce(profiles.handle, excluded.handle),
    role = excluded.role,
    member_id = excluded.member_id,
    email_verified = excluded.email_verified,
    updated_at = now();

  return new;
end;
$$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
after insert or update of email_confirmed_at on auth.users
for each row execute function public.handle_new_auth_user();

create or replace function public.complete_guest_profile(p_display_name text)
returns public.profiles
language plpgsql
security definer
set search_path = public
as $$
declare
  result public.profiles%rowtype;
  clean_name text := btrim(p_display_name);
begin
  if auth.uid() is null then
    raise exception 'authentication required';
  end if;
  if clean_name = '' or char_length(clean_name) > 80 then
    raise exception 'invalid display name';
  end if;

  update public.profiles
  set display_name = clean_name,
      updated_at = now()
  where id = auth.uid()
  returning * into result;

  return result;
end;
$$;

create or replace function public.cast_vote(p_post_id uuid, p_category_key text)
returns table(success boolean, message text, vote_id uuid)
language plpgsql
security definer
set search_path = public, auth
as $$
declare
  current_profile public.profiles%rowtype;
  confirmed_at timestamptz;
  post_category_exists boolean;
  inserted_id uuid;
begin
  if auth.uid() is null then
    return query select false, 'يجب تسجيل الدخول والتصديق على الإيميل أولاً.', null::uuid;
    return;
  end if;

  select * into current_profile
  from public.profiles
  where id = auth.uid();

  select email_confirmed_at into confirmed_at
  from auth.users
  where id = auth.uid();

  if current_profile.id is null or confirmed_at is null then
    return query select false, 'يجب تسجيل الدخول والتصديق على الإيميل أولاً.', null::uuid;
    return;
  end if;

  if not exists (
    select 1
    from public.posts
    where id = p_post_id and approved = true
  ) then
    return query select false, 'المنشور غير متاح للتصويت.', null::uuid;
    return;
  end if;

  select exists (
    select 1
    from public.post_categories
    where post_id = p_post_id
      and category_key = p_category_key
  ) into post_category_exists;

  if not post_category_exists then
    return query select false, 'المنشور غير مرشح لهذه الفئة.', null::uuid;
    return;
  end if;

  begin
    insert into public.votes (user_id, email, category_key, post_id)
    values (auth.uid(), current_profile.email, p_category_key, p_post_id)
    returning id into inserted_id;
  exception when unique_violation then
    return query select false, 'لقد صوّتّ بالفعل في هذه الفئة. صوت واحد فقط لكل فئة.', null::uuid;
    return;
  end;

  return query select true, 'تم تسجيل صوتك بنجاح.', inserted_id;
end;
$$;

create or replace function public.get_vote_stats()
returns jsonb
language plpgsql
stable
security definer
set search_path = public
as $$
begin
  if not public.is_super_admin() then
    raise exception 'super admin access required';
  end if;

  return jsonb_build_object(
    'total_votes', (select count(*) from public.votes),
    'categories', (
      select coalesce(jsonb_agg(
        jsonb_build_object(
          'key', c.key,
          'value', c.value,
          'total', (
            select count(*)
            from public.votes v
            where v.category_key = c.key
          ),
          'posts', (
            select coalesce(jsonb_agg(
              jsonb_build_object(
                'post_id', p.id,
                'title', p.title,
                'name', p.name,
                'votes', (
                  select count(*)
                  from public.votes pv
                  where pv.category_key = c.key
                    and pv.post_id = p.id
                )
              )
              order by (
                select count(*)
                from public.votes pv
                where pv.category_key = c.key
                  and pv.post_id = p.id
              ) desc
            ), '[]'::jsonb)
            from public.posts p
            join public.post_categories pc on pc.post_id = p.id
            where pc.category_key = c.key
              and p.approved = true
          )
        )
        order by c.sort_order
      ), '[]'::jsonb)
      from public.categories c
    )
  );
end;
$$;

create or replace function public.get_my_votes()
returns jsonb
language sql
stable
security definer
set search_path = public
as $$
  select coalesce(jsonb_agg(
    jsonb_build_object(
      'category_key', v.category_key,
      'post_id', v.post_id,
      'created_at', v.created_at
    )
  ), '[]'::jsonb)
  from public.votes v
  where v.user_id = auth.uid();
$$;

create or replace function public.admin_get_members()
returns jsonb
language plpgsql
stable
security definer
set search_path = public
as $$
begin
  if not public.is_super_admin() then
    raise exception 'super admin access required';
  end if;

  return (
    select coalesce(jsonb_agg(
      jsonb_build_object(
        'id', m.id,
        'name', m.name,
        'handle', m.handle,
        'email', m.email,
        'active', m.active,
        'created_at', m.created_at
      )
      order by m.created_at desc
    ), '[]'::jsonb)
    from public.whitelisted_members m
  );
end;
$$;

create or replace function public.admin_add_member(p_name text, p_handle text, p_email text)
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  clean_email text := lower(trim(p_email));
  clean_name text := btrim(p_name);
  result public.whitelisted_members%rowtype;
begin
  if not public.is_super_admin() then
    raise exception 'super admin access required';
  end if;
  if clean_email = '' or position('@' in clean_email) = 0 or clean_name = '' then
    raise exception 'invalid member data';
  end if;

  insert into public.whitelisted_members (name, handle, email)
  values (clean_name, btrim(p_handle), clean_email)
  on conflict (email) do update set
    name = excluded.name,
    handle = excluded.handle,
    active = true
  returning * into result;

  update public.profiles
  set role = 'member',
      display_name = clean_name,
      handle = btrim(p_handle),
      member_id = result.id,
      updated_at = now()
  where lower(email) = clean_email;

  return jsonb_build_object(
    'id', result.id,
    'name', result.name,
    'handle', result.handle,
    'email', result.email,
    'active', result.active
  );
end;
$$;

create or replace function public.admin_remove_member(p_member_id uuid)
returns boolean
language plpgsql
security definer
set search_path = public
as $$
declare
  removed_email text;
begin
  if not public.is_super_admin() then
    raise exception 'super admin access required';
  end if;

  select email into removed_email
  from public.whitelisted_members
  where id = p_member_id;

  if removed_email is null then
    return false;
  end if;

  update public.whitelisted_members
  set active = false
  where id = p_member_id;

  update public.profiles
  set role = 'guest',
      member_id = null,
      updated_at = now()
  where lower(email) = lower(trim(removed_email));

  return true;
end;
$$;

create or replace function public.admin_update_category(
  p_key text,
  p_value text,
  p_en text,
  p_description text,
  p_active boolean
)
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  result public.categories%rowtype;
begin
  if not public.is_super_admin() then
    raise exception 'super admin access required';
  end if;
  if btrim(p_key) = '' or btrim(p_value) = '' then
    raise exception 'invalid category';
  end if;

  update public.categories
  set value = btrim(p_value),
      en = coalesce(p_en, en),
      description = coalesce(p_description, description),
      active = p_active,
      updated_at = now()
  where key = p_key
  returning * into result;

  return jsonb_build_object(
    'key', result.key,
    'value', result.value,
    'en', result.en,
    'description', result.description,
    'active', result.active
  );
end;
$$;

alter table public.app_settings enable row level security;
alter table public.profiles enable row level security;
alter table public.whitelisted_members enable row level security;
alter table public.categories enable row level security;
alter table public.posts enable row level security;
alter table public.post_categories enable row level security;
alter table public.votes enable row level security;

drop policy if exists "profiles own read" on public.profiles;
create policy "profiles own read" on public.profiles
  for select using (id = auth.uid() or public.is_super_admin());

drop policy if exists "profiles own update" on public.profiles;
create policy "profiles own update" on public.profiles
  for update using (id = auth.uid()) with check (id = auth.uid());

drop policy if exists "admin members read" on public.whitelisted_members;
create policy "admin members read" on public.whitelisted_members
  for select using (public.is_super_admin());

drop policy if exists "public categories read" on public.categories;
create policy "public categories read" on public.categories
  for select using (active = true or public.is_super_admin());

drop policy if exists "public approved posts read" on public.posts;
create policy "public approved posts read" on public.posts
  for select using (approved = true or author_id = auth.uid() or public.is_super_admin());

drop policy if exists "members insert posts" on public.posts;
create policy "members insert posts" on public.posts
  for insert with check (
    author_id = auth.uid()
    and exists (
      select 1 from public.profiles
      where id = auth.uid() and email_verified = true
    )
  );

drop policy if exists "public post categories read" on public.post_categories;
create policy "public post categories read" on public.post_categories
  for select using (
    exists (
      select 1 from public.posts
      where posts.id = post_categories.post_id
        and (posts.approved = true or posts.author_id = auth.uid() or public.is_super_admin())
    )
  );

drop policy if exists "members insert post categories" on public.post_categories;
create policy "members insert post categories" on public.post_categories
  for insert with check (
    exists (
      select 1
      from public.posts
      where posts.id = post_categories.post_id
        and posts.author_id = auth.uid()
    )
  );

drop policy if exists "votes nobody can read" on public.votes;
create policy "votes nobody can read" on public.votes
  for select using (false);

drop policy if exists "votes nobody can insert" on public.votes;
create policy "votes nobody can insert" on public.votes
  for insert with check (false);

insert into storage.buckets (id, name, public)
values ('shaghoof-posts', 'shaghoof-posts', true)
on conflict (id) do update set public = true;

drop policy if exists "public post media read" on storage.objects;
create policy "public post media read" on storage.objects
  for select using (bucket_id = 'shaghoof-posts');

drop policy if exists "authenticated post media insert" on storage.objects;
create policy "authenticated post media insert" on storage.objects
  for insert with check (
    bucket_id = 'shaghoof-posts'
    and auth.uid() is not null
    and (storage.foldername(name))[1] = auth.uid()::text
  );

drop policy if exists "authenticated post media delete" on storage.objects;
create policy "authenticated post media delete" on storage.objects
  for delete using (
    bucket_id = 'shaghoof-posts'
    and auth.uid() is not null
    and (storage.foldername(name))[1] = auth.uid()::text
  );

insert into public.profiles (
  id, email, display_name, handle, role, member_id, email_verified
)
select
  u.id,
  lower(trim(u.email)),
  coalesce(w.name, null),
  coalesce(w.handle, null),
  case
    when lower(trim(u.email)) = lower(trim((select value from public.app_settings where key = 'super_admin_email'))) then 'super_admin'
    when w.id is not null then 'member'
    else 'guest'
  end,
  w.id,
  u.email_confirmed_at is not null
from auth.users u
left join public.whitelisted_members w
  on lower(trim(w.email)) = lower(trim(u.email))
 and w.active = true
on conflict (id) do update set
  email = excluded.email,
  display_name = coalesce(public.profiles.display_name, excluded.display_name),
  handle = coalesce(public.profiles.handle, excluded.handle),
  role = excluded.role,
  member_id = excluded.member_id,
  email_verified = excluded.email_verified,
  updated_at = now();

create or replace function public.protect_profile_privileged_columns()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  if not public.is_super_admin() then
    if new.role is distinct from old.role
      or new.member_id is distinct from old.member_id
      or new.email is distinct from old.email
      or new.email_verified is distinct from old.email_verified
    then
      raise exception 'privileged profile fields cannot be changed';
    end if;
  end if;
  return new;
end;
$$;

drop trigger if exists protect_profile_privileged_columns_trigger on public.profiles;
create trigger protect_profile_privileged_columns_trigger
before update on public.profiles
for each row execute function public.protect_profile_privileged_columns();
