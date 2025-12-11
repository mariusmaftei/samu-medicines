import React from 'react';
import { useNavigate } from 'react-router-dom';
import styles from './HomePage.module.css';
import scannerImage from '../../assets/images/scanner.png';
import paracetamolImage from '../../assets/images/paracetamol.png';
import nurofenImage from '../../assets/images/nurofen.png';
import acidacetilsaleicilecImage from '../../assets/images/acidacetilsaleicilec.png';
import furazolidonImage from '../../assets/images/furazolidon.png';
import samuLogo from '../../assets/logo/samu-logo.png';
import Carousel from '../../components/Carousel/Carousel';

const HomePage = () => {
  const navigate = useNavigate();
  const medicineImages = [
    { src: paracetamolImage, alt: 'Paracetamol' },
    { src: nurofenImage, alt: 'Nurofen' },
    { src: acidacetilsaleicilecImage, alt: 'Acid Acetilsalicilic' },
    { src: furazolidonImage, alt: 'Furazolidon' },
  ];

  return (
    <div className={styles.container}>
      <main className={styles.main}>
        <section className={styles.titleSection}>
          <img src={samuLogo} alt="SAMU Logo" className={styles.logo} />
          <h1 className={styles.title}>SAMU Medicines</h1>
          <p className={styles.subtitle}>
            Scanează și gestionează medicamentele tale
          </p>
        </section>

        <section className={styles.imagesSection}>
          <img src={scannerImage} alt="Scanner" className={styles.scannerImage} />
          <div className={styles.medImageWrapper}>
            <Carousel images={medicineImages} interval={3000} />
          </div>
        </section>

        <section className={styles.featuresSection}>
          <div className={styles.featuresGrid}>
            <div className={styles.featureItem}>
              <div className={styles.featureIcon}>
                <svg
                  width="48"
                  height="48"
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="2"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                >
                  <polyline points="23 6 13.5 15.5 8.5 10.5 1 18"></polyline>
                  <polyline points="17 6 23 6 23 12"></polyline>
                </svg>
              </div>
              <h3 className={styles.featureTitle}>Rapid</h3>
              <p className={styles.featureText}>
                Scanare instantanee și procesare rapidă
              </p>
            </div>

            <div className={styles.featureItem}>
              <div className={styles.featureIcon}>
                <svg
                  width="48"
                  height="48"
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="2"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                >
                  <path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z"></path>
                </svg>
              </div>
              <h3 className={styles.featureTitle}>Sigur</h3>
              <p className={styles.featureText}>
                Date protejate și gestionare sigură
              </p>
            </div>

            <div className={styles.featureItem}>
              <div className={styles.featureIcon}>
                <svg
                  width="48"
                  height="48"
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="2"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                >
                  <path d="M22 11.08V12a10 10 0 1 1-5.93-9.14"></path>
                  <polyline points="22 4 12 14.01 9 11.01"></polyline>
                </svg>
              </div>
              <h3 className={styles.featureTitle}>Precis</h3>
              <p className={styles.featureText}>
                Recunoaștere precisă a medicamentelor
              </p>
            </div>

            <div className={styles.featureItem}>
              <div className={styles.featureIcon}>
                <svg
                  width="48"
                  height="48"
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="2"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                >
                  <path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"></path>
                  <polyline points="14 2 14 8 20 8"></polyline>
                  <line x1="16" y1="13" x2="8" y2="13"></line>
                  <line x1="16" y1="17" x2="8" y2="17"></line>
                  <polyline points="10 9 9 9 8 9"></polyline>
                </svg>
              </div>
              <h3 className={styles.featureTitle}>Ușor</h3>
              <p className={styles.featureText}>
                Interfață simplă și intuitivă
              </p>
            </div>
          </div>
        </section>

        <section className={styles.scannerSection}>
            <div className={styles.scannerIcon}>
              <svg
                width="64"
                height="64"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="2"
                strokeLinecap="round"
                strokeLinejoin="round"
              >
                <path d="M3 7V5a2 2 0 0 1 2-2h2"></path>
                <path d="M17 3h2a2 2 0 0 1 2 2v2"></path>
                <path d="M21 17v2a2 2 0 0 1-2 2h-2"></path>
                <path d="M7 21H5a2 2 0 0 1-2-2v-2"></path>
                <line x1="7" y1="8" x2="7" y2="16"></line>
                <line x1="12" y1="12" x2="12" y2="12"></line>
                <line x1="17" y1="8" x2="17" y2="16"></line>
              </svg>
            </div>
          <h2 className={styles.cardTitle}>Scanează Medicamentul</h2>
          <button 
            className={styles.primaryButton}
            onClick={() => navigate('/scan')}
          >
            Începe Scanarea
          </button>
        </section>
      </main>
    </div>
  );
};

export default HomePage;

