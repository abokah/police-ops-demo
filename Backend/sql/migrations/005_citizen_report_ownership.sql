BEGIN;

ALTER TABLE public.citizen_reports
ADD CONSTRAINT citizen_reports_citizen_account_fkey
FOREIGN KEY (citizen_user_id)
REFERENCES public.citizen_accounts(id)
NOT VALID;

CREATE INDEX citizen_reports_citizen_created_idx
ON public.citizen_reports (citizen_user_id, created_at DESC, id);

COMMIT;