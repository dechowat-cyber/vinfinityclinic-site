// Postgres schema. Idempotent: safe to run on every cold start.
// Mirrors the Airtable tables in "Functional UX Flow v0.1" (Clients, Leads, Touchpoints,
// Consents, Appointments) plus Staff and Settings for this app.
export const SCHEMA = `
create table if not exists clients (
  id bigserial primary key,
  line_user_id text unique,
  display_name text,
  picture_url text,
  name text,
  phone text,
  branch text not null default 'UDN',
  language text not null default 'th',
  source text,
  followed boolean not null default true,
  created_at timestamptz not null default now()
);

create table if not exists leads (
  id bigserial primary key,
  client_id bigint not null references clients(id),
  source text,
  interest text,
  branch text not null default 'UDN',
  status text not null default 'New',
  lost_reason text,
  owner_staff_id bigint,
  first_inbound_at timestamptz,
  last_inbound_at timestamptz,
  replied_at timestamptz,
  created_at timestamptz not null default now()
);
create unique index if not exists leads_one_open_per_client on leads(client_id) where status not in ('Lost','Consult-Booked');

create table if not exists touchpoints (
  id bigserial primary key,
  client_id bigint references clients(id),
  channel text not null default 'line',
  direction text not null,
  kind text not null,
  body text,
  created_at timestamptz not null default now()
);
create index if not exists touchpoints_client on touchpoints(client_id, created_at desc);

create table if not exists consents (
  id bigserial primary key,
  client_id bigint not null references clients(id),
  type text not null,
  version text not null,
  granted boolean not null,
  channel text not null default 'line',
  created_at timestamptz not null default now()
);

create table if not exists appointments (
  id bigserial primary key,
  client_id bigint not null references clients(id),
  branch text not null default 'UDN',
  doctor text not null,
  kind text not null default 'consult',
  start_at timestamptz not null,
  end_at timestamptz not null,
  status text not null default 'booked',
  source text,
  note text,
  confirmed_at timestamptz,
  arrived_at timestamptz,
  reminder_sent_at timestamptz,
  created_by text not null default 'client',
  created_at timestamptz not null default now()
);
create unique index if not exists appt_slot_lock on appointments(doctor, start_at) where status not in ('cancelled','no_show');
create index if not exists appt_start on appointments(start_at);

create table if not exists staff (
  id bigserial primary key,
  line_user_id text unique not null,
  name text,
  picture_url text,
  role text not null default 'AD',
  active boolean not null default false,
  created_at timestamptz not null default now()
);

create table if not exists settings (
  key text primary key,
  value jsonb not null,
  updated_at timestamptz not null default now()
);

-- ---------- Phase 1 completion (FR-01/02, 07, 09, 14-16, 20-23, 32-35) ----------
alter table clients add column if not exists ref_code text;
alter table clients add column if not exists referred_by bigint;
alter table clients add column if not exists health jsonb;
alter table clients add column if not exists health_updated_at timestamptz;
create unique index if not exists clients_ref_code on clients(ref_code) where ref_code is not null;
alter table leads add column if not exists referred_by bigint;
alter table leads add column if not exists nurture_started_at timestamptz;
alter table leads add column if not exists nurture_step int not null default 0;
alter table appointments add column if not exists reminder2_sent_at timestamptz;
alter table appointments add column if not exists plan_id bigint;

create table if not exists jobs (
  key text primary key,
  created_at timestamptz not null default now()
);

create table if not exists health_access (
  id bigserial primary key,
  staff_id bigint,
  client_id bigint,
  what text,
  created_at timestamptz not null default now()
);

create table if not exists consults (
  id bigserial primary key,
  client_id bigint not null references clients(id),
  appointment_id bigint,
  concerns text,
  goals text,
  assessment text,
  notes text,
  created_by bigint,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists photos (
  id bigserial primary key,
  client_id bigint not null references clients(id),
  consult_id bigint,
  angle text not null,
  mime text not null default 'image/jpeg',
  data bytea not null,
  created_by bigint,
  created_at timestamptz not null default now()
);
create index if not exists photos_client on photos(client_id, created_at desc);

create table if not exists catalog (
  id bigserial primary key,
  code text unique,
  name text not null,
  category text,
  unit text not null default 'ครั้ง',
  price numeric not null default 0,
  aftercare_key text not null default 'general',
  active boolean not null default true,
  updated_at timestamptz not null default now()
);

create table if not exists plans (
  id bigserial primary key,
  client_id bigint not null references clients(id),
  consult_id bigint,
  goal text,
  items jsonb not null default '[]',
  subtotal numeric not null default 0,
  discount numeric not null default 0,
  discount_status text not null default 'none',
  discount_by bigint,
  total numeric not null default 0,
  valid_until date,
  status text not null default 'draft',
  card_sent_at timestamptz,
  created_by bigint,
  created_at timestamptz not null default now()
);

create table if not exists treatments (
  id bigserial primary key,
  client_id bigint not null references clients(id),
  plan_id bigint,
  catalog_id bigint,
  name text not null,
  aftercare_key text not null default 'general',
  done_at timestamptz not null default now(),
  done_by bigint,
  csat_score int,
  csat_at timestamptz
);
create index if not exists treatments_done on treatments(done_at);

create table if not exists aftercare_templates (
  key text not null,
  day int not null,
  body text not null,
  updated_at timestamptz not null default now(),
  primary key (key, day)
);

create table if not exists care_requests (
  id bigserial primary key,
  client_id bigint not null references clients(id),
  treatment_id bigint,
  status text not null default 'waiting_photo',
  ack_by bigint,
  ack_at timestamptz,
  created_at timestamptz not null default now()
);

create table if not exists issues (
  id bigserial primary key,
  client_id bigint references clients(id),
  level text not null default 'L1',
  source text,
  summary text,
  owner_role text,
  status text not null default 'open',
  created_at timestamptz not null default now(),
  closed_at timestamptz
);
-- ---------- Photo studio (Next Motion style): sessions, protocols, ghost overlay ----------
create table if not exists photo_sessions (
  id bigserial primary key,
  client_id bigint not null references clients(id),
  appointment_id bigint,
  consult_id bigint,
  treatment_id bigint,
  kind text not null default 'before',
  protocol text not null default 'face5',
  note text,
  created_by bigint,
  created_at timestamptz not null default now(),
  completed_at timestamptz
);
create index if not exists photo_sessions_client on photo_sessions(client_id, created_at desc);
alter table photos add column if not exists session_id bigint;
alter table photos add column if not exists width int;
alter table photos add column if not exists height int;
alter table photos add column if not exists meta jsonb;
create index if not exists photos_session on photos(session_id);

-- ---------- Revenue + recall (CRM full loop) ----------
create table if not exists payments (
  id bigserial primary key,
  receipt_no text unique not null,
  client_id bigint not null references clients(id),
  plan_id bigint,
  amount numeric not null,
  method text not null default 'transfer',
  note text,
  received_by bigint,
  created_at timestamptz not null default now(),
  voided_at timestamptz,
  voided_by bigint,
  void_reason text
);
create index if not exists payments_client on payments(client_id, created_at desc);
create index if not exists payments_created on payments(created_at);
alter table catalog add column if not exists recall_days int;
create table if not exists recalls (
  id bigserial primary key,
  client_id bigint not null references clients(id),
  treatment_id bigint unique not null,
  catalog_id bigint,
  name text not null,
  due_on date not null,
  status text not null default 'due',
  sent_at timestamptz,
  contacted_at timestamptz,
  contacted_by bigint,
  appointment_id bigint,
  note text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index if not exists recalls_due on recalls(status, due_on);

-- ---------- CDP: identity, web attribution, segments, conversions ----------
alter table clients add column if not exists phone_norm text generated always as (
  case when regexp_replace(coalesce(phone, ''), '[^0-9]', '', 'g') ~ '^66[0-9]{8,9}$' then '0' || substr(regexp_replace(phone, '[^0-9]', '', 'g'), 3)
       else nullif(regexp_replace(coalesce(phone, ''), '[^0-9]', '', 'g'), '') end) stored;
create index if not exists clients_phone_norm on clients(phone_norm) where phone_norm is not null;
create table if not exists client_merges (
  id bigserial primary key,
  primary_id bigint not null,
  secondary_id bigint not null,
  snapshot jsonb not null,
  merged_by bigint,
  created_at timestamptz not null default now()
);
create table if not exists web_visits (
  id bigserial primary key,
  code text unique not null,
  src text not null default 'web',
  utm_source text, utm_medium text, utm_campaign text, utm_content text, utm_term text,
  gclid text, fbclid text, ttclid text, ga_cid text, fbp text,
  landing text, referrer text,
  client_id bigint,
  matched_at timestamptz,
  created_at timestamptz not null default now()
);
create index if not exists web_visits_client on web_visits(client_id);
create table if not exists segments (
  id bigserial primary key,
  name text not null,
  filters jsonb not null default '{}',
  created_by bigint,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create table if not exists campaigns (
  id bigserial primary key,
  segment_id bigint,
  name text not null,
  filters jsonb not null default '{}',
  message text not null,
  with_booking boolean not null default true,
  recipients int not null default 0,
  sent int not null default 0,
  created_by bigint,
  created_at timestamptz not null default now()
);
create table if not exists campaign_recipients (
  campaign_id bigint not null,
  client_id bigint not null,
  sent_at timestamptz,
  primary key (campaign_id, client_id)
);
create table if not exists conversions (
  id bigserial primary key,
  event_id text unique not null,
  client_id bigint not null,
  event text not null,
  value numeric,
  event_at timestamptz not null,
  status text not null default 'pending',
  results jsonb,
  tries int not null default 0,
  created_at timestamptz not null default now(),
  sent_at timestamptz
);
create index if not exists conversions_pending on conversions(status, created_at);

-- transfer slips customers send to the OA; staff confirm the amount, then a receipt is issued
create table if not exists slips (
  id bigserial primary key,
  client_id bigint not null references clients(id),
  mime text not null default 'image/jpeg',
  data bytea not null,
  qr_ref text,
  bank text,
  status text not null default 'pending',
  payment_id bigint,
  decided_by bigint,
  decided_at timestamptz,
  created_at timestamptz not null default now()
);
create index if not exists slips_status on slips(status, created_at);
create unique index if not exists slips_ref on slips(qr_ref) where qr_ref is not null and status <> 'duplicate';
-- end-of-day close: what the card terminal and the cash drawer say, against the receipts issued
create table if not exists day_closes (
  day date primary key,
  edc numeric,
  cash numeric,
  note text,
  closed_by bigint,
  closed_at timestamptz not null default now()
);

-- Vinfinity Circle: tier from 12-month spend, held for 12 months once reached
alter table clients add column if not exists tier text not null default 'member';
alter table clients add column if not exists tier_until timestamptz;
-- members-only offers: every recipient gets a personal one-time code
create table if not exists offers (
  id bigserial primary key,
  title text not null,
  detail text not null,
  min_tier text not null default 'member',
  lapsed_days int,
  valid_days int not null default 30,
  issued int not null default 0,
  created_by bigint,
  created_at timestamptz not null default now()
);
create table if not exists offer_codes (
  id bigserial primary key,
  offer_id bigint not null references offers(id),
  client_id bigint not null references clients(id),
  code text unique not null,
  expires_at timestamptz not null,
  sent_at timestamptz,
  redeemed_at timestamptz,
  payment_id bigint,
  redeemed_by bigint,
  unique (offer_id, client_id)
);
create index if not exists offer_codes_client on offer_codes(client_id, expires_at);
create index if not exists offer_codes_unsent on offer_codes(sent_at) where sent_at is null;

-- Vinfinity Wallet + credit: one ledger, + adds / - uses. kind: topup | bonus | cashback | referral | gift | spend | refund | expire | adjust
create table if not exists wallet_ledger (
  id bigserial primary key,
  client_id bigint not null references clients(id),
  kind text not null,
  amount numeric not null,
  payment_id bigint,
  note text,
  created_by bigint,
  created_at timestamptz not null default now()
);
create index if not exists wallet_client on wallet_ledger(client_id, created_at desc);
create unique index if not exists wallet_once on wallet_ledger(payment_id, kind) where payment_id is not null and kind in ('cashback','topup','bonus','spend');
alter table clients add column if not exists wallet_expires_at timestamptz;

-- Prestige Gift Wallet: prepaid gift cards an executive buys for a team; each code tops up the recipient's own Wallet once.
create table if not exists gift_batches (
  id bigserial primary key,
  buyer text not null,
  tier text,
  count int not null,
  amount numeric(12,2) not null,
  paid numeric(12,2),
  note text,
  created_by bigint,
  created_at timestamptz not null default now()
);
create table if not exists gift_cards (
  code text primary key,
  batch_id bigint not null references gift_batches(id),
  amount numeric(12,2) not null,
  expires_at timestamptz not null,
  redeemed_by bigint,
  redeemed_at timestamptz,
  voided_at timestamptz,
  created_at timestamptz not null default now()
);
create index if not exists gift_cards_batch on gift_cards(batch_id);
alter table clients add column if not exists referral_paid_at timestamptz;
-- Circle Talk and other member events
create table if not exists events (
  id bigserial primary key,
  title text not null,
  detail text not null,
  starts_at timestamptz not null,
  capacity int not null default 10,
  min_tier text not null default 'gold',
  created_by bigint,
  created_at timestamptz not null default now()
);
create table if not exists event_rsvps (
  event_id bigint not null references events(id),
  client_id bigint not null references clients(id),
  status text not null default 'going',
  invited_at timestamptz not null default now(),
  replied_at timestamptz,
  primary key (event_id, client_id)
);
alter table payments add column if not exists kind text not null default 'service';

-- ---------- Sales form (paper/Excel form staff post in the group; also pre-bot October 2569 data) ----------
create table if not exists manual_sales (
  id bigserial primary key,
  day date not null,
  hn text, name text, item text,
  method text not null,
  amount numeric not null,
  seller text, channel text, note text,
  source text not null default 'form',
  form_id bigint,
  payment_id bigint,
  created_by bigint,
  created_at timestamptz not null default now(),
  voided_at timestamptz,
  dedupe text unique not null
);
create index if not exists manual_sales_day on manual_sales(day);
create table if not exists sales_matrix (
  day date not null, seller text not null, channel text not null, amount numeric not null,
  updated_at timestamptz not null default now(),
  primary key (day, seller, channel)
);
create table if not exists sales_forms (
  id bigserial primary key,
  message_id text unique not null,
  group_id text,
  kind text,
  parsed jsonb,
  summary text,
  created_at timestamptz not null default now()
);
create table if not exists face_reports (
  id bigserial primary key,
  client_id bigint not null references clients(id),
  status text not null default 'asking',
  step int not null default 0,
  answers jsonb not null default '{}',
  report jsonb,
  source text,
  sent_by bigint,
  sent_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index if not exists face_reports_client on face_reports(client_id, id desc);
alter table photos add column if not exists face_report_id bigint;

-- ---------- Follow-up: who must be contacted, how it went, and what they still have with us ----------
alter table clients add column if not exists hn text;
create unique index if not exists clients_hn on clients(hn) where hn is not null;
alter table clients add column if not exists phone2 text;
alter table clients add column if not exists alt_contact text;
alter table clients add column if not exists legacy_spend numeric not null default 0;
alter table clients add column if not exists legacy_last_visit date;
alter table clients add column if not exists next_visit_due date;
alter table clients add column if not exists owed numeric not null default 0;
create table if not exists entitlements (
  id bigserial primary key,
  client_id bigint not null references clients(id),
  item text not null,
  note text,
  source text not null default 'staff',
  created_by bigint,
  created_at timestamptz not null default now(),
  used_at timestamptz,
  used_by bigint
);
create index if not exists entitlements_open on entitlements(client_id) where used_at is null;
create table if not exists followups (
  id bigserial primary key,
  client_id bigint not null references clients(id),
  reason text not null default 'other',
  note text,
  status text not null default 'open',
  next_on date not null,
  attempts int not null default 0,
  fails int not null default 0,
  last_at timestamptz,
  last_channel text,
  last_result text,
  source text not null default 'staff',
  created_by bigint,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  closed_at timestamptz
);
create unique index if not exists followups_one_open on followups(client_id) where status in ('open','unreachable');
create index if not exists followups_due on followups(status, next_on);
create table if not exists contact_attempts (
  id bigserial primary key,
  followup_id bigint,
  client_id bigint not null references clients(id),
  channel text not null,
  result text not null,
  note text,
  staff_id bigint,
  created_at timestamptz not null default now()
);
create index if not exists contact_attempts_client on contact_attempts(client_id, created_at desc);
alter table slips add column if not exists amount_read numeric;
alter table slips add column if not exists paid_at_read text;
alter table slips add column if not exists to_name_read text;
alter table campaigns add column if not exists images jsonb not null default '[]';
alter table campaigns add column if not exists kind text not null default 'segment';
alter table campaigns add column if not exists line_request_id text;
create table if not exists agent_drafts (
  id bigserial primary key,
  client_id bigint not null,
  kind text not null default 'reply',
  lang text not null default 'th',
  body text not null,
  engine text not null default 'template',
  slots jsonb not null default '[]',
  status text not null default 'pending',
  created_at timestamptz not null default now(),
  done_at timestamptz,
  done_by bigint
);
create index if not exists agent_drafts_pending on agent_drafts(status, created_at desc);
create table if not exists webchat_usage (k text not null, day date not null, n int not null default 0, primary key (k, day));
create table if not exists promo_claims (
  id bigserial primary key,
  promo_key text not null,
  client_id bigint not null,
  seat int not null,
  status text not null default 'held',
  created_at timestamptz not null default now(),
  expires_at timestamptz not null,
  done_at timestamptz,
  done_by bigint
);
create index if not exists promo_claims_key on promo_claims(promo_key, status);
alter table promo_claims alter column client_id drop not null;
alter table promo_claims add column if not exists note text;
create table if not exists comeback_gifts (
  id bigserial primary key,
  event_key text not null,
  client_id bigint not null,
  campaign_id bigint,
  gift text not null,
  status text not null default 'pending',
  created_at timestamptz not null default now(),
  given_at timestamptz,
  given_by bigint,
  unique (event_key, client_id)
);
create table if not exists referral_rewards (
  id bigserial primary key,
  event_key text not null,
  client_id bigint not null,
  reward text not null,
  status text not null default 'pending',
  created_at timestamptz not null default now(),
  given_at timestamptz,
  given_by bigint,
  unique (event_key, client_id)
);
`;
