/**
 * HR portal data model — rich employee records for a garment/textile company.
 * Covers the full role spectrum, documents, qualification, tenure/experience,
 * salary + bank history (with bank changes), leave balances and statutory ids.
 * Modelled on Zoho People / Frappe HRMS employee master.
 */

export const GARMENT_ROLES = [
  "Chairman", "Managing Director", "CEO", "General Manager",
  "Factory Manager", "Production Manager", "HR Manager", "HR Executive",
  "Accounts Manager", "Marketing Head", "Sales Manager", "Store Manager",
  "Purchase Manager", "Quality Manager", "Maintenance Engineer",
  "Shift Supervisor", "Line Supervisor", "Cutting Master", "Tailoring Master",
  "Machine Operator", "Tailor", "Checker", "Ironing / Pressing",
  "Packing Staff", "Helper / Labour", "Security", "Housekeeping", "Driver",
] as const;

export type EmpStatus = "Active" | "On Notice" | "Probation" | "Exited";
export type EmpType = "Fresher" | "Experienced";

export interface EmpDocument {
  type: "Aadhaar" | "PAN" | "Degree Certificate" | "Experience Certificate" | "Bank Passbook" | "Photo" | "Offer Letter";
  number: string;
  submitted: boolean;
  verified: boolean;
}

export interface SalaryYear {
  fy: string;
  monthlyGross: number;
  annualPaid: number;
  bank: string;
  account: string;
  creditedDay: string; // e.g. "1st of month"
}

export interface BankChange {
  bank: string;
  account: string;
  ifsc: string;
  from: string;
  to: string; // "Current" or a date
}

export interface HrEmployee {
  id: string;
  salutation: string;
  name: string;
  gender: "Male" | "Female";
  dob: string;
  bloodGroup: string;
  photo?: string;

  role: (typeof GARMENT_ROLES)[number];
  department: string;
  grade: string;
  reportsTo: string;
  employmentType: EmpType;
  status: EmpStatus;
  doj: string;
  prevExpYears: number;
  prevExpDetail: string;

  phone: string;
  altPhone: string;
  email: string;
  address: string;
  emergencyContact: string;

  qualification: string;
  institution: string;
  passYear: number;

  aadhaar: string;
  pan: string;
  uan: string; // PF UAN
  esiNo: string;

  monthlyGross: number;
  ctc: number;

  documents: EmpDocument[];
  salaryHistory: SalaryYear[];
  bankHistory: BankChange[];

  leave: { el: number; cl: number; sl: number; lopThisMonth: number };
}

const doc = (type: EmpDocument["type"], number: string, submitted = true, verified = true): EmpDocument =>
  ({ type, number, submitted, verified });

/** Full salary history for a tenured employee across 3 FYs. */
function history3(base: number, bankA: string, accA: string, bankB?: string, accB?: string): SalaryYear[] {
  return [
    { fy: "2023-24", monthlyGross: Math.round(base * 0.86), annualPaid: Math.round(base * 0.86 * 12), bank: bankA, account: accA, creditedDay: "1st of month" },
    { fy: "2024-25", monthlyGross: Math.round(base * 0.93), annualPaid: Math.round(base * 0.93 * 12), bank: bankB ?? bankA, account: accB ?? accA, creditedDay: "1st of month" },
    { fy: "2025-26", monthlyGross: base, annualPaid: base * 12, bank: bankB ?? bankA, account: accB ?? accA, creditedDay: "1st of month" },
  ];
}

