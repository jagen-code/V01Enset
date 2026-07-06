import express from 'express';
import path from 'path';
import fs from 'fs';
import { createServer as createViteServer } from 'vite';
import { GoogleGenAI, Type } from '@google/genai';
import dotenv from 'dotenv';

dotenv.config();

const app = express();
const PORT = Number(process.env.PORT) || 8080;
const HOST = '0.0.0.0';

// Set up directories
const DB_FILE = path.join(process.cwd(), 'db.json');
const UPLOADS_DIR = path.join(process.cwd(), 'uploads');

if (!fs.existsSync(UPLOADS_DIR)) {
  fs.mkdirSync(UPLOADS_DIR, { recursive: true });
}

// Increase limits for Base64 image & PDF payloads
app.use(express.json({ limit: '50mb' }));
app.use(express.urlencoded({ limit: '50mb', extended: true }));

// Serve uploaded files statically
app.use('/uploads', express.static(UPLOADS_DIR));

// Interfaces
interface User {
  email: string;
  password?: string;
  role: 'Admin' | 'User';
  name: string;
}

interface Comment {
  id: string;
  userEmail: string;
  userName: string;
  commentText: string;
  createdAt: string;
}

interface Asset {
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

interface NotificationLog {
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

interface ServiceReport {
  id: string;
  title: string;
  assetId: string;
  assetDescription?: string;
  technician: string;
  date: string;
  content: string;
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

interface DB {
  users: User[];
  assets: Asset[];
  notificationsLog: NotificationLog[];
  serviceReports?: ServiceReport[];
  categories?: string[];
  passwordResets?: { email: string; token: string; expiresAt: number }[];
  sentEmails?: { id: string; to: string; subject: string; body: string; sentAt: string }[];
  settings?: {
    logo?: string;
    backupScheduleEnabled?: boolean;
    backupScheduleTime?: string;
    backupScheduleFrequency?: 'daily' | 'weekly';
    backupScheduleWeeklyDay?: number;
    backupScheduleLastRun?: string;
  };
}

const DEFAULT_CATEGORIES = [
  "Power Tools",
  "Electrical Equipment",
  "Instrument Equipment",
  "Safety Equipment",
  "Mechanical",
  "Computer/IT"
];

const DEFAULT_DB: DB = {
  categories: DEFAULT_CATEGORIES,
  users: [
    {
      email: "jagen@ensetcorp.my",
      password: "password123",
      role: "Admin",
      name: "Jagen (Admin)"
    },
    {
      email: "admin@ensetcorp.my",
      password: "admin123",
      role: "Admin",
      name: "System Admin"
    },
    {
      email: "tech1@ensetcorp.my",
      password: "password123",
      role: "User",
      name: "Tech Officer One"
    },
    {
      email: "user@ensetcorp.my",
      password: "password123",
      role: "User",
      name: "Standard User"
    }
  ],
  assets: [
    {
      id: "1",
      assetId: "AST-4092",
      description: "Fluke 87V Industrial Multimeter",
      imagePath: "",
      pdfPath: "",
      serialNumber: "FL87V-90821",
      category: "Electrical Test Equipment",
      status: "Available",
      location: "Calibration Lab B",
      technician: "",
      serviceOrder: "",
      checkOutDate: "",
      expectedReturnDate: "",
      actualReturnDate: "",
      conditionOut: "Good",
      conditionIn: "",
      calibrationDueDate: "2026-07-15", // In 15 days, calibration alert pending!
      lastInspectionDate: "2025-07-15",
      notes: "Last calibrated in July 2025. Standard calibration cycle of 12 months.",
      comments: [
        {
          id: "c1",
          userEmail: "tech1@ensetcorp.my",
          userName: "Tech Officer One",
          commentText: "Passed internal verification. Ready for field use.",
          createdAt: "2026-06-15T10:00:00.000Z"
        }
      ],
      createdAt: "2026-06-01T08:00:00.000Z",
      updatedAt: "2026-06-15T10:00:00.000Z"
    },
    {
      id: "2",
      assetId: "AST-8120",
      description: "Hilti TE 60-ATC Combihammer",
      imagePath: "",
      pdfPath: "",
      serialNumber: "HT60-32981A",
      category: "Power Tools",
      status: "Checked Out",
      location: "Site Alpha Metro",
      technician: "tech1@ensetcorp.my",
      serviceOrder: "SO-2026-9811",
      checkOutDate: "2026-06-10",
      expectedReturnDate: "2026-06-25", // Overdue expected return!
      actualReturnDate: "",
      conditionOut: "Good",
      conditionIn: "",
      calibrationDueDate: "2027-01-10",
      lastInspectionDate: "2026-01-10",
      notes: "Assigned for heavy concrete drilling.",
      comments: [],
      createdAt: "2026-06-10T09:00:00.000Z",
      updatedAt: "2026-06-10T09:15:00.000Z"
    }
  ],
  notificationsLog: [
    {
      id: "notif-001",
      assetId: "AST-8120",
      assetName: "Hilti TE 60-ATC Combihammer",
      technician: "tech1@ensetcorp.my",
      type: "Overdue",
      recipientEmail: "tech1@ensetcorp.my",
      subject: "[OVERDUE NOTICE] Assigned Equipment AST-8120 is Overdue",
      body: "Hello Tech Officer One,\n\nThis is an automated notification that the Hilti TE 60-ATC Combihammer (Serial: HT60-32981A, Service Order: SO-2026-9811) was expected back on 2026-06-25, which is now overdue.\n\nPlease update the check-in status or return the equipment to Site Alpha Metro.\n\nThank you,\nAsset Control Database System",
      sentAt: "2026-06-26T08:00:00.000Z"
    }
  ],
  serviceReports: []
};

// Database read/write helpers
function readDB(): DB {
  try {
    if (!fs.existsSync(DB_FILE)) {
      fs.writeFileSync(DB_FILE, JSON.stringify(DEFAULT_DB, null, 2));
      return DEFAULT_DB;
    }
    const data = fs.readFileSync(DB_FILE, 'utf-8');
    const db = JSON.parse(data);
    if (db.assets) {
      db.assets = db.assets.map((a: any) => ({
        ...a,
        lastInspectionDate: a.lastInspectionDate || ""
      }));
    }
    if (!db.serviceReports) {
      db.serviceReports = [];
      fs.writeFileSync(DB_FILE, JSON.stringify(db, null, 2));
    }
    if (!db.categories) {
      db.categories = [...DEFAULT_CATEGORIES];
      fs.writeFileSync(DB_FILE, JSON.stringify(db, null, 2));
    }
    return db;
  } catch (error) {
    console.error("Error reading database file, using fallback", error);
    return DEFAULT_DB;
  }
}

function writeDB(data: DB) {
  try {
    fs.writeFileSync(DB_FILE, JSON.stringify(data, null, 2));
  } catch (error) {
    console.error("Error writing to database file", error);
  }
}

// Custom simple auth token validator for API routes
function getSessionUser(req: express.Request): User | null {
  const authHeader = req.headers.authorization;
  if (!authHeader || !authHeader.startsWith('Bearer ')) {
    return null;
  }
  const email = authHeader.split(' ')[1];
  const dbData = readDB();
  const user = dbData.users.find(u => u.email.toLowerCase() === email.toLowerCase());
  if (user) {
    return { email: user.email, name: user.name, role: user.role };
  }
  return null;
}

// Authentication Endpoints
app.post('/api/auth/login', (req, res) => {
  const { email, password } = req.body;
  if (!email || !password) {
    return res.status(400).json({ error: "Email and password are required" });
  }

  const dbData = readDB();
  const user = dbData.users.find(u => u.email.toLowerCase() === email.toLowerCase());
  
  if (!user || user.password !== password) {
    return res.status(401).json({ error: "Invalid email or password" });
  }

  res.json({
    user: {
      email: user.email,
      name: user.name,
      role: user.role
    },
    token: user.email // Simplify token authentication
  });
});

app.post('/api/auth/forgot-password', (req, res) => {
  const { email } = req.body;
  if (!email) {
    return res.status(400).json({ error: "Email is required" });
  }

  const dbData = readDB();
  const user = dbData.users.find(u => u.email.toLowerCase() === email.trim().toLowerCase());
  if (!user) {
    return res.status(404).json({ error: "No registered user found with that email address." });
  }

  // Generate simple unique reset token
  const token = Math.random().toString(36).substring(2, 15) + Math.random().toString(36).substring(2, 15);
  const expiresAt = Date.now() + 3600000; // 1 hour validity

  if (!dbData.passwordResets) {
    dbData.passwordResets = [];
  }
  // Remove any previous pending resets for this email to avoid clutter
  dbData.passwordResets = dbData.passwordResets.filter(r => r.email.toLowerCase() !== email.trim().toLowerCase());
  
  dbData.passwordResets.push({
    email: email.trim().toLowerCase(),
    token,
    expiresAt
  });

  // Log simulated email
  if (!dbData.sentEmails) {
    dbData.sentEmails = [];
  }
  const mailId = 'mail_' + Math.random().toString(36).substring(2, 9);
  
  // Create relative link within SPA router (represented as a hash or search query)
  const resetLink = `/?resetToken=${token}&resetEmail=${encodeURIComponent(user.email)}`;

  dbData.sentEmails.push({
    id: mailId,
    to: user.email,
    subject: "Reset your Enset Asset Tracking password",
    body: `Hi ${user.name},\n\nWe received a request to reset the password for your Enset Asset Tracking account.\n\nTo reset your password, please click the link below or copy and paste it into your browser:\n\n${resetLink}\n\nThis link is valid for 1 hour. If you did not make this request, you can safely ignore this email.\n\nBest regards,\nEnset IT Administrator Team`,
    sentAt: new Date().toISOString()
  });

  writeDB(dbData);

  res.json({ success: true, message: "Reset email sent successfully (simulated)." });
});

app.post('/api/auth/reset-password', (req, res) => {
  const { email, token, password } = req.body;
  if (!email || !token || !password) {
    return res.status(400).json({ error: "Email, token, and password are required." });
  }

  if (password.trim().length < 4) {
    return res.status(400).json({ error: "Password must be at least 4 characters long." });
  }

  const dbData = readDB();
  
  // Clean expired resets first
  const now = Date.now();
  if (dbData.passwordResets) {
    dbData.passwordResets = dbData.passwordResets.filter(r => r.expiresAt > now);
  } else {
    dbData.passwordResets = [];
  }

  const resetRecord = dbData.passwordResets.find(
    r => r.email.toLowerCase() === email.trim().toLowerCase() && r.token === token
  );

  if (!resetRecord) {
    return res.status(400).json({ error: "Invalid or expired password reset token. Please request a new link." });
  }

  const user = dbData.users.find(u => u.email.toLowerCase() === email.trim().toLowerCase());
  if (!user) {
    return res.status(404).json({ error: "User not found." });
  }

  // Update password
  user.password = password;

  // Remove the used reset token
  dbData.passwordResets = dbData.passwordResets.filter(r => r !== resetRecord);

  // Add confirmation email
  const mailId = 'mail_' + Math.random().toString(36).substring(2, 9);
  dbData.sentEmails = dbData.sentEmails || [];
  dbData.sentEmails.push({
    id: mailId,
    to: user.email,
    subject: "Your Enset Asset Tracking password was reset",
    body: `Hi ${user.name},\n\nThis is a confirmation that your password for Enset Asset Tracking has been updated successfully.\n\nIf you did not perform this change, please contact a System Administrator immediately.\n\nBest regards,\nEnset IT Administrator Team`,
    sentAt: new Date().toISOString()
  });

  writeDB(dbData);

  res.json({ success: true, message: "Password updated successfully." });
});

app.get('/api/auth/sent-emails', (req, res) => {
  const dbData = readDB();
  res.json(dbData.sentEmails || []);
});

app.delete('/api/auth/sent-emails', (req, res) => {
  const dbData = readDB();
  dbData.sentEmails = [];
  writeDB(dbData);
  res.json({ success: true, message: "Emails deleted successfully." });
});

// Categories Endpoints
app.get('/api/categories', (req, res) => {
  const dbData = readDB();
  res.json(dbData.categories || DEFAULT_CATEGORIES);
});

app.post('/api/categories', (req, res) => {
  const currentUser = getSessionUser(req);
  if (!currentUser) {
    return res.status(401).json({ error: "Unauthorized" });
  }

  const { category } = req.body;
  if (!category || !category.trim()) {
    return res.status(400).json({ error: "Category name is required" });
  }

  const trimmedCategory = category.trim();
  const dbData = readDB();
  if (!dbData.categories) {
    dbData.categories = [...DEFAULT_CATEGORIES];
  }

  const exists = dbData.categories.some(c => c.toLowerCase() === trimmedCategory.toLowerCase());
  if (exists) {
    return res.status(400).json({ error: "Category already exists" });
  }

  dbData.categories.push(trimmedCategory);
  writeDB(dbData);

  res.status(201).json({ category: trimmedCategory });
});

app.delete('/api/categories/:categoryName?', (req, res) => {
  const currentUser = getSessionUser(req);
  if (!currentUser) {
    return res.status(401).json({ error: "Unauthorized" });
  }
  if (currentUser.role !== 'Admin') {
    return res.status(403).json({ error: "Access denied. Admin role required." });
  }

  let categoryToDelete = '';
  if (req.params.categoryName) {
    try {
      categoryToDelete = decodeURIComponent(req.params.categoryName);
    } catch (e) {
      categoryToDelete = req.params.categoryName;
    }
  } else if (req.query.name) {
    categoryToDelete = String(req.query.name);
  }

  if (!categoryToDelete) {
    return res.status(400).json({ error: "Category name is required" });
  }

  const dbData = readDB();
  if (!dbData.categories) {
    dbData.categories = [...DEFAULT_CATEGORIES];
  }

  const index = dbData.categories.findIndex(c => c.toLowerCase() === categoryToDelete.toLowerCase());
  if (index === -1) {
    return res.status(404).json({ error: "Category not found" });
  }

  // Remove category
  dbData.categories.splice(index, 1);
  writeDB(dbData);

  res.json({ success: true, message: `Category "${categoryToDelete}" deleted successfully.` });
});

// Users Panel Management (Admin Only for writing, Any Authenticated User for reading)
app.get('/api/settings', (req, res) => {
  const dbData = readDB();
  res.json(dbData.settings || {});
});

app.post('/api/settings', (req, res) => {
  const currentUser = getSessionUser(req);
  if (!currentUser || currentUser.role !== 'Admin') {
    return res.status(403).json({ error: "Access denied. Admin role required." });
  }
  const settingsData = req.body;
  const dbData = readDB();
  dbData.settings = { ...dbData.settings, ...settingsData };
  writeDB(dbData);
  res.json({ success: true, settings: dbData.settings });
});

app.post('/api/settings/logo', (req, res) => {
  const { logo } = req.body;
  const dbData = readDB();
  dbData.settings = { ...dbData.settings, logo };
  writeDB(dbData);
  res.json({ success: true, logo });
});

app.get('/api/users', (req, res) => {
  const currentUser = getSessionUser(req);
  if (!currentUser) {
    return res.status(401).json({ error: "Access denied. Please log in." });
  }

  const dbData = readDB();
  // Don't return passwords
  const usersSecure = dbData.users.filter(u => u.email !== 'admin@ensetcorp.my').map(({ email, role, name }) => ({ email, role, name }));
  res.json(usersSecure);
});

app.post('/api/users', (req, res) => {
  const currentUser = getSessionUser(req);
  if (!currentUser || currentUser.role !== 'Admin') {
    return res.status(403).json({ error: "Access denied. Admin role required." });
  }

  const { email, password, role, name } = req.body;
  if (!email || !password || !role || !name) {
    return res.status(400).json({ error: "Email, password, role and name are required" });
  }

  const dbData = readDB();
  const exists = dbData.users.some(u => u.email.toLowerCase() === email.toLowerCase());
  if (exists) {
    return res.status(400).json({ error: "User with this email already exists" });
  }

  const newUser: User = {
    email: email.toLowerCase(),
    password,
    role: role === 'Admin' ? 'Admin' : 'User',
    name
  };

  dbData.users.push(newUser);
  writeDB(dbData);

  res.json({ email: newUser.email, role: newUser.role, name: newUser.name });
});

app.delete('/api/users/:email', (req, res) => {
  const currentUser = getSessionUser(req);
  if (!currentUser || currentUser.role !== 'Admin') {
    return res.status(403).json({ error: "Access denied. Admin role required." });
  }

  const emailToDelete = req.params.email.toLowerCase();
  if (emailToDelete === currentUser.email.toLowerCase()) {
    return res.status(400).json({ error: "Cannot delete your own admin account" });
  }

  const dbData = readDB();
  const index = dbData.users.findIndex(u => u.email.toLowerCase() === emailToDelete);
  if (index === -1) {
    return res.status(404).json({ error: "User not found" });
  }

  dbData.users.splice(index, 1);
  writeDB(dbData);

  res.json({ success: true, message: "User deleted successfully" });
});

app.put('/api/users/:email/password', (req, res) => {
  const currentUser = getSessionUser(req);
  if (!currentUser || currentUser.role !== 'Admin') {
    return res.status(403).json({ error: "Access denied. Admin role required." });
  }

  const emailToUpdate = req.params.email.toLowerCase();
  const { password } = req.body;
  if (!password || password.trim().length < 4) {
    return res.status(400).json({ error: "Password must be at least 4 characters long" });
  }

  const dbData = readDB();
  const user = dbData.users.find(u => u.email.toLowerCase() === emailToUpdate);
  if (!user) {
    return res.status(404).json({ error: "User not found" });
  }

  user.password = password;
  writeDB(dbData);

  res.json({ success: true, message: "Password updated successfully" });
});

// Assets Endpoints

app.get('/api/export', (req, res) => {
  const currentUser = getSessionUser(req);
  if (!currentUser || currentUser.role !== 'Admin') {
    return res.status(403).json({ error: "Access denied. Admin role required." });
  }
  const dbData = readDB();
  res.json(dbData);
});

app.post('/api/restore', (req, res) => {
  const currentUser = getSessionUser(req);
  if (!currentUser || currentUser.role !== 'Admin') {
    return res.status(403).json({ error: "Access denied. Admin role required." });
  }
  try {
    const backupData = req.body;
    if (!backupData || !backupData.assets) {
      return res.status(400).json({ error: 'Invalid backup file format' });
    }
    
    const dbData = readDB();
    
    dbData.assets = backupData.assets || [];
    dbData.users = backupData.users || dbData.users;
    if (backupData.categories) {
      dbData.categories = backupData.categories;
    }
    if (backupData.notifications) {
      dbData.notificationsLog = backupData.notifications;
    }
    if (backupData.serviceReports) {
      dbData.serviceReports = backupData.serviceReports;
    }
    if (backupData.settings) {
      dbData.settings = backupData.settings;
    }
    
    writeDB(dbData);
    res.json({ success: true });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Failed to restore database' });
  }
});

app.get('/api/assets', (req, res) => {
  const dbData = readDB();
  res.json(dbData.assets);
});

app.get('/api/assets/:id', (req, res) => {
  const dbData = readDB();
  const asset = dbData.assets.find(a => a.id === req.params.id);
  if (!asset) {
    return res.status(404).json({ error: "Asset not found" });
  }
  res.json(asset);
});

app.post('/api/assets', (req, res) => {
  const currentUser = getSessionUser(req);
  if (!currentUser) {
    return res.status(401).json({ error: "Unauthorized" });
  }

  const assetData = req.body;
  if (!assetData.assetId || !assetData.description) {
    return res.status(400).json({ error: "Asset Unique ID and Equipment Description are required" });
  }

  const dbData = readDB();
  
  // Double-check Asset ID uniqueness
  const exists = dbData.assets.some(a => a.assetId.toLowerCase() === assetData.assetId.toLowerCase());
  if (exists) {
    return res.status(400).json({ error: `Asset ID "${assetData.assetId}" is already taken.` });
  }

  const newAsset: Asset = {
    id: String(Date.now()),
    assetId: assetData.assetId,
    description: assetData.description,
    imagePath: assetData.imagePath || "",
    pdfPath: assetData.pdfPath || "",
    serialNumber: assetData.serialNumber || "",
    category: assetData.category || "General",
    status: assetData.status || "Available",
    location: assetData.location || "",
    technician: assetData.technician || "",
    serviceOrder: assetData.serviceOrder || "",
    checkOutDate: assetData.checkOutDate || "",
    expectedReturnDate: assetData.expectedReturnDate || "",
    actualReturnDate: assetData.actualReturnDate || "",
    conditionOut: assetData.conditionOut || "Good",
    conditionIn: assetData.conditionIn || "",
    calibrationDueDate: assetData.calibrationDueDate || "",
    lastInspectionDate: assetData.lastInspectionDate || "",
    notes: assetData.notes || "",
    qty: assetData.qty !== undefined ? Number(assetData.qty) : 1,
    qtyUnit: assetData.qtyUnit || "Unit",
    additionalImages: assetData.additionalImages || [],
    comments: [],
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString()
  };

  dbData.assets.push(newAsset);
  writeDB(dbData);

  res.status(201).json(newAsset);
});

app.put('/api/assets/:id', (req, res) => {
  const currentUser = getSessionUser(req);
  if (!currentUser) {
    return res.status(401).json({ error: "Unauthorized" });
  }

  const assetIdToUpdate = req.params.id;
  const dbData = readDB();
  const index = dbData.assets.findIndex(a => a.id === assetIdToUpdate);
  
  if (index === -1) {
    return res.status(404).json({ error: "Asset not found" });
  }

  const existingAsset = dbData.assets[index];
  const updateData = req.body;

  // Protect Unique Asset ID uniqueness if it's being updated
  if (updateData.assetId && updateData.assetId.toLowerCase() !== existingAsset.assetId.toLowerCase()) {
    const isTaken = dbData.assets.some(a => a.id !== assetIdToUpdate && a.assetId.toLowerCase() === updateData.assetId.toLowerCase());
    if (isTaken) {
      return res.status(400).json({ error: `Asset ID "${updateData.assetId}" is already taken.` });
    }
  }

  // Update asset
  const updatedAsset: Asset = {
    ...existingAsset,
    assetId: updateData.assetId !== undefined ? updateData.assetId : existingAsset.assetId,
    description: updateData.description !== undefined ? updateData.description : existingAsset.description,
    imagePath: updateData.imagePath !== undefined ? updateData.imagePath : existingAsset.imagePath,
    pdfPath: updateData.pdfPath !== undefined ? updateData.pdfPath : existingAsset.pdfPath,
    serialNumber: updateData.serialNumber !== undefined ? updateData.serialNumber : existingAsset.serialNumber,
    category: updateData.category !== undefined ? updateData.category : existingAsset.category,
    status: updateData.status !== undefined ? updateData.status : existingAsset.status,
    location: updateData.location !== undefined ? updateData.location : existingAsset.location,
    technician: updateData.technician !== undefined ? updateData.technician : existingAsset.technician,
    serviceOrder: updateData.serviceOrder !== undefined ? updateData.serviceOrder : existingAsset.serviceOrder,
    checkOutDate: updateData.checkOutDate !== undefined ? updateData.checkOutDate : existingAsset.checkOutDate,
    expectedReturnDate: updateData.expectedReturnDate !== undefined ? updateData.expectedReturnDate : existingAsset.expectedReturnDate,
    actualReturnDate: updateData.actualReturnDate !== undefined ? updateData.actualReturnDate : existingAsset.actualReturnDate,
    conditionOut: updateData.conditionOut !== undefined ? updateData.conditionOut : existingAsset.conditionOut,
    conditionIn: updateData.conditionIn !== undefined ? updateData.conditionIn : existingAsset.conditionIn,
    calibrationDueDate: updateData.calibrationDueDate !== undefined ? updateData.calibrationDueDate : existingAsset.calibrationDueDate,
    lastInspectionDate: updateData.lastInspectionDate !== undefined ? updateData.lastInspectionDate : (existingAsset.lastInspectionDate || ""),
    notes: updateData.notes !== undefined ? updateData.notes : existingAsset.notes,
    qty: updateData.qty !== undefined ? Number(updateData.qty) : existingAsset.qty,
    qtyUnit: updateData.qtyUnit !== undefined ? updateData.qtyUnit : existingAsset.qtyUnit,
    additionalImages: updateData.additionalImages !== undefined ? updateData.additionalImages : existingAsset.additionalImages,
    updatedAt: new Date().toISOString()
  };

  // Log changes on technical comments feed automatically
  const changes: string[] = [];
  const fieldsToCompare = [
    { key: 'assetId', label: 'Asset ID' },
    { key: 'description', label: 'Description' },
    { key: 'serialNumber', label: 'Serial Number' },
    { key: 'category', label: 'Category' },
    { key: 'status', label: 'Status' },
    { key: 'location', label: 'Location' },
    { key: 'technician', label: 'Technician' },
    { key: 'serviceOrder', label: 'Service Order' },
    { key: 'checkOutDate', label: 'Check Out Date' },
    { key: 'expectedReturnDate', label: 'Expected Return Date' },
    { key: 'actualReturnDate', label: 'Actual Return Date' },
    { key: 'conditionOut', label: 'Condition Out' },
    { key: 'conditionIn', label: 'Condition In' },
    { key: 'calibrationDueDate', label: 'Calibration Due Date' },
    { key: 'lastInspectionDate', label: 'Last Inspection Date' },
    { key: 'notes', label: 'Notes' },
    { key: 'qty', label: 'Quantity' },
    { key: 'qtyUnit', label: 'Quantity Unit' },
    { key: 'imagePath', label: 'Image Attachment' },
    { key: 'pdfPath', label: 'PDF Document' }
  ];

  fieldsToCompare.forEach(({ key, label }) => {
    const prev = (existingAsset as any)[key];
    const curr = (updatedAsset as any)[key];

    // Normalize values
    const prevNormalized = (prev === undefined || prev === null) ? '' : String(prev).trim();
    const currNormalized = (curr === undefined || curr === null) ? '' : String(curr).trim();

    if (prevNormalized !== currNormalized) {
      const prevDisplay = prevNormalized === '' ? '[Empty]' : `"${prevNormalized}"`;
      const currDisplay = currNormalized === '' ? '[Empty]' : `"${currNormalized}"`;
      changes.push(`${label} updated from ${prevDisplay} to ${currDisplay}`);
    }
  });

  if (changes.length > 0) {
    if (!updatedAsset.comments) {
      updatedAsset.comments = [];
    }
    const newComment: Comment = {
      id: 'comment_' + Math.random().toString(36).substring(2, 9),
      userEmail: currentUser.email,
      userName: currentUser.name || currentUser.email,
      commentText: `🔧 Logged changes:\n- ` + changes.join('\n- '),
      createdAt: new Date().toISOString()
    };
    // Append the log comment at the beginning or end of comments list
    updatedAsset.comments.push(newComment);
  }

  dbData.assets[index] = updatedAsset;
  writeDB(dbData);

  res.json(updatedAsset);
});

app.delete('/api/assets/:id', (req, res) => {
  const currentUser = getSessionUser(req);
  if (!currentUser) {
    return res.status(401).json({ error: "Unauthorized" });
  }

  // CRITICAL SECURITY CHECK: Only admin is allowed to delete assets
  if (currentUser.role !== 'Admin') {
    return res.status(403).json({ error: "Forbidden. Only administrators have permission to delete assets." });
  }

  const assetIdToDelete = req.params.id;
  const dbData = readDB();
  const index = dbData.assets.findIndex(a => a.id === assetIdToDelete);

  if (index === -1) {
    return res.status(404).json({ error: "Asset not found" });
  }

  dbData.assets.splice(index, 1);
  writeDB(dbData);

  res.json({ success: true, message: "Asset deleted successfully" });
});

// Asset Comments Endpoints (Users can add, Admins can delete)
app.post('/api/assets/:id/comments', (req, res) => {
  const currentUser = getSessionUser(req);
  if (!currentUser) {
    return res.status(401).json({ error: "Unauthorized" });
  }

  const { commentText } = req.body;
  if (!commentText || !commentText.trim()) {
    return res.status(400).json({ error: "Comment text is required" });
  }

  const assetId = req.params.id;
  const dbData = readDB();
  const asset = dbData.assets.find(a => a.id === assetId);

  if (!asset) {
    return res.status(404).json({ error: "Asset not found" });
  }

  const newComment: Comment = {
    id: String(Date.now()),
    userEmail: currentUser.email,
    userName: currentUser.name,
    commentText: commentText.trim(),
    createdAt: new Date().toISOString()
  };

  if (!asset.comments) {
    asset.comments = [];
  }
  asset.comments.push(newComment);
  asset.updatedAt = new Date().toISOString();

  writeDB(dbData);

  res.status(201).json(newComment);
});

app.delete('/api/assets/:id/comments/:commentId', (req, res) => {
  const currentUser = getSessionUser(req);
  if (!currentUser) {
    return res.status(401).json({ error: "Unauthorized" });
  }

  // CRITICAL SECURITY CHECK: Only admin is allowed to delete asset comments/info
  if (currentUser.role !== 'Admin') {
    return res.status(403).json({ error: "Forbidden. Only administrators are allowed to delete comment logs." });
  }

  const { id: assetId, commentId } = req.params;
  const dbData = readDB();
  const asset = dbData.assets.find(a => a.id === assetId);

  if (!asset) {
    return res.status(404).json({ error: "Asset not found" });
  }

  const commentIndex = asset.comments.findIndex(c => c.id === commentId);
  if (commentIndex === -1) {
    return res.status(404).json({ error: "Comment not found" });
  }

  asset.comments.splice(commentIndex, 1);
  asset.updatedAt = new Date().toISOString();

  writeDB(dbData);

  res.json({ success: true, message: "Comment deleted successfully" });
});

// File upload endpoint
app.post('/api/upload', (req, res) => {
  const currentUser = getSessionUser(req);
  if (!currentUser) {
    return res.status(401).json({ error: "Unauthorized" });
  }

  const { filename, fileData } = req.body;
  if (!filename || !fileData) {
    return res.status(400).json({ error: "Filename and fileData are required" });
  }

  try {
    const matches = fileData.match(/^data:([A-Za-z-+\/]+);base64,(.+)$/);
    if (!matches || matches.length !== 3) {
      return res.status(400).json({ error: "Invalid base64 format. File must include correct base64 data URL header." });
    }

    const mimeType = matches[1];
    const base64Data = matches[2];
    const buffer = Buffer.from(base64Data, 'base64');

    const ext = path.extname(filename) || (mimeType.includes('pdf') ? '.pdf' : '.png');
    const baseName = path.basename(filename, ext).replace(/[^a-zA-Z0-9_-]/g, '_');
    const uniqueName = `${baseName}_${Date.now()}${ext}`;
    const filePath = path.join(UPLOADS_DIR, uniqueName);

    fs.writeFileSync(filePath, buffer);

    res.json({
      filePath: `/uploads/${uniqueName}`,
      mimeType,
      fileName: uniqueName
    });
  } catch (error: any) {
    console.error("Upload error:", error);
    res.status(500).json({ error: error.message || "Failed to save file on server." });
  }
});

// Notification Management and Simulated Email Log
app.get('/api/notifications', (req, res) => {
  const dbData = readDB();
  res.json(dbData.notificationsLog);
});

app.post('/api/notifications/trigger', (req, res) => {
  const currentUser = getSessionUser(req);
  if (!currentUser) {
    return res.status(401).json({ error: "Unauthorized" });
  }

  const dbData = readDB();
  const assets = dbData.assets;
  const logs: NotificationLog[] = [];
  const today = new Date();
  
  // Scans assets for alerts
  assets.forEach(asset => {
    // 1. Overdue Alerts
    if (asset.status === 'Checked Out' && asset.expectedReturnDate && !asset.actualReturnDate) {
      const expDate = new Date(asset.expectedReturnDate);
      if (expDate < today) {
        const recipient = asset.technician || "technician@ensetcorp.my";
        
        // Check if we already logged this overdue alert in the last 24h to avoid duplicate spamming
        const alreadyNotified = dbData.notificationsLog.some(
          log => log.assetId === asset.id && 
                 log.type === 'Overdue' && 
                 new Date(log.sentAt).toDateString() === today.toDateString()
        );

        if (!alreadyNotified) {
          const logItem: NotificationLog = {
            id: `notif-${Date.now()}-${Math.floor(Math.random()*1000)}`,
            assetId: asset.id,
            assetName: asset.description,
            technician: recipient,
            type: 'Overdue',
            recipientEmail: recipient,
            subject: `[OVERDUE NOTICE] Assigned Equipment ${asset.assetId} is Overdue`,
            body: `Hello,\n\nThis is an automated system notification that the equipment "${asset.description}" (Asset ID: ${asset.assetId}, Serial: ${asset.serialNumber || 'N/A'}, Service Order: ${asset.serviceOrder || 'N/A'}) was expected back on ${asset.expectedReturnDate}, which is now OVERDUE.\n\nPlease complete the actual return logging, update its expected return date, or return the physical equipment immediately.\n\nThank you,\nAsset Control Database System`,
            sentAt: new Date().toISOString()
          };
          logs.push(logItem);
        }
      }
    }

    // 2. Calibration Due Alerts (Calibration due within 30 days)
    if (asset.calibrationDueDate) {
      const calDate = new Date(asset.calibrationDueDate);
      const diffTime = calDate.getTime() - today.getTime();
      const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24));
      
      if (diffDays <= 30) {
        const recipient = asset.technician || "project@ensetcorp.my";
        
        // Avoid duplicates logged today
        const alreadyNotified = dbData.notificationsLog.some(
          log => log.assetId === asset.id && 
                 log.type === 'Calibration' && 
                 new Date(log.sentAt).toDateString() === today.toDateString()
        );

        if (!alreadyNotified) {
          const daysMsg = diffDays < 0 ? `PASSED DUE DATE by ${Math.abs(diffDays)} days` : `due in ${diffDays} days`;
          const logItem: NotificationLog = {
            id: `notif-${Date.now()}-${Math.floor(Math.random()*1000)}`,
            assetId: asset.id,
            assetName: asset.description,
            technician: recipient,
            type: 'Calibration',
            recipientEmail: recipient,
            subject: `[CALIBRATION ALERT] Equipment ${asset.assetId} Calibration ${diffDays < 0 ? 'Overdue' : 'Due Soon'}`,
            body: `Hello,\n\nThis is an automated warning that the following instrument requires calibration verification:\n\n- Equipment: ${asset.description}\n- Asset ID: ${asset.assetId}\n- Serial Number: ${asset.serialNumber || 'N/A'}\n- Calibration Due Date: ${asset.calibrationDueDate} (${daysMsg})\n- Current Location: ${asset.location || 'Warehouse'}\n\nPlease take appropriate calibration measures and record the calibration completion.\n\nThank you,\nAsset Control Database System`,
            sentAt: new Date().toISOString()
          };
          logs.push(logItem);
        }
      }
    }
  });

