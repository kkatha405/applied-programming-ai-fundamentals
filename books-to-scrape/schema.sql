-- schema.sql - Creates the database tables for this project.
-- How to use: open your Supabase project -> SQL Editor -> paste this file -> Run.
-- "if not exists" means running it again won't cause an error.


-- 1. A small table only used to check that Python can talk to Supabase
create table if not exists connection_test (
    id          bigint generated always as identity primary key,  -- auto-numbered 1, 2, 3...
    message     text,
    created_at  timestamptz default now()                         -- filled in automatically
);


-- 2. One row per book (the latest data we scraped for it)
create table if not exists books (
    book_id       text primary key,          -- the UPC from the book's page
    title         text,
    category      text,
    price         numeric,
    availability  text,
    rating        int,                       -- 1 to 5 stars
    url           text,
    scraped_at    timestamptz default now()
);


-- 3. A new row every time we record a book's price, so we can see changes over time
create table if not exists price_history (
    id          bigint generated always as identity primary key,
    book_id     text references books(book_id),  -- must match a book in the books table
    price       numeric,
    scraped_at  timestamptz default now()
);


-- 4. Security: Row Level Security (RLS)
-- Supabase exposes every table in the "public" schema through its web API.
-- Without RLS, anyone who knows the project URL and the public key could change or delete rows.
-- With RLS on, the public key can only do what a policy allows:
--   * the search app may READ books and price history
--   * writing (load_books.py, skimmer.py) needs the secret key, which bypasses RLS
--     and is only ever stored in the git-ignored .env file
alter table books           enable row level security;
alter table price_history   enable row level security;
alter table connection_test enable row level security;   -- no policy: only the secret key can use it

drop policy if exists "Anyone can read books" on books;
create policy "Anyone can read books"
    on books for select
    to anon, authenticated
    using (true);

drop policy if exists "Anyone can read price history" on price_history;
create policy "Anyone can read price history"
    on price_history for select
    to anon, authenticated
    using (true);
