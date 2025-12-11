const API_BASE_URL = 'http://localhost:8080/api';

export const getMedicines = async () => {
  const response = await fetch(`${API_BASE_URL}/medicines`);
  if (!response.ok) {
    throw new Error('Failed to fetch medicines');
  }
  return response.json();
};

export const getMedicineById = async (id) => {
  const response = await fetch(`${API_BASE_URL}/medicines/${id}`);
  if (!response.ok) {
    throw new Error('Failed to fetch medicine');
  }
  return response.json();
};

export const getMedicineByBarcode = async (barcode) => {
  const response = await fetch(`${API_BASE_URL}/medicines/barcode/${barcode}`);
  if (!response.ok) {
    if (response.status === 404) {
      throw new Error('Medicine not found');
    }
    throw new Error('Failed to fetch medicine');
  }
  return response.json();
};

export const createMedicine = async (medicineData) => {
  const response = await fetch(`${API_BASE_URL}/medicines`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
    },
    body: JSON.stringify(medicineData),
  });
  if (!response.ok) {
    throw new Error('Failed to create medicine');
  }
  return response.json();
};

export const updateMedicine = async (id, medicineData) => {
  const response = await fetch(`${API_BASE_URL}/medicines/${id}`, {
    method: 'PUT',
    headers: {
      'Content-Type': 'application/json',
    },
    body: JSON.stringify(medicineData),
  });
  if (!response.ok) {
    throw new Error('Failed to update medicine');
  }
  return response.json();
};

export const deleteMedicine = async (id) => {
  const response = await fetch(`${API_BASE_URL}/medicines/${id}`, {
    method: 'DELETE',
  });
  if (!response.ok) {
    throw new Error('Failed to delete medicine');
  }
  return response.json();
};

export const scanBarcode = async (barcode) => {
  try {
    return await getMedicineByBarcode(barcode);
  } catch (error) {
    throw error;
  }
};

export const scanBarcodeUniversal = async (barcode, name = null) => {
  const response = await fetch(`${API_BASE_URL}/scan/barcode`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({
      barcode: barcode,
      name: name
    }),
  });
  
  if (!response.ok) {
    const error = await response.json();
    throw new Error(error.error || 'Failed to scan barcode');
  }
  
  return response.json();
};

export const scanDataMatrix = async (datamatrix, name = null) => {
  // Use universal scanner for DataMatrix too
  return scanBarcodeUniversal(datamatrix, name);
};

