-- A row is created only for accounts opened after this migration. The welcome
-- function claims it on the first verified session and marks the Resend send.
CREATE TABLE public.account_welcome_emails (
  user_id uuid PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  lease_until timestamptz,
  sent_at timestamptz
);

ALTER TABLE public.account_welcome_emails ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON public.account_welcome_emails FROM PUBLIC, anon, authenticated;
GRANT SELECT, UPDATE ON public.account_welcome_emails TO service_role;

CREATE FUNCTION public.queue_account_welcome_email()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $$
BEGIN
  INSERT INTO public.account_welcome_emails (user_id) VALUES (NEW.id);
  RETURN NEW;
END;
$$;

REVOKE ALL ON FUNCTION public.queue_account_welcome_email() FROM PUBLIC, anon, authenticated;

CREATE TRIGGER on_auth_user_queue_welcome_email
AFTER INSERT ON auth.users
FOR EACH ROW
WHEN (NEW.is_anonymous IS NOT TRUE)
EXECUTE FUNCTION public.queue_account_welcome_email();
