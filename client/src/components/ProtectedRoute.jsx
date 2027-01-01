import { Navigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { ROLES } from '../lib/constants';

export function ProtectedRoute({ allowedRoles, children }) {
  const { user, loading } = useAuth();

  if (loading) {
    return (
      <div className="min-h-app flex items-center justify-center bg-slate-50">
        <div className="h-8 w-8 animate-spin rounded-full border-2 border-red-700 border-t-transparent" />
      </div>
    );
  }

  if (!user) {
    const fallback = allowedRoles?.[0] ? ROLES[allowedRoles[0]]?.path : '/';
    return <Navigate to={fallback || '/'} replace />;
  }

  if (allowedRoles && !allowedRoles.includes(user.role)) {
    return <Navigate to={ROLES[user.role]?.dashboard || '/'} replace />;
  }

  return children;
}
