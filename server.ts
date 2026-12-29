import 'dotenv/config';
import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import bcrypt from 'bcryptjs';
import express, { type NextFunction, type Request, type Response } from 'express';
import jwt from 'jsonwebtoken';
import multer from 'multer';
import { createServer as createViteServer } from 'vite';
import { z } from 'zod';
import { isGeminiConfigured, matchFoundationsWithGemini } from './server/gemini.ts';
import {
  UPLOADS_DIR,
  addAuditLog,
  addNotification,
  getStore,
  saveStore,
  type AssistanceCategory,
  type DatabaseState,
  type RequestStatus,
  type StoredOrganization,
  type StoredUser,
  type UserRole,
} from './server/store.ts';

const PORT = Number(process.env.PORT) || 3000;
const JWT_SECRET = process.env.JWT_SECRET?.trim() || crypto.randomBytes(32).toString('hex');

interface AuthPayload {
  userId: string;
  role: UserRole;
  email: string;
}

declare global {
  namespace Express {
    interface Request {
      authUser?: AuthPayload;
    }
  }
}

const app = express();
app.disable('x-powered-by');
app.set('trust proxy', 1);

app.use(express.json({ limit: '2mb' }));
app.use((_req, res, next) => {
  res.setHeader('X-Content-Type-Options', 'nosniff');
  res.setHeader('Referrer-Policy', 'same-origin');
  next();
});

// Simple sliding-window in-memory rate limiter
const rateBuckets = new Map<string, number[]>();
function rateLimit(maxRequests: number, windowMs: number) {
  return (req: Request, res: Response, next: NextFunction) => {
    const key = `${req.ip || 'unknown'}:${req.baseUrl}${req.path}`;
    const now = Date.now();
    const history = (rateBuckets.get(key) || []).filter((ts) => now - ts < windowMs);
    if (history.length >= maxRequests) {
      res.status(429).json({ error: 'Too many requests. Please wait a moment and try again.' });
      return;
    }
    history.push(now);
    rateBuckets.set(key, history);
    next();
  };
}

// Helper: sanitize user record before sending to client
function publicUser(user: StoredUser) {
  const { passwordHash: _ignored, ...safe } = user;
  return safe;
}

// Helper: hydrate organization with shelters & availability
function hydrateOrg(state: DatabaseState, org: StoredOrganization, includeDocuments = false) {
  const orgShelters = state.shelters
    .filter((s) => s.organizationId === org.id)
    .map((sh) => {
      const av = state.shelterAvailability.find((a) => a.shelterId === sh.id) ?? {
        id: `avail-default-${sh.id}`,
        shelterId: sh.id,
        availableBeds: 0,
        familyUnitsAvailable: 0,
        accessibleBedsAvailable: 0,
        updatedAt: sh.updatedAt,
      };
      return { ...sh, availability: av };
    });

  const totalAvailableBeds = orgShelters.reduce((sum, s) => sum + s.availability.availableBeds, 0);
  const totalCapacity = orgShelters.reduce((sum, s) => sum + s.totalCapacity, 0);

  const docs = includeDocuments
    ? state.organizationDocuments
        .filter((d) => d.organizationId === org.id)
        .map(({ storageFilename: _hidden, ...safe }) => safe)
    : undefined;

  return {
    ...org,
    shelters: orgShelters,
    totalAvailableBeds,
    totalCapacity,
    ...(includeDocuments ? { documents: docs } : {}),
  };
}

// Helper: deterministic foundation recommendation
function rankFoundationsDeterministically(
  state: DatabaseState,
  criteria: { city: string; state: string; assistanceCategory: AssistanceCategory }
) {
  const approved = state.organizations.filter((o) => o.verificationStatus === 'approved');
  const cityLower = criteria.city.trim().toLowerCase();
  const stateLower = criteria.state.trim().toLowerCase();

  return approved
    .map((org) => {
      const hydrated = hydrateOrg(state, org);
      let score = 40;
      const reasons: string[] = [];

      if (cityLower && org.city.toLowerCase().includes(cityLower)) {
        score += 35;
        reasons.push(`Located in ${org.city}`);
      } else if (stateLower && org.state.toLowerCase() === stateLower) {
        score += 20;
        reasons.push(`Serves ${org.state}`);
      }

      if (org.services.includes(criteria.assistanceCategory)) {
        score += 20;
        reasons.push('Offers matching support category');
      }

      if ((hydrated.totalAvailableBeds ?? 0) > 0) {
        score += 5;
        reasons.push(`${hydrated.totalAvailableBeds} demonstration bed(s) listed`);
      }

      return {
        organizationId: org.id,
        organizationName: org.name,
        city: org.city,
        state: org.state,
        score: Math.min(100, score),
        reason: reasons.length > 0 ? reasons.join(' · ') : 'Verified organization on HopeBridge network.',
        availableBeds: hydrated.totalAvailableBeds ?? 0,
        isSample: org.isSample,
      };
    })
    .sort((a, b) => b.score - a.score)
    .slice(0, 4);
}

function isAdminSetupRequired(state: DatabaseState): boolean {
  if (process.env.ADMIN_PASSCODE?.trim()) {
    return false;
  }
  return !state.users.some((u) => u.role === 'admin' && Boolean(u.passwordHash));
}

function signToken(payload: AuthPayload): string {
  return jwt.sign(payload, JWT_SECRET, { expiresIn: '8h' });
}

function parseAuthHeader(req: Request): AuthPayload | null {
  const header = req.headers.authorization;
  if (!header || !header.startsWith('Bearer ')) return null;
  const token = header.slice('Bearer '.length).trim();
  if (!token) return null;
  try {
    return jwt.verify(token, JWT_SECRET) as AuthPayload;
  } catch {
    return null;
  }
}

function requireAuth(req: Request, res: Response, next: NextFunction) {
  const payload = parseAuthHeader(req);
  if (!payload) {
    res.status(401).json({ error: 'Authentication required. Please sign in.' });
    return;
  }
  const state = getStore();
  const user = state.users.find((u) => u.id === payload.userId);
  if (!user) {
    res.status(401).json({ error: 'Account not found. Please sign in again.' });
    return;
  }
  if (user.isSuspended) {
    res.status(403).json({ error: user.suspensionReason || 'Your account has been suspended by an administrator.' });
    return;
  }
  req.authUser = { userId: user.id, role: user.role, email: user.email };
  next();
}

function requireRole(...roles: UserRole[]) {
  return (req: Request, res: Response, next: NextFunction) => {
    if (!req.authUser || !roles.includes(req.authUser.role)) {
      res.status(403).json({ error: 'You do not have permission to access this resource.' });
      return;
    }
    next();
  };
}

// Validation schemas
const assistanceCategoryEnum = z.enum([
  'emergency_shelter',
  'long_term_shelter',
  'elderly_care',
  'family_accommodation',
  'disability_accessible',
  'general_shelter',
]);

