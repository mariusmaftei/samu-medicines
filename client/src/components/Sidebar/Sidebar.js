import React from "react";
import { Link, useLocation, useNavigate } from "react-router-dom";
import { useAuth } from "../../contexts/AuthContext";
import defaultUser from "../../assets/logo/default-user.webp";
import styles from "./Sidebar.module.css";

const Sidebar = ({ isOpen, onClose }) => {
  const location = useLocation();
  const navigate = useNavigate();
  const { isAuthenticated, logout, user } = useAuth();

  const handleLogout = async () => {
    await logout();
    navigate('/');
    onClose();
  };

  const navItems = [
    { path: "/", label: "Home", icon: "fa-home" },
    { path: "/scan", label: "Scanare", icon: "fa-qrcode" },
    { path: "/medicines", label: "Medicamente", icon: "fa-pills" },
    { path: "/about", label: "About", icon: "fa-info-circle" },
  ];

  return (
    <>
      {isOpen && (
        <div className={styles.overlay} onClick={onClose}></div>
      )}
      <aside className={`${styles.sidebar} ${isOpen ? "" : styles.sidebarClosed}`}>
        <div className={styles.logo}>
          <h2 className={styles.logoText}>Meniu</h2>
          <button className={styles.closeButton} onClick={onClose} aria-label="Close sidebar">
            <i className="fas fa-times"></i>
          </button>
        </div>
        <nav className={styles.nav}>
          {/* User section with profile */}
          {isAuthenticated && user && (
            <div className={styles.userSection}>
              <div className={styles.userProfile}>
                <div className={styles.userAvatar}>
                  <img
                    src={defaultUser}
                    alt="User avatar"
                    className={styles.avatarImage}
                  />
                </div>
                <div className={styles.userInfo}>
                  <span className={styles.userName}>{user.username}</span>
                  <span className={styles.userEmail}>{user.email}</span>
                </div>
              </div>
              <button
                onClick={handleLogout}
                className={styles.logoutButton}
                aria-label="Deconectare"
              >
                <i className={`fas fa-sign-out-alt ${styles.logoutIcon}`}></i>
                <span className={styles.logoutText}>Deconectare</span>
              </button>
            </div>
          )}

          {isAuthenticated && <div className={styles.divider} />}

          <ul className={styles.navList}>
            {navItems.map((item) => (
              <li key={item.path} className={styles.navItem}>
                <Link
                  to={item.path}
                  className={`${styles.navLink} ${
                    location.pathname === item.path ? styles.active : ""
                  }`}
                  onClick={onClose}
                >
                  <i className={`fas ${item.icon} ${styles.navIcon}`}></i>
                  <span className={styles.navLabel}>{item.label}</span>
                </Link>
              </li>
            ))}
          </ul>
        </nav>
      </aside>
      {!isOpen && (
        <button className={styles.openButton} onClick={onClose} aria-label="Open sidebar">
          <i className="fas fa-bars"></i>
        </button>
      )}
    </>
  );
};

export default Sidebar;

