export type Tenant = { id: string; name: string; plan: string; region: string };
export type Account = { id: string; tenantId: string; name: string; domain: string; industry: string; arr: number; stage: string; healthScore: number; isMock?: boolean; };
export type Contact = { id: string; tenantId: string; accountId: string; name: string; email: string; contactRole?: string; phone: string; optOut: boolean; optOutReason?: string; lastContacted: string; isMock?: boolean; };
export type Deal = { id: string; tenantId: string; accountId: string; name: string; dealAmount: number; forecastValue: number; stage: string; closeDate: string; probability: number; owner: string; isMock?: boolean; };
export type Interaction = { id: string; tenantId: string; type: "call"|"email"|"meeting"|"demo"; source: string; title: string; summary: string; duration?: number; timestamp: string; accountId: string; contactId?: string; dealId?: string; sentiment: "positive"|"neutral"|"negative"; keyTopics: string[]; aiContext?: string; complianceStatus: "clean"|"flagged"|"blocked"; complianceNote?: string; fileHash?: string; isMock?: boolean; };
export type CompliancePolicy = { id: string; tenantId: string; name: string; type: "opt-out"|"retention"|"region"|"pii"; enabled: boolean; description: string; action: "block"|"flag"|"anonymize"; createdAt: string };
export type ConnectorConfig = { id: string; tenantId: string; name: string; type: "crm"|"email"|"conferencing"|"calendar"; provider: string; status: "connected"|"disconnected"|"syncing"|"error"; lastSync: string; recordsSynced: number; logo: string };
export type ExportJob = { id: string; tenantId: string; name: string; format: "csv"|"json"|"parquet"; status: "pending"|"running"|"completed"|"failed"; createdAt: string; completedAt?: string; recordCount: number; destination: string };

export const tenants: Tenant[] = [
  { id: "t1", name: "Acme Corp", plan: "Enterprise", region: "us-east-1" },
  { id: "t2", name: "Globex Inc", plan: "Pro", region: "eu-west-1" },
];

export const accounts: Account[] = [
  { id: "acc1", tenantId: "t1", name: "NovaTech Solutions", domain: "novatech.io", industry: "SaaS", arr: 240000, stage: "Customer", healthScore: 87, isMock: true },
  { id: "acc2", tenantId: "t1", name: "BrightWave Media", domain: "brightwave.co", industry: "Media", arr: 180000, stage: "Negotiation", healthScore: 62, isMock: true },
  { id: "acc3", tenantId: "t1", name: "PinnaclePath Finance", domain: "pinnaclepath.com", industry: "FinTech", arr: 420000, stage: "Renewal", healthScore: 91, isMock: true },
  { id: "acc4", tenantId: "t1", name: "Stratos Cloud", domain: "stratosc.io", industry: "Cloud", arr: 95000, stage: "Prospect", healthScore: 45, isMock: true },
  { id: "acc5", tenantId: "t2", name: "EuroDyn Partners", domain: "eurodyn.eu", industry: "Consulting", arr: 310000, stage: "Customer", healthScore: 76, isMock: true },
];

export const contacts: Contact[] = [
  { id: "con1", tenantId: "t1", accountId: "acc1", name: "Sarah Chen", email: "s.chen@novatech.io", contactRole: "CTO", phone: "+1-555-0101", optOut: false, lastContacted: "2026-05-01", isMock: true },
  { id: "con2", tenantId: "t1", accountId: "acc1", name: "Marcus Webb", email: "m.webb@novatech.io", contactRole: "VP Engineering", phone: "+1-555-0102", optOut: false, lastContacted: "2026-04-28", isMock: true },
  { id: "con3", tenantId: "t1", accountId: "acc2", name: "Lisa Park", email: "l.park@brightwave.co", contactRole: "CEO", phone: "+1-555-0201", optOut: true, optOutReason: "Too many outreach emails", lastContacted: "2026-03-15", isMock: true },
  { id: "con4", tenantId: "t1", accountId: "acc3", name: "James Okafor", email: "j.okafor@pinnaclepath.com", contactRole: "CFO", phone: "+1-555-0301", optOut: false, lastContacted: "2026-05-03", isMock: true },
  { id: "con5", tenantId: "t1", accountId: "acc3", name: "Priya Nair", email: "p.nair@pinnaclepath.com", contactRole: "Director of Ops", phone: "+1-555-0302", optOut: false, lastContacted: "2026-05-02", isMock: true },
  { id: "con6", tenantId: "t1", accountId: "acc4", name: "Tom Russo", email: "t.russo@stratosc.io", contactRole: "Head of IT", phone: "+1-555-0401", optOut: false, lastContacted: "2026-04-20", isMock: true },
  { id: "con7", tenantId: "t2", accountId: "acc5", name: "Annika Lund", email: "a.lund@eurodyn.eu", contactRole: "Managing Director", phone: "+44-555-0501", optOut: false, lastContacted: "2026-05-04", isMock: true },
  { id: "con8", tenantId: "t1", accountId: "acc1", name: "Unknown User", email: "unknown@novatech.io", phone: "+1-555-0000", optOut: false, lastContacted: "2026-05-01", isMock: true }
];

