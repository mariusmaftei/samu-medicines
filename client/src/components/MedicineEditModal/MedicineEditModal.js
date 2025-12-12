import React, { useEffect, useState } from 'react';
import Modal from '../Modal/Modal';
import styles from './MedicineEditModal.module.css';

const emptyForm = {
  name: '',
  barcode: '',
  serial_number: '',
  expiration_date: '',
  quantity: '',
  batch: '',
  concentration: '',
  pharmaceutical_form: ''
};

const MedicineEditModal = ({ isOpen, medicine, saving, error, onClose, onSave }) => {
  const [form, setForm] = useState(emptyForm);

  useEffect(() => {
    if (medicine) {
      setForm({
        name: medicine.name || '',
        barcode: medicine.barcode || '',
        serial_number: medicine.serial_number || '',
        expiration_date: medicine.expiration_date ? medicine.expiration_date.split('T')[0] : '',
        quantity: medicine.quantity ?? '',
        batch: medicine.batch || '',
        concentration: medicine.concentration || '',
        pharmaceutical_form: medicine.pharmaceutical_form || ''
      });
    } else {
      setForm(emptyForm);
    }
  }, [medicine, isOpen]);

  const handleChange = (field, value) => {
    setForm((prev) => ({ ...prev, [field]: value }));
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    onSave(form);
  };

  return (
    <Modal isOpen={isOpen} onClose={onClose} size="large">
      <div className={styles.header}>
        <h2>Editează medicament</h2>
      </div>

      {error && <div className={styles.error}>{error}</div>}

      <form className={styles.form} onSubmit={handleSubmit}>
        <div className={styles.formRow}>
          <div className={styles.formGroup}>
            <label>Nume</label>
            <input
              type="text"
              value={form.name}
              onChange={(e) => handleChange('name', e.target.value)}
              required
            />
          </div>
          <div className={styles.formGroup}>
            <label>PC/GTIN</label>
            <input
              type="text"
              value={form.barcode}
              onChange={(e) => handleChange('barcode', e.target.value)}
              required
            />
          </div>
        </div>

        <div className={styles.formRow}>
          <div className={styles.formGroup}>
            <label>SN</label>
            <input
              type="text"
              value={form.serial_number}
              onChange={(e) => handleChange('serial_number', e.target.value)}
            />
          </div>
          <div className={styles.formGroup}>
            <label>Data expirării</label>
            <input
              type="date"
              value={form.expiration_date}
              onChange={(e) => handleChange('expiration_date', e.target.value)}
            />
          </div>
        </div>

        <div className={styles.formRow}>
          <div className={styles.formGroup}>
            <label>Cantitate</label>
            <input
              type="number"
              min="0"
              value={form.quantity}
              onChange={(e) => handleChange('quantity', e.target.value)}
            />
          </div>
          <div className={styles.formGroup}>
            <label>Lot</label>
            <input
              type="text"
              value={form.batch}
              onChange={(e) => handleChange('batch', e.target.value)}
            />
          </div>
        </div>

        <div className={styles.formRow}>
          <div className={styles.formGroup}>
            <label>Concentrație</label>
            <input
              type="text"
              value={form.concentration}
              onChange={(e) => handleChange('concentration', e.target.value)}
            />
          </div>
          <div className={styles.formGroup}>
            <label>Formă farmaceutică</label>
            <input
              type="text"
              value={form.pharmaceutical_form}
              onChange={(e) => handleChange('pharmaceutical_form', e.target.value)}
            />
          </div>
        </div>

        <div className={styles.actions}>
          <button type="button" className={styles.cancelButton} onClick={onClose} disabled={saving}>
            Anulează
          </button>
          <button type="submit" className={styles.saveButton} disabled={saving}>
            {saving ? 'Se salvează...' : 'Salvează'}
          </button>
        </div>
      </form>
    </Modal>
  );
};

export default MedicineEditModal;


