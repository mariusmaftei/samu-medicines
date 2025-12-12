import sys
from pathlib import Path
from flask import Blueprint, request, jsonify
from datetime import datetime, timezone

# Add parent directory to path to allow imports
parent_dir = Path(__file__).parent.parent.parent
if str(parent_dir) not in sys.path:
    sys.path.insert(0, str(parent_dir))

from app.config.database import db
from app.models.medicine import Medicine
from app.utils.datamatrix_parser import parse_datamatrix
from app.routes.auth_routes import login_required

medicine_bp = Blueprint('medicines', __name__, url_prefix='/api/medicines')

@medicine_bp.route('', methods=['GET'])
@login_required
def get_medicines():
    medicines = Medicine.query.all()
    return jsonify([medicine.to_dict() for medicine in medicines]), 200

@medicine_bp.route('/<int:medicine_id>', methods=['GET'])
@login_required
def get_medicine(medicine_id):
    medicine = Medicine.query.get_or_404(medicine_id)
    return jsonify(medicine.to_dict()), 200

@medicine_bp.route('', methods=['POST'])
@login_required
def create_medicine():
    data = request.get_json()
    
    # Check if input is a DataMatrix string
    if 'datamatrix' in data:
        parsed = parse_datamatrix(data['datamatrix'])
        if not parsed['barcode']:
            return jsonify({'error': 'Invalid DataMatrix format'}), 400
        
        # Use parsed data
        barcode = parsed['barcode']
        expiration_date_str = parsed['expiration_date']
        name = data.get('name', f'Medicine {barcode}')
        
        if not expiration_date_str:
            return jsonify({'error': 'Could not extract expiration date from DataMatrix'}), 400
        
        try:
            expiration_date = datetime.strptime(expiration_date_str, '%Y-%m-%d').date()
        except ValueError:
            return jsonify({'error': 'Invalid date format in DataMatrix'}), 400
        
        # Check if medicine already exists
        existing = Medicine.query.filter_by(barcode=barcode).first()
        if existing:
            # Update existing medicine
            existing.expiration_date = expiration_date
            existing.quantity = data.get('quantity', existing.quantity)
            if 'name' in data:
                existing.name = data['name']
            if 'concentration' in data:
                existing.concentration = data['concentration']
            if 'pharmaceutical_form' in data:
                existing.pharmaceutical_form = data['pharmaceutical_form']
            existing.updated_at = datetime.now(timezone.utc)
            db.session.commit()
            return jsonify(existing.to_dict()), 200
        
        medicine = Medicine(
            name=name,
            barcode=barcode,
            expiration_date=expiration_date,
            quantity=data.get('quantity', 1),
            batch=parsed.get('batch'),
            serial_number=parsed.get('serial_number'),
            concentration=data.get('concentration'),
            pharmaceutical_form=data.get('pharmaceutical_form')
        )
    else:
        # Regular creation
        required_fields = ['name', 'barcode']
        for field in required_fields:
            if field not in data:
                return jsonify({'error': f'{field} is required'}), 400
        
        if Medicine.query.filter_by(barcode=data['barcode']).first():
            return jsonify({'error': 'Medicine with this barcode already exists'}), 400
        
        expiration_date = None
        if 'expiration_date' in data and data['expiration_date']:
            try:
                expiration_date = datetime.strptime(data['expiration_date'], '%Y-%m-%d').date()
            except ValueError:
                return jsonify({'error': 'Invalid date format. Use YYYY-MM-DD'}), 400
        
        medicine = Medicine(
            name=data['name'],
            barcode=data['barcode'],
            expiration_date=expiration_date,
            quantity=data.get('quantity', 1),
            batch=data.get('batch'),
            serial_number=data.get('serial_number'),
            concentration=data.get('concentration'),
            pharmaceutical_form=data.get('pharmaceutical_form')
        )
    
    db.session.add(medicine)
    db.session.commit()
    
    return jsonify(medicine.to_dict()), 201

@medicine_bp.route('/<int:medicine_id>', methods=['PUT'])
@login_required
def update_medicine(medicine_id):
    medicine = Medicine.query.get_or_404(medicine_id)
    data = request.get_json()
    
    if 'name' in data:
        medicine.name = data['name']
    if 'barcode' in data:
        if Medicine.query.filter_by(barcode=data['barcode']).filter(Medicine.id != medicine_id).first():
            return jsonify({'error': 'Medicine with this barcode already exists'}), 400
        medicine.barcode = data['barcode']
    if 'expiration_date' in data:
        if data['expiration_date']:
            try:
                medicine.expiration_date = datetime.strptime(data['expiration_date'], '%Y-%m-%d').date()
            except ValueError:
                return jsonify({'error': 'Invalid date format. Use YYYY-MM-DD'}), 400
        else:
            medicine.expiration_date = None
    if 'quantity' in data:
        medicine.quantity = data['quantity']
    if 'batch' in data:
        medicine.batch = data['batch']
    if 'serial_number' in data:
        medicine.serial_number = data['serial_number']
    if 'concentration' in data:
        medicine.concentration = data['concentration']
    if 'pharmaceutical_form' in data:
        medicine.pharmaceutical_form = data['pharmaceutical_form']
    
    medicine.updated_at = datetime.now(timezone.utc)
    db.session.commit()
    
    return jsonify(medicine.to_dict()), 200

@medicine_bp.route('/<int:medicine_id>', methods=['DELETE'])
@login_required
def delete_medicine(medicine_id):
    medicine = Medicine.query.get_or_404(medicine_id)
    db.session.delete(medicine)
    db.session.commit()
    return jsonify({'message': 'Medicine deleted successfully'}), 200

@medicine_bp.route('/barcode/<barcode>', methods=['GET'])
@login_required
def get_medicine_by_barcode(barcode):
    medicine = Medicine.query.filter_by(barcode=barcode).first()
    if not medicine:
        return jsonify({'error': 'Medicine not found'}), 404
    return jsonify(medicine.to_dict()), 200

