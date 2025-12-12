import re
import sys
from pathlib import Path
from datetime import datetime
from typing import Dict, Optional

# Add parent directory to path for imports
parent_dir = Path(__file__).parent.parent.parent
if str(parent_dir) not in sys.path:
    sys.path.insert(0, str(parent_dir))

from app.utils.datamatrix_parser import parse_datamatrix as parse_datamatrix_gs1

def detect_barcode_type(barcode_string: str) -> str:
    """
    Detect the type of barcode from the input string
    Only accepts GS1 DataMatrix and EAN-13 formats
    
    Returns:
        'datamatrix', 'ean13', or 'invalid'
    """
    barcode_string = barcode_string.strip()
    
    # GS1 DataMatrix format (must start with ]d2)
    if barcode_string.startswith(']d2'):
        return 'datamatrix'
    
    # EAN-13: exactly 13 digits
    if re.match(r'^\d{13}$', barcode_string):
        return 'ean13'
    
    # All other formats are invalid
    return 'invalid'


def normalize_barcode(barcode: str) -> Optional[str]:
    """
    Normalize barcode to standard format for lookup
    Only accepts EAN-13 (13 digits)
    Returns None if barcode format is invalid
    """
    barcode = barcode.strip()
    barcode_type = detect_barcode_type(barcode)
    
    if barcode_type == 'ean13':
        return barcode
    else:
        return None

def parse_barcode(barcode_string: str) -> Dict[str, Optional[str]]:
    """
    Barcode parser that only accepts GS1 DataMatrix and EAN-13 formats
    
    Returns:
        {
            'barcode': normalized barcode,
            'barcode_type': type of barcode ('datamatrix', 'ean13', or 'invalid'),
            'expiration_date': expiration date if found,
            'batch': batch number if found,
            'serial_number': serial number if found,
            'original': original barcode string
        }
    """
    barcode_string = barcode_string.strip()
    barcode_type = detect_barcode_type(barcode_string)
    
    result = {
        'barcode': None,
        'barcode_type': barcode_type,
        'expiration_date': None,
        'batch': None,
        'serial_number': None,
        'original': barcode_string
    }
    
    if barcode_type == 'datamatrix':
        # Parse GS1 DataMatrix format
        parsed = parse_datamatrix_gs1(barcode_string)
        result.update(parsed)
        # For DataMatrix, keep the original GTIN for display
        if parsed['barcode']:
            result['barcode'] = parsed['barcode']
            # Store normalized version for GTIN lookup APIs (13 digits)
            if len(parsed['barcode']) == 14:
                result['barcode_normalized'] = parsed['barcode'][1:]
            else:
                result['barcode_normalized'] = parsed['barcode']
    elif barcode_type == 'ean13':
        # EAN-13: exactly 13 digits - keep as is
        result['barcode'] = barcode_string
        result['barcode_normalized'] = barcode_string
    else:
        # Invalid format - reject
        result['barcode'] = None
        result['barcode_type'] = 'invalid'
    
    return result

