"""
scraper.py - Scrapes book data from https://books.toscrape.com

You can run this file directly (it prints 10 books as a table),
or import the functions from another file, for example:

    from scraper import scrape_books
    books = scrape_books(category="Travel", limit=5)
"""

import time
from urllib.parse import urljoin

import requests
from bs4 import BeautifulSoup

# The website's home page
BASE_URL = "https://books.toscrape.com/index.html"

# How many seconds to wait after each request (to be polite to the website)
DELAY_SECONDS = 0.5

# The website shows star ratings as words, so we convert them to numbers
RATING_WORDS = {
    "One": 1,
    "Two": 2,
    "Three": 3,
    "Four": 4,
    "Five": 5,
}


def get_soup(url):
    """Download a page and return it as a BeautifulSoup object."""
    response = requests.get(url, timeout=10)

    # Stop with an error if the page could not be loaded (e.g. 404)
    response.raise_for_status()

    # Make sure the £ sign and other characters are read correctly
    response.encoding = "utf-8"

    # Wait a little before the next request
    time.sleep(DELAY_SECONDS)

    return BeautifulSoup(response.text, "html.parser")


def get_category_url(category_name):
    """
    Find the URL of a category page by its name (e.g. "Travel").
    The search ignores upper/lower case.
    """
    soup = get_soup(BASE_URL)

    # The category links are in the sidebar on the left of the home page
    category_links = soup.select("div.side_categories ul li ul li a")

    for link in category_links:
        name = link.get_text(strip=True)
        if name.lower() == category_name.lower():
            # The link is relative, so we turn it into a full URL
            return urljoin(BASE_URL, link["href"])

    # If we get here, no category matched the name
    raise ValueError(f"Category not found: {category_name}")


def get_book_urls(start_url, limit=None):
    """
    Collect the links to each book's detail page, starting from start_url.
    Follows the "next" button to go through all pages.
    Stops early once we have `limit` links (if a limit is given).
    """
    book_urls = []
    page_url = start_url

    while page_url is not None:
        soup = get_soup(page_url)

        # Each book on the page is inside an <article class="product_pod">
        for article in soup.select("article.product_pod"):
            link = article.select_one("h3 a")
            book_url = urljoin(page_url, link["href"])
            book_urls.append(book_url)

            # Stop as soon as we have enough books
            if limit is not None and len(book_urls) >= limit:
                return book_urls

        # Look for the "next" button to go to the next page
        next_button = soup.select_one("li.next a")
        if next_button is not None:
            page_url = urljoin(page_url, next_button["href"])
        else:
            page_url = None  # No more pages, so the loop ends

    return book_urls


def get_price(soup):
    """Read the price from a book's detail page (already downloaded as soup)."""
    # Price looks like "£51.77" -> remove the £ sign and convert to a number
    price_text = soup.select_one("div.product_main p.price_color").get_text(strip=True)
    return float(price_text.replace("£", ""))


def scrape_price(book_url):
    """Open a book's detail page and return only its current price."""
    soup = get_soup(book_url)
    return get_price(soup)


def scrape_book(book_url):
    """Open a single book's detail page and return its data as a dictionary."""
    soup = get_soup(book_url)

    # The main info box at the top of the page
    product = soup.select_one("div.product_main")

    title = product.select_one("h1").get_text(strip=True)
    price = get_price(soup)

    # Availability looks like "In stock (22 available)"
    availability = product.select_one("p.availability").get_text(strip=True)

    # The rating is stored as a CSS class, e.g. class="star-rating Three"
    rating_tag = product.select_one("p.star-rating")
    rating_word = rating_tag["class"][1]  # ["star-rating", "Three"] -> "Three"
    rating = RATING_WORDS.get(rating_word)

    # The breadcrumb at the top is: Home > Books > Category > Title
    # so the category is the 3rd item (index 2)
    breadcrumb_items = soup.select("ul.breadcrumb li")
    category = breadcrumb_items[2].get_text(strip=True)

    # The UPC is in the "Product Information" table at the bottom
    book_id = None
    for row in soup.select("table.table-striped tr"):
        if row.select_one("th").get_text(strip=True) == "UPC":
            book_id = row.select_one("td").get_text(strip=True)
            break

    return {
        "book_id": book_id,
        "title": title,
        "category": category,
        "price": price,
        "availability": availability,
        "rating": rating,
        "url": book_url,
    }


def scrape_books(category=None, limit=None):
    """
    Scrape books from the website.

    category: a category name like "Travel", or None for all books
    limit:    how many books to return, or None for all of them
    """
    # Decide which page to start from
    if category is None:
        start_url = BASE_URL
    else:
        start_url = get_category_url(category)

    # First collect the links, then visit each book page
    book_urls = get_book_urls(start_url, limit)

    books = []
    for number, book_url in enumerate(book_urls, start=1):
        print(f"Scraping book {number}/{len(book_urls)}: {book_url}")
        books.append(scrape_book(book_url))

    return books


def print_table(books):
    """Print a list of book dictionaries as a simple text table."""
    # Column header (the numbers set the width of each column)
    header = f"{'book_id':<17} {'title':<35} {'category':<15} {'price':>7} {'rating':>6}  {'availability':<24} url"
    print(header)
    print("-" * len(header))

    for book in books:
        # Shorten long titles so the table stays readable
        title = book["title"]
        if len(title) > 35:
            title = title[:32] + "..."

        print(
            f"{book['book_id']:<17} {title:<35} {book['category']:<15} "
            f"{book['price']:>7.2f} {book['rating']:>6}  "
            f"{book['availability']:<24} {book['url']}"
        )


# This part only runs when you start the file directly: python scraper.py
# (it does NOT run when you import the functions from another file)
if __name__ == "__main__":
    books = scrape_books(category=None, limit=10)
    print()
    print_table(books)
