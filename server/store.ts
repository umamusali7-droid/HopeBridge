import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import bcrypt from 'bcryptjs';

export type UserRole = 'citizen' | 'foundation' | 'admin';
export type VerificationStatus = 'pending' | 'approved' | 'rejected' | 'suspended';
export type AssistanceCategory =
  | 'emergency_shelter'
  | 'long_term_shelter'
  | 'elderly_care'
  | 'family_accommodation'
  | 'disability_accessible'
  | 'general_shelter';
export type RequestStatus =
  | 'Submitted'
  | 'Under Review'
  | 'Foundation Matched'
  | 'Accepted'
  | 'Additional Information Required'
  | 'Assistance Arranged'
  | 'Completed'
  | 'Rejected'
  | 'Alternative Support Suggested';

export interface StoredUser {
  id: string;
  fullName: string;
  email: string;
  passwordHash: string;
  phone?: string;
  city?: string;
  state?: string;
  role: UserRole;
  preferredLanguage: 'en' | 'te' | 'hi';
  isSuspended: boolean;
  suspensionReason?: string;
  createdAt: string;
  updatedAt: string;
}

export interface StoredOrganization {
  id: string;
  ownerUserId: string;
  name: string;
  registrationNumber?: string;
  description: string;
  about: string;
  city: string;
  state: string;
  address: string;
  contactEmail: string;
  contactPhone: string;
  website?: string;
  logoUrl?: string;
  coverImageUrl?: string;
  services: AssistanceCategory[];
  verificationStatus: VerificationStatus;
  rejectionReason?: string;
  isSample: boolean;
  verifiedAt?: string;
  createdAt: string;
  updatedAt: string;
}

export interface StoredOrgDocument {
  id: string;
  organizationId: string;
  documentType: string;
  originalFilename: string;
  storageFilename: string;
  mimeType: string;
  sizeBytes: number;
  verified: boolean;
  reviewedBy?: string;
  reviewedAt?: string;
  createdAt: string;
}

export interface StoredShelter {
  id: string;
  organizationId: string;
  name: string;
  address: string;
  city: string;
  state: string;
  latitude: number;
  longitude: number;
  supportedCategories: AssistanceCategory[];
  totalCapacity: number;
  accessibilityNotes?: string;
  createdAt: string;
  updatedAt: string;
}

export interface StoredShelterAvailability {
  id: string;
  shelterId: string;
  availableBeds: number;
  familyUnitsAvailable: number;
  accessibleBedsAvailable: number;
  availabilityNote?: string;
  updatedBy?: string;
  updatedAt: string;
}

export interface StoredRequest {
  id: string;
  requestCode: string;
  citizenUserId?: string | null;
  isAnonymous: boolean;
  personPreferredName?: string;
  ageGroup: string;
  gender?: string;
  approximateLocation: string;
  city: string;
  state: string;
  assistanceCategory: AssistanceCategory;
  description: string;
  preferredContactMethod: string;
  contactDetails?: string;
  additionalInfo?: string;
  informedConsentConfirmed: boolean;
  status: RequestStatus;
  matchedOrganizationId?: string | null;
  createdAt: string;
  updatedAt: string;
}

export interface StoredAssignment {
  id: string;
  requestId: string;
  organizationId: string;
  shelterId?: string;
  assignmentStatus: RequestStatus;
  availabilityConfirmed: boolean;
  decisionReason?: string;
  assignedAt: string;
  respondedAt?: string;
  updatedAt: string;
}

export interface StoredStatusHistory {
  id: string;
  requestId: string;
  status: RequestStatus;
  note?: string;
  changedByUserId?: string | null;
  changedByRole: string;
  createdAt: string;
}

export interface StoredNotification {
  id: string;
  userId: string;
  title: string;
  message: string;
  relatedEntityType?: string;
  relatedEntityId?: string;
  isRead: boolean;
  createdAt: string;
}

export interface StoredComplaint {
  id: string;
  reporterUserId?: string | null;
  targetOrganizationId?: string | null;
  relatedRequestCode?: string;
  subject: string;
  description: string;
  status: 'open' | 'reviewing' | 'resolved' | 'dismissed';
  resolutionNote?: string;
  resolvedBy?: string;
  createdAt: string;
  updatedAt: string;
}

