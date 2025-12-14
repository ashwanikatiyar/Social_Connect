-- 1. CLEANUP 
-- drop table if exists notifications cascade;
-- drop table if exists comments cascade;
-- drop table if exists likes cascade;
-- drop table if exists follows cascade;
-- drop table if exists posts cascade;
-- drop table if exists profiles cascade;

-- =============================================================================
-- 2. TABLES
-- =============================================================================

-- PROFILES
create table if not exists profiles (
  id uuid references auth.users on delete cascade not null primary key,
  updated_at timestamp with time zone,
  username text unique,
  full_name text,
  avatar_url text,
  website text,
  bio text,
  location text,
  role text default 'user' check (role in ('user', 'admin')),
  constraint username_length check (char_length(username) >= 3)
);

-- POSTS
create table if not exists posts (
  id uuid default gen_random_uuid() primary key,
  created_at timestamp with time zone default timezone('utc'::text, now()) not null,
  updated_at timestamp with time zone default timezone('utc'::text, now()) not null,
  author_id uuid references profiles(id) on delete cascade not null,
  content text not null check (char_length(content) <= 280),
  image_url text,
  category text default 'general' check (category in ('general', 'announcement', 'question')),
  is_active boolean default true,
  like_count bigint default 0,
  comment_count bigint default 0
);

-- FOLLOWS
create table if not exists follows (
  follower_id uuid references profiles(id) on delete cascade not null,
  following_id uuid references profiles(id) on delete cascade not null,
  created_at timestamp with time zone default timezone('utc'::text, now()) not null,
  primary key (follower_id, following_id)
);

-- LIKES
create table if not exists likes (
  user_id uuid references profiles(id) on delete cascade not null,
  post_id uuid references posts(id) on delete cascade not null,
  created_at timestamp with time zone default timezone('utc'::text, now()) not null,
  primary key (user_id, post_id)
);

-- COMMENTS
create table if not exists comments (
  id uuid default gen_random_uuid() primary key,
  created_at timestamp with time zone default timezone('utc'::text, now()) not null,
  user_id uuid references profiles(id) on delete cascade not null,
  post_id uuid references posts(id) on delete cascade not null,
  content text not null
);

-- NOTIFICATIONS
create table if not exists notifications (
  id uuid default gen_random_uuid() primary key,
  user_id uuid references profiles(id) on delete cascade not null, -- Recipient
  actor_id uuid references profiles(id) on delete cascade not null, -- Sender
  type text check (type in ('follow', 'like', 'comment')) not null,
  resource_id uuid, -- Optional link to post
  is_read boolean default false,
  created_at timestamp with time zone default timezone('utc'::text, now()) not null
);

-- =============================================================================
-- 3. ROW LEVEL SECURITY (RLS)
-- =============================================================================

-- Enable RLS on all tables
alter table profiles enable row level security;
alter table posts enable row level security;
alter table follows enable row level security;
alter table likes enable row level security;
alter table comments enable row level security;
alter table notifications enable row level security;

-- PROFILES POLICIES
create policy "Public profiles are viewable by everyone." on profiles
  for select using (true);

create policy "Users can insert their own profile." on profiles
  for insert with check (auth.uid() = id);

create policy "Users can update own profile." on profiles
  for update using (auth.uid() = id);

create policy "Admins can update any profile." on profiles
  for update using (
    exists (select 1 from profiles where id = auth.uid() and role = 'admin')
  );

-- POSTS POLICIES
create policy "Posts are viewable by everyone." on posts
  for select using (true);

create policy "Users can create posts." on posts
  for insert with check (auth.uid() = author_id);

create policy "Users can update own posts." on posts
  for update using (auth.uid() = author_id);

create policy "Users can delete own posts." on posts
  for delete using (auth.uid() = author_id);

create policy "Admins can delete any post." on posts
  for delete using (
    exists (select 1 from profiles where id = auth.uid() and role = 'admin')
  );

-- FOLLOWS POLICIES
create policy "Follows are viewable by everyone." on follows
  for select using (true);

create policy "Users can follow others." on follows
  for insert with check (auth.uid() = follower_id);

create policy "Users can unfollow." on follows
  for delete using (auth.uid() = follower_id);

-- LIKES POLICIES
create policy "Likes are viewable by everyone." on likes
  for select using (true);

create policy "Users can like posts." on likes
  for insert with check (auth.uid() = user_id);

create policy "Users can unlike posts." on likes
  for delete using (auth.uid() = user_id);