  if (logs.length > 0) {
    dbData.notificationsLog.push(...logs);
    writeDB(dbData);
  }

  res.json({
    success: true,
    triggeredCount: logs.length,
    sentNotifications: logs
  });
});

// Gemini AI Asset Identification Endpoint
app.post('/api/gemini/identify', async (req, res) => {
  const currentUser = getSessionUser(req);
  if (!currentUser) {
    return res.status(401).json({ error: "Unauthorized" });
  }

  const { fileData, mimeType, prompt } = req.body;
  if (!fileData || !mimeType) {
    return res.status(400).json({ error: "fileData and mimeType are required" });
  }

  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) {
    return res.status(500).json({ error: "GEMINI_API_KEY is not configured in Secrets. Please define it in the AI Studio Secrets panel." });
  }

  try {
    const ai = new GoogleGenAI({
      apiKey,
      httpOptions: {
        headers: {
          'User-Agent': 'aistudio-build',
        }
      }
    });

    const base64Data = fileData.replace(/^data:.*,/, "");

    const filePart = {
      inlineData: {
        data: base64Data,
        mimeType: mimeType
      }
    };

    const textPart = {
      text: prompt || "Identify this equipment or document. Generate/extract structured data: suggested Asset ID, descriptive equipment name (description), Serial Number (extract if visible, else blank), Category (Choose the most appropriate category), Condition, and technical notes."
    };

    const dbData = readDB();
    const categoriesList = dbData.categories || DEFAULT_CATEGORIES;
    const categoriesDescription = `Must be exactly one of: ${categoriesList.join(', ')}`;

    const response = await ai.models.generateContent({
      model: "gemini-3.5-flash",
      contents: { parts: [filePart, textPart] },
      config: {
        responseMimeType: "application/json",
        responseSchema: {
          type: Type.OBJECT,
          properties: {
            assetId: { type: Type.STRING, description: "Suggest a clean Unique Asset ID (e.g., AST-XXXX) based on item name, or brand abbreviations" },
            description: { type: Type.STRING, description: "Equipment Description (Brand, Model, and Item Name, e.g. 'Bosch GSB 18V Cordless Hammer Drill')" },
            serialNumber: { type: Type.STRING, description: "Extract the exact Serial Number from tags, barcodes, or text, else leave blank" },
            category: { type: Type.STRING, description: categoriesDescription },
            conditionOut: { type: Type.STRING, description: "Inferred physical condition: New, Good, Fair, or Poor" },
            notes: { type: Type.STRING, description: "Extract details like model specs, instructions, dimensions, weight, calibration marks, or invoice data" }
          },
          required: ["assetId", "description", "category"]
        }
      }
    });

    const resultText = response.text;
    if (!resultText) {
      throw new Error("No data response returned from the Gemini AI model.");
    }

    const parsedResult = JSON.parse(resultText);
    res.json(parsedResult);
  } catch (error: any) {
    console.error("Gemini Asset Identification Error:", error);
    res.status(500).json({ error: error.message || "Failed to identify asset using Gemini AI" });
  }
});

