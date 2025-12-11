"""
Script to create the database if it doesn't exist
Run this before starting the app if the database doesn't exist
"""
import sys
from pathlib import Path
import psycopg2
from psycopg2.extensions import ISOLATION_LEVEL_AUTOCOMMIT

# Add parent directory to path
parent_dir = Path(__file__).parent.parent.parent
sys.path.insert(0, str(parent_dir))

from app.config.database import DATABASE_CONFIG

def create_database():
    """Create database if it doesn't exist"""
    try:
        # Connect to PostgreSQL server (not to specific database)
        conn = psycopg2.connect(
            host=DATABASE_CONFIG['host'],
            port=DATABASE_CONFIG['port'],
            user=DATABASE_CONFIG['user'],
            password=DATABASE_CONFIG['password'],
            database='postgres'  # Connect to default postgres database
        )
        conn.set_isolation_level(ISOLATION_LEVEL_AUTOCOMMIT)
        cursor = conn.cursor()
        
        # Check if database exists
        cursor.execute(
            "SELECT 1 FROM pg_database WHERE datname = %s",
            (DATABASE_CONFIG['database'],)
        )
        exists = cursor.fetchone()
        
        if not exists:
            # Create database
            cursor.execute(f'CREATE DATABASE {DATABASE_CONFIG["database"]}')
            print(f"✓ Database '{DATABASE_CONFIG['database']}' created successfully")
        else:
            print(f"✓ Database '{DATABASE_CONFIG['database']}' already exists")
        
        cursor.close()
        conn.close()
        
    except psycopg2.OperationalError as e:
        print(f"Error connecting to PostgreSQL: {str(e)}")
        print("\nPlease check:")
        print("1. PostgreSQL is running")
        print("2. Database credentials in .env file are correct")
        print("3. You have permission to create databases")
    except Exception as e:
        print(f"Error: {str(e)}")

if __name__ == '__main__':
    create_database()

