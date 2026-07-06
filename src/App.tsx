import React, { useState, useEffect, useRef } from 'react';
import { 
  Plus, 
  Search, 
  Bell, 
  Trash2, 
  Edit3, 
  CheckCircle, 
  AlertCircle, 
  Eye,
  EyeOff,
  Calendar, 
  MapPin, 
  User, 
  FileText, 
  LogOut, 
  MessageSquare, 
  Cpu, 
  Mail, 
  Shield, 
  Activity, 
  X, 
  File, 
  TrendingUp, 
  RefreshCw, 
  ChevronRight,
  Filter,
  Check,
  Lock,
  Download,
  Image,
  Printer,
  Cloud,
  FileSpreadsheet,
  Camera,
  QrCode,
  Smartphone,
  Upload,
  CloudDownload,
  CloudUpload,
  HardDrive,
  Sparkles,
  Clock,
  Save,
  Play
} from 'lucide-react';
import { Asset, User as AppUser, Comment, NotificationLog, ServiceReport, CATEGORIES, STATUSES, CONDITIONS, QTY_UNITS } from './types';
import { generateReportHtml, downloadReportAsWord } from './printTemplate';
import { googleSignIn, getAccessToken } from './auth';
import { QRCodeCanvas } from 'qrcode.react';

export default function App() {
  // Authentication State
  const [currentUser, setCurrentUser] = useState<AppUser | null>(() => {
    const saved = localStorage.getItem('asset_user');
    return saved ? JSON.parse(saved) : null;
  });
  const [loginMode, setLoginMode] = useState<'login' | 'forgot-password' | 'reset-password'>('login');
  const [isMobileQRModalOpen, setIsMobileQRModalOpen] = useState(false);
  const [settings, setSettings] = useState<{
    logo?: string;
    backupScheduleEnabled?: boolean;
    backupScheduleTime?: string;
    backupScheduleFrequency?: 'daily' | 'weekly';
    backupScheduleWeeklyDay?: number;
    backupScheduleLastRun?: string;
  }>({});
  const [backupScheduleEnabled, setBackupScheduleEnabled] = useState(false);
  const [backupScheduleTime, setBackupScheduleTime] = useState('12:00');
  const [backupScheduleFrequency, setBackupScheduleFrequency] = useState<'daily' | 'weekly'>('daily');
  const [backupScheduleWeeklyDay, setBackupScheduleWeeklyDay] = useState(0); // 0 = Sunday
  const [scheduleSaving, setScheduleSaving] = useState(false);
  const [scheduleSaveSuccess, setScheduleSaveSuccess] = useState(false);
  const [googleConnected, setGoogleConnected] = useState(false);
  const [loginEmail, setLoginEmail] = useState('');
  const [loginPassword, setLoginPassword] = useState('');
  const [forgotEmail, setForgotEmail] = useState('');
  const [resetToken, setResetToken] = useState('');
  const [resetEmail, setResetEmail] = useState('');
  const [resetPassword, setResetPassword] = useState('');
  const [resetConfirmPassword, setResetConfirmPassword] = useState('');
  const [showLoginPassword, setShowLoginPassword] = useState(false);
  const [showResetPassword, setShowResetPassword] = useState(false);
  const [showResetConfirmPassword, setShowResetConfirmPassword] = useState(false);
  const [authError, setAuthError] = useState('');
  const [authSuccess, setAuthSuccess] = useState('');
  const [authLoading, setAuthLoading] = useState(false);
  const [inactivityLoggedOut, setInactivityLoggedOut] = useState(false);
  const [sentEmails, setSentEmails] = useState<any[]>([]);
  const [emailInboxLoading, setEmailInboxLoading] = useState(false);

  // App State
  const [assets, setAssets] = useState<Asset[]>([]);
  const [users, setUsers] = useState<AppUser[]>([]);
  const [notifications, setNotifications] = useState<NotificationLog[]>([]);
  const [loading, setLoading] = useState(false);
  const [activeTab, setActiveTab] = useState<'inventory' | 'notifications' | 'users' | 'reports'>('inventory');

  // Service Reports State
  const [reports, setReports] = useState<ServiceReport[]>([]);
  const [reportsLoading, setReportsLoading] = useState(false);
  const [reportsError, setReportsError] = useState('');
  const [reportsSuccess, setReportsSuccess] = useState('');
  const [isReportFormOpen, setIsReportFormOpen] = useState(false);
  const [editingReport, setEditingReport] = useState<ServiceReport | null>(null);

  // Form fields for Service Report
  const [reportTitle, setReportTitle] = useState('');
  const [reportAssetId, setReportAssetId] = useState('');
  const [reportDate, setReportDate] = useState('');
  const [reportContent, setReportContent] = useState('');
  const [reportStatus, setReportStatus] = useState<'Draft' | 'Finalized'>('Draft');

  // New manual inputs for reports
  const [reportEndUser, setReportEndUser] = useState('');
  const [reportCompany, setReportCompany] = useState('');
  const [reportClient, setReportClient] = useState('');
  const [reportWorkOrder, setReportWorkOrder] = useState('');
  const [reportMobDate, setReportMobDate] = useState('');
  const [reportDemobDate, setReportDemobDate] = useState('');
  const [reportSiteName, setReportSiteName] = useState('');

  // Signature / Approval workflow
  const [reportPreparedBy, setReportPreparedBy] = useState('');
  const [reportPreparedBySig, setReportPreparedBySig] = useState('');
  const [reportReviewedBy, setReportReviewedBy] = useState('');
  const [reportReviewedBySig, setReportReviewedBySig] = useState('');
  const [reportApprovedBy, setReportApprovedBy] = useState('');
  const [reportApprovedBySig, setReportApprovedBySig] = useState('');

  // Gemini AI suggest report parameters
  const [aiSuggestNotes, setAiSuggestNotes] = useState('');
  const [aiSuggestPurpose, setAiSuggestPurpose] = useState('');
  const [aiSuggestLoading, setAiSuggestLoading] = useState(false);
  const [uploadedPdfBase64, setUploadedPdfBase64] = useState('');
  const [uploadedPdfName, setUploadedPdfName] = useState('');
  const [uploadedPdfMimeType, setUploadedPdfMimeType] = useState('');
  const [dragOver, setDragOver] = useState(false);

  // New service report inputs
  const [reportSummary, setReportSummary] = useState('');
  const [reportTechNotes, setReportTechNotes] = useState('');
  const [reportDailyProgress, setReportDailyProgress] = useState('');
  const [reportAsFoundNote, setReportAsFoundNote] = useState('');
  const [reportAsFoundImages, setReportAsFoundImages] = useState<string[]>([]);
  const [reportAsFoundImageDescriptions, setReportAsFoundImageDescriptions] = useState<string[]>([]);
  const [reportAsLeftNote, setReportAsLeftNote] = useState('');
  const [reportAsLeftImages, setReportAsLeftImages] = useState<string[]>([]);
  const [reportAsLeftImageDescriptions, setReportAsLeftImageDescriptions] = useState<string[]>([]);
  const [reportSafetyCompliance, setReportSafetyCompliance] = useState('');
  const [reportRecommendations, setReportRecommendations] = useState('');
  const [reportAsFoundImageUploading, setReportAsFoundImageUploading] = useState(false);
  const [reportAsLeftImageUploading, setReportAsLeftImageUploading] = useState(false);

  // Search & Filter State
  const [searchTerm, setSearchTerm] = useState('');
  const [selectedCategory, setSelectedCategory] = useState('All');
  const [selectedStatus, setSelectedStatus] = useState('All');
  const [selectedLocation, setSelectedLocation] = useState('All');

  // Dynamic categories state
  const [categories, setCategories] = useState<string[]>(CATEGORIES);
  const [newCustomCategory, setNewCustomCategory] = useState('');
  const [isAddingCategory, setIsAddingCategory] = useState(false);
  const [isManagingCategories, setIsManagingCategories] = useState(false);

  // Asset Details / Form Modal State
  const [isFormOpen, setIsFormOpen] = useState(false);
  const [editingAsset, setEditingAsset] = useState<Asset | null>(null);
  const [formError, setFormError] = useState('');
  const [formSuccess, setFormSuccess] = useState('');
  const [formLoading, setFormLoading] = useState(false);

  // Upload state
  const [uploadProgress, setUploadProgress] = useState(false);
  const [uploadedImagePath, setUploadedImagePath] = useState('');
  const [uploadedPdfPath, setUploadedPdfPath] = useState('');
  const [uploadFileName, setUploadFileName] = useState('');
  const [uploadPdfName, setUploadPdfName] = useState('');
  const [enlargedImage, setEnlargedImage] = useState<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const pdfInputRef = useRef<HTMLInputElement>(null);
  const cameraInputRef = useRef<HTMLInputElement>(null);
  const localRestoreInputRef = useRef<HTMLInputElement>(null);

  // Gemini AI state
  const [geminiLoading, setGeminiLoading] = useState(false);
  const [geminiFeedback, setGeminiFeedback] = useState('');

  // Comment input state
  const [commentText, setCommentText] = useState('');
  const [commentLoading, setCommentLoading] = useState(false);

  // User Management State
  const [newUserEmail, setNewUserEmail] = useState('');
  const [newUserName, setNewUserName] = useState('');
  const [newUserPassword, setNewUserPassword] = useState('');
  const [newUserRole, setNewUserRole] = useState<'Admin' | 'User'>('User');
  const [showNewUserPassword, setShowNewUserPassword] = useState(false);
  const [showEditingPasswords, setShowEditingPasswords] = useState<Record<string, boolean>>({});
  const [userActionError, setUserActionError] = useState('');
  const [userActionSuccess, setUserActionSuccess] = useState('');
  const [editingPasswords, setEditingPasswords] = useState<Record<string, string>>({});

  // PDF Export Reporting State
  const [isReportOpen, setIsReportOpen] = useState(false);
  const [isSingleAssetReportOpen, setIsSingleAssetReportOpen] = useState(false);
  const [singleAssetReportData, setSingleAssetReportData] = useState<Asset | null>(null);

  // Form Fields State
  const [fieldAssetId, setFieldAssetId] = useState('');
  const [fieldDescription, setFieldDescription] = useState('');
  const [fieldSerialNumber, setFieldSerialNumber] = useState('');
  const [fieldCategory, setFieldCategory] = useState(CATEGORIES[0]);
  const [fieldStatus, setFieldStatus] = useState(STATUSES[0]);
  const [fieldLocation, setFieldLocation] = useState('');
  const [fieldTechnician, setFieldTechnician] = useState('');
  const [fieldServiceOrder, setFieldServiceOrder] = useState('');
  const [fieldCheckOutDate, setFieldCheckOutDate] = useState('');
  const [fieldExpectedReturnDate, setFieldExpectedReturnDate] = useState('');
  const [fieldActualReturnDate, setFieldActualReturnDate] = useState('');
  const [fieldConditionOut, setFieldConditionOut] = useState(CONDITIONS[1]); // Good
  const [fieldConditionIn, setFieldConditionIn] = useState('');
  const [fieldCalibrationDueDate, setFieldCalibrationDueDate] = useState('');
  const [fieldLastInspectionDate, setFieldLastInspectionDate] = useState('');
  const [fieldNotes, setFieldNotes] = useState('');
  const [fieldQty, setFieldQty] = useState<number | string>('1');
  const [fieldQtyUnit, setFieldQtyUnit] = useState<string>('Unit');
  const [fieldAdditionalImages, setFieldAdditionalImages] = useState<string[]>([]);
  const multipleFileInputRef = useRef<HTMLInputElement>(null);
  const multipleCameraInputRef = useRef<HTMLInputElement>(null);

  // Alert triggers simulation loading
  const [triggeringAlerts, setTriggeringAlerts] = useState(false);
  const [alertSuccessMsg, setAlertSuccessMsg] = useState('');

  // Drag and Drop Zone Ref & States
  const [imageDragActive, setImageDragActive] = useState(false);
  const [pdfDragActive, setPdfDragActive] = useState(false);

  // Google Drive & Gmail State
  const [driveLoading, setDriveLoading] = useState(false);
  const [emailSending, setEmailSending] = useState(false);

  const sendReportViaEmail = async (reportData: any, isSingleAsset: boolean) => {
    let token = await getAccessToken();
    if (!token) {
      try {
        const result = await googleSignIn();
        if (result) token = result.accessToken;
      } catch (e) {
        console.error(e);
        return;
      }
    }
    
    if (!token) return;

    if (!window.confirm("Send this report via Gmail?")) {
      return;
    }

    setEmailSending(true);

    try {
      const subject = isSingleAsset 
        ? `Asset Report: ${reportData.assetId} - ${reportData.description}` 
        : `Enset Asset Registry Report - ${new Date().toLocaleDateString()}`;

      let body = `Enset Asset Registry Report\nGenerated: ${new Date().toLocaleString()}\nOperator: ${currentUser?.name}\n\n`;
      
      if (isSingleAsset) {
        body += `Asset ID: ${reportData.assetId}\n`;
        body += `Description: ${reportData.description}\n`;
        body += `Serial Number: ${reportData.serialNumber || 'N/A'}\n`;
        body += `Status: ${reportData.status}\n`;
        body += `Location: ${reportData.location || 'N/A'}\n`;
        body += `Technician: ${reportData.technician || 'N/A'}\n`;
        body += `Category: ${reportData.category}\n`;
        body += `Quantity: ${reportData.qty || 1} ${reportData.qtyUnit || 'Unit'}\n`;
        body += `Notes: ${reportData.notes || 'None'}\n`;
      } else {
        body += `Total Assets: ${reportData.length}\n`;
        reportData.forEach((a: any) => {
          body += `- [${a.assetId}] ${a.description} (${a.status})\n`;
        });
      }

      const emailContent = `To: ${currentUser?.email}\n` +
                           `Subject: ${subject}\n` +
                           `Content-Type: text/plain; charset="UTF-8"\n\n` +
                           `${body}`;
      
      const encodedEmail = btoa(unescape(encodeURIComponent(emailContent)))
        .replace(/\+/g, '-')
        .replace(/\//g, '_')
        .replace(/=+$/, '');

      const res = await fetch('https://gmail.googleapis.com/gmail/v1/users/me/messages/send', {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${token}`,
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({ raw: encodedEmail })
      });

      if (!res.ok) {
        throw new Error("Failed to send email");
      }
      alert("Report successfully sent to your email!");
    } catch (e) {
      console.error(e);
      alert("Failed to send email via Gmail API.");
    } finally {
      setEmailSending(false);
    }
  };

  const backupToComputer = async () => {
    try {
      const res = await fetch('/api/export', {
        headers: currentUser ? { 'Authorization': `Bearer ${currentUser.email}` } : {}
      });
      if (!res.ok) throw new Error("Failed to export database");
      const dbData = await res.json();
      
      const backupData = {
        generatedAt: new Date().toISOString(),
        environment: "Enset Asset Registry",
        operator: currentUser?.email,
        assets: dbData.assets || [],
        users: dbData.users || [],
        categories: dbData.categories || [],
        notifications: dbData.notificationsLog || dbData.notifications || [],
        serviceReports: dbData.serviceReports || [],
        settings: dbData.settings || {}
      };

      const blob = new Blob([JSON.stringify(backupData, null, 2)], { type: 'application/json' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.style.display = 'none';
      a.href = url;
      a.download = `Enset_DB_Backup_${new Date().toISOString().replace(/:/g, '-').replace('T', '_').split('.')[0]}.json`;
      a.target = '_blank';
      document.body.appendChild(a);
      a.click();
      
      setTimeout(() => {
        document.body.removeChild(a);
        URL.revokeObjectURL(url);
      }, 1000);
    } catch (e) {
      console.error(e);
      alert("Failed to export database to computer.");
    }
  };

const logoInputRef = useRef<HTMLInputElement>(null);
  const [logoUploading, setLogoUploading] = useState(false);
  const handleLogoUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = async (event) => {
      const base64 = event.target?.result;
      if (typeof base64 === 'string') {
        setLogoUploading(true);
        try {
          const res = await fetch('/api/settings/logo', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ logo: base64 })
          });
          if (res.ok) {
            setSettings({ ...settings, logo: base64 });
            alert('Logo uploaded successfully');
          }
        } catch (e) {
          console.error('Failed to upload logo', e);
        } finally {
          setLogoUploading(false);
        }
      }
    };
    reader.readAsDataURL(file);
  };

  const restoreFromComputer = () => {
    if (localRestoreInputRef.current) {
      localRestoreInputRef.current.click();
    }
  };

  const handleLocalRestoreUpload = (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (!file) return;

    if (!window.confirm(`Are you sure you want to restore from ${file.name}? This will overwrite current data.`)) {
      if (localRestoreInputRef.current) localRestoreInputRef.current.value = '';
      return;
    }

    const reader = new FileReader();
    reader.onload = async (e) => {
      try {
        const text = e.target?.result as string;
        const backupData = JSON.parse(text);
        
        setRestoreLoading(true);
        const restoreReq = await fetch('/api/restore', {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            ...(currentUser ? { 'Authorization': `Bearer ${currentUser.email}` } : {})
          },
          body: JSON.stringify(backupData)
        });
        
        if (restoreReq.ok) {
          alert("Database successfully restored from Computer!");
          refreshAllData();
        } else {
          throw new Error("Failed to restore on server");
        }
      } catch (err) {
        console.error(err);
        alert("Failed to restore from Computer. Ensure the file is a valid backup.");
      } finally {
        setRestoreLoading(false);
        if (localRestoreInputRef.current) localRestoreInputRef.current.value = '';
      }
    };
    reader.readAsText(file);
  };

  const performDriveBackup = async (isSilent = false) => {
    let token = await getAccessToken();
    if (!token) {
      if (isSilent) {
        return false;
      }
      try {
        const result = await googleSignIn();
        if (result) token = result.accessToken;
      } catch (e) {
        console.error(e);
        return false;
      }
    }
    
    if (!token) return false;

    if (!isSilent) {
      if (!window.confirm("Are you sure you want to create a backup file of the asset database in your Google Drive?")) {
        return false;
      }
      setDriveLoading(true);
    }

    try {
      // Export entire database configuration & data from server
      const res = await fetch('/api/export', {
        headers: currentUser ? { 'Authorization': `Bearer ${currentUser.email}` } : {}
      });
      if (!res.ok) throw new Error("Failed to export database");
      const dbData = await res.json();

      const backupData = {
        generatedAt: new Date().toISOString(),
        environment: "Enset Asset Registry",
        operator: currentUser?.email,
        assets: dbData.assets || [],
        users: dbData.users || [],
        categories: dbData.categories || [],
        notifications: dbData.notificationsLog || dbData.notifications || [],
        serviceReports: dbData.serviceReports || [],
        settings: dbData.settings || {}
      };

      const blob = new Blob([JSON.stringify(backupData, null, 2)], { type: 'application/json' });
      
      const uploadRes = await fetch('https://www.googleapis.com/upload/drive/v3/files?uploadType=media', {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${token}`,
          'Content-Type': 'application/json'
        },
        body: blob
      });
      
      if (!uploadRes.ok) throw new Error("Google Drive upload failed");
      const fileData = await uploadRes.json();
      const fileId = fileData.id;

      const dateStr = new Date().toISOString().replace(/:/g, '-').replace('T', '_').split('.')[0];
      const fileName = `Enset_DB_Backup_${dateStr}.json`;

      await fetch(`https://www.googleapis.com/drive/v3/files/${fileId}`, {
        method: 'PATCH',
        headers: {
          Authorization: `Bearer ${token}`,
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({ name: fileName })
      });

      // Prune old backups to keep maximum of 10
      await pruneOldDriveBackups(token);

      const nowIso = new Date().toISOString();
      await fetch('/api/settings', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ backupScheduleLastRun: nowIso })
      });

      setSettings(prev => ({ ...prev, backupScheduleLastRun: nowIso }));

      // Always reload the list of backups
      fetchDriveBackupsList();

      if (!isSilent) {
        alert(`Backup successfully exported to Google Drive!\nFile Name: ${fileName}`);
      }
      return true;
    } catch (e) {
      console.error(e);
      if (!isSilent) {
        alert("Failed to export backup to Google Drive.");
      }
      return false;
    } finally {
      if (!isSilent) {
        setDriveLoading(false);
      }
    }
  };

  const backupToDrive = () => performDriveBackup(false);

  // Monitor Google OAuth session status
  useEffect(() => {
    const checkToken = async () => {
      const token = await getAccessToken();
      setGoogleConnected(!!token);
    };
    checkToken();
    const interval = setInterval(checkToken, 5000);
    return () => clearInterval(interval);
  }, []);

  // Monitor user inactivity and auto-logout after 5 minutes of no activity
  useEffect(() => {
    if (!currentUser) return;

    let inactivityTimeout: NodeJS.Timeout;

    const resetInactivityTimer = () => {
      if (inactivityTimeout) clearTimeout(inactivityTimeout);
      inactivityTimeout = setTimeout(() => {
        handleLogout();
        setInactivityLoggedOut(true);
      }, 5 * 60 * 1000); // 5 minutes of inactivity
    };

    // Initialize timer on mount or when user changes
    resetInactivityTimer();

    // Attach interaction listeners to reset the inactivity timer
    const events = ['mousemove', 'keydown', 'mousedown', 'scroll', 'touchstart', 'click'];
    const handleActivity = () => {
      resetInactivityTimer();
    };

    events.forEach(event => {
      window.addEventListener(event, handleActivity);
    });

    return () => {
      if (inactivityTimeout) clearTimeout(inactivityTimeout);
      events.forEach(event => {
        window.removeEventListener(event, handleActivity);
      });
    };
  }, [currentUser]);

  // Automated background backup scheduler loop
  useEffect(() => {
    if (!currentUser || currentUser.role !== 'Admin' || !settings.backupScheduleEnabled) return;

    const checkAndRunBackup = async () => {
      if (driveLoading) return;

      const schedTime = settings.backupScheduleTime || '12:00';
      const frequency = settings.backupScheduleFrequency || 'daily';
      const lastRunStr = settings.backupScheduleLastRun;
      
      const now = new Date();
      const [h, m] = schedTime.split(':').map(Number);
      
      const targetTime = new Date();
      targetTime.setHours(h, m, 0, 0);

      let isDue = false;

      if (!lastRunStr) {
        isDue = now >= targetTime;
      } else {
        const lastRun = new Date(lastRunStr);
        
        if (frequency === 'daily') {
          isDue = now >= targetTime && lastRun < targetTime;
        } else if (frequency === 'weekly') {
          const weeklyDay = settings.backupScheduleWeeklyDay !== undefined ? Number(settings.backupScheduleWeeklyDay) : 0;
          if (now.getDay() === weeklyDay) {
            isDue = now >= targetTime && lastRun < targetTime;
          }
        }
      }

      if (isDue) {
        console.log('Automated scheduled backup is due. Running silent background backup to Google Drive...');
        const success = await performDriveBackup(true);
        if (success) {
          console.log('Automated scheduled backup succeeded.');
        } else {
          console.warn('Automated scheduled backup pending active user auth token.');
        }
      }
    };

    const interval = setInterval(checkAndRunBackup, 60000);
    checkAndRunBackup();

    return () => clearInterval(interval);
  }, [currentUser, settings, driveLoading]);

  const saveBackupSchedule = async () => {
    setScheduleSaving(true);
    setScheduleSaveSuccess(false);
    try {
      const res = await fetch('/api/settings', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          ...(currentUser ? { 'Authorization': `Bearer ${currentUser.email}` } : {})
        },
        body: JSON.stringify({
          backupScheduleEnabled,
          backupScheduleTime,
          backupScheduleFrequency,
          backupScheduleWeeklyDay
        })
      });
      if (res.ok) {
        const data = await res.json();
        setSettings(data.settings);
        setScheduleSaveSuccess(true);
        setTimeout(() => setScheduleSaveSuccess(false), 3000);
      } else {
        alert("Failed to save backup schedule configuration.");
      }
    } catch (e) {
      console.error(e);
      alert("Network error saving schedule.");
    } finally {
      setScheduleSaving(false);
    }
  };

  const calculateNextBackup = () => {
    if (!backupScheduleEnabled) return 'Disabled';
    
    const now = new Date();
    const [h, m] = backupScheduleTime.split(':').map(Number);
    const target = new Date();
    target.setHours(h, m, 0, 0);

    if (backupScheduleFrequency === 'daily') {
      if (now >= target) {
        target.setDate(target.getDate() + 1);
      }
    } else {
      const targetDay = Number(backupScheduleWeeklyDay);
      const currentDay = now.getDay();
      
      let daysUntil = targetDay - currentDay;
      if (daysUntil < 0 || (daysUntil === 0 && now >= target)) {
        daysUntil += 7;
      }
      target.setDate(target.getDate() + daysUntil);
    }
    
    return target.toLocaleString(undefined, {
      weekday: 'short',
      month: 'short',
      day: 'numeric',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit'
    });
  };

  
  const [restoreLoading, setRestoreLoading] = useState(false);
  const [driveBackupsCount, setDriveBackupsCount] = useState<number | null>(null);
  const [driveBackups, setDriveBackups] = useState<any[]>([]);
  const [driveBackupsLoading, setDriveBackupsLoading] = useState(false);

  const fetchDriveBackupsList = async () => {
    let token = await getAccessToken();
    if (!token) {
      try {
        const result = await googleSignIn();
        if (result) token = result.accessToken;
      } catch (e) {
        console.error(e);
        return;
      }
    }
    if (!token) return;
    
    setDriveBackupsLoading(true);
    try {
      const res = await fetch('https://www.googleapis.com/drive/v3/files?q=' + encodeURIComponent('name contains "Enset_DB_Backup_"') + '&orderBy=' + encodeURIComponent('createdTime desc') + '&pageSize=10&fields=' + encodeURIComponent('files(id, name, createdTime, size)'), {
        headers: { Authorization: `Bearer ${token}` }
      });
      if (res.ok) {
        const data = await res.json();
        const files = data.files || [];
        setDriveBackups(files);
        setDriveBackupsCount(files.length);
      }
    } catch (e) {
      console.error(e);
    } finally {
      setDriveBackupsLoading(false);
    }
  };

  const fetchDriveBackupsCount = fetchDriveBackupsList;

  const pruneOldDriveBackups = async (token: string) => {
    try {
      const res = await fetch('https://www.googleapis.com/drive/v3/files?q=' + encodeURIComponent('name contains "Enset_DB_Backup_"') + '&orderBy=' + encodeURIComponent('createdTime desc') + '&pageSize=50&fields=' + encodeURIComponent('files(id, name)'), {
        headers: { Authorization: `Bearer ${token}` }
      });
      if (!res.ok) return;
      const data = await res.json();
      const files = data.files || [];
      if (files.length > 10) {
        console.log(`Pruning old backups. Total backups: ${files.length}. Deleting ${files.length - 10} oldest backups...`);
        for (let i = 10; i < files.length; i++) {
          const fileId = files[i].id;
          await fetch(`https://www.googleapis.com/drive/v3/files/${fileId}`, {
            method: 'DELETE',
            headers: { Authorization: `Bearer ${token}` }
          });
          console.log(`Deleted old backup file: ${files[i].name}`);
        }
      }
    } catch (e) {
      console.error('Failed to prune old drive backups:', e);
    }
  };

  const restoreSpecificDriveBackup = async (fileId: string, fileName: string) => {
    let token = await getAccessToken();
    if (!token) {
      try {
        const result = await googleSignIn();
        if (result) token = result.accessToken;
      } catch (e) {
        console.error(e);
        return;
      }
    }
    if (!token) return;

    if (!window.confirm(`Are you sure you want to restore the database from the backup: ${fileName}? This will completely overwrite all current database entries.`)) {
      return;
    }

    setRestoreLoading(true);
    try {
      const downloadRes = await fetch(`https://www.googleapis.com/drive/v3/files/${fileId}?alt=media`, {
        headers: { Authorization: `Bearer ${token}` }
      });
      
      if (!downloadRes.ok) throw new Error("Failed to download selected backup");
      
      const backupData = await downloadRes.json();
      
      const restoreReq = await fetch('/api/restore', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          ...(currentUser ? { 'Authorization': `Bearer ${currentUser.email}` } : {})
        },
        body: JSON.stringify(backupData)
      });
      
      if (restoreReq.ok) {
        alert(`Database successfully restored from Backup: ${fileName}!`);
        refreshAllData();
      } else {
        throw new Error("Failed to restore on server");
      }
    } catch (e) {
      console.error(e);
      alert("Failed to restore from selected Google Drive backup.");
    } finally {
      setRestoreLoading(false);
    }
  };

  const deleteSpecificDriveBackup = async (fileId: string, fileName: string) => {
    let token = await getAccessToken();
    if (!token) return;

    if (!window.confirm(`Are you sure you want to delete the backup file: ${fileName} from Google Drive?`)) {
      return;
    }

    try {
      const res = await fetch(`https://www.googleapis.com/drive/v3/files/${fileId}`, {
        method: 'DELETE',
        headers: { Authorization: `Bearer ${token}` }
      });
      if (res.ok) {
        alert(`Backup file "${fileName}" has been deleted from Google Drive.`);
        fetchDriveBackupsList();
      } else {
        throw new Error("Failed to delete file on Google Drive");
      }
    } catch (e) {
      console.error(e);
      alert("Failed to delete the selected backup from Google Drive.");
    }
  };

  const restoreFromDrive = async () => {
    let token = await getAccessToken();
    if (!token) {
      try {
        const result = await googleSignIn();
        if (result) token = result.accessToken;
      } catch (e) {
        console.error(e);
        return;
      }
    }
    if (!token) return;
    
    setRestoreLoading(true);
    try {
      const res = await fetch('https://www.googleapis.com/drive/v3/files?q=' + encodeURIComponent('name contains "Enset_DB_Backup_"') + '&orderBy=' + encodeURIComponent('createdTime desc') + '&pageSize=1', {
        headers: { Authorization: `Bearer ${token}` }
      });
      if (!res.ok) throw new Error("Failed to search backups");
      const data = await res.json();
      
      if (!data.files || data.files.length === 0) {
        alert("No backups found in Google Drive.");
        setRestoreLoading(false);
        return;
      }
      
      const fileId = data.files[0].id;
      const fileName = data.files[0].name;
      
      await restoreSpecificDriveBackup(fileId, fileName);
    } catch (e) {
      console.error(e);
      alert("Failed to restore from Google Drive.");
    } finally {
      setRestoreLoading(false);
    }
  };

  const [sheetsLoading, setSheetsLoading] = useState(false);

  const exportToSheets = async (reportData: any) => {
    let token = await getAccessToken();
    if (!token) {
      try {
        const result = await googleSignIn();
        if (result) token = result.accessToken;
      } catch (e) {
        console.error(e);
        return;
      }
    }
    
    if (!token) return;

    if (!window.confirm("Export this asset data to a new Google Sheet?")) {
      return;
    }

    setSheetsLoading(true);

    try {
      // 1. Create a new Google Sheet
      const createRes = await fetch('https://sheets.googleapis.com/v4/spreadsheets', {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${token}`,
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({
          properties: {
            title: `Enset Asset Registry Export - ${new Date().toLocaleDateString()}`
          }
        })
      });

      if (!createRes.ok) throw new Error("Failed to create spreadsheet");
      const spreadsheetData = await createRes.json();
      const spreadsheetId = spreadsheetData.spreadsheetId;
      const sheetId = spreadsheetData.sheets[0].properties.sheetId;

      // 2. Prepare data
      const headers = ['Asset ID', 'Description', 'Serial Number', 'Category', 'Status', 'Location', 'Technician', 'Condition', 'Quantity', 'Notes'];
      const rows = [headers];

      const dataToExport = Array.isArray(reportData) ? reportData : [reportData];

      dataToExport.forEach((a: any) => {
        rows.push([
          a.assetId || '',
          a.description || '',
          a.serialNumber || '',
          a.category || '',
          a.status || '',
          a.location || '',
          a.technician || '',
          a.condition || '',
          `${a.qty || 1} ${a.qtyUnit || ''}`,
          a.notes || ''
        ]);
      });

      // 3. Update the sheet with values
      const updateRes = await fetch(`https://sheets.googleapis.com/v4/spreadsheets/${spreadsheetId}/values/Sheet1!A1:J${rows.length}?valueInputOption=USER_ENTERED`, {
        method: 'PUT',
        headers: {
          Authorization: `Bearer ${token}`,
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({
          range: `Sheet1!A1:J${rows.length}`,
          majorDimension: "ROWS",
          values: rows
        })
      });

      if (!updateRes.ok) throw new Error("Failed to update spreadsheet data");

      // 4. Formatting (bold headers, auto-resize columns) - Optional but nice
      await fetch(`https://sheets.googleapis.com/v4/spreadsheets/${spreadsheetId}:batchUpdate`, {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${token}`,
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({
          requests: [
            {
              repeatCell: {
                range: {
                  sheetId: sheetId,
                  startRowIndex: 0,
                  endRowIndex: 1
                },
                cell: {
                  userEnteredFormat: {
                    textFormat: { bold: true },
                    backgroundColor: { red: 0.9, green: 0.9, blue: 0.9 }
                  }
                },
                fields: 'userEnteredFormat(textFormat,backgroundColor)'
              }
            },
            {
              autoResizeDimensions: {
                dimensions: {
                  sheetId: sheetId,
                  dimension: "COLUMNS",
                  startIndex: 0,
                  endIndex: 10
                }
              }
            }
          ]
        })
      });

      window.open(spreadsheetData.spreadsheetUrl, '_blank');
    } catch (e) {
      console.error(e);
      alert("Failed to export data to Google Sheets.");
    } finally {
      setSheetsLoading(false);
    }
  };

  // Fetch initial data
useEffect(() => {
    fetchSettings();
  }, []);

  useEffect(() => {
    if (currentUser) {
      fetchAssets();
      fetchNotifications();
      fetchCategories();
      fetchUsers();
      fetchReports();
    }
  }, [currentUser]);

  const fetchCategories = async () => {
    try {
      const response = await fetch('/api/categories');
      if (response.ok) {
        const data = await response.json();
        setCategories(data);
      }
    } catch (e) {
      console.error("Failed to load categories", e);
    }
  };

  const handleAddCategory = async () => {
    if (!newCustomCategory.trim()) return;

    if (!window.confirm(`Are you sure you want to add the custom category "${newCustomCategory.trim()}"?`)) {
      return;
    }

    try {
      const res = await fetch('/api/categories', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${currentUser?.email}`
        },
        body: JSON.stringify({ category: newCustomCategory })
      });
      const data = await res.json();
      if (res.ok) {
        await fetchCategories();
        setFieldCategory(data.category);
        setNewCustomCategory('');
        setIsAddingCategory(false);
      } else {
        alert(data.error || "Failed to add category");
      }
    } catch (e) {
      alert("Error adding category");
    }
  };

  const handleDeleteCategory = async (categoryName: string) => {
    if (currentUser?.role !== 'Admin') {
      alert("Permission Denied: Only administrators can delete categories.");
      return;
    }

    const confirmed = window.confirm(`Are you sure you want to delete the category "${categoryName}"? Click OK to remove it from the category selection, or Cancel to maintain it.`);
    if (!confirmed) {
      return;
    }

    try {
      const res = await fetch(`/api/categories?name=${encodeURIComponent(categoryName)}`, {
        method: 'DELETE',
        headers: {
          'Authorization': `Bearer ${currentUser.email}`
        }
      });
      const data = await res.json();
      if (res.ok) {
        const updated = categories.filter(c => c !== categoryName);
        setCategories(updated);
        if (fieldCategory === categoryName) {
          setFieldCategory(updated[0] || '');
        }
        await fetchCategories();
      } else {
        alert(data.error || "Failed to delete category");
      }
    } catch (e) {
      alert("Network error deleting category");
    }
  };

  const fetchAssets = async () => {
    setLoading(true);
    try {
      const response = await fetch('/api/assets');
      if (response.ok) {
        const data = await response.json();
        setAssets(data);
      }
    } catch (e) {
      console.error("Failed to load assets", e);
    } finally {
      setLoading(false);
    }
  };

