import React, { useState, useEffect, createContext, useContext } from "react";
import { supabase } from "@/lib/createClient";

const AuthContext = createContext({ user: null, loading: true });

/**
 * Role of a Supabase auth user: "superadmin", "admin" or undefined. app_metadata is
 * checked first because users cannot edit it themselves; user_metadata is kept for
 * existing admins. Must match public.iedc_role() in supabase/migrations.
 */
export const roleOf = (user) => user?.app_metadata?.role ?? user?.user_metadata?.role;

/** Admins and super admins can use the dashboard. */
export const isAdmin = (user) => ["admin", "superadmin"].includes(roleOf(user));

/** Only super admins can change site-wide settings such as saver mode. */
export const isSuperAdmin = (user) => roleOf(user) === "superadmin";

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
