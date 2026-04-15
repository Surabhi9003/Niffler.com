-- DeepPath Productivity System Database Schema

-- Users profile extension
CREATE TABLE IF NOT EXISTS public.profiles (
  id UUID PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  display_name TEXT,
  coin_balance INTEGER DEFAULT 0,
  gamification_enabled BOOLEAN DEFAULT true,
  celebrations_enabled BOOLEAN DEFAULT true,
  created_at TIMESTAMPTZ DEFAULT now(),
  updated_at TIMESTAMPTZ DEFAULT now()
);

ALTER TABLE public.profiles ENABLE ROW LEVEL SECURITY;

CREATE POLICY "profiles_select_own" ON public.profiles FOR SELECT USING (auth.uid() = id);
CREATE POLICY "profiles_insert_own" ON public.profiles FOR INSERT WITH CHECK (auth.uid() = id);
CREATE POLICY "profiles_update_own" ON public.profiles FOR UPDATE USING (auth.uid() = id);
CREATE POLICY "profiles_delete_own" ON public.profiles FOR DELETE USING (auth.uid() = id);

-- Create profile trigger for new users
CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  INSERT INTO public.profiles (id, display_name)
  VALUES (
    new.id,
    COALESCE(new.raw_user_meta_data ->> 'display_name', split_part(new.email, '@', 1))
  )
  ON CONFLICT (id) DO NOTHING;
  RETURN new;
END;
$$;

DROP TRIGGER IF EXISTS on_auth_user_created ON auth.users;

CREATE TRIGGER on_auth_user_created
  AFTER INSERT ON auth.users
  FOR EACH ROW
  EXECUTE FUNCTION public.handle_new_user();

-- Daily records table
CREATE TABLE IF NOT EXISTS public.daily_records (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  date DATE NOT NULL,
  tasks JSONB DEFAULT '[]'::jsonb,
  folder_id UUID,
  created_at TIMESTAMPTZ DEFAULT now(),
  updated_at TIMESTAMPTZ DEFAULT now(),
  UNIQUE(user_id, date)
);

ALTER TABLE public.daily_records ENABLE ROW LEVEL SECURITY;

CREATE POLICY "daily_records_select_own" ON public.daily_records FOR SELECT USING (auth.uid() = user_id);
CREATE POLICY "daily_records_insert_own" ON public.daily_records FOR INSERT WITH CHECK (auth.uid() = user_id);
CREATE POLICY "daily_records_update_own" ON public.daily_records FOR UPDATE USING (auth.uid() = user_id);
CREATE POLICY "daily_records_delete_own" ON public.daily_records FOR DELETE USING (auth.uid() = user_id);

-- Ongoing tasks table
CREATE TABLE IF NOT EXISTS public.ongoing_tasks (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  title TEXT NOT NULL,
  description TEXT,
  target_value NUMERIC NOT NULL DEFAULT 0,
  current_value NUMERIC NOT NULL DEFAULT 0,
  unit TEXT DEFAULT 'tasks',
  start_date DATE NOT NULL,
  end_date DATE,
  completed BOOLEAN DEFAULT false,
  folder_id UUID,
  created_at TIMESTAMPTZ DEFAULT now(),
  updated_at TIMESTAMPTZ DEFAULT now()
);

ALTER TABLE public.ongoing_tasks ENABLE ROW LEVEL SECURITY;

CREATE POLICY "ongoing_tasks_select_own" ON public.ongoing_tasks FOR SELECT USING (auth.uid() = user_id);
CREATE POLICY "ongoing_tasks_insert_own" ON public.ongoing_tasks FOR INSERT WITH CHECK (auth.uid() = user_id);
CREATE POLICY "ongoing_tasks_update_own" ON public.ongoing_tasks FOR UPDATE USING (auth.uid() = user_id);
CREATE POLICY "ongoing_tasks_delete_own" ON public.ongoing_tasks FOR DELETE USING (auth.uid() = user_id);

-- Folders table
CREATE TABLE IF NOT EXISTS public.folders (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  name TEXT NOT NULL,
  color TEXT DEFAULT '#22c55e',
  parent_id UUID REFERENCES public.folders(id) ON DELETE SET NULL,
  type TEXT NOT NULL CHECK (type IN ('daily', 'ongoing', 'mixed')),
  created_at TIMESTAMPTZ DEFAULT now(),
  updated_at TIMESTAMPTZ DEFAULT now()
);

