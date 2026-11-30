import { Navigate, Route, Routes } from 'react-router-dom';
import { Loader2, ShieldAlert } from 'lucide-react';
import { useAuth } from '#context/AuthContext';
import Layout from '#components/Layout';
import { Button } from '#components/ui';
import Login from '#pages/Login';
import Dashboard from '#pages/Dashboard';
import Orders from '#pages/Orders';
import OrderDetail from '#pages/OrderDetail';
import Products from '#pages/Products';
import ProductForm from '#pages/ProductForm';
import Categories from '#pages/Categories';
import Coupons from '#pages/Coupons';
import Reviews from '#pages/Reviews';
import Customers from '#pages/Customers';
import SubAdmins from '#pages/SubAdmins';
import Roles from '#pages/Roles';
import Media from '#pages/Media';
import Security, { ForcePasswordChange } from '#pages/Security';
import Bookings from '#pages/Bookings';
import SessionTypes from '#pages/SessionTypes';
import Availability from '#pages/Availability';
import EmailLog from '#pages/EmailLog';

const Screen = ({ children }) => <div className="center-screen"><div className="stack" style={{ alignItems: 'center', textAlign: 'center' }}>{children}</div></div>;

/** Only signed-in staff get in; a forced password change blocks everything else. */
function RequireStaff() {
  const { loading, me, user, logout } = useAuth();
  if (loading) return <Screen><Loader2 className="spin" /></Screen>;
  if (!me) return <Navigate to="/login" replace />;
  if (!me.isStaff) {
    return <Screen><ShieldAlert size={40} /><h2>No admin access</h2><p className="muted">This account is a customer account.</p><Button onClick={logout}>Sign out</Button></Screen>;
  }
  if (user.mustChangePassword) return <ForcePasswordChange />;
  return <Layout />;
}

/** Hides a page the user has no permission for. */
function Can({ perm, children }) {
  const { can } = useAuth();
  if (perm && !can(perm)) {
    return <div className="empty"><ShieldAlert size={36} /><h3>You don't have permission to view this page</h3><p>Ask the owner to grant <code>{perm}</code>.</p></div>;
  }
  return children;
}

export default function App() {
  return (
    <Routes>
      <Route path="/login" element={<Login />} />
      <Route element={<RequireStaff />}>
        <Route index element={<Dashboard />} />
        <Route path="orders" element={<Can perm="order:read"><Orders /></Can>} />
        <Route path="orders/:id" element={<Can perm="order:read"><OrderDetail /></Can>} />
        <Route path="products" element={<Can perm="product:read"><Products /></Can>} />
        <Route path="products/new" element={<Can perm="product:create"><ProductForm /></Can>} />
        <Route path="products/:id" element={<Can perm="product:update"><ProductForm /></Can>} />
        <Route path="categories" element={<Can perm="category:read"><Categories /></Can>} />
        <Route path="coupons" element={<Can perm="coupon:read"><Coupons /></Can>} />
        <Route path="reviews" element={<Can perm="review:read"><Reviews /></Can>} />
        <Route path="media" element={<Can perm="upload:read"><Media /></Can>} />
        <Route path="customers" element={<Can perm="user:read"><Customers /></Can>} />
        <Route path="sub-admins" element={<Can perm="subadmin:read"><SubAdmins /></Can>} />
        <Route path="roles" element={<Can perm="role:read"><Roles /></Can>} />
        <Route path="bookings" element={<Can perm="booking:read"><Bookings /></Can>} />
        <Route path="session-types" element={<Can perm="sessiontype:read"><SessionTypes /></Can>} />
        <Route path="availability" element={<Can perm="availability:read"><Availability /></Can>} />
        <Route path="email-log" element={<Can perm="booking:read"><EmailLog /></Can>} />
        <Route path="security" element={<Security />} />
        <Route path="*" element={<div className="empty"><h3>Page not found</h3></div>} />
      </Route>
    </Routes>
  );
}
