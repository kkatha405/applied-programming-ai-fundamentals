"""
db.py - Creates the connection (client) to the Supabase database.

Other files use it like this:

    from db import get_client
    supabase = get_client()
"""

import os

from dotenv import load_dotenv
from supabase import create_client


def get_client():
    """Read SUPABASE_URL and SUPABASE_KEY from .env and return a Supabase client."""
    # Load the variables from the .env file into the environment
    load_dotenv()

    url = os.getenv("SUPABASE_URL")
    key = os.getenv("SUPABASE_KEY")

    # Give a clear error message if the .env file is missing or incomplete
    if not url or not key:
        raise ValueError("SUPABASE_URL and SUPABASE_KEY must be set in the .env file")

    return create_client(url, key)
