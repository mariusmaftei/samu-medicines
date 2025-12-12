import React from "react";
import HomePage from "./pages/home/HomePage";
import AboutPage from "./pages/about/AboutPage";
import ScanPage from "./pages/scan/ScanPage";
import MedicinesPage from "./pages/medicines/MedicinesPage";
import AuthPage from "./pages/auth/AuthPage";
import "./styles/global.css";
import RootLayout from "./components/RootLayout/RootLayout";
import ProtectedRoute from "./components/ProtectedRoute/ProtectedRoute";
import { AuthProvider } from "./contexts/AuthContext";
import { createBrowserRouter, RouterProvider } from "react-router-dom";

const router = createBrowserRouter([
  {
    path: "/",
    element: <RootLayout />,
    children: [
      { index: true, element: <HomePage /> },
      { path: "about", element: <AboutPage /> },
      { path: "scan", element: <ScanPage /> },
      { 
        path: "medicines", 
        element: (
          <ProtectedRoute>
            <MedicinesPage />
          </ProtectedRoute>
        )
      },
    ],
  },
  {
    path: "/auth",
    element: <AuthPage />,
  },
]);

function App() {
  return (
    <AuthProvider>
      <RouterProvider router={router} />
    </AuthProvider>
  );
}

export default App;
