// ROADMAP_REVIEW_2026_11_04_V1
// Editorial prototype inventory, not a live flag, permission or release check.
export type FeatureAudience = 'police' | 'citizen' | 'admin';
export type FeatureStatus = 'prototype' | 'validation' | 'planned';
export interface UpcomingFeature {
  id: string; title: string; category: string; audiences: FeatureAudience[];
  description: string; note: string; status?: FeatureStatus; nextStep?: string;
}
export const roadmapReviewedAt = '2026-11-04';
export const featureStatusOrder: FeatureStatus[] = ['prototype', 'validation', 'planned'];
export const featureStatusInfo: Record<FeatureStatus, { label: string; shortLabel: string; color: string; background: string }> = {
  prototype: { label: 'AVAILABLE IN PROTOTYPE', shortLabel: 'Prototype', color: '#155c38', background: '#e4f4eb' },
  validation: { label: 'VALIDATION IN PROGRESS', shortLabel: 'Validation', color: '#164a78', background: '#e7f0fc' },
  planned: { label: 'PLANNED', shortLabel: 'Planned', color: '#634600', background: '#fff1cf' }
};
export const upcomingFeatures: UpcomingFeature[] = [
  {
    "id": "citizen-help-showcase",
    "title": "Citizen Help Request Showcase",
    "category": "Citizen Services",
    "audiences": [
      "citizen",
      "admin"
    ],
    "status": "prototype",
    "description": "Review a synthetic help request with explicit location choice or written-location fallback, then view owned history and current status.",
    "note": "The written-location and recorded status walkthrough passed. This does not establish emergency-service delivery or verified GPS accuracy.",
    "nextStep": "Use the existing help screens; this roadmap itself submits nothing."
  },
  {
    "id": "citizen-help-dispatch-showcase",
    "title": "Citizen Help Assignment and ETA",
    "category": "Backup and Dispatch",
    "audiences": [
      "admin"
    ],
    "status": "prototype",
    "description": "Select a recorded officer/unit assignment and manual ETA while keeping status changes explicit.",
    "note": "Saved assignment, citizen-visible ETA and alert-seen-without-status-change were tested using synthetic requests. Availability and arrival are not guaranteed.",
    "nextStep": "Use Citizen Help Dispatch; do not reset or duplicate saved showcase requests."
  },
  {
    "id": "foreground-request-alerts",
    "title": "Foreground New-Request Dispatch Alerts",
    "category": "Backup and Dispatch",
    "audiences": [
      "admin"
    ],
    "status": "prototype",
    "description": "Show new citizen-help and officer-backup events while the dispatch screen is open, with per-admin seen acknowledgements.",
    "note": "Both synthetic alert paths were reported passing. Seen is separate from request acknowledgement or assignment. Old requests are not backfilled; closed-app push is not implemented.",
    "nextStep": "Keep the dispatch screen open for this showcase; do not claim guaranteed delivery."
  },
  {
    "id": "traffic-citation-showcase",
    "title": "Traffic Stop to Citation Showcase",
    "category": "Traffic Enforcement",
    "audiences": [
      "police"
    ],
    "status": "prototype",
    "description": "Review a synthetic traffic stop and issue a citation while preserving the original submission reference and safe queue behavior.",
    "note": "The written-location showcase passed. Seeded violations, fines and points are demonstration values, not verified legal schedules.",
    "nextStep": "Use synthetic records and the existing review screen; do not alter or replay completed submissions."
  },
  {
    "id": "citation-search-showcase",
    "title": "Citizen Citation Lookup Showcase",
    "category": "Citizen Services",
    "audiences": [
      "citizen"
    ],
    "status": "prototype",
    "description": "Find explicitly accessible citations using the tested partial-reference path and view the citation details.",
    "note": "Name/driver-license options are implemented but their matching tests were not recorded as complete. Access requires an explicit grant; this is not unrestricted public lookup.",
    "nextStep": "Validate the remaining search modes without using real identity records."
  },
  {
    "id": "simulated-payment-showcase",
    "title": "Simulated Fine Payment Showcase",
    "category": "Payments",
    "audiences": [
      "citizen",
      "admin"
    ],
    "status": "prototype",
    "description": "Demonstrate a simulated payment, updated balance and payment history on an explicitly authorized synthetic citation.",
    "note": "The saved simulation passed. No real money is collected and no official receipt or provider settlement is established.",
    "nextStep": "Keep provider payments, reconciliation and official receipts in the planned scope."
  },
  {
    "id": "protected-photo-showcase",
    "title": "Protected Accident Photo Showcase",
    "category": "Incidents and Evidence",
    "audiences": [
      "police"
    ],
    "status": "prototype",
    "description": "Upload a reviewed JPEG/PNG online to the controlled showcase accident and view it through authenticated protected access.",
    "note": "Selected-image upload and protected viewing passed. Camera preview is available, but camera-to-server upload and recovery remain pending. This is not production evidence handling.",
    "nextStep": "Keep the showcase gate and private-storage safeguards; test the remaining camera path separately."
  },
  {
    "id": "backup-assignment-eta",
    "title": "Backup Assignment and Recorded ETA",
    "category": "Backup and Dispatch",
    "audiences": [
      "police",
      "admin"
    ],
    "status": "validation",
    "description": "The updated editor selects officers/units and uses shared revisions for manual assignment and status changes; status reads are requester/current-admin scoped.",
    "note": "Compilation, input checks and read-only screens passed. The saved synthetic OPEN to ACKNOWLEDGED to EN_ROUTE walkthrough, unchanged assignment/ETA recording time and matching status view were reported passing. Negative authorization, revoked-role, stale-revision and receipt-compatibility checks remain unverified.",
    "nextStep": "Leave the existing synthetic request EN_ROUTE. Validate negative access and stale-revision handling separately; do not repeat completed status or assignment writes."
  },
  {
    "id": "synthetic-backup-test",
    "title": "Controlled GPS-Free Backup Test",
    "category": "Platform Safeguards",
    "audiences": [
      "admin"
    ],
    "status": "validation",
    "description": "An explicitly gated test path uses marked artificial coordinates without capturing device GPS in the isolated database.",
    "note": "The original alert/receipt walkthrough passed. This path may be disabled and must remain admin-, flag- and database-gated; it is not operational backup or real responder location.",
    "nextStep": "Preserve the saved test reference and keep test creation disabled unless separately authorized."
  },
  {
    "id": "sdk58-compatibility",
    "title": "SDK 58 Mobile Compatibility",
    "category": "Platform Safeguards",
    "audiences": [
      "admin"
    ],
    "status": "prototype",
    "description": "The recorded SDK 58 patch alignment uses Expo 58.0.23 and React Native 0.88.1. Installation, dependency-tree checks and mobile compilation passed; limited startup, navigation, keyboard and read-only backup checks were reported passing.",
    "note": "The 2026-11-04 Expo Doctor run reported 19/20 checks passing. React Native Directory validation failed with an unexpected server response, and bundled native-module metadata could not be fetched. External metadata validation remains incomplete; full regression and security readiness are not established.",
    "nextStep": "Keep the reviewed SDK 58 patch checkpoint. Recheck unavailable metadata when the services can be reached; do not hide failures with exclusions or repeat saved backup writes."
  },
  {
    "id": "id-scanning",
    "title": "Scan ID / Driver License",
    "category": "Records and Search",
    "audiences": [
      "police"
    ],
    "description": "Scan supported barcodes or extract document text, then let the officer verify details before searching or creating a person.",
    "note": "A verified Gambian document/barcode integration is not implemented. The deferred demo parser is not an identity-verification service. Do not use real identity documents for demonstrations.",
    "status": "planned"
  },
  {
    "id": "advanced-person-search",
    "title": "Advanced Person Search",
    "category": "Records and Search",
    "audiences": [
      "police"
    ],
    "description": "Extend manual lookup with reviewed name, birth-date and identifying-information filters, plus duplicate-person review.",
    "note": "Basic manual lookup exists. These advanced search tools are not available yet.",
    "status": "planned"
  },
  {
    "id": "vehicle-lookup",
    "title": "Vehicle Records and Lookup",
    "category": "Records and Search",
    "audiences": [
      "police"
    ],
    "description": "Find vehicles by plate or other approved identifiers and view authorized registration, ownership, and incident links.",
    "note": "Traffic-stop entry accepts a plate number. An authorized vehicle registry and ownership integration are not implemented.",
    "status": "planned"
  },
  {
    "id": "assigned-cases",
    "title": "Assigned Incidents and Future Case Tasks",
    "category": "Officer Work",
    "audiences": [
      "police",
      "admin"
    ],
    "description": "An officer assigned-incidents queue and guarded incident access are implemented. Broader case and follow-up task management remain planned.",
    "note": "The assigned-incidents screen is not a complete case-management system. Full incident/person/review walkthroughs and broader task controls still need validation.",
    "status": "validation",
    "nextStep": "Complete the incident assignment/review walkthrough before expanding case tasks."
  },
  {
    "id": "accident-report",
    "title": "Accident-Specific Report",
    "category": "Incidents and Evidence",
    "audiences": [
      "police"
    ],
    "description": "Accident typing and scene-documentation controls exist; the complete multi-vehicle, occupant, injury and road-condition workflow is not finished.",
    "note": "Scene GPS/recovery and the complete accident-report walkthrough remain pending. Device location is an unverified claim, not established evidence.",
    "status": "validation",
    "nextStep": "Validate the current scene workflow before adding the remaining accident-specific fields."
  },
  {
    "id": "incident-attachments",
    "title": "Broader Incident Media and Offline Attachments",
    "category": "Incidents and Evidence",
    "audiences": [
      "police"
    ],
    "description": "Controlled online JPEG/PNG upload and protected viewing exist for the showcase accident. Broader audio, video, documents and offline media remain future work.",
    "note": "Camera capture, preview and discard were tested; camera-to-server upload is not recorded as tested. Do not describe this as production evidence storage or verified forensic originals.",
    "status": "validation",
    "nextStep": "Test camera-to-server upload; separately design recovery and additional media support."
  },
  {
    "id": "scene-diagram",
    "title": "Scene Diagrams",
    "category": "Incidents and Evidence",
    "audiences": [
      "police"
    ],
    "description": "Attach reviewed scene sketches and accident diagrams to an incident.",
    "note": "This feature is not available yet. No release date has been announced.",
    "status": "planned"
  },
  {
    "id": "evidence-custody",
    "title": "Evidence and Chain of Custody",
    "category": "Incidents and Evidence",
    "audiences": [
      "police",
      "admin"
    ],
    "description": "Record evidence collection, custody transfers, storage, and integrity checks.",
    "note": "Not an operational evidence-management system yet. Follow existing evidence procedures.",
    "status": "planned"
  },
  {
    "id": "live-responder-location",
    "title": "Actual Responder GPS Tracking",
    "category": "Backup and Dispatch",
    "audiences": [
      "police",
      "admin"
    ],
    "description": "Receive authorized, consented location updates from an actual responding device.",
    "note": "The updated backup-status screen removes simulated movement. Existing stored coordinates do not prove real responder movement. Live responder tracking is not implemented.",
    "status": "planned"
  },
  {
    "id": "route-eta",
    "title": "Road Routes and Calculated ETA",
    "category": "Backup and Dispatch",
    "audiences": [
      "police",
      "admin"
    ],
    "description": "Calculate reviewed road routes and arrival estimates using an approved location/routing provider.",
    "note": "Existing dispatch ETA is a manually recorded estimate, not a provider-calculated route or guaranteed arrival. No live route calculation is implemented.",
    "status": "planned"
  },
  {
    "id": "dispatch-notifications",
    "title": "Expanded Dispatch Notifications",
    "category": "Backup and Dispatch",
    "audiences": [
      "police",
      "admin"
    ],
    "description": "Foreground admin alerts exist for new citizen-help and officer-backup submissions. Broader officer/citizen notification coverage remains planned.",
    "note": "The completed foreground alert path is listed separately. Closed-app push, guaranteed delivery, escalation and recipient-specific assignment notifications are not implemented.",
    "status": "validation",
    "nextStep": "Define recipients and delivery requirements before introducing push notifications."
  },
  {
    "id": "multiple-responders",
    "title": "Multiple Responding Units",
    "category": "Backup and Dispatch",
    "audiences": [
      "police",
      "admin"
    ],
    "description": "Assign and track multiple units responding to one request.",
    "note": "Not available for operational use. Use established police emergency communications. A queued request is not dispatch acknowledgment.",
    "status": "planned"
  },
  {
    "id": "unit-management",
    "title": "Unit Availability and Reassignment",
    "category": "Backup and Dispatch",
    "audiences": [
      "admin"
    ],
    "description": "The prototype has an officer selector, synthetic unit directory and recorded assignment controls. Duty availability, real unit membership and rosters are not modeled.",
    "note": "A selectable unit is not proof of staffing or availability. Citizen-help assignment and the saved synthetic backup status/ETA-preservation walkthrough were reported passing. Real availability, unit membership and full reassignment validation remain unfinished.",
    "status": "validation",
    "nextStep": "Do not repeat completed synthetic steps. Define real availability and unit membership before expanding operational unit management."
  },
  {
    "id": "server-cancellation",
    "title": "Dispatch Cancellation / No Longer Needed",
    "category": "Backup and Dispatch",
    "audiences": [
      "police",
      "admin"
    ],
    "description": "Request an authorized server-side cancellation and receive dispatch confirmation.",
    "note": "Local queue resolution does not cancel a server-side request. Not available for operational use. Use established police emergency communications. A queued request is not dispatch acknowledgment.",
    "status": "planned"
  },
  {
    "id": "stale-request-policy",
    "title": "Stale Emergency Request Review",
    "category": "Backup and Dispatch",
    "audiences": [
      "police",
      "admin"
    ],
    "description": "Define approved server-side age rules and explicit review before delayed emergency-request delivery.",
    "note": "General sync holds backup requests. A reviewed server-side expiry/cancellation policy is not implemented.",
    "status": "planned"
  },
  {
    "id": "live-messaging",
    "title": "Real-Time Messaging",
    "category": "Backup and Dispatch",
    "audiences": [
      "police",
      "admin"
    ],
    "description": "Use live connection updates and delivery indicators instead of relying only on periodic polling.",
    "note": "Current messages use polling. Guaranteed live delivery is not implemented.",
    "status": "planned"
  },
  {
    "id": "local-review-history",
    "title": "Local Review History",
    "category": "Local Records",
    "audiences": [
      "police"
    ],
    "description": "Show the submitting officer their saved local queue-review reasons, times, and outcomes.",
    "note": "Local review storage is prototype-level, not an encrypted or tamper-proof audit log.",
    "status": "planned"
  },
  {
    "id": "multiple-violations",
    "title": "Multiple Violations per Stop",
    "category": "Traffic Enforcement",
    "audiences": [
      "police"
    ],
    "description": "Select multiple approved violations and calculate their applicable citation amounts.",
    "note": "The current traffic-stop form selects one violation.",
    "status": "planned"
  },
  {
    "id": "warning-selection",
    "title": "Warning / Citation Selection",
    "category": "Traffic Enforcement",
    "audiences": [
      "police"
    ],
    "description": "Choose a warning or citation where an approved policy permits.",
    "note": "The current mobile traffic-stop form issues a citation; warning selection is not exposed there.",
    "status": "planned"
  },
  {
    "id": "official-fine-rules",
    "title": "Approved Fine Rules and Due Dates",
    "category": "Traffic Enforcement",
    "audiences": [
      "admin"
    ],
    "description": "Manage approved fine schedules, effective dates, due dates, and policy-controlled calculations.",
    "note": "Seeded fines and points are demonstration values, not verified legal schedules.",
    "status": "planned"
  },
  {
    "id": "ticket-delivery",
    "title": "Digital and Printable Tickets",
    "category": "Traffic Enforcement",
    "audiences": [
      "police",
      "citizen"
    ],
    "description": "Deliver approved ticket notices digitally or in print, with delivery tracking.",
    "note": "This feature is not available yet. No release date has been announced.",
    "status": "planned"
  },
  {
    "id": "citation-review",
    "title": "Citation Review and Appeals",
    "category": "Traffic Enforcement",
    "audiences": [
      "citizen",
      "admin"
    ],
    "description": "Submit review requests and manage authorized corrections or voids with recorded reasons.",
    "note": "Availability and appeal procedures require approved policy. No appeal is filed through this placeholder.",
    "status": "planned"
  },
  {
    "id": "citizen-account",
    "title": "Verified Citizen Account",
    "category": "Citizen Services",
    "audiences": [
      "citizen"
    ],
    "description": "Demonstration citizen accounts and sign-in exist. Verified real-person identity, production onboarding and account recovery remain unfinished.",
    "note": "Use synthetic accounts only. Demo sign-in does not establish real identity or complete security assurance.",
    "status": "validation",
    "nextStep": "Validate account lifecycle, recovery and access controls before public onboarding."
  },
  {
    "id": "private-history",
    "title": "Private Citizen History",
    "category": "Citizen Services",
    "audiences": [
      "citizen"
    ],
    "description": "Owner-filtered help history and explicit citizen-citation access are implemented in the prototype. Broader private-record coverage still needs review.",
    "note": "These scoped controls do not prove privacy for every citizen route or shared-device scenario.",
    "status": "validation",
    "nextStep": "Complete negative-access and session-change tests across remaining citizen services."
  },
  {
    "id": "citizen-timeline",
    "title": "Request and Report Status Timelines",
    "category": "Citizen Services",
    "audiences": [
      "citizen"
    ],
    "description": "A citizen can view current help status and recorded response details. Complete event timelines and notifications remain planned.",
    "note": "Current state is not a complete immutable timeline. Do not imply automatic response or notification delivery.",
    "status": "validation",
    "nextStep": "Define public-safe events and validate a timeline separately from the current-state view."
  },
  {
    "id": "citizen-media",
    "title": "Citizen Report Attachments",
    "category": "Citizen Services",
    "audiences": [
      "citizen"
    ],
    "description": "Attach permitted photos, videos, audio, and documents securely to a report.",
    "note": "Citizen-report attachments are not collected by this roadmap or the officer accident-photo showcase.",
    "status": "planned"
  },
  {
    "id": "citizen-response-updates",
    "title": "Citizen Response Updates",
    "category": "Citizen Services",
    "audiences": [
      "citizen"
    ],
    "description": "Citizens can view their own help request status, recorded assignment and manually entered ETA.",
    "note": "The citizen-help showcase checks passed. This is recorded information, not automatic dispatch, live tracking, a guaranteed ETA or closed-app notification.",
    "status": "prototype",
    "nextStep": "Use the existing citizen-help workflow with synthetic records; keep operational safety limitations visible."
  },
  {
    "id": "real-payments",
    "title": "Real Fine Payments",
    "category": "Payments",
    "audiences": [
      "citizen"
    ],
    "description": "Pay through an approved provider, with payment status verified by the backend.",
    "note": "No real payment is processed here. Existing prototype payments are simulated. Approved payment-provider integration is still required.",
    "status": "planned"
  },
  {
    "id": "official-receipts",
    "title": "Official Receipt Download",
    "category": "Payments",
    "audiences": [
      "citizen"
    ],
    "description": "View and download official receipts after verified payment settlement.",
    "note": "Prototype payment-history displays are simulated, not official proof of collection or settlement. Official receipt delivery remains planned.",
    "status": "planned"
  },
  {
    "id": "payment-reconciliation",
    "title": "Payment Reconciliation",
    "category": "Payments",
    "audiences": [
      "admin"
    ],
    "description": "Compare verified provider transactions with citation balances and finance records.",
    "note": "No real payment is processed here. Existing prototype payments are simulated. Approved payment-provider integration is still required.",
    "status": "planned"
  },
  {
    "id": "refunds-reversals",
    "title": "Refunds and Reversals",
    "category": "Payments",
    "audiences": [
      "admin"
    ],
    "description": "Manage authorized refunds, reversals, and disputes with transaction history.",
    "note": "No real payment is processed here. Existing prototype payments are simulated. Approved payment-provider integration is still required.",
    "status": "planned"
  },
  {
    "id": "staff-directory",
    "title": "Staff Directory and Account Management",
    "category": "Staff Management",
    "audiences": [
      "police",
      "admin"
    ],
    "description": "View authorized staff details and manage accounts through approved administrative controls.",
    "note": "This feature is not available yet. No release date has been announced.",
    "status": "planned"
  },
  {
    "id": "shift-roster",
    "title": "Shift Roster",
    "category": "Staff Management",
    "audiences": [
      "police",
      "admin"
    ],
    "description": "Plan shifts and show authorized duty schedules.",
    "note": "This feature is not available yet. No release date has been announced.",
    "status": "planned"
  },
  {
    "id": "duty-status",
    "title": "Duty Status and Unit Allocation",
    "category": "Staff Management",
    "audiences": [
      "police",
      "admin"
    ],
    "description": "Record approved duty availability and allocate real units, vehicles and personnel.",
    "note": "This feature is not available yet. No release date has been announced.",
    "status": "planned"
  },
  {
    "id": "equipment-requests",
    "title": "Equipment Requests",
    "category": "Staff Management",
    "audiences": [
      "police",
      "admin"
    ],
    "description": "Submit and approve internal equipment or operational requests.",
    "note": "No internal request is submitted by this placeholder.",
    "status": "planned"
  },
  {
    "id": "leave-requests",
    "title": "Leave Requests",
    "category": "Staff Management",
    "audiences": [
      "police",
      "admin"
    ],
    "description": "Submit leave requests and track approved review outcomes.",
    "note": "No leave request is submitted by this placeholder.",
    "status": "planned"
  },
  {
    "id": "operations-dashboard",
    "title": "Operational Dashboard",
    "category": "Administration",
    "audiences": [
      "admin"
    ],
    "description": "Compact role-oriented homes, dispatch queues and recorded status views exist. Complete operational metrics and analytics remain unfinished.",
    "note": "A prototype navigation/dashboard screen is not a validated operational command system.",
    "status": "validation",
    "nextStep": "Define metrics and scopes before building operational summaries."
  },
  {
    "id": "lookup-management",
    "title": "Lookup Administration",
    "category": "Administration",
    "audiences": [
      "admin"
    ],
    "description": "Manage configurable roles, statuses, severities, and violation settings through authorized screens.",
    "note": "Lookup tables exist. A controlled administration UI and change history are not implemented.",
    "status": "planned"
  },
  {
    "id": "audit-history",
    "title": "Audit History",
    "category": "Administration",
    "audiences": [
      "admin"
    ],
    "description": "Review authorized record-access, change, export, and assignment audit events.",
    "note": "A complete production audit layer is not implemented.",
    "status": "planned"
  },
  {
    "id": "desktop-console",
    "title": "Desktop Dispatch Console",
    "category": "Administration",
    "audiences": [
      "admin"
    ],
    "description": "Provide a separately tested desktop-oriented command and dispatch interface.",
    "note": "The current admin tools are screens within the Expo prototype.",
    "status": "planned"
  },
  {
    "id": "editable-review-notes",
    "title": "Editable Incident Review Notes",
    "category": "Administration",
    "audiences": [
      "admin"
    ],
    "description": "Review controls exist, but a complete case-specific incident-review notes workflow has not been confirmed.",
    "note": "Do not treat this editor as complete until the incident review walkthrough and saved-note behavior are verified.",
    "status": "validation",
    "nextStep": "Inspect and exercise the current review screen before expanding its editor."
  },
  {
    "id": "voice-report",
    "title": "Voice-to-Report Draft",
    "category": "AI Assistance",
    "audiences": [
      "police"
    ],
    "description": "Transcribe authorized officer notes into editable drafts for human review.",
    "note": "AI is not implemented here. Officers must verify any future generated content.",
    "status": "planned"
  },
  {
    "id": "ai-id-extraction",
    "title": "AI-Assisted ID Extraction",
    "category": "AI Assistance",
    "audiences": [
      "police"
    ],
    "description": "Suggest fields from supported ID documents for officer verification.",
    "note": "No document is processed here. Extracted information must never be accepted without review.",
    "status": "planned"
  },
  {
    "id": "scene-assistant",
    "title": "Scene Documentation Assistant",
    "category": "AI Assistance",
    "audiences": [
      "police"
    ],
    "description": "Suggest descriptions or missing documentation fields from authorized scene material.",
    "note": "AI scene assistance is not implemented. It must not determine guilt, fault, arrest decisions or use of force; originals must remain separate.",
    "status": "planned"
  },
  {
    "id": "case-summary",
    "title": "AI Case Summary",
    "category": "AI Assistance",
    "audiences": [
      "police"
    ],
    "description": "Summarize authorized case records with source references and human verification.",
    "note": "No AI processing is performed by this placeholder.",
    "status": "planned"
  },
  {
    "id": "private-queue",
    "title": "Private Queue and Secure Local Storage",
    "category": "Platform Safeguards",
    "audiences": [
      "police",
      "admin"
    ],
    "description": "Filter local records by authorized owner and strengthen device storage protection.",
    "note": "Current queue storage and visibility need further hardening before shared-device or live use.",
    "status": "planned"
  },
  {
    "id": "all-workflow-sync",
    "title": "Duplicate-Safe Sync for All Workflows",
    "category": "Platform Safeguards",
    "audiences": [
      "police",
      "admin"
    ],
    "description": "Traffic-stop and backup creation use stable submission references and replay controls. Remaining queued workflows still need separate conversion.",
    "note": "This is not universal duplicate-safe sync. General sync must continue holding backup requests for explicit review; no automatic resubmission is added here.",
    "status": "validation",
    "nextStep": "Review each remaining endpoint and recovery path individually."
  },
  {
    "id": "record-permissions",
    "title": "Record-Level Permissions",
    "category": "Platform Safeguards",
    "audiences": [
      "admin"
    ],
    "description": "Scoped incident, citizen-help, citation-grant and requester/admin backup controls are implemented. Complete policy coverage is not proven.",
    "note": "Role, ownership and assignment checks must be tested on each endpoint. Station/case-sensitivity policy and full negative-access testing remain unfinished.",
    "status": "validation",
    "nextStep": "Run targeted authorization, role-change and conflict tests without weakening existing checks."
  },
  {
    "id": "deployment-readiness",
    "title": "Production Deployment and Monitoring",
    "category": "Platform Safeguards",
    "audiences": [
      "admin"
    ],
    "description": "The recorded SDK 58 patch alignment, mobile compilation and limited reported app smoke checks passed. External metadata validation, remaining audit findings and production deployment hardening remain unfinished.",
    "note": "The mobile npm audit on 2026-11-04 reported 11 findings: 5 moderate and 6 high, with no critical finding listed. shell-quote 1.12.0 and follow-redirects 1.16.2 were installed; their reported findings no longer appear in that audit. This snapshot is not proof of exploitability, complete coverage or production readiness.",
    "status": "validation",
    "nextStep": "Plan a separately reviewed navigation remediation and compatible Expo-tooling fixes for the remaining findings; finish negative authorization/conflict checks and unavailable metadata validation before production deployment work."
  }
];
