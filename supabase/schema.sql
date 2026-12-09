-- =====================================================================
-- Library Directory System - complete database script (Supabase / PostgreSQL)
-- This file documents everything already created in the Supabase project.
-- Do not re-run it on the live database (objects already exist).
-- =====================================================================

-- ---------------------------------------------------------------------
-- 1. TABLES (6 tables in 3NF, book_authors is the M:N junction table)
-- ---------------------------------------------------------------------

-- profiles: one row per user, linked to Supabase Auth accounts
create table public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  full_name text not null,
  email text not null unique,
  role text not null default 'member' check (role in ('admin', 'member')),
  created_at timestamptz not null default now()
);

-- authors
create table public.authors (
  id bigint generated always as identity primary key,
  name text not null,
  created_at timestamptz not null default now()
);

-- books
create table public.books (
  id bigint generated always as identity primary key,
  title text not null,
  isbn text unique,
  category text,
  total_copies integer not null default 1 check (total_copies >= 0),
  created_at timestamptz not null default now()
);

-- book_authors: links books and authors (many-to-many junction table)
create table public.book_authors (
  book_id bigint not null references public.books(id) on delete cascade,
  author_id bigint not null references public.authors(id) on delete cascade,
  primary key (book_id, author_id)
);

-- loans: borrowing records (overdue is calculated, not stored)
create table public.loans (
  id bigint generated always as identity primary key,
  user_id uuid not null references public.profiles(id) on delete cascade,
  book_id bigint not null references public.books(id) on delete restrict,
  status text not null default 'requested'
    check (status in ('requested', 'active', 'returned', 'rejected')),
  requested_at timestamptz not null default now(),
  borrowed_at date,
  due_date date,
  returned_at timestamptz,
  constraint loans_due_after_borrowed
    check (due_date is null or borrowed_at is null or due_date > borrowed_at)
);

-- reservations: holds on books
create table public.reservations (
  id bigint generated always as identity primary key,
  user_id uuid not null references public.profiles(id) on delete cascade,
  book_id bigint not null references public.books(id) on delete restrict,
  status text not null default 'pending'
    check (status in ('pending', 'fulfilled', 'cancelled', 'expired')),
  reserved_at timestamptz not null default now()
);

-- A member can have only one pending reservation per book
create unique index one_pending_reservation_per_book
  on public.reservations (user_id, book_id)
  where status = 'pending';

-- A member can have only one requested or active loan per book
create unique index one_open_loan_per_book
  on public.loans (user_id, book_id)
  where status in ('requested', 'active');

-- ---------------------------------------------------------------------
-- 2. TRIGGER: create a profile row when someone signs up
--    (every new account starts as a 'member')
-- ---------------------------------------------------------------------

create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  insert into public.profiles (id, full_name, email, role)
  values (
    new.id,
    coalesce(new.raw_user_meta_data->>'full_name', 'New User'),
    new.email,
    'member'
  );
  return new;
end;
$$;

create trigger on_auth_user_created
after insert on auth.users
for each row execute function public.handle_new_user();

-- ---------------------------------------------------------------------
-- 3. HELPER FUNCTION: is the logged-in user an admin?
-- ---------------------------------------------------------------------

create or replace function public.is_admin()
returns boolean
language sql
security definer
stable
set search_path = public
as $$
  select exists (
    select 1 from public.profiles
    where id = auth.uid() and role = 'admin'
  );
$$;

-- ---------------------------------------------------------------------
-- 4. ROW LEVEL SECURITY - profiles
-- ---------------------------------------------------------------------

alter table public.profiles enable row level security;

create policy "Read own profile or admin reads all"
on public.profiles for select
to authenticated
using (auth.uid() = id or public.is_admin());

create policy "Update own profile without changing role"
on public.profiles for update
to authenticated
using (auth.uid() = id)
with check (
  auth.uid() = id
  and role = (select p.role from public.profiles p where p.id = auth.uid())
);

create policy "Admin updates any profile"
on public.profiles for update
to authenticated
using (public.is_admin())
with check (public.is_admin());

create policy "Admin deletes profiles"
on public.profiles for delete
to authenticated
using (public.is_admin());

