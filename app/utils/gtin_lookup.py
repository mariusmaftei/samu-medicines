import requests
from typing import Optional, Dict

def lookup_gtin(gtin: str) -> Optional[Dict[str, str]]:
    """
    Look up product information by GTIN using multiple APIs
    
    Args:
        gtin: Global Trade Item Number (barcode)
    
    Returns:
        Dictionary with product information or None if not found
    """
    try:
        # Try UPCitemdb API (free, no auth required)
        url = f"https://api.upcitemdb.com/prod/trial/lookup"
        params = {"upc": gtin}
        
        response = requests.get(url, params=params, timeout=5)
        
        if response.status_code == 200:
            data = response.json()
            
            if data.get('code') == 'OK' and data.get('items'):
                item = data['items'][0]
                name = item.get('title', '')
                if name:
                    return {
                        'name': name,
                        'brand': item.get('brand', ''),
                        'description': item.get('description', ''),
                        'category': item.get('category', ''),
                        'source': 'upcitemdb'
                    }
        
        # Try Open Food Facts API (good for medicines in some regions)
        url2 = f"https://world.openfoodfacts.org/api/v0/product/{gtin}.json"
        response2 = requests.get(url2, timeout=5)
        
        if response2.status_code == 200:
            data2 = response2.json()
            if data2.get('status') == 1 and data2.get('product'):
                product = data2['product']
                name = product.get('product_name', '') or product.get('product_name_en', '') or product.get('product_name_ro', '')
                if name:
                    return {
                        'name': name,
                        'brand': product.get('brands', ''),
                        'description': product.get('generic_name', ''),
                        'category': product.get('categories', ''),
                        'source': 'openfoodfacts'
                    }
        
        # Try Barcode Lookup API
        url3 = f"https://api.barcodelookup.com/v3/products"
        headers = {"Authorization": "Bearer YOUR_API_KEY"}  # Would need API key
        # Skipping for now as it requires API key
        
        # Try GS1 Company Prefix lookup (for company info)
        # Extract company prefix (first 7-9 digits typically)
        company_prefix = gtin[:7]  # Common length for company prefix
        
        # Try Romanian medicine database or other sources
        # For now, return None if no product name found
        # The system will use a default name
        
        return None
    except Exception as e:
        print(f"GTIN lookup error: {str(e)}")
        return None

def get_company_info_from_gtin(gtin: str) -> Optional[Dict[str, str]]:
    """
    Get company information from GTIN (if product name not available)
    This can help identify the manufacturer
    """
    # This would typically require GS1 API access
    # For now, we can return None or use a lookup table
    # Common pharmaceutical company prefixes could be stored locally
    return None

