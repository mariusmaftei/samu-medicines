"""
Migration script to add concentration and pharmaceutical_form columns to medicines table.
Run this once to update the existing database schema.
"""
import sys
from pathlib import Path
from sqlalchemy import text

# Add parent directory to path
parent_dir = Path(__file__).parent.parent.parent
sys.path.insert(0, str(parent_dir))

from app.config.database import db
from app.main import create_app


def migrate():
    app = create_app()
    with app.app_context():
        try:
            result = db.session.execute(
                text(
                    """
                    SELECT column_name
                    FROM information_schema.columns
                    WHERE table_name='medicines'
                      AND column_name IN ('concentration', 'pharmaceutical_form');
                    """
                )
            )
            existing_columns = {row[0] for row in result}

            if 'concentration' not in existing_columns:
                db.session.execute(
                    text(
                        """
                        ALTER TABLE medicines
                        ADD COLUMN concentration VARCHAR(100);
                        """
                    )
                )
                print("✓ Added 'concentration' column")
            else:
                print("✓ 'concentration' column already exists")

            if 'pharmaceutical_form' not in existing_columns:
                db.session.execute(
                    text(
                        """
                        ALTER TABLE medicines
                        ADD COLUMN pharmaceutical_form VARCHAR(150);
                        """
                    )
                )
                print("✓ Added 'pharmaceutical_form' column")
            else:
                print("✓ 'pharmaceutical_form' column already exists")

            db.session.commit()
            print("\n✓ Migration completed successfully!")

        except Exception as e:
            db.session.rollback()
            print(f"Error: {str(e)}")
            print("\nIf the error persists, ensure the medicines table exists or drop/recreate it.")


if __name__ == '__main__':
    migrate()


