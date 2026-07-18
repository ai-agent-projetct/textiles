/**
 * Payroll & number-to-words helpers (Vyapar-style).
 *
 * Salary is broken into standard Indian components and statutory deductions
 * (PF, ESI, PT, TDS) from an employee's monthly gross, so a full payslip can
 * be generated, downloaded and sent on WhatsApp.
 */

const ONES = ["", "One", "Two", "Three", "Four", "Five", "Six", "Seven", "Eight", "Nine", "Ten",
  "Eleven", "Twelve", "Thirteen", "Fourteen", "Fifteen", "Sixteen", "Seventeen", "Eighteen", "Nineteen"];
const TENS = ["", "", "Twenty", "Thirty", "Forty", "Fifty", "Sixty", "Seventy", "Eighty", "Ninety"];

function twoDigits(n: number): string {
  if (n < 20) return ONES[n];
  return `${TENS[Math.floor(n / 10)]}${n % 10 ? " " + ONES[n % 10] : ""}`;
}

/** Indian-format amount in words, e.g. "Rupees Twelve Lakh Thirty Four Thousand Only". */
export function amountInWords(amount: number): string {
  const rupees = Math.floor(Math.abs(amount));
  if (rupees === 0) return "Rupees Zero Only";
  const parts: string[] = [];
  const crore = Math.floor(rupees / 10000000);
  const lakh = Math.floor((rupees % 10000000) / 100000);
  const thousand = Math.floor((rupees % 100000) / 1000);
  const hundred = Math.floor((rupees % 1000) / 100);
  const rest = rupees % 100;
  if (crore) parts.push(`${twoDigits(crore)} Crore`);
  if (lakh) parts.push(`${twoDigits(lakh)} Lakh`);
  if (thousand) parts.push(`${twoDigits(thousand)} Thousand`);
  if (hundred) parts.push(`${ONES[hundred]} Hundred`);
  if (rest) parts.push(twoDigits(rest));
  return `Rupees ${parts.join(" ")} Only`;
}

export interface PayComponent {
  label: string;
  amount: number;
}

export interface Payslip {
  earnings: PayComponent[];
  deductions: PayComponent[];
  grossEarnings: number;
  totalDeductions: number;
  netPay: number;
  lopDays: number;
  paidDays: number;
}

/**
 * Builds a payslip from monthly gross. LOP (loss of pay) days reduce earnings
 * pro-rata across a 30-day month.
 */
export function buildPayslip(monthlyGross: number, lopDays = 0, loanEmi = 0): Payslip {
  const paidRatio = (30 - lopDays) / 30;
  const basic = Math.round(monthlyGross * 0.5 * paidRatio);
  const hra = Math.round(monthlyGross * 0.2 * paidRatio);
  const conveyance = Math.round(monthlyGross * 0.08 * paidRatio);
  const special = Math.round(monthlyGross * 0.22 * paidRatio);
  const grossEarnings = basic + hra + conveyance + special;

  // Statutory deductions.
  const pf = Math.round(Math.min(basic, 15000) * 0.12); // employee PF, capped
  const esi = monthlyGross <= 21000 ? Math.round(grossEarnings * 0.0075) : 0;
  const pt = grossEarnings > 15000 ? 200 : grossEarnings > 7500 ? 150 : 0;
  const tds = monthlyGross > 50000 ? Math.round(grossEarnings * 0.05) : 0;

  const earnings: PayComponent[] = [
    { label: "Basic", amount: basic },
    { label: "HRA", amount: hra },
    { label: "Conveyance", amount: conveyance },
    { label: "Special Allowance", amount: special },
  ];
  const deductions: PayComponent[] = [
    { label: "Provident Fund (PF)", amount: pf },
    { label: "ESI", amount: esi },
    { label: "Professional Tax", amount: pt },
    { label: "TDS", amount: tds },
    { label: "Loan / Advance EMI", amount: loanEmi },
  ].filter((d) => d.amount > 0);

  const totalDeductions = deductions.reduce((s, d) => s + d.amount, 0);
  return {
    earnings,
    deductions,
    grossEarnings,
    totalDeductions,
    netPay: grossEarnings - totalDeductions,
    lopDays,
    paidDays: 30 - lopDays,
  };
}