const registerSchema = z.object({
  fullName: z.string().trim().min(2).max(120),
  email: z.string().trim().email().max(255),
  password: z.string().min(8).max(128),
  phone: z.string().trim().max(30).optional().or(z.literal('')),
  city: z.string().trim().max(100).optional().or(z.literal('')),
  state: z.string().trim().max(100).optional().or(z.literal('')),
  role: z.enum(['citizen', 'foundation']),
  preferredLanguage: z.enum(['en', 'te', 'hi']).optional().default('en'),
  organization: z
    .object({
      name: z.string().trim().min(2).max(180),
      registrationNumber: z.string().trim().max(100).optional().or(z.literal('')),
      description: z.string().trim().min(10).max(600),
      about: z.string().trim().max(2000).optional().or(z.literal('')),
      city: z.string().trim().min(2).max(100),
      state: z.string().trim().min(2).max(100),
      address: z.string().trim().min(5).max(300),
      contactPhone: z.string().trim().min(6).max(30),
      website: z.string().trim().max(255).optional().or(z.literal('')),
      services: z.array(assistanceCategoryEnum).min(1),
    })
    .optional(),
});

const loginSchema = z.object({
  email: z.string().trim().email(),
  password: z.string().min(1),
});

const setupAdminSchema = z.object({
  fullName: z.string().trim().min(2).max(120),
  email: z.string().trim().email().max(255),
  password: z.string().min(8).max(128),
});

const createRequestSchema = z.object({
  isAnonymous: z.boolean().default(false),
  personPreferredName: z.string().trim().max(120).optional().or(z.literal('')),
  ageGroup: z.string().trim().min(1).max(60),
  gender: z.string().trim().max(40).optional().or(z.literal('')),
  approximateLocation: z.string().trim().min(3).max(250),
  city: z.string().trim().min(2).max(100),
  state: z.string().trim().min(2).max(100),
  assistanceCategory: assistanceCategoryEnum,
  description: z.string().trim().min(10).max(1500),
  preferredContactMethod: z.string().trim().min(2).max(80),
  contactDetails: z.string().trim().max(200).optional().or(z.literal('')),
  additionalInfo: z.string().trim().max(1000).optional().or(z.literal('')),
  informedConsentConfirmed: z.literal(true),
  preferredOrganizationId: z.string().trim().optional().or(z.literal('')),
});

// Safe Multer upload for verification documents
const ALLOWED_DOC_EXTENSIONS = new Set(['.pdf', '.png', '.jpg', '.jpeg']);
const ALLOWED_DOC_MIMES = new Set(['application/pdf', 'image/png', 'image/jpeg']);

const upload = multer({
  storage: multer.diskStorage({
    destination: (_req, _file, cb) => {
      if (!fs.existsSync(UPLOADS_DIR)) {
        fs.mkdirSync(UPLOADS_DIR, { recursive: true });
      }
      cb(null, UPLOADS_DIR);
    },
    filename: (_req, file, cb) => {
      const ext = path.extname(file.originalname).toLowerCase();
      const safeExt = ALLOWED_DOC_EXTENSIONS.has(ext) ? ext : '.bin';
      cb(null, `${crypto.randomUUID()}${safeExt}`);
    },
  }),
  limits: { fileSize: 5 * 1024 * 1024 },
  fileFilter: (_req, file, cb) => {
    const ext = path.extname(file.originalname).toLowerCase();
    if (!ALLOWED_DOC_EXTENSIONS.has(ext) || !ALLOWED_DOC_MIMES.has(file.mimetype)) {
      cb(new Error('Only PDF, PNG, and JPG documents up to 5 MB are accepted.'));
      return;
    }
    cb(null, true);
  },
});

// -----------------------------------------------------------------------------
// PUBLIC META & STATS
// -----------------------------------------------------------------------------

app.get('/api/meta/stats', (_req, res) => {
  const state = getStore();
  const approvedOrgs = state.organizations.filter((o) => o.verificationStatus === 'approved');
  const cities = new Set(approvedOrgs.map((o) => o.city));
  const totalShelters = state.shelters.filter((s) =>
    approvedOrgs.some((o) => o.id === s.organizationId)
  ).length;
  const totalRequests = state.assistanceRequests.length;
  const completedReferrals = state.assistanceRequests.filter((r) => r.status === 'Completed').length;

  res.json({
    verifiedOrganizations: approvedOrgs.length,
    citiesCovered: cities.size,
    listedShelters: totalShelters,
    totalReferrals: totalRequests,
    completedReferrals,
    adminSetupRequired: isAdminSetupRequired(state),
    aiMatchingAvailable: isGeminiConfigured(),
  });
});

// -----------------------------------------------------------------------------
// AUTHENTICATION ROUTES
// -----------------------------------------------------------------------------

app.post('/api/auth/setup-admin', rateLimit(10, 60_000), async (req, res) => {
  const state = getStore();
  if (!isAdminSetupRequired(state)) {
    res.status(409).json({ error: 'Administrator credentials are already configured.' });
    return;
  }

  const parsed = setupAdminSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: 'Please provide a valid name, email, and password (minimum 8 characters).' });
    return;
  }

  const emailLower = parsed.data.email.toLowerCase();
  if (state.users.some((u) => u.email.toLowerCase() === emailLower)) {
    res.status(409).json({ error: 'An account with this email already exists.' });
    return;
  }

  const now = new Date().toISOString();
  const passwordHash = await bcrypt.hash(parsed.data.password, 10);
  const adminUser: StoredUser = {
    id: `usr-admin-${crypto.randomUUID().slice(0, 8)}`,
    fullName: parsed.data.fullName,
    email: emailLower,
    passwordHash,
    role: 'admin',
    preferredLanguage: 'en',
    isSuspended: false,
    createdAt: now,
    updatedAt: now,
  };

  state.users.push(adminUser);
  addAuditLog(state, {
    actorUserId: adminUser.id,
    actorRole: 'admin',
    action: 'ADMIN_ACCOUNT_INITIALIZED',
    entityType: 'user',
    entityId: adminUser.id,
    details: { email: adminUser.email },
  });
  saveStore(state);

  const token = signToken({ userId: adminUser.id, role: 'admin', email: adminUser.email });
  res.status(201).json({ token, user: publicUser(adminUser) });
});

