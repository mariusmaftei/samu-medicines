import React, { useState, useEffect, useCallback } from 'react';
import { getMedicines, deleteMedicine, updateMedicine } from '../../services/api';
import ConfirmationModal from '../../components/ConfirmationModal/ConfirmationModal';
import MedicineEditModal from '../../components/MedicineEditModal/MedicineEditModal';
import styles from './MedicinesPage.module.css';

const MedicinesPage = () => {
  const [medicines, setMedicines] = useState([]);
  const [filteredMedicines, setFilteredMedicines] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [filters, setFilters] = useState({
    name: '',
    barcode: '',
    expirationDate: '',
    quantity: '',
    batch: '',
    serial_number: '',
    concentration: '',
    pharmaceutical_form: ''
  });
  const [sortConfig, setSortConfig] = useState({ key: null, direction: 'asc' });
  const [deleteModal, setDeleteModal] = useState({ isOpen: false, medicineId: null, medicineName: '' });
  const [editModal, setEditModal] = useState({ isOpen: false, medicine: null, saving: false, error: '' });

  const loadMedicines = async () => {
    try {
      setLoading(true);
      const data = await getMedicines();
      setMedicines(data);
      setFilteredMedicines(data);
    } catch (err) {
      setError('Nu s-au putut încărca medicamentele');
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadMedicines();
  }, []);

  const applyFilters = useCallback(() => {
    let filtered = [...medicines];

    if (filters.name) {
      filtered = filtered.filter(m =>
        m.name.toLowerCase().includes(filters.name.toLowerCase())
      );
    }

    if (filters.barcode) {
      filtered = filtered.filter(m =>
        m.barcode.includes(filters.barcode)
      );
    }

    if (filters.expirationDate) {
      filtered = filtered.filter(m => {
        if (!m.expiration_date) return false;
        const expDate = new Date(m.expiration_date).toISOString().split('T')[0];
        return expDate === filters.expirationDate;
      });
    }

    if (filters.quantity) {
      filtered = filtered.filter(m =>
        m.quantity.toString().includes(filters.quantity)
      );
    }

    if (filters.batch) {
      filtered = filtered.filter(m =>
        (m.batch || '').toLowerCase().includes(filters.batch.toLowerCase())
      );
    }

    if (filters.serial_number) {
      filtered = filtered.filter(m =>
        (m.serial_number || '').toLowerCase().includes(filters.serial_number.toLowerCase())
      );
    }

    if (filters.concentration) {
      filtered = filtered.filter(m =>
        (m.concentration || '').toLowerCase().includes(filters.concentration.toLowerCase())
      );
    }

    if (filters.pharmaceutical_form) {
      filtered = filtered.filter(m =>
        (m.pharmaceutical_form || '').toLowerCase().includes(filters.pharmaceutical_form.toLowerCase())
      );
    }

    // Apply sorting
    if (sortConfig.key) {
      filtered.sort((a, b) => {
        let aVal = a[sortConfig.key];
        let bVal = b[sortConfig.key];

        if (sortConfig.key === 'expiration_date') {
          aVal = aVal ? new Date(aVal) : new Date(0);
          bVal = bVal ? new Date(bVal) : new Date(0);
        }

        if (aVal < bVal) {
          return sortConfig.direction === 'asc' ? -1 : 1;
        }
        if (aVal > bVal) {
          return sortConfig.direction === 'asc' ? 1 : -1;
        }
        return 0;
      });
    }

    setFilteredMedicines(filtered);
  }, [medicines, filters, sortConfig]);

  useEffect(() => {
    applyFilters();
  }, [applyFilters]);

  const handleSort = (key) => {
    let direction = 'asc';
    if (sortConfig.key === key && sortConfig.direction === 'asc') {
      direction = 'desc';
    }
    setSortConfig({ key, direction });
  };

  const handleDeleteClick = (id, name) => {
    setDeleteModal({
      isOpen: true,
      medicineId: id,
      medicineName: name
    });
  };

  const handleDeleteConfirm = async () => {
    if (!deleteModal.medicineId) return;

    try {
      await deleteMedicine(deleteModal.medicineId);
      await loadMedicines();
      setDeleteModal({ isOpen: false, medicineId: null, medicineName: '' });
    } catch (err) {
      setError('Nu s-a putut șterge medicamentul');
      console.error(err);
      setDeleteModal({ isOpen: false, medicineId: null, medicineName: '' });
    }
  };

  const handleEditClick = (medicine) => {
    setEditModal({
      isOpen: true,
      medicine,
      saving: false,
      error: ''
    });
  };

  const handleEditClose = () => {
    setEditModal({
      isOpen: false,
      medicine: null,
      saving: false,
      error: ''
    });
  };

  const handleEditSave = async (updatedData) => {
    if (!editModal.medicine) return;
    try {
      setEditModal((prev) => ({ ...prev, saving: true, error: '' }));
      await updateMedicine(editModal.medicine.id, updatedData);
      await loadMedicines();
      handleEditClose();
    } catch (err) {
      console.error(err);
      setEditModal((prev) => ({
        ...prev,
        saving: false,
        error: 'Nu s-a putut actualiza medicamentul'
      }));
    }
  };

  const handleFilterChange = (field, value) => {
    setFilters(prev => ({
      ...prev,
      [field]: value
    }));
  };

  const clearFilters = () => {
    setFilters({
      name: '',
      barcode: '',
      expirationDate: '',
      quantity: '',
      batch: '',
      serial_number: '',
      concentration: '',
      pharmaceutical_form: ''
    });
  };

  const formatDate = (dateString) => {
    if (!dateString) return '-';
    return new Date(dateString).toLocaleDateString('ro-RO');
  };

  const renderColGroup = () => (
    <colgroup>
      <col className={styles.colId} />
      <col className={styles.colName} />
      <col className={styles.colBarcode} />
      <col className={styles.colSerial} />
      <col className={styles.colExpiry} />
      <col className={styles.colQty} />
      <col className={styles.colLot} />
      <col className={styles.colConc} />
      <col className={styles.colForm} />
      <col className={styles.colActions} />
    </colgroup>
  );

  if (loading) {
    return (
      <div className={styles.container}>
        <div className={styles.centeredSpinner}>
          <div className={styles.loading}>Se încarcă...</div>
        </div>
      </div>
    );
  }

  return (
    <div className={styles.container}>
      <main className={styles.main}>
        <div className={styles.content}>
          <div className={styles.headerRow}>
            <h1 className={styles.title}>Medicamente</h1>
            <div className={styles.headerActions}>
              <div className={styles.count}>
                Afișare: {filteredMedicines.length} / {medicines.length} medicamente
              </div>
            </div>
          </div>

          {error && <div className={styles.error}>{error}</div>}

          <div className={styles.tableContainer}>
        <div className={styles.tableHeaderWrapper}>
          <table className={`${styles.table} ${styles.tableHeadOnly}`}>
            {renderColGroup()}
            <thead>
              <tr>
                <th onClick={() => handleSort('id')} className={`${styles.sortable} ${styles.colId}`}>
                  ID {sortConfig.key === 'id' && (sortConfig.direction === 'asc' ? '↑' : '↓')}
                </th>
                <th onClick={() => handleSort('name')} className={`${styles.sortable} ${styles.colName}`}>
                  Nume {sortConfig.key === 'name' && (sortConfig.direction === 'asc' ? '↑' : '↓')}
                </th>
                <th onClick={() => handleSort('barcode')} className={`${styles.sortable} ${styles.colBarcode}`}>
                  PC/GTIN {sortConfig.key === 'barcode' && (sortConfig.direction === 'asc' ? '↑' : '↓')}
                </th>
                <th onClick={() => handleSort('serial_number')} className={`${styles.sortable} ${styles.colSerial}`}>
                  SN {sortConfig.key === 'serial_number' && (sortConfig.direction === 'asc' ? '↑' : '↓')}
                </th>
                <th onClick={() => handleSort('expiration_date')} className={`${styles.sortable} ${styles.colExpiry}`}>
                  Data expirării {sortConfig.key === 'expiration_date' && (sortConfig.direction === 'asc' ? '↑' : '↓')}
                </th>
                <th onClick={() => handleSort('quantity')} className={`${styles.sortable} ${styles.colQty}`}>
                  Cantitate {sortConfig.key === 'quantity' && (sortConfig.direction === 'asc' ? '↑' : '↓')}
                </th>
                <th className={styles.colLot}>Lot</th>
                <th className={styles.colConc}>Concentrație</th>
                <th className={styles.colForm}>Formă</th>
                <th className={styles.colActions}>Acțiuni</th>
              </tr>
              <tr className={styles.filterHeader}>
                <th></th>
                <th>
                  <input
                    type="text"
                    placeholder="Filtru nume"
                    value={filters.name}
                    onChange={(e) => handleFilterChange('name', e.target.value)}
                    className={styles.filterInput}
                  />
                </th>
                <th>
                  <input
                    type="text"
                    placeholder="Filtru PC/GTIN"
                    value={filters.barcode}
                    onChange={(e) => handleFilterChange('barcode', e.target.value)}
                    className={styles.filterInput}
                  />
                </th>
                <th>
                  <input
                    type="text"
                    placeholder="Filtru SN"
                    value={filters.serial_number}
                    onChange={(e) => handleFilterChange('serial_number', e.target.value)}
                    className={styles.filterInput}
                  />
                </th>
                <th>
                  <input
                    type="date"
                    value={filters.expirationDate}
                    onChange={(e) => handleFilterChange('expirationDate', e.target.value)}
                    className={styles.filterInput}
                  />
                </th>
                <th>
                  <input
                    type="text"
                    placeholder="Filtru cant."
                    value={filters.quantity}
                    onChange={(e) => handleFilterChange('quantity', e.target.value)}
                    className={styles.filterInput}
                  />
                </th>
                <th>
                  <input
                    type="text"
                    placeholder="Filtru lot"
                    value={filters.batch}
                    onChange={(e) => handleFilterChange('batch', e.target.value)}
                    className={styles.filterInput}
                  />
                </th>
                <th>
                  <input
                    type="text"
                    placeholder="Filtru conc."
                    value={filters.concentration}
                    onChange={(e) => handleFilterChange('concentration', e.target.value)}
                    className={styles.filterInput}
                  />
                </th>
                <th>
                  <input
                    type="text"
                    placeholder="Filtru formă"
                    value={filters.pharmaceutical_form}
                    onChange={(e) => handleFilterChange('pharmaceutical_form', e.target.value)}
                    className={styles.filterInput}
                  />
                </th>
                <th className={styles.colActions}>
                  <button onClick={clearFilters} className={styles.filterClearButton} title="Șterge filtrele">
                    <i className="fas fa-filter-circle-xmark"></i>
                  </button>
                </th>
              </tr>
            </thead>
          </table>
        </div>
        <div className={styles.tableGap}></div>
        <div className={styles.tableWrapper}>
          <table className={styles.table}>
            {renderColGroup()}
            <tbody>
              {filteredMedicines.length === 0 ? (
                <tr>
                  <td colSpan="10" className={styles.noData}>
                    Nu există medicamente
                  </td>
                </tr>
              ) : (
                filteredMedicines.map((medicine) => (
                  <tr key={medicine.id}>
                    <td className={`${styles.cellId} ${styles.colId}`}>{medicine.id}</td>
                    <td className={styles.colName}>{medicine.name}</td>
                    <td className={`${styles.cellMono} ${styles.colBarcode}`}>{medicine.barcode}</td>
                    <td className={`${styles.cellMono} ${styles.colSerial}`}>{medicine.serial_number || '-'}</td>
                    <td className={`${styles.cellCenter} ${styles.colExpiry}`}>{formatDate(medicine.expiration_date)}</td>
                    <td className={`${styles.cellCenter} ${styles.colQty}`}>{medicine.quantity}</td>
                    <td className={`${styles.cellMono} ${styles.colLot}`}>{medicine.batch || '-'}</td>
                    <td className={`${styles.cellMono} ${styles.colConc}`}>{medicine.concentration || '-'}</td>
                    <td className={`${styles.cellCenter} ${styles.colForm}`}>{medicine.pharmaceutical_form || '-'}</td>
                  <td className={styles.colActions}>
                    <div className={styles.actionButtons}>
                      <button
                        onClick={() => handleEditClick(medicine)}
                        className={styles.editButton}
                        title="Editează"
                      >
                        <i className="fas fa-pen"></i>
                      </button>
                      <button
                        onClick={() => handleDeleteClick(medicine.id, medicine.name)}
                        className={styles.deleteButton}
                        title="Șterge"
                      >
                        <i className="fas fa-trash-alt"></i>
                      </button>
                    </div>
                  </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
        </div>
        </div>
      </main>

      <ConfirmationModal
        isOpen={deleteModal.isOpen}
        onClose={() => setDeleteModal({ isOpen: false, medicineId: null, medicineName: '' })}
        onConfirm={handleDeleteConfirm}
        type="danger"
        title="Șterge Medicament"
        message={`Ești sigur că vrei să ștergi medicamentul "${deleteModal.medicineName}"? Această acțiune nu poate fi anulată.`}
        confirmText="Șterge"
        cancelText="Anulează"
      />

      <MedicineEditModal
        isOpen={editModal.isOpen}
        medicine={editModal.medicine}
        saving={editModal.saving}
        error={editModal.error}
        onClose={handleEditClose}
        onSave={handleEditSave}
      />
    </div>
  );
};

export default MedicinesPage;

