"""
app.py - A simple Streamlit web app to search the books stored in Supabase.

Run it with: streamlit run app.py
(this opens the app in your web browser)
"""

import pandas as pd  # pandas is installed automatically together with streamlit
import streamlit as st

from db import get_client

# How many rows to ask Supabase for at a time.
# Supabase returns at most 1000 rows per request, so we load the table in pages.
PAGE_SIZE = 1000

# The choices in the "Sort by" dropdown.
# Each one maps to: (column to sort by, True = smallest first / False = largest first)
SORT_OPTIONS = {
    "Price: low to high": ("price", True),
    "Price: high to low": ("price", False),
    "Rating: highest first": ("rating", False),
    "Title: A-Z": ("title", True),
}


# @st.cache_data remembers the result, so the database is only read once
# (and again after 10 minutes), instead of every time you click a filter.
@st.cache_data(ttl=600)
def load_books():
    """Read ALL rows from the books table and return them as a pandas table."""
    supabase = get_client()

    all_rows = []
    start = 0

    while True:
        # Ask for one page of rows, e.g. rows 0-999, then 1000-1999, ...
        end = start + PAGE_SIZE - 1
        response = supabase.table("books").select("*").range(start, end).execute()
        rows = response.data
        all_rows.extend(rows)

        # If we got fewer rows than a full page, there are no more rows left
        if len(rows) < PAGE_SIZE:
            break

        start = start + PAGE_SIZE

    books = pd.DataFrame(all_rows)

    if not books.empty:
        # Make sure price and rating are numbers (so we can filter and sort them)
        books["price"] = pd.to_numeric(books["price"])
        books["rating"] = pd.to_numeric(books["rating"]).astype(int)

        # Turn "In stock (22 available)" into just the number 22.
        # If there is no number (e.g. "Out of stock"), use 0.
        books["in_stock"] = (
            books["availability"].str.extract(r"(\d+)")[0].fillna(0).astype(int)
        )

    return books


def rating_to_stars(rating):
    """Turn a number like 3 into a text like ★★★☆☆"""
    return "★" * rating + "☆" * (5 - rating)


# ---------- Page setup ----------
# layout="wide" uses the full width of the browser window
st.set_page_config(page_title="Book search", page_icon=":material/menu_book:", layout="wide")

st.title(":material/menu_book: Book search")
st.caption("Search and filter books scraped from books.toscrape.com")

books = load_books()

# Stop here if the table is empty (e.g. load_books.py hasn't been run yet)
if books.empty:
    st.warning("Run load_books.py first to fill the database.", title="No books found")
    st.stop()


# ---------- Sidebar filters ----------
with st.sidebar:
    st.header("Filters")

    # 1. Category dropdown: "All" plus every category, sorted A-Z
    categories = ["All"] + sorted(books["category"].unique())
    chosen_category = st.selectbox("Category", categories)

    # 2. Price range slider, from the cheapest to the most expensive book
    min_price = float(books["price"].min())
    max_price = float(books["price"].max())
    price_range = st.slider(
        "Price range (£)",
        min_value=min_price,
        max_value=max_price,
        value=(min_price, max_price),  # start with the full range selected
    )

    # 3. Minimum star rating
    min_rating = st.slider("Minimum star rating", min_value=1, max_value=5, value=1)

    # 4. Only show books that are in stock
    only_in_stock = st.checkbox("Only books in stock")


# ---------- Search bar and sort dropdown (side by side) ----------
# The search bar gets 3 parts of the width, the sort dropdown 1 part
search_col, sort_col = st.columns([3, 1], vertical_alignment="bottom")

with search_col:
    search_text = st.text_input(
        "Search book titles", placeholder="e.g. Python, travel, love..."
    )

with sort_col:
    sort_choice = st.selectbox("Sort by", list(SORT_OPTIONS.keys()))


# ---------- Apply the filters ----------
results = books

# Keep titles that contain the search text (ignoring upper/lower case)
if search_text:
    results = results[results["title"].str.contains(search_text, case=False, regex=False)]

# Keep only the chosen category (unless "All" is selected)
if chosen_category != "All":
    results = results[results["category"] == chosen_category]

# Keep books inside the price range
results = results[(results["price"] >= price_range[0]) & (results["price"] <= price_range[1])]

# Keep books with at least the minimum rating
results = results[results["rating"] >= min_rating]

# Keep only books with at least 1 copy in stock (if the checkbox is ticked)
if only_in_stock:
    results = results[results["in_stock"] > 0]

# Sort the results using the chosen option
sort_column, ascending = SORT_OPTIONS[sort_choice]
results = results.sort_values(sort_column, ascending=ascending)


# ---------- KPI cards ----------
# These use the filtered results, so they change when you change a filter
if len(results) > 0:
    average_price = f"£{results['price'].mean():.2f}"
    average_rating = f"{results['rating'].mean():.1f} ★"
else:
    average_price = "–"
    average_rating = "–"

# A horizontal container puts the cards next to each other
with st.container(horizontal=True):
    st.metric("Matching books", len(results), border=True)
    st.metric("Average price", average_price, border=True)
    st.metric("Average rating", average_rating, border=True)


# ---------- Results table ----------
# Make a copy for display, with the rating shown as stars
table = results[["title", "category", "price", "rating", "in_stock", "url"]].copy()
table["rating"] = table["rating"].apply(rating_to_stars)

st.dataframe(
    table,
    hide_index=True,
    alt="Books matching the search and filters",
    # column_config controls how each column looks
    column_config={
        # A wide, left-aligned title column that stays visible when scrolling sideways
        "title": st.column_config.TextColumn(
            "Title", width="large", alignment="left", pinned=True
        ),
        "category": st.column_config.TextColumn("Category"),
        "price": st.column_config.NumberColumn("Price", format="£%.2f"),
        "rating": st.column_config.TextColumn("Rating"),
        "in_stock": st.column_config.NumberColumn("In stock"),
        "url": st.column_config.LinkColumn("Link", display_text="Open page"),
    },
)


# ---------- Bar chart: average price per category ----------
if len(results) > 0:
    st.subheader("Average price per category")

    # Group the filtered books by category and take the average price of each group
    price_per_category = results.groupby("category", as_index=False)["price"].mean()
    price_per_category["price"] = price_per_category["price"].round(2)

    st.bar_chart(
        price_per_category,
        x="category",
        y="price",
        x_label="Category",
        y_label="Average price (£)",
        horizontal=True,  # bars go sideways, so long category names are easy to read
        sort="-price",    # most expensive category at the top
        alt="Average book price per category for the filtered books",
    )