-- COMMENTS POLICIES
create policy "Comments are viewable by everyone." on comments
  for select using (true);

create policy "Users can create comments." on comments
  for insert with check (auth.uid() = user_id);

create policy "Users can delete own comments." on comments
  for delete using (auth.uid() = user_id);

create policy "Admins can delete any comment." on comments
  for delete using (
    exists (select 1 from profiles where id = auth.uid() and role = 'admin')
  );

-- NOTIFICATIONS POLICIES
create policy "Users can view their own notifications"
  on notifications for select
  using ( auth.uid() = user_id );

create policy "Users can update their own notifications (mark as read)"
  on notifications for update
  using ( auth.uid() = user_id );

create policy "Anyone can insert notifications"
  on notifications for insert
  with check ( auth.role() = 'authenticated' );

-- =============================================================================
-- 4. FUNCTIONS & TRIGGERS
-- =============================================================================

-- Handle New User Signup (Auto-create Profile)
create or replace function public.handle_new_user()
returns trigger as $$
begin
  insert into public.profiles (id, full_name, avatar_url, username)
  values (
    new.id, 
    new.raw_user_meta_data->>'full_name', 
    new.raw_user_meta_data->>'avatar_url', 
    new.raw_user_meta_data->>'username'
  );
  return new;
end;
$$ language plpgsql security definer;

-- Trigger for New User
drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
  after insert on auth.users
  for each row execute procedure public.handle_new_user();

-- Atomic Counters (Likes/Comments)
create or replace function increment_like_count(post_id uuid)
returns void as $$
begin
  update posts set like_count = like_count + 1 where id = post_id;
end;
$$ language plpgsql security definer;

create or replace function decrement_like_count(post_id uuid)
returns void as $$
begin
  update posts set like_count = like_count - 1 where id = post_id;
end;
$$ language plpgsql security definer;

create or replace function increment_comment_count(post_id uuid)
returns void as $$
begin
  update posts set comment_count = comment_count + 1 where id = post_id;
end;
$$ language plpgsql security definer;

create or replace function decrement_comment_count(post_id uuid)
returns void as $$
begin
  update posts set comment_count = comment_count - 1 where id = post_id;
end;
$$ language plpgsql security definer;

-- =============================================================================
-- 5. STORAGE BUCKETS & POLICIES
-- =============================================================================

-- Create Buckets (if not exist)
insert into storage.buckets (id, name, public)
values ('avatars', 'avatars', true)
on conflict (id) do update set public = true;

insert into storage.buckets (id, name, public)
values ('post_images', 'post_images', true)
on conflict (id) do update set public = true;

-- Drop old policies to avoid conflicts
drop policy if exists "Public Access to Post Images" on storage.objects;
drop policy if exists "Authenticated Users can Upload Post Images" on storage.objects;
drop policy if exists "Users can Update/Delete their own Post Images" on storage.objects;
drop policy if exists "Public Access to Avatars" on storage.objects;
drop policy if exists "Authenticated Users can Upload Avatars" on storage.objects;
drop policy if exists "Users can Update/Delete their own Avatars" on storage.objects;

-- Post Images Policies
create policy "Public Access to Post Images"
  on storage.objects for select
  using ( bucket_id = 'post_images' );

create policy "Authenticated Users can Upload Post Images"
  on storage.objects for insert
  with check ( bucket_id = 'post_images' and auth.role() = 'authenticated' );

create policy "Users can Update/Delete their own Post Images"
  on storage.objects for all
  using ( bucket_id = 'post_images' and auth.uid()::text = (storage.foldername(name))[1] );

-- Avatars Policies
create policy "Public Access to Avatars"
  on storage.objects for select
  using ( bucket_id = 'avatars' );

create policy "Authenticated Users can Upload Avatars"
  on storage.objects for insert
  with check ( bucket_id = 'avatars' and auth.role() = 'authenticated' );

create policy "Users can Update/Delete their own Avatars"
  on storage.objects for all
  using ( bucket_id = 'avatars' and auth.uid()::text = (storage.foldername(name))[1] );

-- =============================================================================
-- 6. REALTIME SETUP
-- =============================================================================

-- Enable Realtime for Notifications
alter publication supabase_realtime add table notifications;

-- Grant permissions
grant all on notifications to authenticated;
grant all on notifications to service_role;

-- =============================================================================
-- SETUP COMPLETE
-- =============================================================================

