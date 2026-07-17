export type YesNo = 'yes' | 'no';

export interface BankRecord {
  age: number;
  job: string;
  marital: string;
  education: string;
  default: string;
  housing: string;
  loan: string;
  contact: string;
  month: string;
  dayOfWeek: string;
  duration: number;
  campaign: number;
  pdays: number;
  previous: number;
  poutcome: string;
  empVarRate: number;
  consPriceIdx: number;
  consConfIdx: number;
  euribor3m: number;
  nrEmployed: number;
  y: YesNo;
}

const HEADER: (keyof BankRecord)[] = [
  'age',
  'job',
  'marital',
  'education',
  'default',
  'housing',
  'loan',
  'contact',
  'month',
  'dayOfWeek',
  'duration',
  'campaign',
  'pdays',
  'previous',
  'poutcome',
  'empVarRate',
  'consPriceIdx',
  'consConfIdx',
  'euribor3m',
  'nrEmployed',
  'y',
];

function parseLine(line: string): string[] {
  const fields: string[] = [];
  let cur = '';
  let inQuotes = false;
  for (let i = 0; i < line.length; i++) {
    const ch = line[i];
    if (ch === '"') {
      inQuotes = !inQuotes;
    } else if (ch === ';' && !inQuotes) {
      fields.push(cur);
      cur = '';
    } else {
      cur += ch;
    }
  }
  fields.push(cur);
  return fields;
}

export function parseCSV(text: string): BankRecord[] {
  const lines = text.trim().split(/\r?\n/);
  const records: BankRecord[] = [];
  // Skip header line
  for (let i = 1; i < lines.length; i++) {
    const line = lines[i];
    if (!line) continue;
    const fields = parseLine(line);
    if (fields.length < HEADER.length) continue;
    records.push({
      age: Number(fields[0]),
      job: fields[1],
      marital: fields[2],
      education: fields[3],
      default: fields[4],
      housing: fields[5],
      loan: fields[6],
      contact: fields[7],
      month: fields[8],
      dayOfWeek: fields[9],
      duration: Number(fields[10]),
      campaign: Number(fields[11]),
      pdays: Number(fields[12]),
      previous: Number(fields[13]),
      poutcome: fields[14],
      empVarRate: Number(fields[15]),
      consPriceIdx: Number(fields[16]),
      consConfIdx: Number(fields[17]),
      euribor3m: Number(fields[18]),
      nrEmployed: Number(fields[19]),
      y: (fields[20] as YesNo) || 'no',
    });
  }
  return records;
}