// SERVICE REPORTS ENDPOINTS

app.get('/api/reports', (req, res) => {
  const currentUser = getSessionUser(req);
  if (!currentUser) {
    return res.status(401).json({ error: "Unauthorized" });
  }
  const dbData = readDB();
  res.json(dbData.serviceReports || []);
});

app.post('/api/reports', (req, res) => {
  const currentUser = getSessionUser(req);
  if (!currentUser) {
    return res.status(401).json({ error: "Unauthorized" });
  }

  const { 
    title, assetId, assetDescription, technician, date, content, status,
    endUser, company, client, workOrder, mobDate, demobDate, siteName,
    preparedBy, preparedBySig, reviewedBy, reviewedBySig, approvedBy, approvedBySig,
    summary, technicalNotes, dailyProgress, asFoundNote, asFoundImages, asFoundImageDescriptions, asLeftNote, asLeftImages, asLeftImageDescriptions, safetyCompliance, recommendations
  } = req.body;
  if (!title || !content) {
    return res.status(400).json({ error: "Report title and content are required." });
  }

  const dbData = readDB();
  const reports = dbData.serviceReports || [];

  // Generate running number starting with RP0
  let nextNum = 1;
  reports.forEach(r => {
    if (r.id && r.id.startsWith('RP0')) {
      // Parse the suffix part. RP0 is 3 characters.
      const numPart = parseInt(r.id.substring(3), 10);
      if (!isNaN(numPart) && numPart >= nextNum) {
        nextNum = numPart + 1;
      }
    }
  });

  const nextId = "RP0" + String(nextNum).padStart(2, '0');

  const newReport: ServiceReport = {
    id: nextId,
    title,
    assetId: assetId || "",
    assetDescription: assetDescription || "",
    technician: technician || currentUser.name,
    date: date || new Date().toISOString().slice(0, 10),
    content,
    status: status || 'Draft',
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString(),
    endUser: endUser || "",
    company: company || "",
    client: client || "",
    workOrder: workOrder || "",
    mobDate: mobDate || "",
    demobDate: demobDate || "",
    siteName: siteName || "",
    preparedBy: preparedBy || "",
    preparedBySig: preparedBySig || "",
    reviewedBy: reviewedBy || "",
    reviewedBySig: reviewedBySig || "",
    approvedBy: approvedBy || "",
    approvedBySig: approvedBySig || "",
    summary: summary || "",
    technicalNotes: technicalNotes || "",
    dailyProgress: dailyProgress || "",
    asFoundNote: asFoundNote || "",
    asFoundImages: asFoundImages || [],
    asFoundImageDescriptions: asFoundImageDescriptions || [],
    asLeftNote: asLeftNote || "",
    asLeftImages: asLeftImages || [],
    asLeftImageDescriptions: asLeftImageDescriptions || [],
    safetyCompliance: safetyCompliance || "",
    recommendations: recommendations || ""
  };

  reports.push(newReport);
  dbData.serviceReports = reports;
  writeDB(dbData);

  res.status(201).json(newReport);
});