const fetchSettings = async () => {
    try {
      const res = await fetch('/api/settings');
      if (res.ok) {
        const data = await res.json();
        setSettings(data);
        if (data.backupScheduleEnabled !== undefined) {
          setBackupScheduleEnabled(data.backupScheduleEnabled);
        }
        if (data.backupScheduleTime) {
          setBackupScheduleTime(data.backupScheduleTime);
        }
        if (data.backupScheduleFrequency) {
          setBackupScheduleFrequency(data.backupScheduleFrequency);
        }
        if (data.backupScheduleWeeklyDay !== undefined) {
          setBackupScheduleWeeklyDay(Number(data.backupScheduleWeeklyDay));
        }
      }
    } catch (e) {
      console.error('Failed to fetch settings', e);
    }
  };

  const fetchUsers = async () => {
    if (!currentUser) return;
    try {
      const response = await fetch('/api/users', {
        headers: {
          'Authorization': `Bearer ${currentUser.email}`
        }
      });
      if (response.ok) {
        const data = await response.json();
        setUsers(data);
      }
    } catch (e) {
      console.error("Failed to fetch users", e);
    }
  };

  const fetchNotifications = async () => {
    try {
      const response = await fetch('/api/notifications');
      if (response.ok) {
        const data = await response.json();
        setNotifications(data);
      }
    } catch (e) {
      console.error("Failed to fetch notifications log", e);
    }
  };

  const fetchReports = async () => {
    if (!currentUser) return;
    setReportsLoading(true);
    try {
      const response = await fetch('/api/reports', {
        headers: {
          'Authorization': `Bearer ${currentUser.email}`
        }
      });
      if (response.ok) {
        const data = await response.json();
        setReports(data);
      } else {
        const errData = await response.json();
        setReportsError(errData.error || "Failed to load service reports");
      }
    } catch (e) {
      console.error("Failed to load reports", e);
      setReportsError("Error fetching service reports.");
    } finally {
      setReportsLoading(false);
    }
  };

  const refreshAllData = () => {
    fetchAssets();
    fetchNotifications();
    fetchCategories();
    fetchUsers();
    fetchReports();
    fetchSettings();
  };

  const handleSaveReport = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!reportTitle.trim() || !reportContent.trim()) {
      setReportsError("Title and Report Content are required.");
      return;
    }
    setReportsLoading(true);
    setReportsError('');
    setReportsSuccess('');

    const payload = {
      title: reportTitle,
      technician: currentUser?.name || '',
      date: reportDate || new Date().toISOString().slice(0, 10),
      content: reportContent,
      status: reportStatus,
      endUser: reportEndUser,
      company: reportCompany,
      client: reportClient,
      workOrder: reportWorkOrder,
      mobDate: reportMobDate,
      demobDate: reportDemobDate,
      siteName: reportSiteName,
      preparedBy: reportPreparedBy,
      preparedBySig: reportPreparedBySig,
      reviewedBy: reportReviewedBy,
      reviewedBySig: reportReviewedBySig,
      approvedBy: reportApprovedBy,
      approvedBySig: reportApprovedBySig,
      summary: reportSummary,
      technicalNotes: reportTechNotes,
      dailyProgress: reportDailyProgress,
      asFoundNote: reportAsFoundNote,
      asFoundImages: reportAsFoundImages,
      asFoundImageDescriptions: reportAsFoundImageDescriptions,
      asLeftNote: reportAsLeftNote,
      asLeftImages: reportAsLeftImages,
      asLeftImageDescriptions: reportAsLeftImageDescriptions,
      safetyCompliance: reportSafetyCompliance,
      recommendations: reportRecommendations
    };

    try {
      const url = editingReport ? `/api/reports/${editingReport.id}` : '/api/reports';
      const method = editingReport ? 'PUT' : 'POST';
      const res = await fetch(url, {
        method,
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${currentUser?.email}`
        },
        body: JSON.stringify(payload)
      });
      const data = await res.json();
      if (res.ok) {
        setReportsSuccess(editingReport ? "Service report updated successfully!" : "Service report saved successfully!");
        setIsReportFormOpen(false);
        setEditingReport(null);
        // Clear fields
        setReportTitle('');
        setReportDate('');
        setReportContent('');
        setReportStatus('Draft');
        setReportEndUser('');
        setReportCompany('');
        setReportClient('');
        setReportWorkOrder('');
        setReportMobDate('');
        setReportDemobDate('');
        setReportSiteName('');
        setReportPreparedBy('');
        setReportPreparedBySig('');
        setReportReviewedBy('');
        setReportReviewedBySig('');
        setReportApprovedBy('');
        setReportApprovedBySig('');
        setAiSuggestNotes('');
        setAiSuggestPurpose('');
        setUploadedPdfBase64('');
        setUploadedPdfName('');
        setReportSummary('');
        setReportTechNotes('');
        setReportDailyProgress('');
        setReportAsFoundNote('');
        setReportAsFoundImages([]);
        setReportAsFoundImageDescriptions([]);
        setReportAsLeftNote('');
        setReportAsLeftImages([]);
        setReportAsLeftImageDescriptions([]);
        setReportSafetyCompliance('');
        setReportRecommendations('');
        setDragOver(false);
        // Refresh
        await fetchReports();
      } else {
        setReportsError(data.error || "Failed to save service report");
      }
    } catch (err) {
      setReportsError("Network error saving service report");
    } finally {
      setReportsLoading(false);
    }
  };

  const handleEditReportClick = (report: ServiceReport) => {
    setEditingReport(report);
    setReportTitle(report.title);
    setReportDate(report.date);
    setReportContent(report.content);
    setReportStatus(report.status);
    setReportEndUser(report.endUser || '');
    setReportCompany(report.company || '');
    setReportClient(report.client || '');
    setReportWorkOrder(report.workOrder || '');
    setReportMobDate(report.mobDate || '');
    setReportDemobDate(report.demobDate || '');
    setReportSiteName(report.siteName || '');
    setReportPreparedBy(report.preparedBy || '');
    setReportPreparedBySig(report.preparedBySig || '');
    setReportReviewedBy(report.reviewedBy || '');
    setReportReviewedBySig(report.reviewedBySig || '');
    setReportApprovedBy(report.approvedBy || '');
    setReportApprovedBySig(report.approvedBySig || '');
    setReportSummary(report.summary || '');
    setReportTechNotes(report.technicalNotes || '');
    setReportDailyProgress(report.dailyProgress || '');
    setReportAsFoundNote(report.asFoundNote || '');
    setReportAsFoundImages(report.asFoundImages || []);
    setReportAsFoundImageDescriptions(report.asFoundImageDescriptions || []);
    setReportAsLeftNote(report.asLeftNote || '');
    setReportAsLeftImages(report.asLeftImages || []);
    setReportAsLeftImageDescriptions(report.asLeftImageDescriptions || []);
    setReportSafetyCompliance(report.safetyCompliance || '');
    setReportRecommendations(report.recommendations || '');
    setAiSuggestNotes('');
    setAiSuggestPurpose('');
    setUploadedPdfBase64('');
    setUploadedPdfName('');
    setDragOver(false);
    setIsReportFormOpen(true);
    setReportsError('');
    setReportsSuccess('');
  };

  const handleNewReportClick = () => {
    setEditingReport(null);
    setReportTitle('');
    setReportDate(new Date().toISOString().slice(0, 10));
    setReportContent('');
    setReportStatus('Draft');
    setReportEndUser('');
    setReportCompany('');
    setReportClient('');
    setReportWorkOrder('');
    setReportMobDate('');
    setReportDemobDate('');
    setReportSiteName('');
    setReportPreparedBy(currentUser?.name || '');
    setReportPreparedBySig('');
    setReportReviewedBy('');
    setReportReviewedBySig('');
    setReportApprovedBy('');
    setReportApprovedBySig('');
    setReportSummary('');
    setReportTechNotes('');
    setReportDailyProgress('');
    setReportAsFoundNote('');
    setReportAsFoundImages([]);
    setReportAsFoundImageDescriptions([]);
    setReportAsLeftNote('');
    setReportAsLeftImages([]);
    setReportAsLeftImageDescriptions([]);
    setReportSafetyCompliance('');
    setReportRecommendations('');
    setAiSuggestNotes('');
    setAiSuggestPurpose('');
    setUploadedPdfBase64('');
    setUploadedPdfName('');
    setDragOver(false);
    setIsReportFormOpen(true);
    setReportsError('');
    setReportsSuccess('');
  };

  const handleDeleteReport = async (reportId: string) => {
    if (!window.confirm(`Are you sure you want to delete report ${reportId}? This action cannot be undone.`)) {
      return;
    }
    setReportsLoading(true);
    try {
      const res = await fetch(`/api/reports/${reportId}`, {
        method: 'DELETE',
        headers: {
          'Authorization': `Bearer ${currentUser?.email}`
        }
      });
      if (res.ok) {
        setReportsSuccess(`Report ${reportId} deleted successfully.`);
        await fetchReports();
      } else {
        const data = await res.json();
        setReportsError(data.error || "Failed to delete report");
      }
    } catch (e) {
      setReportsError("Network error deleting report");
    } finally {
      setReportsLoading(false);
    }
  };

  const handlePdfUpload = (file: File) => {
    const isPdf = file.type === 'application/pdf';
    const isImg = file.type.startsWith('image/');
    if (!isPdf && !isImg) {
      setReportsError("Only PDF or Image files are supported.");
      return;
    }
    const reader = new FileReader();
    reader.onload = () => {
      const result = reader.result as string;
      const base64Data = result.split(',')[1];
      setUploadedPdfBase64(base64Data);
      setUploadedPdfName(file.name);
      setUploadedPdfMimeType(file.type);
      setReportsSuccess(`File "${file.name}" uploaded successfully!`);
      setReportsError('');
    };
    reader.onerror = () => {
      setReportsError("Failed to read file.");
    };
    reader.readAsDataURL(file);
  };

  const handleGenerateAiReport = async () => {
    const hasDraftInput = reportSummary || reportTechNotes || reportDailyProgress || reportAsFoundNote || reportAsLeftNote || reportSafetyCompliance || reportRecommendations || aiSuggestNotes || aiSuggestPurpose;
    if (!uploadedPdfBase64 && !hasDraftInput) {
      setReportsError("Please upload a PDF or Image document, or fill out at least one of the draft sections to generate an AI report.");
      return;
    }
    setAiSuggestLoading(true);
    setReportsError('');
    setReportsSuccess('');
    try {
      const res = await fetch('/api/gemini/suggest-report', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${currentUser?.email}`
        },
        body: JSON.stringify({
          pdfData: uploadedPdfBase64,
          pdfName: uploadedPdfName,
          pdfMimeType: uploadedPdfMimeType,
          notes: aiSuggestNotes,
          purpose: aiSuggestPurpose,
          summary: reportSummary,
          technicalNotes: reportTechNotes,
          dailyProgress: reportDailyProgress,
          asFoundNote: reportAsFoundNote,
          asLeftNote: reportAsLeftNote,
          safetyCompliance: reportSafetyCompliance,
          recommendations: reportRecommendations,
          asFoundImages: reportAsFoundImages,
          asFoundImageDescriptions: reportAsFoundImageDescriptions,
          asLeftImages: reportAsLeftImages,
          asLeftImageDescriptions: reportAsLeftImageDescriptions
        })
      });
      const data = await res.json();
      if (res.ok) {
        setReportContent(data.content);
        if (data.title) {
          setReportTitle(data.title);
        } else if (!reportTitle) {
          const defaultTitle = uploadedPdfName ? `Service & Diagnostic Report: ${uploadedPdfName.replace(/\.[^/.]+$/, "")}` : `Service & Diagnostic Report`;
          setReportTitle(defaultTitle);
        }

        // Rearrange response content into the separate report draft states
        if (data.summary !== undefined) setReportSummary(data.summary);
        if (data.technicalNotes !== undefined) setReportTechNotes(data.technicalNotes);
        if (data.dailyProgress !== undefined) setReportDailyProgress(data.dailyProgress);
        if (data.asFoundNote !== undefined) setReportAsFoundNote(data.asFoundNote);
        if (data.asLeftNote !== undefined) setReportAsLeftNote(data.asLeftNote);
        if (data.safetyCompliance !== undefined) setReportSafetyCompliance(data.safetyCompliance);
        if (data.recommendations !== undefined) setReportRecommendations(data.recommendations);

        const successMsg = uploadedPdfBase64 
          ? "AI Assistant successfully analyzed the file content and rearranged it as per the Technical Notes, Daily Progress, As Found, As Left, Safety Compliance, and Recommendations sections!"
          : "AI Assistant successfully generated and rearranged the report content as per the technical sections!";
        setReportsSuccess(successMsg);
      } else {
        setReportsError(data.error || "Failed to generate report draft using Gemini AI");
      }
    } catch (e) {
      setReportsError("Network error contacting AI Assistant service");
    } finally {
      setAiSuggestLoading(false);
    }
  };

  const handleCompileDraft = () => {
    let compiled = '';
    
    if (reportSummary) {
      compiled += `**Summary**\n${reportSummary}\n\n`;
    }
    if (reportTechNotes) {
      compiled += `**Technical Notes**\n${reportTechNotes}\n\n`;
    }
    if (reportDailyProgress) {
      compiled += `**Daily Progress Overview**\n${reportDailyProgress}\n\n`;
    }
    if (reportAsFoundNote) {
      compiled += `**As Found**\n${reportAsFoundNote}\n`;
      if (reportAsFoundImages && reportAsFoundImages.length > 0) {
        compiled += `\n*As Found Images:*\n`;
        reportAsFoundImages.forEach((img, idx) => {
          const desc = reportAsFoundImageDescriptions[idx] || '';
          compiled += `![As Found Image](${img})${desc ? ` - *${desc}*` : ''}\n`;
        });
      }
      compiled += `\n`;
    }
    if (reportAsLeftNote) {
      compiled += `**As Left**\n${reportAsLeftNote}\n`;
      if (reportAsLeftImages && reportAsLeftImages.length > 0) {
        compiled += `\n*As Left Images:*\n`;
        reportAsLeftImages.forEach((img, idx) => {
          const desc = reportAsLeftImageDescriptions[idx] || '';
          compiled += `![As Left Image](${img})${desc ? ` - *${desc}*` : ''}\n`;
        });
      }
      compiled += `\n`;
    }
    if (reportSafetyCompliance) {
      compiled += `**Safety Compliance**\n${reportSafetyCompliance}\n\n`;
    }
    if (reportRecommendations) {
      compiled += `**Recommendations**\n${reportRecommendations}\n\n`;
    }

    if (!compiled) {
      setReportsError("Please enter content in at least one draft section before compiling.");
      return;
    }

    setReportContent(compiled);
    setReportsSuccess("Draft sections compiled successfully into the report body! Check the editor on the right.");
    setReportsError('');
  };

  const handlePrintCurrentReport = () => {
    const printWin = window.open('', '_blank');
    if (printWin) {
      const reportObj: Partial<ServiceReport> = {
        id: editingReport?.id || 'RP0[Draft]',
        date: reportDate || new Date().toISOString().slice(0, 10),
        title: reportTitle || 'Untitled Report',
        technician: currentUser?.name || 'Technician',
        status: reportStatus,
        endUser: reportEndUser,
        company: reportCompany,
        client: reportClient,
        workOrder: reportWorkOrder,
        siteName: reportSiteName,
        mobDate: reportMobDate,
        demobDate: reportDemobDate,
        content: reportContent,
        summary: reportSummary,
        technicalNotes: reportTechNotes,
        dailyProgress: reportDailyProgress,
        asFoundNote: reportAsFoundNote,
        asFoundImages: reportAsFoundImages,
        asLeftNote: reportAsLeftNote,
        asLeftImages: reportAsLeftImages,
        safetyCompliance: reportSafetyCompliance,
        recommendations: reportRecommendations,
        preparedBy: reportPreparedBy,
        preparedBySig: reportPreparedBySig,
        reviewedBy: reportReviewedBy,
        reviewedBySig: reportReviewedBySig,
        approvedBy: reportApprovedBy,
        approvedBySig: reportApprovedBySig,
      };

      const html = generateReportHtml(reportObj, currentUser?.name || 'Technician', settings.logo);
      printWin.document.write(html);
      printWin.document.close();
    }
  };

  const handleDownloadCurrentReportAsWord = () => {
    const reportObj: Partial<ServiceReport> = {
      id: editingReport?.id || 'RP0[Draft]',
      date: reportDate || new Date().toISOString().slice(0, 10),
      title: reportTitle || 'Untitled Report',
      technician: currentUser?.name || 'Technician',
      status: reportStatus,
      endUser: reportEndUser,
      company: reportCompany,
      client: reportClient,
      workOrder: reportWorkOrder,
      siteName: reportSiteName,
      mobDate: reportMobDate,
      demobDate: reportDemobDate,
      content: reportContent,
      summary: reportSummary,
      technicalNotes: reportTechNotes,
      dailyProgress: reportDailyProgress,
      asFoundNote: reportAsFoundNote,
      asFoundImages: reportAsFoundImages,
      asLeftNote: reportAsLeftNote,
      asLeftImages: reportAsLeftImages,
      safetyCompliance: reportSafetyCompliance,
      recommendations: reportRecommendations,
      preparedBy: reportPreparedBy,
      preparedBySig: reportPreparedBySig,
      reviewedBy: reportReviewedBy,
      reviewedBySig: reportReviewedBySig,
      approvedBy: reportApprovedBy,
      approvedBySig: reportApprovedBySig,
    };
    downloadReportAsWord(reportObj, currentUser?.name || 'Technician', settings.logo);
  };

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!loginEmail || !loginPassword) {
      setAuthError('Email and Password are required');
      return;
    }
    setAuthLoading(true);
    setAuthError('');
    setInactivityLoggedOut(false);
    try {
      const res = await fetch('/api/auth/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email: loginEmail, password: loginPassword })
      });
      const data = await res.json();
      if (res.ok) {
        setCurrentUser(data.user);
        localStorage.setItem('asset_user', JSON.stringify(data.user));
        localStorage.setItem('asset_token', data.token);
      } else {
        setAuthError(data.error || 'Login failed. Please check credentials.');
      }
    } catch (err) {
      setAuthError('Connection error to central database system.');
    } finally {
      setAuthLoading(false);
    }
  };

  const handleLogout = () => {
    setCurrentUser(null);
    localStorage.removeItem('asset_user');
    localStorage.removeItem('asset_token');
    setActiveTab('inventory');
  };

  // Fetch sent emails in sandbox
  const fetchSentEmails = async () => {
    setEmailInboxLoading(true);
    try {
      const res = await fetch('/api/auth/sent-emails');
      if (res.ok) {
        const data = await res.json();
        setSentEmails(data.sort((a: any, b: any) => new Date(b.sentAt).getTime() - new Date(a.sentAt).getTime()));
      }
    } catch (e) {
      console.error("Failed to fetch simulated emails", e);
    } finally {
      setEmailInboxLoading(false);
    }
  };

  // Clear sent emails
  const clearSentEmails = async () => {
    try {
      await fetch('/api/auth/sent-emails', { method: 'DELETE' });
      setSentEmails([]);
    } catch (e) {
      console.error("Failed to clear emails", e);
    }
  };

  // Parse reset parameters on load

  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const token = params.get('resetToken');
    const email = params.get('resetEmail');
    if (token && email) {
      setResetToken(token);
      setResetEmail(decodeURIComponent(email));
      setLoginMode('reset-password');
      setAuthError('');
      setAuthSuccess('');
      // Clean query params so they don't stay in the bar
      window.history.replaceState({}, document.title, window.location.pathname);
    }
  }, []);

  // Fetch emails initially

  useEffect(() => {
    fetchSentEmails();
  }, []);

  // Forgot Password request
  const handleForgotPassword = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!forgotEmail) {
      setAuthError('Email address is required.');
      return;
    }
    setAuthLoading(true);
    setAuthError('');
    setAuthSuccess('');
    try {
      const res = await fetch('/api/auth/forgot-password', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email: forgotEmail })
      });
      const data = await res.json();
      if (res.ok) {
        setAuthSuccess('Password reset link generated and email sent successfully (simulated below)!');
        setForgotEmail('');
        fetchSentEmails();
      } else {
        setAuthError(data.error || 'Failed to request password reset.');
      }
    } catch (err) {
      setAuthError('Network error connecting to authentication server.');
    } finally {
      setAuthLoading(false);
    }
  };

  // Reset Password request
  const handleResetPassword = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!resetPassword || !resetConfirmPassword) {
      setAuthError('Both password fields are required.');
      return;
    }
    if (resetPassword !== resetConfirmPassword) {
      setAuthError('Passwords do not match.');
      return;
    }
    if (resetPassword.length < 4) {
      setAuthError('Password must be at least 4 characters long.');
      return;
    }
    setAuthLoading(true);
    setAuthError('');
    setAuthSuccess('');
    try {
      const res = await fetch('/api/auth/reset-password', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          email: resetEmail,
          token: resetToken,
          password: resetPassword
        })
      });
      const data = await res.json();
      if (res.ok) {
        setAuthSuccess('Your password has been successfully reset! You can now log in.');
        setResetPassword('');
        setResetConfirmPassword('');
        setResetToken('');
        setResetEmail('');
        setLoginMode('login');
        fetchSentEmails(); // Show confirmation email in mock inbox
      } else {
        setAuthError(data.error || 'Failed to reset password.');
      }
    } catch (err) {
      setAuthError('Network error connecting to authentication server.');
    } finally {
      setAuthLoading(false);
    }
  };

  // Add new User (Admin only)
  const handleCreateUser = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newUserEmail || !newUserName || !newUserPassword) {
      setUserActionError('Please fill in all user profile details.');
      return;
    }
    setUserActionError('');
    setUserActionSuccess('');
    try {
      const res = await fetch('/api/users', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${currentUser?.email}`
        },
        body: JSON.stringify({
          email: newUserEmail,
          password: newUserPassword,
          name: newUserName,
          role: newUserRole
        })
      });
      const data = await res.json();
      if (res.ok) {
        setUserActionSuccess(`Successfully registered user ${data.name} as ${data.role}.`);
        setNewUserEmail('');
        setNewUserName('');
        setNewUserPassword('');
        setNewUserRole('User');
        fetchUsers();
      } else {
        setUserActionError(data.error || 'Failed to create user profile.');
      }
    } catch (e) {
      setUserActionError('Network connection failure.');
    }
  };

  const handleDeleteUser = async (email: string) => {
    if (!window.confirm(`Are you sure you want to delete the user account for ${email}?`)) {
      return;
    }
    try {
      const res = await fetch(`/api/users/${encodeURIComponent(email)}`, {
        method: 'DELETE',
        headers: {
          'Authorization': `Bearer ${currentUser?.email}`
        }
      });
      const data = await res.json();
      if (res.ok) {
        setUserActionSuccess("User deleted successfully.");
        fetchUsers();
      } else {
        setUserActionError(data.error || "Failed to delete user.");
      }
    } catch (e) {
      setUserActionError("Failed to connect to network.");
    }
  };

  const handleUpdatePassword = async (email: string, newPassword?: string) => {
    if (!newPassword || newPassword.trim().length < 4) {
      setUserActionError("Password must be at least 4 characters long.");
      return;
    }
    setUserActionError('');
    setUserActionSuccess('');
    try {
      const res = await fetch(`/api/users/${encodeURIComponent(email)}/password`, {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${currentUser?.email}`
        },
        body: JSON.stringify({ password: newPassword })
      });
      const data = await res.json();
      if (res.ok) {
        setUserActionSuccess(`Successfully updated password for ${email}.`);
        setEditingPasswords(prev => ({ ...prev, [email]: '' }));
        fetchUsers();
      } else {
        setUserActionError(data.error || "Failed to update password.");
      }
    } catch (e) {
      setUserActionError("Failed to connect to network.");
    }
  };

  // Trigger alert scanner
  const handleTriggerAlerts = async () => {
    setTriggeringAlerts(true);
    setAlertSuccessMsg('');
    try {
      const res = await fetch('/api/notifications/trigger', {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${currentUser?.email}`
        }
      });
      const data = await res.json();
      if (res.ok) {
        setAlertSuccessMsg(`Alert system scan completed! Triggered ${data.triggeredCount} notification alerts.`);
        fetchNotifications();
      }
    } catch (e) {
      console.error("Failed to run alert scan", e);
    } finally {
      setTriggeringAlerts(false);
    }
  };

  // File Upload Handlers (Base64 encoding passed to API)
  const handleFileUpload = async (file: File, type: 'image' | 'pdf' | 'additional-image') => {
    setUploadProgress(true);
    const reader = new FileReader();
    reader.onloadend = async () => {
      const base64String = reader.result as string;
      try {
        const response = await fetch('/api/upload', {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            'Authorization': `Bearer ${currentUser?.email}`
          },
          body: JSON.stringify({
            filename: file.name,
            fileData: base64String
          })
        });
        const data = await response.json();
        if (response.ok) {
          if (type === 'image') {
            setUploadedImagePath(data.filePath);
            setUploadFileName(file.name);
          } else if (type === 'pdf') {
            setUploadedPdfPath(data.filePath);
            setUploadPdfName(file.name);
          } else if (type === 'additional-image') {
            setFieldAdditionalImages(prev => [...prev, data.filePath]);
          }
        } else {
          alert(data.error || "Failed to save file on central system.");
        }
      } catch (err) {
        console.error("Upload failed", err);
        alert("Upload request failed.");
      } finally {
        setUploadProgress(false);
      }
    };
    reader.readAsDataURL(file);
  };

  const handleReportImageUpload = async (file: File, target: 'AsFound' | 'AsLeft') => {
    if (target === 'AsFound') {
      setReportAsFoundImageUploading(true);
    } else {
      setReportAsLeftImageUploading(true);
    }
    const reader = new FileReader();
    reader.onloadend = async () => {
      const base64String = reader.result as string;
      try {
        const response = await fetch('/api/upload', {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            'Authorization': `Bearer ${currentUser?.email}`
          },
          body: JSON.stringify({
            filename: file.name,
            fileData: base64String
          })
        });
        const data = await response.json();
        if (response.ok) {
          if (target === 'AsFound') {
            setReportAsFoundImages(prev => [...prev, data.filePath]);
            setReportAsFoundImageDescriptions(prev => [...prev, '']);
          } else {
            setReportAsLeftImages(prev => [...prev, data.filePath]);
            setReportAsLeftImageDescriptions(prev => [...prev, '']);
          }
        } else {
          alert(data.error || "Failed to save image.");
        }
      } catch (err) {
        console.error("Upload failed", err);
        alert("Upload request failed.");
      } finally {
        if (target === 'AsFound') {
          setReportAsFoundImageUploading(false);
        } else {
          setReportAsLeftImageUploading(false);
        }
      }
    };
    reader.readAsDataURL(file);
  };

  const onDragOver = (e: React.DragEvent, zone: 'image' | 'pdf') => {
    e.preventDefault();
    if (zone === 'image') setImageDragActive(true);
    else setPdfDragActive(true);
  };

  const onDragLeave = (zone: 'image' | 'pdf') => {
    if (zone === 'image') setImageDragActive(false);
    else setPdfDragActive(false);
  };

  const onDrop = (e: React.DragEvent, zone: 'image' | 'pdf') => {
    e.preventDefault();
    if (zone === 'image') {
      setImageDragActive(false);
      if (e.dataTransfer.files && e.dataTransfer.files[0]) {
        handleFileUpload(e.dataTransfer.files[0], 'image');
      }
    } else {
      setPdfDragActive(false);
      if (e.dataTransfer.files && e.dataTransfer.files[0]) {
        handleFileUpload(e.dataTransfer.files[0], 'pdf');
      }
    }
  };

  // Gemini AI Auto-identification
  const triggerGeminiIdentification = async () => {
    const activeFilePath = uploadedImagePath || uploadedPdfPath;
    if (!activeFilePath) {
      alert("Please upload an equipment image or PDF file first to allow Gemini identification.");
      return;
    }

    setGeminiLoading(true);
    setGeminiFeedback('');
    try {
      // Get the file via fetch to obtain its true raw base64 data to forward
      const fileRes = await fetch(activeFilePath);
      const blob = await fileRes.blob();
      
      const fileReader = new FileReader();
      fileReader.onloadend = async () => {
        const base64Data = fileReader.result as string;
        try {
          const res = await fetch('/api/gemini/identify', {
            method: 'POST',
            headers: {
              'Content-Type': 'application/json',
              'Authorization': `Bearer ${currentUser?.email}`
            },
            body: JSON.stringify({
              fileData: base64Data,
              mimeType: blob.type,
              prompt: `Analyze this asset image or manual. Provide structured asset details. Generate an appropriate Unique Asset ID (e.g. AST-XXXX), full equipment description, proper category, predicted physical condition, and detailed technical specifications to log in notes.`
            })
          });

          const data = await res.json();
          if (res.ok) {
            // Apply identification outputs
            if (data.assetId) setFieldAssetId(data.assetId);
            if (data.description) setFieldDescription(data.description);
            if (data.serialNumber) setFieldSerialNumber(data.serialNumber);
            if (data.category) {
              if (categories.includes(data.category)) {
                setFieldCategory(data.category);
              } else {
                setCategories(prev => prev.includes(data.category) ? prev : [...prev, data.category]);
                setFieldCategory(data.category);
              }
            }
            if (data.conditionOut && CONDITIONS.includes(data.conditionOut)) {
              setFieldConditionOut(data.conditionOut);
            }
            if (data.notes) setFieldNotes(data.notes);

            setGeminiFeedback("Gemini AI successfully identified the asset! Automated fields have been populated.");
          } else {
            setGeminiFeedback(`Gemini AI Error: ${data.error || "Failed to process asset analysis."}`);
          }
        } catch (e) {
          setGeminiFeedback("Failed to trigger Gemini identification: Server connection error.");
        } finally {
          setGeminiLoading(false);
        }
      };
      fileReader.readAsDataURL(blob);
    } catch (err) {
      console.error(err);
      setGeminiFeedback("Error retrieving uploaded file for Gemini analysis.");
      setGeminiLoading(false);
    }
  };

  // Open New / Edit Asset Modal
  
  const initialFormStateRef = useRef<string>("");

  const handleCloseForm = () => {
    const currentState = JSON.stringify({
      assetId: fieldAssetId,
      description: fieldDescription,
      serialNumber: fieldSerialNumber,
      category: fieldCategory,
      status: fieldStatus,
      location: fieldLocation,
      technician: fieldTechnician,
      serviceOrder: fieldServiceOrder,
      checkOutDate: fieldCheckOutDate,
      expectedReturnDate: fieldExpectedReturnDate,
      actualReturnDate: fieldActualReturnDate,      
      conditionOut: fieldConditionOut,
      conditionIn: fieldConditionIn,
      calibrationDueDate: fieldCalibrationDueDate,
      lastInspectionDate: fieldLastInspectionDate,
      notes: fieldNotes,
      qty: isNaN(Number(fieldQty)) ? 1 : Number(fieldQty),
      qtyUnit: fieldQtyUnit,
      additionalImages: fieldAdditionalImages,
      imagePath: uploadedImagePath,
      pdfPath: uploadedPdfPath
    });

    if (currentState !== initialFormStateRef.current) {
      if (window.confirm("You have unsaved changes. Are you sure you want to close without saving?")) {
        setIsFormOpen(false);
      }
    } else {
      setIsFormOpen(false);
    }
  };

  const openFormModal = (asset: Asset | null = null) => {
    setFormError('');
    setFormSuccess('');
    setGeminiFeedback('');
    if (asset) {
      setEditingAsset(asset);
      setFieldAssetId(asset.assetId);
      setFieldDescription(asset.description);
      setFieldSerialNumber(asset.serialNumber);
      setFieldCategory(asset.category);
      setFieldStatus(asset.status);
      setFieldLocation(asset.location);
      setFieldTechnician(asset.technician);
      setFieldServiceOrder(asset.serviceOrder);
      setFieldCheckOutDate(asset.checkOutDate);
      setFieldExpectedReturnDate(asset.expectedReturnDate);
      setFieldActualReturnDate(asset.actualReturnDate);
      setFieldConditionOut(asset.conditionOut);
      setFieldConditionIn(asset.conditionIn || '');
      setFieldCalibrationDueDate(asset.calibrationDueDate);
      setFieldLastInspectionDate(asset.lastInspectionDate || '');
      setFieldNotes(asset.notes);
      setFieldQty(asset.qty !== undefined ? asset.qty : '1');
      setFieldQtyUnit(asset.qtyUnit || 'Unit');
      setFieldAdditionalImages(asset.additionalImages || []);
      setUploadedImagePath(asset.imagePath);
      setUploadedPdfPath(asset.pdfPath);
      setUploadFileName(asset.imagePath ? 'Current Asset Image' : '');
      setUploadPdfName(asset.pdfPath ? 'Current PDF Attachment' : '');
    } else {
      setEditingAsset(null);
      setFieldAssetId(`AST-${Math.floor(1000 + Math.random() * 9000)}`);
      setFieldDescription('');
      setFieldSerialNumber('');
      setFieldCategory(categories[0] || CATEGORIES[0]);
      setIsAddingCategory(false);
      setIsManagingCategories(false);
      setFieldStatus(STATUSES[0]);
      setFieldLocation('');
      setFieldTechnician('');
      setFieldServiceOrder('');
      setFieldCheckOutDate('');
      setFieldExpectedReturnDate('');
      setFieldActualReturnDate('');
      setFieldConditionOut(CONDITIONS[1]); // Good
      setFieldConditionIn('');
      setFieldCalibrationDueDate('');
      setFieldLastInspectionDate('');
      setFieldNotes('');
      setFieldQty('1');
      setFieldQtyUnit('Unit');
      setFieldAdditionalImages([]);
      setUploadedImagePath('');
      setUploadedPdfPath('');
      setUploadFileName('');
      setUploadPdfName('');
    }
    setIsFormOpen(true);

    // Give state updates a moment to reflect in state variables, 
    // or we can just build the object here. Since state is async, 
    // we'll build the exact same payload structure using the values we just set.
    const qtyValue = asset ? (asset.qty !== undefined ? asset.qty : 1) : 1;
    initialFormStateRef.current = JSON.stringify({
      assetId: asset ? asset.assetId : `AST-${Math.floor(1000 + Math.random() * 9000)}`,
      description: asset ? asset.description : '',
      serialNumber: asset ? (asset.serialNumber || '') : '',
      category: asset ? (asset.category || '') : (categories[0] || CATEGORIES[0]),
      status: asset ? (asset.status || '') : STATUSES[0],
      location: asset ? (asset.location || '') : '',
      technician: asset ? (asset.technician || '') : '',
      serviceOrder: asset ? (asset.serviceOrder || '') : '',
      checkOutDate: asset ? (asset.checkOutDate || '') : '',
      expectedReturnDate: asset ? (asset.expectedReturnDate || '') : '',
      actualReturnDate: asset ? (asset.actualReturnDate || '') : '',
      conditionOut: asset ? (asset.conditionOut || '') : CONDITIONS[1],
      conditionIn: asset ? (asset.conditionIn || '') : '',
      calibrationDueDate: asset ? (asset.calibrationDueDate || '') : '',
      lastInspectionDate: asset ? (asset.lastInspectionDate || '') : '',
      notes: asset ? (asset.notes || '') : '',
      qty: qtyValue,
      qtyUnit: asset ? (asset.qtyUnit || 'Unit') : 'Unit',
      additionalImages: asset ? (asset.additionalImages || []) : [],
      imagePath: asset ? (asset.imagePath || '') : '',
      pdfPath: asset ? (asset.pdfPath || '') : ''
    });
  };

  // Submit asset form (Add or Edit)
  const handleAssetSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!fieldAssetId || !fieldDescription) {
      setFormError("Asset Unique ID and Equipment Description are required.");
      return;
    }

    setFormLoading(true);
    setFormError('');
    setFormSuccess('');

    const payload = {
      assetId: fieldAssetId,
      description: fieldDescription,
      serialNumber: fieldSerialNumber,
      category: fieldCategory,
      status: fieldStatus,
      location: fieldLocation,
      technician: fieldTechnician,
      serviceOrder: fieldServiceOrder,
      checkOutDate: fieldCheckOutDate,
      expectedReturnDate: fieldExpectedReturnDate,
      actualReturnDate: fieldActualReturnDate,
      conditionOut: fieldConditionOut,
      conditionIn: fieldConditionIn,
      calibrationDueDate: fieldCalibrationDueDate,
      lastInspectionDate: fieldLastInspectionDate,
      notes: fieldNotes,
      qty: isNaN(Number(fieldQty)) ? 1 : Number(fieldQty),
      qtyUnit: fieldQtyUnit,
      additionalImages: fieldAdditionalImages,
      imagePath: uploadedImagePath,
      pdfPath: uploadedPdfPath
    };

    try {
      const url = editingAsset ? `/api/assets/${editingAsset.id}` : '/api/assets';
      const method = editingAsset ? 'PUT' : 'POST';

      const res = await fetch(url, {
        method,
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${currentUser?.email}`
        },
        body: JSON.stringify(payload)
      });

      const data = await res.json();
      if (res.ok) {
        setFormSuccess(editingAsset ? "Asset details updated successfully." : "Asset registered successfully.");
        fetchAssets();
        if (editingAsset) {
          setEditingAsset(data);
        }
        setTimeout(() => {
          setFormSuccess('');
        }, 3000);
        initialFormStateRef.current = JSON.stringify(payload);
      } else {
        setFormError(data.error || "Failed to save asset details.");
      }
    } catch (err) {
      setFormError("Network communication error.");
    } finally {
      setFormLoading(false);
    }
  };

  // Delete Asset (Admin ONLY)
  const handleDeleteAsset = async (id: string, assetIdStr: string) => {
    if (currentUser?.role !== 'Admin') {
      alert("Permission Denied: Only administrators have rights to delete assets from the central database.");
      return;
    }

    if (!window.confirm("Are you sure to Delete this record\nPress ok to delete or press cancel to not to delete.")) {
      return;
    }

    try {
      const res = await fetch(`/api/assets/${id}`, {
        method: 'DELETE',
        headers: {
          'Authorization': `Bearer ${currentUser.email}`
        }
      });
      const data = await res.json();
      if (res.ok) {
        alert(`Asset ${assetIdStr} successfully removed.`);
        fetchAssets();
      } else {
        alert(data.error || "Deletion request rejected.");
      }
    } catch (e) {
      alert("Failed to communicate with central deletion service.");
    }
  };

  // Comments Management (Users can create, Admin can delete)
  const handleAddComment = async (assetId: string, e: React.FormEvent) => {
    e.preventDefault();
    if (!commentText.trim()) return;

    setCommentLoading(true);
    try {
      const res = await fetch(`/api/assets/${assetId}/comments`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${currentUser?.email}`
        },
        body: JSON.stringify({ commentText })
      });
      if (res.ok) {
        setCommentText('');
        // Refresh details
        const updatedAssetRes = await fetch(`/api/assets/${assetId}`);
        if (updatedAssetRes.ok) {
          const updatedAsset = await updatedAssetRes.json();
          // Update local assets state
          setAssets(prev => prev.map(a => a.id === assetId ? updatedAsset : a));
          if (editingAsset && editingAsset.id === assetId) {
            setEditingAsset(updatedAsset);
          }
        }
      } else {
        const err = await res.json();
        alert(err.error || "Failed to submit comment.");
      }
    } catch (err) {
      alert("Error saving comment.");
    } finally {
      setCommentLoading(false);
    }
  };

  const handleDeleteComment = async (assetId: string, commentId: string) => {
    if (currentUser?.role !== 'Admin') {
      alert("Permission Denied: Only admins are allowed to delete comment logs.");
      return;
    }

    if (!window.confirm("Remove this comment log permanently?")) {
      return;
    }

    try {
      const res = await fetch(`/api/assets/${assetId}/comments/${commentId}`, {
        method: 'DELETE',
        headers: {
          'Authorization': `Bearer ${currentUser.email}`
        }
      });
      if (res.ok) {
        // Refresh asset
        const updatedAssetRes = await fetch(`/api/assets/${assetId}`);
        if (updatedAssetRes.ok) {
          const updatedAsset = await updatedAssetRes.json();
          setAssets(prev => prev.map(a => a.id === assetId ? updatedAsset : a));
          if (editingAsset && editingAsset.id === assetId) {
            setEditingAsset(updatedAsset);
          }
        }
      } else {
        const err = await res.json();
        alert(err.error || "Failed to delete comment.");
      }
    } catch (err) {
      alert("Error deleting comment.");
    }
  };

  // Get unique locations from assets for filtering
  const uniqueLocations = Array.from(new Set(assets.map(a => a.location).filter(Boolean).map(loc => loc.trim()))).sort();

  // Filters calculation
  const filteredAssets = assets.filter(asset => {
    const matchesSearch = 
      asset.assetId.toLowerCase().includes(searchTerm.toLowerCase()) ||
      asset.description.toLowerCase().includes(searchTerm.toLowerCase()) ||
      (asset.serialNumber || '').toLowerCase().includes(searchTerm.toLowerCase()) ||
      (asset.technician || '').toLowerCase().includes(searchTerm.toLowerCase()) ||
      (asset.location || '').toLowerCase().includes(searchTerm.toLowerCase());

    const matchesCategory = selectedCategory === 'All' || asset.category === selectedCategory;
    const matchesStatus = selectedStatus === 'All' || asset.status === selectedStatus;
    const matchesLocation = selectedLocation === 'All' || (asset.location || '').trim() === selectedLocation;

    return matchesSearch && matchesCategory && matchesStatus && matchesLocation;
  });

  // Calculate high-level stats for display cards
  const stats = {
    total: assets.length,
    available: assets.filter(a => a.status === 'Available').length,
    checkedOut: assets.filter(a => a.status === 'Checked Out').length,
    overdue: assets.filter(a => {
      if (a.status !== 'Checked Out' || !a.expectedReturnDate || a.actualReturnDate) return false;
      return new Date(a.expectedReturnDate) < new Date();
    }).length,
    calibrationPending: assets.filter(a => {
      if (!a.calibrationDueDate) return false;
      const calDate = new Date(a.calibrationDueDate);
      const diffTime = calDate.getTime() - new Date().getTime();
      const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24));
      return diffDays <= 30;
    }).length
  };

  // Render Login state if not authenticated
  if (!currentUser) {
    const isSandboxAdmin = loginEmail.trim().toLowerCase() === 'admin@ensetcorp.my' ||
                           forgotEmail.trim().toLowerCase() === 'admin@ensetcorp.my' ||
                           resetEmail.trim().toLowerCase() === 'admin@ensetcorp.my';
    const isResettingPassword = loginMode === 'forgot-password' || loginMode === 'reset-password';
    const showEmailSandbox = isSandboxAdmin || isResettingPassword;

    return (
      <div className="min-h-screen bg-[#FAF9F6] flex flex-col justify-center py-12 px-4 sm:px-6 lg:px-8 relative">
        <div className="absolute top-4 right-4 sm:top-6 sm:right-6">
          <button 
            onClick={() => setIsMobileQRModalOpen(true)}
            className="flex items-center space-x-2 bg-white border border-[#D1D1C7] shadow-sm hover:bg-gray-50 px-3 py-2 rounded-full text-xs font-semibold text-[#2C3327] transition-colors"
            title="Scan QR to open on mobile"
          >
            <Smartphone className="w-4 h-4" />
            <span className="hidden sm:inline">Use on Mobile</span>
          </button>
        </div>

        <div className="sm:mx-auto sm:w-full sm:max-w-md mb-4 mt-8 sm:mt-0">
          <div className="text-center">
            {settings.logo ? <img src={settings.logo} alt="Logo" className="mx-auto h-12 object-contain" /> : <h1 className="font-serif text-4xl italic text-[#2C3327] tracking-tight">Enset Asset Tracking</h1>}
            <p className="text-[10px] uppercase tracking-widest text-gray-500 font-mono mt-1">Staging Central Portal</p>
          </div>
        </div>

        <div className={`mt-6 mx-auto w-full ${showEmailSandbox ? 'max-w-5xl grid grid-cols-1 lg:grid-cols-12' : 'max-w-md'} gap-8 items-start`}>
          {/* Main Auth Form Area */}
          <div className={`bg-white py-8 px-4 shadow-md sm:rounded-lg sm:px-10 border border-[#D1D1C7]/80 ${showEmailSandbox ? 'lg:col-span-7' : 'w-full'}`}>
            {loginMode === 'login' && (
              <>
                <h3 className="text-lg font-semibold text-[#2C3327] mb-6 text-center border-b border-[#D1D1C7] pb-3">
                  Sign In to Database System
                </h3>

                {authSuccess && (
                  <div className="mb-4 bg-green-50 border-l-4 border-green-600 p-3 text-sm text-green-800 rounded">
                    <div className="flex items-center space-x-2">
                      <CheckCircle className="w-4 h-4 shrink-0 text-green-600" />
                      <span>{authSuccess}</span>
                    </div>
                  </div>
                )}

                {authError && (
                  <div className="mb-4 bg-red-50 border-l-4 border-[#A6634B] p-3 text-sm text-red-800 rounded">
                    <div className="flex items-center space-x-2">
                      <AlertCircle className="w-4 h-4 shrink-0 text-[#A6634B]" />
                      <span>{authError}</span>
                    </div>
                  </div>
                )}

                {inactivityLoggedOut && (
                  <div className="mb-4 bg-amber-50 border-l-4 border-amber-600 p-3 text-sm text-amber-800 rounded shadow-sm animate-pulse">
                    <div className="flex items-center space-x-2">
                      <AlertCircle className="w-4 h-4 shrink-0 text-amber-600" />
                      <span>You have been automatically logged out due to 5 minutes of inactivity.</span>
                    </div>
                  </div>
                )}

                <form onSubmit={handleLogin} className="space-y-6">
                  <div>
                    <label className="block text-xs font-semibold uppercase tracking-wider text-[#2D2D2A]/80">
                      Email address
                    </label>
                    <input
                      type="email"
                      value={loginEmail}
                      onChange={(e) => setLoginEmail(e.target.value)}
                      className="mt-1 block w-full px-3 py-2 bg-[#FAF9F6] border border-[#D1D1C7] rounded shadow-sm focus:outline-none focus:ring-1 focus:ring-[#5A5A40] focus:border-[#5A5A40] sm:text-sm text-[#2D2D2A]"
                      placeholder="name@ensetcorp.my"
                      required
                    />
                  </div>

                  <div>
                    <div className="flex items-center justify-between">
                      <label className="block text-xs font-semibold uppercase tracking-wider text-[#2D2D2A]/80">
                        Password
                      </label>
                      <button
                        type="button"
                        onClick={() => {
                          setLoginMode('forgot-password');
                          setAuthError('');
                          setAuthSuccess('');
                        }}
                        className="text-xs font-semibold text-[#A6634B] hover:text-[#5A5A40] transition-colors focus:outline-none"
                      >
                        Forgot password?
                      </button>
                    </div>
                    <div className="relative mt-1">
                      <input
                        type={showLoginPassword ? "text" : "password"}
                        value={loginPassword}
                        onChange={(e) => setLoginPassword(e.target.value)}
                        className="block w-full pl-3 pr-10 py-2 bg-[#FAF9F6] border border-[#D1D1C7] rounded shadow-sm focus:outline-none focus:ring-1 focus:ring-[#5A5A40] focus:border-[#5A5A40] sm:text-sm text-[#2D2D2A]"
                        placeholder="••••••••"
                        required
                      />
                      <button
                        type="button"
                        onClick={() => setShowLoginPassword(!showLoginPassword)}
                        className="absolute inset-y-0 right-0 pr-3 flex items-center text-gray-500 hover:text-gray-700 focus:outline-none"
                        title={showLoginPassword ? "Hide password" : "Show password"}
                      >
                        {showLoginPassword ? (
                          <EyeOff className="w-4 h-4" />
                        ) : (
                          <Eye className="w-4 h-4" />
                        )}
                      </button>
                    </div>
                  </div>

                  <div>
                    <button
                      type="submit"
                      disabled={authLoading}
                      className="w-full flex justify-center py-2 px-4 border border-transparent rounded shadow-sm text-sm font-semibold text-white bg-[#2C3327] hover:bg-[#5A5A40] focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-[#5A5A40] disabled:opacity-50 transition-colors"
                    >
                      {authLoading ? 'Verifying Credentials...' : 'Login'}
                    </button>
                  </div>
                </form>


              </>
            )}

            {loginMode === 'forgot-password' && (
              <>
                <h3 className="text-lg font-semibold text-[#2C3327] mb-2 text-center">
                  Reset Your Password
                </h3>
                <p className="text-xs text-gray-500 text-center mb-6">
                  Enter your registered corporate email. A simulated reset link will be sent to the outbox container on the right.
                </p>

                {authSuccess && (
                  <div className="mb-4 bg-green-50 border-l-4 border-green-600 p-3 text-sm text-green-800 rounded">
                    <div className="flex items-center space-x-2">
                      <CheckCircle className="w-4 h-4 shrink-0 text-green-600" />
                      <span>{authSuccess}</span>
                    </div>
                  </div>
                )}

                {authError && (
                  <div className="mb-4 bg-red-50 border-l-4 border-[#A6634B] p-3 text-sm text-red-800 rounded">
                    <div className="flex items-center space-x-2">
                      <AlertCircle className="w-4 h-4 shrink-0 text-[#A6634B]" />
                      <span>{authError}</span>
                    </div>
                  </div>
                )}

                <form onSubmit={handleForgotPassword} className="space-y-6">
                  <div>
                    <label className="block text-xs font-semibold uppercase tracking-wider text-[#2D2D2A]/80">
                      Email address
                    </label>
                    <input
                      type="email"
                      value={forgotEmail}
                      onChange={(e) => setForgotEmail(e.target.value)}
                      className="mt-1 block w-full px-3 py-2 bg-[#FAF9F6] border border-[#D1D1C7] rounded shadow-sm focus:outline-none focus:ring-1 focus:ring-[#5A5A40] focus:border-[#5A5A40] sm:text-sm text-[#2D2D2A]"
                      placeholder="name@ensetcorp.my"
                      required
                    />
                  </div>

                  <div>
                    <button
                      type="submit"
                      disabled={authLoading}
                      className="w-full flex justify-center py-2 px-4 border border-transparent rounded shadow-sm text-sm font-semibold text-white bg-[#2C3327] hover:bg-[#5A5A40] focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-[#5A5A40] disabled:opacity-50 transition-colors"
                    >
                      {authLoading ? 'Generating Reset Token...' : 'Send Reset Email'}
                    </button>
                  </div>

                  <div className="text-center pt-2">
                    <button
                      type="button"
                      onClick={() => {
                        setLoginMode('login');
                        setAuthError('');
                        setAuthSuccess('');
                      }}
                      className="text-xs font-semibold text-[#2C3327] hover:underline"
                    >
                      &larr; Back to Login Portal
                    </button>
                  </div>
                </form>
              </>
            )}

            {loginMode === 'reset-password' && (
              <>
                <h3 className="text-lg font-semibold text-[#2C3327] mb-2 text-center">
                  Update Account Password
                </h3>
                <p className="text-xs text-gray-500 text-center mb-6">
                  Authorized Reset for <span className="font-semibold font-mono text-[#A6634B]">{resetEmail}</span>
                </p>

                {authError && (
                  <div className="mb-4 bg-red-50 border-l-4 border-[#A6634B] p-3 text-sm text-red-800 rounded">
                    <div className="flex items-center space-x-2">
                      <AlertCircle className="w-4 h-4 shrink-0 text-[#A6634B]" />
                      <span>{authError}</span>
                    </div>
                  </div>
                )}

                <form onSubmit={handleResetPassword} className="space-y-6">
                  <div>
                    <label className="block text-xs font-semibold uppercase tracking-wider text-[#2D2D2A]/80">
                      New Password
                    </label>
                    <div className="relative mt-1">
                      <input
                        type={showResetPassword ? "text" : "password"}
                        value={resetPassword}
                        onChange={(e) => setResetPassword(e.target.value)}
                        className="block w-full pl-3 pr-10 py-2 bg-[#FAF9F6] border border-[#D1D1C7] rounded shadow-sm focus:outline-none focus:ring-1 focus:ring-[#5A5A40] focus:border-[#5A5A40] sm:text-sm text-[#2D2D2A]"
                        placeholder="••••••••"
                        required
                      />
                      <button
                        type="button"
                        onClick={() => setShowResetPassword(!showResetPassword)}
                        className="absolute inset-y-0 right-0 pr-3 flex items-center text-gray-500 hover:text-gray-700 focus:outline-none"
                        title={showResetPassword ? "Hide password" : "Show password"}
                      >
                        {showResetPassword ? (
                          <EyeOff className="w-4 h-4" />
                        ) : (
                          <Eye className="w-4 h-4" />
                        )}
                      </button>
                    </div>
                  </div>

                  <div>
                    <label className="block text-xs font-semibold uppercase tracking-wider text-[#2D2D2A]/80">
                      Confirm New Password
                    </label>
                    <div className="relative mt-1">
                      <input
                        type={showResetConfirmPassword ? "text" : "password"}
                        value={resetConfirmPassword}
                        onChange={(e) => setResetConfirmPassword(e.target.value)}
                        className="block w-full pl-3 pr-10 py-2 bg-[#FAF9F6] border border-[#D1D1C7] rounded shadow-sm focus:outline-none focus:ring-1 focus:ring-[#5A5A40] focus:border-[#5A5A40] sm:text-sm text-[#2D2D2A]"
                        placeholder="••••••••"
                        required
                      />
                      <button
                        type="button"
                        onClick={() => setShowResetConfirmPassword(!showResetConfirmPassword)}
                        className="absolute inset-y-0 right-0 pr-3 flex items-center text-gray-500 hover:text-gray-700 focus:outline-none"
                        title={showResetConfirmPassword ? "Hide password" : "Show password"}
                      >
                        {showResetConfirmPassword ? (
                          <EyeOff className="w-4 h-4" />
                        ) : (
                          <Eye className="w-4 h-4" />
                        )}
                      </button>
                    </div>
                  </div>

                  <div>
                    <button
                      type="submit"
                      disabled={authLoading}
                      className="w-full flex justify-center py-2 px-4 border border-transparent rounded shadow-sm text-sm font-semibold text-white bg-[#A6634B] hover:bg-[#2C3327] focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-[#A6634B] disabled:opacity-50 transition-colors"
                    >
                      {authLoading ? 'Saving Password Changes...' : 'Update Password & Access'}
                    </button>
                  </div>

                  <div className="text-center pt-2">
                    <button
                      type="button"
                      onClick={() => {
                        setLoginMode('login');
                        setAuthError('');
                        setAuthSuccess('');
                      }}
                      className="text-xs font-semibold text-[#2C3327] hover:underline"
                    >
                      Cancel & Return to Login
                    </button>
                  </div>
                </form>
              </>
            )}
          </div>

          {showEmailSandbox && (
            <div className="bg-[#FAF9F6] border border-[#D1D1C7] rounded-lg p-6 lg:col-span-5 flex flex-col max-h-[550px] overflow-hidden shadow-sm">
              <div className="flex items-center justify-between border-b border-[#D1D1C7] pb-3 mb-4">
                <div>
                  <h4 className="font-serif text-sm font-bold text-[#2C3327] flex items-center space-x-1.5">
                    <span className="w-2.5 h-2.5 bg-green-600 rounded-full animate-ping shrink-0" />
                    <span className="w-2 h-2 bg-green-600 rounded-full shrink-0 -ml-4" />
                    <span>Staging Email Sandbox</span>
                  </h4>
                  <p className="text-[10px] text-gray-500 font-mono">Dev SMTP Interceptor</p>
                </div>
                {sentEmails.length > 0 && (
                  <button
                    onClick={clearSentEmails}
                    className="text-[10px] text-red-600 hover:text-red-800 font-bold uppercase tracking-wider border border-red-200 hover:border-red-400 bg-white px-2 py-1 rounded transition-all"
                  >
                    Clear Logs
                  </button>
                )}
              </div>

              <div className="flex-1 overflow-y-auto space-y-3 pr-1">
                {emailInboxLoading ? (
                  <div className="text-center py-8 text-xs text-gray-500 italic flex flex-col items-center justify-center space-y-2">
                    <RefreshCw className="w-5 h-5 animate-spin text-[#2C3327]" />
                    <span>Reading simulated mail server logs...</span>
                  </div>
                ) : sentEmails.length === 0 ? (
                  <div className="text-center py-10 bg-white border border-[#D1D1C7]/60 rounded-md p-4 flex flex-col items-center justify-center">
                    <Mail className="w-8 h-8 text-gray-300 mb-2" />
                    <p className="text-xs font-bold text-gray-700">Inbox is empty</p>
                    <p className="text-[10px] text-gray-400 mt-1 max-w-xs leading-relaxed">
                      Trigger a simulated SMTP event by requesting a password reset. Outgoing links can be clicked directly from here!
                    </p>
                  </div>
                ) : (
                  sentEmails.map((email) => {
                    // Extract the reset parameters for simple click simulation
                    const urlMatch = email.body.match(/\/\?resetToken=[a-zA-Z0-9]+&resetEmail=[^ \n]+/);
                    let clickAction: (() => void) | null = null;
                    if (urlMatch) {
                      const linkUrl = urlMatch[0];
                      const params = new URLSearchParams(linkUrl.replace('/?', ''));
                      const token = params.get('resetToken');
                      const emailAddr = params.get('resetEmail');
                      if (token && emailAddr) {
                        clickAction = () => {
                          setResetToken(token);
                          setResetEmail(decodeURIComponent(emailAddr));
                          setLoginMode('reset-password');
                          setAuthError('');
                          setAuthSuccess('');
                        };
                      }
                    }

                    return (
                      <div key={email.id} className="bg-white border border-[#D1D1C7] rounded p-3 text-xs shadow-sm hover:border-gray-400 transition-colors">
                        <div className="flex justify-between items-start mb-2 border-b border-gray-100 pb-1.5">
                          <span className="font-bold text-gray-800 font-mono truncate max-w-[150px]">To: {email.to}</span>
                          <span className="text-[9px] text-gray-400 font-mono shrink-0">
                            {new Date(email.sentAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', second: '2-digit' })}
                          </span>
                        </div>
                        <p className="font-semibold text-gray-900 mb-2">{email.subject}</p>
                        <p className="text-[10px] text-gray-600 font-mono whitespace-pre-wrap bg-gray-50 p-2 rounded leading-relaxed border border-gray-100">
                          {email.body}
                        </p>

                        {clickAction && (
                          <button
                            onClick={clickAction}
                            className="mt-2.5 w-full flex items-center justify-center space-x-1.5 py-2 px-3 bg-[#A6634B]/10 hover:bg-[#A6634B]/20 text-[#A6634B] text-xs font-bold rounded transition-colors border border-[#A6634B]/20"
                          >
                            <Lock className="w-3.5 h-3.5" />
                            <span>Simulation: Click here to follow Reset Link</span>
                          </button>
                        )}
                      </div>
                    );
                  })
                )}
              </div>
              <div className="text-[9px] text-gray-400 mt-3 text-center border-t border-gray-200 pt-2 leading-tight">
                Interceptors process all outgoing credentials instantly. Ideal for evaluation of flow links without external dependencies.
              </div>
            </div>
          )}
        </div>

        {/* Mobile QR Modal */}
        {isMobileQRModalOpen && (
          <div className="fixed inset-0 bg-black/60 backdrop-blur-sm flex items-center justify-center p-4 z-50">
            <div className="bg-white rounded-xl shadow-xl max-w-sm w-full p-6 text-center relative border border-[#D1D1C7]">
              <button
                onClick={() => setIsMobileQRModalOpen(false)}
                className="absolute top-4 right-4 text-gray-400 hover:text-gray-600 transition-colors"
              >
                <X className="w-5 h-5" />
              </button>
              
              <div className="mx-auto w-12 h-12 bg-[#2C3327]/10 rounded-full flex items-center justify-center mb-4 text-[#2C3327]">
                <QrCode className="w-6 h-6" />
              </div>
              
              <h3 className="font-serif text-xl font-bold text-[#2C3327] mb-2">Use on Mobile</h3>
              <p className="text-xs text-gray-500 mb-6">
                Scan this QR code with your phone's camera to open the application on your mobile device.
              </p>
              
              <div className="flex justify-center mb-6">
                <div className="p-4 bg-white border-2 border-gray-100 rounded-xl shadow-sm inline-block">
                  <QRCodeCanvas 
                    value={window.location.href} 
                    size={200}
                    level="H"
                    includeMargin={false}
                    fgColor="#2C3327"
                  />
                </div>
              </div>
              
              <p className="text-[10px] text-gray-400 font-mono">
                {window.location.host}
              </p>
            </div>
          </div>
        )}

      </div>
    );
  }

  // Header and layout with beautiful responsive design
  return (
    <div className="flex flex-col md:flex-row h-screen w-full overflow-hidden bg-[#FAF9F6]">
      <input
        type="file"
        ref={localRestoreInputRef}
        onChange={handleLocalRestoreUpload}
        className="hidden"
        accept=".json"
      />
      {/* Sidebar - Natural Tones Style */}
      <aside className="w-full md:w-64 bg-[#2C3327] text-white flex flex-col shrink-0 no-print z-20">
        <div className="p-4 md:p-6 border-b border-white/10 flex items-center justify-between md:block">
          <div>
            {settings.logo ? <img src={settings.logo} alt="Logo" className="h-8 object-contain mb-2" /> : <h1 className="font-serif text-lg md:text-2xl italic tracking-tight text-white flex items-center space-x-2">
              <span>Enset Asset Tracking</span>
            </h1>}
            <p className="text-[10px] uppercase tracking-widest opacity-60 mt-1 font-mono hidden md:block">
              Logging & Control Central
            </p>
          </div>
        </div>

        <nav className="flex-none md:flex-1 px-4 py-3 md:py-6 space-x-2 md:space-x-0 space-y-0 md:space-y-2 flex flex-row md:flex-col overflow-x-auto">
          <button
            onClick={() => setActiveTab('inventory')}
            className={`whitespace-nowrap flex-shrink-0 flex items-center space-x-3 px-3 py-2 md:p-3 rounded text-sm transition-colors ${
              activeTab === 'inventory' 
                ? 'bg-white/10 border-b-2 md:border-b-0 md:border-l-4 border-[#8B8B7A] font-semibold text-white' 
                : 'text-white/70 hover:bg-white/5 hover:text-white'
            }`}
          >
            <Activity className="w-4 h-4" />
            <span>Asset Inventory</span>
          </button>

          <button
            onClick={() => setActiveTab('notifications')}
            className={`whitespace-nowrap flex-shrink-0 flex items-center space-x-3 px-3 py-2 md:p-3 rounded text-sm transition-colors relative ${
              activeTab === 'notifications' 
                ? 'bg-white/10 border-b-2 md:border-b-0 md:border-l-4 border-[#8B8B7A] font-semibold text-white' 
                : 'text-white/70 hover:bg-white/5 hover:text-white'
            }`}
          >
            <Bell className="w-4 h-4" />
            <span>Alert system logs</span>
            {(stats.overdue > 0 || stats.calibrationPending > 0) && (
              <span className="md:absolute right-3 top-1/2 md:-translate-y-1/2 bg-[#A6634B] text-white text-[10px] font-bold px-1.5 py-0.5 rounded-full ml-2 md:ml-0">
                {stats.overdue + stats.calibrationPending}
              </span>
            )}
          </button>

          <button
            onClick={() => setActiveTab('reports')}
            className={`whitespace-nowrap flex-shrink-0 flex items-center space-x-3 px-3 py-2 md:p-3 rounded text-sm transition-colors relative ${
              activeTab === 'reports' 
                ? 'bg-white/10 border-b-2 md:border-b-0 md:border-l-4 border-[#8B8B7A] font-semibold text-white' 
                : 'text-white/70 hover:bg-white/5 hover:text-white'
            }`}
          >
            <Sparkles className="w-4 h-4 text-amber-300" />
            <span>AI Service Reports</span>
          </button>

          <button
            onClick={() => {
              if (currentUser.role === 'Admin') {
                setActiveTab('users');
              } else {
                alert("Access Restricted: Only administrators can access the system users directory.");
              }
            }}
            className={`whitespace-nowrap flex-shrink-0 flex items-center space-x-3 px-3 py-2 md:p-3 rounded text-sm transition-colors ${
              currentUser.role !== 'Admin' ? 'opacity-45 cursor-not-allowed' : ''
            } ${
              activeTab === 'users' 
                ? 'bg-white/10 border-b-2 md:border-b-0 md:border-l-4 border-[#8B8B7A] font-semibold text-white' 
                : 'text-white/70 hover:bg-white/5 hover:text-white'
            }`}
          >
            <User className="w-4 h-4" />
            <span>User Management</span>
            {currentUser.role !== 'Admin' && <Lock className="w-3.5 h-3.5 ml-2 md:ml-auto text-white/50" />}
          </button>
        </nav>

        {/* Current profile block */}
        <div className="hidden md:block p-6 bg-black/25 border-t border-white/10">
          <div className="flex items-center space-x-3 mb-4">
            <div className="w-9 h-9 rounded-full bg-[#8B8B7A] flex items-center justify-center text-xs font-bold text-white uppercase shadow-inner">
              {currentUser.name.slice(0, 2)}
            </div>
            <div className="min-w-0 flex-1">
              <p className="text-xs font-semibold text-white truncate">{currentUser.name}</p>
              <p className="text-[10px] text-white/60 truncate font-mono uppercase">{currentUser.role} Account</p>
            </div>
          </div>

          <div className="space-y-2">
            {stats.overdue > 0 && (
              <div className="text-[10px] bg-[#A6634B]/20 text-[#FFC4B0] p-2 rounded border border-[#A6634B]/30 flex items-center space-x-2">
                <span className="w-2 h-2 rounded-full bg-[#A6634B] animate-pulse"></span>
                <span>{stats.overdue} OVERDUE ASSETS</span>
              </div>
            )}

            <button
              onClick={handleLogout}
              className="w-full flex items-center justify-center space-x-2 p-2 bg-white/5 hover:bg-white/15 text-white/90 hover:text-white text-xs font-semibold rounded border border-white/10 transition-colors"
            >
              <LogOut className="w-3.5 h-3.5" />
              <span>Log Out System</span>
            </button>
          </div>
        </div>
      </aside>

      {/* Main Container */}
      <main className="flex-1 flex flex-col overflow-hidden w-full relative">
        {/* Mobile Header / Logout */}
        <div className="md:hidden flex items-center justify-between px-4 py-2 bg-[#2C3327] border-t border-white/10 text-white">
          <div className="flex items-center space-x-2">
            <div className="w-6 h-6 rounded-full bg-[#8B8B7A] flex items-center justify-center text-[10px] font-bold text-white uppercase shadow-inner">
              {currentUser.name.slice(0, 2)}
            </div>
            <p className="text-xs font-semibold text-white truncate">{currentUser.name}</p>
          </div>
          <button onClick={handleLogout} className="p-1 text-white/70 hover:text-white">
            <LogOut className="w-4 h-4" />
          </button>
        </div>

        {/* Header toolbar */}
        <header className="h-auto md:h-20 bg-white border-b border-[#D1D1C7] flex flex-col md:flex-row items-center justify-between p-4 md:px-8 gap-4 shrink-0 no-print">
          <div className="flex-1 w-full md:max-w-lg">
            <div className="relative">
              <Search className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" />
              <input
                type="text"
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                placeholder="Search database by Asset ID, description, serial, technician..."
                className="w-full pl-10 pr-4 py-2 bg-[#FAF9F6] border border-[#D1D1C7] rounded-full text-sm focus:outline-none focus:ring-1 focus:ring-[#5A5A40]"
              />
            </div>
          </div>

          <div className="flex items-center justify-between w-full md:w-auto md:space-x-6">
            <button
              onClick={() => openFormModal(null)}
              className="bg-[#5A5A40] hover:bg-[#2C3327] text-white px-4 md:px-5 py-2 rounded-full text-sm font-semibold flex items-center space-x-2 shadow-sm transition-colors"
            >
              <Plus className="w-4 h-4" />
              <span>New Asset Log</span>
            </button>

            <div className="relative group cursor-pointer hidden md:block" onClick={() => setActiveTab('notifications')}>
              <div className="p-2 bg-[#FAF9F6] rounded-full border border-[#D1D1C7] text-gray-700 hover:bg-[#D1D1C7]/30 transition-colors">
                <Bell className="w-4.5 h-4.5 text-[#2C3327]" />
              </div>
              {stats.overdue + stats.calibrationPending > 0 && (
                <span className="absolute -top-1 -right-1 w-5 h-5 bg-[#A6634B] text-[10px] text-white flex items-center justify-center rounded-full font-bold shadow animate-pulse">
                  {stats.overdue + stats.calibrationPending}
                </span>
              )}
            </div>
          </div>
        </header>

        {/* Content Section */}
        <section className="flex-1 overflow-y-auto p-4 md:p-8 no-print pb-20 md:pb-8">
          
          {/* INVENTORY TAB */}
          {activeTab === 'inventory' && (
            <div className="space-y-6 md:space-y-8">
              {/* Analytics Summary Row */}
              <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 md:gap-5">
                <div className="bg-white p-5 rounded-lg border border-[#D1D1C7] flex items-center space-x-4 shadow-sm">
                  <div className="p-3 bg-[#2C3327]/10 text-[#2C3327] rounded-full">
                    <FileText className="w-6 h-6" />
                  </div>
                  <div>
                    <p className="text-xs font-semibold uppercase tracking-wider text-gray-500">Total Assets Registered</p>
                    <p className="font-serif text-2xl font-bold text-[#2C3327]">{stats.total}</p>
                  </div>
                </div>

                <div className="bg-white p-5 rounded-lg border border-[#D1D1C7] flex items-center space-x-4 shadow-sm">
                  <div className="p-3 bg-green-100 text-green-700 rounded-full">
                    <CheckCircle className="w-6 h-6" />
                  </div>
                  <div>
                    <p className="text-xs font-semibold uppercase tracking-wider text-gray-500">Available Stocks</p>
                    <p className="font-serif text-2xl font-bold text-green-700">{stats.available}</p>
                  </div>
                </div>

                <div className="bg-white p-5 rounded-lg border border-[#D1D1C7] flex items-center space-x-4 shadow-sm">
                  <div className="p-3 bg-blue-100 text-blue-700 rounded-full">
                    <Activity className="w-6 h-6" />
                  </div>
                  <div>
                    <p className="text-xs font-semibold uppercase tracking-wider text-gray-500">Currently Checked Out</p>
                    <p className="font-serif text-2xl font-bold text-blue-700">{stats.checkedOut}</p>
                  </div>
                </div>

                <div className="bg-white p-5 rounded-lg border border-[#D1D1C7] flex items-center space-x-4 shadow-sm relative overflow-hidden">
                  <div className={`p-3 rounded-full ${stats.overdue > 0 ? 'bg-[#A6634B]/10 text-[#A6634B]' : 'bg-gray-100 text-gray-500'}`}>
                    <AlertCircle className="w-6 h-6" />
                  </div>
                  <div>
                    <p className="text-xs font-semibold uppercase tracking-wider text-gray-500">Overdue Returns</p>
                    <p className={`font-serif text-2xl font-bold ${stats.overdue > 0 ? 'text-[#A6634B]' : 'text-gray-500'}`}>
                      {stats.overdue}
                    </p>
                  </div>
                  {stats.overdue > 0 && <span className="absolute top-0 right-0 w-2 h-full bg-[#A6634B]"></span>}
                </div>
              </div>

              {/* Toolbar & Filters */}
              <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4 bg-white p-4 rounded-lg border border-[#D1D1C7] shadow-sm">
                <div className="flex items-center space-x-2">
                  <span className="text-xs font-mono bg-[#FAF9F6] border border-[#D1D1C7] text-gray-600 px-2.5 py-1 rounded-md shadow-sm">
                    {filteredAssets.length} assets listed
                  </span>
                </div>

                <div className="flex flex-wrap items-center gap-3">
                  <div className="flex flex-col md:flex-row md:items-center space-y-1 md:space-y-0 md:space-x-2 w-full md:w-auto">
                    <span className="text-[10px] md:text-xs font-bold uppercase tracking-wider text-gray-500">Category:</span>
                    <select
                      value={selectedCategory}
                      onChange={(e) => setSelectedCategory(e.target.value)}
                      className="text-xs bg-[#FAF9F6] border border-[#D1D1C7] px-2.5 py-1.5 rounded outline-none text-[#2D2D2A] w-full md:w-auto"
                    >
                      <option value="All">All Categories</option>
                      {categories.map(cat => (
                        <option key={cat} value={cat}>{cat}</option>
                      ))}
                    </select>
                  </div>

                  <div className="flex flex-col md:flex-row md:items-center space-y-1 md:space-y-0 md:space-x-2 w-full md:w-auto">
                    <span className="text-[10px] md:text-xs font-bold uppercase tracking-wider text-gray-500">Status:</span>
                    <select
                      value={selectedStatus}
                      onChange={(e) => setSelectedStatus(e.target.value)}
                      className="text-xs bg-[#FAF9F6] border border-[#D1D1C7] px-2.5 py-1.5 rounded outline-none text-[#2D2D2A] w-full md:w-auto"
                    >
                      <option value="All">All Statuses</option>
                      {STATUSES.map(stat => (
                        <option key={stat} value={stat}>{stat}</option>
                      ))}
                    </select>
                  </div>

                  <div className="flex flex-col md:flex-row md:items-center space-y-1 md:space-y-0 md:space-x-2 w-full md:w-auto">
                    <span className="text-[10px] md:text-xs font-bold uppercase tracking-wider text-gray-500">Location:</span>
                    <select
                      value={selectedLocation}
                      onChange={(e) => setSelectedLocation(e.target.value)}
                      className="text-xs bg-[#FAF9F6] border border-[#D1D1C7] px-2.5 py-1.5 rounded outline-none text-[#2D2D2A] w-full md:w-auto"
                    >
                      <option value="All">All Locations</option>
                      {uniqueLocations.map(loc => (
                        <option key={loc} value={loc}>{loc}</option>
                      ))}
                    </select>
                  </div>

                  <div className="flex items-center space-x-2 mt-2 md:mt-0 w-full md:w-auto grid grid-cols-2 md:flex">
                    <button
                      onClick={() => setIsReportOpen(true)}
                      className="text-[10px] md:text-xs font-semibold border-2 border-[#2C3327] text-[#2C3327] hover:bg-[#2C3327] hover:text-white px-2 md:px-4 py-1.5 rounded transition-colors flex items-center justify-center space-x-1 md:space-x-2 col-span-1"
                    >
                      <Download className="w-3.5 h-3.5 shrink-0" />
                      <span className="truncate">Report</span>
                    </button>

                    <button
                      onClick={() => exportToSheets(filteredAssets)}
                      disabled={sheetsLoading}
                      className="text-[10px] md:text-xs font-semibold bg-[#2C3327] text-white hover:bg-[#5A5A40] px-2 md:px-4 py-1.5 rounded transition-colors flex items-center justify-center space-x-1 md:space-x-2 disabled:opacity-50 border-2 border-[#2C3327] hover:border-[#5A5A40] col-span-1"
                    >
                      <FileSpreadsheet className="w-3.5 h-3.5 shrink-0" />
                      <span className="truncate">{sheetsLoading ? 'Wait...' : 'Sheets'}</span>
                    </button>
                  </div>
                </div>
              </div>

              {/* Database Inventory Table */}
              <div className="bg-white rounded-xl border border-[#D1D1C7] overflow-hidden shadow-sm">
                <div className="overflow-x-auto">
                  <table className="w-full text-left border-collapse">
                    <thead className="bg-[#FAF9F6] text-[11px] uppercase tracking-wider text-[#2C3327]/80 font-bold border-b border-[#D1D1C7]">
                      <tr className="h-12">
                        <th className="pl-6 w-44">Unique ID</th>
                        <th className="w-24">QTY</th>
                        <th className="w-64">Equipment Description</th>
                        <th className="w-40">Category</th>
                        <th className="w-36">Status</th>
                        <th className="w-48">Location / Technician</th>
                        <th className="w-36">Calibration Due</th>
                        <th className="w-36">Last Inspection</th>
                        <th className="pr-6 text-right w-36">Management</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-[#D1D1C7] text-sm">
                      {filteredAssets.length === 0 ? (
                        <tr>
                          <td colSpan={9} className="py-12 text-center text-gray-500">
                            <p className="font-medium text-base">No matching asset records found</p>
                            <p className="text-xs mt-1">Try resetting the status/category filters or adjusting the search term.</p>
                          </td>
                        </tr>
                      ) : (
                        filteredAssets.map(asset => {
                          const isOverdue = asset.status === 'Checked Out' && asset.expectedReturnDate && new Date(asset.expectedReturnDate) < new Date();
                          
                          // Check calibration limits (within 30 days)
                          let isCalWarning = false;
                          if (asset.calibrationDueDate) {
                            const diff = new Date(asset.calibrationDueDate).getTime() - new Date().getTime();
                            const days = Math.ceil(diff / (1000 * 60 * 60 * 24));
                            isCalWarning = days <= 30;
                          }

                          return (
                            <tr key={asset.id} className={`h-16 hover:bg-[#FAF9F6]/50 transition-colors ${isOverdue ? 'bg-red-50/40 hover:bg-red-50/60' : ''}`}>
                              <td className="pl-6 py-3">
                                <div className="flex items-center space-x-3">
                                  {asset.imagePath ? (
                                    <img 
                                      src={asset.imagePath} 
                                      alt={asset.description} 
                                      className="w-10 h-10 rounded-lg border border-[#D1D1C7] object-cover bg-white shadow-sm hover:scale-105 transition-transform"
                                      referrerPolicy="no-referrer"
                                    />
                                  ) : (
                                    <div className="w-10 h-10 rounded-lg border border-[#D1D1C7] bg-[#FAF9F6] flex items-center justify-center text-gray-400 text-xs shadow-inner" title="No Image">
                                      <Image className="w-4 h-4 text-gray-400" />
                                    </div>
                                  )}
                                  <button
                                    onClick={() => openFormModal(asset)}
                                    className="p-1.5 bg-gray-50 border border-[#D1D1C7] rounded text-gray-700 hover:bg-[#FAF9F6] transition-colors shrink-0"
                                    title="View/Edit details & comment"
                                  >
                                    <Edit3 className="w-3.5 h-3.5" />
                                  </button>
                                  <span className="font-mono text-xs font-semibold text-[#2D2D2A] whitespace-nowrap">
                                    {asset.assetId}
                                  </span>
                                </div>
                              </td>
                              <td>
                                <span className="font-mono text-xs font-bold text-[#2C3327]">
                                  {asset.qty !== undefined ? asset.qty : 1} <span className="text-[10px] text-gray-500 font-semibold">{asset.qtyUnit || 'Unit'}</span>
                                </span>
                              </td>
                              <td>
                                <div className="font-medium text-gray-900">{asset.description}</div>
                                <div className="text-[11px] text-gray-500 font-mono">
                                  S/N: {asset.serialNumber || 'N/A'} {asset.serviceOrder ? `• SO: ${asset.serviceOrder}` : ''}
                                </div>
                              </td>
                              <td className="text-xs text-gray-600">
                                {asset.category}
                              </td>
                              <td>
                                <span className={`status-chip px-2.5 py-1 rounded-full text-[10px] font-semibold uppercase tracking-wider inline-block ${
                                  asset.status === 'Available' ? 'bg-green-100 text-green-800' :
                                  asset.status === 'Checked Out' ? (isOverdue ? 'bg-red-100 text-red-800' : 'bg-blue-100 text-blue-800') :
                                  asset.status === 'In Maintenance' ? 'bg-yellow-100 text-yellow-800' :
                                  asset.status === 'Calibration Pending' ? 'bg-orange-100 text-orange-800' :
                                  asset.status === 'Inspection Pending' ? 'bg-purple-100 text-purple-800 border border-purple-200' :
                                  'bg-gray-100 text-gray-800'
                                }`}>
                                  {isOverdue ? 'Overdue Return' : asset.status}
                                </span>
                              </td>
                              <td>
                                <div className="flex items-center text-xs space-x-1 text-gray-700">
                                  <MapPin className="w-3.5 h-3.5 text-gray-400 shrink-0" />
                                  <span className="truncate max-w-[140px]">{asset.location || 'Warehouse Center'}</span>
                                </div>
                                {asset.technician && (
                                  <div className="flex items-center text-[11px] text-gray-500 mt-0.5">
                                    <User className="w-3 h-3 text-gray-400 mr-1 shrink-0" />
                                    <span className="truncate max-w-[140px]">{asset.technician}</span>
                                  </div>
                                )}
                              </td>
                              <td>
                                {asset.calibrationDueDate ? (
                                  <div className="flex items-center space-x-1.5">
                                    <span className={`text-xs font-mono font-medium ${isCalWarning ? 'text-[#A6634B] font-bold' : 'text-gray-600'}`}>
                                      {asset.calibrationDueDate}
                                    </span>
                                    {isCalWarning && (
                                      <span className="w-1.5 h-1.5 rounded-full bg-[#A6634B]" title="Calibration due within 30 days"></span>
                                    )}
                                  </div>
                                ) : (
                                  <span className="text-xs text-gray-400 italic">Not Required</span>
                                )}
                              </td>
                              <td>
                                {asset.lastInspectionDate ? (
                                  <span className="text-xs font-mono font-medium text-gray-600">
                                    {asset.lastInspectionDate}
                                  </span>
                                ) : (
                                  <span className="text-xs text-gray-400 italic">None</span>
                                )}
                              </td>
                              <td className="pr-6 text-right space-x-2">
                                <button
                                  onClick={() => handleDeleteAsset(asset.id, asset.assetId)}
                                  disabled={currentUser.role !== 'Admin'}
                                  className={`p-1.5 rounded transition-colors ${
                                    currentUser.role === 'Admin' 
                                      ? 'bg-red-50 border border-red-200 text-red-600 hover:bg-red-100' 
                                      : 'bg-gray-100 border border-gray-200 text-gray-300 cursor-not-allowed'
                                  }`}
                                  title={currentUser.role === 'Admin' ? 'Delete asset log' : 'Admins only can delete assets'}
                                >
                                  <Trash2 className="w-4 h-4" />
                                </button>
                              </td>
                            </tr>
                          );
                        })
                      )}
                    </tbody>
                  </table>
                </div>
              </div>
            </div>
          )}

          {/* ALERTS SYSTEM LOG TAB */}
          {activeTab === 'notifications' && (
            <div className="space-y-6 max-w-4xl mx-auto">
              <div className="bg-white p-6 rounded-xl border border-[#D1D1C7] shadow-sm">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between border-b border-[#D1D1C7] pb-4 mb-4 gap-4">
                  <div>
                    <h2 className="font-serif text-2xl text-[#2C3327] font-semibold">Automated Email Notification System</h2>
                    <p className="text-xs text-gray-500 mt-1">
                      Scans database records for overdue check-outs and calibration due dates within 30 days. Logs email outputs here.
                    </p>
                  </div>
                  <button
                    onClick={handleTriggerAlerts}
                    disabled={triggeringAlerts}
                    className="bg-[#2C3327] hover:bg-[#5A5A40] text-white px-5 py-2.5 rounded text-sm font-semibold flex items-center space-x-2 disabled:opacity-50 shrink-0 transition-colors"
                  >
                    <RefreshCw className={`w-4 h-4 ${triggeringAlerts ? 'animate-spin' : ''}`} />
                    <span>{triggeringAlerts ? 'Scanning Database...' : 'Trigger Scan & Alert'}</span>
                  </button>
                </div>

                {alertSuccessMsg && (
                  <div className="mb-4 bg-green-50 border-l-4 border-green-700 p-4 rounded text-sm text-green-800">
                    <p className="font-semibold">{alertSuccessMsg}</p>
                    <p className="text-xs text-green-600 mt-1">If notifications are due, email output copies have been successfully appended below.</p>
                  </div>
                )}

                <div className="grid grid-cols-2 gap-4 mb-6">
                  <div className="bg-[#FAF9F6] p-4 rounded border border-[#D1D1C7] text-xs">
                    <span className="font-bold uppercase tracking-wider text-gray-500 block mb-1">Overdue Rule Engine</span>
                    <span className="text-gray-700">Any asset under "Checked Out" status whose "Expected Return Date" has passed triggers a direct notification to the assigned technician's email.</span>
                  </div>
                  <div className="bg-[#FAF9F6] p-4 rounded border border-[#D1D1C7] text-xs">
                    <span className="font-bold uppercase tracking-wider text-gray-500 block mb-1">Calibration Alert Engine</span>
                    <span className="text-gray-700">Instruments whose calibration due date falls within 30 days trigger warnings to the equipment officer in charge of laboratory validation.</span>
                  </div>
                </div>

                <h4 className="font-serif text-lg text-[#2C3327] mb-3 font-semibold">Outgoing Mail Dispatch Logs</h4>
                
                <div className="space-y-4">
                  {notifications.length === 0 ? (
                    <div className="p-8 text-center bg-[#FAF9F6] rounded border border-dashed border-[#D1D1C7] text-gray-500">
                      No notifications have been generated or dispatched.
                    </div>
                  ) : (
                    [...notifications].reverse().map(notif => (
                      <div key={notif.id} className="border border-[#D1D1C7] rounded-lg overflow-hidden shadow-sm bg-[#FAF9F6]/40 hover:bg-[#FAF9F6]/80 transition-colors">
                        <div className="bg-white p-3 border-b border-[#D1D1C7] flex items-center justify-between text-xs">
                          <div className="flex items-center space-x-2">
                            <span className={`px-2 py-0.5 rounded text-[9px] font-bold uppercase tracking-widest ${
                              notif.type === 'Overdue' ? 'bg-[#A6634B]/10 text-[#A6634B]' : 'bg-orange-100 text-orange-800'
                            }`}>
                              {notif.type} Alert
                            </span>
                            <span className="text-gray-400 font-mono">{notif.id}</span>
                          </div>
                          <span className="text-gray-500 font-mono">{new Date(notif.sentAt).toLocaleString()}</span>
                        </div>
                        <div className="p-4 space-y-2 text-xs">
                          <div>
                            <span className="font-bold text-[#2C3327] mr-1">To:</span> 
                            <span className="font-mono text-gray-600 bg-white px-1 py-0.5 border border-gray-200 rounded">{notif.recipientEmail}</span>
                          </div>
                          <div>
                            <span className="font-bold text-[#2C3327] mr-1">Subject:</span> 
                            <span className="text-[#2C3327] font-semibold">{notif.subject}</span>
                          </div>
                          <div className="bg-white p-3 rounded border border-[#D1D1C7] text-gray-700 font-mono whitespace-pre-wrap leading-relaxed text-[11px]">
                            {notif.body}
                          </div>
                        </div>
                      </div>
                    ))
                  )}
                </div>
              </div>
            </div>
          )}

          {/* USER MANAGEMENT TAB (Admin only) */}
          {activeTab === 'users' && currentUser.role === 'Admin' && (
            <div className="space-y-8 max-w-4xl mx-auto">
              <div className="bg-white p-6 rounded-xl border border-[#D1D1C7] shadow-sm">
                <div className="border-b border-[#D1D1C7] pb-4 mb-6">
                  <h2 className="font-serif text-xl sm:text-2xl text-[#2C3327] font-semibold">
                    System Control & User Profiles
                  </h2>
                  <p className="text-xs text-gray-500 mt-1">
                    Manage system logo branding and authorized database server user roles and access control lists.
                  </p>
                </div>

                <div className="mb-6 p-4 bg-gray-50 border border-gray-200 rounded-lg">
                  <h3 className="font-serif text-sm font-semibold text-[#2C3327] mb-2">System Logo</h3>
                  <p className="text-xs text-gray-500 mb-4">Upload a custom logo to replace the default text across the dashboard, login, and print reports.</p>
                  <div className="flex items-center space-x-4">
                    {settings.logo && (
                      <img src={settings.logo} alt="System Logo" className="h-10 object-contain" />
                    )}
                    <input type="file" accept="image/*" className="hidden" ref={logoInputRef} onChange={handleLogoUpload} />
                    <button onClick={() => logoInputRef.current?.click()} disabled={logoUploading} className="bg-white border border-gray-300 px-3 py-1.5 text-xs rounded text-gray-700 hover:bg-gray-100 flex items-center">
                      <Upload className="w-3.5 h-3.5 mr-1" />
                      {logoUploading ? "Uploading..." : "Upload New Logo"}
                    </button>
                  </div>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
                  {/* Register User Form */}
                  <div className="md:col-span-1 border-r border-[#D1D1C7] pr-6">
                    <h3 className="font-serif text-base font-semibold text-[#2C3327] mb-4">Register Multiple Users</h3>
                    
                    {userActionError && (
                      <div className="mb-3 bg-red-50 p-2 border-l-4 border-[#A6634B] text-xs text-red-800 rounded">
                        {userActionError}
                      </div>
                    )}
                    {userActionSuccess && (
                      <div className="mb-3 bg-green-50 p-2 border-l-4 border-green-700 text-xs text-green-800 rounded">
                        {userActionSuccess}
                      </div>
                    )}

                    <form onSubmit={handleCreateUser} className="space-y-4">
                      <div>
                        <label className="block text-[11px] font-bold uppercase tracking-wider text-gray-500">Technician Full Name</label>
                        <input
                          type="text"
                          required
                          value={newUserName}
                          onChange={(e) => setNewUserName(e.target.value)}
                          className="mt-1 block w-full px-2 py-1.5 bg-[#FAF9F6] border border-[#D1D1C7] rounded text-xs text-[#2D2D2A]"
                          placeholder="e.g. John Doe"
                        />
                      </div>

                      <div>
                        <label className="block text-[11px] font-bold uppercase tracking-wider text-gray-500">Corporate Email</label>
                        <input
                          type="email"
                          required
                          value={newUserEmail}
                          onChange={(e) => setNewUserEmail(e.target.value)}
                          className="mt-1 block w-full px-2 py-1.5 bg-[#FAF9F6] border border-[#D1D1C7] rounded text-xs text-[#2D2D2A]"
                          placeholder="jdoe@ensetcorp.my"
                        />
                      </div>

                      <div>
                        <label className="block text-[11px] font-bold uppercase tracking-wider text-gray-500">Initial Password</label>
                        <div className="relative mt-1">
                          <input
                            type={showNewUserPassword ? "text" : "password"}
                            required
                            value={newUserPassword}
                            onChange={(e) => setNewUserPassword(e.target.value)}
                            className="block w-full pl-2 pr-8 py-1.5 bg-[#FAF9F6] border border-[#D1D1C7] rounded text-xs text-[#2D2D2A]"
                            placeholder="••••••••"
                          />
                          <button
                            type="button"
                            onClick={() => setShowNewUserPassword(!showNewUserPassword)}
                            className="absolute inset-y-0 right-0 pr-2.5 flex items-center text-gray-500 hover:text-gray-700 focus:outline-none"
                            title={showNewUserPassword ? "Hide password" : "Show password"}
                          >
                            {showNewUserPassword ? (
                              <EyeOff className="w-3.5 h-3.5" />
                            ) : (
                              <Eye className="w-3.5 h-3.5" />
                            )}
                          </button>
                        </div>
                      </div>

                      <div>
                        <label className="block text-[11px] font-bold uppercase tracking-wider text-gray-500">Assigned Database Role</label>
                        <select
                          value={newUserRole}
                          onChange={(e) => setNewUserRole(e.target.value as 'Admin' | 'User')}
                          className="mt-1 block w-full px-2 py-1.5 bg-[#FAF9F6] border border-[#D1D1C7] rounded text-xs text-[#2D2D2A]"
                        >
                          <option value="User">User (Edit, Change, Comment only)</option>
                          <option value="Admin">Admin (Full Rights + Deletions)</option>
                        </select>
                      </div>

                      <button
                        type="submit"
                        className="w-full py-2 bg-[#2C3327] hover:bg-[#5A5A40] text-white rounded text-xs font-semibold transition-colors"
                      >
                        Register Database Access
                      </button>
                    </form>
                  </div>

                  {/* Users List Table */}
                  <div className="md:col-span-2">
                    <h3 className="font-serif text-base font-semibold text-[#2C3327] mb-4">Authorized Server Users</h3>
                    <div className="border border-[#D1D1C7] rounded-lg overflow-hidden">
                      <table className="w-full text-left text-xs">
                        <thead className="bg-[#FAF9F6] border-b border-[#D1D1C7] font-bold uppercase text-gray-500">
                          <tr className="h-10">
                            <th className="pl-4">Name</th>
                            <th>Email Address</th>
                            <th>Database Role</th>
                            <th>Password Action</th>
                            <th className="pr-4 text-right">Delete Account</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-[#D1D1C7] bg-white">
                          {users.map(u => (
                            <tr key={u.email} className="h-12 hover:bg-[#FAF9F6]/50">
                              <td className="pl-4 font-semibold text-[#2C3327]">
                                {u.name}
                              </td>
                              <td className="font-mono text-gray-600">
                                {u.email}
                              </td>
                              <td>
                                <span className={`px-2 py-0.5 rounded text-[9px] font-bold uppercase ${
                                  u.role === 'Admin' ? 'bg-[#A6634B]/10 text-[#A6634B]' : 'bg-gray-100 text-gray-600'
                                }`}>
                                  {u.role}
                                </span>
                              </td>
                              <td>
                                <div className="flex items-center space-x-2 py-1">
                                  <div className="relative">
                                    <input
                                      type={showEditingPasswords[u.email] ? "text" : "password"}
                                      placeholder="New password"
                                      value={editingPasswords[u.email] || ''}
                                      onChange={(e) => setEditingPasswords(prev => ({ ...prev, [u.email]: e.target.value }))}
                                      className="pl-2 pr-7 py-1 bg-[#FAF9F6] border border-[#D1D1C7] rounded text-xs w-28 font-mono focus:outline-none focus:ring-1 focus:ring-[#2C3327]"
                                    />
                                    <button
                                      type="button"
                                      onClick={() => setShowEditingPasswords(prev => ({ ...prev, [u.email]: !prev[u.email] }))}
                                      className="absolute inset-y-0 right-0 pr-1.5 flex items-center text-gray-500 hover:text-gray-700 focus:outline-none"
                                      title={showEditingPasswords[u.email] ? "Hide password" : "Show password"}
                                    >
                                      {showEditingPasswords[u.email] ? (
                                        <EyeOff className="w-3.5 h-3.5" />
                                      ) : (
                                        <Eye className="w-3.5 h-3.5" />
                                      )}
                                    </button>
                                  </div>
                                  <button
                                    onClick={() => handleUpdatePassword(u.email, editingPasswords[u.email])}
                                    disabled={!editingPasswords[u.email]}
                                    className="px-2 py-1 bg-[#2C3327] hover:bg-[#5A5A40] text-white text-[10px] font-bold uppercase tracking-wider rounded disabled:opacity-50 transition-colors"
                                  >
                                    Save
                                  </button>
                                </div>
                              </td>
                              <td className="pr-4 text-right">
                                <button
                                  onClick={() => handleDeleteUser(u.email)}
                                  disabled={u.email.toLowerCase() === currentUser.email.toLowerCase()}
                                  className="text-red-600 hover:text-red-800 disabled:opacity-30"
                                  title="Remove account authorization"
                                >
                                  <Trash2 className="w-4 h-4 inline" />
                                </button>
                              </td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  </div>
                </div>
              </div>

              {/* DATABASE BACKUP & RESTORATION SECTION */}
              <div className="bg-white p-6 rounded-xl border border-[#D1D1C7] shadow-sm">
                <div className="border-b border-[#D1D1C7] pb-4 mb-6">
                  <h2 className="font-serif text-xl sm:text-2xl text-[#2C3327] font-semibold">
                    Database Backup & Restoration
                  </h2>
                  <p className="text-xs text-gray-500 mt-1">
                    Export local or remote snapshots of your assets database, or restore prior configurations securely.
                  </p>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                        {/* Google Drive Cloud Backups */}
                  <div className="p-5 bg-[#FAF9F6] border border-[#D1D1C7] rounded-lg flex flex-col justify-between">
                    <div>
                      <div className="flex items-center space-x-2 mb-2">
                        <Cloud className="w-5 h-5 text-[#2C3327]" />
                        <h4 className="font-serif text-sm font-bold text-[#2C3327]">Google Drive Cloud Backups</h4>
                      </div>
                      <p className="text-xs text-gray-500 mb-4 leading-relaxed">
                        Export database snapshots to your connected Google Drive account, search or check for existing cloud backups, or restore your configuration from the cloud. Up to 10 automated or manual backups are retained; older files are rotated out.
                      </p>
                      {driveBackupsCount !== null && (
                        <div className="mb-2 flex items-center justify-between">
                          <span className="text-xs font-mono font-medium text-gray-700 bg-white px-2.5 py-1 rounded border border-[#D1D1C7] inline-block shadow-sm">
                            {driveBackupsCount} Backup(s) Found in Drive (Max 10)
                          </span>
                        </div>
                      )}

                      {driveBackupsLoading ? (
                        <div className="my-3 text-center py-4 bg-white border border-dashed border-[#D1D1C7] rounded text-xs text-gray-500">
                          Fetching backup snapshots...
                        </div>
                      ) : driveBackups.length > 0 ? (
                        <div className="mt-2 mb-4 border border-[#D1D1C7] rounded bg-white overflow-hidden shadow-inner">
                          <div className="bg-[#FAF9F6] px-3 py-1.5 border-b border-[#D1D1C7] text-[10px] font-bold text-[#2C3327] flex justify-between uppercase tracking-wider">
                            <span>Backup snapshot (Date &amp; Time)</span>
                            <span>Actions</span>
                          </div>
                          <div className="max-h-48 overflow-y-auto divide-y divide-[#D1D1C7]/60">
                            {driveBackups.map((file) => {
                              const createdDate = new Date(file.createdTime);
                              const formattedDate = createdDate.toLocaleString(undefined, {
                                month: 'short',
                                day: 'numeric',
                                year: 'numeric',
                                hour: '2-digit',
                                minute: '2-digit'
                              });
                              return (
                                <div key={file.id} className="px-3 py-2 hover:bg-gray-50 flex justify-between items-center text-xs">
                                  <div className="truncate pr-2">
                                    <span className="font-mono text-[10px] block text-gray-800 truncate" title={file.name}>
                                      {file.name}
                                    </span>
                                    <span className="text-[9px] text-gray-500 block">
                                      Saved: {formattedDate}
                                    </span>
                                  </div>
                                  <div className="flex items-center space-x-1 shrink-0">
                                    <button
                                      onClick={() => restoreSpecificDriveBackup(file.id, file.name)}
                                      disabled={restoreLoading}
                                      className="text-[9px] font-bold uppercase bg-[#2C3327] hover:bg-[#5A5A40] text-white px-2 py-1 rounded transition-colors disabled:opacity-50"
                                      title="Restore database using this backup snapshot"
                                    >
                                      Restore
                                    </button>
                                    <button
                                      onClick={() => deleteSpecificDriveBackup(file.id, file.name)}
                                      className="p-1 text-red-600 hover:bg-red-50 hover:text-red-800 rounded transition-colors"
                                      title="Permanently delete from Google Drive"
                                    >
                                      <Trash2 className="w-3.5 h-3.5" />
                                    </button>
                                  </div>
                                </div>
                              );
                            })}
                          </div>
                        </div>
                      ) : driveBackupsCount !== null ? (
                        <div className="my-3 p-4 bg-white border border-[#D1D1C7] rounded text-center text-xs text-gray-400">
                          No database backups found. Click "Check Backups" to refresh the list.
                        </div>
                      ) : null}
                    </div>
                    <div className="flex flex-wrap gap-2 pt-4 border-t border-[#D1D1C7]/40">
                      <button
                        onClick={fetchDriveBackupsList}
                        className="text-xs font-semibold bg-white text-gray-700 hover:bg-gray-100 border border-gray-300 px-3 py-2 rounded transition-colors flex items-center space-x-1"
                        title="Check or list backups in Google Drive"
                      >
                        <span>Check Backups</span>
                      </button>
                      <button
                        onClick={backupToDrive}
                        disabled={driveLoading}
                        className="flex items-center justify-center space-x-1.5 bg-[#2C3327] hover:bg-[#5A5A40] text-white px-3 py-2 rounded text-xs font-semibold shadow-sm transition-colors disabled:opacity-50"
                        title="Export DB to Google Drive"
                      >
                        <CloudUpload className="w-3.5 h-3.5" />
                        <span>Export Drive</span>
                      </button>
                    </div>
                  </div>

                  {/* Local Computer Backups */}
                  <div className="p-5 bg-[#FAF9F6] border border-[#D1D1C7] rounded-lg flex flex-col justify-between">
                    <div>
                      <div className="flex items-center space-x-2 mb-2">
                        <HardDrive className="w-5 h-5 text-[#2C3327]" />
                        <h4 className="font-serif text-sm font-bold text-[#2C3327]">Local Computer Storage</h4>
                      </div>
                      <p className="text-xs text-gray-500 mb-4 leading-relaxed">
                        Export an offline backup copy of your central database as a local JSON file, or select a previously saved local backup to restore database entries.
                      </p>
                    </div>
                    <div className="flex flex-wrap gap-2 pt-4 border-t border-[#D1D1C7]/40">
                      <button
                        onClick={backupToComputer}
                        disabled={driveLoading}
                        className="flex items-center justify-center space-x-1.5 bg-[#2C3327] hover:bg-[#5A5A40] text-white px-3 py-2 rounded text-xs font-semibold shadow-sm transition-colors disabled:opacity-50"
                        title="Export DB to Computer"
                      >
                        <Download className="w-3.5 h-3.5" />
                        <span>Export Local</span>
                      </button>
                      <button
                        onClick={restoreFromComputer}
                        disabled={restoreLoading}
                        className="flex items-center justify-center space-x-1.5 bg-white text-[#2C3327] border border-[#D1D1C7] hover:bg-[#FAF9F6] px-3 py-2 rounded text-xs font-semibold shadow-sm transition-colors disabled:opacity-50"
                        title="Restore DB from Computer"
                      >
                        <Upload className="w-3.5 h-3.5" />
                        <span>Restore Local</span>
                      </button>
                    </div>
                  </div>

                  {/* Automated Google Drive Backup Scheduler */}
                  <div className="md:col-span-2 p-5 bg-white border border-[#D1D1C7] rounded-lg mt-2">
                    <div className="flex flex-col md:flex-row justify-between items-start md:items-center border-b border-[#D1D1C7]/60 pb-3 mb-4 gap-3">
                      <div className="flex items-center space-x-2">
                        <Clock className="w-5 h-5 text-[#2C3327]" />
                        <div>
                          <h4 className="font-serif text-sm font-bold text-[#2C3327]">Automated Google Drive Backup Scheduler</h4>
                          <p className="text-[10px] text-gray-500">Enable automatic cloud backup tasks of the entire asset database, service reports, and settings</p>
                        </div>
                      </div>
                      
                      <div className="flex items-center space-x-2 text-xs">
                        <span className="font-medium text-gray-500">Google Connection:</span>
                        <span className={`inline-flex items-center px-2 py-0.5 rounded-full text-[10px] font-medium border ${
                          googleConnected 
                            ? 'bg-green-50 text-green-700 border-green-200' 
                            : 'bg-amber-50 text-amber-700 border-amber-200'
                        }`}>
                          <span className={`w-1.5 h-1.5 rounded-full mr-1.5 ${googleConnected ? 'bg-green-600' : 'bg-amber-600 animate-pulse'}`} />
                          {googleConnected ? 'Authorized' : 'Auth Required'}
                        </span>
                      </div>
                    </div>

                    <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
                      {/* Configuration Column 1: Toggle & Frequency */}
                      <div className="space-y-3.5">
                        <div>
                          <label className="block text-[10px] font-bold uppercase text-gray-400 mb-2">Activation Status</label>
                          <label className="flex items-center space-x-2.5 cursor-pointer mt-1 bg-[#FAF9F6] p-3 rounded border border-[#D1D1C7]/60 hover:bg-gray-50 transition-colors">
                            <input
                              type="checkbox"
                              checked={backupScheduleEnabled}
                              onChange={(e) => setBackupScheduleEnabled(e.target.checked)}
                              className="rounded border-[#D1D1C7] text-[#2C3327] focus:ring-[#2C3327] w-4 h-4 cursor-pointer"
                            />
                            <div>
                              <span className="text-xs font-semibold text-gray-800 block">Enable Automated Backups</span>
                              <span className="text-[10px] text-gray-400 block">Trigger cloud tasks in background</span>
                            </div>
                          </label>
                        </div>
                      </div>

                      {/* Configuration Column 2: Time Settings */}
                      <div className="grid grid-cols-2 gap-3">
                        <div className="col-span-1">
                          <label className="block text-[10px] font-bold uppercase text-gray-400 mb-2">Frequency</label>
                          <select
                            value={backupScheduleFrequency}
                            onChange={(e) => setBackupScheduleFrequency(e.target.value as 'daily' | 'weekly')}
                            disabled={!backupScheduleEnabled}
                            className="w-full text-xs rounded border-[#D1D1C7] bg-white p-2 text-gray-800 focus:ring-[#2C3327] focus:border-[#2C3327] disabled:bg-gray-100 disabled:text-gray-400 cursor-pointer h-9"
                          >
                            <option value="daily">Daily</option>
                            <option value="weekly">Weekly</option>
                          </select>
                        </div>

                        <div className="col-span-1">
                          <label className="block text-[10px] font-bold uppercase text-gray-400 mb-2">Backup Time</label>
                          <input
                            type="time"
                            value={backupScheduleTime}
                            onChange={(e) => setBackupScheduleTime(e.target.value)}
                            disabled={!backupScheduleEnabled}
                            className="w-full text-xs rounded border-[#D1D1C7] bg-white p-1.5 text-gray-800 focus:ring-[#2C3327] focus:border-[#2C3327] disabled:bg-gray-100 disabled:text-gray-400 font-mono h-9 cursor-pointer"
                          />
                        </div>

                        {backupScheduleFrequency === 'weekly' && (
                          <div className="col-span-2">
                            <label className="block text-[10px] font-bold uppercase text-gray-400 mb-1.5">Scheduled Day</label>
                            <select
                              value={backupScheduleWeeklyDay}
                              onChange={(e) => setBackupScheduleWeeklyDay(Number(e.target.value))}
                              disabled={!backupScheduleEnabled}
                              className="w-full text-xs rounded border-[#D1D1C7] bg-white p-2 text-gray-800 focus:ring-[#2C3327] focus:border-[#2C3327] disabled:bg-gray-100 disabled:text-gray-400 cursor-pointer h-9"
                            >
                              <option value="0">Sunday</option>
                              <option value="1">Monday</option>
                              <option value="2">Tuesday</option>
                              <option value="3">Wednesday</option>
                              <option value="4">Thursday</option>
                              <option value="5">Friday</option>
                              <option value="6">Saturday</option>
                            </select>
                          </div>
                        )}
                      </div>

                      {/* Configuration Column 3: Summary / Action */}
                      <div className="p-3 bg-[#FAF9F6] border border-[#D1D1C7] rounded flex flex-col justify-between">
                        <div className="space-y-1.5 text-xs">
                          <div className="flex justify-between border-b border-gray-200 pb-1">
                            <span className="text-gray-500 font-medium">Last Run:</span>
                            <span className="font-mono text-[10px] text-gray-700">
                              {settings.backupScheduleLastRun 
                                ? new Date(settings.backupScheduleLastRun).toLocaleDateString() + ' ' + new Date(settings.backupScheduleLastRun).toLocaleTimeString([], {hour: '2-digit', minute:'2-digit'})
                                : 'Never'}
                            </span>
                          </div>
                          <div className="flex justify-between">
                            <span className="text-gray-500 font-medium">Next Scheduled:</span>
                            <span className="text-right text-[#A6634B] font-semibold text-[10px]">
                              {calculateNextBackup()}
                            </span>
                          </div>
                        </div>

                        <div className="flex gap-2 mt-4">
                          <button
                            onClick={saveBackupSchedule}
                            disabled={scheduleSaving}
                            className="flex-1 flex items-center justify-center space-x-1 bg-[#2C3327] hover:bg-[#5A5A40] text-white py-2 px-3 rounded text-xs font-semibold shadow-sm transition-colors disabled:opacity-50"
                          >
                            {scheduleSaving ? (
                              <>
                                <RefreshCw className="w-3.5 h-3.5 animate-spin mr-1" />
                                <span>Saving...</span>
                              </>
                            ) : scheduleSaveSuccess ? (
                              <span>Saved!</span>
                            ) : (
                              <>
                                <Save className="w-3.5 h-3.5 mr-1" />
                                <span>Save Settings</span>
                              </>
                            )}
                          </button>
                          
                          <button
                            onClick={() => performDriveBackup(false)}
                            disabled={driveLoading}
                            className="flex-1 flex items-center justify-center space-x-1.5 bg-white text-[#2C3327] border border-[#D1D1C7] hover:bg-[#FAF9F6] py-2 px-3 rounded text-xs font-semibold shadow-sm transition-colors disabled:opacity-50"
                            title="Run a manual backup using the schedule parameters"
                          >
                            <Play className="w-3 h-3 text-green-600 mr-1" />
                            <span>Test Run</span>
                          </button>
                        </div>
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* AI ASSISTANT SERVICE REPORT WRITING SECTION */}
          {activeTab === 'reports' && (
            <div className="space-y-8 max-w-6xl mx-auto">
              
              {/* Header block */}
              <div className="bg-white p-6 rounded-xl border border-[#D1D1C7] shadow-sm">
                <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center border-b border-[#D1D1C7] pb-4 gap-4">
                  <div>
                    <h2 className="font-serif text-2xl text-[#2C3327] font-semibold flex items-center space-x-2">
                      <Sparkles className="w-6 h-6 text-amber-500 animate-pulse" />
                      <span>AI Assistant Service Report Writer</span>
                    </h2>
                    <p className="text-xs text-gray-500 mt-1">
                      Draft comprehensive, professional technical service and diagnostics reports with our custom-tuned Gemini AI assistant.
                    </p>
                  </div>
                  {!isReportFormOpen && (
                    <button
                      onClick={handleNewReportClick}
                      className="bg-[#2C3327] hover:bg-[#5A5A40] text-white px-5 py-2.5 rounded text-sm font-semibold flex items-center space-x-2 transition-colors shrink-0"
                    >
                      <Plus className="w-4 h-4" />
                      <span>Create New Report</span>
                    </button>
                  )}
                </div>

                {/* Info and Messages */}
                {reportsError && (
                  <div className="mt-4 bg-red-50 border-l-4 border-[#A6634B] p-4 rounded text-sm text-red-800">
                    {reportsError}
                  </div>
                )}
                {reportsSuccess && (
                  <div className="mt-4 bg-green-50 border-l-4 border-green-700 p-4 rounded text-sm text-green-800">
                    {reportsSuccess}
                  </div>
                )}
              </div>

              {/* REPORT EDITING / WRITING CONTAINER */}
              {isReportFormOpen ? (
                <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
                  
                  {/* AI Assistant Generation Panel */}
                  <div className="lg:col-span-5 bg-white p-6 rounded-xl border border-[#D1D1C7] shadow-sm space-y-5">
                    <div className="border-b border-[#D1D1C7] pb-3 flex items-center space-x-2">
                      <Sparkles className="w-5 h-5 text-amber-500" />
                      <h3 className="font-serif text-base font-semibold text-[#2C3327]">Gemini AI Report Drafting</h3>
                    </div>

                    <div className="space-y-4">
                      <div>
                        <label className="block text-[11px] font-bold uppercase tracking-wider text-gray-500 mb-1">
                          Upload PDF or Image Document
                        </label>
                        <div
                          onDragOver={(e) => {
                            e.preventDefault();
                            setDragOver(true);
                          }}
                          onDragLeave={() => setDragOver(false)}
                          onDrop={(e) => {
                            e.preventDefault();
                            setDragOver(false);
                            if (e.dataTransfer.files && e.dataTransfer.files[0]) {
                              handlePdfUpload(e.dataTransfer.files[0]);
                            }
                          }}
                          onClick={() => document.getElementById('pdf-file-upload')?.click()}
                          className={`border-2 border-dashed rounded-lg p-5 flex flex-col items-center justify-center cursor-pointer transition-colors ${
                            dragOver 
                              ? 'border-[#2C3327] bg-[#FAF9F6]' 
                              : 'border-[#D1D1C7] hover:border-[#2C3327] bg-[#FAF9F6]/50 hover:bg-[#FAF9F6]'
                          }`}
                        >
                          <input
                            id="pdf-file-upload"
                            type="file"
                            accept="application/pdf,image/*"
                            className="hidden"
                            onChange={(e) => {
                              if (e.target.files && e.target.files[0]) {
                                handlePdfUpload(e.target.files[0]);
                              }
                            }}
                          />
                          <FileText className={`w-8 h-8 mb-2 ${uploadedPdfName ? 'text-[#2C3327]' : 'text-gray-400'}`} />
                          {uploadedPdfName ? (
                            <div className="text-center">
                              <p className="text-xs font-semibold text-[#2C3327] max-w-[200px] truncate mx-auto">
                                {uploadedPdfName}
                              </p>
                              <p className="text-[10px] text-emerald-600 mt-1 flex items-center justify-center font-bold">
                                <Check className="w-3 h-3 mr-1" /> File Loaded
                              </p>
                            </div>
                          ) : (
                            <div className="text-center">
                              <p className="text-xs text-gray-600 font-medium">
                                Drag & Drop PDF or Image here, or <span className="text-[#2C3327] underline font-semibold">browse</span>
                              </p>
                              <p className="text-[10px] text-gray-400 mt-0.5">
                                Supporting PDF/images containing specification sheets, diagrams, nameplates, or physical observations
                              </p>
                            </div>
                          )}
                        </div>
                        {uploadedPdfName && (
                          <div className="flex justify-end mt-1">
                            <button
                              type="button"
                              onClick={(e) => {
                                e.stopPropagation();
                                setUploadedPdfBase64('');
                                setUploadedPdfName('');
                                setUploadedPdfMimeType('');
                                setReportsSuccess('');
                                setReportsError('');
                              }}
                              className="text-[10px] text-red-600 hover:underline font-semibold"
                            >
                              Remove file
                            </button>
                          </div>
                        )}
                      </div>

                      {/* Summary Section */}
                      <div className="bg-gray-50 p-3 rounded border border-gray-200">
                        <label className="block text-[11px] font-bold uppercase tracking-wider text-[#2C3327]">Summary</label>
                        <textarea
                          rows={2}
                          value={reportSummary}
                          onChange={(e) => setReportSummary(e.target.value)}
                          className="mt-1 block w-full px-3 py-2 bg-white border border-[#D1D1C7] rounded text-xs text-[#2D2D2A] focus:ring-1 focus:ring-[#2C3327]"
                          placeholder="Brief high-level summary of the service report..."
                        />
                      </div>

                      {/* Technical Notes */}
                      <div className="bg-gray-50 p-3 rounded border border-gray-200">
                        <label className="block text-[11px] font-bold uppercase tracking-wider text-[#2C3327]">Technical Notes</label>
                        <textarea
                          rows={3}
                          value={reportTechNotes}
                          onChange={(e) => setReportTechNotes(e.target.value)}
                          className="mt-1 block w-full px-3 py-2 bg-white border border-[#D1D1C7] rounded text-xs text-[#2D2D2A] focus:ring-1 focus:ring-[#2C3327]"
                          placeholder="Enter technical measurements, observations, and engineering details..."
                        />
                      </div>

                      {/* Daily Progress Overview */}
                      <div className="bg-gray-50 p-3 rounded border border-gray-200">
                        <label className="block text-[11px] font-bold uppercase tracking-wider text-[#2C3327]">Daily Progress Overview</label>
                        <textarea
                          rows={2}
                          value={reportDailyProgress}
                          onChange={(e) => setReportDailyProgress(e.target.value)}
                          className="mt-1 block w-full px-3 py-2 bg-white border border-[#D1D1C7] rounded text-xs text-[#2D2D2A] focus:ring-1 focus:ring-[#2C3327]"
                          placeholder="Daily progress details and schedule milestones achieved..."
                        />
                      </div>

                      {/* As Found Note & Images */}
                      <div className="bg-gray-50 p-3 rounded border border-gray-200">
                        <label className="block text-[11px] font-bold uppercase tracking-wider text-[#2C3327]">As Found Notes</label>
                        <textarea
                          rows={2}
                          value={reportAsFoundNote}
                          onChange={(e) => setReportAsFoundNote(e.target.value)}
                          className="mt-1 block w-full px-3 py-2 bg-white border border-[#D1D1C7] rounded text-xs text-[#2D2D2A] focus:ring-1 focus:ring-[#2C3327]"
                          placeholder="Describe conditions, defects, or faults as found initially..."
                        />
                        <div className="mt-2">
                          <label className="block text-[10px] font-bold uppercase text-gray-500 mb-1.5">As Found Images & Descriptions</label>
                          {reportAsFoundImages.length > 0 && (
                            <div className="space-y-2 mb-3">
                              {reportAsFoundImages.map((imgUrl, idx) => (
                                <div key={idx} className="flex items-center space-x-3 bg-white p-2 rounded border border-gray-200">
                                  <div className="relative w-16 h-16 flex-shrink-0 bg-gray-50 rounded border border-gray-200 overflow-hidden">
                                    <img src={imgUrl} className="w-full h-full object-cover" alt="As found" />
                                    <button
                                      type="button"
                                      onClick={() => {
                                        setReportAsFoundImages(prev => prev.filter((_, i) => i !== idx));
                                        setReportAsFoundImageDescriptions(prev => prev.filter((_, i) => i !== idx));
                                      }}
                                      className="absolute top-0.5 right-0.5 bg-red-500 text-white rounded-full p-0.5 opacity-80 hover:opacity-100 transition-opacity"
                                      title="Delete image"
                                    >
                                      <X className="w-2.5 h-2.5" />
                                    </button>
                                  </div>
                                  <div className="flex-1">
                                    <input
                                      type="text"
                                      value={reportAsFoundImageDescriptions[idx] || ''}
                                      onChange={(e) => {
                                        const val = e.target.value;
                                        setReportAsFoundImageDescriptions(prev => {
                                          const copy = [...prev];
                                          while (copy.length <= idx) copy.push('');
                                          copy[idx] = val;
                                          return copy;
                                        });
                                      }}
                                      placeholder="Type image description/caption for the report..."
                                      className="w-full px-2 py-1.5 bg-white border border-[#D1D1C7] rounded text-xs text-[#2D2D2A] focus:ring-1 focus:ring-[#2C3327] focus:outline-none"
                                    />
                                  </div>
                                </div>
                              ))}
                            </div>
                          )}
                          <div className="flex items-center space-x-2">
                            <input
                              type="file"
                              multiple
                              accept="image/*"
                              id="as-found-images-input"
                              className="hidden"
                              onChange={(e) => {
                                if (e.target.files) {
                                  Array.from(e.target.files).forEach((file: any) => handleReportImageUpload(file, 'AsFound'));
                                }
                              }}
                            />
                            <button
                              type="button"
                              onClick={() => document.getElementById('as-found-images-input')?.click()}
                              disabled={reportAsFoundImageUploading}
                              className="px-2 py-1 bg-white border border-gray-300 rounded text-[10px] font-semibold text-gray-700 hover:bg-gray-50 flex items-center space-x-1"
                            >
                              <Image className="w-3 h-3 text-gray-500" />
                              <span>{reportAsFoundImageUploading ? 'Uploading...' : 'Upload Images'}</span>
                            </button>
                          </div>
                        </div>
                      </div>

                      {/* As Left Note & Images */}
                      <div className="bg-gray-50 p-3 rounded border border-gray-200">
                        <label className="block text-[11px] font-bold uppercase tracking-wider text-[#2C3327]">As Left Notes</label>
                        <textarea
                          rows={2}
                          value={reportAsLeftNote}
                          onChange={(e) => setReportAsLeftNote(e.target.value)}
                          className="mt-1 block w-full px-3 py-2 bg-white border border-[#D1D1C7] rounded text-xs text-[#2D2D2A] focus:ring-1 focus:ring-[#2C3327]"
                          placeholder="Describe completed work, metrics, or condition as left..."
                        />
                        <div className="mt-2">
                          <label className="block text-[10px] font-bold uppercase text-gray-500 mb-1.5">As Left Images & Descriptions</label>
                          {reportAsLeftImages.length > 0 && (
                            <div className="space-y-2 mb-3">
                              {reportAsLeftImages.map((imgUrl, idx) => (
                                <div key={idx} className="flex items-center space-x-3 bg-white p-2 rounded border border-gray-200">
                                  <div className="relative w-16 h-16 flex-shrink-0 bg-gray-50 rounded border border-gray-200 overflow-hidden">
                                    <img src={imgUrl} className="w-full h-full object-cover" alt="As left" />
                                    <button
                                      type="button"
                                      onClick={() => {
                                        setReportAsLeftImages(prev => prev.filter((_, i) => i !== idx));
                                        setReportAsLeftImageDescriptions(prev => prev.filter((_, i) => i !== idx));
                                      }}
                                      className="absolute top-0.5 right-0.5 bg-red-500 text-white rounded-full p-0.5 opacity-80 hover:opacity-100 transition-opacity"
                                      title="Delete image"
                                    >
                                      <X className="w-2.5 h-2.5" />
                                    </button>
                                  </div>
                                  <div className="flex-1">
                                    <input
                                      type="text"
                                      value={reportAsLeftImageDescriptions[idx] || ''}
                                      onChange={(e) => {
                                        const val = e.target.value;
                                        setReportAsLeftImageDescriptions(prev => {
                                          const copy = [...prev];
                                          while (copy.length <= idx) copy.push('');
                                          copy[idx] = val;
                                          return copy;
                                        });
                                      }}
                                      placeholder="Type image description/caption for the report..."
                                      className="w-full px-2 py-1.5 bg-white border border-[#D1D1C7] rounded text-xs text-[#2D2D2A] focus:ring-1 focus:ring-[#2C3327] focus:outline-none"
                                    />
                                  </div>
                                </div>
                              ))}
                            </div>
                          )}
                          <div className="flex items-center space-x-2">
                            <input
                              type="file"
                              multiple
                              accept="image/*"
                              id="as-left-images-input"
                              className="hidden"
                              onChange={(e) => {
                                if (e.target.files) {
                                  Array.from(e.target.files).forEach((file: any) => handleReportImageUpload(file, 'AsLeft'));
                                }
                              }}
                            />
                            <button
                              type="button"
                              onClick={() => document.getElementById('as-left-images-input')?.click()}
                              disabled={reportAsLeftImageUploading}
                              className="px-2 py-1 bg-white border border-gray-300 rounded text-[10px] font-semibold text-gray-700 hover:bg-gray-50 flex items-center space-x-1"
                            >
                              <Image className="w-3 h-3 text-gray-500" />
                              <span>{reportAsLeftImageUploading ? 'Uploading...' : 'Upload Images'}</span>
                            </button>
                          </div>
                        </div>
                      </div>

                      {/* Safety Compliance notes */}
                      <div className="bg-gray-50 p-3 rounded border border-gray-200">
                        <label className="block text-[11px] font-bold uppercase tracking-wider text-[#2C3327]">Safety Compliance notes</label>
                        <textarea
                          rows={2}
                          value={reportSafetyCompliance}
                          onChange={(e) => setReportSafetyCompliance(e.target.value)}
                          className="mt-1 block w-full px-3 py-2 bg-white border border-[#D1D1C7] rounded text-xs text-[#2D2D2A] focus:ring-1 focus:ring-[#2C3327]"
                          placeholder="List safety checklist compliance, PPE usage, or special hazards..."
                        />
                      </div>

                      {/* Recommendations notes */}
                      <div className="bg-gray-50 p-3 rounded border border-gray-200">
                        <label className="block text-[11px] font-bold uppercase tracking-wider text-[#2C3327]">Recommendations</label>
                        <textarea
                          rows={3}
                          value={reportRecommendations}
                          onChange={(e) => setReportRecommendations(e.target.value)}
                          className="mt-1 block w-full px-3 py-2 bg-white border border-[#D1D1C7] rounded text-xs text-[#2D2D2A] focus:ring-1 focus:ring-[#2C3327]"
                          placeholder="List any recommendations, future actions, or findings..."
                        />
                      </div>

                      {/* Actions */}
                      <div className="flex flex-col space-y-2 pt-2">
                        <button
                          type="button"
                          onClick={handleGenerateAiReport}
                          disabled={aiSuggestLoading}
                          className="w-full py-2 bg-indigo-900 hover:bg-indigo-950 text-white rounded text-xs font-bold transition-colors flex items-center justify-center space-x-2 disabled:opacity-50"
                        >
                          {aiSuggestLoading ? (
                            <>
                              <RefreshCw className="w-4 h-4 animate-spin" />
                              <span>AI Assistant Drafting...</span>
                            </>
                          ) : (
                            <>
                              <Sparkles className="w-4 h-4 text-amber-300" />
                              <span>Generate Detailed AI Draft</span>
                            </>
                          )}
                        </button>
                      </div>
                    </div>
                  </div>

                  {/* Manual Editor Form */}
                  <div className="lg:col-span-7 bg-white p-6 rounded-xl border border-[#D1D1C7] shadow-sm">
                    <div className="border-b border-[#D1D1C7] pb-3 flex items-center justify-between">
                      <h3 className="font-serif text-base font-semibold text-[#2C3327]">
                        {editingReport ? `Edit Report ${editingReport.id}` : 'Drafting Service Document'}
                      </h3>
                      <span className="font-mono text-xs text-gray-500 font-bold bg-gray-100 px-2 py-0.5 rounded">
                        {editingReport ? editingReport.id : 'RP0[Auto]'}
                      </span>
                    </div>

                    <form onSubmit={handleSaveReport} className="space-y-5 mt-4">
                      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                        <div>
                          <label className="block text-[11px] font-bold uppercase tracking-wider text-gray-500">Report Document Title</label>
                          <input
                            type="text"
                            required
                            value={reportTitle}
                            onChange={(e) => setReportTitle(e.target.value)}
                            className="mt-1 block w-full px-3 py-2 bg-[#FAF9F6] border border-[#D1D1C7] rounded text-xs text-[#2D2D2A]"
                            placeholder="e.g. Service & Calibration Audit: Multimeter"
                          />
                        </div>

                        <div>
                          <label className="block text-[11px] font-bold uppercase tracking-wider text-gray-500">Report / Inspection Date</label>
                          <input
                            type="date"
                            required
                            value={reportDate}
                            onChange={(e) => setReportDate(e.target.value)}
                            className="mt-1 block w-full px-3 py-2 bg-[#FAF9F6] border border-[#D1D1C7] rounded text-xs text-[#2D2D2A]"
                          />
                        </div>
                      </div>

                      {/* Service Parameters & Logistics Section */}
                      <div className="bg-[#FAF9F6] p-4 rounded-lg border border-[#D1D1C7] space-y-4">
                        <h4 className="text-[11px] font-bold uppercase tracking-wider text-[#2C3327] border-b border-[#D1D1C7] pb-1.5 flex items-center justify-between">
                          <span>Service Parameters & Logistics</span>
                          <span className="text-[10px] text-gray-400 font-normal normal-case">Manual inputs</span>
                        </h4>
                        <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-3">
                          <div>
                            <label className="block text-[10px] font-bold uppercase tracking-wider text-gray-500">End User</label>
                            <input
                              type="text"
                              value={reportEndUser}
                              onChange={(e) => setReportEndUser(e.target.value)}
                              className="mt-1 block w-full px-2.5 py-1.5 bg-white border border-[#D1D1C7] rounded text-xs text-[#2D2D2A] focus:outline-none focus:ring-1 focus:ring-[#2C3327]"
                              placeholder="e.g. Chevron Refinery"
                            />
                          </div>
                          <div>
                            <label className="block text-[10px] font-bold uppercase tracking-wider text-gray-500">Company</label>
                            <input
                              type="text"
                              value={reportCompany}
                              onChange={(e) => setReportCompany(e.target.value)}
                              className="mt-1 block w-full px-2.5 py-1.5 bg-white border border-[#D1D1C7] rounded text-xs text-[#2D2D2A] focus:outline-none focus:ring-1 focus:ring-[#2C3327]"
                              placeholder="e.g. Baker Hughes"
                            />
                          </div>
                          <div>
                            <label className="block text-[10px] font-bold uppercase tracking-wider text-gray-500">Client</label>
                            <input
                              type="text"
                              value={reportClient}
                              onChange={(e) => setReportClient(e.target.value)}
                              className="mt-1 block w-full px-2.5 py-1.5 bg-white border border-[#D1D1C7] rounded text-xs text-[#2D2D2A] focus:outline-none focus:ring-1 focus:ring-[#2C3327]"
                              placeholder="e.g. Petrofac Ltd"
                            />
                          </div>
                          <div>
                            <label className="block text-[10px] font-bold uppercase tracking-wider text-gray-500">Work Order No.</label>
                            <input
                              type="text"
                              value={reportWorkOrder}
                              onChange={(e) => setReportWorkOrder(e.target.value)}
                              className="mt-1 block w-full px-2.5 py-1.5 bg-white border border-[#D1D1C7] rounded text-xs text-[#2D2D2A] focus:outline-none focus:ring-1 focus:ring-[#2C3327]"
                              placeholder="e.g. WO-2026-984"
                            />
                          </div>
                          <div>
                            <label className="block text-[10px] font-bold uppercase tracking-wider text-gray-500">Site Name / Location</label>
                            <input
                              type="text"
                              value={reportSiteName}
                              onChange={(e) => setReportSiteName(e.target.value)}
                              className="mt-1 block w-full px-2.5 py-1.5 bg-white border border-[#D1D1C7] rounded text-xs text-[#2D2D2A] focus:outline-none focus:ring-1 focus:ring-[#2C3327]"
                              placeholder="e.g. Offshore Platform Bravo"
                            />
                          </div>
                          <div className="grid grid-cols-2 gap-2">
                            <div>
                              <label className="block text-[10px] font-bold uppercase tracking-wider text-gray-500">Mob Date</label>
                              <input
                                type="date"
                                value={reportMobDate}
                                onChange={(e) => setReportMobDate(e.target.value)}
                                className="mt-1 block w-full px-2 py-1 bg-white border border-[#D1D1C7] rounded text-[11px] text-[#2D2D2A] focus:outline-none"
                              />
                            </div>
                            <div>
                              <label className="block text-[10px] font-bold uppercase tracking-wider text-gray-500">Demob Date</label>
                              <input
                                type="date"
                                value={reportDemobDate}
                                onChange={(e) => setReportDemobDate(e.target.value)}
                                className="mt-1 block w-full px-2 py-1 bg-white border border-[#D1D1C7] rounded text-[11px] text-[#2D2D2A] focus:outline-none"
                              />
                            </div>
                          </div>
                        </div>
                      </div>

                      <div>
                        <label className="block text-[11px] font-bold uppercase tracking-wider text-gray-500">Document Status</label>
                        <div className="flex items-center space-x-4 mt-2">
                          <label className="flex items-center space-x-2 text-xs text-gray-700 cursor-pointer">
                            <input
                              type="radio"
                              name="reportStatus"
                              checked={reportStatus === 'Draft'}
                              onChange={() => setReportStatus('Draft')}
                              className="text-[#2C3327] focus:ring-[#2C3327]"
                            />
                            <span>Draft (Keep editable)</span>
                          </label>
                          <label className="flex items-center space-x-2 text-xs text-gray-700 cursor-pointer">
                            <input
                              type="radio"
                              name="reportStatus"
                              checked={reportStatus === 'Finalized'}
                              onChange={() => setReportStatus('Finalized')}
                              className="text-[#2C3327] focus:ring-[#2C3327]"
                            />
                            <span>Finalized (Archived & locked)</span>
                          </label>
                        </div>
                      </div>

                      <div>
                        <div className="flex items-center justify-between">
                          <label className="block text-[11px] font-bold uppercase tracking-wider text-gray-500">Service Report Body (Markdown Format)</label>
                          <span className="text-[10px] text-gray-400 font-mono">Accepts headers, lists, bold text</span>
                        </div>
                        <textarea
                          rows={12}
                          required
                          value={reportContent}
                          onChange={(e) => setReportContent(e.target.value)}
                          className="mt-1 block w-full px-3 py-2 bg-[#FAF9F6] border border-[#D1D1C7] rounded text-xs text-[#2D2D2A] font-mono leading-relaxed focus:outline-none focus:ring-1 focus:ring-[#2C3327]"
                          placeholder="Write the technical report body or use the AI generator on the left to pre-populate..."
                        />
                      </div>

                      {/* Workflow Signoffs & Signatures */}
                      <div className="bg-[#FAF9F6] p-4 rounded-lg border border-[#D1D1C7] space-y-4">
                        <h4 className="text-[11px] font-bold uppercase tracking-wider text-[#2C3327] border-b border-[#D1D1C7] pb-1.5 flex items-center justify-between">
                          <span>Signoff & Approvals Workflow</span>
                          <span className="text-[10px] text-gray-400 font-normal normal-case">Manual Entry & Signature</span>
                        </h4>
                        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                          {/* Prepared By */}
                          <div className="space-y-2 p-3 bg-white rounded border border-[#D1D1C7]/60">
                            <span className="block text-[10px] font-bold uppercase tracking-wider text-[#2C3327]">1. Prepared By</span>
                            <div>
                              <label className="block text-[9px] text-gray-400 uppercase font-semibold">Name / Title</label>
                              <input
                                type="text"
                                value={reportPreparedBy}
                                onChange={(e) => setReportPreparedBy(e.target.value)}
                                className="mt-0.5 block w-full px-2 py-1 bg-[#FAF9F6] border border-[#D1D1C7] rounded text-xs"
                                placeholder="Technician Name"
                              />
                            </div>
                            <div>
                              <label className="block text-[9px] text-gray-400 uppercase font-semibold">Signature / Initials</label>
                              <input
                                type="text"
                                value={reportPreparedBySig}
                                onChange={(e) => setReportPreparedBySig(e.target.value)}
                                className="mt-0.5 block w-full px-2 py-1 bg-[#FAF9F6] border border-[#D1D1C7] rounded text-xs"
                                placeholder="Type Signature (e.g. J. Doe)"
                              />
                              {reportPreparedBySig && (
                                <div className="mt-1.5 px-2 py-1 bg-yellow-50/50 border border-yellow-200/50 rounded text-center">
                                  <span className="font-serif italic text-base text-gray-800 tracking-wider">
                                    {reportPreparedBySig}
                                  </span>
                                  <p className="text-[8px] text-gray-400 uppercase tracking-widest mt-0.5">Digital Signoff</p>
                                </div>
                              )}
                            </div>
                          </div>

                          {/* Reviewed By */}
                          <div className="space-y-2 p-3 bg-white rounded border border-[#D1D1C7]/60">
                            <span className="block text-[10px] font-bold uppercase tracking-wider text-[#2C3327]">2. Reviewed By</span>
                            <div>
                              <label className="block text-[9px] text-gray-400 uppercase font-semibold">Name / Title</label>
                              <input
                                type="text"
                                value={reportReviewedBy}
                                onChange={(e) => setReportReviewedBy(e.target.value)}
                                className="mt-0.5 block w-full px-2 py-1 bg-[#FAF9F6] border border-[#D1D1C7] rounded text-xs"
                                placeholder="Supervisor / QA Name"
                              />
                            </div>
                            <div>
                              <label className="block text-[9px] text-gray-400 uppercase font-semibold">Signature / Initials</label>
                              <input
                                type="text"
                                value={reportReviewedBySig}
                                onChange={(e) => setReportReviewedBySig(e.target.value)}
                                className="mt-0.5 block w-full px-2 py-1 bg-[#FAF9F6] border border-[#D1D1C7] rounded text-xs"
                                placeholder="Type Signature"
                              />
                              {reportReviewedBySig && (
                                <div className="mt-1.5 px-2 py-1 bg-yellow-50/50 border border-yellow-200/50 rounded text-center">
                                  <span className="font-serif italic text-base text-gray-800 tracking-wider">
                                    {reportReviewedBySig}
                                  </span>
                                  <p className="text-[8px] text-gray-400 uppercase tracking-widest mt-0.5">Digital Signoff</p>
                                </div>
                              )}
                            </div>
                          </div>

                          {/* Approved By */}
                          <div className="space-y-2 p-3 bg-white rounded border border-[#D1D1C7]/60">
                            <span className="block text-[10px] font-bold uppercase tracking-wider text-[#2C3327]">3. Approved By</span>
                            <div>
                              <label className="block text-[9px] text-gray-400 uppercase font-semibold">Name / Title</label>
                              <input
                                type="text"
                                value={reportApprovedBy}
                                onChange={(e) => setReportApprovedBy(e.target.value)}
                                className="mt-0.5 block w-full px-2 py-1 bg-[#FAF9F6] border border-[#D1D1C7] rounded text-xs"
                                placeholder="Operations Manager Name"
                              />
                            </div>
                            <div>
                              <label className="block text-[9px] text-gray-400 uppercase font-semibold">Signature / Initials</label>
                              <input
                                type="text"
                                value={reportApprovedBySig}
                                onChange={(e) => setReportApprovedBySig(e.target.value)}
                                className="mt-0.5 block w-full px-2 py-1 bg-[#FAF9F6] border border-[#D1D1C7] rounded text-xs"
                                placeholder="Type Signature"
                              />
                              {reportApprovedBySig && (
                                <div className="mt-1.5 px-2 py-1 bg-yellow-50/50 border border-yellow-200/50 rounded text-center">
                                  <span className="font-serif italic text-base text-gray-800 tracking-wider">
                                    {reportApprovedBySig}
                                  </span>
                                  <p className="text-[8px] text-gray-400 uppercase tracking-widest mt-0.5">Digital Signoff</p>
                                </div>
                              )}
                            </div>
                          </div>
                        </div>
                      </div>

                      {/* Certificate of Completion & Acceptance Preview */}
                      <div className="bg-[#FAF9F6] p-4 rounded-lg border border-[#D1D1C7] space-y-4">
                        <h4 className="text-[11px] font-bold uppercase tracking-wider text-[#2C3327] border-b border-[#D1D1C7] pb-1.5 flex items-center justify-between">
                          <span>Certificate of Completion & Acceptance Preview</span>
                          <span className="text-[10px] text-gray-400 font-normal normal-case">Generated Deliverable Attachment</span>
                        </h4>
                        
                        <div className="bg-white p-5 rounded-lg border border-[#D1D1C7]/80 shadow-inner relative overflow-hidden">
                          {/* Inner decorative border frame to make it feel like a real certificate */}
                          <div className="absolute inset-1.5 border border-dashed border-[#D1D1C7]/30 pointer-events-none rounded" />
                          
                          <div className="text-center mb-4">
                            <span className="text-[9px] font-bold uppercase tracking-widest text-gray-400 block">Official EnsetCorp Document</span>
                            <h5 className="font-serif text-sm font-bold text-[#2C3327] uppercase tracking-wide mt-0.5">Certificate of Completion & Acceptance</h5>
                          </div>
                          
                          <div className="text-[11px] font-bold text-[#2C3327] mb-3 uppercase tracking-wide">
                            Subject: <span className="font-mono text-gray-900 font-extrabold">{reportTitle || 'Untitled Technical Service Project'}</span>
                          </div>
                          
                          <p className="text-[10px] text-gray-600 leading-relaxed text-justify mb-5 font-sans">
                            This is to certify that EnsetCorp has satisfactorily and fully completed all work items as outlined in the
                            scope of work for the above-referenced project. It is further certified that the work performed by
                            EnsetCorp has been inspected and accepted as being in compliance with the specified material
                            standards, workmanship, and all relevant contractual obligations. EnsetCorp acknowledges that the
                            issuance of this Certificate serves as confirmation of your acceptance of the completed work and
                            relieves EnsetCorp of any further obligations under the Contract, including compliance with guarantee
                            provisions, except as expressly provided therein. This acknowledgment includes confirmation that the
                            works are free from all apparent defects, except those specifically documented and agreed upon. This
                            Certificate further certifies that the work described herein has been inspected under your supervision
                            and is deemed practically complete and acceptable, in accordance with the clauses of the governing
                            Contract or Purchase Order, and subject to the applicable Terms and Conditions of the Contract.
                          </p>
                          
                          <div className="flex justify-between items-end mt-4 pt-4 border-t border-gray-100">
                            <div className="w-3/5 grid grid-cols-2 gap-3 text-[9px] text-gray-500">
                              <div>
                                <p className="font-bold text-gray-700 uppercase tracking-wider text-[8px]">Client / End User Acceptance</p>
                                <p className="font-semibold text-gray-800 mt-1">Name: {reportApprovedBy || 'Authorized Client Rep'}</p>
                                <div className="flex items-center gap-2 mt-1">
                                  <div style={{ width: '10px', height: '10px', border: '1.5px solid #002554', boxSizing: 'border-box', flexShrink: 0, backgroundColor: reportApprovedBySig ? '#002554' : 'transparent' }} />
                                  {reportApprovedBySig ? (
                                    <div className="font-serif italic text-sm text-[#2563eb] tracking-wide">
                                      {reportApprovedBySig}
                                    </div>
                                  ) : (
                                    <p className="text-[8px] text-gray-400 italic">Pending Client Signoff</p>
                                  )}
                                </div>
                                <p className="text-[8px] text-gray-400 mt-1">Date: {reportDate || new Date().toISOString().slice(0, 10)}</p>
                              </div>
                              <div>
                                <p className="font-bold text-gray-700 uppercase tracking-wider text-[8px]">EnsetCorp Signatory</p>
                                <p className="font-semibold text-gray-800 mt-1">Name: {reportPreparedBy || 'Technical Engineer'}</p>
                                <div className="flex items-center gap-2 mt-1">
                                  <div style={{ width: '10px', height: '10px', border: '1.5px solid #002554', boxSizing: 'border-box', flexShrink: 0, backgroundColor: reportPreparedBySig ? '#002554' : 'transparent' }} />
                                  {reportPreparedBySig ? (
                                    <div className="font-serif italic text-sm text-[#2563eb] tracking-wide">
                                      {reportPreparedBySig}
                                    </div>
                                  ) : (
                                    <p className="text-[8px] text-gray-400 italic">Pending Engineer Signoff</p>
                                  )}
                                </div>
                                <p className="text-[8px] text-gray-400 mt-1">Date: {reportDate || new Date().toISOString().slice(0, 10)}</p>
                              </div>
                            </div>
                            
                            <div className="w-24 h-24 flex items-center justify-center -mr-2 -mb-2">
                              {/* Vector Blue Stamp representing physical stamping */}
                              <svg width="84" height="84" viewBox="0 0 140 140" className="drop-shadow-sm" style={{ transform: 'rotate(-8deg)' }}>
                                <circle cx="70" cy="70" r="66" fill="none" stroke="#2563eb" strokeWidth="2.5" />
                                <circle cx="70" cy="70" r="44" fill="none" stroke="#2563eb" strokeWidth="1.5" />
                                <path id="onScreenTextPath" d="M 12 70 A 58 58 0 0 1 128 70" fill="none" stroke="none" />
                                <text fontFamily="'Inter', sans-serif" fontWeight="bold" fontSize="11.5" fill="#2563eb" letterSpacing="1">
                                  <textPath href="#onScreenTextPath" startOffset="50%" textAnchor="middle">
                                    ENSETCORP SDN. BHD.
                                  </textPath>
                                </text>
                                <text x="70" y="121" fontFamily="'Inter', sans-serif" fontSize="14" fill="#2563eb" textAnchor="middle">★</text>
                                <text x="70" y="75" fontFamily="'Courier New', monospace" fontWeight="900" fontSize="14" fill="#2563eb" textAnchor="middle" letterSpacing="0.5">853668</text>
                              </svg>
                            </div>
                          </div>
                        </div>
                      </div>

                      <div className="flex items-center justify-end space-x-3 pt-3 border-t border-[#D1D1C7]">
                        <button
                          type="button"
                          onClick={() => {
                            setIsReportFormOpen(false);
                            setEditingReport(null);
                          }}
                          className="px-4 py-2 bg-gray-100 hover:bg-gray-200 text-gray-700 text-xs font-semibold rounded transition-colors"
                        >
                          Cancel
                        </button>
                        <button
                          type="button"
                          onClick={handleDownloadCurrentReportAsWord}
                          className="px-4 py-2 bg-white text-[#2C3327] hover:bg-gray-50 border border-[#D1D1C7] text-xs font-semibold rounded transition-colors flex items-center space-x-1.5"
                          title="Download Report in Word Document Format"
                        >
                          <Download className="w-3.5 h-3.5 text-[#2C3327]" />
                          <span>Download Word</span>
                        </button>
                        <button
                          type="button"
                          onClick={handlePrintCurrentReport}
                          className="px-4 py-2 bg-white text-[#2C3327] hover:bg-gray-50 border border-[#D1D1C7] text-xs font-semibold rounded transition-colors flex items-center space-x-1.5"
                          title="Print or Save Report as PDF"
                        >
                          <Printer className="w-3.5 h-3.5 text-[#2C3327]" />
                          <span>Print / Save PDF</span>
                        </button>
                        <button
                          type="submit"
                          disabled={reportsLoading}
                          className="px-5 py-2 bg-[#2C3327] hover:bg-[#5A5A40] text-white text-xs font-semibold rounded transition-colors flex items-center space-x-2 disabled:opacity-50"
                        >
                          {reportsLoading ? (
                            <>
                              <RefreshCw className="w-3.5 h-3.5 animate-spin" />
                              <span>Saving Document...</span>
                            </>
                          ) : (
                            <>
                              <CheckCircle className="w-3.5 h-3.5" />
                              <span>Save Service Report</span>
                            </>
                          )}
                        </button>
                      </div>
                    </form>
                  </div>

                </div>
              ) : (
                /* ARCHIVED REPORTS LISTING TABLE */
                <div className="bg-white rounded-xl border border-[#D1D1C7] overflow-hidden shadow-sm">
                  <div className="p-4 bg-[#FAF9F6] border-b border-[#D1D1C7] flex items-center justify-between">
                    <span className="text-xs font-mono font-bold text-gray-600 bg-white border border-gray-200 px-2.5 py-1 rounded">
                      {reports.length} Reports Found
                    </span>
                  </div>

                  <div className="overflow-x-auto">
                    <table className="w-full text-left border-collapse">
                      <thead className="bg-[#FAF9F6] text-[11px] uppercase tracking-wider text-[#2C3327]/80 font-bold border-b border-[#D1D1C7]">
                        <tr className="h-12">
                          <th className="pl-6 w-32">Report ID</th>
                          <th className="w-64">Report Title</th>
                          <th className="w-36">Technician</th>
                          <th className="w-32">Date</th>
                          <th className="w-28">Status</th>
                          <th className="pr-6 text-right w-44">Actions</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-[#D1D1C7] text-sm bg-white">
                        {reports.length === 0 ? (
                          <tr>
                            <td colSpan={6} className="py-12 text-center text-gray-500">
                              <p className="font-medium text-base">No service reports recorded</p>
                              <p className="text-xs mt-1">Click the "Create New Report" button at the top to draft your first technical report.</p>
                            </td>
                          </tr>
                        ) : (
                          [...reports].reverse().map(report => {
                            return (
                              <tr key={report.id} className="h-16 hover:bg-[#FAF9F6]/50 transition-colors">
                                <td className="pl-6 font-mono text-xs font-semibold text-[#2D2D2A]">
                                  {report.id}
                                </td>
                                <td>
                                  <div className="font-medium text-gray-900">{report.title}</div>
                                </td>
                                <td className="text-xs text-gray-600">
                                  {report.technician}
                                </td>
                                <td className="text-xs font-mono font-medium text-gray-600">
                                  {report.date}
                                </td>
                                <td>
                                  <span className={`px-2.5 py-1 rounded-full text-[10px] font-semibold uppercase tracking-wider inline-block ${
                                    report.status === 'Finalized' 
                                      ? 'bg-green-100 text-green-800' 
                                      : 'bg-yellow-100 text-yellow-800'
                                  }`}>
                                    {report.status}
                                  </span>
                                </td>
                                <td className="pr-6 text-right space-x-2">
                                  <button
                                    onClick={() => handleEditReportClick(report)}
                                    className="p-1.5 bg-gray-50 border border-[#D1D1C7] rounded text-gray-700 hover:bg-[#FAF9F6] transition-colors inline-block"
                                    title="View / Edit report details"
                                  >
                                    <Edit3 className="w-3.5 h-3.5" />
                                  </button>
                                  <button
                                    onClick={() => {
                                      // Trigger printable layout
                                      const printWin = window.open('', '_blank');
                                      if (printWin) {
                                        const html = generateReportHtml(report, currentUser?.name || 'Technician', settings.logo);
                                        printWin.document.write(html);
                                        printWin.document.close();
                                      }
                                    }}
                                    className="p-1.5 bg-[#FAF9F6]/20 hover:bg-[#FAF9F6]/50 border border-[#D1D1C7] rounded text-gray-700 transition-colors inline-block"
                                    title="Export PDF / Print Report"
                                  >
                                    <Printer className="w-3.5 h-3.5" />
                                  </button>
                                  <button
                                    onClick={() => downloadReportAsWord(report, currentUser?.name || 'Technician', settings.logo)}
                                    className="p-1.5 bg-[#FAF9F6]/20 hover:bg-[#FAF9F6]/50 border border-[#D1D1C7] rounded text-gray-700 transition-colors inline-block"
                                    title="Download Report in Word Format"
                                  >
                                    <Download className="w-3.5 h-3.5" />
                                  </button>
                                  <button
                                    onClick={() => handleDeleteReport(report.id)}
                                    disabled={currentUser.role !== 'Admin'}
                                    className={`p-1.5 rounded transition-colors inline-block \${
                                      currentUser.role === 'Admin' 
                                        ? 'bg-red-50 border border-red-200 text-red-600 hover:bg-red-100' 
                                        : 'bg-gray-100 border border-gray-200 text-gray-300 cursor-not-allowed'
                                    }`}
                                    title={currentUser.role === 'Admin' ? 'Delete report archive' : 'Admins only can delete reports'}
                                  >
                                    <Trash2 className="w-3.5 h-3.5" />
                                  </button>
                                </td>
                              </tr>
                            );
                          })
                        )}
                      </tbody>
                    </table>
                  </div>
                </div>
              )}

            </div>
          )}

        </section>

        {/* Footer info bar */}
        <footer className="h-12 bg-[#FAF9F6] border-t border-[#D1D1C7] px-8 flex items-center justify-between text-[11px] text-[#2C3327]/60 font-medium shrink-0 no-print">
          <div>
            Logged in: <strong className="font-semibold text-[#2C3327]">{currentUser.name}</strong> • Role: <span className="bg-[#2C3327]/10 px-1.5 py-0.5 rounded font-bold">{currentUser.role}</span>
          </div>
          <div className="font-mono">
            Database Server Status: <span className="text-green-600 font-bold">● Connected</span> • Client version 1.1.0
          </div>
        </footer>
      </main>

      {/* DYNAMIC ASSET DETAIL / FORM MODAL */}
      {isFormOpen && (
        <div className="fixed inset-0 bg-black/60 backdrop-blur-xs flex items-center justify-center p-4 z-50 overflow-y-auto no-print">
          <div className="bg-white rounded-xl border border-[#D1D1C7] shadow-xl w-full max-w-4xl max-h-[90vh] overflow-hidden flex flex-col">
            
            {/* Modal Header */}
            <div className="bg-[#2C3327] text-white p-5 flex items-center justify-between shrink-0">
              <div>
                <h3 className="font-serif text-lg italic text-white">
                  {editingAsset ? `Edit Asset File: ${editingAsset.assetId}` : 'Register New Asset Entry'}
                </h3>
                <p className="text-[10px] text-white/70 uppercase tracking-wider font-mono mt-0.5">
                  Dynamic Form System
                </p>
              </div>
              <button onClick={handleCloseForm} className="text-white hover:text-[#D1D1C7]">
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Modal Scrollable Body */}
            <div className="p-6 flex-1 overflow-y-auto space-y-6">
              
              {/* Status alerts */}
              {formError && (
                <div className="bg-red-50 p-3 border-l-4 border-[#A6634B] text-sm text-red-800 rounded">
                  {formError}
                </div>
              )}
              {formSuccess && (
                <div className="bg-green-50 p-3 border-l-4 border-green-700 text-sm text-green-800 rounded">
                  {formSuccess}
                </div>
              )}

              {/* TWO COLUMN FORM GRID */}
              <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
                
                {/* LEFT ATTACHMENT & GEMINI INTELLIGENT COMPILER ROW (1 Col) */}
                <div className="lg:col-span-1 space-y-4">
                  <div className="border border-[#D1D1C7] p-4 rounded-lg bg-[#FAF9F6]/50">
                    <h4 className="font-bold text-xs uppercase tracking-wider text-[#2C3327] mb-3">
                      Asset Upload Center
                    </h4>

                    {/* DRAG & DROP ZONE - Asset Image */}
                    <div 
                      onDragOver={(e) => onDragOver(e, 'image')}
                      onDragLeave={() => onDragLeave('image')}
                      onDrop={(e) => onDrop(e, 'image')}
                      className={`border-2 border-dashed rounded-lg p-4 text-center transition-colors mb-3 ${
                        imageDragActive ? 'border-[#5A5A40] bg-[#5A5A40]/10' : 'border-[#D1D1C7] bg-white hover:bg-gray-50'
                      }`}
                    >
                      <input
                        type="file"
                        ref={fileInputRef}
                        onChange={(e) => e.target.files?.[0] && handleFileUpload(e.target.files[0], 'image')}
                        className="hidden"
                        accept="image/*"
                      />
                      <input
                        type="file"
                        ref={cameraInputRef}
                        onChange={(e) => e.target.files?.[0] && handleFileUpload(e.target.files[0], 'image')}
                        className="hidden"
                        accept="image/*"
                        capture="environment"
                      />
                      {uploadedImagePath ? (
                        <div className="space-y-2">
                          <img 
                            src={uploadedImagePath} 
                            alt="Asset Upload" 
                            className="max-h-28 mx-auto rounded object-cover shadow-sm border border-gray-200 cursor-pointer"
                            onClick={() => setEnlargedImage(uploadedImagePath)}
                          />
                          <p className="text-[10px] text-green-700 font-semibold truncate">{uploadFileName || 'Image Uploaded successfully'}</p>
                          <div className="flex items-center justify-center space-x-2">
                            <button type="button" onClick={() => fileInputRef.current?.click()} className="text-[9px] bg-green-100 text-green-800 hover:bg-green-200 px-2 py-1 rounded font-bold uppercase transition-colors">Change Image</button>
                            <button type="button" onClick={() => cameraInputRef.current?.click()} className="text-[9px] bg-blue-100 text-blue-800 hover:bg-blue-200 px-2 py-1 rounded font-bold uppercase flex items-center space-x-1 transition-colors"><Camera className="w-3 h-3" /> <span>Camera</span></button>
                          </div>
                        </div>
                      ) : (
                        <div className="py-2 text-gray-500">
                          <div className="cursor-pointer" onClick={() => fileInputRef.current?.click()}>
                            <Plus className="w-6 h-6 mx-auto text-gray-400 mb-1" />
                            <p className="text-xs font-semibold text-[#2C3327]">Asset Image Upload</p>
                            <p className="text-[10px] text-gray-400 mt-1">Drag and drop or click to choose photo</p>
                          </div>
                          <div className="mt-3 flex justify-center">
                            <button
                              type="button"
                              onClick={(e) => { e.stopPropagation(); cameraInputRef.current?.click(); }}
                              className="bg-[#2C3327] hover:bg-[#5A5A40] text-white px-3 py-1.5 rounded text-xs font-semibold flex items-center space-x-2 transition-colors"
                            >
                              <Camera className="w-4 h-4" />
                              <span>Take Photo</span>
                            </button>
                          </div>
                        </div>
                      )}
                    </div>

                    {/* DRAG & DROP ZONE - PDF Attachment */}
                    <div 
                      onDragOver={(e) => onDragOver(e, 'pdf')}
                      onDragLeave={() => onDragLeave('pdf')}
                      onDrop={(e) => onDrop(e, 'pdf')}
                      onClick={() => pdfInputRef.current?.click()}
                      className={`border-2 border-dashed rounded-lg p-4 text-center cursor-pointer transition-colors ${
                        pdfDragActive ? 'border-[#5A5A40] bg-[#5A5A40]/10' : 'border-[#D1D1C7] bg-white hover:bg-gray-50'
                      }`}
                    >
                      <input
                        type="file"
                        ref={pdfInputRef}
                        onChange={(e) => e.target.files?.[0] && handleFileUpload(e.target.files[0], 'pdf')}
                        className="hidden"
                        accept=".pdf"
                      />
                      {uploadedPdfPath ? (
                        <div className="space-y-2">
                          <FileText className="w-8 h-8 mx-auto text-red-600" />
                          <p className="text-[10px] text-green-700 font-semibold truncate">{uploadPdfName || 'PDF Saved successfully'}</p>
                          <div className="flex items-center justify-center space-x-2">
                            <a 
                              href={uploadedPdfPath} 
                              target="_blank" 
                              rel="noreferrer"
                              onClick={(e) => e.stopPropagation()}
                              className="text-[9px] bg-blue-100 text-blue-800 px-1.5 py-0.5 rounded font-bold hover:underline"
                            >
                              Open PDF
                            </a>
                            <span className="text-[9px] bg-gray-100 text-gray-800 px-1.5 py-0.5 rounded font-bold uppercase">Change PDF</span>
                          </div>
                        </div>
                      ) : (
                        <div className="py-2 text-gray-500">
                          <FileText className="w-6 h-6 mx-auto text-gray-400 mb-1" />
                          <p className="text-xs font-semibold text-[#2C3327]">PDF Manual / Invoice Document</p>
                          <p className="text-[10px] text-gray-400 mt-1">Drag & Drop PDF manual or specs file</p>
                        </div>
                      )}
                    </div>

                    {uploadProgress && (
                      <p className="text-[10px] text-center text-[#A6634B] mt-2 animate-pulse font-bold">Uploading file to central database...</p>
                    )}
                  </div>

                  {/* Gemini Smart Assistant Card */}
                  <div className="border border-[#D1D1C7] p-4 rounded-lg bg-emerald-50/40 relative overflow-hidden">
                    <div className="absolute top-0 right-0 p-1 bg-emerald-700 text-white rounded-bl">
                      <Cpu className="w-3.5 h-3.5" />
                    </div>
                    
                    <h5 className="font-serif text-sm text-emerald-900 font-bold mb-1">Gemini AI Assistant</h5>
                    <p className="text-[11px] text-emerald-800 leading-normal mb-3">
                      Leverage multimodal intelligence to automatically extract serial tag details, categorize, and compile database forms.
                    </p>

                    <button
                      type="button"
                      onClick={triggerGeminiIdentification}
                      disabled={geminiLoading || (!uploadedImagePath && !uploadedPdfPath)}
                      className="w-full bg-[#2C3327] hover:bg-[#5A5A40] text-white py-2 rounded text-xs font-semibold transition-colors disabled:opacity-40 flex items-center justify-center space-x-2"
                    >
                      {geminiLoading ? (
                        <>
                          <RefreshCw className="w-3.5 h-3.5 animate-spin" />
                          <span>Gemini Reading File...</span>
                        </>
                      ) : (
                        <>
                          <Cpu className="w-3.5 h-3.5" />
                          <span>Ask Gemini to Auto-Fill</span>
                        </>
                      )}
                    </button>

                    {(!uploadedImagePath && !uploadedPdfPath) && (
                      <p className="text-[10px] text-gray-500 mt-1.5 italic text-center">
                        * Upload an image or PDF above to enable Gemini Smart Identification.
                      </p>
                    )}

                    {geminiFeedback && (
                      <div className="mt-3 p-2 bg-white rounded border border-emerald-200 text-[10px] text-emerald-800 whitespace-pre-wrap leading-normal font-mono">
                        {geminiFeedback}
                      </div>
                    )}
                  </div>
                </div>

                {/* CENTRAL CORE INFORMATION SUBMISSION (2 Cols) */}
                <div className="lg:col-span-2">
                  <form onSubmit={handleAssetSubmit} className="space-y-4">
                    <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                      <div>
                        <label className="block text-[10px] font-bold uppercase tracking-wider text-gray-500">TAG ID *</label>
                        <input
                          type="text"
                          required
                          value={fieldAssetId}
                          onChange={(e) => setFieldAssetId(e.target.value)}
                          className="mt-1 block w-full px-3 py-2 bg-[#FAF9F6] border border-[#D1D1C7] rounded text-xs font-semibold text-[#2D2D2A]"
                          placeholder="e.g. AST-9021"
                        />
                      </div>

                      <div>
                        <label className="block text-[10px] font-bold uppercase tracking-wider text-gray-500">QTY & Unit</label>
                        <div className="mt-1 flex space-x-1">
                          <input
                            type="number"
                            min="1"
                            required
                            value={fieldQty}
                            onChange={(e) => setFieldQty(e.target.value)}
                            className="block w-16 px-2 py-2 bg-[#FAF9F6] border border-[#D1D1C7] rounded text-xs font-semibold text-[#2D2D2A]"
                            placeholder="1"
                          />
                          <select
                            value={fieldQtyUnit}
                            onChange={(e) => setFieldQtyUnit(e.target.value)}
                            className="block flex-1 min-w-[70px] px-1 py-2 bg-[#FAF9F6] border border-[#D1D1C7] rounded text-xs font-semibold text-[#2D2D2A] focus:outline-none"
                          >
                            {QTY_UNITS.map(unit => (
                              <option key={unit} value={unit}>{unit}</option>
                            ))}
                          </select>
                        </div>
                      </div>

                      <div>
                        <label className="block text-[10px] font-bold uppercase tracking-wider text-gray-500">Equipment Serial Number</label>
                        <input
                          type="text"
                          value={fieldSerialNumber}
                          onChange={(e) => setFieldSerialNumber(e.target.value)}
                          className="mt-1 block w-full px-3 py-2 bg-[#FAF9F6] border border-[#D1D1C7] rounded text-xs text-[#2D2D2A]"
                          placeholder="e.g. SN-8921-X1"
                        />
                      </div>
                    </div>

                    <div>
                      <label className="block text-[10px] font-bold uppercase tracking-wider text-gray-500">Equipment Description *</label>
                      <input
                        type="text"
                        required
                        value={fieldDescription}
                        onChange={(e) => setFieldDescription(e.target.value)}
                        className="mt-1 block w-full px-3 py-2 bg-[#FAF9F6] border border-[#D1D1C7] rounded text-xs font-medium text-[#2D2D2A]"
                        placeholder="e.g. Fluke Calibration Standard Block Model X"
                      />
                    </div>

                    <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                      <div>
                        <div className="flex items-center justify-between">
                          <label className="block text-[10px] font-bold uppercase tracking-wider text-gray-500">Category Selection</label>
                          <div className="flex items-center space-x-2">
                            <button
                              type="button"
                              onClick={() => {
                                setIsAddingCategory(!isAddingCategory);
                                setIsManagingCategories(false);
                              }}
                              className="text-[10px] text-[#A6634B] hover:text-[#2C3327] font-semibold transition-colors focus:outline-none"
                            >
                              {isAddingCategory ? "Cancel Custom" : "+ Add Custom"}
                            </button>
                            {currentUser?.role === 'Admin' && (
                              <button
                                type="button"
                                onClick={() => {
                                  setIsManagingCategories(!isManagingCategories);
                                  setIsAddingCategory(false);
                                }}
                                className="text-[10px] text-red-600 hover:text-red-800 font-semibold transition-colors focus:outline-none"
                              >
                                {isManagingCategories ? "Done" : "🗑️ Manage"}
                              </button>
                            )}
                          </div>
                        </div>
                        {isAddingCategory ? (
                          <div className="mt-1 flex space-x-2">
                            <input
                              type="text"
                              value={newCustomCategory}
                              onChange={(e) => setNewCustomCategory(e.target.value)}
                              placeholder="New category name"
                              className="block flex-1 px-2.5 py-1.5 bg-[#FAF9F6] border border-[#D1D1C7] rounded text-xs text-[#2D2D2A] focus:ring-1 focus:ring-[#5A5A40] focus:outline-none font-medium"
                              autoFocus
                            />
                            <button
                              type="button"
                              onClick={handleAddCategory}
                              className="px-2.5 py-1.5 bg-[#2C3327] hover:bg-[#5A5A40] text-white rounded text-xs font-semibold transition-colors"
                            >
                              Add
                            </button>
                          </div>
                        ) : isManagingCategories ? (
                          <div className="mt-1 border border-[#D1D1C7] bg-[#FAF9F6] rounded p-2 max-h-36 overflow-y-auto space-y-1">
                            {categories.map(cat => (
                              <div key={cat} className="flex items-center justify-between py-1 px-2 hover:bg-gray-100 rounded text-xs text-[#2D2D2A] font-medium">
                                <span>{cat}</span>
                                <button
                                  type="button"
                                  onClick={(e) => {
                                    e.stopPropagation();
                                    e.preventDefault();
                                    handleDeleteCategory(cat);
                                  }}
                                  className="text-red-500 hover:text-red-700 transition-colors p-1 rounded focus:outline-none flex items-center justify-center"
                                  title={`Delete category: ${cat}`}
                                >
                                  <Trash2 className="w-3.5 h-3.5 pointer-events-none" />
                                </button>
                              </div>
                            ))}
                          </div>
                        ) : (
                          <select
                            value={fieldCategory}
                            onChange={(e) => setFieldCategory(e.target.value)}
                            className="mt-1 block w-full px-2 py-2 bg-[#FAF9F6] border border-[#D1D1C7] rounded text-xs text-[#2D2D2A]"
                          >
                            {categories.map(cat => (
                              <option key={cat} value={cat}>{cat}</option>
                            ))}
                          </select>
                        )}
                      </div>

                      <div>
                        <label className="block text-[10px] font-bold uppercase tracking-wider text-gray-500">Active Operational Status</label>
                        <select
                          value={fieldStatus}
                          onChange={(e) => setFieldStatus(e.target.value)}
                          className="mt-1 block w-full px-2 py-2 bg-[#FAF9F6] border border-[#D1D1C7] rounded text-xs text-[#2D2D2A]"
                        >
                          {STATUSES.map(stat => (
                            <option key={stat} value={stat}>{stat}</option>
                          ))}
                        </select>
                      </div>

                      <div>
                        <label className="block text-[10px] font-bold uppercase tracking-wider text-gray-500">Current Location</label>
                        <input
                          type="text"
                          value={fieldLocation}
                          onChange={(e) => setFieldLocation(e.target.value)}
                          className="mt-1 block w-full px-3 py-2 bg-[#FAF9F6] border border-[#D1D1C7] rounded text-xs text-[#2D2D2A]"
                          placeholder="e.g. Calibration Room B"
                        />
                      </div>
                    </div>

                    <div className="grid grid-cols-1 md:grid-cols-4 gap-4 border-t border-dashed border-[#D1D1C7] pt-4">
                      <div>
                        <label className="block text-[10px] font-bold uppercase tracking-wider text-gray-500">Assigned Technician</label>
                        <select
                          value={fieldTechnician}
                          onChange={(e) => setFieldTechnician(e.target.value)}
                          className="mt-1 block w-full px-3 py-2 bg-[#FAF9F6] border border-[#D1D1C7] rounded text-xs text-[#2D2D2A] focus:outline-none focus:ring-1 focus:ring-[#5A5A40]"
                        >
                          <option value="">— Unassigned —</option>
                          {users.map((u) => (
                            <option key={u.email} value={u.email}>
                              {u.name ? `${u.name} (${u.email})` : u.email}
                            </option>
                          ))}
                          {fieldTechnician && !users.some(u => u.email.toLowerCase() === fieldTechnician.toLowerCase()) && (
                            <option value={fieldTechnician}>{fieldTechnician}</option>
                          )}
                        </select>
                        <p className="text-[9px] text-gray-400 mt-1">Select from registered system users</p>
                      </div>

                      <div>
                        <label className="block text-[10px] font-bold uppercase tracking-wider text-gray-500">Service Order (SO)</label>
                        <input
                          type="text"
                          value={fieldServiceOrder}
                          onChange={(e) => setFieldServiceOrder(e.target.value)}
                          className="mt-1 block w-full px-3 py-2 bg-[#FAF9F6] border border-[#D1D1C7] rounded text-xs text-[#2D2D2A]"
                          placeholder="e.g. SO-2026-90"
                        />
                      </div>

                      <div>
                        <label className="block text-[10px] font-bold uppercase tracking-wider text-gray-500">Calibration Due Date</label>
                        <input
                          type="date"
                          value={fieldCalibrationDueDate}
                          onChange={(e) => setFieldCalibrationDueDate(e.target.value)}
                          className="mt-1 block w-full px-3 py-1.5 bg-[#FAF9F6] border border-[#D1D1C7] rounded text-xs text-[#2D2D2A]"
                        />
                      </div>

                      <div>
                        <label className="block text-[10px] font-bold uppercase tracking-wider text-gray-500">Last Inspection Date</label>
                        <input
                          type="date"
                          value={fieldLastInspectionDate}
                          onChange={(e) => setFieldLastInspectionDate(e.target.value)}
                          className="mt-1 block w-full px-3 py-1.5 bg-[#FAF9F6] border border-[#D1D1C7] rounded text-xs text-[#2D2D2A]"
                        />
                      </div>
                    </div>

                    <div className="grid grid-cols-1 md:grid-cols-3 gap-4 border-t border-dashed border-[#D1D1C7] pt-4">
                      <div>
                        <label className="block text-[10px] font-bold uppercase tracking-wider text-gray-500">Check-Out Date</label>
                        <input
                          type="date"
                          value={fieldCheckOutDate}
                          onChange={(e) => setFieldCheckOutDate(e.target.value)}
                          className="mt-1 block w-full px-3 py-1.5 bg-[#FAF9F6] border border-[#D1D1C7] rounded text-xs text-[#2D2D2A]"
                        />
                      </div>

                      <div>
                        <label className="block text-[10px] font-bold uppercase tracking-wider text-gray-500">Expected Return Date</label>
                        <input
                          type="date"
                          value={fieldExpectedReturnDate}
                          onChange={(e) => setFieldExpectedReturnDate(e.target.value)}
                          className="mt-1 block w-full px-3 py-1.5 bg-[#FAF9F6] border border-[#D1D1C7] rounded text-xs text-[#2D2D2A]"
                        />
                      </div>

                      <div>
                        <label className="block text-[10px] font-bold uppercase tracking-wider text-gray-500">Actual Return Date</label>
                        <input
                          type="date"
                          value={fieldActualReturnDate}
                          onChange={(e) => setFieldActualReturnDate(e.target.value)}
                          className="mt-1 block w-full px-3 py-1.5 bg-[#FAF9F6] border border-[#D1D1C7] rounded text-xs text-[#2D2D2A]"
                        />
                      </div>
                    </div>

                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                      <div>
                        <label className="block text-[10px] font-bold uppercase tracking-wider text-gray-500">Physical Condition (Out)</label>
                        <select
                          value={fieldConditionOut}
                          onChange={(e) => setFieldConditionOut(e.target.value)}
                          className="mt-1 block w-full px-2 py-2 bg-[#FAF9F6] border border-[#D1D1C7] rounded text-xs text-[#2D2D2A]"
                        >
                          {CONDITIONS.map(cond => (
                            <option key={cond} value={cond}>{cond}</option>
                          ))}
                        </select>
                      </div>

                      <div>
                        <label className="block text-[10px] font-bold uppercase tracking-wider text-gray-500">Physical Condition (In)</label>
                        <select
                          value={fieldConditionIn}
                          onChange={(e) => setFieldConditionIn(e.target.value)}
                          className="mt-1 block w-full px-2 py-2 bg-[#FAF9F6] border border-[#D1D1C7] rounded text-xs text-[#2D2D2A]"
                        >
                          <option value="">-- Select Condition In --</option>
                          {CONDITIONS.map(cond => (
                            <option key={cond} value={cond}>{cond}</option>
                          ))}
                        </select>
                      </div>
                    </div>

                    <div>
                      <label className="block text-[10px] font-bold uppercase tracking-wider text-gray-500">Operation & Technical Notes</label>
                      <textarea
                        value={fieldNotes}
                        onChange={(e) => setFieldNotes(e.target.value)}
                        rows={3}
                        className="mt-1 block w-full px-3 py-2 bg-[#FAF9F6] border border-[#D1D1C7] rounded text-xs text-[#2D2D2A] font-mono whitespace-pre-wrap leading-relaxed"
                        placeholder="Write dynamic specs, diagnostic indicators, or service remarks here..."
                      />
                    </div>

                    <div className="pt-2">
                      <label className="block text-[10px] font-bold uppercase tracking-wider text-gray-500 mb-2">Additional Asset Images</label>
                      
                      {/* Grid for existing additional images */}
                      {fieldAdditionalImages.length > 0 && (
                        <div className="grid grid-cols-3 sm:grid-cols-4 md:grid-cols-5 gap-2 mb-3">
                          {fieldAdditionalImages.map((imgUrl, idx) => (
                            <div key={idx} className="relative group aspect-square rounded border border-gray-200 overflow-hidden shadow-sm">
                              <img 
                                src={imgUrl} 
                                alt={`Additional Asset Image ${idx + 1}`} 
                                className="w-full h-full object-cover cursor-pointer hover:opacity-80 transition-opacity"
                                onClick={() => setEnlargedImage(imgUrl)}
                              />
                              <button 
                                type="button"
                                onClick={(e) => {
                                  e.stopPropagation();
                                  setFieldAdditionalImages(prev => prev.filter((_, i) => i !== idx));
                                }}
                                className="absolute top-1 right-1 bg-red-500 text-white rounded-full p-1 opacity-0 group-hover:opacity-100 transition-opacity"
                                title="Remove Image"
                              >
                                <X className="w-3 h-3" />
                              </button>
                            </div>
                          ))}
                        </div>
                      )}

                      {/* Controls for adding new images */}
                      <div className="flex flex-col sm:flex-row gap-2">
                        <input
                          type="file"
                          ref={multipleFileInputRef}
                          onChange={(e) => {
                            if (e.target.files) {
                              for (let i = 0; i < e.target.files.length; i++) {
                                handleFileUpload(e.target.files[i], 'additional-image');
                              }
                            }
                          }}
                          className="hidden"
                          accept="image/*"
                          multiple
                        />
                        <input
                          type="file"
                          ref={multipleCameraInputRef}
                          onChange={(e) => {
                            if (e.target.files) {
                              for (let i = 0; i < e.target.files.length; i++) {
                                handleFileUpload(e.target.files[i], 'additional-image');
                              }
                            }
                          }}
                          className="hidden"
                          accept="image/*"
                          capture="environment"
                          multiple
                        />
                        <button
                          type="button"
                          onClick={() => multipleFileInputRef.current?.click()}
                          className="flex-1 flex items-center justify-center space-x-2 border-2 border-dashed border-[#D1D1C7] hover:border-[#5A5A40] hover:bg-gray-50 rounded-lg p-3 text-xs font-semibold text-gray-600 transition-colors"
                        >
                          <Image className="w-4 h-4" />
                          <span>Upload Images</span>
                        </button>
                        <button
                          type="button"
                          onClick={() => multipleCameraInputRef.current?.click()}
                          className="flex-1 flex items-center justify-center space-x-2 bg-[#2C3327] hover:bg-[#5A5A40] text-white rounded-lg p-3 text-xs font-semibold transition-colors"
                        >
                          <Camera className="w-4 h-4" />
                          <span>Take Photo</span>
                        </button>
                      </div>
                    </div>

                    <div className="flex items-center justify-end space-x-3 pt-3 border-t border-[#D1D1C7]">
                      {editingAsset && (
                        <button
                          type="button"
                          onClick={() => {
                            setSingleAssetReportData(editingAsset);
                            setIsSingleAssetReportOpen(true);
                          }}
                          className="mr-auto px-4 py-2 bg-white hover:bg-[#FAF9F6] text-[#A6634B] border border-[#A6634B]/40 hover:border-[#A6634B] rounded text-xs font-semibold transition-colors flex items-center space-x-1.5"
                          title="Generate a print-optimized PDF registry card for this asset"
                        >
                          <Printer className="w-3.5 h-3.5" />
                          <span>Print Asset PDF</span>
                        </button>
                      )}

                      <button
                        type="button"
                        onClick={handleCloseForm}
                        className="px-4 py-2 bg-[#FAF9F6] hover:bg-gray-100 text-gray-700 rounded text-xs font-semibold border border-[#D1D1C7] transition-colors"
                      >
                        Cancel
                      </button>

                      <button
                        type="submit"
                        disabled={formLoading}
                        className="px-6 py-2 bg-[#2C3327] hover:bg-[#5A5A40] text-white rounded text-xs font-semibold transition-colors flex items-center space-x-2"
                      >
                        {formLoading ? (
                          <>
                            <RefreshCw className="w-3.5 h-3.5 animate-spin" />
                            <span>Saving File...</span>
                          </>
                        ) : (
                          <span>Save</span>
                        )}
                      </button>
                    </div>
                  </form>
                </div>
              </div>

              {/* DYNAMIC COMMENTS AREA (Only available for existing assets) */}
              {editingAsset && (
                <div className="border-t border-[#D1D1C7] pt-6 mt-6">
                  <div className="flex items-center space-x-2 mb-4">
                    <MessageSquare className="w-5 h-5 text-[#2C3327]" />
                    <h4 className="font-serif text-lg text-[#2C3327] font-semibold">Technical Log Comments</h4>
                  </div>

                  <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                    {/* Comments Feed list */}
                    <div className="md:col-span-2 space-y-3 max-h-[300px] overflow-y-auto pr-3">
                      {(!editingAsset.comments || editingAsset.comments.length === 0) ? (
                        <p className="text-xs text-gray-400 italic py-6">No previous maintenance notes or comments logged.</p>
                      ) : (
                        editingAsset.comments.map(c => (
                          <div key={c.id} className="p-3 bg-[#FAF9F6] rounded border border-[#D1D1C7] text-xs space-y-1">
                            <div className="flex items-center justify-between">
                              <span className="font-bold text-[#2C3327]">{c.userName} ({c.userEmail})</span>
                              <div className="flex items-center space-x-2">
                                <span className="text-[10px] text-gray-500 font-mono">
                                  {new Date(c.createdAt).toLocaleString()}
                                </span>
                                {currentUser.role === 'Admin' && (
                                  <button
                                    onClick={() => handleDeleteComment(editingAsset.id, c.id)}
                                    className="text-[#A6634B] hover:text-red-700 transition-colors ml-1"
                                    title="Delete this comment log"
                                  >
                                    <Trash2 className="w-3.5 h-3.5 inline" />
                                  </button>
                                )}
                              </div>
                            </div>
                            <p className="text-gray-700 leading-relaxed font-mono whitespace-pre-wrap text-[11px] bg-white p-2 rounded border border-gray-100 mt-1">
                              {c.commentText}
                            </p>
                          </div>
                        ))
                      )}
                    </div>

                    {/* Add Comment input */}
                    <div className="md:col-span-1 bg-[#FAF9F6]/50 p-4 rounded border border-[#D1D1C7]">
                      <h5 className="font-bold text-xs uppercase tracking-wider text-[#2C3327] mb-2">
                        Add log comment
                      </h5>
                      <form onSubmit={(e) => handleAddComment(editingAsset.id, e)} className="space-y-3">
                        <textarea
                          required
                          value={commentText}
                          onChange={(e) => setCommentText(e.target.value)}
                          placeholder="Log calibration updates, return verification notes, or condition remarks..."
                          rows={3}
                          className="w-full p-2 bg-white border border-[#D1D1C7] rounded text-xs text-[#2D2D2A]"
                        />
                        <button
                          type="submit"
                          disabled={commentLoading || !commentText.trim()}
                          className="w-full py-1.5 bg-[#2C3327] hover:bg-[#5A5A40] text-white rounded text-xs font-semibold transition-colors disabled:opacity-40"
                        >
                          {commentLoading ? 'Saving...' : 'Add Log Comment'}
                        </button>
                      </form>
                      <p className="text-[10px] text-gray-500 mt-2 leading-relaxed">
                        Authorized users can record dynamic comments. Only system administrators have rights to delete comments logs.
                      </p>
                    </div>
                  </div>
                </div>
              )}

            </div>
          </div>
        </div>
      )}

      {/* PRINT OPTIMIZED PDF / REPORT GENERATOR PREVIEW */}
      {isReportOpen && (
        <div className="fixed inset-0 bg-black/70 flex items-center justify-center p-4 z-50 overflow-y-auto print-modal-backdrop">
          <div className="bg-white rounded-xl shadow-2xl w-full max-w-5xl max-h-[90vh] flex flex-col overflow-hidden">
            {/* Modal Header */}
            <div className="bg-[#2C3327] text-white p-4 flex items-center justify-between no-print">
              <div>
                <h3 className="font-serif text-lg italic text-white">Central Inventory Database PDF Report Generator</h3>
                <p className="text-[10px] text-white/70">Optimized for standard corporate printing & landscape layout export</p>
              </div>
              <button onClick={() => setIsReportOpen(false)} className="text-white hover:text-[#D1D1C7]">
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Preview Document Area */}
            <div className="flex-1 overflow-y-auto p-8 bg-gray-100">
              <div id="printable-report" className="bg-white p-10 max-w-4xl mx-auto shadow-sm border border-gray-300 print-container">
                {/* Header */}
                <div className="flex justify-between items-start border-b-2 border-[#2C3327] pb-6">
                  <div>
                    {settings.logo ? <img src={settings.logo} alt="Logo" className="h-10 object-contain mb-2" /> : <h1 className="font-serif text-3xl italic text-[#2C3327] tracking-tight">Enset Asset Tracking</h1>}
                    <p className="text-xs uppercase tracking-widest text-[#2C3327]/60 font-mono mt-0.5">
                      Asset Control & Corporate Inventory Report
                    </p>
                    <p className="text-[10px] text-gray-500 mt-2 font-mono">
                      Generated at: {new Date().toLocaleString()}
                    </p>
                  </div>
                  <div className="text-right text-xs space-y-1 font-mono">
                    <p><strong>System Domain:</strong> ensetcorp.my</p>
                    <p><strong>Active Operator:</strong> {currentUser.name}</p>
                    <p><strong>Total Assets Listed:</strong> {filteredAssets.length}</p>
                  </div>
                </div>

                {/* Database Metrics Dashboard */}
                <div className="grid grid-cols-4 gap-4 my-6 text-xs">
                  <div className="p-3 bg-gray-50 border border-gray-200 rounded">
                    <span className="text-[10px] text-gray-500 block uppercase font-bold tracking-wider">Total Assets</span>
                    <strong className="text-lg text-[#2C3327] font-serif">{filteredAssets.length}</strong>
                  </div>
                  <div className="p-3 bg-gray-50 border border-gray-200 rounded">
                    <span className="text-[10px] text-gray-500 block uppercase font-bold tracking-wider">Available</span>
                    <strong className="text-lg text-green-700 font-serif">
                      {filteredAssets.filter(a => a.status === 'Available').length}
                    </strong>
                  </div>
                  <div className="p-3 bg-gray-50 border border-gray-200 rounded">
                    <span className="text-[10px] text-gray-500 block uppercase font-bold tracking-wider">Checked Out</span>
                    <strong className="text-lg text-blue-700 font-serif">
                      {filteredAssets.filter(a => a.status === 'Checked Out').length}
                    </strong>
                  </div>
                  <div className="p-3 bg-gray-50 border border-gray-200 rounded">
                    <span className="text-[10px] text-gray-500 block uppercase font-bold tracking-wider">Overdue Returns</span>
                    <strong className="text-lg text-[#A6634B] font-serif">
                      {filteredAssets.filter(a => {
                        if (a.status !== 'Checked Out' || !a.expectedReturnDate) return false;
                        return new Date(a.expectedReturnDate) < new Date();
                      }).length}
                    </strong>
                  </div>
                </div>

                {/* Filters metadata block */}
                <div className="bg-linen/40 p-3 rounded border border-[#D1D1C7] text-[10px] font-mono text-gray-600 mb-6 flex justify-between">
                  <span>Category: <strong>{selectedCategory}</strong></span>
                  <span>Status: <strong>{selectedStatus}</strong></span>
                  <span>Location: <strong>{selectedLocation}</strong></span>
                  <span>Search: <strong>{searchTerm || 'None'}</strong></span>
                </div>

                {/* Detailed Table Grid */}
                <div className="border border-gray-300 rounded overflow-hidden">
                  <table className="w-full text-left text-[11px] border-collapse">
                    <thead>
                      <tr className="bg-gray-100 border-b border-gray-300 font-bold h-9">
                        <th className="pl-3 w-20">Asset ID</th>
                        <th className="w-16">QTY</th>
                        <th className="w-48">Description & SN</th>
                        <th className="w-24">Category</th>
                        <th className="w-24">Location</th>
                        <th className="w-24">Status</th>
                        <th className="w-32">Assigned Tech</th>
                        <th className="w-24">Expected Return</th>
                        <th className="pr-3">Notes</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-gray-200">
                      {filteredAssets.map(asset => {
                        const isOverdue = asset.status === 'Checked Out' && asset.expectedReturnDate && new Date(asset.expectedReturnDate) < new Date();
                        return (
                          <tr key={asset.id} className={`h-11 ${isOverdue ? 'bg-red-50' : ''}`}>
                            <td className="pl-3 font-mono font-semibold">{asset.assetId}</td>
                            <td className="font-mono text-gray-700">{asset.qty !== undefined ? asset.qty : 1} {asset.qtyUnit || 'Unit'}</td>
                            <td>
                              <div className="font-semibold">{asset.description}</div>
                              <div className="text-[9px] text-gray-500 font-mono">S/N: {asset.serialNumber || 'N/A'}</div>
                            </td>
                            <td>{asset.category}</td>
                            <td>{asset.location || 'Warehouse'}</td>
                            <td>
                              <span className={`font-semibold uppercase tracking-wider text-[9px] ${
                                asset.status === 'Available' ? 'text-green-700' :
                                asset.status === 'Checked Out' ? (isOverdue ? 'text-[#A6634B]' : 'text-blue-700') :
                                asset.status === 'Inspection Pending' ? 'text-purple-700' :
                                'text-gray-700'
                              }`}>
                                {isOverdue ? 'Overdue Return' : asset.status}
                              </span>
                            </td>
                            <td>{asset.technician || '—'}</td>
                            <td className="font-mono text-gray-600">{asset.expectedReturnDate || 'N/A'}</td>
                            <td className="pr-3 text-gray-500 text-[10px] truncate max-w-[150px]" title={asset.notes}>
                              {asset.notes || '—'}
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>

                {/* System legal disclaimer / Verification seal */}
                <div className="mt-12 pt-6 border-t border-gray-300 flex justify-between text-[10px] text-gray-400 font-mono">
                  <div>
                    <p>© EnsetCorp Central Asset Database System</p>
                    <p>All database logs are cryptographically tracked.</p>
                  </div>
                  <div className="text-right">
                    <p className="font-bold">Authorized Signature Verification Seal</p>
                    <div className="h-10 w-44 mt-1 border border-dashed border-gray-300 bg-gray-50 flex items-center justify-center text-gray-300">
                      [ System Seal ]
                    </div>
                  </div>
                </div>
              </div>
            </div>

            {/* Action Bar */}
            <div className="p-4 bg-gray-50 border-t border-gray-200 flex items-center justify-end space-x-3 shrink-0 no-print">
              <button
                onClick={() => setIsReportOpen(false)}
                className="px-4 py-2 bg-white border border-gray-300 text-gray-700 text-xs font-semibold rounded hover:bg-gray-50 transition-colors"
              >
                Close Report
              </button>

              <button
                onClick={() => sendReportViaEmail(filteredAssets, false)}
                disabled={emailSending}
                className="px-6 py-2 bg-[#FAF9F6] border border-[#D1D1C7] hover:bg-gray-100 text-gray-700 text-xs font-semibold rounded flex items-center space-x-2 transition-colors disabled:opacity-50"
              >
                <Mail className="w-3.5 h-3.5" />
                <span>{emailSending ? 'Sending...' : 'Send via Email'}</span>
              </button>

              <button
                onClick={() => window.print()}
                className="px-6 py-2 bg-[#2C3327] hover:bg-[#5A5A40] text-white text-xs font-semibold rounded flex items-center space-x-2 shadow transition-colors"
              >
                <Printer className="w-3.5 h-3.5" />
                <span>Print Document / Save to PDF</span>
              </button>
            </div>
          </div>
        </div>
      )}

      {/* SINGLE ASSET PRINT OPTIMIZED PDF / REPORT GENERATOR PREVIEW */}
      {isSingleAssetReportOpen && singleAssetReportData && (
        <div className="fixed inset-0 bg-black/70 flex items-center justify-center p-4 z-50 overflow-y-auto print-modal-backdrop">
          <div className="bg-white rounded-xl shadow-2xl w-full max-w-4xl max-h-[90vh] flex flex-col overflow-hidden">
            {/* Modal Header */}
            <div className="bg-[#2C3327] text-white p-4 flex items-center justify-between no-print shrink-0">
              <div>
                <h3 className="font-serif text-lg italic text-white">Asset Registry File PDF Report Generator</h3>
                <p className="text-[10px] text-white/70">Optimized for standard corporate printing & landscape layout export</p>
              </div>
              <button onClick={() => setIsSingleAssetReportOpen(false)} className="text-white hover:text-[#D1D1C7]">
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Preview Document Area */}
            <div className="flex-1 overflow-y-auto p-8 bg-gray-100">
              <div id="printable-single-asset" className="bg-white p-10 max-w-3xl mx-auto shadow-sm border border-gray-300 print-container">
                {/* Header */}
                <div className="flex justify-between items-start border-b-2 border-[#2C3327] pb-6">
                  <div>
                    <h1 className="font-serif text-3xl italic text-[#2C3327] tracking-tight">Enset Asset Registry</h1>
                    <p className="text-xs uppercase tracking-widest text-[#2C3327]/60 font-mono mt-0.5">
                      Individual Asset Control & Technical Registry File
                    </p>
                    <p className="text-[10px] text-gray-500 mt-2 font-mono">
                      Report Generated: {new Date().toLocaleString()}
                    </p>
                  </div>
                  <div className="text-right text-xs space-y-1 font-mono">
                    <p><strong>System Domain:</strong> ensetcorp.my</p>
                    <p><strong>Database Key:</strong> {singleAssetReportData.id}</p>
                    <p><strong>Active Operator:</strong> {currentUser.name}</p>
                  </div>
                </div>

                {/* Core Identification Block */}
                <div className="my-6">
                  <h4 className="text-xs font-bold uppercase tracking-wider text-[#2C3327] border-b border-gray-200 pb-1.5 mb-3 font-serif">
                    1. Asset Identification Tag
                  </h4>
                  <div className="grid grid-cols-1 md:grid-cols-12 gap-6 items-start">
                    {/* Details Column */}
                    <div className="md:col-span-8 grid grid-cols-2 gap-y-3 gap-x-4 text-xs">
                      <div>
                        <span className="text-[10px] text-gray-500 block uppercase font-bold tracking-wider">Asset ID</span>
                        <strong className="text-sm font-mono text-[#2C3327]">{singleAssetReportData.assetId}</strong>
                      </div>
                      <div>
                        <span className="text-[10px] text-gray-500 block uppercase font-bold tracking-wider">Equipment Serial Number</span>
                        <strong className="text-sm font-mono text-[#2C3327]">{singleAssetReportData.serialNumber || '—'}</strong>
                      </div>
                      <div className="col-span-2">
                        <span className="text-[10px] text-gray-500 block uppercase font-bold tracking-wider">Equipment Description</span>
                        <strong className="text-sm text-[#2C3327] font-medium">{singleAssetReportData.description}</strong>
                      </div>
                      <div>
                        <span className="text-[10px] text-gray-500 block uppercase font-bold tracking-wider">Category Selection</span>
                        <span className="text-xs font-semibold text-gray-700 bg-gray-100 px-2 py-0.5 rounded inline-block mt-0.5">{singleAssetReportData.category}</span>
                      </div>
                      <div>
                        <span className="text-[10px] text-gray-500 block uppercase font-bold tracking-wider">QTY & Unit</span>
                        <strong className="text-xs text-gray-700 font-mono">{singleAssetReportData.qty !== undefined ? singleAssetReportData.qty : 1} {singleAssetReportData.qtyUnit || 'Unit'}</strong>
                      </div>
                    </div>

                    {/* Image Column */}
                    <div className="md:col-span-4">
                      {singleAssetReportData.imagePath ? (
                        <div className="border border-gray-200 rounded p-1 bg-gray-50">
                          <img 
                            src={singleAssetReportData.imagePath} 
                            alt="Asset Tag" 
                            className="max-h-28 mx-auto object-contain rounded"
                            referrerPolicy="no-referrer"
                          />
                        </div>
                      ) : (
                        <div className="border border-dashed border-gray-300 rounded p-4 text-center text-gray-400 text-[10px] flex flex-col justify-center items-center h-28 bg-gray-50">
                          <Image className="w-6 h-6 text-gray-300 mb-1" />
                          <span>No Image Tag Attached</span>
                        </div>
                      )}
                    </div>
                  </div>
                </div>

                {/* Operations & Logistics Block */}
                <div className="my-6">
                  <h4 className="text-xs font-bold uppercase tracking-wider text-[#2C3327] border-b border-gray-200 pb-1.5 mb-3 font-serif">
                    2. Status & Assignment Logistics
                  </h4>
                  <div className="grid grid-cols-3 gap-4 text-xs">
                    <div className="p-3 bg-gray-50 border border-gray-200 rounded">
                      <span className="text-[10px] text-gray-500 block uppercase font-bold tracking-wider">Operational Status</span>
                      <strong className={`text-xs uppercase tracking-wider font-semibold ${
                        singleAssetReportData.status === 'Available' ? 'text-green-700' :
                        singleAssetReportData.status === 'Checked Out' ? 'text-blue-700' :
                        singleAssetReportData.status === 'Inspection Pending' ? 'text-purple-700' :
                        'text-gray-700'
                      }`}>
                        {singleAssetReportData.status}
                      </strong>
                    </div>
                    <div className="p-3 bg-gray-50 border border-gray-200 rounded">
                      <span className="text-[10px] text-gray-500 block uppercase font-bold tracking-wider">Current Location</span>
                      <strong className="text-xs text-gray-700 font-medium">{singleAssetReportData.location || '—'}</strong>
                    </div>
                    <div className="p-3 bg-gray-50 border border-gray-200 rounded">
                      <span className="text-[10px] text-gray-500 block uppercase font-bold tracking-wider">Assigned Technician</span>
                      <strong className="text-xs text-gray-700 font-mono">{singleAssetReportData.technician || '—'}</strong>
                    </div>

                    <div className="p-3 bg-gray-50 border border-gray-200 rounded">
                      <span className="text-[10px] text-gray-500 block uppercase font-bold tracking-wider">Service Order (SO)</span>
                      <strong className="text-xs text-gray-700 font-mono">{singleAssetReportData.serviceOrder || '—'}</strong>
                    </div>
                    <div className="p-3 bg-gray-50 border border-gray-200 rounded">
                      <span className="text-[10px] text-gray-500 block uppercase font-bold tracking-wider">Calibration Due Date</span>
                      <strong className="text-xs text-red-700 font-mono">{singleAssetReportData.calibrationDueDate || '—'}</strong>
                    </div>
                    <div className="p-3 bg-gray-50 border border-gray-200 rounded">
                      <span className="text-[10px] text-gray-500 block uppercase font-bold tracking-wider">Last Inspection Date</span>
                      <strong className="text-xs text-gray-700 font-mono">{singleAssetReportData.lastInspectionDate || '—'}</strong>
                    </div>
                  </div>
                </div>

                {/* Circulation Timeline & Conditions */}
                <div className="my-6">
                  <h4 className="text-xs font-bold uppercase tracking-wider text-[#2C3327] border-b border-gray-200 pb-1.5 mb-3 font-serif">
                    3. Check-Out / Circulation Log
                  </h4>
                  <div className="grid grid-cols-4 gap-4 text-xs">
                    <div>
                      <span className="text-[10px] text-gray-500 block uppercase font-bold tracking-wider">Check-Out Date</span>
                      <span className="text-xs font-mono">{singleAssetReportData.checkOutDate || '—'}</span>
                    </div>
                    <div>
                      <span className="text-[10px] text-gray-500 block uppercase font-bold tracking-wider">Expected Return</span>
                      <span className="text-xs font-mono">{singleAssetReportData.expectedReturnDate || '—'}</span>
                    </div>
                    <div>
                      <span className="text-[10px] text-gray-500 block uppercase font-bold tracking-wider">Actual Return</span>
                      <span className="text-xs font-mono">{singleAssetReportData.actualReturnDate || '—'}</span>
                    </div>
                    <div>
                      <span className="text-[10px] text-gray-500 block uppercase font-bold tracking-wider">Condition Status</span>
                      <span className="text-xs font-semibold">
                        Out: <span className="font-normal font-mono">{singleAssetReportData.conditionOut || '—'}</span> • In: <span className="font-normal font-mono">{singleAssetReportData.conditionIn || '—'}</span>
                      </span>
                    </div>
                  </div>
                </div>

                {/* Technical Specs & Notes Section */}
                <div className="my-6">
                  <h4 className="text-xs font-bold uppercase tracking-wider text-[#2C3327] border-b border-gray-200 pb-1.5 mb-2 font-serif">
                    4. Operations & Technical Notes
                  </h4>
                  <div className="p-3 bg-gray-50 border border-gray-200 rounded text-xs font-mono whitespace-pre-wrap leading-relaxed text-gray-700 min-h-[60px]">
                    {singleAssetReportData.notes || 'No operational specifications, active notes, or technical comments annotated.'}
                  </div>
                </div>

                {/* Technical Log Comments Feed */}
                <div className="my-6">
                  <h4 className="text-xs font-bold uppercase tracking-wider text-[#2C3327] border-b border-gray-200 pb-1.5 mb-3 font-serif">
                    5. Chronological Maintenance & System Logs
                  </h4>
                  {(!singleAssetReportData.comments || singleAssetReportData.comments.length === 0) ? (
                    <p className="text-xs text-gray-400 italic font-mono bg-gray-50 p-3 rounded text-center border border-gray-200">
                      No previous maintenance logs, audit notes, or comment entries recorded in the database.
                    </p>
                  ) : (
                    <div className="border border-gray-200 rounded overflow-hidden">
                      <table className="w-full text-left text-[11px] border-collapse font-mono">
                        <thead>
                          <tr className="bg-gray-50 border-b border-gray-200 font-bold h-8 text-gray-600">
                            <th className="pl-3 w-40">Timestamp</th>
                            <th className="w-48">Operator</th>
                            <th className="pr-3">Technical Log Comment Details</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-gray-100">
                          {singleAssetReportData.comments.map(c => (
                            <tr key={c.id} className="h-9 align-top">
                              <td className="pl-3 pt-2 text-[10px] text-gray-500">
                                {new Date(c.createdAt).toLocaleString()}
                              </td>
                              <td className="pt-2 font-semibold text-gray-700 truncate max-w-[150px]" title={`${c.userName} (${c.userEmail})`}>
                                {c.userName || c.userEmail}
                              </td>
                              <td className="pr-3 pt-2 pb-2 text-gray-600 whitespace-pre-wrap leading-normal text-[10px]">
                                {c.commentText}
                              </td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  )}
                </div>

                {/* System legal disclaimer / Verification seal */}
                <div className="mt-12 pt-6 border-t border-gray-300 flex justify-between text-[10px] text-gray-400 font-mono">
                  <div>
                    <p>© EnsetCorp Central Asset Database System</p>
                    <p>Document securely generated and signed via dev portal.</p>
                  </div>
                  <div className="text-right">
                    <p className="font-bold">Authorized Signature Verification Seal</p>
                    <div className="h-10 w-44 mt-1 border border-dashed border-gray-300 bg-gray-50 flex items-center justify-center text-gray-300">
                      [ System Seal ]
                    </div>
                  </div>
                </div>
              </div>
            </div>

            {/* Action Bar */}
            <div className="p-4 bg-gray-50 border-t border-gray-200 flex items-center justify-end space-x-3 shrink-0 no-print">
              <button
                onClick={() => setIsSingleAssetReportOpen(false)}
                className="px-4 py-2 bg-white border border-gray-300 text-gray-700 text-xs font-semibold rounded hover:bg-gray-50 transition-colors"
              >
                Close Report
              </button>

              <button
                onClick={() => sendReportViaEmail(singleAssetReportData, true)}
                disabled={emailSending}
                className="px-6 py-2 bg-[#FAF9F6] border border-[#D1D1C7] hover:bg-gray-100 text-gray-700 text-xs font-semibold rounded flex items-center space-x-2 transition-colors disabled:opacity-50"
              >
                <Mail className="w-3.5 h-3.5" />
                <span>{emailSending ? 'Sending...' : 'Send via Email'}</span>
              </button>

              <button
                onClick={() => window.print()}
                className="px-6 py-2 bg-[#A6634B] hover:bg-[#2C3327] text-white text-xs font-semibold rounded flex items-center space-x-2 shadow transition-colors"
              >
                <Printer className="w-3.5 h-3.5" />
                <span>Print Document / Save to PDF</span>
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ENLARGED IMAGE MODAL */}
      {enlargedImage && (
        <div 
          className="fixed inset-0 bg-black/90 flex items-center justify-center p-4 z-[100] no-print cursor-zoom-out"
          onClick={() => setEnlargedImage(null)}
        >
          <div className="relative max-w-5xl max-h-[90vh] flex flex-col items-center">
            <button 
              onClick={(e) => { e.stopPropagation(); setEnlargedImage(null); }}
              className="absolute -top-10 right-0 text-white hover:text-gray-300 p-2"
            >
              <X className="w-8 h-8" />
            </button>
            <img 
              src={enlargedImage} 
              alt="Enlarged Asset" 
              className="max-w-full max-h-[85vh] object-contain rounded border border-white/20 shadow-2xl"
              onClick={(e) => e.stopPropagation()}
            />
          </div>
        </div>
      )}

    </div>
  );
}
