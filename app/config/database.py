import os
from pathlib import Path
from flask_sqlalchemy import SQLAlchemy
from dotenv import load_dotenv

# Load .env from app folder (same directory as this config file's parent)
env_path = Path(__file__).parent.parent / '.env'
load_dotenv(dotenv_path=env_path)

db = SQLAlchemy()

DATABASE_CONFIG = {
    'host': os.getenv('DB_HOST', 'localhost'),
    'port': os.getenv('DB_PORT', '5432'),
    'database': os.getenv('DB_NAME', 'samu_medicines'),
    'user': os.getenv('DB_USER', 'postgres'),
    'password': os.getenv('DB_PASSWORD', 'postgres')
}

# Debug: Print connection info (without password)
def print_db_config():
    print(f"Database Config:")
    print(f"  Host: {DATABASE_CONFIG['host']}")
    print(f"  Port: {DATABASE_CONFIG['port']}")
    print(f"  Database: {DATABASE_CONFIG['database']}")
    print(f"  User: {DATABASE_CONFIG['user']}")
    print(f"  Password: {'*' * len(DATABASE_CONFIG['password']) if DATABASE_CONFIG['password'] else 'NOT SET'}")
    print(f"  .env file path: {env_path}")
    print(f"  .env file exists: {env_path.exists()}")

def get_database_uri():
    return f"postgresql://{DATABASE_CONFIG['user']}:{DATABASE_CONFIG['password']}@{DATABASE_CONFIG['host']}:{DATABASE_CONFIG['port']}/{DATABASE_CONFIG['database']}"

