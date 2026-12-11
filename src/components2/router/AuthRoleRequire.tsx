import React from "react";
import { Navigate } from "react-router-dom";
import { Loader } from "lucide-react";
import { useAuth, isAdmin } from "@/lib/useAuth";

interface AuthRoleRequireProps {
  children: JSX.Element;
}

/** Renders children only for signed-in admins; everyone else goes to /signin. */
const AuthRoleRequire: React.FC<AuthRoleRequireProps> = ({ children }) => {
  const { user, loading } = useAuth();

  if (loading) {
    return (
      <div className="fixed inset-0 z-50 flex items-center justify-center bg-paper text-ink-soft">
        <Loader className="mr-2 h-5 w-5 animate-spin" aria-hidden />
        Loading…
      </div>
    );
  }

  if (!user) return <Navigate to="/signin" replace />;
  if (!isAdmin(user)) return <Navigate to="/signin?denied=1" replace />;

  return children;
};

export default AuthRoleRequire;