-- ---------------------------------------------------------------------
-- 5. ROW LEVEL SECURITY - catalog tables (everyone logged in reads,
--    only admins change)
-- ---------------------------------------------------------------------

-- books
alter table public.books enable row level security;

create policy "Logged-in users read books"
on public.books for select to authenticated using (true);

create policy "Admin adds books"
on public.books for insert to authenticated
with check (public.is_admin());

create policy "Admin edits books"
on public.books for update to authenticated
using (public.is_admin()) with check (public.is_admin());

create policy "Admin deletes books"
on public.books for delete to authenticated
using (public.is_admin());

-- authors
alter table public.authors enable row level security;

create policy "Logged-in users read authors"
on public.authors for select to authenticated using (true);

create policy "Admin adds authors"
on public.authors for insert to authenticated
with check (public.is_admin());

create policy "Admin edits authors"
on public.authors for update to authenticated
using (public.is_admin()) with check (public.is_admin());

create policy "Admin deletes authors"
on public.authors for delete to authenticated
using (public.is_admin());

-- book_authors
alter table public.book_authors enable row level security;

create policy "Logged-in users read book_authors"
on public.book_authors for select to authenticated using (true);

create policy "Admin adds book_authors"
on public.book_authors for insert to authenticated
with check (public.is_admin());

create policy "Admin edits book_authors"
on public.book_authors for update to authenticated
using (public.is_admin()) with check (public.is_admin());

create policy "Admin deletes book_authors"
on public.book_authors for delete to authenticated
using (public.is_admin());

-- ---------------------------------------------------------------------
-- 6. ROW LEVEL SECURITY - loans and reservations
--    (members see and create only their own; admins manage everything)
-- ---------------------------------------------------------------------

-- loans
alter table public.loans enable row level security;

create policy "Read own loans or admin reads all"
on public.loans for select to authenticated
using (auth.uid() = user_id or public.is_admin());

create policy "Member requests own loan"
on public.loans for insert to authenticated
with check (
  auth.uid() = user_id
  and status = 'requested'
  and borrowed_at is null
  and due_date is null
  and returned_at is null
);

create policy "Admin adds loans"
on public.loans for insert to authenticated
with check (public.is_admin());

create policy "Admin updates loans"
on public.loans for update to authenticated
using (public.is_admin()) with check (public.is_admin());

create policy "Admin deletes loans"
on public.loans for delete to authenticated
using (public.is_admin());

-- reservations
alter table public.reservations enable row level security;

create policy "Read own reservations or admin reads all"
on public.reservations for select to authenticated
using (auth.uid() = user_id or public.is_admin());

create policy "Member reserves for self"
on public.reservations for insert to authenticated
with check (auth.uid() = user_id and status = 'pending');

create policy "Admin adds reservations"
on public.reservations for insert to authenticated
with check (public.is_admin());

create policy "Member cancels own reservation"
on public.reservations for update to authenticated
using (auth.uid() = user_id)
with check (auth.uid() = user_id and status = 'cancelled');

create policy "Admin updates reservations"
on public.reservations for update to authenticated
using (public.is_admin()) with check (public.is_admin());

create policy "Admin deletes reservations"
on public.reservations for delete to authenticated
using (public.is_admin());

-- ---------------------------------------------------------------------
-- 7. TABLE PERMISSIONS (RLS policies still decide which rows are visible)
-- ---------------------------------------------------------------------

grant select, insert, update, delete on public.books to authenticated;
grant select, insert, update, delete on public.authors to authenticated;
grant select, insert, update, delete on public.book_authors to authenticated;
grant select, insert, update, delete on public.loans to authenticated;
grant select, insert, update, delete on public.reservations to authenticated;
grant select, update, delete on public.profiles to authenticated;

-- ---------------------------------------------------------------------
-- 8. VIEWS
-- ---------------------------------------------------------------------

-- book_availability: copies on loan and copies available (calculated)
create or replace view public.book_availability as
select
  b.id as book_id,
  b.title,
  b.isbn,
  b.category,
  b.total_copies,
  count(l.id) filter (where l.status = 'active') as active_loans,
  b.total_copies - count(l.id) filter (where l.status = 'active') as available_copies
