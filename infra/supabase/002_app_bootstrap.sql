-- Layermint auth + rules bootstrap
-- Run this after 001_init.sql on both existing and new Supabase projects.

BEGIN;

ALTER TABLE IF EXISTS public.rules ALTER COLUMN creator_id DROP NOT NULL;
ALTER TABLE IF EXISTS public.rule_versions ALTER COLUMN creator_id DROP NOT NULL;
ALTER TABLE IF EXISTS public.shared_rules ALTER COLUMN shared_by_id DROP NOT NULL;

CREATE OR REPLACE FUNCTION public.slugify(value TEXT)
RETURNS TEXT
LANGUAGE sql
IMMUTABLE
AS $$
  SELECT trim(BOTH '-' FROM regexp_replace(lower(coalesce(value, '')), '[^a-z0-9]+', '-', 'g'));
$$;

CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  INSERT INTO public.profiles (id, email, display_name, avatar_url)
  VALUES (
    NEW.id,
    coalesce(NEW.email, ''),
    nullif(coalesce(NEW.raw_user_meta_data ->> 'display_name', NEW.raw_user_meta_data ->> 'full_name'), ''),
    nullif(NEW.raw_user_meta_data ->> 'avatar_url', '')
  )
  ON CONFLICT (id) DO UPDATE
  SET
    email = EXCLUDED.email,
    display_name = coalesce(EXCLUDED.display_name, public.profiles.display_name),
    avatar_url = coalesce(EXCLUDED.avatar_url, public.profiles.avatar_url),
    updated_at = now();

  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS on_auth_user_created ON auth.users;
CREATE TRIGGER on_auth_user_created
AFTER INSERT ON auth.users
FOR EACH ROW EXECUTE FUNCTION public.handle_new_user();

INSERT INTO public.profiles (id, email, display_name, avatar_url)
SELECT
  users.id,
  coalesce(users.email, ''),
  nullif(coalesce(users.raw_user_meta_data ->> 'display_name', users.raw_user_meta_data ->> 'full_name'), ''),
  nullif(users.raw_user_meta_data ->> 'avatar_url', '')
FROM auth.users AS users
ON CONFLICT (id) DO UPDATE
SET
  email = EXCLUDED.email,
  display_name = coalesce(EXCLUDED.display_name, public.profiles.display_name),
  avatar_url = coalesce(EXCLUDED.avatar_url, public.profiles.avatar_url),
  updated_at = now();

CREATE OR REPLACE FUNCTION public.set_rule_defaults()
RETURNS TRIGGER
LANGUAGE plpgsql
AS $$
DECLARE
  next_slug TEXT;
BEGIN
  IF coalesce(btrim(NEW.slug), '') = '' THEN
    next_slug := public.slugify(coalesce(NEW.name, 'rule'));
  ELSE
    next_slug := public.slugify(NEW.slug);
  END IF;

  IF coalesce(next_slug, '') = '' THEN
    next_slug := 'rule-' || substr(replace(gen_random_uuid()::text, '-', ''), 1, 8);
  END IF;

  NEW.slug := next_slug;

  IF NEW.creator_id IS NULL THEN
    NEW.creator_id := auth.uid();
  END IF;

  IF coalesce(btrim(NEW.status), '') = '' THEN
    NEW.status := 'draft';
  END IF;

  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS rules_set_defaults ON public.rules;
CREATE TRIGGER rules_set_defaults
BEFORE INSERT OR UPDATE ON public.rules
FOR EACH ROW EXECUTE FUNCTION public.set_rule_defaults();

UPDATE public.rules
SET
  slug = CASE
    WHEN coalesce(public.slugify(coalesce(slug, name)), '') <> '' THEN public.slugify(coalesce(slug, name))
    ELSE 'rule-' || substr(replace(gen_random_uuid()::text, '-', ''), 1, 8)
  END,
  creator_id = coalesce(
    creator_id,
    (
      SELECT organizations.owner_id
      FROM public.organizations
      WHERE organizations.id = public.rules.organization_id
    )
  )
WHERE coalesce(slug, '') = '' OR creator_id IS NULL;

CREATE OR REPLACE FUNCTION public.is_org_owner(target_organization_id UUID)
RETURNS BOOLEAN
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT EXISTS (
    SELECT 1
    FROM public.organizations
    WHERE id = target_organization_id
      AND owner_id = auth.uid()
  );
$$;

CREATE OR REPLACE FUNCTION public.is_org_member(target_organization_id UUID)
RETURNS BOOLEAN
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT EXISTS (
    SELECT 1
    FROM public.organization_members
    WHERE organization_id = target_organization_id
      AND profile_id = auth.uid()
  );
$$;

CREATE OR REPLACE FUNCTION public.can_access_rule(target_rule_id UUID)
RETURNS BOOLEAN
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT EXISTS (
    SELECT 1
    FROM public.rules
    WHERE id = target_rule_id
      AND (
        creator_id = auth.uid()
        OR (
          organization_id IS NOT NULL
          AND (public.is_org_owner(organization_id) OR public.is_org_member(organization_id))
        )
      )
  );
