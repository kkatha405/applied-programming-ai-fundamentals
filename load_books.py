"""
load_books.py - Scrapes books and saves them to Supabase.

- Upserts each book into the "books" table (insert new books, update existing ones)
- Adds each book's price to the "price_history" table

Run it with: python load_books.py
"""

from datetime import datetime, timezone

from db import get_client
from scraper import scrape_books

# Change these to choose which books to load
CATEGORY = "Travel"  # e.g. "Travel", or None for all categories
LIMIT = 10       # how many books, or None for all of them


def load_books(category="Travel", limit=50):
    """Scrape books and write them to the books and price_history tables."""
    supabase = get_client()

    # 1. Scrape the books (this reuses the code from scraper.py)
    books = scrape_books(category=category, limit=limit)

    # Set the scrape time ourselves, because the database default (now())
    # only fills it in for new rows, not when an existing book is updated
    now = datetime.now(timezone.utc).isoformat()
    for book in books:
        book["scraped_at"] = now

    # 2. Upsert into books: if a book_id already exists, its row is updated
    books_result = (
        supabase.table("books")
        .upsert(books, on_conflict="book_id")
        .execute()
    )

    # 3. Add one price_history row per book
    history_rows = []
    for book in books:
        history_rows.append({"book_id": book["book_id"], "price": book["price"], "scraped_at": now})

    history_result = supabase.table("price_history").insert(history_rows).execute()

    print()
    print(f"Rows written to books:         {len(books_result.data)}")
    print(f"Rows written to price_history: {len(history_result.data)}")


if __name__ == "__main__":
    load_books(category=CATEGORY, limit=LIMIT)