export interface StoredAuditLog {
  id: string;
  actorUserId?: string | null;
  actorRole: string;
  action: string;
  entityType: string;
  entityId?: string;
  details: Record<string, unknown>;
  createdAt: string;
}

export interface DatabaseState {
  users: StoredUser[];
  organizations: StoredOrganization[];
  organizationDocuments: StoredOrgDocument[];
  shelters: StoredShelter[];
  shelterAvailability: StoredShelterAvailability[];
  assistanceRequests: StoredRequest[];
  requestAssignments: StoredAssignment[];
  requestStatusHistory: StoredStatusHistory[];
  notifications: StoredNotification[];
  complaints: StoredComplaint[];
  auditLogs: StoredAuditLog[];
  contactMessages: {
    id: string;
    name: string;
    email: string;
    topic: string;
    message: string;
    createdAt: string;
  }[];
  meta: {
    requestSeq: number;
    seededAt: string;
  };
}

export const DATA_DIR = path.resolve(process.cwd(), 'data');
export const UPLOADS_DIR = path.resolve(DATA_DIR, 'uploads');
const STORE_PATH = path.resolve(DATA_DIR, 'hopebridge-store.json');

function ensureDirs() {
  if (!fs.existsSync(DATA_DIR)) {
    fs.mkdirSync(DATA_DIR, { recursive: true });
  }
  if (!fs.existsSync(UPLOADS_DIR)) {
    fs.mkdirSync(UPLOADS_DIR, { recursive: true });
  }
}

