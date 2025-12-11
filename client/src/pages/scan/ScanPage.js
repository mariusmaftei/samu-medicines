import React, { useState, useEffect, useRef } from 'react';
import styles from './ScanPage.module.css';
import { scanBarcode, getMedicineByBarcode, scanBarcodeUniversal, createMedicine, deleteMedicine, updateMedicine } from '../../services/api';
import ConfirmationModal from '../../components/ConfirmationModal/ConfirmationModal';

const ScanPage = () => {
  const [scannedCode, setScannedCode] = useState('');
  const [medicine, setMedicine] = useState(null);
  const [parsedData, setParsedData] = useState(null);
  const [scanLogs, setScanLogs] = useState([]);
  const [isScanning, setIsScanning] = useState(false);
  const [error, setError] = useState('');
  const [manualForm, setManualForm] = useState({
    name: '',
    expiration_date: '',
    quantity: 1,
    batch: '',
    serial_number: '',
    concentration: '',
    concentration_unit: '',
    pharmaceutical_form: ''
  });
  const [showManualForm, setShowManualForm] = useState(false);
  const [deleteModal, setDeleteModal] = useState({ isOpen: false, medicineId: null, medicineName: '' });
  const scannerRef = useRef(null);

  const hasMissingFields = (resultMedicine, parsed) => {
    const nameMissing = !(resultMedicine?.name || parsed?.gtin_info?.name || parsed?.gtin_info?.brand);
    const expMissing = !(resultMedicine?.expiration_date || parsed?.expiration_date);
    const batchMissing = !(resultMedicine?.batch || parsed?.batch);
    const serialMissing = !(resultMedicine?.serial_number || parsed?.serial_number);
    const concentrationMissing = !resultMedicine?.concentration;
    const formMissing = !resultMedicine?.pharmaceutical_form;
    return nameMissing || expMissing || batchMissing || serialMissing || concentrationMissing || formMissing;
  };

  useEffect(() => {
    const storedLogs = localStorage.getItem('scanLogs');
    if (storedLogs) {
      setScanLogs(JSON.parse(storedLogs));
    }
  }, []);

  const handleScan = async (input) => {
    if (!input || input === scannedCode) return;

    setScannedCode(input);
    setError('');
    setMedicine(null);
    setParsedData(null);

    const timestamp = new Date().toLocaleString('ro-RO');

    try {
      // Use universal barcode scanner for all formats
      const result = await scanBarcodeUniversal(input);
      
      if (result.found || result.created) {
        setMedicine(result.medicine);
        setParsedData({
          ...result.parsed,
          gtin_info: result.gtin_info
        });
        const needsCompletion = hasMissingFields(result.medicine, { ...result.parsed, gtin_info: result.gtin_info });
        if (needsCompletion) {
          setShowManualForm(true);
          setManualForm({
            name: result.medicine?.name || result.gtin_info?.name || result.gtin_info?.brand || '',
            expiration_date: result.medicine?.expiration_date ? result.medicine.expiration_date.split('T')[0] : (result.parsed?.expiration_date || ''),
            quantity: result.medicine?.quantity || 1,
            batch: result.medicine?.batch || result.parsed?.batch || '',
            serial_number: result.medicine?.serial_number || result.parsed?.serial_number || '',
            concentration: result.medicine?.concentration || '',
            concentration_unit: '',
            pharmaceutical_form: result.medicine?.pharmaceutical_form || ''
          });
        } else {
          setShowManualForm(false);
        }
        
        const logEntry = {
          barcode: result.parsed.barcode,
          originalInput: input,
          parsed: result.parsed,
          gtin_info: result.gtin_info,
          medicine: result.medicine,
          timestamp,
          status: result.found ? 'found' : 'created'
        };

        const updatedLogs = [logEntry, ...scanLogs].slice(0, 50);
        setScanLogs(updatedLogs);
        localStorage.setItem('scanLogs', JSON.stringify(updatedLogs));
      } else {
        // Check if we need to show manual form
        const needsManualInput = result.parsed?.barcode && 
                                 (!result.parsed?.expiration_date || 
                                  (!result.gtin_info?.name && !result.gtin_info?.brand));
        
        if (needsManualInput) {
          setShowManualForm(true);
          setManualForm({
            name: result.gtin_info?.name || result.gtin_info?.brand || '',
            expiration_date: result.parsed?.expiration_date || '',
            quantity: 1,
            batch: result.parsed?.batch || '',
            serial_number: result.parsed?.serial_number || '',
            concentration: '',
            pharmaceutical_form: ''
          });
          setParsedData({
            ...result.parsed,
            gtin_info: result.gtin_info
          });
          setError('');
        } else {
          setError(result.message || 'Nu s-a putut procesa codul de bare');
        }
        
        const logEntry = {
          barcode: result.parsed?.barcode || input,
          originalInput: input,
          parsed: result.parsed,
          gtin_info: result.gtin_info,
          medicine: null,
          timestamp,
          status: 'error'
        };

        const updatedLogs = [logEntry, ...scanLogs].slice(0, 50);
        setScanLogs(updatedLogs);
        localStorage.setItem('scanLogs', JSON.stringify(updatedLogs));
      }
    } catch (err) {
      setError(err.message || 'Medicamentul nu a fost găsit în baza de date');

      const logEntry = {
        barcode: input,
        originalInput: input,
        medicine: null,
        timestamp,
        status: 'not_found'
      };

      const updatedLogs = [logEntry, ...scanLogs].slice(0, 50);
      setScanLogs(updatedLogs);
      localStorage.setItem('scanLogs', JSON.stringify(updatedLogs));
    }
  };

  const handleManualInput = (e) => {
    if (e.key === 'Enter' && e.target.value.trim()) {
      handleScan(e.target.value.trim());
      e.target.value = '';
    }
  };

  const clearLogs = () => {
    setScanLogs([]);
    localStorage.removeItem('scanLogs');
  };

  const handleDeleteClick = () => {
    if (medicine && medicine.id) {
      setDeleteModal({
        isOpen: true,
        medicineId: medicine.id,
        medicineName: medicine.name
      });
    }
  };

  const handleDeleteConfirm = async () => {
    try {
      await deleteMedicine(deleteModal.medicineId);
      setMedicine(null);
      setScannedCode('');
      setParsedData(null);
      setError('');
      setDeleteModal({ isOpen: false, medicineId: null, medicineName: '' });
    } catch (err) {
      setError(err.message || 'Nu s-a putut șterge medicamentul');
      setDeleteModal({ isOpen: false, medicineId: null, medicineName: '' });
    }
  };

  const handleManualFormChange = (field, value) => {
    setManualForm(prev => ({
      ...prev,
      [field]: value
    }));
  };

  const handleManualSubmit = async (e) => {
    e.preventDefault();
    
    if (!parsedData?.barcode) {
      setError('Codul de bare lipsește');
      return;
    }

    try {
      const concentrationValue = manualForm.concentration
        ? `${manualForm.concentration}${manualForm.concentration_unit ? manualForm.concentration_unit : ''}`
        : null;

      const medicineData = {
        name: manualForm.name || `Medicine ${parsedData.barcode}`,
        barcode: parsedData.barcode,
        expiration_date: manualForm.expiration_date || null,
        quantity: parseInt(manualForm.quantity) || 1,
        batch: manualForm.batch || null,
        serial_number: manualForm.serial_number || null,
        concentration: concentrationValue,
        pharmaceutical_form: manualForm.pharmaceutical_form || null
      };

      let result;
      if (medicine?.id) {
        result = await updateMedicine(medicine.id, medicineData);
      } else {
        result = await createMedicine(medicineData);
      }
      setMedicine(result);
      setShowManualForm(false);
      setError('');
      
      // Reload medicines to update the list
      const timestamp = new Date().toLocaleString('ro-RO');
      const logEntry = {
        barcode: parsedData.barcode,
        originalInput: scannedCode,
        parsed: parsedData,
        gtin_info: parsedData.gtin_info,
        medicine: result,
        timestamp,
        status: 'created'
      };

      const updatedLogs = [logEntry, ...scanLogs].slice(0, 50);
      setScanLogs(updatedLogs);
      localStorage.setItem('scanLogs', JSON.stringify(updatedLogs));
    } catch (err) {
      setError(err.message || 'Nu s-a putut crea medicamentul');
    }
  };

  return (
    <div className={styles.container}>
      <main className={styles.main}>
        <div className={styles.content}>
        <div className={styles.scannerSection}>
          <div className={styles.scannerCard}>
            <h2 className={styles.sectionTitle}>Scanează Codul de Bare</h2>
            
            <div className={styles.inputSection}>
              <input
                type="text"
                placeholder="Introdu codul de bare manual sau scanează"
                className={styles.barcodeInput}
                onKeyPress={handleManualInput}
              />
            </div>

            {scannedCode && (
              <div className={styles.scannedCode}>
                <p className={styles.codeLabel}>Cod scanat:</p>
                <p className={styles.codeValue}>{scannedCode}</p>
                {parsedData && (
                  <div className={styles.parsedInfo}>
                    <p><strong>Barcode (GTIN):</strong> {parsedData.barcode}</p>
                    {parsedData.barcode_type && (
                      <p><strong>Tip cod:</strong> {parsedData.barcode_type.toUpperCase()}</p>
                    )}
                    {parsedData.expiration_date && (
                      <p><strong>Data expirării:</strong> {parsedData.expiration_date}</p>
                    )}
                    {parsedData.batch && (
                      <p><strong>Lot:</strong> {parsedData.batch}</p>
                    )}
                    {parsedData.serial_number && (
                      <p><strong>Număr Serial:</strong> {parsedData.serial_number}</p>
                    )}
                    {parsedData.gtin_info && parsedData.gtin_info.name && (
                      <p className={styles.gtinName}>
                        <strong>Nume din GTIN:</strong> {parsedData.gtin_info.name}
                        {parsedData.gtin_info.brand && ` (${parsedData.gtin_info.brand})`}
                        {parsedData.gtin_info.source && (
                          <small> - Sursă: {parsedData.gtin_info.source}</small>
                        )}
                      </p>
                    )}
                    {parsedData.gtin_info && !parsedData.gtin_info.name && (
                      <p className={styles.gtinInfo}>
                        <strong>GTIN:</strong> {parsedData.barcode} - Numele produsului nu a fost găsit în bazele de date publice
                      </p>
                    )}
                  </div>
                )}
              </div>
            )}

            {error && !showManualForm && (
              <div className={styles.errorMessage}>
                <i className="fas fa-exclamation-triangle"></i>
                {error}
              </div>
            )}

            {showManualForm && parsedData && (
              <form className={styles.manualForm} onSubmit={handleManualSubmit}>
                <h3 className={styles.formTitle}>
                  <i className="fas fa-edit"></i>
                  Completează Informațiile Lipsă
                </h3>
                <p className={styles.formDescription}>
                  Unele informații nu au putut fi extrase automat. Te rugăm să completezi manual:
                </p>
                
                <div className={styles.formGroup}>
                  <label htmlFor="name">
                    <i className="fas fa-tag"></i>
                    Nume Medicament <span className={styles.required}>*</span>
                  </label>
                  <input
                    type="text"
                    id="name"
                    value={manualForm.name}
                    onChange={(e) => handleManualFormChange('name', e.target.value)}
                    placeholder="Introdu numele medicamentului"
                    required
                    className={styles.formInput}
                  />
                </div>

                <div className={styles.formGroup}>
                  <label htmlFor="expiration_date">
                    <i className="fas fa-calendar-alt"></i>
                    Data Expirării
                  </label>
                  <input
                    type="date"
                    id="expiration_date"
                    value={manualForm.expiration_date}
                    onChange={(e) => handleManualFormChange('expiration_date', e.target.value)}
                    className={styles.formInput}
                  />
                </div>

                <div className={styles.formRow}>
                  <div className={styles.formGroup}>
                    <label htmlFor="quantity">
                      <i className="fas fa-cubes"></i>
                      Cantitate
                    </label>
                    <input
                      type="number"
                      id="quantity"
                      value={manualForm.quantity}
                      onChange={(e) => handleManualFormChange('quantity', e.target.value)}
                      min="1"
                      className={styles.formInput}
                    />
                  </div>

                  <div className={styles.formGroup}>
                    <label htmlFor="batch">
                      <i className="fas fa-barcode"></i>
                      Lot
                    </label>
                    <input
                      type="text"
                      id="batch"
                      value={manualForm.batch}
                      onChange={(e) => handleManualFormChange('batch', e.target.value)}
                      placeholder="Număr lot"
                      className={styles.formInput}
                    />
                  </div>
                </div>

                <div className={styles.formRow}>
                  <div className={styles.formGroup}>
                    <label htmlFor="serial_number">
                      <i className="fas fa-hashtag"></i>
                      Număr Serial
                    </label>
                    <input
                      type="text"
                      id="serial_number"
                      value={manualForm.serial_number}
                      onChange={(e) => handleManualFormChange('serial_number', e.target.value)}
                      placeholder="Introduce numărul de serie (opțional)"
                      className={styles.formInput}
                    />
                  </div>

                  <div className={styles.formGroup}>
                    <label htmlFor="concentration">
                      <i className="fas fa-vial"></i>
                      Concentrație
                    </label>
                    <div className={styles.inlineRow}>
                      <input
                        type="text"
                        id="concentration"
                        value={manualForm.concentration}
                        onChange={(e) => handleManualFormChange('concentration', e.target.value)}
                        placeholder="Ex: 10 (opțional)"
                        className={styles.formInput}
                      />
                      <select
                        value={manualForm.concentration_unit}
                        onChange={(e) => handleManualFormChange('concentration_unit', e.target.value)}
                        className={styles.formInput}
                      >
                        <option value="">Unitate</option>
                        <option value="mg">mg</option>
                        <option value="ml">ml</option>
                      </select>
                    </div>
                  </div>
                </div>

                <div className={styles.formGroup}>
                  <label htmlFor="pharmaceutical_form">
                    <i className="fas fa-capsules"></i>
                    Formă farmaceutică
                  </label>
                  <select
                    id="pharmaceutical_form"
                    value={manualForm.pharmaceutical_form}
                    onChange={(e) => handleManualFormChange('pharmaceutical_form', e.target.value)}
                    className={styles.formInput}
                  >
                    <option value="">Selectează (opțional)</option>
                    <option value="fiole">Fiole</option>
                    <option value="comprimate">Comprimate</option>
                  </select>
                </div>

                <div className={styles.formActions}>
                  <button type="submit" className={styles.submitButton}>
                    <i className="fas fa-check-circle"></i>
                    Confirmă și salvează
                  </button>
                  <button 
                    type="button" 
                    className={styles.cancelButton}
                    onClick={() => {
                      setShowManualForm(false);
                      setError('');
                    }}
                  >
                    <i className="fas fa-forward"></i>
                    Omite pentru acum
                  </button>
                </div>
              </form>
            )}

            {medicine && (
              <div className={styles.medicineResult}>
                <div className={styles.medicineHeader}>
                  <h3 className={styles.medicineName}>
                    <i className="fas fa-pills"></i>
                    {medicine.name}
                  </h3>
                  <button 
                    className={styles.deleteButton}
                    onClick={handleDeleteClick}
                    title="Șterge medicamentul"
                  >
                    <i className="fas fa-trash-alt"></i>
                  </button>
                </div>
                <div className={styles.medicineDetails}>
                  <p><strong>Cod de bare:</strong> {medicine.barcode}</p>
                  {medicine.expiration_date && (
                    <p><strong>Data expirării:</strong> {new Date(medicine.expiration_date).toLocaleDateString('ro-RO')}</p>
                  )}
                  <p><strong>Cantitate:</strong> {medicine.quantity}</p>
                  {medicine.batch && (
                    <p><strong>Lot:</strong> {medicine.batch}</p>
                  )}
                  {medicine.serial_number && (
                    <p><strong>Număr Serial:</strong> {medicine.serial_number}</p>
                  )}
                  {medicine.concentration && (
                    <p><strong>Concentrație:</strong> {medicine.concentration}</p>
                  )}
                  {medicine.pharmaceutical_form && (
                    <p><strong>Formă farmaceutică:</strong> {medicine.pharmaceutical_form}</p>
                  )}
                  {medicine.created && (
                    <p className={styles.createdBadge}>
                      <i className="fas fa-check-circle"></i>
                      Medicament creat în baza de date
                    </p>
                  )}
                </div>
              </div>
            )}
          </div>
        </div>

        <div className={styles.logsSection}>
          <div className={styles.logsHeader}>
            <h2 className={styles.sectionTitle}>Istoric Scans</h2>
            {scanLogs.length > 0 && (
              <button className={styles.clearButton} onClick={clearLogs}>
                <i className="fas fa-trash-alt"></i>
                Șterge Istoric
              </button>
            )}
          </div>

          <div className={styles.logsList}>
            {scanLogs.length === 0 ? (
              <p className={styles.noLogs}>Nu există scans încă</p>
            ) : (
              scanLogs.map((log, index) => (
                <div key={index} className={styles.logItem}>
                  <div className={styles.logHeader}>
                    <span className={styles.logBarcode}>{log.barcode}</span>
                    <span className={styles.logTime}>{log.timestamp}</span>
                  </div>
                  {log.medicine ? (
                    <div className={styles.logMedicine}>
                      <span className={log.status === 'created' ? styles.logStatusCreated : styles.logStatusFound}>
                        <i className={`fas ${log.status === 'created' ? 'fa-plus-circle' : 'fa-check-circle'}`}></i>
                        {log.status === 'created' ? 'Creat' : 'Găsit'}
                      </span>
                      <span className={styles.logMedicineName}>{log.medicine.name}</span>
                    </div>
                  ) : (
                    <div className={styles.logMedicine}>
                      <span className={styles.logStatusNotFound}>
                        <i className="fas fa-times-circle"></i>
                        {log.status === 'error' ? 'Eroare' : 'Nu găsit'}
                      </span>
                    </div>
                  )}
                  {log.parsed && (
                    <div className={styles.logParsed}>
                      <small>Barcode: {log.parsed.barcode || 'N/A'}</small>
                      {log.parsed.expiration_date && (
                        <small>Exp: {log.parsed.expiration_date}</small>
                      )}
                      {log.parsed.batch && (
                        <small>Lot: {log.parsed.batch}</small>
                      )}
                      {log.parsed.serial_number && (
                        <small>SN: {log.parsed.serial_number}</small>
                      )}
                    </div>
                  )}
                </div>
              ))
            )}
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
    </div>
  );
};

export default ScanPage;

