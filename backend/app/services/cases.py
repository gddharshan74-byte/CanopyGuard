import math
from datetime import datetime, timezone
from typing import Dict, List, Optional, Tuple
from uuid import UUID

from sqlalchemy.orm import Session

from app.models import (
    CaseWorkflow,
    CitizenReport,
    FieldInspection,
    ReportStatus,
    RiskAssessment,
    Tree,
)

# Explicit internal case workflow stages -> safe public ReportStatus enum mapping
INTERNAL_TO_PUBLIC_STATUS: Dict[str, ReportStatus] = {
    "submitted": ReportStatus.SUBMITTED,
    "under_review": ReportStatus.TRIAGED,
    "needs_information": ReportStatus.TRIAGED,
    "ready_for_inspection": ReportStatus.TRIAGED,
    "inspection_assigned": ReportStatus.INSPECTION_SCHEDULED,
    "inspection_completed": ReportStatus.INSPECTED,
    "awaiting_risk_review": ReportStatus.INSPECTED,
    "assessment_completed": ReportStatus.INSPECTED,
    "awaiting_decision": ReportStatus.INSPECTED,
    "action_approved": ReportStatus.WORK_ORDER_CREATED,
    "maintenance_in_progress": ReportStatus.IN_PROGRESS,
    "awaiting_verification": ReportStatus.COMPLETED,
    "resolved": ReportStatus.VERIFIED,
    "closed": ReportStatus.CLOSED,
    "duplicate_confirmed": ReportStatus.CLOSED,
    "rejected": ReportStatus.CLOSED,
    "cancelled": ReportStatus.CLOSED,
    "reopened": ReportStatus.TRIAGED,
}

# Legal state transitions enforced on the backend
ALLOWED_CASE_TRANSITIONS: Dict[str, set] = {
    "submitted": {"under_review", "needs_information", "ready_for_inspection", "inspection_assigned", "duplicate_confirmed", "rejected", "cancelled"},
    "under_review": {"needs_information", "ready_for_inspection", "inspection_assigned", "awaiting_decision", "duplicate_confirmed", "rejected", "cancelled", "closed"},
    "needs_information": {"under_review", "ready_for_inspection", "inspection_assigned", "duplicate_confirmed", "rejected", "cancelled", "closed"},
    "ready_for_inspection": {"inspection_assigned", "under_review", "needs_information", "cancelled"},
    "inspection_assigned": {"inspection_completed", "awaiting_risk_review", "under_review", "cancelled"},
    "inspection_completed": {"awaiting_risk_review", "assessment_completed", "awaiting_decision", "action_approved", "resolved", "closed"},
    "awaiting_risk_review": {"assessment_completed", "awaiting_decision", "inspection_assigned"},
    "assessment_completed": {"awaiting_decision", "action_approved", "resolved", "closed"},
    "awaiting_decision": {"action_approved", "inspection_assigned", "resolved", "closed", "rejected"},
    "action_approved": {"maintenance_in_progress", "awaiting_verification", "resolved", "closed"},
    "maintenance_in_progress": {"awaiting_verification", "resolved", "closed"},
    "awaiting_verification": {"resolved", "closed", "action_approved"},
    "resolved": {"closed", "reopened"},
    "closed": {"reopened"},
    "duplicate_confirmed": {"reopened"},
    "rejected": {"reopened"},
    "cancelled": {"reopened"},
    "reopened": {"under_review", "ready_for_inspection", "inspection_assigned"},
}

INBOX_TAB_STATUSES: Dict[str, List[str]] = {
    "new": ["submitted"],
    "under_review": ["under_review", "reopened"],
    "needs_information": ["needs_information"],
    "assigned": ["ready_for_inspection", "inspection_assigned"],
    "awaiting_inspection": ["ready_for_inspection", "inspection_assigned"],
    "awaiting_assessment": ["inspection_completed", "awaiting_risk_review"],
    "awaiting_decision": ["assessment_completed", "awaiting_decision"],
    "action_in_progress": ["action_approved", "maintenance_in_progress", "awaiting_verification"],
    "resolved": ["resolved"],
    "closed": ["closed", "duplicate_confirmed", "rejected", "cancelled"],
}

OVERDUE_REVIEW_DAYS = 7


