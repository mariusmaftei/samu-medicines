"""
Migration script to make expiration_date nullable
Run this once to update existing database schema
"""
import sys
from pathlib import Path

# Add parent directory to path
parent_dir = Path(__file__).parent.parent.parent
sys.path.insert(0, str(parent_dir))

from app.config.database import db, get_database_uri
from app.main import create_app
from sqlalchemy import text

def migrate():
    app = create_app()
    with app.app_context():
        try:
            # Alter the column to allow NULL
            db.session.execute(text("""
                ALTER TABLE medicines 
                ALTER COLUMN expiration_date DROP NOT NULL;
            """))
            db.session.commit()
            print("✓ Successfully updated expiration_date column to allow NULL")
        except Exception as e:
            print(f"Error: {str(e)}")
            print("\nIf the error says column doesn't exist or syntax error,")
            print("you may need to drop and recreate the table:")
            print("  DROP TABLE medicines;")
            print("Then restart the app to recreate it with the new schema.")

if __name__ == '__main__':
    migrate()

