import sys
from pathlib import Path
from datetime import datetime, timezone

# Add parent directory to path to allow imports
parent_dir = Path(__file__).parent.parent.parent
if str(parent_dir) not in sys.path:
    sys.path.insert(0, str(parent_dir))

from app.config.database import db

class Medicine(db.Model):
    __tablename__ = 'medicines'

    id = db.Column(db.Integer, primary_key=True)
    name = db.Column(db.String(255), nullable=False)
    barcode = db.Column(db.String(100), unique=True, nullable=False)
    expiration_date = db.Column(db.Date, nullable=True)
    quantity = db.Column(db.Integer, default=1)
    batch = db.Column(db.String(100), nullable=True)
    serial_number = db.Column(db.String(100), nullable=True)
    concentration = db.Column(db.String(100), nullable=True)
    pharmaceutical_form = db.Column(db.String(150), nullable=True)
    created_at = db.Column(db.DateTime, default=lambda: datetime.now(timezone.utc))
    updated_at = db.Column(db.DateTime, default=lambda: datetime.now(timezone.utc), onupdate=lambda: datetime.now(timezone.utc))

    def to_dict(self):
        return {
            'id': self.id,
            'name': self.name,
            'barcode': self.barcode,
            'expiration_date': self.expiration_date.isoformat() if self.expiration_date else None,
            'quantity': self.quantity,
            'batch': self.batch,
            'serial_number': self.serial_number,
            'concentration': self.concentration,
            'pharmaceutical_form': self.pharmaceutical_form,
            'created_at': self.created_at.isoformat() if self.created_at else None,
            'updated_at': self.updated_at.isoformat() if self.updated_at else None
        }

