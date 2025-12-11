import React, { useState } from "react";
import { Outlet } from "react-router-dom";
import Sidebar from "../Sidebar/Sidebar";
import styles from "./RootLayout.module.css";

export default function RootLayout() {
  const [isSidebarOpen, setIsSidebarOpen] = useState(false);

  const toggleSidebar = () => {
    setIsSidebarOpen(!isSidebarOpen);
  };

  return (
    <div className={styles.container}>
      <Sidebar isOpen={isSidebarOpen} onClose={toggleSidebar} />
      <main
        className={`${styles.main} ${
          !isSidebarOpen ? styles.mainExpanded : ""
        }`}
      >
        <Outlet />
      </main>
    </div>
  );
}
