import React from 'react';
import Modal from '../Modal/Modal';
import styles from './ConfirmationModal.module.css';

const ConfirmationModal = ({ 
  isOpen, 
  onClose, 
  onConfirm, 
  title = 'Confirmare',
  message = 'Ești sigur că vrei să continui?',
  confirmText = 'Confirmă',
  cancelText = 'Anulează',
  type = 'danger' // 'danger', 'warning', 'info'
}) => {
  if (!isOpen) return null;

  const handleConfirm = () => {
    onConfirm();
    onClose();
  };

  return (
    <Modal isOpen={isOpen} onClose={onClose} size="small">
      <div className={styles.content}>
        <div className={`${styles.iconWrapper} ${styles[type]}`}>
          {type === 'danger' && <i className="fas fa-exclamation-triangle"></i>}
          {type === 'warning' && <i className="fas fa-exclamation-circle"></i>}
          {type === 'info' && <i className="fas fa-info-circle"></i>}
        </div>
        
        <h2 className={styles.title}>{title}</h2>
        <p className={styles.message}>{message}</p>
        
        <div className={styles.actions}>
          <button 
            className={styles.cancelButton} 
            onClick={onClose}
          >
            <i className="fas fa-times"></i>
            {cancelText}
          </button>
          <button 
            className={`${styles.confirmButton} ${styles[type]}`}
            onClick={handleConfirm}
          >
            <i className="fas fa-check"></i>
            {confirmText}
          </button>
        </div>
      </div>
    </Modal>
  );
};

export default ConfirmationModal;

