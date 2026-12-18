import { ArrowUpRight, Download } from "lucide-react";
import { useSupabaseQuery } from "@/lib/useSupabaseQuery";
import { formatDay } from "@/lib/events";
import { PageIntro, QueryState } from "@/components/site/Layout";

const reportsQuery = (supabase) => supabase.from("reports").select("*").order("report_date", { ascending: false });

function yearOf(r) {
  return r.report_date ? new Date(r.report_date).getFullYear() : "Undated";
}

export default function Reports() {
  const reports = useSupabaseQuery(reportsQuery);

  return (
    <>
      <PageIntro kicker="Reports" title="On the record.">
        Activity and annual reports from IEDC EMEA: what we ran, who took part, and where the funds went.
      </PageIntro>

      <section className="shell pb-14 md:pb-24">
        <QueryState query={reports} emptyTitle="No reports published yet." empty="Reports are added here after each programme and academic year.">
          {(rows) => {
            const years = [...new Set(rows.map(yearOf))];
            return years.map((year) => (
              <div key={year} className="grid gap-4 border-t border-ink py-6 md:grid-cols-12">
                <h2 className="font-display text-4xl md:col-span-3">{year}</h2>
                <ul className="md:col-span-9">
                  {rows.filter((r) => yearOf(r) === year).map((r) => (
                    <li key={r.id} className="flex flex-col gap-3 border-b border-ink/15 py-4 first:pt-0 sm:flex-row sm:items-center sm:justify-between">
                      <div>
                        <p className="text-lg font-medium">{r.title || "Untitled report"}</p>
                        <p className="label mt-1">{formatDay(r.report_date)}</p>
                      </div>
                      {r.link ? (
                        <div className="flex gap-2">
                          <a href={r.link} target="_blank" rel="noopener noreferrer" className="btn-line px-4 py-2">
                            Open <ArrowUpRight size={14} aria-hidden />
                          </a>
                          <a href={r.link} download className="btn-ink px-4 py-2" aria-label={`Download ${r.title || "report"}`}>
                            <Download size={14} aria-hidden />
                          </a>
                        </div>
                      ) : (
                        <span className="label">File not attached</span>
                      )}
                    </li>
                  ))}
                </ul>
              </div>
            ));
          }}
        </QueryState>
      </section>
    </>
  );
}
