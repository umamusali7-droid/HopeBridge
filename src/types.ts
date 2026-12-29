export type UserRole = 'citizen' | 'foundation' | 'admin';

export type LanguageCode = 'en' | 'te' | 'hi';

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

export interface UserRecord {
  id: string;
  fullName: string;
  email: string;
  phone?: string;
  city?: string;
  state?: string;
  role: UserRole;
  preferredLanguage: LanguageCode;
  isSuspended: boolean;
  suspensionReason?: string;
  createdAt: string;
  updatedAt: string;
}

export interface ShelterAvailability {
  id: string;
  shelterId: string;
  availableBeds: number;
  familyUnitsAvailable: number;
  accessibleBedsAvailable: number;
  availabilityNote?: string;
  updatedAt: string;
}

export interface Shelter {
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
  availability: ShelterAvailability;
  createdAt: string;
  updatedAt: string;
}

export interface OrganizationDocument {
  id: string;
  organizationId: string;
  documentType: string;
  originalFilename: string;
  mimeType: string;
  sizeBytes: number;
  verified: boolean;
  reviewedAt?: string;
  createdAt: string;
}

export interface Organization {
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
  shelters?: Shelter[];
  totalAvailableBeds?: number;
  totalCapacity?: number;
  documents?: OrganizationDocument[];
}

export interface StatusHistoryEntry {
  id: string;
  requestId: string;
  status: RequestStatus;
  note?: string;
  changedByRole: string;
  createdAt: string;
}

export interface RequestAssignment {
  id: string;
  requestId: string;
  organizationId: string;
  organizationName?: string;
  shelterId?: string;
  assignmentStatus: RequestStatus;
  availabilityConfirmed: boolean;
  decisionReason?: string;
  assignedAt: string;
  respondedAt?: string;
  updatedAt: string;
}

export interface AssistanceRequest {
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
  matchedOrganizationName?: string;
  createdAt: string;
  updatedAt: string;
  history?: StatusHistoryEntry[];
  assignment?: RequestAssignment;
}

export interface PublicTrackedRequest {
  requestCode: string;
  status: RequestStatus;
  city: string;
  state: string;
  assistanceCategory: AssistanceCategory;
  matchedOrganizationName?: string;
  createdAt: string;
  updatedAt: string;
  history: StatusHistoryEntry[];
}

export interface NotificationItem {
  id: string;
  userId: string;
  title: string;
  message: string;
  relatedEntityType?: string;
  relatedEntityId?: string;
  isRead: boolean;
  createdAt: string;
}

export interface ComplaintItem {
  id: string;
  reporterUserId?: string | null;
  targetOrganizationId?: string | null;
  targetOrganizationName?: string;
  relatedRequestCode?: string;
  subject: string;
  description: string;
  status: 'open' | 'reviewing' | 'resolved' | 'dismissed';
  resolutionNote?: string;
  createdAt: string;
  updatedAt: string;
}

export interface AuditLogItem {
  id: string;
  actorUserId?: string | null;
  actorRole: string;
  action: string;
  entityType: string;
  entityId?: string;
  details: Record<string, unknown>;
  createdAt: string;
}

export interface FoundationMatchResult {
  organizationId: string;
  organizationName: string;
  city: string;
  state: string;
  score: number;
  reason: string;
  availableBeds: number;
  isSample: boolean;
}

export const ASSISTANCE_CATEGORIES: { value: AssistanceCategory; label: string }[] = [
  { value: 'emergency_shelter', label: 'Emergency shelter' },
  { value: 'long_term_shelter', label: 'Long-term shelter' },
  { value: 'elderly_care', label: 'Elderly care' },
  { value: 'family_accommodation', label: 'Family accommodation' },
  { value: 'disability_accessible', label: 'Disability-accessible accommodation' },
  { value: 'general_shelter', label: 'General shelter assistance' },
];

export const INDIAN_STATES = [
  'Andhra Pradesh',
  'Assam',
  'Bihar',
  'Delhi',
  'Gujarat',
  'Karnataka',
  'Kerala',
  'Madhya Pradesh',
  'Maharashtra',
  'Odisha',
  'Punjab',
  'Rajasthan',
  'Tamil Nadu',
  'Telangana',
  'Uttar Pradesh',
  'West Bengal',
];

export const CATEGORY_LABELS: Record<AssistanceCategory, string> = {
  emergency_shelter: 'Emergency Shelter',
  long_term_shelter: 'Long-term Shelter',
  elderly_care: 'Elderly Care',
  family_accommodation: 'Family Accommodation',
  disability_accessible: 'Disability-accessible Accommodation',
  general_shelter: 'General Shelter Assistance',
};

export function getStatusBadgeClasses(status: RequestStatus | VerificationStatus): string {
  switch (status) {
    case 'Accepted':
    case 'Assistance Arranged':
    case 'Completed':
    case 'approved':
      return 'text-[#126245] font-medium';
    case 'Rejected':
    case 'rejected':
    case 'suspended':
      return 'text-[#9F2D2D] font-medium';
    case 'Additional Information Required':
    case 'Alternative Support Suggested':
    case 'pending':
      return 'text-[#8F5A0E] font-medium';
    case 'Foundation Matched':
    case 'Under Review':
      return 'text-[#2E628D] font-medium';
    default:
      return 'text-[#425B52] font-medium';
  }
}
