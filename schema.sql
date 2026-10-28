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