app.put('/api/reports/:id', (req, res) => {
  const currentUser = getSessionUser(req);
  if (!currentUser) {
    return res.status(401).json({ error: "Unauthorized" });
  }

  const reportId = req.params.id;
  const { 
    title, assetId, assetDescription, technician, date, content, status,
    endUser, company, client, workOrder, mobDate, demobDate, siteName,
    preparedBy, preparedBySig, reviewedBy, reviewedBySig, approvedBy, approvedBySig,
    summary, technicalNotes, dailyProgress, asFoundNote, asFoundImages, asFoundImageDescriptions, asLeftNote, asLeftImages, asLeftImageDescriptions, safetyCompliance, recommendations
  } = req.body;

  const dbData = readDB();
  const reports = dbData.serviceReports || [];
  const index = reports.findIndex(r => r.id === reportId);

  if (index === -1) {
    return res.status(404).json({ error: "Service report not found." });
  }

  const updatedReport: ServiceReport = {
    ...reports[index],
    title: title !== undefined ? title : reports[index].title,
    assetId: assetId !== undefined ? assetId : reports[index].assetId,
    assetDescription: assetDescription !== undefined ? assetDescription : reports[index].assetDescription,
    technician: technician !== undefined ? technician : reports[index].technician,
    date: date !== undefined ? date : reports[index].date,
    content: content !== undefined ? content : reports[index].content,
    status: status !== undefined ? status : reports[index].status,
    endUser: endUser !== undefined ? endUser : reports[index].endUser,
    company: company !== undefined ? company : reports[index].company,
    client: client !== undefined ? client : reports[index].client,
    workOrder: workOrder !== undefined ? workOrder : reports[index].workOrder,
    mobDate: mobDate !== undefined ? mobDate : reports[index].mobDate,
    demobDate: demobDate !== undefined ? demobDate : reports[index].demobDate,
    siteName: siteName !== undefined ? siteName : reports[index].siteName,
    preparedBy: preparedBy !== undefined ? preparedBy : reports[index].preparedBy,
    preparedBySig: preparedBySig !== undefined ? preparedBySig : reports[index].preparedBySig,
    reviewedBy: reviewedBy !== undefined ? reviewedBy : reports[index].reviewedBy,
    reviewedBySig: reviewedBySig !== undefined ? reviewedBySig : reports[index].reviewedBySig,
    approvedBy: approvedBy !== undefined ? approvedBy : reports[index].approvedBy,
    approvedBySig: approvedBySig !== undefined ? approvedBySig : reports[index].approvedBySig,
    summary: summary !== undefined ? summary : reports[index].summary,
    technicalNotes: technicalNotes !== undefined ? technicalNotes : reports[index].technicalNotes,
    dailyProgress: dailyProgress !== undefined ? dailyProgress : reports[index].dailyProgress,
    asFoundNote: asFoundNote !== undefined ? asFoundNote : reports[index].asFoundNote,
    asFoundImages: asFoundImages !== undefined ? asFoundImages : reports[index].asFoundImages,
    asFoundImageDescriptions: asFoundImageDescriptions !== undefined ? asFoundImageDescriptions : reports[index].asFoundImageDescriptions,
    asLeftNote: asLeftNote !== undefined ? asLeftNote : reports[index].asLeftNote,
    asLeftImages: asLeftImages !== undefined ? asLeftImages : reports[index].asLeftImages,
    asLeftImageDescriptions: asLeftImageDescriptions !== undefined ? asLeftImageDescriptions : reports[index].asLeftImageDescriptions,
    safetyCompliance: safetyCompliance !== undefined ? safetyCompliance : reports[index].safetyCompliance,
    recommendations: recommendations !== undefined ? recommendations : reports[index].recommendations,
    updatedAt: new Date().toISOString()
  };

  reports[index] = updatedReport;
  dbData.serviceReports = reports;
  writeDB(dbData);

  res.json(updatedReport);
});

