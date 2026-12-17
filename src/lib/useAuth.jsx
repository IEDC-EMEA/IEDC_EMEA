import React, { useState, useEffect, createContext, useContext } from "react";
import { supabase } from "@/lib/createClient";

const AuthContext = createContext({ user: null, loading: true });

/**
 * Role of a Supabase auth user: "superadmin", "admin" or undefined. Only app_metadata
 * counts: users can edit their own user_metadata, so a role there proves nothing.
 * Must match public.iedc_role() in supabase/migrations.
 */
export const roleOf = (user) => user?.app_metadata?.role;

/** Admins and super admins can use the dashboard. */
export const isAdmin = (user) => ["admin", "superadmin"].includes(roleOf(user));

/** Only super admins can change site-wide settings such as saver mode. */
export const isSuperAdmin = (user) => roleOf(user) === "superadmin";

/**
 * Super admins can do everything. Other team members have permissions ticked by a super admin, in
 * app_metadata.perms: "edit" (create and change things; without it they are view only), "funds",
 * "activity" and "team" (the pages of the same name). app_metadata only.
 * Must match public.iedc_has() in supabase/migrations.
 */
export const can = (user, perm) =>
  isSuperAdmin(user) || (roleOf(user) === "admin" && Array.isArray(user?.app_metadata?.perms) && user.app_metadata.perms.includes(perm));

/** False for view-only team members. The database enforces this too (public.iedc_can_write()). */
export const canEdit = (user) => can(user, "edit");

export const AuthProvider = ({ children }) => {
    const [user, setUser] = useState(null);
    // True until the stored session has been read, so guards don't redirect too early.
    const [loading, setLoading] = useState(true);

    useEffect(() => {
        supabase.auth
            .getSession()
            .then(({ data: { session } }) => setUser(session?.user ?? null))
            .catch((error) => console.error("Error fetching session:", error.message))
            .finally(() => setLoading(false));

        const { data: authListener } = supabase.auth.onAuthStateChange((_event, session) => {
            setUser(session?.user ?? null);
        });

        return () => {
            authListener?.subscription.unsubscribe();
        };
    }, []);

    return (
        <AuthContext.Provider value={{ user, loading }}>
            {children}
        </AuthContext.Provider>
    );
};

export const useAuth = () => useContext(AuthContext);
