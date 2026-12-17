BEGIN;

CREATE TABLE public.citizen_citation_access (
  citizen_id UUID NOT NULL REFERENCES public.citizen_accounts(id),
  citation_id UUID NOT NULL REFERENCES public.citations(id),
  approved_by_officer_id UUID NOT NULL REFERENCES public.officers(id),
  approval_reason TEXT NOT NULL,
  active BOOLEAN NOT NULL DEFAULT TRUE,
  approved_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  PRIMARY KEY (citizen_id, citation_id),
  CONSTRAINT citation_access_reason_required
    CHECK (length(trim(approval_reason)) >= 5)
);

ALTER TABLE public.payment_transactions
ADD COLUMN submission_id UUID,
ADD COLUMN is_simulated BOOLEAN;

ALTER TABLE public.payment_transactions
ADD CONSTRAINT payment_transactions_citizen_account_fkey
FOREIGN KEY (citizen_user_id)
REFERENCES public.citizen_accounts(id)
NOT VALID;

CREATE UNIQUE INDEX payment_citizen_submission_unique
ON public.payment_transactions (citizen_user_id, submission_id);

CREATE INDEX payment_citizen_created_idx
ON public.payment_transactions (citizen_user_id, created_at DESC, id);

COMMIT;