ALTER TABLE public.folders ENABLE ROW LEVEL SECURITY;

CREATE POLICY "folders_select_own" ON public.folders FOR SELECT USING (auth.uid() = user_id);
CREATE POLICY "folders_insert_own" ON public.folders FOR INSERT WITH CHECK (auth.uid() = user_id);
CREATE POLICY "folders_update_own" ON public.folders FOR UPDATE USING (auth.uid() = user_id);
CREATE POLICY "folders_delete_own" ON public.folders FOR DELETE USING (auth.uid() = user_id);

-- Active timers table (for persistence across sessions)
CREATE TABLE IF NOT EXISTS public.active_timers (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  task_id TEXT NOT NULL,
  daily_record_id UUID REFERENCES public.daily_records(id) ON DELETE CASCADE,
  duration_minutes INTEGER NOT NULL,
  started_at TIMESTAMPTZ NOT NULL,
  expired BOOLEAN DEFAULT false,
  created_at TIMESTAMPTZ DEFAULT now()
);

ALTER TABLE public.active_timers ENABLE ROW LEVEL SECURITY;

CREATE POLICY "active_timers_select_own" ON public.active_timers FOR SELECT USING (auth.uid() = user_id);
CREATE POLICY "active_timers_insert_own" ON public.active_timers FOR INSERT WITH CHECK (auth.uid() = user_id);
CREATE POLICY "active_timers_update_own" ON public.active_timers FOR UPDATE USING (auth.uid() = user_id);
CREATE POLICY "active_timers_delete_own" ON public.active_timers FOR DELETE USING (auth.uid() = user_id);

-- Sharing settings table
CREATE TABLE IF NOT EXISTS public.share_settings (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  share_mode TEXT NOT NULL CHECK (share_mode IN ('private', 'specific', 'public')),
  public_link_id TEXT UNIQUE,
  allowed_emails TEXT[] DEFAULT '{}',
  show_tasks BOOLEAN DEFAULT true,
  show_progress BOOLEAN DEFAULT true,
  show_completion BOOLEAN DEFAULT true,
  created_at TIMESTAMPTZ DEFAULT now(),
  updated_at TIMESTAMPTZ DEFAULT now(),
  UNIQUE(user_id)
);

ALTER TABLE public.share_settings ENABLE ROW LEVEL SECURITY;

CREATE POLICY "share_settings_select_own" ON public.share_settings FOR SELECT USING (auth.uid() = user_id);
CREATE POLICY "share_settings_insert_own" ON public.share_settings FOR INSERT WITH CHECK (auth.uid() = user_id);
CREATE POLICY "share_settings_update_own" ON public.share_settings FOR UPDATE USING (auth.uid() = user_id);
CREATE POLICY "share_settings_delete_own" ON public.share_settings FOR DELETE USING (auth.uid() = user_id);

-- Public share view policy (for viewing shared profiles)
CREATE POLICY "share_settings_select_public" ON public.share_settings 
  FOR SELECT USING (share_mode = 'public' AND public_link_id IS NOT NULL);

-- Add foreign key constraints for folder_id
ALTER TABLE public.daily_records 
  ADD CONSTRAINT daily_records_folder_fk 
  FOREIGN KEY (folder_id) REFERENCES public.folders(id) ON DELETE SET NULL;

ALTER TABLE public.ongoing_tasks 
  ADD CONSTRAINT ongoing_tasks_folder_fk 
  FOREIGN KEY (folder_id) REFERENCES public.folders(id) ON DELETE SET NULL;

-- Create indexes for better performance
CREATE INDEX IF NOT EXISTS idx_daily_records_user_date ON public.daily_records(user_id, date);
CREATE INDEX IF NOT EXISTS idx_ongoing_tasks_user ON public.ongoing_tasks(user_id);
CREATE INDEX IF NOT EXISTS idx_folders_user ON public.folders(user_id);
CREATE INDEX IF NOT EXISTS idx_active_timers_user ON public.active_timers(user_id);
CREATE INDEX IF NOT EXISTS idx_share_settings_public_link ON public.share_settings(public_link_id);
