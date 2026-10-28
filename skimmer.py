"""
skimmer.py - Checks the current price of every book already in the database.

- Reads all books from the "books" table
- Visits each book's page and scrapes only the price
- Adds the new price to the "price_history" table

Run it with: python skimmer.py
"""

from db import get_client
from scraper import scrape_price


def skim_prices():
    """Scrape the current price of each saved book and store it in price_history."""
    supabase = get_client()

    # 1. Read the saved books (we also get the stored price to compare with)
    response = supabase.table("books").select("book_id, url, price").execute()
    books = response.data

    print(f"Checking prices for {len(books)} book(s)...")
    print()
    print(f"{'book_id':<17} {'old price':>9} {'new price':>9}  change")
    print("-" * 46)

    rows_written = 0
    for book in books:
        # 2. Scrape only the current price (reuses scraper.py)
        new_price = scrape_price(book["url"])
        old_price = float(book["price"])

        # 3. Save the new price in price_history
        supabase.table("price_history").insert(
            {"book_id": book["book_id"], "price": new_price}
        ).execute()
        rows_written += 1

        # Show whether the price changed
        if new_price == old_price:
            change = "same"
        else:
            change = f"{new_price - old_price:+.2f}"

        print(f"{book['book_id']:<17} {old_price:>9.2f} {new_price:>9.2f}  {change}")

    print()
    print(f"Rows written to price_history: {rows_written}")


if __name__ == "__main__":
    skim_prices()