$$;

CREATE OR REPLACE FUNCTION public.can_manage_rule(target_rule_id UUID)
RETURNS BOOLEAN
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT EXISTS (
    SELECT 1
    FROM public.rules
    WHERE id = target_rule_id
      AND (
        creator_id = auth.uid()
        OR (
          organization_id IS NOT NULL
          AND public.is_org_owner(organization_id)
        )
      )
  );
$$;

ALTER TABLE public.profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.organizations ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.organization_members ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.rules ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.rule_versions ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.shared_rules ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.api_keys ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.rate_limits ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.audit_log ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS profiles_update ON public.profiles;
DROP POLICY IF EXISTS profiles_select_self ON public.profiles;
DROP POLICY IF EXISTS profiles_insert_self ON public.profiles;
DROP POLICY IF EXISTS profiles_update_self ON public.profiles;

CREATE POLICY profiles_select_self
ON public.profiles
FOR SELECT
USING (auth.uid() = id);

CREATE POLICY profiles_insert_self
ON public.profiles
FOR INSERT
WITH CHECK (auth.uid() = id);

CREATE POLICY profiles_update_self
ON public.profiles
FOR UPDATE
USING (auth.uid() = id)
WITH CHECK (auth.uid() = id);

DROP POLICY IF EXISTS organizations_select_accessible ON public.organizations;
DROP POLICY IF EXISTS organizations_insert_owner ON public.organizations;
DROP POLICY IF EXISTS organizations_update_owner ON public.organizations;
DROP POLICY IF EXISTS organizations_delete_owner ON public.organizations;

CREATE POLICY organizations_select_accessible
ON public.organizations
FOR SELECT
USING (owner_id = auth.uid() OR public.is_org_member(id));

CREATE POLICY organizations_insert_owner
ON public.organizations
FOR INSERT
WITH CHECK (owner_id = auth.uid());

CREATE POLICY organizations_update_owner
ON public.organizations
FOR UPDATE
USING (owner_id = auth.uid())
WITH CHECK (owner_id = auth.uid());

CREATE POLICY organizations_delete_owner
ON public.organizations
FOR DELETE
USING (owner_id = auth.uid());

DROP POLICY IF EXISTS organization_members_select_accessible ON public.organization_members;
DROP POLICY IF EXISTS organization_members_insert_owner ON public.organization_members;
DROP POLICY IF EXISTS organization_members_update_owner ON public.organization_members;
DROP POLICY IF EXISTS organization_members_delete_owner ON public.organization_members;

CREATE POLICY organization_members_select_accessible
ON public.organization_members
FOR SELECT
USING (
  profile_id = auth.uid()
  OR public.is_org_owner(organization_id)
  OR public.is_org_member(organization_id)
);

CREATE POLICY organization_members_insert_owner
ON public.organization_members
FOR INSERT
WITH CHECK (public.is_org_owner(organization_id));

CREATE POLICY organization_members_update_owner
ON public.organization_members
FOR UPDATE
USING (public.is_org_owner(organization_id))
WITH CHECK (public.is_org_owner(organization_id));

CREATE POLICY organization_members_delete_owner
ON public.organization_members
FOR DELETE
USING (public.is_org_owner(organization_id));

DROP POLICY IF EXISTS rules_select_accessible ON public.rules;
DROP POLICY IF EXISTS rules_insert_owned ON public.rules;
DROP POLICY IF EXISTS rules_update_managed ON public.rules;
DROP POLICY IF EXISTS rules_delete_managed ON public.rules;

CREATE POLICY rules_select_accessible
ON public.rules
FOR SELECT
USING (
  creator_id = auth.uid()
  OR (
    organization_id IS NOT NULL
    AND (public.is_org_owner(organization_id) OR public.is_org_member(organization_id))
  )
);

CREATE POLICY rules_insert_owned
ON public.rules
FOR INSERT
WITH CHECK (
  auth.uid() IS NOT NULL
  AND coalesce(creator_id, auth.uid()) = auth.uid()
  AND (
    organization_id IS NULL
    OR public.is_org_owner(organization_id)
    OR public.is_org_member(organization_id)
  )
);

CREATE POLICY rules_update_managed
ON public.rules
FOR UPDATE
USING (
  creator_id = auth.uid()
  OR (
    organization_id IS NOT NULL
    AND public.is_org_owner(organization_id)
  )
)
WITH CHECK (
  creator_id = auth.uid()
  OR (
    organization_id IS NOT NULL
    AND public.is_org_owner(organization_id)
  )
);

CREATE POLICY rules_delete_managed
ON public.rules
FOR DELETE
USING (
  creator_id = auth.uid()
  OR (
    organization_id IS NOT NULL
    AND public.is_org_owner(organization_id)
  )
);

DROP POLICY IF EXISTS rule_versions_select_accessible ON public.rule_versions;
DROP POLICY IF EXISTS rule_versions_insert_managed ON public.rule_versions;
DROP POLICY IF EXISTS rule_versions_update_managed ON public.rule_versions;
DROP POLICY IF EXISTS rule_versions_delete_managed ON public.rule_versions;

