import { createContext, useCallback, useContext, useEffect, useState } from "react";
import { supabase } from "@/lib/createClient";

/**
 * Site-wide switches stored in the site_settings table (one row per key).
 * Defaults apply when the table is missing or a key has no row.
 * saver_mode: event images load only on the event detail page, not in lists.
 * pause: "off" | "site" (public website closed) | "all" (website and admin panel closed;
 *        super admins always keep access so they can reopen it).
 * pause_message: optional text shown on the pause screen.
 */
const defaults = { saver_mode: true, pause: "off", pause_message: "" };

const SettingsContext = createContext({ settings: defaults, loaded: false, reload: () => {} });

export function SettingsProvider({ children }) {
  const [settings, setSettings] = useState(defaults);
  const [loaded, setLoaded] = useState(false);

  const reload = useCallback(async () => {
    const { data, error } = await supabase.from("site_settings").select("key, value");
    setLoaded(true);
    if (error || !data) return;
    setSettings({ ...defaults, ...Object.fromEntries(data.map((r) => [r.key, r.value])) });
  }, []);

  useEffect(() => {
    reload();
  }, [reload]);

  return <SettingsContext.Provider value={{ settings, loaded, reload }}>{children}</SettingsContext.Provider>;
}

export const useSiteSettings = () => useContext(SettingsContext);

/** True when list views should skip event images. */
export const useSaverMode = () => useSiteSettings().settings.saver_mode !== false;

/** Current pause level: "off", "site" or "all". */
export const usePause = () => {
  const { settings } = useSiteSettings();
  return ["site", "all"].includes(settings.pause) ? settings.pause : "off";
};
