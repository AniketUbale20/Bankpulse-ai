import { useMemo, useState } from 'react';
import { Search, ArrowUpDown, ArrowUp, ArrowDown, Filter, X } from 'lucide-react';
import type { BankRecord } from '../lib/parse';
import { FIELD_LABELS, NUMERIC_FIELDS, CATEGORICAL_FIELDS } from '../lib/stats';
import { ExportMenu } from './ui/ExportMenu';

interface DataExplorerProps {
  records: BankRecord[];
}

type SortDir = 'asc' | 'desc' | null;

export function DataExplorer({ records }: DataExplorerProps) {
  const [search, setSearch] = useState('');
  const [sortField, setSortField] = useState<keyof BankRecord | null>(null);
  const [sortDir, setSortDir] = useState<SortDir>(null);
  const [filters, setFilters] = useState<Record<string, string>>({});
  const [showFilters, setShowFilters] = useState(false);
  const [page, setPage] = useState(0);
  const pageSize = 50;

  const allFields = [...NUMERIC_FIELDS, ...CATEGORICAL_FIELDS, 'y'] as (keyof BankRecord)[];

  const filtered = useMemo(() => {
    let result = records;
    // Search
    if (search) {
      const q = search.toLowerCase();
      result = result.filter((r) =>
        allFields.some((f) => String(r[f]).toLowerCase().includes(q))
      );
    }
    // Filters
    for (const [field, value] of Object.entries(filters)) {
      if (value) {
        result = result.filter((r) => String(r[field as keyof BankRecord]) === value);
      }
    }
    // Sort
    if (sortField && sortDir) {
      result = [...result].sort((a, b) => {
        const av = a[sortField];
        const bv = b[sortField];
        if (typeof av === 'number' && typeof bv === 'number') {
          return sortDir === 'asc' ? av - bv : bv - av;
        }
        return sortDir === 'asc'
          ? String(av).localeCompare(String(bv))
          : String(bv).localeCompare(String(av));
      });
    }
    return result;
  }, [records, search, filters, sortField, sortDir]);

  const totalPages = Math.ceil(filtered.length / pageSize);
  const pageData = filtered.slice(page * pageSize, (page + 1) * pageSize);

  const handleSort = (field: keyof BankRecord) => {
    if (sortField !== field) {
      setSortField(field);
      setSortDir('asc');
    } else if (sortDir === 'asc') {
      setSortDir('desc');
    } else if (sortDir === 'desc') {
      setSortField(null);
      setSortDir(null);
    } else {
      setSortDir('asc');
    }
  };

  const exportRows = filtered.map((r) => {
    const row: Record<string, unknown> = {};
    for (const f of allFields) row[FIELD_LABELS[f]] = r[f];
    return row;
  });

  const filterOptions = useMemo(() => {
    const opts: Record<string, string[]> = {};
    for (const f of CATEGORICAL_FIELDS) {
      opts[f] = [...new Set(records.map((r) => String(r[f])))].sort();
    }
    return opts;
  }, [records]);

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-xl font-semibold text-[rgb(var(--text-primary))]">Data Explorer</h2>
        <p className="text-sm text-[rgb(var(--text-muted))] mt-1">
          Search, filter, sort, and export the raw dataset. {records.length.toLocaleString()} records loaded.
        </p>
      </div>

      <div className="rounded-xl border border-[rgb(var(--border-base))] bg-[rgb(var(--bg-card))] p-4">
        <div className="flex flex-wrap items-center gap-3">
          <div className="relative flex-1 min-w-[200px]">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-[rgb(var(--text-muted))]" />
            <input
              type="text"
              placeholder="Search across all fields…"
              value={search}
              onChange={(e) => { setSearch(e.target.value); setPage(0); }}
              className="w-full pl-9 pr-3 py-2 rounded-lg border border-[rgb(var(--border-base))] bg-[rgb(var(--bg-primary))] text-sm text-[rgb(var(--text-primary))] focus:border-brand-500 focus:ring-2 focus:ring-brand-100 outline-none transition"
            />
          </div>
          <button
            onClick={() => setShowFilters((s) => !s)}
            className={`flex items-center gap-1.5 px-3 py-2 rounded-lg border text-sm font-medium transition ${
              showFilters || Object.values(filters).some(Boolean)
                ? 'bg-brand-50 dark:bg-brand-900/30 border-brand-300 text-brand-700'
                : 'border-[rgb(var(--border-base))] text-[rgb(var(--text-secondary))] hover:bg-[rgb(var(--border-base))]'
            }`}
          >
            <Filter className="h-4 w-4" /> Filters
            {Object.values(filters).some(Boolean) && (
              <span className="ml-1 px-1.5 py-0.5 rounded-full bg-brand-600 text-white text-[10px]">
                {Object.values(filters).filter(Boolean).length}
              </span>
            )}
          </button>
          <ExportMenu rows={exportRows} filename="bank_marketing_filtered" label="Export" />
        </div>

        {showFilters && (
          <div className="mt-4 pt-4 border-t border-[rgb(var(--border-base))] grid grid-cols-2 md:grid-cols-4 lg:grid-cols-5 gap-3 animate-fade-in">
            {CATEGORICAL_FIELDS.map((f) => (
              <div key={f}>
                <label className="text-[10px] font-medium text-[rgb(var(--text-muted))] uppercase tracking-wide block mb-1">{FIELD_LABELS[f]}</label>
                <select
                  value={filters[f] ?? ''}
                  onChange={(e) => { setFilters((prev) => ({ ...prev, [f]: e.target.value })); setPage(0); }}
                  className="w-full rounded-md border border-[rgb(var(--border-base))] bg-[rgb(var(--bg-primary))] px-2 py-1.5 text-xs text-[rgb(var(--text-primary))] outline-none focus:border-brand-500 transition"
                >
                  <option value="">All</option>
                  {filterOptions[f].map((v) => <option key={v} value={v}>{v}</option>)}
                </select>
              </div>
            ))}
            {(Object.values(filters).some(Boolean)) && (
              <button
                onClick={() => setFilters({})}
                className="self-end flex items-center gap-1 px-2 py-1.5 text-xs text-danger-500 hover:bg-danger-50 dark:hover:bg-danger-900/20 rounded-md transition"
              >
                <X className="h-3 w-3" /> Clear all
              </button>
            )}
          </div>
        )}
      </div>

      <div className="rounded-xl border border-[rgb(var(--border-base))] bg-[rgb(var(--bg-card))] overflow-hidden">
        <div className="flex items-center justify-between px-5 py-3 border-b border-[rgb(var(--border-base))]">
          <span className="text-sm text-[rgb(var(--text-secondary))]">
            Showing <span className="font-semibold">{pageData.length}</span> of <span className="font-semibold">{filtered.length.toLocaleString()}</span> records
          </span>
          {filtered.length !== records.length && (
            <span className="text-xs text-brand-600 font-medium">
              Filtered from {records.length.toLocaleString()}
            </span>
          )}
        </div>
        <div className="overflow-x-auto max-h-[600px] overflow-y-auto">
          <table className="w-full text-xs">
            <thead className="sticky top-0 bg-[rgb(var(--bg-card))]">
              <tr className="border-b border-[rgb(var(--border-base))]">
                {allFields.map((f) => (
                  <th
                    key={f}
                    onClick={() => handleSort(f)}
                    className="text-left py-2.5 px-3 font-medium text-[rgb(var(--text-muted))] uppercase tracking-wide text-[10px] cursor-pointer hover:text-brand-600 transition whitespace-nowrap select-none"
                  >
                    <span className="flex items-center gap-1">
                      {FIELD_LABELS[f]}
                      {sortField === f ? (
                        sortDir === 'asc' ? <ArrowUp className="h-3 w-3 text-brand-600" /> :
                        sortDir === 'desc' ? <ArrowDown className="h-3 w-3 text-brand-600" /> :
                        <ArrowUpDown className="h-3 w-3" />
                      ) : (
                        <ArrowUpDown className="h-3 w-3 opacity-30" />
                      )}
                    </span>
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {pageData.map((r, i) => (
                <tr key={i} className="border-b border-[rgb(var(--border-base))] border-opacity-30 hover:bg-[rgb(var(--border-base))] hover:bg-opacity-40 transition">
                  {allFields.map((f) => (
                    <td key={f} className={`py-2 px-3 whitespace-nowrap ${NUMERIC_FIELDS.includes(f) ? 'font-mono text-[rgb(var(--text-secondary))]' : 'text-[rgb(var(--text-secondary))]'}`}>
                      {f === 'y' ? (
                        <span className={`px-1.5 py-0.5 rounded text-[10px] font-medium ${r.y === 'yes' ? 'bg-success-100 text-success-700 dark:bg-success-900/40 dark:text-success-400' : 'bg-ink-100 text-ink-500 dark:bg-ink-800 dark:text-ink-400'}`}>
                          {r.y}
                        </span>
                      ) : (
                        String(r[f])
                      )}
                    </td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <div className="flex items-center justify-between px-5 py-3 border-t border-[rgb(var(--border-base))]">
          <button
            onClick={() => setPage((p) => Math.max(0, p - 1))}
            disabled={page === 0}
            className="px-3 py-1.5 rounded-md text-xs font-medium border border-[rgb(var(--border-base))] text-[rgb(var(--text-secondary))] hover:bg-[rgb(var(--border-base))] transition disabled:opacity-40 disabled:cursor-not-allowed"
          >
            Previous
          </button>
          <span className="text-xs text-[rgb(var(--text-muted))]">Page {page + 1} of {totalPages}</span>
          <button
            onClick={() => setPage((p) => Math.min(totalPages - 1, p + 1))}
            disabled={page >= totalPages - 1}
            className="px-3 py-1.5 rounded-md text-xs font-medium border border-[rgb(var(--border-base))] text-[rgb(var(--text-secondary))] hover:bg-[rgb(var(--border-base))] transition disabled:opacity-40 disabled:cursor-not-allowed"
          >
            Next
          </button>
        </div>
      </div>
    </div>
  );
}
