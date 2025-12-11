import re
from datetime import datetime, date
from typing import Dict, Optional

# GS1 Application Identifiers
# Fixed length AIs
AI_FIXE = {
    "01": 14,  # GTIN (14 digits)
    "17": 6,   # Expiration date (YYMMDD)
}

# Variable length AIs
AI_VARIABILE = {"10", "21", "240", "241", "242", "243", "250", "251"}

# FNC1 separator character
SEPARATOR_FNC1 = chr(29)


def _elimina_id_simbol(text: str) -> str:
    """Remove GS1 DataMatrix symbol identifier (]d2, ]d1, etc.)"""
    return re.sub(r"^\]..", "", text)


def _inlocuieste_fnc1(text: str) -> str:
    """Replace FNC1 separator with empty string"""
    return text.replace(SEPARATOR_FNC1, "")


def parse_datamatrix(datamatrix_string: str) -> Dict[str, Optional[str]]:
    """
    Parse GS1 DataMatrix format with comprehensive AI parsing.
    
    Extracts:
    - GTIN (AI 01)
    - Expiration date (AI 17)
    - Batch/lot number (AI 10)
    - Serial number (AI 21)
    - Other variable AIs (240, 241, 242, 243, 250, 251)
    
    Example: ]d201040123456789171231103ABC12321XYZ987
    
    Returns:
        {
            'barcode': GTIN (14 digits),
            'expiration_date': YYYY-MM-DD format,
            'batch': batch number if present,
            'serial_number': serial number if present,
            'other_ais': dict of other AIs found
        }
    """
    result = {
        'barcode': None,
        'expiration_date': None,
        'batch': None,
        'serial_number': None,
        'other_ais': {}
    }
    
    if not datamatrix_string:
        return result
    
    # Remove symbol identifier (]d2, ]d1, etc.)
    text = _elimina_id_simbol(datamatrix_string)
    # Replace FNC1 separator
    text = _inlocuieste_fnc1(text)
    
    poz = 0
    n = len(text)
    campuri: Dict[str, str] = {}
    
    # Parse all AIs from the string
    while poz < n:
        # Try to find AI (2, 3, or 4 digits)
        ai = text[poz:poz + 2]
        lungime_ai = 2
        
        if not ai.isdigit() or (ai not in AI_FIXE and ai not in AI_VARIABILE):
            ai = text[poz:poz + 3]
            lungime_ai = 3
            if not ai.isdigit() or (ai not in AI_FIXE and ai not in AI_VARIABILE):
                ai = text[poz:poz + 4]
                lungime_ai = 4
                if not ai.isdigit() or (ai not in AI_FIXE and ai not in AI_VARIABILE):
                    # Skip invalid character and continue
                    poz += 1
                    continue
        
        poz += lungime_ai
        
        # Extract value based on AI type
        if ai in AI_FIXE:
            # Fixed length AI
            lungime_valoare = AI_FIXE[ai]
            if poz + lungime_valoare > n:
                break  # Truncated
            valoare = text[poz:poz + lungime_valoare]
            poz += lungime_valoare
        else:
            # Variable length AI - read until next AI or end
            # Strategy: stop on both fixed AIs and variable AIs, but be careful
            # to distinguish between AIs that are part of the value vs new fields
            inceput = poz
            while poz < n:
                # First check for fixed AIs (most reliable)
                if poz + 2 <= n:
                    check_ai2 = text[poz:poz + 2]
                    if check_ai2.isdigit() and check_ai2 in AI_FIXE:
                        # Found a fixed AI - verify it's valid
                        required_len = AI_FIXE[check_ai2]
                        if poz + 2 + required_len <= n:
                            following = text[poz + 2:poz + 2 + required_len]
                            # Validate format
                            if check_ai2 == "17" and following.isdigit() and len(following) == 6:
                                # Valid expiration date - stop here
                                break
                            elif check_ai2 == "01" and following.isdigit() and len(following) == 14:
                                # Valid GTIN - stop here
                                break
                            elif following:
                                # Other fixed AI with data - stop here
                                break
                
                # Also check for variable AIs, but verify they're actually new fields
                # Strategy: variable AIs can appear in the middle of values (e.g., "21" in "230218")
                # So we need to verify it's a real new field by checking what comes after
                if poz > inceput:  # We've read at least one char for current field
                    found_var_ai = None
                    var_ai_len = 0
                    
                    # Check for 2-digit variable AI (most common: 10, 21)
                    if poz + 2 <= n:
                        check_var_ai2 = text[poz:poz + 2]
                        if check_var_ai2.isdigit() and check_var_ai2 in AI_VARIABILE:
                            found_var_ai = check_var_ai2
                            var_ai_len = 2
                    # Check for 3-digit variable AI
                    elif poz + 3 <= n:
                        check_var_ai3 = text[poz:poz + 3]
                        if check_var_ai3.isdigit() and check_var_ai3 in AI_VARIABILE:
                            found_var_ai = check_var_ai3
                            var_ai_len = 3
                    # Check for 4-digit variable AI
                    elif poz + 4 <= n:
                        check_var_ai4 = text[poz:poz + 4]
                        if check_var_ai4.isdigit() and check_var_ai4 in AI_VARIABILE:
                            found_var_ai = check_var_ai4
                            var_ai_len = 4
                    
                    if found_var_ai:
                        next_pos = poz + var_ai_len
                        
                        # Check if there's a fixed AI within short distance
                        found_fixed_after = False
                        max_lookahead = 6
                        for check_offset in range(min(max_lookahead, n - next_pos)):
                            check_pos = next_pos + check_offset
                            if check_pos + 2 <= n:
                                check_ai = text[check_pos:check_pos + 2]
                                if check_ai.isdigit() and check_ai in AI_FIXE:
                                    req_len = AI_FIXE[check_ai]
                                    if check_pos + 2 + req_len <= n:
                                        found_fixed_after = True
                                        break
                        
                        if found_fixed_after:
                            # Found fixed AI - but check distance
                            # If it's very close (<=2 chars), might be part of value (like "218" before "17")
                            # If it's further (3+ chars), it's likely a new field
                            distance_to_fixed = check_offset if found_fixed_after else 999
                            if distance_to_fixed >= 3:
                                # Fixed AI is far enough - new field
                                break
                        
                        # If no fixed AI found or it's too close, check context
                        # Key insight: variable AI at type boundary (digit/letter transition) is likely new field
                        if poz > inceput and next_pos < n:
                            char_before = text[poz - 1]
                            char_after = text[next_pos]
                            
                            # If we've read enough and there's a type change, likely new field
                            min_length = 4
                            is_type_boundary = (
                                (char_before.isdigit() and not char_after.isdigit()) or
                                (not char_before.isdigit() and char_after.isdigit()) or
                                (char_before.isalpha() and not char_after.isalpha()) or
                                (not char_before.isalpha() and char_after.isalpha())
                            )
                            
                            if poz - inceput >= min_length and is_type_boundary and found_var_ai in ["10", "21"]:
                                # Type boundary + enough length + common AI = new field
                                break
                
                poz += 1
            
            valoare = text[inceput:poz]
        
        campuri[ai] = valoare
    
    # Extract specific fields
    if "01" in campuri:
        result['barcode'] = campuri["01"]  # GTIN
    
    if "17" in campuri:
        # Parse expiration date (YYMMDD)
        date_str = campuri["17"]
        if date_str.isdigit() and len(date_str) == 6:
            try:
                aa = int(date_str[0:2])
                ll = int(date_str[2:4])
                zz = int(date_str[4:6])
                # Handle 2-digit year (assume 2000-2099)
                an = 2000 + aa if aa < 50 else 1900 + aa
                result['expiration_date'] = f"{an:04d}-{ll:02d}-{zz:02d}"
            except (ValueError, IndexError):
                pass
    
    if "10" in campuri:
        result['batch'] = campuri["10"]  # Batch/lot number
    
    if "21" in campuri:
        result['serial_number'] = campuri["21"]  # Serial number
    
    # Store other AIs
    for ai_code in ["240", "241", "242", "243", "250", "251"]:
        if ai_code in campuri:
            result['other_ais'][ai_code] = campuri[ai_code]
    
    return result
