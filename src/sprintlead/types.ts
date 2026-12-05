export type SourceId = "google_places" | "sirene" | "official_site";

export type SignalKind =
  | "slow_site"
  | "no_contact_form"
  | "review_spike"
  | "weak_mobile"
  | "stale_hours"
  | "no_booking"
  | "low_response"
  | "thin_web_presence"
  | "recent_creation"
  | "rating_gap";

export type Signal = {
  id: string;
  kind: SignalKind;
  label: string;
  detail: string;
  source: SourceId;
  observedAt: string;
  confidence: number;
};

export type CompanyRecord = {
  id: string;
  name: string;
  trade: string;
  city: string;
  address: string;
  siren: string;
  siret: string;
  naf: string;
  nafLabel: string;
  legalForm: string;
  createdYear: number;
  employees: string;
  rating: number;
  reviewCount: number;
  reviewDelta30d: number;
  website: string | null;
  phone: string;
  hasContactForm: boolean;
  mobileScore: number;
  loadMs: number;
  hasBooking: boolean;
  hoursStale: boolean;
  responseRate: number;
  placeId: string;
};

export type RawPlace = {
  placeId: string;
  companyId: string;
  name: string;
  address: string;
  city: string;
  rating: number;
  reviewCount: number;
  reviewDelta30d: number;
  phone: string;
  website: string | null;
};

export type RawSirene = {
  placeId: string;
  companyId: string;
  siren: string;
  siret: string;
  naf: string;
  nafLabel: string;
  legalForm: string;
  createdYear: number;
  employees: string;
  trade: string;
};

export type RawSite = {
  placeId: string;
  companyId: string;
  website: string | null;
  hasContactForm: boolean;
  mobileScore: number;
  loadMs: number;
  hasBooking: boolean;
  hoursStale: boolean;
  responseRate: number;
};

export type ScoreLine = { label: string; points: number };

export type TwinMatch = {
  icpId: string;
  icpName: string;
  match: number;
  sectorOnly: number;
  reasons: string[];
};

export type DraftChannel = "email" | "whatsapp" | "call";

export type Draft = {
  channel: DraftChannel;
  subject?: string;
  body: string;
  basedOn: string[];
};

export type DraftSet = Record<DraftChannel, Draft>;

export type ScoredOpportunity = {
  company: CompanyRecord;
  signals: Signal[];
  score: number;
  playbookId: string;
  playbookName: string;
  breakdown: ScoreLine[];
  twin: TwinMatch;
  drafts: DraftSet;
};

export type ApprovalStatus = "pending" | "approved" | "rejected";

export type RadarFrequency = "daily" | "weekly";

export type Mission = {
  id: string;
  name: string;
  target: string;
  city: string;
  offer: string;
  playbookId: string;
  frequency: RadarFrequency;
  createdAt: string;
  lastRunAt: string | null;
  nextRunAt: string | null;
};

export type PipelineEvent = {
  step: 1 | 2 | 3 | 4 | 5 | 6;
  title: string;
  detail: string;
};

export type RadarHit = {
  id: string;
  missionId: string;
  companyId: string;
  companyName: string;
  message: string;
  at: string;
};

export type MissionRun = {
  missionId: string;
  ranAt: string;
  events: PipelineEvent[];
  opportunities: ScoredOpportunity[];
  extractedCount: number;
  sourceCounts: Record<SourceId, number>;
  radarHits: RadarHit[];
};

export type Playbook = {
  id: string;
  name: string;
  trades: string[];
  aliases: string[];
  icpId: string;
  thesis: string;
  weights: Partial<Record<SignalKind, number>>;
};

export type IcpProfile = {
  id: string;
  name: string;
  minYears: number;
  minReviews: number;
  wantsFormGap: boolean;
  wantsBookingGap: boolean;
  summary: string;
};

export type DraftContext = {
  company: CompanyRecord;
  signals: Signal[];
  mission: Mission;
  playbook: Playbook;
};
