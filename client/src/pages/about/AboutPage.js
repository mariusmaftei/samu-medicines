import React from 'react';
import styles from './AboutPage.module.css';

const AboutPage = () => {

  return (
    <div className={styles.container}>
      <main className={styles.main}>
        <div className={styles.content}>
          <h1 className={styles.title}>Despre SAMU Medicines</h1>
        <section className={styles.section}>
          <div className={styles.iconWrapper}>
            <i className="fas fa-heartbeat"></i>
          </div>
          <h2 className={styles.sectionTitle}>Despre Aplicație</h2>
          <p className={styles.description}>
            SAMU-Medicines este o aplicație modernă de gestionare a medicamentelor, 
            dezvoltată pentru a facilita scanarea, urmărirea și administrarea 
            medicamentelor într-un mod eficient și sigur. Aplicația permite utilizatorilor 
            să scaneze codurile de bare ale medicamentelor și să le adauge automat în baza 
            de date, cu informații complete despre data expirării, lotul de producție și 
            alte detalii importante.
          </p>
        </section>

        <section className={styles.section}>
          <div className={styles.iconWrapper}>
            <i className="fas fa-star"></i>
          </div>
          <h2 className={styles.sectionTitle}>Funcționalități Principale</h2>
          <div className={styles.featuresList}>
            <div className={styles.featureItem}>
              <i className="fas fa-qrcode"></i>
              <div>
                <h3>Scanare Avansată</h3>
                <p>
                  Suportă multiple formate de coduri de bare: DataMatrix GS1, EAN-13, UPC-A, 
                  EAN-8 și GTIN-14. Extrage automat informații precum GTIN, data expirării 
                  și numărul lotului din codurile DataMatrix.
                </p>
              </div>
            </div>

            <div className={styles.featureItem}>
              <i className="fas fa-database"></i>
              <div>
                <h3>Identificare Automată</h3>
                <p>
                  Căutare automată a numelui medicamentului folosind GTIN în bazele de date 
                  publice (UPCitemdb, Open Food Facts). Dacă numele nu este găsit, aplicația 
                  identifică producătorul pe baza prefixului GTIN.
                </p>
              </div>
            </div>

            <div className={styles.featureItem}>
              <i className="fas fa-table"></i>
              <div>
                <h3>Gestionare Completă</h3>
                <p>
                  Interfață similară cu Excel pentru vizualizarea, filtrarea și sortarea 
                  medicamentelor. Poți filtra după nume, cod de bare, data expirării sau 
                  cantitate, și șterge medicamentele care nu mai sunt necesare.
                </p>
              </div>
            </div>

            <div className={styles.featureItem}>
              <i className="fas fa-shield-alt"></i>
              <div>
                <h3>Siguranță și Precizie</h3>
                <p>
                  Toate datele sunt stocate local în baza de date PostgreSQL, asigurând 
                  confidențialitate și control complet. Validare automată a datelor și 
                  formatare corectă a informațiilor extrase.
                </p>
              </div>
            </div>

            <div className={styles.featureItem}>
              <i className="fas fa-clock"></i>
              <div>
                <h3>Urmărire Expirare</h3>
                <p>
                  Monitorizează automat data expirării pentru fiecare medicament scanat, 
                  permițând gestionarea eficientă a stocurilor și prevenirea utilizării 
                  medicamentelor expirate.
                </p>
              </div>
            </div>

            <div className={styles.featureItem}>
              <i className="fas fa-mobile-alt"></i>
              <div>
                <h3>Interfață Modernă</h3>
                <p>
                  Design responsive și intuitiv, optimizat pentru toate dispozitivele. 
                  Interfață în limba română, cu iconuri Font Awesome profesionale și 
                  experiență de utilizare fluidă.
                </p>
              </div>
            </div>
          </div>
        </section>

        <section className={styles.section}>
          <div className={styles.iconWrapper}>
            <i className="fas fa-info-circle"></i>
          </div>
          <h2 className={styles.sectionTitle}>Versiune</h2>
          <p className={styles.version}>v1.0.0</p>
          <p className={styles.description}>
            Prima versiune a aplicației SAMU-Medicines, dezvoltată pentru gestionarea 
            eficientă a medicamentelor prin scanare și urmărire automată.
          </p>
        </section>
        </div>
      </main>
    </div>
  );
};

export default AboutPage;

