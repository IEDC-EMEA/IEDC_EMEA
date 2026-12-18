import { useEffect, useState } from "react";
import { supabase } from "@/lib/createClient";
import { canRegister, currentEdition, eventPhase, isEmirise } from "@/lib/events";

// One small request shared by everything that needs it (the nav link, the Home card), made once per visit.
let request = null;
const load = () =>
  (request ??= supabase
    .from("events")
    .select("id,name,status,is_featured,start_at,end_at,registration_status,registration_link,registration_closes_at")
    .eq("is_featured", true)
    .or("status.is.null,status.neq.draft")
    .then(({ data }) => {
      const edition = currentEdition((data || []).filter(isEmirise));
      if (!edition) return null;
      const phase = eventPhase(edition);
      if (phase === "live") return "live";
      return canRegister(edition) ? "open" : null;
    })
    .catch(() => null));

/** "open" while an EMIRISE edition takes registrations, "live" while it is happening, else null. */
export function useEmiriseLive() {
  const [state, setState] = useState(null);
  useEffect(() => {
    let alive = true;
    load().then((s) => alive && setState(s));
    return () => {
      alive = false;
    };
  }, []);
  return state;
}