CREATE POLICY rule_versions_select_accessible
ON public.rule_versions
FOR SELECT
USING (public.can_access_rule(rule_id));

CREATE POLICY rule_versions_insert_managed
ON public.rule_versions
FOR INSERT
WITH CHECK (
  auth.uid() IS NOT NULL
  AND public.can_manage_rule(rule_id)
  AND coalesce(creator_id, auth.uid()) = auth.uid()
);

CREATE POLICY rule_versions_update_managed
ON public.rule_versions
FOR UPDATE
USING (public.can_manage_rule(rule_id))
WITH CHECK (public.can_manage_rule(rule_id));

CREATE POLICY rule_versions_delete_managed
ON public.rule_versions
FOR DELETE
USING (public.can_manage_rule(rule_id));

DROP POLICY IF EXISTS shared_rules_select_accessible ON public.shared_rules;
DROP POLICY IF EXISTS shared_rules_insert_managed ON public.shared_rules;
DROP POLICY IF EXISTS shared_rules_update_managed ON public.shared_rules;
DROP POLICY IF EXISTS shared_rules_delete_managed ON public.shared_rules;

CREATE POLICY shared_rules_select_accessible
ON public.shared_rules
FOR SELECT
USING (
  visibility = 'public'
  OR shared_by_id = auth.uid()
  OR (
    organization_id IS NOT NULL
    AND (public.is_org_owner(organization_id) OR public.is_org_member(organization_id))
  )
);

CREATE POLICY shared_rules_insert_managed
ON public.shared_rules
FOR INSERT
WITH CHECK (
  auth.uid() IS NOT NULL
  AND public.can_manage_rule(rule_id)
  AND coalesce(shared_by_id, auth.uid()) = auth.uid()
);

CREATE POLICY shared_rules_update_managed
ON public.shared_rules
FOR UPDATE
USING (shared_by_id = auth.uid() OR public.can_manage_rule(rule_id))
WITH CHECK (shared_by_id = auth.uid() OR public.can_manage_rule(rule_id));

CREATE POLICY shared_rules_delete_managed
ON public.shared_rules
FOR DELETE
USING (shared_by_id = auth.uid() OR public.can_manage_rule(rule_id));

DROP POLICY IF EXISTS api_keys_select_owned ON public.api_keys;
DROP POLICY IF EXISTS api_keys_insert_owned ON public.api_keys;
DROP POLICY IF EXISTS api_keys_update_owned ON public.api_keys;
DROP POLICY IF EXISTS api_keys_delete_owned ON public.api_keys;

CREATE POLICY api_keys_select_owned
ON public.api_keys
FOR SELECT
USING (
  profile_id = auth.uid()
  OR (
    organization_id IS NOT NULL
    AND public.is_org_owner(organization_id)
  )
);

CREATE POLICY api_keys_insert_owned
ON public.api_keys
FOR INSERT
WITH CHECK (
  profile_id = auth.uid()
  OR (
    organization_id IS NOT NULL
    AND public.is_org_owner(organization_id)
  )
);

CREATE POLICY api_keys_update_owned
ON public.api_keys
FOR UPDATE
USING (
  profile_id = auth.uid()
  OR (
    organization_id IS NOT NULL
    AND public.is_org_owner(organization_id)
  )
)
WITH CHECK (
  profile_id = auth.uid()
  OR (
    organization_id IS NOT NULL
    AND public.is_org_owner(organization_id)
  )
);

CREATE POLICY api_keys_delete_owned
ON public.api_keys
FOR DELETE
USING (
  profile_id = auth.uid()
  OR (
    organization_id IS NOT NULL
    AND public.is_org_owner(organization_id)
  )
);

DROP POLICY IF EXISTS rate_limits_select_owned ON public.rate_limits;

CREATE POLICY rate_limits_select_owned
ON public.rate_limits
FOR SELECT
USING (
  EXISTS (
    SELECT 1
    FROM public.api_keys
    WHERE public.api_keys.id = rate_limits.api_key_id
      AND (
        public.api_keys.profile_id = auth.uid()
        OR (
          public.api_keys.organization_id IS NOT NULL
          AND public.is_org_owner(public.api_keys.organization_id)
        )
      )
  )
);

DROP POLICY IF EXISTS audit_log_select_own ON public.audit_log;

CREATE POLICY audit_log_select_own
ON public.audit_log
FOR SELECT
USING (profile_id = auth.uid());

DROP TRIGGER IF EXISTS rule_versions_update_timestamp ON public.rule_versions;
CREATE TRIGGER rule_versions_update_timestamp
BEFORE UPDATE ON public.rule_versions
FOR EACH ROW EXECUTE FUNCTION public.update_timestamp();

DROP TRIGGER IF EXISTS shared_rules_update_timestamp ON public.shared_rules;
CREATE TRIGGER shared_rules_update_timestamp
BEFORE UPDATE ON public.shared_rules
FOR EACH ROW EXECUTE FUNCTION public.update_timestamp();

COMMIT;

