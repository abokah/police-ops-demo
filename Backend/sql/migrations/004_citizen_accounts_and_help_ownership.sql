BEGIN;

CREATE TABLE public.citizen_accounts (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  email TEXT NOT NULL,
  password_hash TEXT NOT NULL,
  display_name TEXT NOT NULL,
  active BOOLEAN NOT NULL DEFAULT TRUE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  CONSTRAINT citizen_accounts_email_normalized
    CHECK (email = lower(trim(email)))
);

CREATE UNIQUE INDEX citizen_accounts_email_unique
ON public.citizen_accounts (email);

-- Existing NULL ownership values remain NULL.
-- NOT VALID preserves any older unmatched non-NULL IDs
-- for later reconciliation while enforcing new writes.
ALTER TABLE public.help_requests
ADD CONSTRAINT help_requests_citizen_account_fkey
FOREIGN KEY (citizen_user_id)
REFERENCES public.citizen_accounts(id)
NOT VALID;

CREATE INDEX help_requests_citizen_created_idx
ON public.help_requests (citizen_user_id, created_at DESC, id);

COMMIT;