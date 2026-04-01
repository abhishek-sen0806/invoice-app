import React from 'react';
import { BrowserRouter as Router, Routes, Route, Navigate } from 'react-router-dom';
import Login from './pages/Login';
import Signup from './pages/Signup';
import Layout from './layouts/MainLayout';
import ItemMasterList from './pages/ItemMaster/List';
import InvoiceList from './pages/Invoice/List';
import InvoiceEditor from './pages/Invoice/Editor';
import InvoicePrint from './pages/Invoice/Print';
import AuthLayout from './layouts/AuthLayout';
import RequireAuth from './components/RequireAuth';

function App() {
  return (
    <Router>
      <Routes>
        <Route path="/" element={<Navigate to="/login" replace />} />

        <Route element={<AuthLayout />}>
          <Route path="/login" element={<Login />} />
          <Route path="/signup" element={<Signup />} />
        </Route>

        <Route element={<RequireAuth />}>
          <Route element={<Layout />}>
            <Route path="/dashboard" element={<Navigate to="/invoices" replace />} />
            <Route path="/items" element={<ItemMasterList />} />
            <Route path="/invoices" element={<InvoiceList />} />
            <Route path="/invoices/new" element={<InvoiceEditor />} />
            <Route path="/invoices/edit/:id" element={<InvoiceEditor />} />
          </Route>
          <Route path="/invoices/print/:id" element={<InvoicePrint />} />
        </Route>
      </Routes>
    </Router>
  );
}

export default App;