app.post('/api/auth/register', rateLimit(15, 60_000), async (req, res) => {
  const parsed = registerSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.issues[0]?.message || 'Invalid registration details.' });
    return;
  }

  const data = parsed.data;
  if (data.role === 'foundation' && !data.organization) {
    res.status(400).json({ error: 'Organization profile details are required for foundation accounts.' });
    return;
  }

  const state = getStore();
  const emailLower = data.email.toLowerCase();
  if (state.users.some((u) => u.email.toLowerCase() === emailLower)) {
    res.status(409).json({ error: 'An account with this email address already exists.' });
    return;
  }

  const now = new Date().toISOString();
  const passwordHash = await bcrypt.hash(data.password, 10);
  const userId = `usr-${crypto.randomUUID().slice(0, 10)}`;

  const newUser: StoredUser = {
    id: userId,
    fullName: data.fullName,
    email: emailLower,
    passwordHash,
    phone: data.phone || undefined,
    city: data.city || data.organization?.city || undefined,
    state: data.state || data.organization?.state || undefined,
    role: data.role,
    preferredLanguage: data.preferredLanguage,
    isSuspended: false,
    createdAt: now,
    updatedAt: now,
  };
  state.users.push(newUser);

  let createdOrg: StoredOrganization | undefined;
  if (data.role === 'foundation' && data.organization) {
    const orgData = data.organization;
    const websiteSafe =
      orgData.website && /^https?:\/\//i.test(orgData.website) ? orgData.website : undefined;

    createdOrg = {
      id: `org-${crypto.randomUUID().slice(0, 10)}`,
      ownerUserId: userId,
      name: orgData.name,
      registrationNumber: orgData.registrationNumber || undefined,
      description: orgData.description,
      about: orgData.about || orgData.description,
      city: orgData.city,
      state: orgData.state,
      address: orgData.address,
      contactEmail: emailLower,
      contactPhone: orgData.contactPhone,
      website: websiteSafe,
      coverImageUrl: '/src/assets/images/shelter_common_room_1798516998169.jpg',
      services: orgData.services,
      verificationStatus: 'pending',
      isSample: false,
      createdAt: now,
      updatedAt: now,
    };
    state.organizations.push(createdOrg);

    // Notify admins of new foundation verification request
    for (const admin of state.users.filter((u) => u.role === 'admin')) {
      addNotification(state, {
        userId: admin.id,
        title: 'New Foundation Registration',
        message: `${createdOrg.name} (${createdOrg.city}, ${createdOrg.state}) submitted an application for verification review.`,
        relatedEntityType: 'organization',
        relatedEntityId: createdOrg.id,
      });
    }

    addAuditLog(state, {
      actorUserId: userId,
      actorRole: 'foundation',
      action: 'FOUNDATION_REGISTERED',
      entityType: 'organization',
      entityId: createdOrg.id,
      details: { name: createdOrg.name, city: createdOrg.city, state: createdOrg.state },
    });
  } else {
    addAuditLog(state, {
      actorUserId: userId,
      actorRole: 'citizen',
      action: 'CITIZEN_REGISTERED',
      entityType: 'user',
      entityId: userId,
      details: { email: emailLower },
    });
  }

  saveStore(state);
  const token = signToken({ userId: newUser.id, role: newUser.role, email: newUser.email });
  res.status(201).json({
    token,
    user: publicUser(newUser),
    organization: createdOrg ? hydrateOrg(state, createdOrg, true) : undefined,
  });
});

app.post('/api/auth/login', rateLimit(20, 60_000), async (req, res) => {
  const parsed = loginSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: 'Please enter a valid email and password.' });
    return;
  }

  const state = getStore();
  const emailLower = parsed.data.email.toLowerCase();
  const envPasscode = process.env.ADMIN_PASSCODE?.trim();
  const envAdminEmail = (process.env.ADMIN_EMAIL?.trim() || 'admin@hopebridge.org').toLowerCase();

  // Environment-configured admin override
  if (envPasscode && emailLower === envAdminEmail) {
    const a = Buffer.from(parsed.data.password);
    const b = Buffer.from(envPasscode);
    const match = a.length === b.length && crypto.timingSafeEqual(a, b);
    if (!match) {
      res.status(401).json({ error: 'Invalid email or password.' });
      return;
    }

    let adminUser = state.users.find((u) => u.email.toLowerCase() === envAdminEmail);
    if (!adminUser) {
      const now = new Date().toISOString();
      adminUser = {
        id: 'usr-env-admin',
        fullName: 'HopeBridge Administrator',
        email: envAdminEmail,
        passwordHash: await bcrypt.hash(envPasscode, 10),
        role: 'admin',
        preferredLanguage: 'en',
        isSuspended: false,
        createdAt: now,
        updatedAt: now,
      };
      state.users.push(adminUser);
      saveStore(state);
    }

    const token = signToken({ userId: adminUser.id, role: 'admin', email: adminUser.email });
    res.json({ token, user: publicUser(adminUser) });
    return;
  }

  const user = state.users.find((u) => u.email.toLowerCase() === emailLower);
  if (!user) {
    res.status(401).json({ error: 'Invalid email or password.' });
    return;
  }

  const valid = await bcrypt.compare(parsed.data.password, user.passwordHash);
  if (!valid) {
    res.status(401).json({ error: 'Invalid email or password.' });
    return;
  }

  if (user.isSuspended) {
    res.status(403).json({ error: user.suspensionReason || 'Your account has been suspended.' });
    return;
  }

  addAuditLog(state, {
    actorUserId: user.id,
    actorRole: user.role,
    action: 'USER_SIGNED_IN',
    entityType: 'user',
    entityId: user.id,
    details: { role: user.role },
  });
  saveStore(state);

  const token = signToken({ userId: user.id, role: user.role, email: user.email });
  res.json({ token, user: publicUser(user) });
});

app.get('/api/auth/me', requireAuth, (req, res) => {
  const state = getStore();
  const user = state.users.find((u) => u.id === req.authUser!.userId)!;
  const organization =
    user.role === 'foundation'
      ? state.organizations.find((o) => o.ownerUserId === user.id)
      : undefined;
  res.json({
    user: publicUser(user),
    organization: organization ? hydrateOrg(state, organization, true) : undefined,
    unreadNotifications: state.notifications.filter((n) => n.userId === user.id && !n.isRead).length,
  });
});

app.patch('/api/auth/profile', requireAuth, (req, res) => {
  const schema = z.object({
    fullName: z.string().trim().min(2).max(120).optional(),
    phone: z.string().trim().max(30).optional(),
    city: z.string().trim().max(100).optional(),
    state: z.string().trim().max(100).optional(),
    preferredLanguage: z.enum(['en', 'te', 'hi']).optional(),
  });
  const parsed = schema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: 'Invalid profile update fields.' });
    return;
  }

  const state = getStore();
  const user = state.users.find((u) => u.id === req.authUser!.userId)!;
  Object.assign(user, parsed.data, { updatedAt: new Date().toISOString() });
  saveStore(state);
  res.json({ user: publicUser(user) });
});

// -----------------------------------------------------------------------------
// PUBLIC FOUNDATIONS DIRECTORY (APPROVED ONLY)
// -----------------------------------------------------------------------------

app.get('/api/foundations', (req, res) => {
  const state = getStore();
  const q = String(req.query.q || '').trim().toLowerCase();
  const city = String(req.query.city || '').trim().toLowerCase();
  const stateFilter = String(req.query.state || '').trim().toLowerCase();
  const category = String(req.query.category || '').trim();
  const availableOnly = req.query.availableOnly === 'true';

  const results = state.organizations
    .filter((org) => org.verificationStatus === 'approved')
    .map((org) => hydrateOrg(state, org, false))
    .filter((org) => {
      if (q && !`${org.name} ${org.city} ${org.state} ${org.description}`.toLowerCase().includes(q)) {
        return false;
      }
      if (city && !org.city.toLowerCase().includes(city)) {
        return false;
      }
      if (stateFilter && org.state.toLowerCase() !== stateFilter) {
        return false;
      }
      if (category && !org.services.includes(category as AssistanceCategory)) {
        return false;
      }
      if (availableOnly && (org.totalAvailableBeds ?? 0) <= 0) {
        return false;
      }
      return true;
    });

  res.json({ foundations: results });
});

