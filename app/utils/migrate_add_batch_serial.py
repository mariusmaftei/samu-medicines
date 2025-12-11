"""
Migration script to add batch and serial_number columns to medicines table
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
            # Check if columns already exist
            result = db.session.execute(text("""
                SELECT column_name 
                FROM information_schema.columns 
                WHERE table_name='medicines' AND column_name IN ('batch', 'serial_number');
            """))
            existing_columns = [row[0] for row in result]
            
            # Add batch column if it doesn't exist
            if 'batch' not in existing_columns:
                db.session.execute(text("""
                    ALTER TABLE medicines 
                    ADD COLUMN batch VARCHAR(100);
                """))
                print("✓ Added 'batch' column")
            else:
                print("✓ 'batch' column already exists")
            
            # Add serial_number column if it doesn't exist
            if 'serial_number' not in existing_columns:
                db.session.execute(text("""
                    ALTER TABLE medicines 
                    ADD COLUMN serial_number VARCHAR(100);
                """))
                print("✓ Added 'serial_number' column")
            else:
                print("✓ 'serial_number' column already exists")
            
            db.session.commit()
            print("\n✓ Migration completed successfully!")
            
        except Exception as e:
            db.session.rollback()
            print(f"Error: {str(e)}")
            print("\nIf the error says column doesn't exist or syntax error,")
            print("you may need to drop and recreate the table:")
            print("  DROP TABLE medicines;")
            print("Then restart the app to recreate it with the new schema.")

if __name__ == '__main__':
    migrate()