def haversine_meters(lat1: float, lng1: float, lat2: float, lng2: float) -> float:
    r = 6_371_000.0
    p1 = math.radians(lat1)
    p2 = math.radians(lat2)
    dp = math.radians(lat2 - lat1)
    dl = math.radians(lng2 - lng1)
    a = math.sin(dp / 2) ** 2 + math.cos(p1) * math.cos(p2) * math.sin(dl / 2) ** 2
    return 2 * r * math.atan2(math.sqrt(a), math.sqrt(1 - a))


def compute_operational_priority(
    report: CitizenReport,
    matching_report_count: int = 0,
    prior_high_risk: bool = False,
) -> Tuple[str, int, List[str]]:
    """
    Explainable operational review priority for officer triage.
    Explicitly separate from Bengaluru Urban Forest Manual structural risk assessment.
    """
    score = 0
    reasons: List[str] = []

    cat = (report.category or "").lower()
    desc = (report.description or "").lower()

    if "fallen" in cat or "obstruction" in cat:
        score += 4
        reasons.append("Category indicates fallen tree or road obstruction (+4)")
    elif "leaning" in cat or "branch" in cat:
        score += 3
        reasons.append("Category indicates leaning trunk or damaged branch (+3)")
    elif "root" in cat:
        score += 2
        reasons.append("Category indicates root-zone excavation or paving (+2)")
    else:
        score += 1
        reasons.append("Standard observation category (+1)")

    instability_terms = ("crack", "split", "leaning", "falling", "uproot", "wire", "power", "school", "bus", "road")
    matched_terms = [t for t in instability_terms if t in desc]
    if matched_terms:
        score += 2
        reasons.append(f"Description mentions urgency/public-corridor terms ({', '.join(matched_terms[:3])}) (+2)")

    if matching_report_count >= 2:
        score += 2
        reasons.append(f"{matching_report_count} nearby/matched reports for same area (+2)")

    if report.evidence_urls and len(report.evidence_urls) > 0:
        score += 1
        reasons.append("Photographic evidence attached (+1)")

    now = datetime.now(timezone.utc)
    created = report.created_at if report.created_at.tzinfo else report.created_at.replace(tzinfo=timezone.utc)
    age_days = max(0, (now - created).days)
    if age_days >= OVERDUE_REVIEW_DAYS:
        score += 2
        reasons.append(f"Pending for {age_days} days (>= {OVERDUE_REVIEW_DAYS}d SLA threshold) (+2)")

    if prior_high_risk:
        score += 2
        reasons.append("Tree has prior high/critical field risk record (+2)")

    if score >= 8:
        level = "critical"
    elif score >= 5:
        level = "high"
    elif score >= 3:
        level = "normal"
    else:
        level = "low"

    return level, score, reasons


def get_or_synthesize_workflow_state(
    db: Session,
    report: CitizenReport,
    workflow: Optional[CaseWorkflow],
) -> Dict:
    """Return workflow attributes, deriving initial defaults if workflow table/row is absent."""
    if workflow:
        return {
            "internal_status": workflow.internal_status,
            "operational_priority": workflow.operational_priority,
            "priority_score": workflow.priority_score,
            "priority_reasons": workflow.priority_reasons or [],
            "assigned_officer_id": workflow.assigned_officer_id,
            "duplicate_of_report_id": workflow.duplicate_of_report_id,
            "related_report_ids": workflow.related_report_ids or [],
            "info_request_message": workflow.info_request_message,
            "decision_outcome": workflow.decision_outcome,
            "approved_intervention": workflow.approved_intervention,
            "decision_reasoning": workflow.decision_reasoning,
            "responsible_team": workflow.responsible_team,
            "decision_at": workflow.decision_at,
        }

    # Map legacy ReportStatus smoothly if workflow row was not created yet
    legacy_map = {
        ReportStatus.SUBMITTED: "submitted",
        ReportStatus.TRIAGED: "under_review",
        ReportStatus.INSPECTION_SCHEDULED: "inspection_assigned",
        ReportStatus.INSPECTED: "assessment_completed",
        ReportStatus.WORK_ORDER_CREATED: "action_approved",
        ReportStatus.IN_PROGRESS: "maintenance_in_progress",
        ReportStatus.COMPLETED: "awaiting_verification",
        ReportStatus.VERIFIED: "resolved",
        ReportStatus.CLOSED: "closed",
    }
    prior_high = False
    if report.tree_id:
        prior_high = (
            db.query(RiskAssessment)
            .join(FieldInspection, RiskAssessment.inspection_id == FieldInspection.id)
            .filter(
                FieldInspection.tree_id == report.tree_id,
                RiskAssessment.risk_tier.in_(["high", "critical"]),
            )
            .first()
            is not None
        )
    level, score, reasons = compute_operational_priority(report, prior_high_risk=prior_high)
    return {
        "internal_status": legacy_map.get(report.status, "submitted"),
        "operational_priority": report.priority or level,
        "priority_score": score,
        "priority_reasons": reasons,
        "assigned_officer_id": report.assigned_coordinator_id,
        "duplicate_of_report_id": None,
        "related_report_ids": [],
        "info_request_message": None,
        "decision_outcome": None,
        "approved_intervention": None,
        "decision_reasoning": None,
        "responsible_team": None,
        "decision_at": None,
    }