app.get('/api/foundations/:id', (req, res) => {
  const state = getStore();
  const org = state.organizations.find((o) => o.id === req.params.id);
  if (!org) {
    res.status(404).json({ error: 'Foundation not found.' });
    return;
  }

  const caller = parseAuthHeader(req);
  const canViewUnapproved =
    caller && (caller.role === 'admin' || caller.userId === org.ownerUserId);

  if (org.verificationStatus !== 'approved' && !canViewUnapproved) {
    res.status(404).json({ error: 'This foundation is not publicly listed.' });
    return;
  }

  res.json({ foundation: hydrateOrg(state, org, Boolean(canViewUnapproved)) });
});

app.post('/api/foundations/recommend', (req, res) => {
  const schema = z.object({
    city: z.string().trim().max(100).default(''),
    state: z.string().trim().max(100).default(''),
    assistanceCategory: assistanceCategoryEnum,
  });
  const parsed = schema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: 'Invalid matching criteria.' });
    return;
  }

  const state = getStore();
  const recommendations = rankFoundationsDeterministically(state, parsed.data);
  res.json({ recommendations });
});

app.post('/api/ai/match-foundations', rateLimit(10, 60_000), async (req, res) => {
  const schema = z.object({
    city: z.string().trim().min(2).max(100),
    state: z.string().trim().min(2).max(100),
    assistanceCategory: assistanceCategoryEnum,
    ageGroup: z.string().trim().min(1).max(60),
    situationSummary: z.string().trim().min(10).max(800),
  });
  const parsed = schema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: 'Please complete location, category, age group, and situation description first.' });
    return;
  }

  if (!isGeminiConfigured()) {
    res.status(503).json({
      error: 'AI-assisted matching is unavailable because GEMINI_API_KEY is not configured in Settings > Secrets. You can still use standard directory recommendations.',
    });
    return;
  }

  try {
    const state = getStore();
    const approved = state.organizations.filter((o) => o.verificationStatus === 'approved');
    const matches = await matchFoundationsWithGemini(
      parsed.data,
      approved,
      state.shelters,
      state.shelterAvailability
    );
    res.json({ matches });
  } catch (err) {
    console.error('AI matching error:', err);
    res.status(502).json({
      error: 'Unable to complete AI-assisted matching right now. Please try again or use standard directory matching.',
    });
  }
});

// -----------------------------------------------------------------------------
// REFERRAL SUBMISSION & TRACKING
// -----------------------------------------------------------------------------

app.post('/api/requests', rateLimit(15, 60_000), (req, res) => {
  const parsed = createRequestSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({
      error:
        parsed.error.issues[0]?.message ||
        'Please complete all required fields and confirm informed consent.',
    });
    return;
  }

  const state = getStore();
  const caller = parseAuthHeader(req);
  const data = parsed.data;
  const now = new Date().toISOString();

  // Only match to approved foundations
  let matchedOrg: StoredOrganization | undefined;
  if (data.preferredOrganizationId) {
    matchedOrg = state.organizations.find(
      (o) => o.id === data.preferredOrganizationId && o.verificationStatus === 'approved'
    );
  }
  if (!matchedOrg) {
    const ranked = rankFoundationsDeterministically(state, {
      city: data.city,
      state: data.state,
      assistanceCategory: data.assistanceCategory,
    });
    if (ranked[0]) {
      matchedOrg = state.organizations.find((o) => o.id === ranked[0].organizationId);
    }
  }

  state.meta.requestSeq += 1;
  const requestCode = `HB-${state.meta.requestSeq}`;
  const requestId = `req-${crypto.randomUUID().slice(0, 10)}`;
  const initialStatus: RequestStatus = matchedOrg ? 'Foundation Matched' : 'Submitted';

  const newRequest = {
    id: requestId,
    requestCode,
    citizenUserId: caller?.userId ?? null,
    isAnonymous: data.isAnonymous,
    personPreferredName: data.isAnonymous ? undefined : data.personPreferredName || undefined,
    ageGroup: data.ageGroup,
    gender: data.gender || undefined,
    approximateLocation: data.approximateLocation,
    city: data.city,
    state: data.state,
    assistanceCategory: data.assistanceCategory,
    description: data.description,
    preferredContactMethod: data.preferredContactMethod,
    contactDetails: data.isAnonymous ? undefined : data.contactDetails || undefined,
    additionalInfo: data.additionalInfo || undefined,
    informedConsentConfirmed: true,
    status: initialStatus,
    matchedOrganizationId: matchedOrg?.id ?? null,
    createdAt: now,
    updatedAt: now,
  };
  state.assistanceRequests.unshift(newRequest);

  state.requestStatusHistory.push({
    id: `hist-${crypto.randomUUID().slice(0, 8)}`,
    requestId,
    status: 'Submitted',
    note: 'Help referral submitted with confirmed informed consent.',
    changedByUserId: caller?.userId ?? null,
    changedByRole: caller?.role ?? 'citizen',
    createdAt: now,
  });

  if (matchedOrg) {
    const firstShelter = state.shelters.find((s) => s.organizationId === matchedOrg!.id);
    state.requestAssignments.unshift({
      id: `asgn-${crypto.randomUUID().slice(0, 8)}`,
      requestId,
      organizationId: matchedOrg.id,
      shelterId: firstShelter?.id,
      assignmentStatus: 'Foundation Matched',
      availabilityConfirmed: false,
      assignedAt: now,
      updatedAt: now,
    });

    state.requestStatusHistory.push({
      id: `hist-${crypto.randomUUID().slice(0, 8)}`,
      requestId,
      status: 'Foundation Matched',
      note: `Referral routed to ${matchedOrg.name} for availability confirmation.`,
      changedByRole: 'system',
      createdAt: now,
    });

    addNotification(state, {
      userId: matchedOrg.ownerUserId,
      title: `New Referral ${requestCode}`,
      message: `A new ${data.assistanceCategory.replace(/_/g, ' ')} referral in ${data.city}, ${data.state} awaits your review.`,
      relatedEntityType: 'request',
      relatedEntityId: requestId,
    });
  }

  if (caller?.userId) {
    addNotification(state, {
      userId: caller.userId,
      title: `Referral ${requestCode} Submitted`,
      message: matchedOrg
        ? `Your referral was routed to ${matchedOrg.name}. Admission depends on confirmed availability.`
        : 'Your referral has been submitted and is awaiting review.',
      relatedEntityType: 'request',
      relatedEntityId: requestId,
    });
  }

  addAuditLog(state, {
    actorUserId: caller?.userId ?? null,
    actorRole: caller?.role ?? 'citizen',
    action: 'REFERRAL_SUBMITTED',
    entityType: 'assistance_request',
    entityId: requestId,
    details: { requestCode, city: data.city, state: data.state, category: data.assistanceCategory, isAnonymous: data.isAnonymous },
  });

  saveStore(state);
  res.status(201).json({
    request: {
      ...newRequest,
      matchedOrganizationName: matchedOrg?.name,
      history: state.requestStatusHistory.filter((h) => h.requestId === requestId),
    },
  });
});

