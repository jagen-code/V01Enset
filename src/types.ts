export interface User {
  email: string;
  name: string;
  role: 'Admin' | 'User';
}

export interface Comment {
  id: string;
  userEmail: string;
  userName: string;
  commentText: string;
  createdAt: string;
}

export interface Asset {
  id: string;
  assetId: string;
  description: string;
  imagePath: string;
  pdfPath: string;
  serialNumber: string;
  category: string;
  status: string;
  location: string;
  technician: string;
  serviceOrder: string;
  checkOutDate: string;
  expectedReturnDate: string;
  actualReturnDate: string;
  conditionOut: string;
  conditionIn: string;
  calibrationDueDate: string;
  lastInspectionDate: string;
  notes: string;
  comments: Comment[];
  qty?: number;
  qtyUnit?: string;
  additionalImages?: string[];
  createdAt: string;
  updatedAt: string;
}

export interface NotificationLog {
  id: string;
  assetId: string;
  assetName: string;
  technician: string;
  type: 'Overdue' | 'Calibration';
  recipientEmail: string;
  subject: string;
  body: string;
  sentAt: string;
}

export interface ServiceReport {
  id: string; // e.g. RP01, RP02, ...
  title: string;
  assetId: string;
  assetDescription?: string;
  technician: string;
  date: string;
  content: string; // markdown report body
  status: 'Draft' | 'Finalized';
  createdAt: string;
  updatedAt: string;
  
  // New manual inputs
  endUser?: string;
  company?: string;
  client?: string;
  workOrder?: string;
  mobDate?: string;
  demobDate?: string;
  siteName?: string;
  
  // Approval workflow names & signatures
  preparedBy?: string;
  preparedBySig?: string;
  reviewedBy?: string;
  reviewedBySig?: string;
  approvedBy?: string;
  approvedBySig?: string;

  // New Service Report Input Sections
  summary?: string;
  technicalNotes?: string;
  dailyProgress?: string;
  asFoundNote?: string;
  asFoundImages?: string[];
  asFoundImageDescriptions?: string[];
  asLeftNote?: string;
  asLeftImages?: string[];
  asLeftImageDescriptions?: string[];
  safetyCompliance?: string;
  recommendations?: string;
}

export const CATEGORIES = [
  "Power Tools",
  "Electrical Equipment",
  "Instrument Equipment",
  "Safety Equipment",
  "Mechanical",
  "Computer/IT"
];

export const STATUSES = [
  "Available",
  "Checked Out",
  "In Maintenance",
  "Calibration Pending",
  "Inspection Pending",
  "Out of Service"
];

export const CONDITIONS = [
  "New",
  "Good",
  "Fair",
  "Poor",
  "Damaged"
];

export const QTY_UNITS = [
  "Unit",
  "Lot",
  "Pcs",
  "Litter",
  "Kg"
];
