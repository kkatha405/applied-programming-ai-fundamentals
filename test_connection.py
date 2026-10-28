"""
test_connection.py - Checks that Python can write to and read from Supabase.

Run it with: python test_connection.py
"""

from db import get_client

# Connect to the database
supabase = get_client()

# 1. Insert one row into the connection_test table
supabase.table("connection_test").insert({"message": "hello from python"}).execute()
print("Inserted one row.")

# 2. Read all rows from the table
response = supabase.table("connection_test").select("*").execute()
rows = response.data  # a list of dictionaries, one per row

# 3. Print each row
print(f"The table now has {len(rows)} row(s):")
for row in rows:
    print(f"  id={row['id']}  message={row['message']}  created_at={row['created_at']}")