// Privacy-safe public tracking (never exposes name, exact location, or contact info)
app.get('/api/requests/track/:code', (req, res) => {
  const code = req.params.code.trim().toUpperCase();
  const state = getStore();
  const found = state.assistanceRequests.find((r) => r.requestCode.toUpperCase() === code);
  if (!found) {
    res.status(404).json({ error: 'No referral found matching that Request ID.' });
    return;
  }

  const org = found.matchedOrganizationId
    ? state.organizations.find((o) => o.id === found.matchedOrganizationId)
    : undefined;
  const history = state.requestStatusHistory
    .filter((h) => h.requestId === found.id)
    .sort((a, b) => a.createdAt.localeCompare(b.createdAt));

  res.json({
    tracked: {
      requestCode: found.requestCode,
      status: found.status,
      city: found.city,
      state: found.state,
      assistanceCategory: found.assistanceCategory,
      matchedOrganizationName: org?.name,
      createdAt: found.createdAt,
      updatedAt: found.updatedAt,
      history,
    },
  });
});

// -----------------------------------------------------------------------------
// CITIZEN DASHBOARD ROUTES
// -----------------------------------------------------------------------------

app.get('/api/citizen/requests', requireAuth, (req, res) => {
  const state = getStore();
  const mine = state.assistanceRequests
    .filter((r) => r.citizenUserId === req.authUser!.userId)
    .map((r) => {
      const org = r.matchedOrganizationId
        ? state.organizations.find((o) => o.id === r.matchedOrganizationId)
        : undefined;
      const history = state.requestStatusHistory
        .filter((h) => h.requestId === r.id)
        .sort((a, b) => a.createdAt.localeCompare(b.createdAt));
      const assignment = state.requestAssignments.find((a) => a.requestId === r.id);
      return { ...r, matchedOrganizationName: org?.name, history, assignment };
    });

  const stats = {
    total: mine.length,
    pending: mine.filter((r) =>
      ['Submitted', 'Under Review', 'Foundation Matched', 'Additional Information Required'].includes(r.status)
    ).length,
    accepted: mine.filter((r) => ['Accepted', 'Assistance Arranged'].includes(r.status)).length,
    completed: mine.filter((r) => r.status === 'Completed').length,
  };

  res.json({ requests: mine, stats });
});

app.post('/api/citizen/requests/:id/respond', requireAuth, (req, res) => {
  const schema = z.object({ additionalInfo: z.string().trim().min(3).max(1000) });
  const parsed = schema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: 'Please provide the requested follow-up details.' });
    return;
  }

  const state = getStore();
  const request = state.assistanceRequests.find((r) => r.id === req.params.id);
  if (!request || request.citizenUserId !== req.authUser!.userId) {
    res.status(404).json({ error: 'Referral not found.' });
    return;
  }

  const now = new Date().toISOString();
  request.additionalInfo = parsed.data.additionalInfo;
  request.status = 'Under Review';
  request.updatedAt = now;

  state.requestStatusHistory.push({
    id: `hist-${crypto.randomUUID().slice(0, 8)}`,
    requestId: request.id,
    status: 'Under Review',
    note: 'Referring citizen provided additional requested information.',
    changedByUserId: req.authUser!.userId,
    changedByRole: 'citizen',
    createdAt: now,
  });

  if (request.matchedOrganizationId) {
    const org = state.organizations.find((o) => o.id === request.matchedOrganizationId);
    if (org) {
      addNotification(state, {
        userId: org.ownerUserId,
        title: `Follow-up Received (${request.requestCode})`,
        message: 'The referring citizen provided the additional information you requested.',
        relatedEntityType: 'request',
        relatedEntityId: request.id,
      });
    }
  }

  saveStore(state);
  res.json({ request });
});

// -----------------------------------------------------------------------------
// FOUNDATION DASHBOARD ROUTES
// -----------------------------------------------------------------------------

app.get('/api/foundation/dashboard', requireAuth, requireRole('foundation'), (req, res) => {
  const state = getStore();
  const org = state.organizations.find((o) => o.ownerUserId === req.authUser!.userId);
  if (!org) {
    res.status(404).json({ error: 'Organization profile not found for this account.' });
    return;
  }

  const hydratedOrg = hydrateOrg(state, org, true);
  const assignments = state.requestAssignments.filter((a) => a.organizationId === org.id);

  // Security rule: unverified foundations cannot view sensitive referral details
  const requests =
    org.verificationStatus === 'approved'
      ? assignments
          .map((asgn) => {
            const r = state.assistanceRequests.find((reqItem) => reqItem.id === asgn.requestId);
            if (!r) return null;
            const history = state.requestStatusHistory
              .filter((h) => h.requestId === r.id)
              .sort((a, b) => a.createdAt.localeCompare(b.createdAt));
            return {
              ...r,
              matchedOrganizationName: org.name,
              assignment: asgn,
              history,
            };
          })
          .filter(Boolean)
      : [];

  const stats = {
    totalRequests: requests.length,
    pendingRequests: requests.filter(
      (r) => r && ['Submitted', 'Under Review', 'Foundation Matched', 'Additional Information Required'].includes(r.status)
    ).length,
    acceptedRequests: requests.filter(
      (r) => r && ['Accepted', 'Assistance Arranged'].includes(r.status)
    ).length,
    completedReferrals: requests.filter((r) => r && r.status === 'Completed').length,
    availableBeds: hydratedOrg.totalAvailableBeds ?? 0,
  };

  res.json({ organization: hydratedOrg, requests, stats });
});

app.patch('/api/foundation/profile', requireAuth, requireRole('foundation'), (req, res) => {
  const schema = z.object({
    name: z.string().trim().min(2).max(180).optional(),
    description: z.string().trim().min(10).max(600).optional(),
    about: z.string().trim().max(2000).optional(),
    address: z.string().trim().min(5).max(300).optional(),
    contactPhone: z.string().trim().min(6).max(30).optional(),
    website: z.string().trim().max(255).optional().or(z.literal('')),
    services: z.array(assistanceCategoryEnum).min(1).optional(),
  });
  const parsed = schema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.issues[0]?.message || 'Invalid profile update.' });
    return;
  }

  const state = getStore();
  const org = state.organizations.find((o) => o.ownerUserId === req.authUser!.userId);
  if (!org) {
    res.status(404).json({ error: 'Organization not found.' });
    return;
  }

  const websiteClean =
    parsed.data.website && /^https?:\/\//i.test(parsed.data.website) ? parsed.data.website : undefined;

  Object.assign(org, {
    ...parsed.data,
    website: parsed.data.website !== undefined ? websiteClean : org.website,
    updatedAt: new Date().toISOString(),
  });

  saveStore(state);
  res.json({ organization: hydrateOrg(state, org, true) });
});

