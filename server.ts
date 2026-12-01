import express from 'express';
import path from 'path';
import fs from 'fs';
import { fileURLToPath } from 'url';
import dotenv from 'dotenv';
import nodemailer from 'nodemailer';
import { getApp, getApps, initializeApp } from 'firebase-admin/app';
import { getAuth } from 'firebase-admin/auth';
import { createServer as createViteServer } from 'vite';

dotenv.config();

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const configPath = path.resolve(__dirname, 'firebase-applet-config.json');
const firebaseConfig = JSON.parse(fs.readFileSync(configPath, 'utf-8'));

const adminApp = getApps().length
  ? getApp()
  : initializeApp({ projectId: firebaseConfig.projectId });
const adminAuth = getAuth(adminApp);

const BOOTSTRAP_ADMIN_EMAIL = 'falcondev60@gmail.com';

// Volatile in-memory runtime overrides (never written to disk; process.env takes priority when set)
const runtimeSecrets: {
  pipedriveApiToken: string;
  smtpHost: string;
  smtpPort: number;
  smtpUser: string;
  smtpPass: string;
  smtpFromEmail: string;
  emailFromName: string;
  emailSubjectTemplate: string;
  emailBodyTemplate: string;
} = {
  pipedriveApiToken: '',
  smtpHost: '',
  smtpPort: 587,
  smtpUser: '',
  smtpPass: '',
  smtpFromEmail: '',
  emailFromName: 'Reclaim Housing Disrepair Claims Team',
  emailSubjectTemplate: 'Your Housing Disrepair Claim Assessment ({{referenceId}})',
  emailBodyTemplate:
    'Dear {{name}},\n\nThank you for submitting your housing disrepair enquiry with {{websiteName}}.\n\nReference Number: {{referenceId}}\nLandlord Type: {{landlordType}}\nReported Issues: {{repairIssues}}\nFirst Reported: {{firstReported}}\nProperty Postcode: {{postcode}}\n\nA specialist Section 11 advisor will review your details and contact you on {{phone}} within 2 working hours.\n\nKind regards,\n{{websiteName}}\n{{address}}\nFreephone: {{firmPhone}}',
};

function getEffectivePipedriveToken(): string {
  return (process.env.PIPEDRIVE_API_TOKEN || runtimeSecrets.pipedriveApiToken || '').trim();
}

function getEffectiveSmtp() {
  const host = (process.env.SMTP_HOST || runtimeSecrets.smtpHost || '').trim();
  const portRaw = process.env.SMTP_PORT || String(runtimeSecrets.smtpPort || 587);
  const port = Number(portRaw) || 587;
  const user = (process.env.SMTP_USER || runtimeSecrets.smtpUser || '').trim();
  const pass = (process.env.SMTP_PASS || runtimeSecrets.smtpPass || '').trim();
  const fromEmail = (
    process.env.SMTP_FROM_EMAIL ||
    runtimeSecrets.smtpFromEmail ||
    user ||
    'claims@reclaimhousingdisrepair.co.uk'
  ).trim();
  return { host, port, user, pass, fromEmail, configured: Boolean(host && user && pass) };
}

function maskSecret(val: string): string {
  if (!val) return '';
  if (val.length <= 4) return '••••';
  return `••••${val.slice(-4)}`;
}