export const deals: Deal[] = [
  { id: "deal1", tenantId: "t1", accountId: "acc1", name: "NovaTech Platform Expansion", dealAmount: 85000, forecastValue: 63750, stage: "Proposal Sent", closeDate: "2026-06-30", probability: 75, owner: "Alex Turner", isMock: true },
  { id: "deal2", tenantId: "t1", accountId: "acc2", name: "BrightWave Annual Renewal", dealAmount: 180000, forecastValue: 108000, stage: "Negotiation", closeDate: "2026-05-31", probability: 60, owner: "Maria Gomez", isMock: true },
  { id: "deal3", tenantId: "t1", accountId: "acc3", name: "PinnaclePath Enterprise Upgrade", dealAmount: 200000, forecastValue: 200000, stage: "Closed Won", closeDate: "2026-04-15", probability: 100, owner: "Alex Turner", isMock: true },
  { id: "deal4", tenantId: "t1", accountId: "acc4", name: "Stratos POC to Production", dealAmount: 45000, forecastValue: 13500, stage: "Discovery", closeDate: "2026-07-31", probability: 30, owner: "Sam Liu", isMock: true },
  { id: "deal5", tenantId: "t2", accountId: "acc5", name: "EuroDyn Q3 Expansion", dealAmount: 120000, forecastValue: 66000, stage: "Proposal Sent", closeDate: "2026-06-15", probability: 55, owner: "Lena Fischer", isMock: true },
];

export const interactions: Interaction[] = [
  { id: "int1", tenantId: "t1", type: "call", source: "Zoom", title: "NovaTech Platform Expansion — Discovery Call", summary: "Discussed Q3 expansion plans. Sarah interested in advanced analytics module. Marcus raised API rate limit concerns.", duration: 45, timestamp: "2026-05-01T14:00:00Z", accountId: "acc1", contactId: "con1", dealId: "deal1", sentiment: "positive", keyTopics: ["analytics", "API limits", "pricing", "timeline"], aiContext: "High intent signal detected. Buyer discussed budget availability for H2. Follow up with ROI deck.", complianceStatus: "clean", isMock: true },
  { id: "int2", tenantId: "t1", type: "email", source: "Gmail", title: "BrightWave Renewal — Pricing Follow-up", summary: "Lisa Park reached out requesting revised pricing. She mentioned competitor evaluation.", timestamp: "2026-04-28T09:15:00Z", accountId: "acc2", contactId: "con3", dealId: "deal2", sentiment: "neutral", keyTopics: ["pricing", "competitor", "renewal"], aiContext: "Risk of churn detected. Contact opted out. Interaction blocked from further outreach.", complianceStatus: "blocked", complianceNote: "Contact has opted out. No reply should be sent per opt-out policy.", isMock: true },
  { id: "int3", tenantId: "t1", type: "meeting", source: "Google Meet", title: "PinnaclePath QBR — Expansion Planning", summary: "Quarterly Business Review with James and Priya. Discussed upsell of compliance module and 3-year agreement.", duration: 60, timestamp: "2026-05-03T10:30:00Z", accountId: "acc3", contactId: "con4", dealId: "deal3", sentiment: "positive", keyTopics: ["QBR", "upsell", "compliance", "3-year deal"], aiContext: "Expansion opportunity confirmed. Priya is the economic buyer. Loop in legal for 3-year contract.", complianceStatus: "clean", isMock: true },
  { id: "int4", tenantId: "t1", type: "demo", source: "Chorus", title: "Stratos Cloud — Platform Demo", summary: "Ran a full platform demo for Tom Russo. Focused on data connector setup and compliance dashboards.", duration: 30, timestamp: "2026-04-20T15:00:00Z", accountId: "acc4", contactId: "con6", dealId: "deal4", sentiment: "neutral", keyTopics: ["demo", "connectors", "compliance", "POC"], aiContext: "Tom is a technical evaluator. Share API docs and integration guides. No budget discussion yet.", complianceStatus: "clean", isMock: true },
  { id: "int5", tenantId: "t1", type: "call", source: "Zoom", title: "NovaTech Follow-up — Commercial Terms", summary: "Commercial discussion with Sarah. Agreed on 2-year contract structure with optional year 3.", duration: 25, timestamp: "2026-05-02T16:00:00Z", accountId: "acc1", contactId: "con2", dealId: "deal1", sentiment: "positive", keyTopics: ["contract", "terms", "2-year", "pricing"], aiContext: "Deal velocity increasing. Finance team looped in by buyer. Push for signature by EOQ.", complianceStatus: "flagged", complianceNote: "PII detected in notes. Review before storing.", isMock: true },
  { id: "int6", tenantId: "t2", type: "email", source: "Outlook", title: "EuroDyn — Proposal Acknowledgment", summary: "Annika acknowledged the proposal and shared it with her board. Board meeting scheduled for June 5th.", timestamp: "2026-05-04T11:00:00Z", accountId: "acc5", contactId: "con7", dealId: "deal5", sentiment: "positive", keyTopics: ["proposal", "board", "June timeline"], aiContext: "Multi-stakeholder deal. Prepare board-level executive summary. Monitor for board decision post June 5.", complianceStatus: "clean", isMock: true },
];

