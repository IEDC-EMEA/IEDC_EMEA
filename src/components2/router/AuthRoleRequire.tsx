import React from "react";
import { Navigate } from "react-router-dom";
import { DashboardSkeleton } from "@/components/admin/Skeletons";
import { useAuth, isAdmin } from "@/lib/useAuth";

interface AuthRoleRequireProps {
  children: JSX.Element;
}

/** Renders children only for signed-in admins; everyone else goes to /signin. */
const AuthRoleRequire: React.FC<AuthRoleRequireProps> = ({ children }) => {
  const { user, loading } = useAuth();

  if (loading) {
    return <DashboardSkeleton />;
  }

  if (!user) return <Navigate to="/signin" replace />;
  if (!isAdmin(user)) return <Navigate to="/signin?denied=1" replace />;

  return children;
};

export default AuthRoleRequire;