function escapeHtml(input: string): string {
  return String(input)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function sanitizeSubdomain(domain: string): string | null {
  const cleaned = domain
    .trim()
    .replace(/^https?:\/\//i, '')
    .replace(/\.pipedrive\.com.*$/i, '')
    .trim();
  if (!/^[a-zA-Z0-9-]{2,64}$/.test(cleaned)) {
    return null;
  }
  return cleaned;
}

async function requireAdmin(
  req: express.Request,
  res: express.Response,
  next: express.NextFunction
) {
  try {
    const authHeader = req.headers.authorization || '';
    const match = authHeader.match(/^Bearer\s+(.+)$/i);
    if (!match) {
      res.status(401).json({ error: 'Missing Authorization Bearer token' });
      return;
    }

    const decoded = await adminAuth.verifyIdToken(match[1]);
    if (!decoded.email_verified) {
      res.status(403).json({ error: 'Email verification required for admin access' });
      return;
    }

    const email = (decoded.email || '').toLowerCase();
    if (email !== BOOTSTRAP_ADMIN_EMAIL.toLowerCase()) {
      res.status(403).json({ error: 'Account is not authorized as administrator' });
      return;
    }

    (req as express.Request & { adminUser?: typeof decoded }).adminUser = decoded;
    next();
  } catch {
    res.status(401).json({ error: 'Invalid or expired authentication token' });
  }
}

async function startServer() {
  const app = express();
  app.use(express.json({ limit: '512kb' }));

  // Health check
  app.get('/api/health', (_req, res) => {
    res.json({ ok: true });
  });

  // Admin integration secret status (never returns raw tokens/passwords)
  app.get('/api/admin/secrets-status', requireAdmin, (_req, res) => {
    const token = getEffectivePipedriveToken();
    const smtp = getEffectiveSmtp();
    res.json({
      hasPipedriveToken: Boolean(token),
      pipedriveHint: maskSecret(token),
      hasSmtpConfig: smtp.configured,
      smtpHost: smtp.host,
      smtpPort: smtp.port,
      smtpUserHint: maskSecret(smtp.user),
      smtpFromEmail: smtp.fromEmail,
    });
  });

  // Admin runtime secret update (kept in server memory only)
  app.post('/api/admin/secrets', requireAdmin, (req, res) => {
    const body = req.body || {};
    if (typeof body.pipedriveApiToken === 'string' && body.pipedriveApiToken.trim()) {
      runtimeSecrets.pipedriveApiToken = body.pipedriveApiToken.trim().slice(0, 200);
    }
    if (typeof body.smtpHost === 'string') {
      runtimeSecrets.smtpHost = body.smtpHost.trim().slice(0, 120);
    }
    if (body.smtpPort !== undefined) {
      const p = Number(body.smtpPort);
      if (Number.isInteger(p) && p > 0 && p < 65536) {
        runtimeSecrets.smtpPort = p;
      }
    }
    if (typeof body.smtpUser === 'string') {
      runtimeSecrets.smtpUser = body.smtpUser.trim().slice(0, 160);
    }
    if (typeof body.smtpPass === 'string' && body.smtpPass.trim()) {
      runtimeSecrets.smtpPass = body.smtpPass.trim().slice(0, 200);
    }
    if (typeof body.smtpFromEmail === 'string') {
      runtimeSecrets.smtpFromEmail = body.smtpFromEmail.trim().slice(0, 160);
    }
    if (typeof body.emailFromName === 'string' && body.emailFromName.trim()) {
      runtimeSecrets.emailFromName = body.emailFromName.trim().slice(0, 120);
    }
    if (typeof body.emailSubjectTemplate === 'string' && body.emailSubjectTemplate.trim()) {
      runtimeSecrets.emailSubjectTemplate = body.emailSubjectTemplate.trim().slice(0, 200);
    }
    if (typeof body.emailBodyTemplate === 'string' && body.emailBodyTemplate.trim()) {
      runtimeSecrets.emailBodyTemplate = body.emailBodyTemplate.trim().slice(0, 4000);
    }

    const token = getEffectivePipedriveToken();
    const smtp = getEffectiveSmtp();
    res.json({
      saved: true,
      hasPipedriveToken: Boolean(token),
      pipedriveHint: maskSecret(token),
      hasSmtpConfig: smtp.configured,
      smtpHost: smtp.host,
      smtpPort: smtp.port,
      smtpUserHint: maskSecret(smtp.user),
      smtpFromEmail: smtp.fromEmail,
    });
  });

  // Instant customer email notification on form submission
  app.post('/api/leads/notify', async (req, res) => {
    try {
      const {
        referenceId,
        fullName,
        email,
        phone,
        postcode,
        landlordType,
        repairIssues,
        firstReported,
        websiteName = 'Reclaim Housing Disrepair',
        firmAddress = '2 Exchange Quay, Manchester, M5 3EB',
        firmPhone = '0800 048 9214',
        emailFromName = runtimeSecrets.emailFromName,
        emailSubjectTemplate = runtimeSecrets.emailSubjectTemplate,
        emailBodyTemplate = runtimeSecrets.emailBodyTemplate,
      } = req.body || {};

      if (
        typeof referenceId !== 'string' ||
        typeof fullName !== 'string' ||
        typeof email !== 'string' ||
        !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())
      ) {
        res.status(400).json({ error: 'Invalid customer notification payload' });
        return;
      }

      const issuesList = Array.isArray(repairIssues)
        ? repairIssues.map((x) => String(x)).join(', ')
        : String(repairIssues || 'General Disrepair');

      const replacements: Record<string, string> = {
        '{{name}}': fullName.trim().slice(0, 120),
        '{{referenceId}}': referenceId.trim().slice(0, 40),
        '{{landlordType}}': String(landlordType || '').slice(0, 60),
        '{{repairIssues}}': issuesList.slice(0, 300),
        '{{firstReported}}': String(firstReported || '').slice(0, 80),
        '{{postcode}}': String(postcode || '').slice(0, 20),
        '{{phone}}': String(phone || '').slice(0, 30),
        '{{websiteName}}': String(websiteName).slice(0, 120),
        '{{address}}': String(firmAddress).slice(0, 250),
        '{{firmPhone}}': String(firmPhone).slice(0, 40),
      };

      let subject = String(emailSubjectTemplate);
      let textBody = String(emailBodyTemplate);
      for (const [token, val] of Object.entries(replacements)) {
        subject = subject.split(token).join(val);
        textBody = textBody.split(token).join(val);
      }

      const htmlBody = `
        <div style="font-family: Arial, sans-serif; color: #0f172a; max-width: 600px; margin: 0 auto; border: 1px solid #e2e8f0; border-radius: 12px; overflow: hidden;">
          <div style="background-color: #2E2B8C; color: #ffffff; padding: 24px;">
            <h2 style="margin: 0; font-size: 20px;">${escapeHtml(replacements['{{websiteName}}'])}</h2>
            <p style="margin: 6px 0 0; font-size: 13px; color: #A3D64A;">Claim Reference: ${escapeHtml(replacements['{{referenceId}}'])}</p>
          </div>
          <div style="padding: 24px; line-height: 1.6; font-size: 14px;">
            ${textBody
              .split('\n')
              .map((line) => (line.trim() ? `<p style="margin: 0 0 12px;">${escapeHtml(line)}</p>` : ''))
              .join('')}
          </div>
          <div style="background-color: #f8fafc; padding: 16px 24px; font-size: 12px; color: #64748b; border-top: 1px solid #e2e8f0;">
            ${escapeHtml(replacements['{{websiteName}}'])} · ${escapeHtml(replacements['{{address}}'])} · ${escapeHtml(replacements['{{firmPhone}}'])}
          </div>
        </div>
      `;

      const smtp = getEffectiveSmtp();
      if (smtp.configured) {
        const transporter = nodemailer.createTransport({
          host: smtp.host,
          port: smtp.port,
          secure: smtp.port === 465,
          auth: { user: smtp.user, pass: smtp.pass },
        });
        const info = await transporter.sendMail({
          from: `"${String(emailFromName).replace(/"/g, '')}" <${smtp.fromEmail}>`,
          to: email.trim(),
          subject,
          text: textBody,
          html: htmlBody,
        });
        res.json({
          status: 'sent',
          messageId: info.messageId,
          subject,
          previewText: textBody.slice(0, 1800),
        });
        return;
      }

      // No SMTP configured yet: return rendered preview cleanly so lead records show exact notification template
      res.json({
        status: 'preview_logged',
        subject,
        previewText: textBody.slice(0, 1800),
      });
    } catch (err) {
      res.status(500).json({
        status: 'failed',
        error: err instanceof Error ? err.message : 'Email notification failed',
      });
    }
  });

  // Test Pipedrive API connection (Admin only)
  app.post('/api/pipedrive/test', requireAdmin, async (req, res) => {
    try {
      const subdomain = sanitizeSubdomain(String(req.body?.pipedriveDomain || ''));
      const token = getEffectivePipedriveToken();

      if (!subdomain) {
        res.status(400).json({ error: 'Please enter a valid Pipedrive company subdomain (e.g. reclaimlegal).' });
        return;
      }
      if (!token) {
        res.status(400).json({ error: 'Pipedrive API token is not configured on the server.' });
        return;
      }

      const url = `https://${subdomain}.pipedrive.com/api/v1/users/me?api_token=${encodeURIComponent(token)}`;
      const pdRes = await fetch(url);
      const pdJson = (await pdRes.json()) as { success?: boolean; data?: { name?: string; company_name?: string }; error?: string };

      if (!pdRes.ok || !pdJson.success) {
        res.status(400).json({ error: pdJson.error || 'Pipedrive rejected the API credentials.' });
        return;
      }

      res.json({
        connected: true,
        accountName: pdJson.data?.name || 'Connected',
        companyName: pdJson.data?.company_name || subdomain,
      });
    } catch (err) {
      res.status(500).json({ error: err instanceof Error ? err.message : 'Pipedrive test failed' });
    }
  });

  // Push lead to Pipedrive CRM Sales Pipeline (Admin only)
  app.post('/api/pipedrive/send-lead', requireAdmin, async (req, res) => {
    try {
      const { lead, pipedriveDomain, pipedrivePipelineId, pipedriveStageId } = req.body || {};
      const subdomain = sanitizeSubdomain(String(pipedriveDomain || ''));
      const token = getEffectivePipedriveToken();

      if (!subdomain) {
        res.status(400).json({ error: 'Valid Pipedrive company subdomain is required in Pipedrive Settings.' });
        return;
      }
      if (!token) {
        res.status(400).json({ error: 'Pipedrive API token is not configured. Add it in Pipedrive Settings or Secrets.' });
        return;
      }
      if (!lead || typeof lead.fullName !== 'string' || typeof lead.email !== 'string') {
        res.status(400).json({ error: 'Invalid lead payload' });
        return;
      }

      const baseUrl = `https://${subdomain}.pipedrive.com/api/v1`;

      // 1. Create Person
      const personRes = await fetch(`${baseUrl}/persons?api_token=${encodeURIComponent(token)}`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          name: lead.fullName,
          email: [{ value: lead.email, primary: true, label: 'work' }],
          phone: [{ value: lead.phone, primary: true, label: 'mobile' }],
        }),
      });
      const personJson = (await personRes.json()) as { success?: boolean; data?: { id?: number }; error?: string };
      if (!personRes.ok || !personJson.success || !personJson.data?.id) {
        res.status(502).json({ error: personJson.error || 'Failed to create Pipedrive Person' });
        return;
      }

      const personId = personJson.data.id;

      // 2. Create Deal
      const dealPayload: Record<string, unknown> = {
        title: `${lead.referenceId} · ${lead.fullName} (${lead.postcode})`,
        person_id: personId,
      };
      if (pipedrivePipelineId && /^\d+$/.test(String(pipedrivePipelineId))) {
        dealPayload.pipeline_id = Number(pipedrivePipelineId);
      }
      if (pipedriveStageId && /^\d+$/.test(String(pipedriveStageId))) {
        dealPayload.stage_id = Number(pipedriveStageId);
      }

      const dealRes = await fetch(`${baseUrl}/deals?api_token=${encodeURIComponent(token)}`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(dealPayload),
      });
      const dealJson = (await dealRes.json()) as { success?: boolean; data?: { id?: number }; error?: string };
      if (!dealRes.ok || !dealJson.success || !dealJson.data?.id) {
        res.status(502).json({ error: dealJson.error || 'Failed to create Pipedrive Deal' });
        return;
      }

      const dealId = String(dealJson.data.id);

      // 3. Attach detailed housing disrepair Note
      const issuesText = Array.isArray(lead.repairIssues)
        ? lead.repairIssues.join(', ')
        : String(lead.repairIssues || '');
      const noteHtml = `
        <b>Reclaim Housing Disrepair Lead (${escapeHtml(lead.referenceId)})</b><br/>
        <b>Landlord Type:</b> ${escapeHtml(lead.landlordType || '')}<br/>
        <b>Disrepair Issues:</b> ${escapeHtml(issuesText)}<br/>
        <b>First Reported:</b> ${escapeHtml(lead.firstReported || '')}<br/>
        <b>Postcode:</b> ${escapeHtml(lead.postcode || '')}<br/>
        <b>Customer Notes:</b> ${escapeHtml(lead.notes || 'None')}<br/>
        <b>Admin Notes:</b> ${escapeHtml(lead.adminNotes || 'None')}
      `;

      await fetch(`${baseUrl}/notes?api_token=${encodeURIComponent(token)}`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          deal_id: Number(dealId),
          person_id: personId,
          content: noteHtml,
        }),
      });

      res.json({
        success: true,
        dealId,
        personId: String(personId),
      });
    } catch (err) {
      res.status(500).json({ error: err instanceof Error ? err.message : 'Pipedrive sync failed' });
    }
  });

  if (process.env.NODE_ENV !== 'production') {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(__dirname, 'dist');
    app.use(express.static(distDir));
    app.get('*', (_req, res) => {
      res.sendFile(path.join(distDir, 'index.html'));
    });
  }

  const port = Number(process.env.PORT) || 3000;
  app.listen(port, '0.0.0.0', () => {
    console.log(`Reclaim Housing Disrepair server listening on port ${port}`);
  });
}

startServer();