app.delete('/api/reports/:id', (req, res) => {
  const currentUser = getSessionUser(req);
  if (!currentUser) {
    return res.status(401).json({ error: "Unauthorized" });
  }

  const reportId = req.params.id;
  const dbData = readDB();
  const reports = dbData.serviceReports || [];
  const index = reports.findIndex(r => r.id === reportId);

  if (index === -1) {
    return res.status(404).json({ error: "Service report not found." });
  }

  reports.splice(index, 1);
  dbData.serviceReports = reports;
  writeDB(dbData);

  res.json({ success: true, message: `Report ${reportId} deleted successfully.` });
});

// AI Assistant service report drafting endpoint
app.post('/api/gemini/suggest-report', async (req, res) => {
  const currentUser = getSessionUser(req);
  if (!currentUser) {
    return res.status(401).json({ error: "Unauthorized" });
  }

  const { 
    pdfData, pdfName, pdfMimeType, notes, purpose,
    summary, technicalNotes, dailyProgress, asFoundNote, asLeftNote, safetyCompliance, recommendations,
    asFoundImages, asFoundImageDescriptions, asLeftImages, asLeftImageDescriptions
  } = req.body;

  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) {
    return res.status(500).json({ error: "GEMINI_API_KEY is not configured in Secrets. Please define it in the AI Studio Secrets panel." });
  }

  try {
    const ai = new GoogleGenAI({
      apiKey,
      httpOptions: {
        headers: {
          'User-Agent': 'aistudio-build',
        }
      }
    });

    const parts: any[] = [];
    
    // 1. Process primary file payload (PDF or Image)
    if (pdfData) {
      const mime = pdfMimeType || (pdfName?.toLowerCase().endsWith('.pdf') ? 'application/pdf' : 'image/png');
      parts.push({
        inlineData: {
          mimeType: mime,
          data: pdfData
        }
      });
    }

    // 2. Load and attach additional As Found and As Left local images from the uploads directory
    const attachedImages: string[] = [
      ...(asFoundImages || []),
      ...(asLeftImages || [])
    ];

    for (const imagePath of attachedImages) {
      if (typeof imagePath === 'string' && imagePath.startsWith('/uploads/')) {
        const fileName = imagePath.replace('/uploads/', '');
        const fullPath = path.join(process.cwd(), 'uploads', fileName);
        if (fs.existsSync(fullPath)) {
          const fileBuffer = fs.readFileSync(fullPath);
          const base64Data = fileBuffer.toString('base64');
          let mimeType = 'image/png';
          if (fileName.toLowerCase().endsWith('.jpg') || fileName.toLowerCase().endsWith('.jpeg')) {
            mimeType = 'image/jpeg';
          } else if (fileName.toLowerCase().endsWith('.webp')) {
            mimeType = 'image/webp';
          } else if (fileName.toLowerCase().endsWith('.gif')) {
            mimeType = 'image/gif';
          }
          
          parts.push({
            inlineData: {
              mimeType,
              data: base64Data
            }
          });
        }
      }
    }

    let promptText = "You are an expert equipment technician and maintenance planner.\n" +
      "You have been provided with technician notes and optionally a primary uploaded document (which can be a PDF or an image) " +
      "as well as zero or more additional attached images showing the equipment state (as-found or as-left).\n\n" +
      "Analyze all of these inputs, specifications, text, and visual features within the uploaded document and attached images " +
      "very carefully. Your goal is to draft a comprehensive, highly systematic, and professional service and diagnostics report " +
      "by rearranging, expanding, and structuring the content strictly into the following required sections:\n\n" +
      "1. Summary: A high-level overview summarizing the scope, asset, key outcomes, and diagnostic state.\n" +
      "2. Technical Notes: Deep technical details, engineering findings, measurements, specs, or calibration details.\n" +
      "3. Daily Progress Overview: The chronological sequence of mobilization progress and tasks executed.\n" +
      "4. As Found Notes: The state, faults, leaks, issues, or findings of the equipment upon first inspection. Analyze any attached As Found images to detail physical observations.\n" +
      "5. As Left Notes: The final state, tests run, recommendations, next actions, and equipment parameters upon completion. Analyze any attached As Left images to confirm the final results.\n" +
      "6. Safety Compliance Notes: Safety checks, lock-out/tag-out (LOTO) procedures, PPE, and hazard mitigation.\n" +
      "7. Recommendations: Follow-up actions, future maintenance, or recommendations based on the findings.\n\n" +
      "Provide highly descriptive, expert-level technical details for each section. If a section doesn't have explicit information from the input notes, use your expert technician knowledge to infer realistic technical details based on the context of the equipment being serviced.";

    if (notes) {
      promptText += `\n\nAdditional Technician Notes/Observations provided by the user:\n${notes}`;
    }
    if (purpose) {
      promptText += `\n\nSpecific Purpose/Focus of Report:\n${purpose}`;
    }

    promptText += `\n\nHere are some specific draft input values provided by the technician that you MUST incorporate and expand into the service report:`;
    if (summary) promptText += `\n- Summary: ${summary}`;
    if (technicalNotes) promptText += `\n- Technical Notes: ${technicalNotes}`;
    if (dailyProgress) promptText += `\n- Daily Progress Overview: ${dailyProgress}`;
    if (asFoundNote) promptText += `\n- As Found note details: ${asFoundNote}`;
    if (asFoundImageDescriptions && asFoundImageDescriptions.length > 0) {
      promptText += `\n- As Found Image descriptions: ${asFoundImageDescriptions.filter(Boolean).join('; ')}`;
    }
    if (asLeftNote) promptText += `\n- As Left note details: ${asLeftNote}`;
    if (asLeftImageDescriptions && asLeftImageDescriptions.length > 0) {
      promptText += `\n- As Left Image descriptions: ${asLeftImageDescriptions.filter(Boolean).join('; ')}`;
    }
    if (safetyCompliance) promptText += `\n- Safety Compliance notes: ${safetyCompliance}`;
    if (recommendations) promptText += `\n- Recommendations: ${recommendations}`;

    promptText += `\n\nFormat the report cleanly. Ensure the main topics of these inputs appear under distinct, bolded headers in your Markdown content (e.g., **Summary**, **Technical Notes**, **Daily Progress Overview**, **As Found**, **As Left**, **Safety Compliance**, **Recommendations**). Keep it technical, realistic, and highly detailed. Ensure all headings and subjects are bolded in Markdown.`;

    parts.push({ text: promptText });

    const response = await ai.models.generateContent({
      model: "gemini-3.5-flash",
      contents: { parts },
      config: {
        responseMimeType: "application/json",
        responseSchema: {
          type: Type.OBJECT,
          properties: {
            title: {
              type: Type.STRING,
              description: "The suggested title of the service report.",
            },
            suggestedAssetId: {
              type: Type.STRING,
              description: "An asset ID or serial number of the subject equipment found or extracted from the documents/images, if any.",
            },
            summary: {
              type: Type.STRING,
              description: "A detailed executive summary of the service work.",
            },
            technicalNotes: {
              type: Type.STRING,
              description: "Highly detailed technical specifications, diagnostic findings, and measurements.",
            },
            dailyProgress: {
              type: Type.STRING,
              description: "A chronological overview of daily progress and activities.",
            },
            asFoundNote: {
              type: Type.STRING,
              description: "Detailed description of the equipment condition as found initially, referencing any visible details in the As Found images.",
            },
            asLeftNote: {
              type: Type.STRING,
              description: "Detailed description of the equipment condition as left, and any next recommendations, referencing any details in the As Left images.",
            },
            safetyCompliance: {
              type: Type.STRING,
              description: "Detailed safety observations, compliance notes, and LOTO steps.",
            },
            recommendations: {
              type: Type.STRING,
              description: "Detailed follow-up actions, future maintenance, or recommendations based on the findings.",
            },
            content: {
              type: Type.STRING,
              description: "A pre-compiled single unified service report content in Markdown incorporating all the headers.",
            }
          },
          required: ["title", "content", "summary", "technicalNotes", "dailyProgress", "asFoundNote", "asLeftNote", "safetyCompliance", "recommendations"]
        }
      }
    });

    const jsonStr = response.text;
    if (!jsonStr) {
      throw new Error("No suggestion returned from Gemini AI model.");
    }

    const parsed = JSON.parse(jsonStr.trim());
    res.json({
      title: parsed.title,
      suggestedAssetId: parsed.suggestedAssetId || "",
      content: parsed.content,
      summary: parsed.summary || "",
      technicalNotes: parsed.technicalNotes || "",
      dailyProgress: parsed.dailyProgress || "",
      asFoundNote: parsed.asFoundNote || "",
      asLeftNote: parsed.asLeftNote || "",
      safetyCompliance: parsed.safetyCompliance || "",
      recommendations: parsed.recommendations || ""
    });
  } catch (error: any) {
    console.error("Gemini Suggest Report Error:", error);
    res.status(500).json({ error: error.message || "Failed to generate report draft using Gemini AI" });
  }
});

// Vite middleware and frontend handling
async function startServer() {
  if (process.env.NODE_ENV !== 'production') {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.join(process.cwd(), 'dist');
    app.use(express.static(distPath));
    app.get('*', (req, res) => {
      res.sendFile(path.join(distPath, 'index.html'));
    });
  }

  app.listen(Number(PORT), HOST, () => {
    console.log(`Server is running on http://${HOST}:${PORT}`);
});
}

startServer();