from public.books b
left join public.loans l on l.book_id = b.id
group by b.id;

-- dashboard_summary: admin dashboard numbers (no rows for non-admins)
create or replace view public.dashboard_summary as
select
  (select count(*) from public.books) as total_books,
  (select count(*) from public.profiles where role = 'member') as total_members,
  (select count(*) from public.loans where status = 'active') as active_loans,
  (select count(*) from public.loans
     where status = 'active' and due_date < current_date) as overdue_loans,
  (select count(*) from public.loans where status = 'requested') as pending_loan_requests,
  (select count(*) from public.reservations where status = 'pending') as pending_reservations
where public.is_admin();

-- book_catalog: one row per book with authors joined and copies available
create or replace view public.book_catalog as
select
  b.id as book_id,
  b.title,
  b.isbn,
  b.category,
  b.total_copies,
  coalesce(string_agg(distinct a.name, ', '), '') as authors,
  b.total_copies - (
    select count(*) from public.loans l
    where l.book_id = b.id and l.status = 'active'
  ) as available_copies
from public.books b
left join public.book_authors ba on ba.book_id = b.id
left join public.authors a on a.id = ba.author_id
group by b.id;

revoke all on public.book_availability from anon;
revoke all on public.dashboard_summary from anon;
revoke all on public.book_catalog from anon;
grant select on public.book_availability to authenticated;
grant select on public.dashboard_summary to authenticated;
grant select on public.book_catalog to authenticated;

-- ---------------------------------------------------------------------
-- 9. FIRST ADMIN (run once by hand, after the account signs up)
-- ---------------------------------------------------------------------
-- update public.profiles set role = 'admin' where email = 'admin@gmail.com';

-- 14. MORE SCHOOL BOOKS
do $$
declare
  r record;
  b bigint;
  a bigint;
begin
  for r in
    select * from (values
      ('Algebra and Trigonometry', 'Mathematics', 3, 'Mark Dugopolski'),
      ('Geometry for Dummies', 'Mathematics', 2, 'Mark Ryan'),
      ('Calculus: Early Transcendentals', 'Mathematics', 3, 'James Stewart'),
      ('Campbell Biology', 'Science', 3, 'Lisa Urry'),
      ('Chemistry: The Central Science', 'Science', 3, 'Theodore Brown'),
      ('Physics for Scientists and Engineers', 'Science', 2, 'Raymond Serway'),
      ('A Brief History of Time', 'Science', 2, 'Stephen Hawking'),
      ('Noli Me Tangere', 'Literature', 4, 'Jose Rizal'),
      ('El Filibusterismo', 'Literature', 4, 'Jose Rizal'),
      ('To Kill a Mockingbird', 'Literature', 3, 'Harper Lee'),
      ('The Little Prince', 'Literature', 3, 'Antoine de Saint-Exupery'),
      ('Philippine History', 'History', 3, 'Teodoro Agoncillo'),
      ('Sapiens', 'History', 2, 'Yuval Noah Harari'),
      ('Guns, Germs, and Steel', 'Social Studies', 2, 'Jared Diamond'),
      ('Principles of Economics', 'Business', 3, 'N. Gregory Mankiw'),
      ('The Lean Startup', 'Business', 2, 'Eric Ries'),
      ('The Body: A Guide for Occupants', 'Health', 2, 'Bill Bryson'),
      ('The Elements of Style', 'English', 3, 'William Strunk Jr.'),
      ('The Story of Art', 'Art', 2, 'E. H. Gombrich'),
      ('Discovering Computers', 'Technology', 3, 'Misty Vermaat')
    ) as t(title, category, copies, author)
  loop
    -- skip books that already exist
    if exists (select 1 from books where title = r.title) then
      continue;
    end if;

    insert into books (title, category, total_copies)
    values (r.title, r.category, r.copies)
    returning id into b;

    a := null;
    select id into a from authors where name = r.author limit 1;
    if a is null then
      insert into authors (name) values (r.author) returning id into a;
    end if;

    insert into book_authors (book_id, author_id) values (b, a);
  end loop;
end $$;