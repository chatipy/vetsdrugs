import React, { useEffect, useState } from 'react';
import { Routes, Route, Navigate } from 'react-router-dom';
import { Layout } from './components/Layout';
import Splash from './pages/Splash';
import Home from './pages/Home';
import Search from './pages/Search';
import Categories from './pages/Categories';
import DrugDetails from './pages/DrugDetails';
import Calculator from './pages/Calculator';
import PrivacyPolicy from './pages/PrivacyPolicy';

export default function App() {
  const [loading, setLoading] = useState(true);

  // Simulate initial app boot
  useEffect(() => {
    const timer = setTimeout(() => {
      setLoading(false);
    }, 2000);

    return () => {
      clearTimeout(timer);
    };
  }, []);

  if (loading) {
    return <Splash />;
  }

  return (
    <Routes>
      {/* Public routes with layout */}
      <Route element={<Layout />}>
        <Route path="/" element={<Navigate to="/home" replace />} />
        <Route path="/home" element={<Home />} />
        
        {/* All routes are now accessible directly */}
        <Route path="/search" element={<Search />} />
        <Route path="/calculator" element={<Calculator />} />
        <Route path="/categories" element={<Categories />} />

        <Route path="/drugs/:id" element={<DrugDetails />} />
        <Route path="/privacy-policy" element={<PrivacyPolicy />} />
        <Route path="*" element={<Navigate to="/home" replace />} />
      </Route>
    </Routes>
  );
}

