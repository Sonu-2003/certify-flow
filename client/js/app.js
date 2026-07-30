document.addEventListener('DOMContentLoaded', () => {
  // Check OAuth callback status in URL query parameters
  const urlParams = new URLSearchParams(window.location.search);
  const oauthStatus = urlParams.get('oauth');
  if (oauthStatus === 'success') {
    showToast('Google Account successfully connected!', 'success');
    window.history.replaceState({}, document.title, window.location.pathname);
  } else if (oauthStatus === 'denied') {
    showToast('Google OAuth authorization was denied.', 'error');
    window.history.replaceState({}, document.title, window.location.pathname);
  } else if (oauthStatus === 'error') {
    const msg = urlParams.get('msg') || 'Authentication failed';
    showToast(`OAuth Error: ${msg}`, 'error');
    window.history.replaceState({}, document.title, window.location.pathname);
  }

  // Navigation Router Setup
  const navItems = document.querySelectorAll('.nav-item');
  const viewContainers = document.querySelectorAll('.view-container');
  const currentViewTitle = document.getElementById('currentViewTitle');
  const currentViewSubtitle = document.getElementById('currentViewSubtitle');

  const viewMetadata = {
    dashboard: { title: 'Dashboard Overview', subtitle: 'System metrics, real-time activity and stats.' },
    import: { title: 'Import Student Data', subtitle: 'Upload Excel, CSV, or sync directly from Google Sheets.' },
    designer: { title: 'Certificate Designer', subtitle: 'Customize certificate templates, orientation, and layout.' },
    bulk: { title: 'Batch & Email Dispatcher', subtitle: 'Generate PDF certificates and send automated Gmail API emails.' },
    logs: { title: 'Audit Logs & Search', subtitle: 'Track generation status, email dispatches, and errors.' },
    scheduler: { title: 'Workflow Scheduler', subtitle: 'Automate Google Sheets sync and email dispatches.' },
    settings: { title: 'System Settings', subtitle: 'Manage Google Account OAuth 2.0 and Organization Info.' }
  };

  navItems.forEach(item => {
    item.addEventListener('click', () => {
      const targetView = item.getAttribute('data-view');

      navItems.forEach(i => i.classList.remove('active'));
      viewContainers.forEach(v => v.classList.remove('active'));

      item.classList.add('active');
      const targetContainer = document.getElementById(`view-${targetView}`);
      if (targetContainer) targetContainer.classList.add('active');

      if (viewMetadata[targetView]) {
        currentViewTitle.innerText = viewMetadata[targetView].title;
        currentViewSubtitle.innerText = viewMetadata[targetView].subtitle;
      }

      loadViewData(targetView);
    });
  });

  // Theme Switcher Logic
  const themeToggleBtn = document.getElementById('themeToggle');
  const htmlTag = document.documentElement;

  const savedTheme = localStorage.getItem('certifyflow_theme') || 'dark';
  htmlTag.setAttribute('data-theme', savedTheme);

  themeToggleBtn.addEventListener('click', () => {
    const currentTheme = htmlTag.getAttribute('data-theme');
    const newTheme = currentTheme === 'dark' ? 'light' : 'dark';
    htmlTag.setAttribute('data-theme', newTheme);
    localStorage.setItem('certifyflow_theme', newTheme);
    showToast(`Switched to ${newTheme} mode`, 'info');
  });

  // Toast Notification System
  window.showToast = function(message, type = 'info') {
    const container = document.getElementById('toastContainer');
    const toast = document.createElement('div');
    toast.className = `toast toast-${type}`;
    
    let icon = 'fa-info-circle';
    if (type === 'success') icon = 'fa-circle-check';
    if (type === 'error') icon = 'fa-circle-exclamation';

    toast.innerHTML = `<i class="fa-solid ${icon}"></i> <span>${message}</span>`;
    container.appendChild(toast);

    setTimeout(() => {
      toast.remove();
    }, 4000);
  };

  function loadViewData(viewName) {
    if (viewName === 'dashboard') fetchDashboardStats();
    if (viewName === 'import') fetchStudentRoster();
    if (viewName === 'designer') fetchTemplates();
    if (viewName === 'bulk') checkBulkAuthStatus();
    if (viewName === 'logs') fetchLogs();
    if (viewName === 'scheduler') fetchSchedules();
    if (viewName === 'settings') fetchSettings();
  }

  // --- GOOGLE OAUTH 2.0 & SETTINGS LOGIC ---
  async function fetchGoogleAuthStatus() {
    try {
      const res = await fetch('/api/v1/auth/google/status');
      const json = await res.json();
      if (!json.success) return;

      const data = json.data;
      const badge = document.getElementById('googleAuthBadge');
      const emailSpan = document.getElementById('googleAccountEmail');
      const lastAuthSpan = document.getElementById('googleLastAuth');
      const countSpan = document.getElementById('googleEmailsCount');
      const testSpan = document.getElementById('googleTestStatus');
      const btnConnect = document.getElementById('btnConnectGoogle');
      const btnDisconnect = document.getElementById('btnDisconnectGoogle');

      countSpan.innerText = data.emailsSentCount || 0;

      if (data.connected) {
        badge.className = 'badge badge-sent';
        badge.innerText = 'Connected';
        emailSpan.innerText = data.accountEmail || 'Connected';
        lastAuthSpan.innerText = data.lastAuthTime ? new Date(data.lastAuthTime).toLocaleString() : '-';
        testSpan.innerText = data.testVerified ? 'Verified (Test Email Sent)' : 'Pending Test Email';
        testSpan.style.color = data.testVerified ? 'var(--accent-success)' : 'var(--accent-warning)';
        
        btnConnect.innerHTML = '<i class="fa-brands fa-google"></i> Reconnect Google Account';
        btnDisconnect.style.display = 'inline-flex';
      } else {
        badge.className = 'badge badge-failed';
        badge.innerText = 'Not Connected';
        emailSpan.innerText = 'Not Connected';
        lastAuthSpan.innerText = '-';
        testSpan.innerText = 'Not Verified';
        testSpan.style.color = 'var(--text-muted)';

        btnConnect.innerHTML = '<i class="fa-brands fa-google"></i> Connect Google Account';
        btnDisconnect.style.display = 'none';
      }
    } catch (err) {
      console.error('Failed to fetch Google auth status', err);
    }
  }

  document.getElementById('btnConnectGoogle').addEventListener('click', async () => {
    try {
      const res = await fetch('/api/v1/auth/google/url');
      const json = await res.json();
      if (json.success && json.authUrl) {
        window.location.href = json.authUrl;
      } else {
        showToast(json.error || 'Failed to generate Google OAuth URL. Ensure Client ID is configured in .env', 'error');
      }
    } catch (err) {
      showToast('OAuth request error: ' + err.message, 'error');
    }
  });

  document.getElementById('btnDisconnectGoogle').addEventListener('click', async () => {
    if (confirm('Are you sure you want to disconnect your Google Account?')) {
      try {
        const res = await fetch('/api/v1/auth/google/disconnect', { method: 'POST' });
        const json = await res.json();
        if (json.success) {
          showToast('Google Account disconnected', 'info');
          fetchGoogleAuthStatus();
        }
      } catch (err) {
        showToast('Disconnect error: ' + err.message, 'error');
      }
    }
  });

  document.getElementById('btnSendTestEmail').addEventListener('click', async () => {
    showToast('Generating test certificate and dispatching via Gmail API...', 'info');
    try {
      const res = await fetch('/api/v1/email/send-test', { method: 'POST' });
      const json = await res.json();
      if (json.success) {
        showToast(json.message, 'success');
        fetchGoogleAuthStatus();
      } else {
        showToast(json.error || 'Failed to send test email', 'error');
      }
    } catch (err) {
      showToast('Test email request error: ' + err.message, 'error');
    }
  });

  async function checkBulkAuthStatus() {
    try {
      const res = await fetch('/api/v1/auth/google/status');
      const json = await res.json();
      const banner = document.getElementById('bulkAuthBanner');
      if (json.success && !json.data.connected) {
        banner.style.display = 'block';
      } else {
        banner.style.display = 'none';
      }
    } catch (err) {
      console.error('Bulk auth check failed', err);
    }
  }

  // --- DASHBOARD LOGIC ---
  async function fetchDashboardStats() {
    try {
      const res = await fetch('/api/v1/logs/dashboard-stats');
      const json = await res.json();
      if (json.success) {
        document.getElementById('statTotalStudents').innerText = json.data.totalStudents;
        document.getElementById('statGeneratedCerts').innerText = json.data.certificatesGenerated;
        document.getElementById('statEmailsSent').innerText = json.data.emailsSent;
        document.getElementById('statFailedEmails').innerText = json.data.failedEmails;

        const tbody = document.getElementById('recentActivityBody');
        if (json.data.recentActivity.length === 0) {
          tbody.innerHTML = '<tr><td colspan="5" style="text-align:center; color:var(--text-dim);">No activity logged yet.</td></tr>';
          return;
        }

        tbody.innerHTML = json.data.recentActivity.map(item => `
          <tr>
            <td>${new Date(item.timestamp).toLocaleString()}</td>
            <td><strong>${item.studentName || 'Student'}</strong></td>
            <td>${item.course || '-'}</td>
            <td><code>${item.certificateId || '-'}</code></td>
            <td><span class="badge badge-${(item.status || 'pending').toLowerCase()}">${item.status}</span></td>
          </tr>
        `).join('');
      }
    } catch (err) {
      console.error('Failed to fetch dashboard stats', err);
    }
  }

  // --- IMPORT DATA LOGIC ---
  const excelDropZone = document.getElementById('excelDropZone');
  const excelFileInput = document.getElementById('excelFileInput');

  excelDropZone.addEventListener('click', () => excelFileInput.click());

  excelDropZone.addEventListener('dragover', (e) => {
    e.preventDefault();
    excelDropZone.classList.add('dragover');
  });

  excelDropZone.addEventListener('dragleave', () => excelDropZone.classList.remove('dragover'));

  excelDropZone.addEventListener('drop', (e) => {
    e.preventDefault();
    excelDropZone.classList.remove('dragover');
    if (e.dataTransfer.files.length > 0) {
      uploadFile(e.dataTransfer.files[0]);
    }
  });

  excelFileInput.addEventListener('change', (e) => {
    if (e.target.files.length > 0) {
      uploadFile(e.target.files[0]);
    }
  });

  async function uploadFile(file) {
    const formData = new FormData();
    formData.append('file', file);

    showToast(`Uploading and parsing ${file.name}...`, 'info');

    try {
      const res = await fetch('/api/v1/settings/upload-data', {
        method: 'POST',
        body: formData
      });
      const json = await res.json();

      if (json.success && json.students.length > 0) {
        const importRes = await fetch('/api/v1/students/import', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ students: json.students })
        });
        const importJson = await importRes.json();

        showToast(`Successfully imported ${importJson.importedCount} student records!`, 'success');
        fetchStudentRoster();
      } else {
        showToast(json.error || 'Failed to parse file records', 'error');
      }
    } catch (err) {
      showToast(`Upload failed: ${err.message}`, 'error');
    }
  }

  async function fetchStudentRoster() {
    try {
      const res = await fetch('/api/v1/students');
      const json = await res.json();
      const tbody = document.getElementById('importedStudentsBody');

      if (!json.success || json.data.length === 0) {
        tbody.innerHTML = '<tr><td colspan="8" style="text-align:center; color:var(--text-dim);">No students imported yet. Upload an Excel or CSV file.</td></tr>';
        return;
      }

      tbody.innerHTML = json.data.map((s, idx) => `
        <tr>
          <td>${idx + 1}</td>
          <td><strong>${s.name}</strong></td>
          <td>${s.email}</td>
          <td>${s.course}</td>
          <td>${s.date}</td>
          <td><code>${s.certificateId || 'Pending'}</code></td>
          <td><span class="badge badge-${s.status.toLowerCase()}">${s.status}</span></td>
          <td>
            ${s.certificateUrl ? `<a href="${s.certificateUrl}" target="_blank" class="btn btn-secondary" style="padding:4px 8px; font-size:11px;"><i class="fa-solid fa-file-pdf"></i> View PDF</a>` : '-'}
          </td>
        </tr>
      `).join('');
    } catch (err) {
      console.error('Failed to load student roster', err);
    }
  }

  // Google Sheets Sync
  document.getElementById('btnSyncGSheet').addEventListener('click', async () => {
    const sheetId = document.getElementById('gsheetIdInput').value.trim();
    if (!sheetId) return showToast('Please enter a Google Spreadsheet ID', 'error');

    showToast('Syncing with Google Sheets API...', 'info');
    try {
      const res = await fetch('/api/v1/settings/sync-google-sheets', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ sheetId })
      });
      const json = await res.json();

      if (json.success && json.students) {
        await fetch('/api/v1/students/import', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ students: json.students })
        });
        showToast(`Synced ${json.students.length} students from Google Sheet!`, 'success');
        fetchStudentRoster();
      } else {
        showToast(json.error || 'Google Sheets sync failed', 'error');
      }
    } catch (err) {
      showToast('Sync failed: ' + err.message, 'error');
    }
  });

  // --- CERTIFICATE DESIGNER LOGIC ---
  async function fetchTemplates() {
    try {
      const res = await fetch('/api/v1/templates');
      const json = await res.json();
      const select = document.getElementById('templateSelect');

      if (json.success) {
        select.innerHTML = json.data.map(t => `<option value="${t.id}">${t.name}</option>`).join('');
        updatePreview();
      }
    } catch (err) {
      console.error('Failed to fetch templates', err);
    }
  }

  document.getElementById('btnRefreshPreview').addEventListener('click', updatePreview);

  async function updatePreview() {
    const templateId = document.getElementById('templateSelect').value;
    try {
      const res = await fetch('/api/v1/certificates/preview', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          templateId,
          studentData: {
            name: 'Alex Mercer',
            course: 'Full Stack Web Development & AI',
            date: new Date().toLocaleDateString(),
            grade: 'Distinction',
            certificateId: 'CERT-DEMO-2026',
            instructor: 'Prof. David J. Malan'
          }
        })
      });

      const html = await res.text();
      const iframe = document.getElementById('certPreviewIframe');
      iframe.srcdoc = html;
    } catch (err) {
      showToast('Preview error: ' + err.message, 'error');
    }
  }

  // --- BATCH GENERATOR & EMAIL LOGIC ---
  const btnStartBatch = document.getElementById('btnStartBatch');
  const btnQuickGenerate = document.getElementById('btnQuickGenerate');
  const progressBox = document.getElementById('progressBox');
  const progressBarFill = document.getElementById('progressBarFill');
  const progressPercent = document.getElementById('progressPercent');
  const progressStatusText = document.getElementById('progressStatusText');

  btnStartBatch.addEventListener('click', runBatchGeneration);
  btnQuickGenerate.addEventListener('click', () => {
    document.querySelector('[data-view="bulk"]').click();
    runBatchGeneration();
  });

  async function runBatchGeneration() {
    progressBox.style.display = 'block';
    progressBarFill.style.width = '10%';
    progressPercent.innerText = '10%';
    progressStatusText.innerText = 'Initializing PDF engine & rendering certificates...';

    try {
      const res = await fetch('/api/v1/certificates/generate-bulk', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ sendEmail: true })
      });
      const json = await res.json();

      if (json.success) {
        progressBarFill.style.width = '100%';
        progressPercent.innerText = '100%';
        progressStatusText.innerText = `Batch completed! Success: ${json.summary.successCount}, Failed: ${json.summary.failCount}`;
        showToast(`Batch completed: ${json.summary.successCount} certificates generated and emailed via Gmail API!`, 'success');
      } else {
        showToast(json.error || 'Batch generation failed', 'error');
      }
    } catch (err) {
      showToast('Batch error: ' + err.message, 'error');
    }
  }

  document.getElementById('btnDownloadZip').addEventListener('click', () => {
    window.location.href = '/api/v1/certificates/export-zip';
  });

  // --- AUDIT LOGS LOGIC ---
  async function fetchLogs() {
    try {
      const search = document.getElementById('logSearchInput').value.trim();
      const status = document.getElementById('logStatusFilter').value;

      const res = await fetch(`/api/v1/logs?search=${encodeURIComponent(search)}&status=${status}`);
      const json = await res.json();
      const tbody = document.getElementById('logsTableBody');

      if (!json.success || json.data.length === 0) {
        tbody.innerHTML = '<tr><td colspan="6" style="text-align:center; color:var(--text-dim);">No matching log entries found.</td></tr>';
        return;
      }

      tbody.innerHTML = json.data.map(l => `
        <tr>
          <td>${new Date(l.timestamp).toLocaleString()}</td>
          <td><strong>${l.studentName}</strong></td>
          <td>${l.email}</td>
          <td><code>${l.certificateId}</code></td>
          <td><span class="badge badge-${l.status.toLowerCase()}">${l.status}</span></td>
          <td><span style="font-size:12px; color:var(--text-muted);">${l.error || l.messageId || 'Gmail API Delivered'}</span></td>
        </tr>
      `).join('');
    } catch (err) {
      console.error('Failed to load logs', err);
    }
  }

  document.getElementById('logSearchInput').addEventListener('input', fetchLogs);
  document.getElementById('logStatusFilter').addEventListener('change', fetchLogs);

  document.getElementById('btnClearLogs').addEventListener('click', async () => {
    if (confirm('Are you sure you want to clear all audit logs?')) {
      await fetch('/api/v1/logs', { method: 'DELETE' });
      showToast('Audit logs cleared', 'info');
      fetchLogs();
    }
  });

  // --- SCHEDULER LOGIC ---
  async function fetchSchedules() {
    try {
      const res = await fetch('/api/v1/schedule');
      const json = await res.json();
      const tbody = document.getElementById('schedulerTableBody');

      if (!json.success || json.data.length === 0) {
        tbody.innerHTML = '<tr><td colspan="5" style="text-align:center; color:var(--text-dim);">No active schedules.</td></tr>';
        return;
      }

      tbody.innerHTML = json.data.map(s => `
        <tr>
          <td><strong>${s.name}</strong></td>
          <td><code>${s.cronExpression}</code></td>
          <td><span class="badge badge-${s.enabled ? 'sent' : 'pending'}">${s.enabled ? 'Active' : 'Disabled'}</span></td>
          <td>${s.lastRun ? new Date(s.lastRun).toLocaleString() : 'Never'}</td>
          <td>
            <button class="btn btn-secondary" onclick="runScheduleNow('${s.id}')" style="padding:4px 8px; font-size:11px;">
              <i class="fa-solid fa-play"></i> Run Now
            </button>
          </td>
        </tr>
      `).join('');
    } catch (err) {
      console.error('Failed to load schedules', err);
    }
  }

  window.runScheduleNow = async function(id) {
    showToast('Triggering manual workflow execution...', 'info');
    await fetch(`/api/v1/schedule/${id}/run`, { method: 'POST' });
    showToast('Workflow triggered!', 'success');
  };

  // --- SETTINGS LOGIC ---
  async function fetchSettings() {
    try {
      fetchGoogleAuthStatus();
      const res = await fetch('/api/v1/settings');
      const json = await res.json();
      if (json.success) {
        document.getElementById('setOrgName').value = json.data.orgName || '';
      }
    } catch (err) {
      console.error('Failed to fetch settings', err);
    }
  }

  document.getElementById('settingsForm').addEventListener('submit', async (e) => {
    e.preventDefault();
    const payload = {
      orgName: document.getElementById('setOrgName').value
    };

    try {
      const res = await fetch('/api/v1/settings', {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload)
      });
      const json = await res.json();
      if (json.success) {
        showToast('Organization info saved!', 'success');
      }
    } catch (err) {
      showToast('Save failed: ' + err.message, 'error');
    }
  });

  // Initial Load
  fetchDashboardStats();
  fetchGoogleAuthStatus();
});