export function createInitialSeed(): DatabaseState {
  const now = new Date().toISOString();
  const samplePlaceholderHash = bcrypt.hashSync(crypto.randomBytes(32).toString('hex'), 6);

  const users: StoredUser[] = [
    {
      id: 'usr-sample-org-1',
      fullName: 'Sample Foundation Coordinator (Hyderabad)',
      email: 'asha-kiran.sample@hopebridge.local',
      passwordHash: samplePlaceholderHash,
      city: 'Hyderabad',
      state: 'Telangana',
      role: 'foundation',
      preferredLanguage: 'en',
      isSuspended: false,
      createdAt: now,
      updatedAt: now,
    },
    {
      id: 'usr-sample-org-2',
      fullName: 'Sample Foundation Coordinator (Bengaluru)',
      email: 'karuna-niwas.sample@hopebridge.local',
      passwordHash: samplePlaceholderHash,
      city: 'Bengaluru',
      state: 'Karnataka',
      role: 'foundation',
      preferredLanguage: 'en',
      isSuspended: false,
      createdAt: now,
      updatedAt: now,
    },
    {
      id: 'usr-sample-org-3',
      fullName: 'Sample Foundation Coordinator (Chennai)',
      email: 'nirmal-jyoti.sample@hopebridge.local',
      passwordHash: samplePlaceholderHash,
      city: 'Chennai',
      state: 'Tamil Nadu',
      role: 'foundation',
      preferredLanguage: 'en',
      isSuspended: false,
      createdAt: now,
      updatedAt: now,
    },
    {
      id: 'usr-sample-org-4',
      fullName: 'Sample Foundation Coordinator (Mumbai)',
      email: 'sahara-family.sample@hopebridge.local',
      passwordHash: samplePlaceholderHash,
      city: 'Mumbai',
      state: 'Maharashtra',
      role: 'foundation',
      preferredLanguage: 'hi',
      isSuspended: false,
      createdAt: now,
      updatedAt: now,
    },
    {
      id: 'usr-sample-org-5',
      fullName: 'Sample Foundation Coordinator (New Delhi)',
      email: 'seva-setu.sample@hopebridge.local',
      passwordHash: samplePlaceholderHash,
      city: 'New Delhi',
      state: 'Delhi',
      role: 'foundation',
      preferredLanguage: 'hi',
      isSuspended: false,
      createdAt: now,
      updatedAt: now,
    },
    {
      id: 'usr-sample-org-6',
      fullName: 'Sample Pending Coordinator (Vijayawada)',
      email: 'samvedna-care.sample@hopebridge.local',
      passwordHash: samplePlaceholderHash,
      city: 'Vijayawada',
      state: 'Andhra Pradesh',
      role: 'foundation',
      preferredLanguage: 'te',
      isSuspended: false,
      createdAt: now,
      updatedAt: now,
    },
  ];

  const organizations: StoredOrganization[] = [
    {
      id: 'org-asha-kiran',
      ownerUserId: 'usr-sample-org-1',
      name: 'Asha Kiran Shelter Trust (Sample)',
      registrationNumber: 'DEMO-TG-2019-0412',
      description: 'Demonstration listing offering emergency night shelter, safe transitional beds, and meal support coordination in central Hyderabad.',
      about: 'Asha Kiran Shelter Trust is a clearly labelled sample organization created to demonstrate how HopeBridge connects citizens with verified shelters in Telangana. Real organizations undergo full registration and document review before appearing publicly.',
      city: 'Hyderabad',
      state: 'Telangana',
      address: 'Banjara Hills Road 12 Area, Hyderabad, Telangana (Sample Address)',
      contactEmail: 'intake@asha-kiran.sample.local',
      contactPhone: '+91 40 0000 1011',
      website: 'https://example.org/asha-kiran-sample',
      coverImageUrl: '/src/assets/images/hero_hopebridge_shelter_1798516999146.jpg',
      services: ['emergency_shelter', 'long_term_shelter', 'general_shelter'],
      verificationStatus: 'approved',
      isSample: true,
      verifiedAt: now,
      createdAt: now,
      updatedAt: now,
    },
    {
      id: 'org-karuna-niwas',
      ownerUserId: 'usr-sample-org-2',
      name: 'Karuna Niwas Care Home (Sample)',
      registrationNumber: 'DEMO-KA-2020-1184',
      description: 'Demonstration listing focused on disability-accessible beds, mobility assistance, and dignified transitional housing in Bengaluru.',
      about: 'Karuna Niwas Care Home is a clearly labelled sample listing demonstrating accessible accommodation workflows on HopeBridge. All capacity numbers are placeholder demonstration figures and do not reflect real-world shelter beds.',
      city: 'Bengaluru',
      state: 'Karnataka',
      address: 'Indiranagar 100 Feet Road Vicinity, Bengaluru, Karnataka (Sample Address)',
      contactEmail: 'support@karuna-niwas.sample.local',
      contactPhone: '+91 80 0000 2022',
      website: 'https://example.org/karuna-niwas-sample',
      coverImageUrl: '/src/assets/images/shelter_common_room_1798516998169.jpg',
      services: ['disability_accessible', 'long_term_shelter', 'general_shelter'],
      verificationStatus: 'approved',
      isSample: true,
      verifiedAt: now,
      createdAt: now,
      updatedAt: now,
    },
    {
      id: 'org-nirmal-jyoti',
      ownerUserId: 'usr-sample-org-3',
      name: 'Nirmal Jyoti Elder Care (Sample)',
      registrationNumber: 'DEMO-TN-2018-0739',
      description: 'Demonstration listing for senior citizens needing peaceful, safe long-term care and community veranda housing in Chennai.',
      about: 'Nirmal Jyoti Elder Care is a demonstration profile illustrating how HopeBridge highlights specialized elderly care and accessibility notes for vulnerable older adults.',
      city: 'Chennai',
      state: 'Tamil Nadu',
      address: 'Adyar Canal Bank Road Area, Chennai, Tamil Nadu (Sample Address)',
      contactEmail: 'care@nirmal-jyoti.sample.local',
      contactPhone: '+91 44 0000 3033',
      website: 'https://example.org/nirmal-jyoti-sample',
      coverImageUrl: '/src/assets/images/elderly_care_veranda_1798516999596.jpg',
      services: ['elderly_care', 'long_term_shelter', 'disability_accessible'],
      verificationStatus: 'approved',
      isSample: true,
      verifiedAt: now,
      createdAt: now,
      updatedAt: now,
    },
    {
      id: 'org-sahara-family',
      ownerUserId: 'usr-sample-org-4',
      name: 'Sahara Family Refuge (Sample)',
      registrationNumber: 'DEMO-MH-2021-2241',
      description: 'Demonstration listing offering private family accommodation rooms and safe short-term shelter in Mumbai.',
      about: 'Sahara Family Refuge is a sample organization illustrating family-unit availability tracking and dignified transitional rooms on HopeBridge.',
      city: 'Mumbai',
      state: 'Maharashtra',
      address: 'Andheri West Community Zone, Mumbai, Maharashtra (Sample Address)',
      contactEmail: 'families@sahara-refuge.sample.local',
      contactPhone: '+91 22 0000 4044',
      website: 'https://example.org/sahara-family-sample',
      coverImageUrl: '/src/assets/images/family_transitional_home_1798516999383.jpg',
      services: ['family_accommodation', 'emergency_shelter', 'long_term_shelter'],
      verificationStatus: 'approved',
      isSample: true,
      verifiedAt: now,
      createdAt: now,
      updatedAt: now,
    },
    {
      id: 'org-seva-setu',
      ownerUserId: 'usr-sample-org-5',
      name: 'Seva Setu Night Shelter (Sample)',
      registrationNumber: 'DEMO-DL-2022-0590',
      description: 'Demonstration listing coordinating rapid emergency night shelter referrals and outreach follow-up across central Delhi.',
      about: 'Seva Setu Night Shelter is a sample organization demonstrating multi-service emergency intake workflows in New Delhi. All figures are strictly illustrative.',
      city: 'New Delhi',
      state: 'Delhi',
      address: 'Connaught Place Outreach Corridor, New Delhi (Sample Address)',
      contactEmail: 'desk@seva-setu.sample.local',
      contactPhone: '+91 11 0000 5055',
      website: 'https://example.org/seva-setu-sample',
      coverImageUrl: '/src/assets/images/community_outreach_support_1798516997135.jpg',
      services: ['emergency_shelter', 'general_shelter', 'elderly_care'],
      verificationStatus: 'approved',
      isSample: true,
      verifiedAt: now,
      createdAt: now,
      updatedAt: now,
    },
    {
      id: 'org-samvedna-pending',
      ownerUserId: 'usr-sample-org-6',
      name: 'Samvedna Community Care (Sample Pending)',
      registrationNumber: 'DEMO-AP-2025-0918',
      description: 'Sample foundation application awaiting administrator verification before appearing in public searches.',
      about: 'This pending application lets administrators experience the complete verification review workflow.',
      city: 'Vijayawada',
      state: 'Andhra Pradesh',
      address: 'Governorpet Area, Vijayawada, Andhra Pradesh (Sample Address)',
      contactEmail: 'review@samvedna.sample.local',
      contactPhone: '+91 866 000 6066',
      coverImageUrl: '/src/assets/images/shelter_common_room_1798516998169.jpg',
      services: ['emergency_shelter', 'family_accommodation', 'elderly_care'],
      verificationStatus: 'pending',
      isSample: true,
      createdAt: now,
      updatedAt: now,
    },
  ];

  const organizationDocuments: StoredOrgDocument[] = [
    {
      id: 'doc-sample-1',
      organizationId: 'org-asha-kiran',
      documentType: 'NGO Registration Certificate (Sample)',
      originalFilename: 'asha_kiran_registration_sample.pdf',
      storageFilename: '',
      mimeType: 'application/pdf',
      sizeBytes: 248320,
      verified: true,
      reviewedAt: now,
      createdAt: now,
    },
    {
      id: 'doc-sample-pending-1',
      organizationId: 'org-samvedna-pending',
      documentType: 'Society Registration Certificate (Sample)',
      originalFilename: 'samvedna_society_cert_sample.pdf',
      storageFilename: '',
      mimeType: 'application/pdf',
      sizeBytes: 312450,
      verified: false,
      createdAt: now,
    },
    {
      id: 'doc-sample-pending-2',
      organizationId: 'org-samvedna-pending',
      documentType: 'Shelter Safety Compliance Self-Declaration (Sample)',
      originalFilename: 'samvedna_safety_declaration_sample.pdf',
      storageFilename: '',
      mimeType: 'application/pdf',
      sizeBytes: 184900,
      verified: false,
      createdAt: now,
    },
  ];

  const shelters: StoredShelter[] = [
    {
      id: 'shl-asha-1',
      organizationId: 'org-asha-kiran',
      name: 'Banjara Courtyard Refuge (Sample)',
      address: 'Road No. 12 Vicinity, Banjara Hills, Hyderabad',
      city: 'Hyderabad',
      state: 'Telangana',
      latitude: 17.4126,
      longitude: 78.4384,
      supportedCategories: ['emergency_shelter', 'long_term_shelter', 'general_shelter'],
      totalCapacity: 48,
      accessibilityNotes: 'Ground-floor ramp access and quiet rest area (sample data).',
      createdAt: now,
      updatedAt: now,
    },
    {
      id: 'shl-asha-2',
      organizationId: 'org-asha-kiran',
      name: 'Secunderabad Station Support Wing (Sample)',
      address: 'East Marredpally Zone, Hyderabad',
      city: 'Hyderabad',
      state: 'Telangana',
      latitude: 17.4411,
      longitude: 78.5015,
      supportedCategories: ['emergency_shelter', 'general_shelter'],
      totalCapacity: 32,
      accessibilityNotes: 'Evening intake desk open daily 5 PM – 10 PM (sample data).',
      createdAt: now,
      updatedAt: now,
    },
    {
      id: 'shl-karuna-1',
      organizationId: 'org-karuna-niwas',
      name: 'Indiranagar Accessible Home (Sample)',
      address: '100 Feet Road Vicinity, Indiranagar, Bengaluru',
      city: 'Bengaluru',
      state: 'Karnataka',
      latitude: 12.9719,
      longitude: 77.6412,
      supportedCategories: ['disability_accessible', 'long_term_shelter', 'general_shelter'],
      totalCapacity: 36,
      accessibilityNotes: 'Wheelchair-friendly bathrooms, elevators, and wider doorways (sample data).',
      createdAt: now,
      updatedAt: now,
    },
    {
      id: 'shl-nirmal-1',
      organizationId: 'org-nirmal-jyoti',
      name: 'Adyar Senior Sanctuary (Sample)',
      address: 'Canal Bank Road Vicinity, Adyar, Chennai',
      city: 'Chennai',
      state: 'Tamil Nadu',
      latitude: 13.0012,
      longitude: 80.2565,
      supportedCategories: ['elderly_care', 'long_term_shelter', 'disability_accessible'],
      totalCapacity: 40,
      accessibilityNotes: 'Single-level garden veranda with handrails and nursing desk (sample data).',
      createdAt: now,
      updatedAt: now,
    },
    {
      id: 'shl-sahara-1',
      organizationId: 'org-sahara-family',
      name: 'Andheri Family Transitional House (Sample)',
      address: 'Veera Desai Zone, Andheri West, Mumbai',
      city: 'Mumbai',
      state: 'Maharashtra',
      latitude: 19.1363,
      longitude: 72.8277,
      supportedCategories: ['family_accommodation', 'emergency_shelter', 'long_term_shelter'],
      totalCapacity: 28,
      accessibilityNotes: 'Private partitioned family suites with study corner (sample data).',
      createdAt: now,
      updatedAt: now,
    },
    {
      id: 'shl-seva-1',
      organizationId: 'org-seva-setu',
      name: 'Central Delhi Outreach Shelter (Sample)',
      address: 'Paharganj Outer Zone, New Delhi',
      city: 'New Delhi',
      state: 'Delhi',
      latitude: 28.6448,
      longitude: 77.2167,
      supportedCategories: ['emergency_shelter', 'general_shelter', 'elderly_care'],
      totalCapacity: 60,
      accessibilityNotes: '24-hour emergency desk and warm meal service (sample data).',
      createdAt: now,
      updatedAt: now,
    },
  ];

  const shelterAvailability: StoredShelterAvailability[] = [
    {
      id: 'avail-asha-1',
      shelterId: 'shl-asha-1',
      availableBeds: 9,
      familyUnitsAvailable: 1,
      accessibleBedsAvailable: 2,
      availabilityNote: 'Demonstration capacity only — confirm before referral intake.',
      updatedAt: now,
    },
    {
      id: 'avail-asha-2',
      shelterId: 'shl-asha-2',
      availableBeds: 6,
      familyUnitsAvailable: 0,
      accessibleBedsAvailable: 1,
      availabilityNote: 'Demonstration overnight emergency beds.',
      updatedAt: now,
    },
    {
      id: 'avail-karuna-1',
      shelterId: 'shl-karuna-1',
      availableBeds: 5,
      familyUnitsAvailable: 0,
      accessibleBedsAvailable: 4,
      availabilityNote: 'Demonstration mobility-accessible rooms.',
      updatedAt: now,
    },
    {
      id: 'avail-nirmal-1',
      shelterId: 'shl-nirmal-1',
      availableBeds: 4,
      familyUnitsAvailable: 0,
      accessibleBedsAvailable: 3,
      availabilityNote: 'Demonstration senior care beds.',
      updatedAt: now,
    },
    {
      id: 'avail-sahara-1',
      shelterId: 'shl-sahara-1',
      availableBeds: 7,
      familyUnitsAvailable: 2,
      accessibleBedsAvailable: 1,
      availabilityNote: 'Demonstration family transitional units.',
      updatedAt: now,
    },
    {
      id: 'avail-seva-1',
      shelterId: 'shl-seva-1',
      availableBeds: 12,
      familyUnitsAvailable: 1,
      accessibleBedsAvailable: 2,
      availabilityNote: 'Demonstration emergency beds.',
      updatedAt: now,
    },
  ];

  const sampleRequests: StoredRequest[] = [
    {
      id: 'req-sample-1001',
      requestCode: 'HB-1001',
      citizenUserId: null,
      isAnonymous: true,
      ageGroup: '60+ (Senior)',
      approximateLocation: 'Near public bus stand area (sample)',
      city: 'Hyderabad',
      state: 'Telangana',
      assistanceCategory: 'elderly_care',
      description: 'Sample referral record showing an older adult requesting safe daytime rest and long-term care inquiry with consent.',
      preferredContactMethod: 'In-app update',
      informedConsentConfirmed: true,
      status: 'Foundation Matched',
      matchedOrganizationId: 'org-asha-kiran',
      createdAt: new Date(Date.now() - 86400000 * 2).toISOString(),
      updatedAt: new Date(Date.now() - 86400000).toISOString(),
    },
    {
      id: 'req-sample-1002',
      requestCode: 'HB-1002',
      citizenUserId: null,
      isAnonymous: true,
      ageGroup: 'Family with children',
      approximateLocation: 'Western suburban transit area (sample)',
      city: 'Mumbai',
      state: 'Maharashtra',
      assistanceCategory: 'family_accommodation',
      description: 'Sample referral demonstrating a completed family accommodation connection.',
      preferredContactMethod: 'In-app update',
      informedConsentConfirmed: true,
      status: 'Completed',
      matchedOrganizationId: 'org-sahara-family',
      createdAt: new Date(Date.now() - 86400000 * 5).toISOString(),
      updatedAt: new Date(Date.now() - 86400000 * 3).toISOString(),
    },
  ];

  const requestAssignments: StoredAssignment[] = [
    {
      id: 'asgn-sample-1',
      requestId: 'req-sample-1001',
      organizationId: 'org-asha-kiran',
      shelterId: 'shl-asha-1',
      assignmentStatus: 'Foundation Matched',
      availabilityConfirmed: false,
      assignedAt: new Date(Date.now() - 86400000).toISOString(),
      updatedAt: new Date(Date.now() - 86400000).toISOString(),
    },
    {
      id: 'asgn-sample-2',
      requestId: 'req-sample-1002',
      organizationId: 'org-sahara-family',
      shelterId: 'shl-sahara-1',
      assignmentStatus: 'Completed',
      availabilityConfirmed: true,
      decisionReason: 'Sample record: verified room availability confirmed and family connected safely.',
      assignedAt: new Date(Date.now() - 86400000 * 5).toISOString(),
      respondedAt: new Date(Date.now() - 86400000 * 4).toISOString(),
      updatedAt: new Date(Date.now() - 86400000 * 3).toISOString(),
    },
  ];

  const requestStatusHistory: StoredStatusHistory[] = [
    {
      id: 'hist-1',
      requestId: 'req-sample-1001',
      status: 'Submitted',
      note: 'Referral submitted with informed consent (sample record).',
      changedByRole: 'citizen',
      createdAt: new Date(Date.now() - 86400000 * 2).toISOString(),
    },
    {
      id: 'hist-2',
      requestId: 'req-sample-1001',
      status: 'Foundation Matched',
      note: 'Routed to Asha Kiran Shelter Trust (Sample) for availability review.',
      changedByRole: 'system',
      createdAt: new Date(Date.now() - 86400000).toISOString(),
    },
    {
      id: 'hist-3',
      requestId: 'req-sample-1002',
      status: 'Submitted',
      note: 'Family accommodation referral received (sample record).',
      changedByRole: 'citizen',
      createdAt: new Date(Date.now() - 86400000 * 5).toISOString(),
    },
    {
      id: 'hist-4',
      requestId: 'req-sample-1002',
      status: 'Accepted',
      note: 'Availability confirmed by foundation coordinator.',
      changedByRole: 'foundation',
      createdAt: new Date(Date.now() - 86400000 * 4).toISOString(),
    },
    {
      id: 'hist-5',
      requestId: 'req-sample-1002',
      status: 'Completed',
      note: 'Support coordination completed with consent.',
      changedByRole: 'foundation',
      createdAt: new Date(Date.now() - 86400000 * 3).toISOString(),
    },
  ];

  const auditLogs: StoredAuditLog[] = [
    {
      id: 'aud-seed-1',
      actorRole: 'system',
      action: 'INITIALIZE_SAMPLE_DIRECTORY',
      entityType: 'platform',
      details: { approvedSampleOrganizations: 5, pendingSampleApplications: 1 },
      createdAt: now,
    },
  ];

  return {
    users,
    organizations,
    organizationDocuments,
    shelters,
    shelterAvailability,
    assistanceRequests: sampleRequests,
    requestAssignments,
    requestStatusHistory,
    notifications: [],
    complaints: [],
    auditLogs,
    contactMessages: [],
    meta: {
      requestSeq: 1002,
      seededAt: now,
    },
  };
}