app.post('/api/foundation/documents', requireAuth, requireRole('foundation'), (req, res) => {
  upload.single('document')(req, res, (err) => {
    if (err) {
      res.status(400).json({ error: err.message || 'Document upload failed.' });
      return;
    }
    const file = req.file;
    if (!file) {
      res.status(400).json({ error: 'Please select a PDF, PNG, or JPG verification document.' });
      return;
    }

    const docType = String(req.body.documentType || 'Registration Certificate').trim().slice(0, 80);
    const state = getStore();
    const org = state.organizations.find((o) => o.ownerUserId === req.authUser!.userId);
    if (!org) {
      res.status(404).json({ error: 'Organization not found.' });
      return;
    }

    const docRecord = {
      id: `doc-${crypto.randomUUID().slice(0, 10)}`,
      organizationId: org.id,
      documentType: docType,
      originalFilename: path.basename(file.originalname),
      storageFilename: file.filename,
      mimeType: file.mimetype,
      sizeBytes: file.size,
      verified: false,
      createdAt: new Date().toISOString(),
    };
    state.organizationDocuments.push(docRecord);

    for (const admin of state.users.filter((u) => u.role === 'admin')) {
      addNotification(state, {
        userId: admin.id,
        title: 'Verification Document Uploaded',
        message: `${org.name} uploaded ${docType} for verification review.`,
        relatedEntityType: 'organization',
        relatedEntityId: org.id,
      });
    }

    addAuditLog(state, {
      actorUserId: req.authUser!.userId,
      actorRole: 'foundation',
      action: 'DOCUMENT_UPLOADED',
      entityType: 'organization_document',
      entityId: docRecord.id,
      details: { organizationId: org.id, documentType: docType },
    });

    saveStore(state);
    const { storageFilename: _hidden, ...safe } = docRecord;
    res.status(201).json({ document: safe });
  });
});

app.get('/api/foundation/documents/:docId/download', requireAuth, (req, res) => {
  const state = getStore();
  const doc = state.organizationDocuments.find((d) => d.id === req.params.docId);
  if (!doc || !doc.storageFilename) {
    res.status(404).json({ error: 'Document file not available.' });
    return;
  }

  const org = state.organizations.find((o) => o.id === doc.organizationId);
  const authorized =
    req.authUser!.role === 'admin' || (org && org.ownerUserId === req.authUser!.userId);
  if (!authorized) {
    res.status(403).json({ error: 'Access denied.' });
    return;
  }

  const resolvedPath = path.resolve(UPLOADS_DIR, path.basename(doc.storageFilename));
  if (!resolvedPath.startsWith(UPLOADS_DIR + path.sep) || !fs.existsSync(resolvedPath)) {
    res.status(404).json({ error: 'File not found.' });
    return;
  }

  res.download(resolvedPath, doc.originalFilename);
});

app.post('/api/foundation/shelters', requireAuth, requireRole('foundation'), (req, res) => {
  const schema = z.object({
    name: z.string().trim().min(2).max(160),
    address: z.string().trim().min(5).max(300),
    city: z.string().trim().min(2).max(100),
    state: z.string().trim().min(2).max(100),
    latitude: z.number().min(6).max(38),
    longitude: z.number().min(68).max(98),
    supportedCategories: z.array(assistanceCategoryEnum).min(1),
    totalCapacity: z.number().int().min(0).max(2000),
    availableBeds: z.number().int().min(0).max(2000),
    familyUnitsAvailable: z.number().int().min(0).max(500).default(0),
    accessibleBedsAvailable: z.number().int().min(0).max(500).default(0),
    accessibilityNotes: z.string().trim().max(400).optional(),
    availabilityNote: z.string().trim().max(300).optional(),
  });
  const parsed = schema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.issues[0]?.message || 'Invalid shelter details.' });
    return;
  }

  const state = getStore();
  const org = state.organizations.find((o) => o.ownerUserId === req.authUser!.userId);
  if (!org) {
    res.status(404).json({ error: 'Organization not found.' });
    return;
  }

  const now = new Date().toISOString();
  const shelterId = `shl-${crypto.randomUUID().slice(0, 10)}`;
  const d = parsed.data;

  const shelter = {
    id: shelterId,
    organizationId: org.id,
    name: d.name,
    address: d.address,
    city: d.city,
    state: d.state,
    latitude: d.latitude,
    longitude: d.longitude,
    supportedCategories: d.supportedCategories,
    totalCapacity: d.totalCapacity,
    accessibilityNotes: d.accessibilityNotes,
    createdAt: now,
    updatedAt: now,
  };
  const availability = {
    id: `avail-${crypto.randomUUID().slice(0, 10)}`,
    shelterId,
    availableBeds: Math.min(d.availableBeds, d.totalCapacity),
    familyUnitsAvailable: d.familyUnitsAvailable,
    accessibleBedsAvailable: d.accessibleBedsAvailable,
    availabilityNote: d.availabilityNote,
    updatedBy: req.authUser!.userId,
    updatedAt: now,
  };

  state.shelters.push(shelter);
  state.shelterAvailability.push(availability);
  saveStore(state);
  res.status(201).json({ shelter: { ...shelter, availability } });
});

app.patch('/api/foundation/shelters/:shelterId', requireAuth, requireRole('foundation'), (req, res) => {
  const schema = z.object({
    availableBeds: z.number().int().min(0).max(2000),
    familyUnitsAvailable: z.number().int().min(0).max(500).optional(),
    accessibleBedsAvailable: z.number().int().min(0).max(500).optional(),
    availabilityNote: z.string().trim().max(300).optional(),
  });
  const parsed = schema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: 'Invalid availability values.' });
    return;
  }

  const state = getStore();
  const org = state.organizations.find((o) => o.ownerUserId === req.authUser!.userId);
  const shelter = state.shelters.find((s) => s.id === req.params.shelterId);
  if (!org || !shelter || shelter.organizationId !== org.id) {
    res.status(404).json({ error: 'Shelter not found.' });
    return;
  }

  let av = state.shelterAvailability.find((a) => a.shelterId === shelter.id);
  const now = new Date().toISOString();
  if (!av) {
    av = {
      id: `avail-${crypto.randomUUID().slice(0, 10)}`,
      shelterId: shelter.id,
      availableBeds: Math.min(parsed.data.availableBeds, shelter.totalCapacity),
      familyUnitsAvailable: parsed.data.familyUnitsAvailable ?? 0,
      accessibleBedsAvailable: parsed.data.accessibleBedsAvailable ?? 0,
      availabilityNote: parsed.data.availabilityNote,
      updatedBy: req.authUser!.userId,
      updatedAt: now,
    };
    state.shelterAvailability.push(av);
  } else {
    av.availableBeds = Math.min(parsed.data.availableBeds, shelter.totalCapacity);
    if (parsed.data.familyUnitsAvailable !== undefined) av.familyUnitsAvailable = parsed.data.familyUnitsAvailable;
    if (parsed.data.accessibleBedsAvailable !== undefined) av.accessibleBedsAvailable = parsed.data.accessibleBedsAvailable;
    if (parsed.data.availabilityNote !== undefined) av.availabilityNote = parsed.data.availabilityNote;
    av.updatedBy = req.authUser!.userId;
    av.updatedAt = now;
  }

  shelter.updatedAt = now;
  saveStore(state);
  res.json({ shelter: { ...shelter, availability: av } });
});