export const HR_EMPLOYEES: HrEmployee[] = [
  {
    id: "EMP-0234", salutation: "Mr.", name: "E. Manoj", gender: "Male", dob: "1988-05-14", bloodGroup: "B+",
    role: "Maintenance Engineer", department: "Engineering", grade: "E2", reportsTo: "Factory Manager",
    employmentType: "Experienced", status: "Active", doj: "2019-03-11", prevExpYears: 6,
    prevExpDetail: "6 yrs — Lakshmi Machine Works (textile machinery service)",
    phone: "+91 98431 20034", altPhone: "+91 90470 11220", email: "manoj.e@mehala.in",
    address: "24 Gandhi Nagar, Tiruppur 641603, Tamil Nadu", emergencyContact: "Wife — Latha +91 90470 11220",
    qualification: "B.E. Mechanical", institution: "Anna University", passYear: 2010,
    aadhaar: "4471 2234 8890", pan: "AKMPM2234K", uan: "100234567890", esiNo: "5001234567",
    monthlyGross: 45600, ctc: 612000,
    documents: [doc("Aadhaar", "4471 2234 8890"), doc("PAN", "AKMPM2234K"), doc("Degree Certificate", "AU/ME/2010/8841"), doc("Experience Certificate", "LMW/EXP/2019"), doc("Bank Passbook", "HDFC ...4471"), doc("Photo", "IMG-0234")],
    salaryHistory: history3(45600, "HDFC Bank", "50100...4471"),
    bankHistory: [{ bank: "HDFC Bank", account: "50100...4471", ifsc: "HDFC0001234", from: "2019-03-11", to: "Current" }],
    leave: { el: 9, cl: 4, sl: 5, lopThisMonth: 0 },
  },
  {
    id: "EMP-0388", salutation: "Mr.", name: "V. Prakash", gender: "Male", dob: "1985-11-02", bloodGroup: "O+",
    role: "Shift Supervisor", department: "Preparatory", grade: "S1", reportsTo: "Production Manager",
    employmentType: "Experienced", status: "Active", doj: "2015-06-01", prevExpYears: 8,
    prevExpDetail: "8 yrs — KPR Mill (spinning supervision)",
    phone: "+91 98942 33110", altPhone: "—", email: "prakash.v@mehala.in",
    address: "8 Mangalam Rd, Tiruppur 641604, Tamil Nadu", emergencyContact: "Brother — Suresh +91 98942 44220",
    qualification: "Diploma — Textile Technology", institution: "PSG Polytechnic", passYear: 2005,
    aadhaar: "7781 5566 1122", pan: "AQPPP5566L", uan: "100388112233", esiNo: "5003881122",
    monthlyGross: 38200, ctc: 512000,
    documents: [doc("Aadhaar", "7781 5566 1122"), doc("PAN", "AQPPP5566L"), doc("Degree Certificate", "PSG/DTT/2005"), doc("Experience Certificate", "KPR/EXP/2015"), doc("Bank Passbook", "ICICI ...3388"), doc("Photo", "IMG-0388")],
    salaryHistory: history3(38200, "SBI", "3011...9911", "ICICI Bank", "6023...3388"),
    bankHistory: [
      { bank: "SBI", account: "3011...9911", ifsc: "SBIN0004411", from: "2015-06-01", to: "2024-03-31" },
      { bank: "ICICI Bank", account: "6023...3388", ifsc: "ICIC0006023", from: "2024-04-01", to: "Current" },
    ],
    leave: { el: 11, cl: 6, sl: 5, lopThisMonth: 0 },
  },
  {
    id: "EMP-0412", salutation: "Mr.", name: "R. Muthukumar", gender: "Male", dob: "1992-07-19", bloodGroup: "A+",
    role: "Machine Operator", department: "Ring Frame", grade: "W2", reportsTo: "Shift Supervisor",
    employmentType: "Experienced", status: "Active", doj: "2021-08-16", prevExpYears: 3,
    prevExpDetail: "3 yrs — Bannari Amman Spinning (ring frame tenter)",
    phone: "+91 98430 11234", altPhone: "—", email: "muthu.r@mehala.in",
    address: "15 Perumal Koil St, Tiruppur 641601, Tamil Nadu", emergencyContact: "Wife — Deepa +91 98430 55667",
    qualification: "10th Std", institution: "Govt Higher Sec School", passYear: 2008,
    aadhaar: "2210 8834 5567", pan: "BXMPM8834P", uan: "100412334455", esiNo: "5004123344",
    monthlyGross: 26500, ctc: 342000,
    documents: [doc("Aadhaar", "2210 8834 5567"), doc("PAN", "BXMPM8834P"), doc("Experience Certificate", "BASM/EXP/2021"), doc("Bank Passbook", "HDFC ...1122"), doc("Photo", "IMG-0412"), doc("Degree Certificate", "—", false, false)],
    salaryHistory: history3(26500, "HDFC Bank", "50100...1122"),
    bankHistory: [{ bank: "HDFC Bank", account: "50100...1122", ifsc: "HDFC0001234", from: "2021-08-16", to: "Current" }],
    leave: { el: 8, cl: 5, sl: 4, lopThisMonth: 0 },
  },
  {
    id: "EMP-0521", salutation: "Ms.", name: "A. Devi", gender: "Female", dob: "1994-02-28", bloodGroup: "B+",
    role: "Quality Manager", department: "Quality", grade: "E2", reportsTo: "Factory Manager",
    employmentType: "Experienced", status: "Active", doj: "2020-01-06", prevExpYears: 4,
    prevExpDetail: "4 yrs — SICO Labs (yarn testing)",
    phone: "+91 90031 22110", altPhone: "—", email: "devi.a@mehala.in",
    address: "42 Kamaraj Rd, Tiruppur 641602, Tamil Nadu", emergencyContact: "Father — Arumugam +91 90031 33220",
    qualification: "M.Sc. Textile Chemistry", institution: "Bharathiar University", passYear: 2016,
    aadhaar: "9911 2233 4455", pan: "CDLPA2233M", uan: "100521445566", esiNo: "—",
    monthlyGross: 41000, ctc: 552000,
    documents: [doc("Aadhaar", "9911 2233 4455"), doc("PAN", "CDLPA2233M"), doc("Degree Certificate", "BU/MSC/2016"), doc("Experience Certificate", "SICO/EXP/2020"), doc("Bank Passbook", "HDFC ...5521"), doc("Photo", "IMG-0521")],
    salaryHistory: history3(41000, "HDFC Bank", "50100...5521"),
    bankHistory: [{ bank: "HDFC Bank", account: "50100...5521", ifsc: "HDFC0001234", from: "2020-01-06", to: "Current" }],
    leave: { el: 12, cl: 6, sl: 6, lopThisMonth: 0 },
  },
  {
    id: "EMP-0467", salutation: "Ms.", name: "S. Kavitha", gender: "Female", dob: "1996-09-10", bloodGroup: "O-",
    role: "Checker", department: "Auto Coner", grade: "W1", reportsTo: "Line Supervisor",
    employmentType: "Experienced", status: "Active", doj: "2022-11-21", prevExpYears: 2,
    prevExpDetail: "2 yrs — Eastman Exports (garment checking)",
    phone: "+91 90470 33221", altPhone: "—", email: "kavitha.s@mehala.in",
    address: "3 Anna Nagar, Tiruppur 641603, Tamil Nadu", emergencyContact: "Mother — Selvi +91 90470 44330",
    qualification: "12th Std", institution: "Govt Girls Hr Sec School", passYear: 2013,
    aadhaar: "5566 7788 9900", pan: "DKMPK7788Q", uan: "100467556677", esiNo: "5004675566",
    monthlyGross: 24800, ctc: 318000,
    documents: [doc("Aadhaar", "5566 7788 9900"), doc("PAN", "DKMPK7788Q"), doc("Experience Certificate", "EE/EXP/2022"), doc("Bank Passbook", "Canara ...4467"), doc("Photo", "IMG-0467"), doc("Degree Certificate", "—", false, false)],
    salaryHistory: [
      { fy: "2024-25", monthlyGross: 22800, annualPaid: 273600, bank: "Canara Bank", account: "1109...4467", creditedDay: "1st of month" },
      { fy: "2025-26", monthlyGross: 24800, annualPaid: 297600, bank: "Canara Bank", account: "1109...4467", creditedDay: "1st of month" },
    ],
    bankHistory: [{ bank: "Canara Bank", account: "1109...4467", ifsc: "CNRB0001109", from: "2022-11-21", to: "Current" }],
    leave: { el: 6, cl: 4, sl: 3, lopThisMonth: 1 },
  },
  {
    id: "EMP-0501", salutation: "Mr.", name: "M. Ibrahim", gender: "Male", dob: "1990-12-05", bloodGroup: "AB+",
    role: "Store Manager", department: "Stores", grade: "E1", reportsTo: "Factory Manager",
    employmentType: "Experienced", status: "Active", doj: "2018-05-14", prevExpYears: 5,
    prevExpDetail: "5 yrs — Precot Meridian (raw material stores)",
    phone: "+91 98652 11009", altPhone: "—", email: "ibrahim.m@mehala.in",
    address: "19 Khaderpet, Tiruppur 641601, Tamil Nadu", emergencyContact: "Wife — Fathima +91 98652 22118",
    qualification: "B.Com", institution: "Bharathiar University", passYear: 2011,
    aadhaar: "3344 5566 7788", pan: "EFMPI5566R", uan: "100501667788", esiNo: "—",
    monthlyGross: 27400, ctc: 358000,
    documents: [doc("Aadhaar", "3344 5566 7788"), doc("PAN", "EFMPI5566R"), doc("Degree Certificate", "BU/BCOM/2011"), doc("Experience Certificate", "PM/EXP/2018"), doc("Bank Passbook", "Axis ...5501"), doc("Photo", "IMG-0501")],
    salaryHistory: history3(27400, "Axis Bank", "9110...5501"),
    bankHistory: [{ bank: "Axis Bank", account: "9110...5501", ifsc: "UTIB0009110", from: "2018-05-14", to: "Current" }],
    leave: { el: 10, cl: 5, sl: 5, lopThisMonth: 0 },
  },
  {
    id: "EMP-0299", salutation: "Ms.", name: "P. Lakshmi", gender: "Female", dob: "1998-04-22", bloodGroup: "A-",
    role: "Packing Staff", department: "Packing", grade: "W1", reportsTo: "Line Supervisor",
    employmentType: "Fresher", status: "Probation", doj: "2025-11-03", prevExpYears: 0,
    prevExpDetail: "Fresher — first job",
    phone: "+91 90032 44551", altPhone: "—", email: "lakshmi.p@mehala.in",
    address: "7 Kumaran Nagar, Tiruppur 641604, Tamil Nadu", emergencyContact: "Father — Palani +91 90032 55662",
    qualification: "12th Std", institution: "Govt Hr Sec School", passYear: 2016,
    aadhaar: "8899 0011 2233", pan: "GHMPL0011S", uan: "100299001122", esiNo: "5002990011",
    monthlyGross: 22100, ctc: 282000,
    documents: [doc("Aadhaar", "8899 0011 2233"), doc("PAN", "GHMPL0011S"), doc("Bank Passbook", "IOB ...2299"), doc("Photo", "IMG-0299"), doc("Degree Certificate", "—", false, false), doc("Experience Certificate", "—", false, false)],
    salaryHistory: [
      { fy: "2025-26", monthlyGross: 22100, annualPaid: 176800, bank: "Indian Overseas Bank", account: "0044...2299", creditedDay: "1st of month" },
    ],
    bankHistory: [{ bank: "Indian Overseas Bank", account: "0044...2299", ifsc: "IOBA0000044", from: "2025-11-03", to: "Current" }],
    leave: { el: 2, cl: 3, sl: 2, lopThisMonth: 1 },
  },
  {
    id: "EMP-0102", salutation: "Mr.", name: "K. Srinivas", gender: "Male", dob: "1982-03-18", bloodGroup: "B+",
    role: "Marketing Head", department: "Sales & Marketing", grade: "M1", reportsTo: "CEO",
    employmentType: "Experienced", status: "Active", doj: "2014-02-10", prevExpYears: 10,
    prevExpDetail: "10 yrs — Arvind Ltd (yarn marketing, export)",
    phone: "+91 98400 55112", altPhone: "—", email: "srinivas.k@mehala.in",
    address: "56 Avinashi Rd, Tiruppur 641602, Tamil Nadu", emergencyContact: "Wife — Radha +91 98400 66223",
    qualification: "MBA — Marketing", institution: "PSG Institute of Management", passYear: 2006,
    aadhaar: "1122 3344 5566", pan: "IJMPS3344T", uan: "100102334455", esiNo: "—",
    monthlyGross: 92000, ctc: 1280000,
    documents: [doc("Aadhaar", "1122 3344 5566"), doc("PAN", "IJMPS3344T"), doc("Degree Certificate", "PSG/MBA/2006"), doc("Experience Certificate", "ARV/EXP/2014"), doc("Bank Passbook", "HDFC ...0102"), doc("Photo", "IMG-0102")],
    salaryHistory: history3(92000, "HDFC Bank", "50100...0102"),
    bankHistory: [{ bank: "HDFC Bank", account: "50100...0102", ifsc: "HDFC0001234", from: "2014-02-10", to: "Current" }],
    leave: { el: 14, cl: 6, sl: 6, lopThisMonth: 0 },
  },
  {
    id: "EMP-0055", salutation: "Ms.", name: "R. Anitha", gender: "Female", dob: "1987-06-30", bloodGroup: "O+",
    role: "HR Manager", department: "Human Resources", grade: "M1", reportsTo: "CEO",
    employmentType: "Experienced", status: "Active", doj: "2016-09-05", prevExpYears: 7,
    prevExpDetail: "7 yrs — SCM Garments (HR & IR)",
    phone: "+91 98941 00551", altPhone: "—", email: "anitha.r@mehala.in",
    address: "11 Nehru St, Tiruppur 641601, Tamil Nadu", emergencyContact: "Husband — Karthik +91 98941 11662",
    qualification: "MBA — HR", institution: "Bharathiar University", passYear: 2009,
    aadhaar: "6677 8899 0011", pan: "KLMPA8899U", uan: "100055889900", esiNo: "—",
    monthlyGross: 68000, ctc: 920000,
    documents: [doc("Aadhaar", "6677 8899 0011"), doc("PAN", "KLMPA8899U"), doc("Degree Certificate", "BU/MBA/2009"), doc("Experience Certificate", "SCM/EXP/2016"), doc("Bank Passbook", "ICICI ...0055"), doc("Photo", "IMG-0055")],
    salaryHistory: history3(68000, "ICICI Bank", "6023...0055"),
    bankHistory: [{ bank: "ICICI Bank", account: "6023...0055", ifsc: "ICIC0006023", from: "2016-09-05", to: "Current" }],
    leave: { el: 13, cl: 6, sl: 6, lopThisMonth: 0 },
  },
  {
    id: "EMP-0601", salutation: "Mr.", name: "T. Ilango", gender: "Male", dob: "1983-08-08", bloodGroup: "A+",
    role: "Production Manager", department: "Production", grade: "M2", reportsTo: "Factory Manager",
    employmentType: "Experienced", status: "Active", doj: "2013-07-22", prevExpYears: 9,
    prevExpDetail: "9 yrs — Super Spinning Mills (production)",
    phone: "+91 98652 66010", altPhone: "—", email: "ilango.t@mehala.in",
    address: "27 Kongu Nagar, Tiruppur 641607, Tamil Nadu", emergencyContact: "Wife — Kala +91 98652 77121",
    qualification: "B.Tech Textile Technology", institution: "Anna University", passYear: 2004,
    aadhaar: "2233 4455 6677", pan: "MNMPI4455V", uan: "100601445566", esiNo: "—",
    monthlyGross: 78000, ctc: 1050000,
    documents: [doc("Aadhaar", "2233 4455 6677"), doc("PAN", "MNMPI4455V"), doc("Degree Certificate", "AU/BT/2004"), doc("Experience Certificate", "SSM/EXP/2013"), doc("Bank Passbook", "HDFC ...0601"), doc("Photo", "IMG-0601")],
    salaryHistory: history3(78000, "HDFC Bank", "50100...0601"),
    bankHistory: [{ bank: "HDFC Bank", account: "50100...0601", ifsc: "HDFC0001234", from: "2013-07-22", to: "Current" }],
    leave: { el: 12, cl: 5, sl: 6, lopThisMonth: 0 },
  },
  {
    id: "EMP-0733", salutation: "Mr.", name: "S. Bharath", gender: "Male", dob: "2001-01-15", bloodGroup: "B-",
    role: "Tailor", department: "Stitching", grade: "W1", reportsTo: "Tailoring Master",
    employmentType: "Fresher", status: "Probation", doj: "2026-06-01", prevExpYears: 0,
    prevExpDetail: "Fresher — ITI trade certificate",
    phone: "+91 90475 88770", altPhone: "—", email: "bharath.s@mehala.in",
    address: "9 Velampalayam, Tiruppur 641652, Tamil Nadu", emergencyContact: "Father — Selvam +91 90475 99881",
    qualification: "ITI — Sewing Technology", institution: "Govt ITI Tiruppur", passYear: 2020,
    aadhaar: "9900 1122 3344", pan: "OPMPB1122W", uan: "100733112233", esiNo: "5007331122",
    monthlyGross: 20500, ctc: 262000,
    documents: [doc("Aadhaar", "9900 1122 3344"), doc("PAN", "OPMPB1122W"), doc("Degree Certificate", "ITI/ST/2020"), doc("Bank Passbook", "TMB ...0733"), doc("Photo", "IMG-0733"), doc("Experience Certificate", "—", false, false)],
    salaryHistory: [
      { fy: "2025-26", monthlyGross: 20500, annualPaid: 41000, bank: "Tamilnad Mercantile Bank", account: "5522...0733", creditedDay: "1st of month" },
    ],
    bankHistory: [{ bank: "Tamilnad Mercantile Bank", account: "5522...0733", ifsc: "TMBL0000552", from: "2026-06-01", to: "Current" }],
    leave: { el: 1, cl: 2, sl: 1, lopThisMonth: 0 },
  },
  {
    id: "EMP-0808", salutation: "Mr.", name: "D. Rajesh", gender: "Male", dob: "1979-10-25", bloodGroup: "O+",
    role: "Accounts Manager", department: "Accounts & Finance", grade: "M1", reportsTo: "CEO",
    employmentType: "Experienced", status: "Active", doj: "2012-04-02", prevExpYears: 12,
    prevExpDetail: "12 yrs — CA firm + Loyal Textiles (finance)",
    phone: "+91 98430 80080", altPhone: "—", email: "rajesh.d@mehala.in",
    address: "34 RKV Rd, Tiruppur 641604, Tamil Nadu", emergencyContact: "Wife — Meena +91 98430 90091",
    qualification: "M.Com, CA (Inter)", institution: "ICAI / Bharathiar University", passYear: 2003,
    aadhaar: "4455 6677 8899", pan: "QRMPR6677X", uan: "100808667788", esiNo: "—",
    monthlyGross: 85000, ctc: 1150000,
    documents: [doc("Aadhaar", "4455 6677 8899"), doc("PAN", "QRMPR6677X"), doc("Degree Certificate", "ICAI/2003"), doc("Experience Certificate", "LT/EXP/2012"), doc("Bank Passbook", "SBI ...0808"), doc("Photo", "IMG-0808")],
    salaryHistory: history3(85000, "SBI", "3011...0808"),
    bankHistory: [{ bank: "SBI", account: "3011...0808", ifsc: "SBIN0004411", from: "2012-04-02", to: "Current" }],
    leave: { el: 13, cl: 6, sl: 6, lopThisMonth: 0 },
  },
];