export const compliancePolicies: CompliancePolicy[] = [
  { id: "pol1", tenantId: "t1", name: "Contact Opt-Out Enforcement", type: "opt-out", enabled: true, description: "Block all outbound comms to opted-out contacts.", action: "block", createdAt: "2026-01-15" },
  { id: "pol2", tenantId: "t1", name: "PII Detection & Flagging", type: "pii", enabled: true, description: "Scan transcripts for PII patterns and flag for review.", action: "flag", createdAt: "2026-02-01" },
  { id: "pol3", tenantId: "t1", name: "Data Retention — 24 Months", type: "retention", enabled: true, description: "Purge raw transcripts older than 24 months.", action: "anonymize", createdAt: "2026-01-15" },
  { id: "pol4", tenantId: "t1", name: "EU Region Data Residency", type: "region", enabled: false, description: "EU tenant data must never leave EU infrastructure.", action: "block", createdAt: "2026-03-10" },
  { id: "pol5", tenantId: "t2", name: "Contact Opt-Out Enforcement", type: "opt-out", enabled: true, description: "Block all outbound comms to opted-out contacts.", action: "block", createdAt: "2026-02-20" },
];

export const connectors: ConnectorConfig[] = [
  { id: "cn1", tenantId: "t1", name: "Salesforce CRM", type: "crm", provider: "salesforce", status: "connected", lastSync: "2026-05-06T04:00:00Z", recordsSynced: 1247, logo: "SF" },
  { id: "cn2", tenantId: "t1", name: "Gmail", type: "email", provider: "google", status: "connected", lastSync: "2026-05-06T05:00:00Z", recordsSynced: 8432, logo: "GM" },
  { id: "cn3", tenantId: "t1", name: "Zoom", type: "conferencing", provider: "zoom", status: "syncing", lastSync: "2026-05-06T04:45:00Z", recordsSynced: 392, logo: "ZM" },
  { id: "cn4", tenantId: "t1", name: "Google Calendar", type: "calendar", provider: "google", status: "connected", lastSync: "2026-05-06T03:30:00Z", recordsSynced: 214, logo: "GC" },
  { id: "cn5", tenantId: "t1", name: "HubSpot", type: "crm", provider: "hubspot", status: "disconnected", lastSync: "2026-04-20T12:00:00Z", recordsSynced: 0, logo: "HS" },
  { id: "cn6", tenantId: "t2", name: "Salesforce CRM", type: "crm", provider: "salesforce", status: "connected", lastSync: "2026-05-06T03:00:00Z", recordsSynced: 654, logo: "SF" },
  { id: "cn7", tenantId: "t2", name: "Outlook", type: "email", provider: "microsoft", status: "error", lastSync: "2026-05-05T20:00:00Z", recordsSynced: 3210, logo: "OL" },
];

export const exportJobs: ExportJob[] = [
  { id: "exp1", tenantId: "t1", name: "Revenue Graph — Full Export", format: "csv", status: "completed", createdAt: "2026-05-05T10:00:00Z", completedAt: "2026-05-05T10:02:14Z", recordCount: 1532, destination: "S3 — s3://acme-data/exports/" },
  { id: "exp2", tenantId: "t1", name: "Interactions Q1 2026", format: "json", status: "completed", createdAt: "2026-04-01T08:00:00Z", completedAt: "2026-04-01T08:05:33Z", recordCount: 847, destination: "BigQuery — acme_dw.interactions" },
  { id: "exp3", tenantId: "t1", name: "Contacts — Opt-Out List", format: "csv", status: "running", createdAt: "2026-05-06T04:50:00Z", recordCount: 0, destination: "Local Download" },
  { id: "exp4", tenantId: "t2", name: "EuroDyn Deals Export", format: "parquet", status: "pending", createdAt: "2026-05-06T05:00:00Z", recordCount: 0, destination: "Azure Blob — eurodyn/exports/" },
];

export const revenueMetrics = { totalARR: 1245000, pipelineValue: 430000, winRate: 68, avgDealSize: 126000, interactionsThisMonth: 48, activeDeals: 4, atRiskAccounts: 2 };

export const revenueTrend = [
  { month: "Nov", arr: 890000, pipeline: 310000 },
  { month: "Dec", arr: 950000, pipeline: 290000 },
  { month: "Jan", arr: 980000, pipeline: 350000 },
  { month: "Feb", arr: 1050000, pipeline: 380000 },
  { month: "Mar", arr: 1120000, pipeline: 410000 },
  { month: "Apr", arr: 1180000, pipeline: 395000 },
  { month: "May", arr: 1245000, pipeline: 430000 },
];

export const interactionTrend = [
  { week: "W1", calls: 8, emails: 22, meetings: 5, demos: 2 },
  { week: "W2", calls: 12, emails: 31, meetings: 7, demos: 3 },
  { week: "W3", calls: 9, emails: 18, meetings: 4, demos: 1 },
  { week: "W4", calls: 14, emails: 27, meetings: 9, demos: 4 },
];
