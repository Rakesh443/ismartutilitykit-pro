export type CellRaw = string;

export interface Sheet {
  id: string;
  name: string;
  headers: string[];
  rows: CellRaw[][];
}

export interface WorkbookState {
  sheets: Sheet[];
  activeSheetId: string;
  sqlHistory: string[];
}

export type ColumnType = 'number' | 'boolean' | 'date' | 'email' | 'url' | 'formula' | 'text' | 'empty';

export interface ColumnProfile {
  index: number;
  name: string;
  type: ColumnType;
  total: number;
  nonNull: number;
  nullCount: number;
  nullPct: number;
  uniqueCount: number;
  minLen: number;
  maxLen: number;
  numMin?: number;
  numMax?: number;
  numMean?: number;
  numMedian?: number;
  numStd?: number;
  q1?: number;
  q3?: number;
  outlierCount?: number;
  invalidCount?: number;
  topValues: Array<{ value: string; count: number; pct: number }>;
}

export type PivotAgg = 'sum' | 'avg' | 'count' | 'min' | 'max' | 'median' | 'distinct';

export interface PivotResult {
  rowKeys: string[];
  colKeys: string[];
  matrix: number[][];
  rowTotals: number[];
  colTotals: number[];
  grandTotal: number;
  maxCell: number;
  minCell: number;
}

export type ChartKind = 'bar' | 'hbar' | 'line' | 'area' | 'donut' | 'scatter' | 'histogram';
export type ChartPalette = 'cobalt' | 'emerald' | 'sunset' | 'slate';

export interface ChartConfig {
  kind: ChartKind;
  xCol: number;
  yCol: number;
  palette: ChartPalette;
  limit: number;
  sortDesc: boolean;
  agg: 'sum' | 'avg' | 'count';
}

export type JoinKind = 'inner' | 'left' | 'right' | 'full';

export interface JoinConfig {
  leftSheetId: string;
  rightSheetId: string;
  leftKey: number;
  rightKey: number;
  kind: JoinKind;
  caseInsensitive: boolean;
  outputName: string;
}

export type TextExportFormat =
  | 'csv'
  | 'tsv'
  | 'json'
  | 'json-keyed'
  | 'ndjson'
  | 'sql-insert'
  | 'markdown'
  | 'html'
  | 'xml'
  | 'yaml'
  | 'latex';

export interface SqlQueryResult {
  columns: string[];
  rows: string[][];
  rowCount: number;
  elapsedMs: number;
  isMutation: boolean;
  tables: Array<{ name: string; rowCount: number; columns: Array<{ name: string; type: string }> }>;
  error?: string;
}

export function createSampleWorkbook(preset: 'sales' | 'crm' | 'web' = 'sales'): Sheet[] {
  if (preset === 'crm') {
    return [
      {
        id: 'sheet_employees',
        name: 'Employees',
        headers: ['ID', 'Name', 'Email', 'Department', 'Salary', 'Bonus', 'TotalComp', 'City'],
        rows: [
          ['1', 'Anita Sharma', 'anita@acme.test', 'Engineering', '145000', '18000', '=E2+F2', 'Bengaluru'],
          ['2', 'Rohan Verma', 'rohan@acme.test', 'Design', '112000', '12000', '=E3+F3', 'Pune'],
          ['3', 'Meera Nair', 'meera@acme.test', 'Engineering', '158000', '22000', '=E4+F4', 'Kochi'],
          ['4', 'Kabir Das', 'kabir@acme.test', 'Sales', '98000', '28000', '=E5+F5', 'Delhi'],
          ['5', 'Zara Khan', 'zara@acme.test', 'Product', '134000', '15000', '=E6+F6', 'Mumbai'],
          ['6', 'Dev Patel', 'dev@acme.test', 'Engineering', '142000', '17500', '=E7+F7', 'Hyderabad'],
          ['7', 'Isha Rao', 'isha@acme.test', 'Sales', '104000', '31000', '=E8+F8', 'Bengaluru'],
        ],
      },
      {
        id: 'sheet_budgets',
        name: 'Departments',
        headers: ['Department', 'Head', 'AnnualBudget', 'TargetHeadcount'],
        rows: [
          ['Engineering', 'Meera Nair', '950000', '6'],
          ['Design', 'Rohan Verma', '320000', '3'],
          ['Sales', 'Kabir Das', '540000', '4'],
          ['Product', 'Zara Khan', '410000', '3'],
        ],
      },
    ];
  }
  if (preset === 'web') {
    return [
      {
        id: 'sheet_traffic',
        name: 'Traffic',
        headers: ['Day', 'Channel', 'Visitors', 'Signups', 'Revenue', 'ConvPct'],
        rows: [
          ['Mon', 'Organic', '1420', '88', '24000', '=ROUND(D2/C2*100,2)'],
          ['Tue', 'Paid', '1980', '104', '31500', '=ROUND(D3/C3*100,2)'],
          ['Wed', 'Organic', '1610', '96', '27200', '=ROUND(D4/C4*100,2)'],
          ['Thu', 'Social', '1290', '52', '14800', '=ROUND(D5/C5*100,2)'],
          ['Fri', 'Email', '860', '74', '29600', '=ROUND(D6/C6*100,2)'],
          ['Sat', 'Social', '1740', '68', '18900', '=ROUND(D7/C7*100,2)'],
          ['Sun', 'Organic', '1530', '91', '25400', '=ROUND(D8/C8*100,2)'],
        ],
      },
    ];
  }
  return [
    {
      id: 'sheet_orders',
      name: 'Orders',
      headers: ['OrderID', 'Date', 'Region', 'Category', 'Product', 'Units', 'UnitPrice', 'Total', 'Paid'],
      rows: [
        ['ORD-101', '2026-01-05', 'North', 'SaaS', 'Team Plan', '4', '12000', '=F2*G2', 'true'],
        ['ORD-102', '2026-01-11', 'South', 'Hardware', 'Scanner Pro', '2', '18500', '=F3*G3', 'true'],
        ['ORD-103', '2026-01-19', 'West', 'SaaS', 'Starter Plan', '10', '2500', '=F4*G4', 'true'],
        ['ORD-104', '2026-02-02', 'North', 'Services', 'Onboarding', '1', '32000', '=F5*G5', 'false'],
        ['ORD-105', '2026-02-14', 'East', 'SaaS', 'Team Plan', '6', '12000', '=F6*G6', 'true'],
        ['ORD-106', '2026-02-22', 'South', 'Services', 'Custom Audit', '2', '22000', '=F7*G7', 'true'],
        ['ORD-107', '2026-03-04', 'West', 'Hardware', 'Thermal Printer', '5', '7400', '=F8*G8', 'false'],
        ['ORD-108', '2026-03-16', 'North', 'SaaS', 'Enterprise', '1', '85000', '=F9*G9', 'true'],
        ['ORD-109', '2026-03-21', 'East', 'Hardware', 'Barcode Kit', '3', '9200', '=F10*G10', 'true'],
        ['ORD-110', '2026-04-03', 'South', 'SaaS', 'Team Plan', '8', '12000', '=F11*G11', 'true'],
      ],
    },
    {
      id: 'sheet_regions',
      name: 'Regions',
      headers: ['Region', 'Manager', 'Quota', 'Currency'],
      rows: [
        ['North', 'Aarav Mehta', '180000', 'INR'],
        ['South', 'Priya Nair', '160000', 'INR'],
        ['East', 'Vikram Roy', '120000', 'INR'],
        ['West', 'Neha Kulkarni', '110000', 'INR'],
      ],
    },
  ];
}