def find_duplicate_candidates(
    db: Session,
    report: CitizenReport,
    radius_m: float = 120.0,
    days_window: int = 30,
) -> List[Dict]:
    """Identify candidate duplicate reports for human officer review (never auto-deletes)."""
    others = (
        db.query(CitizenReport)
        .filter(CitizenReport.id != report.id)
        .order_by(CitizenReport.created_at.desc())
        .limit(200)
        .all()
    )
    rep_tokens = {w for w in (report.description or "").lower().split() if len(w) >= 4}
    rep_dt = report.created_at if report.created_at.tzinfo else report.created_at.replace(tzinfo=timezone.utc)

    candidates = []
    for other in others:
        reasons = []
        match_score = 0

        if report.tree_id and other.tree_id and report.tree_id == other.tree_id:
            match_score += 50
            reasons.append("Matched to same tree record")

        dist_m = haversine_meters(report.latitude, report.longitude, other.latitude, other.longitude)
        if dist_m <= radius_m:
            match_score += 30
            reasons.append(f"Within {round(dist_m)} m of report coordinates")

        if other.category == report.category:
            match_score += 15
            reasons.append("Same issue category")

        other_dt = other.created_at if other.created_at.tzinfo else other.created_at.replace(tzinfo=timezone.utc)
        if abs((rep_dt - other_dt).days) <= days_window:
            match_score += 10
            reasons.append(f"Submitted within {days_window} days")

        other_tokens = {w for w in (other.description or "").lower().split() if len(w) >= 4}
        overlap = rep_tokens.intersection(other_tokens)
        if len(overlap) >= 2:
            match_score += 15
            reasons.append(f"Shared keywords ({', '.join(sorted(overlap)[:3])})")

        if match_score >= 30:
            candidates.append(
                {
                    "report_id": str(other.id),
                    "reference_code": other.reference_code,
                    "category": other.category,
                    "status": other.status.value,
                    "ward_name": other.ward_name,
                    "distance_m": round(dist_m, 1),
                    "match_score": match_score,
                    "reasons": reasons,
                    "created_at": other.created_at.isoformat(),
                }
            )

    candidates.sort(key=lambda c: c["match_score"], reverse=True)
    return candidates[:8]


def find_nearby_trees(
    db: Session,
    latitude: float,
    longitude: float,
    radius_m: float = 150.0,
) -> List[Dict]:
    """Return nearby trees for human confirmation when a citizen report is unmatched."""
    trees = db.query(Tree).limit(500).all()
    nearby = []
    for t in trees:
        dist = haversine_meters(latitude, longitude, t.latitude, t.longitude)
        if dist <= radius_m:
            nearby.append(
                {
                    "tree_id": str(t.id),
                    "external_tree_id": t.external_tree_id,
                    "species_common": t.species_common,
                    "species_scientific": t.species_scientific,
                    "ward_name": t.ward_name,
                    "locality": t.locality,
                    "distance_m": round(dist, 1),
                    "latitude": t.latitude,
                    "longitude": t.longitude,
                }
            )
    nearby.sort(key=lambda item: item["distance_m"])
    return nearby[:8]
