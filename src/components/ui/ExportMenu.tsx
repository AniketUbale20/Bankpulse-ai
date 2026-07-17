import { useState, useRef } from 'react';
import { Download, FileText, FileJson, FileSpreadsheet, ImageIcon, ChevronDown } from 'lucide-react';
import { exportCSV, exportJSON, exportExcel, exportPNG } from '../../lib/export';

interface ExportMenuProps {
  rows: Record<string, unknown>[];
  filename?: string;
  svgRef?: React.RefObject<SVGSVGElement>;
  label?: string;
}

export function ExportMenu({ rows, filename = 'export', svgRef, label = 'Export' }: ExportMenuProps) {
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDivElement>(null);

  const handle = (fn: () => void) => {
    fn();
    setOpen(false);
  };

  return (
    <div className="relative" ref={ref}>
      <button
        onClick={() => setOpen((o) => !o)}
        className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-brand-600 text-white text-xs font-medium hover:bg-brand-700 transition shadow-sm"
      >
        <Download className="h-3.5 w-3.5" />
        {label}
        <ChevronDown className="h-3 w-3" />
      </button>
      {open && (
        <>
          <div className="fixed inset-0 z-10" onClick={() => setOpen(false)} />
          <div className="absolute right-0 mt-1 w-40 rounded-lg border border-[rgb(var(--border-base))] bg-[rgb(var(--bg-card))] shadow-card-lg z-20 py-1 animate-fade-in">
            <button onClick={() => handle(() => exportCSV(rows, `${filename}.csv`))} className="w-full flex items-center gap-2 px-3 py-2 text-xs text-[rgb(var(--text-secondary))] hover:bg-[rgb(var(--border-base))] transition">
              <FileText className="h-3.5 w-3.5" /> CSV
            </button>
            <button onClick={() => handle(() => exportExcel(rows, `${filename}.xls`))} className="w-full flex items-center gap-2 px-3 py-2 text-xs text-[rgb(var(--text-secondary))] hover:bg-[rgb(var(--border-base))] transition">
              <FileSpreadsheet className="h-3.5 w-3.5" /> Excel
            </button>
            <button onClick={() => handle(() => exportJSON(rows, `${filename}.json`))} className="w-full flex items-center gap-2 px-3 py-2 text-xs text-[rgb(var(--text-secondary))] hover:bg-[rgb(var(--border-base))] transition">
              <FileJson className="h-3.5 w-3.5" /> JSON
            </button>
            {svgRef?.current && (
              <button
                onClick={() => handle(() => exportPNG(svgRef.current!, `${filename}.png`))}
                className="w-full flex items-center gap-2 px-3 py-2 text-xs text-[rgb(var(--text-secondary))] hover:bg-[rgb(var(--border-base))] transition"
              >
                <ImageIcon className="h-3.5 w-3.5" /> PNG
              </button>
            )}
          </div>
        </>
      )}
    </div>
  );
}