let cachedState: DatabaseState | null = null;

export function getStore(): DatabaseState {
  if (cachedState) return cachedState;
  ensureDirs();
  if (!fs.existsSync(STORE_PATH)) {
    const initial = createInitialSeed();
    saveStore(initial);
    return initial;
  }
  try {
    const raw = fs.readFileSync(STORE_PATH, 'utf-8');
    cachedState = JSON.parse(raw) as DatabaseState;
    return cachedState;
  } catch {
    const initial = createInitialSeed();
    saveStore(initial);
    return initial;
  }
}

export function saveStore(state: DatabaseState): void {
  ensureDirs();
  cachedState = state;
  const tmpPath = `${STORE_PATH}.tmp`;
  fs.writeFileSync(tmpPath, JSON.stringify(state, null, 2), 'utf-8');
  fs.renameSync(tmpPath, STORE_PATH);
}

export function addAuditLog(
  state: DatabaseState,
  entry: Omit<StoredAuditLog, 'id' | 'createdAt'>
): void {
  state.auditLogs.unshift({
    ...entry,
    id: `aud-${crypto.randomUUID().slice(0, 8)}`,
    createdAt: new Date().toISOString(),
  });
  if (state.auditLogs.length > 500) {
    state.auditLogs = state.auditLogs.slice(0, 500);
  }
}

export function addNotification(
  state: DatabaseState,
  entry: Omit<StoredNotification, 'id' | 'createdAt' | 'isRead'>
): void {
  state.notifications.unshift({
    ...entry,
    id: `ntf-${crypto.randomUUID().slice(0, 8)}`,
    isRead: false,
    createdAt: new Date().toISOString(),
  });
}
