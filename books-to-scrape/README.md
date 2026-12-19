# Books to Scrape

A Python pipeline that scrapes all 1,000 books from [books.toscrape.com](https://books.toscrape.com), stores them in a [Supabase](https://supabase.com) (PostgreSQL) database, tracks their prices over time and presents them in a searchable Streamlit web app.

![Book search app: all categories, filtered by price and rating](docs/screenshot.png)

![Book search app: one category with key figures, table and chart](docs/screenshot-filtered.png)

## Purpose

| Step | Script | What it does |
|------|--------|--------------|
| Scrape | `scraper.py` | Visits the catalogue page by page and every book's detail page, and extracts the title, category, price, star rating, availability, UPC and URL. |
| Store | `load_books.py` | Scrapes the books and upserts them into the `books` table, with one row per book in `price_history`. |
| Track | `skimmer.py` | Re-checks the current price of every stored book and adds it to `price_history`, so price changes become visible over time. |
| Present | `app.py` | Streamlit app: search by title, filter by category, price, rating and stock, sort, see key figures and a chart of the average price per category. |

## Data collection

- **Source:** [books.toscrape.com](https://books.toscrape.com), a demo bookshop made for practising web scraping (1,000 books in 50 categories).
- **Method:** `requests` downloads the HTML and `BeautifulSoup` parses it with CSS selectors. The scraper follows the **next** button through all catalogue pages, collects each book's link, and then opens every detail page.
- **Details worth knowing:** links on the site are relative, so `urljoin` turns them into full URLs. The star rating is stored as a CSS class (`star-rating Three`) and is converted to a number. The UPC from the product table is used as a stable ID. The category comes from the breadcrumb.
- **Politeness:** the scraper waits 0.5 seconds after every request (`DELAY_SECONDS`) and uses a 10-second timeout.
- You can scrape a single category or a limited number of books, e.g. `scrape_books(category="Travel", limit=5)`.

## Data persistence

Data is stored in a Supabase PostgreSQL database (schema in [`schema.sql`](schema.sql)):

| Table | Content | Why |
|-------|---------|-----|
| `books` | One row per book, keyed by UPC (`book_id`): title, category, price, availability, rating, URL, `scraped_at` | The latest known state of every book. An *upsert* updates existing books instead of creating duplicates. |
| `price_history` | One row every time a price is recorded (`book_id`, `price`, `scraped_at`) | Keeps the history, so price changes can be analysed later. |
| `connection_test` | Test rows | Only used to check the database connection (`test_connection.py`). |

**Why Supabase:** a hosted database that the scraper on my laptop and the web app can both reach, with a free tier and a simple Python client. Currently stored: 1,000 books, 1,159 price records.

**Security:** Row Level Security is enabled on every table. The public key can only *read* books and price history; writing needs the secret key, which lives only in the local, git-ignored `.env` file.

## User interaction

1. Run `python load_books.py` once to scrape and store the books (roughly 10–15 minutes for all 1,000, because of the polite delay).
2. Optionally, run `python skimmer.py` later to record current prices.
3. Start the app with `streamlit run app.py`; it opens in the browser.
4. In the app: type in the search box, choose a category, set the price range, minimum star rating and "Only books in stock" in the sidebar, and choose a sort order. The key figures, the results table (with links to the book pages) and the price-per-category chart update immediately.

For a quick test without the database: `python scraper.py` prints the first 10 books as a table.

## Setup

**Requirements:** Python 3.10+ and a free Supabase account.

1. **Create the database:** create a Supabase project, open the **SQL Editor**, paste the contents of `schema.sql` and click **Run**. This creates the tables and the security rules.
2. **Install:**

   ```bash
   cd books-to-scrape
   python -m venv .venv
   # Windows
   .venv\Scripts\activate
   # macOS / Linux
   source .venv/bin/activate

   pip install -r requirements.txt
   ```

3. **Configure:** copy `.env.example` to `.env` and fill in `SUPABASE_URL` and `SUPABASE_KEY` (Supabase → Project Settings → API). Use the **secret** key for the scraper scripts, because they write data. For the app alone, the **public** key is enough. Never commit `.env`; it is already in `.gitignore`.
4. **Check the connection:** `python test_connection.py`
5. **Run:** `python load_books.py`, then `streamlit run app.py`.

**Configuration:** `CATEGORY` and `LIMIT` at the top of `load_books.py` choose what is loaded (default: all categories, up to 1,000 books). The function's own defaults (`"Travel"`, `50`) only apply when it is imported and called without arguments. The app's colours and font are set in `.streamlit/config.toml`.

| File | Role |
|------|------|
| `scraper.py` | Scraping functions (also runnable on its own) |
| `db.py` | Creates the Supabase client from `.env` |
| `load_books.py` | Scrape → `books` + `price_history` |
| `skimmer.py` | Price re-check → `price_history` |
| `app.py` | Streamlit search app |
| `test_connection.py` | Write and read test against Supabase |
| `schema.sql` | Tables and Row Level Security policies |
| `.env.example` | Template for the credentials |
| `CLAUDE.md` | Rules I gave my AI coding assistant for this project |

## Learning

- **What web scraping is, and where its limits are.** I learned how a scraper reads a website like a browser does, and also where the ethical and practical boundaries are: only scrape sites that allow it (books.toscrape.com was made for practice), respect the site's terms and `robots.txt`, avoid overloading the server (hence the pause after every request), and be careful with personal data. Scraping is also fragile, because a small change in the site's HTML can break the selectors.
- **Reading HTML like a scraper:** finding the right CSS selectors in the browser's developer tools, following pagination, and turning relative links into absolute ones.
- **Challenge: the scrape time was not updated.** `scraped_at` has the database default `now()`, but that default only applies when a row is *inserted*, not when an upsert *updates* an existing book. The fix was to set the timestamp in Python before writing.
- **Challenge: the app only showed 1,000 rows.** Supabase returns at most 1,000 rows per request. The app therefore loads the table page by page with `.range(start, end)` until a page comes back incomplete, and it caches the result for 10 minutes so that filtering stays fast.
- **What secrets are and why they matter.** This project taught me what secrets (API keys) are and how important they are for the security of anything I build. They belong in a git-ignored `.env` file, with `.env.example` as a template. The audit showed me that hiding the key is not enough on its own: without Row Level Security, the public key could have changed the data, so I added read-only policies.

## Limitations and assistance

- **Limitations:** the skimmer has to be run manually; there is no scheduler. books.toscrape.com is a static demo site, so prices never actually change (`price_history` shows the mechanism, not real price movements). Scraping all books takes roughly 10–15 minutes because of the delay. There are no automated tests, and `requirements.txt` does not pin versions.
- **External sources:** [books.toscrape.com](https://books.toscrape.com) (made for scraping practice), and the documentation of [Beautiful Soup](https://www.crummy.com/software/BeautifulSoup/bs4/doc/), [supabase-py](https://supabase.com/docs/reference/python) and [Streamlit](https://docs.streamlit.io).
- **AI assistance:** Claude Code (Anthropic) was used in VS Code as a coding assistant under the rules in `CLAUDE.md`: simple, commented code, and I ran every script myself. Claude was also used to restructure the repository, write this README, and run the publication audit and the database security fix (see [AUDIT.md](AUDIT.md)).
