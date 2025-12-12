const API_BASE_URL = 'http://localhost:8080/api';

export const getMedicines = async () => {
  const response = await fetch(`${API_BASE_URL}/medicines`, {
    credentials: 'include',
  });
  if (!response.ok) {
    if (response.status === 401) {
      throw new Error('Authentication required');
    }
    throw new Error('Failed to fetch medicines');
  }
  return response.json();
};

export const getMedicineById = async (id) => {
  const response = await fetch(`${API_BASE_URL}/medicines/${id}`, {
    credentials: 'include',
  });
  if (!response.ok) {
    if (response.status === 401) {
      throw new Error('Authentication required');
    }
    throw new Error('Failed to fetch medicine');
  }
  return response.json();
};

export const getMedicineByBarcode = async (barcode) => {
  const response = await fetch(`${API_BASE_URL}/medicines/barcode/${barcode}`, {
    credentials: 'include',
  });
  if (!response.ok) {
    if (response.status === 401) {
      throw new Error('Authentication required');
    }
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
    credentials: 'include',
    body: JSON.stringify(medicineData),
  });
  if (!response.ok) {
    if (response.status === 401) {
      throw new Error('Authentication required');
    }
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
    credentials: 'include',
    body: JSON.stringify(medicineData),
  });
  if (!response.ok) {
    if (response.status === 401) {
      throw new Error('Authentication required');
    }
    throw new Error('Failed to update medicine');
  }
  return response.json();
};

export const deleteMedicine = async (id) => {
  const response = await fetch(`${API_BASE_URL}/medicines/${id}`, {
    method: 'DELETE',
    credentials: 'include',
  });
  if (!response.ok) {
    if (response.status === 401) {
      throw new Error('Authentication required');
    }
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
    credentials: 'include',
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

// Auth API functions
export const register = async (username, email, password) => {
  const response = await fetch(`${API_BASE_URL}/auth/register`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
    },
    credentials: 'include',
    body: JSON.stringify({ username, email, password }),
  });
  
  if (!response.ok) {
    const error = await response.json();
    throw new Error(error.error || 'Registration failed');
  }
  
  return response.json();
};

export const login = async (username, password) => {
  const response = await fetch(`${API_BASE_URL}/auth/login`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
    },
    credentials: 'include',
    body: JSON.stringify({ username, password }),
  });
  
  if (!response.ok) {
    const error = await response.json();
    throw new Error(error.error || 'Login failed');
  }
  
  return response.json();
};

export const logout = async () => {
  const response = await fetch(`${API_BASE_URL}/auth/logout`, {
    method: 'POST',
    credentials: 'include',
  });
  
  if (!response.ok) {
    throw new Error('Logout failed');
  }
  
  return response.json();
};

export const checkAuth = async () => {
  const response = await fetch(`${API_BASE_URL}/auth/check`, {
    method: 'GET',
    credentials: 'include',
  });
  
  if (!response.ok) {
    return { authenticated: false };
  }
  
  return response.json();
};

