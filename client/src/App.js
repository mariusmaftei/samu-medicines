import React from "react";
import HomePage from "./pages/home/HomePage";
import AboutPage from "./pages/about/AboutPage";
import ScanPage from "./pages/scan/ScanPage";
import MedicinesPage from "./pages/medicines/MedicinesPage";
import "./styles/global.css";
import RootLayout from "./components/RootLayout/RootLayout";
import { createBrowserRouter, RouterProvider } from "react-router-dom";

const router = createBrowserRouter([
  {
    path: "/",
    element: <RootLayout />,
    children: [
      { index: true, element: <HomePage /> },
      { path: "about", element: <AboutPage /> },
      { path: "scan", element: <ScanPage /> },
      { path: "medicines", element: <MedicinesPage /> },
    ],
  },
]);

function App() {
  return <RouterProvider router={router} />;
}

export default App;
