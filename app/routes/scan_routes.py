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
from app.utils.barcode_parser import parse_barcode, detect_barcode_type
from app.utils.gtin_lookup import lookup_gtin
from app.utils.arduino_feedback import send_feedback

def _signal(cmd: str):
    try:
        send_feedback(cmd)
    except Exception as e:
        print(f"[arduino] failed to send {cmd}: {e}")

scan_bp = Blueprint('scan', __name__, url_prefix='/api/scan')

@scan_bp.route('/barcode', methods=['POST'])
def scan_barcode():
    """
    Barcode scanner endpoint that only accepts:
    - GS1 DataMatrix (]d2...)
    - EAN-13 (exactly 13 digits)
    
    All other formats will be rejected with SCAN_ERR feedback.
    """
    data = request.get_json()
    
    if 'barcode' not in data:
        return jsonify({'error': 'barcode field is required'}), 400
    
    barcode_string = data['barcode']
    parsed = parse_barcode(barcode_string)
    
    if not parsed['barcode'] or parsed['barcode_type'] == 'invalid':
        _signal("SCAN_ERR")
        return jsonify({
            'error': 'Cod de bare invalid. Vă rugăm să scanați un cod DataMatrix GS1 sau un cod EAN-13 cu 13 cifre.',
            'barcode_type': parsed.get('barcode_type', 'invalid'),
            'original': parsed.get('original', barcode_string)
        }), 400
    
    # Look up medicine name from GTIN
    # Use normalized barcode for lookup if available (13 digits), otherwise use original (14 digits)
    lookup_barcode = parsed.get('barcode_normalized') or parsed['barcode']
    gtin_info = lookup_gtin(lookup_barcode)
    medicine_name = None
    
    if gtin_info and gtin_info.get('name'):
        # Use the name from GTIN lookup
        medicine_name = gtin_info['name']
        # Add brand if available and not already in name
        if gtin_info.get('brand') and gtin_info['brand'].lower() not in medicine_name.lower():
            medicine_name = f"{gtin_info['brand']} {medicine_name}".strip()
    else:
        # If GTIN lookup fails, try to identify by company prefix
        company_prefix = parsed['barcode'][:7]
        known_companies = {
            '5054626': 'GSK',  # GlaxoSmithKline
            # Add more company prefixes as needed
        }
        if company_prefix in known_companies:
            medicine_name = f"{known_companies[company_prefix]} Medicine {parsed['barcode']}"
    
    # Check if medicine exists (try both normalized and original barcode)
    medicine = Medicine.query.filter_by(barcode=parsed['barcode']).first()
    
    # Also try original barcode if different
    if not medicine and parsed['original'] != parsed['barcode']:
        medicine = Medicine.query.filter_by(barcode=parsed['original']).first()
    
    if medicine:
        # Update fields if provided in parsed data
        if parsed.get('expiration_date'):
            try:
                expiration_date = datetime.strptime(parsed['expiration_date'], '%Y-%m-%d').date()
                medicine.expiration_date = expiration_date
            except ValueError:
                pass
        
        if parsed.get('batch'):
            medicine.batch = parsed['batch']
        
        if parsed.get('serial_number'):
            medicine.serial_number = parsed['serial_number']

        # Optional manual fields from request body
        if data.get('concentration') is not None:
            medicine.concentration = data.get('concentration')
        
        if data.get('pharmaceutical_form') is not None:
            medicine.pharmaceutical_form = data.get('pharmaceutical_form')
        
        medicine.updated_at = datetime.now(timezone.utc)
        db.session.commit()
        
        medicine_dict = medicine.to_dict()
        medicine_dict['parsed'] = parsed
        _signal("SCAN_OK")
        return jsonify({
            'found': True,
            'medicine': medicine_dict,
            'parsed': parsed,
            'gtin_info': gtin_info
        }), 200
    else:
        # Create new medicine if it doesn't exist
        # For DataMatrix, expiration date is required
        # For regular barcodes, we can create without expiration date
        expiration_date = None
        if parsed['expiration_date']:
            try:
                expiration_date = datetime.strptime(parsed['expiration_date'], '%Y-%m-%d').date()
            except ValueError:
                pass
        
        # For DataMatrix, try to create even without expiration date if GTIN lookup found a name
        # This allows creating medicines from DataMatrix codes that don't have expiration dates
        if parsed['barcode_type'] == 'datamatrix' and not expiration_date and not medicine_name:
            _signal("SCAN_ERR")
            return jsonify({
                'found': False,
                'created': False,
                'parsed': parsed,
                'gtin_info': gtin_info,
                'message': 'Medicine not found and could not be created (missing expiration date and GTIN name not found)'
            }), 200
        
        # Use GTIN lookup name if available, otherwise use provided name or default
        name = data.get('name') or medicine_name or f'Medicine {parsed["barcode"]}'
        
        medicine = Medicine(
            name=name,
            barcode=parsed['barcode'],
            expiration_date=expiration_date,
            quantity=data.get('quantity', 1),
            batch=parsed.get('batch'),
            serial_number=parsed.get('serial_number'),
            concentration=data.get('concentration'),
            pharmaceutical_form=data.get('pharmaceutical_form')
        )
        
        db.session.add(medicine)
        db.session.commit()
        
        medicine_dict = medicine.to_dict()
        medicine_dict['parsed'] = parsed
        medicine_dict['created'] = True
        
        # Feedback for successful create
        _signal("SCAN_OK")
        return jsonify({
            'found': False,
            'created': True,
            'medicine': medicine_dict,
            'parsed': parsed,
            'gtin_info': gtin_info
        }), 201

# Keep old endpoint for backward compatibility
@scan_bp.route('/datamatrix', methods=['POST'])
def scan_datamatrix():
    """Legacy endpoint - redirects to /barcode"""
    data = request.get_json()
    if 'datamatrix' in data:
        data['barcode'] = data.pop('datamatrix')
    return scan_barcode()

