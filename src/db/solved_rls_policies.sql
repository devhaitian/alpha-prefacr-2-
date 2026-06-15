-- ====================================================================
-- SOLUTIONS POUR RESOUDRE L'ERREUR DE SAUVEGARDE SUR SUPABASE (RLS POLICY)
-- ALPHA PREFAC
-- ====================================================================
--
-- L'erreur de sauvegarde (code error 42501 "new row violates row-level security policy")
-- se produit car la Sécurité au niveau des lignes (RLS) est activée sur vos tables
-- mais aucune politique ("policy") n'a été créée pour autoriser l'écriture ou la lecture.
--
-- Vous avez DEUX options simples pour résoudre cela dans votre tableau de bord Supabase.
-- Rendez-vous sur https://supabase.com -> Votre Projet -> SQL Editor -> Nouveau Script,
-- puis copiez-collez l'une des options ci-dessous et cliquez sur "Run".

-- ====================================================================
-- OPTION 1 : DÉSACTIVER RLS POUR LE DÉVELOPPEMENT (Recommandé pour la rapidité)
-- ====================================================================
-- Cela désactive la sécurité de table pour que votre application puisse lire et
-- écrire instantanément sans restrictions.

ALTER TABLE IF EXISTS public.users DISABLE ROW LEVEL SECURITY;
ALTER TABLE IF EXISTS public.students DISABLE ROW LEVEL SECURITY;
ALTER TABLE IF EXISTS public.courses DISABLE ROW LEVEL SECURITY;
ALTER TABLE IF EXISTS public.payments DISABLE ROW LEVEL SECURITY;
ALTER TABLE IF EXISTS public.events DISABLE ROW LEVEL SECURITY;
ALTER TABLE IF EXISTS public.blog_posts DISABLE ROW LEVEL SECURITY;
ALTER TABLE IF EXISTS public.inscriptions DISABLE ROW LEVEL SECURITY;
ALTER TABLE IF EXISTS public.testimonials DISABLE ROW LEVEL SECURITY;


-- ====================================================================
-- OPTION 2 : CRÉER DES POLITIQUES PERMISSIVES (Si vous préférez garder RLS activé)
-- ====================================================================
-- Cela crée des règles permissives permettant l'accès de type CRUD à toutes vos tables.

/*
-- Rétablir s'il y a lieu
ALTER TABLE IF EXISTS public.users ENABLE ROW LEVEL SECURITY;
ALTER TABLE IF EXISTS public.students ENABLE ROW LEVEL SECURITY;
ALTER TABLE IF EXISTS public.courses ENABLE ROW LEVEL SECURITY;
ALTER TABLE IF EXISTS public.payments ENABLE ROW LEVEL SECURITY;
ALTER TABLE IF EXISTS public.events ENABLE ROW LEVEL SECURITY;
ALTER TABLE IF EXISTS public.blog_posts ENABLE ROW LEVEL SECURITY;
ALTER TABLE IF EXISTS public.inscriptions ENABLE ROW LEVEL SECURITY;

-- 1. Table users
DROP POLICY IF EXISTS "Permissive Users Policy" ON public.users;
CREATE POLICY "Permissive Users Policy" ON public.users 
  FOR ALL USING (true) WITH CHECK (true);

-- 2. Table students
DROP POLICY IF EXISTS "Permissive Students Policy" ON public.students;
CREATE POLICY "Permissive Students Policy" ON public.students 
  FOR ALL USING (true) WITH CHECK (true);

-- 3. Table courses
DROP POLICY IF EXISTS "Permissive Courses Policy" ON public.courses;
CREATE POLICY "Permissive Courses Policy" ON public.courses 
  FOR ALL USING (true) WITH CHECK (true);

-- 4. Table payments
DROP POLICY IF EXISTS "Permissive Payments Policy" ON public.payments;
CREATE POLICY "Permissive Payments Policy" ON public.payments 
  FOR ALL USING (true) WITH CHECK (true);

-- 5. Table events
DROP POLICY IF EXISTS "Permissive Events Policy" ON public.events;
CREATE POLICY "Permissive Events Policy" ON public.events 
  FOR ALL USING (true) WITH CHECK (true);

-- 6. Table blog_posts
DROP POLICY IF EXISTS "Permissive Blog Posts Policy" ON public.blog_posts;
CREATE POLICY "Permissive Blog Posts Policy" ON public.blog_posts 
  FOR ALL USING (true) WITH CHECK (true);

-- 7. Table inscriptions (Sécurisée : insertion publique, lecture/Modif Admin uniquement)
DROP POLICY IF EXISTS "Permettre inscription publique" ON public.inscriptions;
CREATE POLICY "Permettre inscription publique" ON public.inscriptions
  FOR INSERT TO anon WITH CHECK (true);

DROP POLICY IF EXISTS "Seul admin peut lire inscriptions" ON public.inscriptions;
CREATE POLICY "Seul admin peut lire inscriptions" ON public.inscriptions
  FOR SELECT TO authenticated USING (
    EXISTS (
      SELECT 1 FROM public.users
      WHERE public.users.id = auth.uid() AND public.users.role = 'admin'
    )
  );

DROP POLICY IF EXISTS "Seul admin peut modifier inscriptions" ON public.inscriptions;
CREATE POLICY "Seul admin peut modifier inscriptions" ON public.inscriptions
  FOR UPDATE TO authenticated USING (
    EXISTS (
      SELECT 1 FROM public.users
      WHERE public.users.id = auth.uid() AND public.users.role = 'admin'
    )
  );

DROP POLICY IF EXISTS "Seul admin peut supprimer inscriptions" ON public.inscriptions;
CREATE POLICY "Seul admin peut supprimer inscriptions" ON public.inscriptions
  FOR DELETE TO authenticated USING (
    EXISTS (
      SELECT 1 FROM public.users
      WHERE public.users.id = auth.uid() AND public.users.role = 'admin'
    )
  );

-- 8. Table testimonials
DROP POLICY IF EXISTS "Permissive Testimonials Policy" ON public.testimonials;
CREATE POLICY "Permissive Testimonials Policy" ON public.testimonials
  FOR ALL USING (true) WITH CHECK (true);
*/
