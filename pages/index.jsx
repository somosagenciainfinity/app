import Layout from "./Layout.jsx";

import Dashboard from "./Dashboard";

import Products from "./Products";

import Reports from "./Reports";

import Connection from "./Connection";

import BulkEdit from "./BulkEdit";

import Variants from "./Variants";

import AdminDashboard from "./AdminDashboard";

import AdminUsers from "./AdminUsers";

import AdminReports from "./AdminReports";

import AdminOperations from "./AdminOperations";

import AdminFiles from "./AdminFiles";

import AdminCommunication from "./AdminCommunication";

import AdminSettings from "./AdminSettings";

import AdminSearch from "./AdminSearch";

import AdminPermissions from "./AdminPermissions";

import Images from "./Images";

import AdminSubscriptions from "./AdminSubscriptions";

import Assinaturas from "./Assinaturas";

import { BrowserRouter as Router, Route, Routes, useLocation } from 'react-router-dom';

const PAGES = {
    
    Dashboard: Dashboard,
    
    Products: Products,
    
    Reports: Reports,
    
    Connection: Connection,
    
    BulkEdit: BulkEdit,
    
    Variants: Variants,
    
    AdminDashboard: AdminDashboard,
    
    AdminUsers: AdminUsers,
    
    AdminReports: AdminReports,
    
    AdminOperations: AdminOperations,
    
    AdminFiles: AdminFiles,
    
    AdminCommunication: AdminCommunication,
    
    AdminSettings: AdminSettings,
    
    AdminSearch: AdminSearch,
    
    AdminPermissions: AdminPermissions,
    
    Images: Images,
    
    AdminSubscriptions: AdminSubscriptions,
    
    Assinaturas: Assinaturas,
    
}

function _getCurrentPage(url) {
    if (url.endsWith('/')) {
        url = url.slice(0, -1);
    }
    let urlLastPart = url.split('/').pop();
    if (urlLastPart.includes('?')) {
        urlLastPart = urlLastPart.split('?')[0];
    }

    const pageName = Object.keys(PAGES).find(page => page.toLowerCase() === urlLastPart.toLowerCase());
    return pageName || Object.keys(PAGES)[0];
}

// Create a wrapper component that uses useLocation inside the Router context
function PagesContent() {
    const location = useLocation();
    const currentPage = _getCurrentPage(location.pathname);
    
    return (
        <Layout currentPageName={currentPage}>
            <Routes>            
                
                    <Route path="/" element={<Dashboard />} />
                
                
                <Route path="/Dashboard" element={<Dashboard />} />
                
                <Route path="/Products" element={<Products />} />
                
                <Route path="/Reports" element={<Reports />} />
                
                <Route path="/Connection" element={<Connection />} />
                
                <Route path="/BulkEdit" element={<BulkEdit />} />
                
                <Route path="/Variants" element={<Variants />} />
                
                <Route path="/AdminDashboard" element={<AdminDashboard />} />
                
                <Route path="/AdminUsers" element={<AdminUsers />} />
                
                <Route path="/AdminReports" element={<AdminReports />} />
                
                <Route path="/AdminOperations" element={<AdminOperations />} />
                
                <Route path="/AdminFiles" element={<AdminFiles />} />
                
                <Route path="/AdminCommunication" element={<AdminCommunication />} />
                
                <Route path="/AdminSettings" element={<AdminSettings />} />
                
                <Route path="/AdminSearch" element={<AdminSearch />} />
                
                <Route path="/AdminPermissions" element={<AdminPermissions />} />
                
                <Route path="/Images" element={<Images />} />
                
                <Route path="/AdminSubscriptions" element={<AdminSubscriptions />} />
                
                <Route path="/Assinaturas" element={<Assinaturas />} />
                
            </Routes>
        </Layout>
    );
}

export default function Pages() {
    return (
        <Router>
            <PagesContent />
        </Router>
    );
}