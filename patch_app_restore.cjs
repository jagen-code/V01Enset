const fs = require('fs');
let code = fs.readFileSync('src/App.tsx', 'utf8');

const restoreCode = `
  const [restoreLoading, setRestoreLoading] = useState(false);
  const [driveBackupsCount, setDriveBackupsCount] = useState<number | null>(null);

  const fetchDriveBackupsCount = async () => {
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
    try {
      const res = await fetch('https://www.googleapis.com/drive/v3/files?q=' + encodeURIComponent('name contains "Enset_DB_Backup_"'), {
        headers: { Authorization: \`Bearer \${token}\` }
      });
      if (res.ok) {
        const data = await res.json();
        setDriveBackupsCount(data.files?.length || 0);
      }
    } catch (e) {
      console.error(e);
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
        headers: { Authorization: \`Bearer \${token}\` }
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
      
      if (!window.confirm(\`Are you sure you want to restore from the latest backup: \${fileName}? This will overwrite current data.\`)) {
        setRestoreLoading(false);
        return;
      }
      
      const downloadRes = await fetch(\`https://www.googleapis.com/drive/v3/files/\${fileId}?alt=media\`, {
        headers: { Authorization: \`Bearer \${token}\` }
      });
      
      if (!downloadRes.ok) throw new Error("Failed to download backup");
      
      const backupData = await downloadRes.json();
      
      const restoreReq = await fetch('/api/restore', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(backupData)
      });
      
      if (restoreReq.ok) {
        alert("Database successfully restored from Drive!");
        fetchAssets();
      } else {
        throw new Error("Failed to restore on server");
      }
      
    } catch (e) {
      console.error(e);
      alert("Failed to restore from Google Drive.");
    } finally {
      setRestoreLoading(false);
    }
  };
`;

code = code.replace("const [sheetsLoading, setSheetsLoading] = useState(false);", restoreCode + "\n  const [sheetsLoading, setSheetsLoading] = useState(false);");

const oldDriveButton = `                  <button
                    onClick={backupToDrive}
                    disabled={driveLoading}
                    className="flex items-center justify-center space-x-2 bg-[#2C3327] hover:bg-[#5A5A40] text-white px-4 py-2 rounded text-xs font-semibold shadow-sm transition-colors disabled:opacity-50 w-full sm:w-auto"
                  >
                    <Cloud className="w-4 h-4" />
                    <span>{driveLoading ? 'Exporting...' : 'Export DB to Drive'}</span>
                  </button>`;
                  
const newDriveButtons = `                  <div className="flex flex-col sm:flex-row items-center gap-3">
                    {driveBackupsCount !== null && (
                      <span className="text-xs font-mono font-medium text-gray-600 bg-gray-100 px-3 py-1.5 rounded-full border border-gray-200">
                        {driveBackupsCount} Backup(s) Found
                      </span>
                    )}
                    <button
                      onClick={fetchDriveBackupsCount}
                      className="text-xs font-semibold text-gray-500 hover:text-gray-800 transition-colors"
                      title="Check number of backups in Drive"
                    >
                      Check Backups
                    </button>
                    <button
                      onClick={restoreFromDrive}
                      disabled={restoreLoading}
                      className="flex items-center justify-center space-x-2 bg-white text-[#2C3327] border border-[#D1D1C7] hover:bg-[#FAF9F6] px-4 py-2 rounded text-xs font-semibold shadow-sm transition-colors disabled:opacity-50 w-full sm:w-auto"
                    >
                      <Download className="w-4 h-4" />
                      <span>{restoreLoading ? 'Restoring...' : 'Restore DB from Drive'}</span>
                    </button>
                    <button
                      onClick={backupToDrive}
                      disabled={driveLoading}
                      className="flex items-center justify-center space-x-2 bg-[#2C3327] hover:bg-[#5A5A40] text-white px-4 py-2 rounded text-xs font-semibold shadow-sm transition-colors disabled:opacity-50 w-full sm:w-auto"
                    >
                      <Cloud className="w-4 h-4" />
                      <span>{driveLoading ? 'Exporting...' : 'Export DB to Drive'}</span>
                    </button>
                  </div>`;

code = code.replace(oldDriveButton, newDriveButtons);

fs.writeFileSync('src/App.tsx', code);
