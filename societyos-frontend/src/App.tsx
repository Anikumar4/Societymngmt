import React, { Suspense, lazy } from 'react';
import { BrowserRouter as Router, Route, Routes } from 'react-router-dom';
import './index.css';

const ManagerDashboard = lazy(() => import('./pages/ManagerDashboard'));
const ResidentPWA = lazy(() => import('./pages/ResidentPWA'));

const App = () => {
  return (
    <Router>
      <Suspense fallback={<div className="min-h-screen bg-slate-50 p-8 text-slate-600">Loading...</div>}>
        <Routes>
          <Route path="/" element={<ManagerDashboard />} />
          <Route path="/resident" element={<ResidentPWA />} />
        </Routes>
      </Suspense>
    </Router>
  );
};

export default App;