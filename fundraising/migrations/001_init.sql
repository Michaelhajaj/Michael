-- Schema for the anonymous home-fundraising platform. All money is stored in agorot (integer), currency ILS.
create extension if not exists pgcrypto;

-- Single-row campaign configuration -------------------------------------------------------------
create table campaign (
  id                   smallint primary key default 1 check (id = 1),
  goal_net_agorot      bigint  not null default 30000000 check (goal_net_agorot > 0),
  headline             text    not null,
  subheadline          text    not null,
  story                text    not null,               -- paragraphs separated by blank lines (rendered as text, never HTML)
  story_is_placeholder boolean not null default true,  -- shows a visible "temporary text" badge while true
  donations_enabled    boolean not null default false, -- master switch; false until payment provider approved
  updated_at           timestamptz not null default now()
);

-- Donations --------------------------------------------------------------------------------------
create table donations (
  id                    uuid primary key default gen_random_uuid(),
  public_ref            text not null unique default encode(gen_random_bytes(16), 'hex'), -- unguessable, used in URLs
  idempotency_key       text not null unique,                                              -- prevents double charge on retries
  amount_agorot         bigint not null check (amount_agorot >= 100),
  currency              char(3) not null default 'ILS' check (currency = 'ILS'),
  status                text not null default 'pending'
                        check (status in ('pending','paid','failed','cancelled','refunded','partially_refunded')),
  provider              text not null,
  provider_ref          text,            -- checkout / low-profile id
  provider_txn_id       text,            -- final transaction id (only for verified payments)
  checkout_url          text,
  fee_agorot            bigint check (fee_agorot >= 0),   -- provider-reported fee, when known
  refunded_agorot       bigint not null default 0,
  donor_name            text,
  show_name             boolean not null default false,
  donor_email           text,
  message               text,
  show_message          boolean not null default false,
  message_status        text not null default 'pending' check (message_status in ('pending','approved','hidden')),
  failure_reason        text,
  is_demo               boolean not null default false,   -- dev seed rows; always excluded in production
  receipt_email_sent_at timestamptz,
  created_at            timestamptz not null default now(),
  paid_at               timestamptz,
  updated_at            timestamptz not null default now(),
  check (refunded_agorot >= 0 and refunded_agorot <= amount_agorot)
);
create unique index donations_provider_txn_uq on donations (provider, provider_txn_id) where provider_txn_id is not null;
create index donations_status_idx on donations (status, created_at desc);
create index donations_paid_at_idx on donations (paid_at) where status in ('paid','partially_refunded');

-- A verified donation can never change amount/currency/paid_at, never go back to unpaid, and cannot be deleted.
create function donations_guard() returns trigger language plpgsql as $$
begin
  if tg_op = 'DELETE' then
    if old.status in ('paid','refunded','partially_refunded') then
      raise exception 'verified donations cannot be deleted';
    end if;
    return old;
  end if;
  if old.status in ('paid','refunded','partially_refunded') then
    if new.amount_agorot <> old.amount_agorot or new.currency <> old.currency
       or new.paid_at is distinct from old.paid_at or new.public_ref <> old.public_ref then
      raise exception 'verified donations are immutable (amount/currency/paid_at)';
    end if;
    if new.status not in ('paid','refunded','partially_refunded') then
      raise exception 'verified donation cannot return to status %', new.status;
    end if;
  end if;
  new.updated_at := now();
  return new;
end $$;
create trigger donations_guard_upd before update on donations for each row execute function donations_guard();
create trigger donations_guard_del before delete on donations for each row execute function donations_guard();

-- Webhook events (idempotency + audit; payload bodies are deliberately NOT stored) -----------------
create table webhook_events (
  id          bigserial primary key,
  provider    text not null,
  event_key   text not null,
  outcome     text,
  received_at timestamptz not null default now(),
  unique (provider, event_key)
);
create table webhook_rejections (   -- bad signatures etc. (no payload stored)
  id bigserial primary key, provider text not null, reason text not null, ip_hash text, received_at timestamptz not null default now()
);

-- Refunds ----------------------------------------------------------------------------------------
create table refunds (
  id                 uuid primary key default gen_random_uuid(),
  donation_id        uuid not null references donations(id),
  amount_agorot      bigint not null check (amount_agorot > 0),
  provider_refund_id text,
  created_by         uuid,
  created_at         timestamptz not null default now()
);

-- Admin users / audit ----------------------------------------------------------------------------
create table admin_users (
  id              uuid primary key default gen_random_uuid(),
  email           text not null unique,
  password_hash   text not null,
  role            text not null check (role in ('viewer','editor','admin','owner')),
  active          boolean not null default true,
  token_version   int not null default 0,     -- bump to revoke all sessions
  failed_attempts int not null default 0,
  locked_until    timestamptz,
  last_login_at   timestamptz,
  created_at      timestamptz not null default now()
);
create table audit_log (
  id         bigserial primary key,
  admin_id   uuid,
  action     text not null,
  details    jsonb not null default '{}',   -- never put secrets / card data / free-text PII here
  created_at timestamptz not null default now()
);

-- Rate limiting (fixed window, keyed by hashed identifiers) --------------------------------------
create table rate_limits (
  key text primary key, window_start timestamptz not null, count int not null
);

-- Contact form -----------------------------------------------------------------------------------
create table contact_messages (
  id         uuid primary key default gen_random_uuid(),
  name       text, email text not null, message text not null,
  handled    boolean not null default false,
  created_at timestamptz not null default now()
);

-- Default campaign row: TEMPORARY placeholder text, no invented facts ---------------------------------
insert into campaign (headline, subheadline, story) values (
  'עוזרים למשפחה צעירה להגיע לבית משלה',
  'חלום של בית מתחיל בצעד קטן של כל אחד מאיתנו.',
  E'[טקסט זמני לעריכה — יש להחליף בסיפור האמיתי של המשפחה דרך אזור הניהול]\n\nזוג צעיר זכה בהזדמנות לרכוש דירה במסגרת תוכנית דיור מוזל. זו הזדמנות נדירה — אבל כדי לממש אותה נדרש הון עצמי שהמשפחה עדיין לא הצליחה להשלים לבדה.\n\n[כאן יופיע הסיפור האישי, בניסוח ובמידת החשיפה שהמשפחה בוחרת. אין לכלול שם משפחה, כתובת, תמונות ילדים או פרטים מזהים אחרים.]\n\nכל תרומה, קטנה כגדולה, מקרבת אותם צעד נוסף אל הבית שלהם. תודה שאתם חלק מהחלום.'
);
