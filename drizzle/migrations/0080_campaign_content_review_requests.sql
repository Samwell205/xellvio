ALTER TABLE public.review_queue
  ADD COLUMN IF NOT EXISTS kind text NOT NULL DEFAULT 'screening',
  ADD COLUMN IF NOT EXISTS requested_by uuid,
  ADD COLUMN IF NOT EXISTS tenant_note text,
  ADD COLUMN IF NOT EXISTS media_url text;

ALTER TABLE public.review_queue
  ADD CONSTRAINT review_queue_kind_check CHECK (kind IN ('screening', 'appeal'));

CREATE UNIQUE INDEX IF NOT EXISTS review_queue_one_pending_appeal
  ON public.review_queue (campaign_id)
  WHERE kind = 'appeal' AND status = 'pending';

ALTER TABLE public.content_screening_log
  DROP CONSTRAINT IF EXISTS content_screening_log_action_taken_check;
ALTER TABLE public.content_screening_log
  ADD CONSTRAINT content_screening_log_action_taken_check
  CHECK (action_taken IN ('passed', 'held_for_review', 'blocked', 'overturned'));