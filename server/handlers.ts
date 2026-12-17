import type { IncomingMessage, ServerResponse } from 'node:http';
import path from 'node:path';
import fs from 'node:fs';
import { fileURLToPath } from 'node:url';
import dotenv from 'dotenv';
import nodemailer from 'nodemailer';
import { getApp, getApps, initializeApp } from 'firebase-admin/app';
import { getAuth, type DecodedIdToken } from 'firebase-admin/auth';

dotenv.config();

const BOOTSTRAP_ADMIN_EMAIL = 'falcondev60@gmail.com';
const MAX_JSON_BYTES = 512 * 1024;

export interface ApiRequest extends IncomingMessage {
  body?: unknown;
  method?: string;
}

export interface ApiResponse extends ServerResponse {
  status?: (code: number) => ApiResponse;
  json?: (body: unknown) => unknown;
}

function loadFirebaseProjectId(): string {
  const candidates = [
    path.resolve(process.cwd(), 'firebase-applet-config.json'),
    path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../firebase-applet-config.json'),
  ];
  for (const candidate of candidates) {
    try {
      if (fs.existsSync(candidate)) {
        const parsed = JSON.parse(fs.readFileSync(candidate, 'utf-8')) as { projectId?: string };
        if (parsed.projectId) {
          return parsed.projectId;
        }
      }
    } catch {
      // Try next candidate
    }
  }
  return (process.env.FIREBASE_PROJECT_ID || process.env.VITE_FIREBASE_PROJECT_ID || 'gen-lang-client-0210637896').trim();
}

function getAdminAuth() {
  const projectId = loadFirebaseProjectId();
  const app = getApps().length ? getApp() : initializeApp({ projectId });
  return getAuth(app);
}

// Volatile in-memory runtime overrides for persistent Node servers (process.env takes priority when set)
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

function sendJson(res: ApiResponse, statusCode: number, payload: unknown): void {
  if (typeof res.status === 'function') {
    const statusRes = res.status(statusCode);
    if (statusRes && typeof statusRes.json === 'function') {
      statusRes.json(payload);
      return;
    }
  }
  res.statusCode = statusCode;
  res.setHeader('Content-Type', 'application/json; charset=utf-8');
  res.end(JSON.stringify(payload));
}

async function readJsonBody(req: ApiRequest): Promise<Record<string, unknown>> {
  if (req.body && typeof req.body === 'object') {
    return req.body as Record<string, unknown>;
  }
  if (typeof req.body === 'string' && req.body.trim()) {
    return JSON.parse(req.body) as Record<string, unknown>;
  }

  return new Promise((resolve, reject) => {
    const chunks: Buffer[] = [];
    let totalBytes = 0;

    req.on('data', (chunk: Buffer | string) => {
      const buf = typeof chunk === 'string' ? Buffer.from(chunk) : chunk;
      totalBytes += buf.length;
      if (totalBytes > MAX_JSON_BYTES) {
        reject(new Error('Request payload too large'));
        req.destroy();
        return;
      }
      chunks.push(buf);
    });

    req.on('end', () => {
      if (chunks.length === 0) {
        resolve({});
        return;
      }
      try {
        const raw = Buffer.concat(chunks).toString('utf-8').trim();
        resolve(raw ? (JSON.parse(raw) as Record<string, unknown>) : {});
      } catch {
        reject(new Error('Invalid JSON body'));
      }
    });

    req.on('error', (err) => reject(err));
  });
}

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

async function verifyAdminRequest(
  req: ApiRequest,
  res: ApiResponse
): Promise<DecodedIdToken | null> {
  try {
    const rawHeader = req.headers.authorization;
    const authHeader = Array.isArray(rawHeader) ? rawHeader[0] : rawHeader || '';
    const match = authHeader.match(/^Bearer\s+(.+)$/i);
    if (!match) {
      sendJson(res, 401, { error: 'Missing Authorization Bearer token' });
      return null;
    }

    const decoded = await getAdminAuth().verifyIdToken(match[1]);
    if (!decoded.email_verified) {
      sendJson(res, 403, { error: 'Email verification required for admin access' });
      return null;
    }

    const email = (decoded.email || '').toLowerCase();
    if (email !== BOOTSTRAP_ADMIN_EMAIL.toLowerCase()) {
      sendJson(res, 403, { error: 'Account is not authorized as administrator' });
      return null;
    }

    return decoded;
  } catch {
    sendJson(res, 401, { error: 'Invalid or expired authentication token' });
    return null;
  }
}