// ---- Derived helpers -------------------------------------------------------

const TODAY = new Date("2026-07-19");

export function tenure(doj: string): { years: number; months: number; days: number; totalDays: number; label: string } {
  const start = new Date(doj);
  const totalDays = Math.floor((TODAY.getTime() - start.getTime()) / 86400000);
  let years = TODAY.getFullYear() - start.getFullYear();
  let months = TODAY.getMonth() - start.getMonth();
  let days = TODAY.getDate() - start.getDate();
  if (days < 0) { months -= 1; days += 30; }
  if (months < 0) { years -= 1; months += 12; }
  const label = years > 0 ? `${years}y ${months}m` : `${months}m ${days}d`;
  return { years, months, days, totalDays, label };
}

export function totalExperience(emp: HrEmployee): number {
  return +(tenure(emp.doj).totalDays / 365 + emp.prevExpYears).toFixed(1);
}

export function roleGroup(role: string): "Management" | "Staff" | "Supervisor" | "Worker" | "Support" {
  if (["Chairman", "Managing Director", "CEO", "General Manager", "Factory Manager", "Production Manager", "HR Manager", "Accounts Manager", "Marketing Head", "Sales Manager", "Store Manager", "Purchase Manager", "Quality Manager"].includes(role)) return "Management";
  if (["HR Executive", "Maintenance Engineer"].includes(role)) return "Staff";
  if (["Shift Supervisor", "Line Supervisor", "Cutting Master", "Tailoring Master"].includes(role)) return "Supervisor";
  if (["Machine Operator", "Tailor", "Checker", "Ironing / Pressing", "Packing Staff", "Helper / Labour"].includes(role)) return "Worker";
  return "Support";
}
