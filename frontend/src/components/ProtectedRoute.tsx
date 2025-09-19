import { Navigate } from 'react-router-dom';

interface ProtectedRouteProps {
  children: React.ReactNode;
  isPublic?: boolean;
}

const ProtectedRoute = ({ children, isPublic = false }: ProtectedRouteProps) => {
  const token = localStorage.getItem('admin_token');
  
  if (isPublic) {
    if (token) {
      return <Navigate to="/admin/dashboard" replace />;
    }
  } else {
    if (!token) {
      return <Navigate to="/admin/login" replace />;
    }
  }

  return <>{children}</>;
};

export default ProtectedRoute;