export async function handleHealth(req: ApiRequest, res: ApiResponse): Promise<void> {
  if (req.method && req.method !== 'GET') {
    sendJson(res, 405, { error: 'Method not allowed' });
    return;
  }
  sendJson(res, 200, { ok: true });
}

export async function handleSecretsStatus(req: ApiRequest, res: ApiResponse): Promise<void> {
  if (req.method && req.method !== 'GET') {
    sendJson(res, 405, { error: 'Method not allowed' });
    return;
  }
  const admin = await verifyAdminRequest(req, res);
  if (!admin) return;

  const token = getEffectivePipedriveToken();
  const smtp = getEffectiveSmtp();
  sendJson(res, 200, {
    hasPipedriveToken: Boolean(token),
    pipedriveHint: maskSecret(token),
    hasSmtpConfig: smtp.configured,
    smtpHost: smtp.host,
    smtpPort: smtp.port,
    smtpUserHint: maskSecret(smtp.user),
    smtpFromEmail: smtp.fromEmail,
    serverlessRuntime: Boolean(process.env.VERCEL),
  });
}

export async function handleSaveSecrets(req: ApiRequest, res: ApiResponse): Promise<void> {
  if (req.method && req.method !== 'POST') {
    sendJson(res, 405, { error: 'Method not allowed' });
    return;
  }
  const admin = await verifyAdminRequest(req, res);
  if (!admin) return;

  try {
    const body = await readJsonBody(req);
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
    sendJson(res, 200, {
      saved: true,
      hasPipedriveToken: Boolean(token),
      pipedriveHint: maskSecret(token),
      hasSmtpConfig: smtp.configured,
      smtpHost: smtp.host,
      smtpPort: smtp.port,
      smtpUserHint: maskSecret(smtp.user),
      smtpFromEmail: smtp.fromEmail,
      serverlessRuntime: Boolean(process.env.VERCEL),
    });
  } catch (err) {
    sendJson(res, 400, {
      error: err instanceof Error ? err.message : 'Invalid request payload',
    });
  }
}

export async function handleLeadsNotify(req: ApiRequest, res: ApiResponse): Promise<void> {
  if (req.method && req.method !== 'POST') {
    sendJson(res, 405, { error: 'Method not allowed' });
    return;
  }

  try {
    const body = await readJsonBody(req);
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
      emailFromName = process.env.EMAIL_FROM_NAME || runtimeSecrets.emailFromName,
      emailSubjectTemplate = process.env.EMAIL_SUBJECT_TEMPLATE || runtimeSecrets.emailSubjectTemplate,
      emailBodyTemplate = process.env.EMAIL_BODY_TEMPLATE || runtimeSecrets.emailBodyTemplate,
    } = body;

    if (
      typeof referenceId !== 'string' ||
      typeof fullName !== 'string' ||
      typeof email !== 'string' ||
      !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())
    ) {
      sendJson(res, 400, { error: 'Invalid customer notification payload' });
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
      sendJson(res, 200, {
        status: 'sent',
        messageId: info.messageId,
        subject,
        previewText: textBody.slice(0, 1800),
      });
      return;
    }

    sendJson(res, 200, {
      status: 'preview_logged',
      subject,
      previewText: textBody.slice(0, 1800),
    });
  } catch (err) {
    sendJson(res, 500, {
      status: 'failed',
      error: err instanceof Error ? err.message : 'Email notification failed',
    });
  }
}

