DROP POLICY IF EXISTS "Death logs are publicly viewable for leaderboards" ON public.death_logs;
DROP POLICY IF EXISTS "Profiles are viewable by everyone" ON public.profiles;

DROP POLICY IF EXISTS "Users can view their own death logs" ON public.death_logs;
CREATE POLICY "Users can view their own death logs"
ON public.death_logs
FOR SELECT
TO authenticated
USING (auth.uid() = user_id);

CREATE POLICY "Users can view their own profile"
ON public.profiles
FOR SELECT
TO authenticated
USING (auth.uid() = id);