import { Navigate, Outlet } from "react-router-dom";
import { useAuth } from "../context/AuthContext";

const ProtectedRoute = ({ roles }) => {
  const { user, loading } = useAuth();

  if (loading) return <p className="center-text">Loading...</p>;

  // Not logged in -> go to login
  if (!user) return <Navigate to="/login" replace />;

  // Logged in but wrong role -> go home
  if (roles && !roles.includes(user.role)) return <Navigate to="/" replace />;

  return <Outlet />;
};

export default ProtectedRoute;