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
    
    Returns:
        'datamatrix', 'ean13', 'upc', 'ean8', 'unknown'
    """
    barcode_string = barcode_string.strip()
    
    # DataMatrix format
    if barcode_string.startswith(']d2'):
        return 'datamatrix'
    
    # EAN-13: exactly 13 digits
    if re.match(r'^\d{13}$', barcode_string):
        return 'ean13'
    
    # UPC-A: exactly 12 digits
    if re.match(r'^\d{12}$', barcode_string):
        return 'upc'
    
    # EAN-8: exactly 8 digits
    if re.match(r'^\d{8}$', barcode_string):
        return 'ean8'
    
    # GTIN-14: exactly 14 digits
    if re.match(r'^\d{14}$', barcode_string):
        return 'gtin14'
    
    return 'unknown'


def normalize_barcode(barcode: str) -> str:
    """
    Normalize barcode to standard format for lookup
    - EAN-13: keep as is
    - UPC-A: pad with leading 0 to make EAN-13
    - EAN-8: pad with zeros to make EAN-13
    """
    barcode = barcode.strip()
    barcode_type = detect_barcode_type(barcode)
    
    if barcode_type == 'upc':
        # UPC-A: pad with leading 0 to convert to EAN-13
        return '0' + barcode
    elif barcode_type == 'ean8':
        # EAN-8: pad with zeros to make EAN-13
        return '0' * 5 + barcode
    elif barcode_type == 'ean13':
        return barcode
    elif barcode_type == 'gtin14':
        # GTIN-14: remove first digit if it's a packaging indicator
        # For lookup purposes, we can use the last 13 digits
        return barcode[1:] if len(barcode) == 14 else barcode
    else:
        return barcode

def parse_barcode(barcode_string: str) -> Dict[str, Optional[str]]:
    """
    Universal barcode parser that handles multiple formats
    
    Returns:
        {
            'barcode': normalized barcode,
            'barcode_type': type of barcode,
            'expiration_date': expiration date if found,
            'batch': batch number if found,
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
        'original': barcode_string
    }
    
    if barcode_type == 'datamatrix':
        # Parse DataMatrix format using GS1 parser from datamatrix_parser module
        parsed = parse_datamatrix_gs1(barcode_string)
        result.update(parsed)
        # For DataMatrix, keep the original 14-digit GTIN for display
        # Store normalized version for GTIN lookup APIs (which prefer 13 digits)
        if parsed['barcode']:
            result['barcode'] = parsed['barcode']  # Keep full 14-digit GTIN
            # Store normalized version for lookup (removes leading 0 for GTIN-14)
            normalized = normalize_barcode(parsed['barcode'])
            result['barcode_normalized'] = normalized if normalized != parsed['barcode'] else None
    elif barcode_type in ['ean13', 'upc', 'ean8', 'gtin14']:
        # Regular barcode - normalize for lookup
        result['barcode'] = normalize_barcode(barcode_string)
    else:
        # Unknown format - try to extract digits
        digits = re.sub(r'\D', '', barcode_string)
        if len(digits) >= 8:
            result['barcode'] = normalize_barcode(digits)
            result['barcode_type'] = 'unknown_numeric'
    
    return result

