-- ==========================================
-- IRONQUEST: PROMOTE USERS TO ADMIN ROLES
-- ==========================================
-- Directions: 
-- 1. Go to your Supabase Dashboard
-- 2. Open the SQL Editor (left sidebar)
-- 3. Paste this code and replace the usernames with the actual usernames in your system
-- 4. Click RUN

-- Promote a specific user to 'admin'
UPDATE public.profiles 
SET 
  role = 'admin',
  updated_at = NOW()
WHERE username = 'your_admin_username_here';

-- Promote a specific user to 'superadmin'
UPDATE public.profiles 
SET 
  role = 'superadmin',
  updated_at = NOW()
WHERE username = 'your_superadmin_username_here';

-- Note: If you want to use emails instead of usernames, use:
-- WHERE id = (SELECT id FROM auth.users WHERE email = 'admin@example.com');