export async function handlePipedriveTest(req: ApiRequest, res: ApiResponse): Promise<void> {
  if (req.method && req.method !== 'POST') {
    sendJson(res, 405, { error: 'Method not allowed' });
    return;
  }
  const admin = await verifyAdminRequest(req, res);
  if (!admin) return;

  try {
    const body = await readJsonBody(req);
    const subdomain = sanitizeSubdomain(String(body.pipedriveDomain || ''));
    const tokenOverride =
      typeof body.pipedriveApiToken === 'string' && body.pipedriveApiToken.trim()
        ? body.pipedriveApiToken.trim().slice(0, 200)
        : '';
    const token = tokenOverride || getEffectivePipedriveToken();

    if (!subdomain) {
      sendJson(res, 400, {
        error: 'Please enter a valid Pipedrive company subdomain (e.g. reclaimlegal).',
      });
      return;
    }
    if (!token) {
      sendJson(res, 400, { error: 'Pipedrive API token is not configured on the server.' });
      return;
    }

    const url = `https://${subdomain}.pipedrive.com/api/v1/users/me?api_token=${encodeURIComponent(token)}`;
    const pdRes = await fetch(url);
    const pdJson = (await pdRes.json()) as {
      success?: boolean;
      data?: { name?: string; company_name?: string };
      error?: string;
    };

    if (!pdRes.ok || !pdJson.success) {
      sendJson(res, 400, { error: pdJson.error || 'Pipedrive rejected the API credentials.' });
      return;
    }

    sendJson(res, 200, {
      connected: true,
      accountName: pdJson.data?.name || 'Connected',
      companyName: pdJson.data?.company_name || subdomain,
    });
  } catch (err) {
    sendJson(res, 500, {
      error: err instanceof Error ? err.message : 'Pipedrive test failed',
    });
  }
}

interface LeadPayload {
  referenceId?: string;
  fullName?: string;
  email?: string;
  phone?: string;
  postcode?: string;
  landlordType?: string;
  repairIssues?: unknown;
  firstReported?: string;
  notes?: string;
  adminNotes?: string;
}

export async function handlePipedriveSendLead(req: ApiRequest, res: ApiResponse): Promise<void> {
  if (req.method && req.method !== 'POST') {
    sendJson(res, 405, { error: 'Method not allowed' });
    return;
  }
  const admin = await verifyAdminRequest(req, res);
  if (!admin) return;

  try {
    const body = await readJsonBody(req);
    const lead = body.lead as LeadPayload | undefined;
    const subdomain = sanitizeSubdomain(String(body.pipedriveDomain || ''));
    const token = getEffectivePipedriveToken();
    const pipedrivePipelineId = body.pipedrivePipelineId;
    const pipedriveStageId = body.pipedriveStageId;

    if (!subdomain) {
      sendJson(res, 400, {
        error: 'Valid Pipedrive company subdomain is required in Pipedrive Settings.',
      });
      return;
    }
    if (!token) {
      sendJson(res, 400, {
        error: 'Pipedrive API token is not configured. Set PIPEDRIVE_API_TOKEN in environment variables or Secrets.',
      });
      return;
    }
    if (!lead || typeof lead.fullName !== 'string' || typeof lead.email !== 'string') {
      sendJson(res, 400, { error: 'Invalid lead payload' });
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
        phone: [{ value: lead.phone || '', primary: true, label: 'mobile' }],
      }),
    });
    const personJson = (await personRes.json()) as {
      success?: boolean;
      data?: { id?: number };
      error?: string;
    };
    if (!personRes.ok || !personJson.success || !personJson.data?.id) {
      sendJson(res, 502, { error: personJson.error || 'Failed to create Pipedrive Person' });
      return;
    }

    const personId = personJson.data.id;

    // 2. Create Deal
    const dealPayload: Record<string, unknown> = {
      title: `${lead.referenceId || 'LEAD'} · ${lead.fullName} (${lead.postcode || 'UK'})`,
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
    const dealJson = (await dealRes.json()) as {
      success?: boolean;
      data?: { id?: number };
      error?: string;
    };
    if (!dealRes.ok || !dealJson.success || !dealJson.data?.id) {
      sendJson(res, 502, { error: dealJson.error || 'Failed to create Pipedrive Deal' });
      return;
    }

    const dealId = String(dealJson.data.id);

    // 3. Attach detailed housing disrepair Note
    const issuesText = Array.isArray(lead.repairIssues)
      ? lead.repairIssues.join(', ')
      : String(lead.repairIssues || '');
    const noteHtml = `
      <b>Reclaim Housing Disrepair Lead (${escapeHtml(lead.referenceId || '')})</b><br/>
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

    sendJson(res, 200, {
      success: true,
      dealId,
      personId: String(personId),
    });
  } catch (err) {
    sendJson(res, 500, {
      error: err instanceof Error ? err.message : 'Pipedrive sync failed',
    });
  }
}