app.patch('/api/foundation/requests/:requestId', requireAuth, requireRole('foundation'), (req, res) => {
  const schema = z.object({
    status: z.enum([
      'Accepted',
      'Rejected',
      'Additional Information Required',
      'Assistance Arranged',
      'Completed',
      'Alternative Support Suggested',
    ]),
    availabilityConfirmed: z.boolean().default(false),
    note: z.string().trim().max(600).optional(),
  });
  const parsed = schema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: 'Invalid status update payload.' });
    return;
  }

  const state = getStore();
  const org = state.organizations.find((o) => o.ownerUserId === req.authUser!.userId);
  if (!org || org.verificationStatus !== 'approved') {
    res.status(403).json({ error: 'Only verified foundations can manage referral decisions.' });
    return;
  }

  const assignment = state.requestAssignments.find(
    (a) => a.requestId === req.params.requestId && a.organizationId === org.id
  );
  const request = state.assistanceRequests.find((r) => r.id === req.params.requestId);
  if (!assignment || !request) {
    res.status(404).json({ error: 'Assigned referral not found.' });
    return;
  }

  const { status, availabilityConfirmed, note } = parsed.data;
  if (status === 'Accepted' && !availabilityConfirmed) {
    res.status(400).json({
      error: 'Please confirm actual shelter availability before accepting this referral.',
    });
    return;
  }
  if ((status === 'Rejected' || status === 'Alternative Support Suggested') && !note) {
    res.status(400).json({
      error: 'Please include a clear reason or alternative guidance for this decision.',
    });
    return;
  }

  const now = new Date().toISOString();
  assignment.assignmentStatus = status;
  assignment.availabilityConfirmed = availabilityConfirmed || assignment.availabilityConfirmed;
  assignment.decisionReason = note || assignment.decisionReason;
  assignment.respondedAt = assignment.respondedAt || now;
  assignment.updatedAt = now;

  request.status = status;
  request.updatedAt = now;

  state.requestStatusHistory.push({
    id: `hist-${crypto.randomUUID().slice(0, 8)}`,
    requestId: request.id,
    status,
    note: note || `Updated to ${status} by ${org.name}.`,
    changedByUserId: req.authUser!.userId,
    changedByRole: 'foundation',
    createdAt: now,
  });

  if (request.citizenUserId) {
    addNotification(state, {
      userId: request.citizenUserId,
      title: `Referral ${request.requestCode}: ${status}`,
      message: note || `${org.name} updated the status of your referral to ${status}.`,
      relatedEntityType: 'request',
      relatedEntityId: request.id,
    });
  }

  addAuditLog(state, {
    actorUserId: req.authUser!.userId,
    actorRole: 'foundation',
    action: `REFERRAL_${status.toUpperCase().replace(/\s+/g, '_')}`,
    entityType: 'assistance_request',
    entityId: request.id,
    details: { organizationId: org.id, requestCode: request.requestCode, availabilityConfirmed },
  });

  saveStore(state);
  res.json({ request, assignment });
});

// -----------------------------------------------------------------------------
// ADMIN DASHBOARD ROUTES
// -----------------------------------------------------------------------------

app.get('/api/admin/overview', requireAuth, requireRole('admin'), (_req, res) => {
  const state = getStore();
  const citizens = state.users.filter((u) => u.role === 'citizen');
  const foundations = state.organizations.map((o) => hydrateOrg(state, o, true));
  const verifiedFoundations = foundations.filter((o) => o.verificationStatus === 'approved');
  const pendingFoundations = foundations.filter((o) => o.verificationStatus === 'pending');

  const requests = state.assistanceRequests.map((r) => ({
    ...r,
    matchedOrganizationName: r.matchedOrganizationId
      ? state.organizations.find((o) => o.id === r.matchedOrganizationId)?.name
      : undefined,
    history: state.requestStatusHistory.filter((h) => h.requestId === r.id),
  }));

  const complaints = state.complaints.map((c) => ({
    ...c,
    targetOrganizationName: c.targetOrganizationId
      ? state.organizations.find((o) => o.id === c.targetOrganizationId)?.name
      : undefined,
  }));

  res.json({
    stats: {
      totalCitizens: citizens.length,
      totalFoundations: foundations.length,
      verifiedFoundations: verifiedFoundations.length,
      pendingApplications: pendingFoundations.length,
      totalRequests: requests.length,
      pendingRequests: requests.filter((r) =>
        ['Submitted', 'Under Review', 'Foundation Matched', 'Additional Information Required'].includes(r.status)
      ).length,
      completedReferrals: requests.filter((r) => r.status === 'Completed').length,
      openComplaints: complaints.filter((c) => c.status === 'open').length,
    },
    users: state.users.map(publicUser),
    organizations: foundations,
    requests,
    complaints,
    auditLogs: state.auditLogs.slice(0, 100),
    contactMessages: state.contactMessages.slice(0, 50),
  });
});

app.patch('/api/admin/organizations/:orgId/verify', requireAuth, requireRole('admin'), (req, res) => {
  const schema = z.object({
    decision: z.enum(['approved', 'rejected', 'suspended']),
    reason: z.string().trim().max(500).optional(),
  });
  const parsed = schema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: 'Invalid verification decision.' });
    return;
  }

  if (parsed.data.decision === 'rejected' && !parsed.data.reason) {
    res.status(400).json({ error: 'Please provide a reason when rejecting an application.' });
    return;
  }

  const state = getStore();
  const org = state.organizations.find((o) => o.id === req.params.orgId);
  if (!org) {
    res.status(404).json({ error: 'Organization not found.' });
    return;
  }

  const now = new Date().toISOString();
  org.verificationStatus = parsed.data.decision;
  org.rejectionReason = parsed.data.decision === 'rejected' ? parsed.data.reason : undefined;
  if (parsed.data.decision === 'approved') {
    org.verifiedAt = now;
    for (const doc of state.organizationDocuments.filter((d) => d.organizationId === org.id)) {
      doc.verified = true;
      doc.reviewedBy = req.authUser!.userId;
      doc.reviewedAt = now;
    }
  }
  org.updatedAt = now;

  addNotification(state, {
    userId: org.ownerUserId,
    title: `Verification ${parsed.data.decision === 'approved' ? 'Approved' : parsed.data.decision === 'rejected' ? 'Rejected' : 'Suspended'}`,
    message:
      parsed.data.decision === 'approved'
        ? `${org.name} is now verified and visible in public foundation searches.`
        : parsed.data.reason || `${org.name} verification status updated to ${parsed.data.decision}.`,
    relatedEntityType: 'organization',
    relatedEntityId: org.id,
  });

  addAuditLog(state, {
    actorUserId: req.authUser!.userId,
    actorRole: 'admin',
    action: `ORGANIZATION_${parsed.data.decision.toUpperCase()}`,
    entityType: 'organization',
    entityId: org.id,
    details: { name: org.name, reason: parsed.data.reason },
  });

  saveStore(state);
  res.json({ organization: hydrateOrg(state, org, true) });
});

app.patch('/api/admin/users/:userId/suspend', requireAuth, requireRole('admin'), (req, res) => {
  const schema = z.object({
    isSuspended: z.boolean(),
    reason: z.string().trim().max(300).optional(),
  });
  const parsed = schema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: 'Invalid suspension request.' });
    return;
  }

  const state = getStore();
  const target = state.users.find((u) => u.id === req.params.userId);
  if (!target) {
    res.status(404).json({ error: 'User not found.' });
    return;
  }
  if (target.role === 'admin') {
    res.status(400).json({ error: 'Administrator accounts cannot be suspended from this panel.' });
    return;
  }

  target.isSuspended = parsed.data.isSuspended;
  target.suspensionReason = parsed.data.isSuspended ? parsed.data.reason || 'Suspended by administrator.' : undefined;
  target.updatedAt = new Date().toISOString();

  addAuditLog(state, {
    actorUserId: req.authUser!.userId,
    actorRole: 'admin',
    action: parsed.data.isSuspended ? 'USER_SUSPENDED' : 'USER_REACTIVATED',
    entityType: 'user',
    entityId: target.id,
    details: { email: target.email, reason: target.suspensionReason },
  });

  saveStore(state);
  res.json({ user: publicUser(target) });
});

app.patch('/api/admin/complaints/:complaintId', requireAuth, requireRole('admin'), (req, res) => {
  const schema = z.object({
    status: z.enum(['open', 'reviewing', 'resolved', 'dismissed']),
    resolutionNote: z.string().trim().max(500).optional(),
  });
  const parsed = schema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: 'Invalid complaint update.' });
    return;
  }

  const state = getStore();
  const complaint = state.complaints.find((c) => c.id === req.params.complaintId);
  if (!complaint) {
    res.status(404).json({ error: 'Complaint not found.' });
    return;
  }

  complaint.status = parsed.data.status;
  complaint.resolutionNote = parsed.data.resolutionNote;
  complaint.resolvedBy = req.authUser!.userId;
  complaint.updatedAt = new Date().toISOString();

  addAuditLog(state, {
    actorUserId: req.authUser!.userId,
    actorRole: 'admin',
    action: 'COMPLAINT_UPDATED',
    entityType: 'complaint',
    entityId: complaint.id,
    details: { status: complaint.status },
  });

  saveStore(state);
  res.json({ complaint });
});

// -----------------------------------------------------------------------------
// NOTIFICATIONS, COMPLAINTS & CONTACT
// -----------------------------------------------------------------------------

app.get('/api/notifications', requireAuth, (req, res) => {
  const state = getStore();
  const notifications = state.notifications.filter((n) => n.userId === req.authUser!.userId);
  res.json({ notifications });
});

app.patch('/api/notifications/:id/read', requireAuth, (req, res) => {
  const state = getStore();
  const ntf = state.notifications.find(
    (n) => n.id === req.params.id && n.userId === req.authUser!.userId
  );
  if (!ntf) {
    res.status(404).json({ error: 'Notification not found.' });
    return;
  }
  ntf.isRead = true;
  saveStore(state);
  res.json({ notification: ntf });
});

app.patch('/api/notifications/read-all', requireAuth, (req, res) => {
  const state = getStore();
  for (const n of state.notifications) {
    if (n.userId === req.authUser!.userId) n.isRead = true;
  }
  saveStore(state);
  res.json({ ok: true });
});

app.post('/api/complaints', rateLimit(10, 60_000), (req, res) => {
  const schema = z.object({
    subject: z.string().trim().min(4).max(180),
    description: z.string().trim().min(10).max(1200),
    targetOrganizationId: z.string().trim().optional(),
    relatedRequestCode: z.string().trim().max(32).optional(),
  });
  const parsed = schema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.issues[0]?.message || 'Please complete the issue report.' });
    return;
  }

  const state = getStore();
  const caller = parseAuthHeader(req);
  const now = new Date().toISOString();
  const complaint = {
    id: `cmp-${crypto.randomUUID().slice(0, 8)}`,
    reporterUserId: caller?.userId ?? null,
    targetOrganizationId: parsed.data.targetOrganizationId || null,
    relatedRequestCode: parsed.data.relatedRequestCode || undefined,
    subject: parsed.data.subject,
    description: parsed.data.description,
    status: 'open' as const,
    createdAt: now,
    updatedAt: now,
  };
  state.complaints.unshift(complaint);

  for (const admin of state.users.filter((u) => u.role === 'admin')) {
    addNotification(state, {
      userId: admin.id,
      title: 'New Issue Reported',
      message: complaint.subject,
      relatedEntityType: 'complaint',
      relatedEntityId: complaint.id,
    });
  }

  addAuditLog(state, {
    actorUserId: caller?.userId ?? null,
    actorRole: caller?.role ?? 'public',
    action: 'COMPLAINT_SUBMITTED',
    entityType: 'complaint',
    entityId: complaint.id,
    details: { subject: complaint.subject },
  });

  saveStore(state);
  res.status(201).json({ complaint });
});

app.post('/api/contact', rateLimit(10, 60_000), (req, res) => {
  const schema = z.object({
    name: z.string().trim().min(2).max(120),
    email: z.string().trim().email().max(255),
    topic: z.string().trim().min(2).max(100),
    message: z.string().trim().min(10).max(1500),
  });
  const parsed = schema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: 'Please provide your name, a valid email, and a message.' });
    return;
  }

  const state = getStore();
  state.contactMessages.unshift({
    id: `msg-${crypto.randomUUID().slice(0, 8)}`,
    ...parsed.data,
    createdAt: new Date().toISOString(),
  });
  saveStore(state);
  res.status(201).json({ ok: true });
});

// JSON error fallback for API routes
app.use('/api', (_req, res) => {
  res.status(404).json({ error: 'API endpoint not found.' });
});

// -----------------------------------------------------------------------------
// VITE MIDDLEWARE (DEV) OR STATIC SERVING (PROD)
// -----------------------------------------------------------------------------

async function start() {
  if (process.env.NODE_ENV !== 'production') {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(process.cwd(), 'dist');
    app.use(express.static(distDir));
    app.get('*', (_req, res) => {
      res.sendFile(path.resolve(distDir, 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`HopeBridge server running on http://localhost:${PORT}`);
  });
}

start().catch((err) => {
  console.error('Failed to start HopeBridge server:', err);
  process.exit(1);
});
