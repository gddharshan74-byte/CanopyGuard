from datetime import datetime, timezone
from decimal import Decimal
from typing import Any, Dict, Optional, Tuple

METHODOLOGY_V1 = "Bengaluru-Urban-Forest-Manual-v1"
METHODOLOGY_V2_TABLE = "Bengaluru-Urban-Forest-Manual-v2-Table"

PERMITTED_TRUNK_CONDITIONS = {
    "sound": 1,
    "minor_cavity": 2,
    "crack_or_decay": 4,
    "severe_structural_defect": 5,
}
PERMITTED_ROOT_CONDITIONS = {
    "stable": 1,
    "compacted_or_paved": 2,
    "girdled_or_damaged": 4,
    "heaving_or_exposed": 5,
}
PERMITTED_TARGET_OCCUPANCY = {
    "low": 1,
    "moderate": 2,
    "high": 4,
    "critical_corridor": 5,
}


def calculate_bengaluru_tree_risk(
    trunk_condition: str,
    root_zone_condition: str,
    canopy_dieback_pct: float,
    lean_angle_deg: float,
    pest_or_disease_signs: bool,
    target_occupancy: str,
) -> Tuple[int, int, int, int, str, str, Dict[str, int]]:
    """
    Explainable arboricultural risk calculator aligned with Bengaluru Urban Forest
    Manual principles (v1 baseline). Preserved for backwards compatibility across Pages 1-6.
    """
    trunk_val = PERMITTED_TRUNK_CONDITIONS.get(trunk_condition, 2)
    root_val = PERMITTED_ROOT_CONDITIONS.get(root_zone_condition, 2)
    lean_val = 1 if lean_angle_deg < 10 else (3 if lean_angle_deg < 25 else 5)
    dieback_val = 1 if canopy_dieback_pct < 15 else (3 if canopy_dieback_pct < 40 else 5)
    pest_val = 2 if pest_or_disease_signs else 0

    failure_likelihood = min(5, round((trunk_val + root_val + lean_val + pest_val) / 3))
    impact_severity = min(5, max(1, round((dieback_val + trunk_val) / 2)))
    target_rating = PERMITTED_TARGET_OCCUPANCY.get(target_occupancy, 2)

    composite = failure_likelihood * impact_severity + target_rating

    if composite >= 20:
        tier = "critical"
        action = "Immediate arborist intervention / traffic & pedestrian safety cordon"
    elif composite >= 12:
        tier = "high"
        action = "Priority crown reduction, cabling, or root-zone remediation within 7 days"
    elif composite >= 6:
        tier = "moderate"
        action = "Scheduled pruning, mulching, and 90-day follow-up inspection"
    else:
        tier = "low"
        action = "Routine annual monitoring"

    breakdown = {
        "trunk_score": trunk_val,
        "root_zone_score": root_val,
        "lean_score": lean_val,
        "dieback_score": dieback_val,
        "pest_modifier": pest_val,
    }
    return (
        failure_likelihood,
        impact_severity,
        target_rating,
        composite,
        tier,
        action,
        breakdown,
    )


def calculate_structural_risk_assessment(
    *,
    trunk_condition: str,
    root_zone_condition: str,
    canopy_dieback_pct: float,
    lean_angle_deg: float,
    pest_or_disease_signs: bool,
    target_occupancy: str,
    methodology_version: str = METHODOLOGY_V1,
    height_factor: Optional[float] = None,
    parts_likely_to_fail_rating: Optional[float] = None,
    probability_of_failure_rating: Optional[float] = None,
    target_hazard_factor: Optional[float] = None,
) -> Dict[str, Any]:
    """
    Central Page 7 explainable decision-support calculator.
    Never invents missing measurements or authorizes automatic tree removal.
    """
    if trunk_condition not in PERMITTED_TRUNK_CONDITIONS:
        raise ValueError(f"Unsupported trunk_condition '{trunk_condition}'")
    if root_zone_condition not in PERMITTED_ROOT_CONDITIONS:
        raise ValueError(f"Unsupported root_zone_condition '{root_zone_condition}'")
    if target_occupancy not in PERMITTED_TARGET_OCCUPANCY:
        raise ValueError(f"Unsupported target_occupancy '{target_occupancy}'")
    if canopy_dieback_pct < 0 or canopy_dieback_pct > 100:
        raise ValueError("canopy_dieback_pct must be between 0 and 100")
    if lean_angle_deg < 0 or lean_angle_deg > 90:
        raise ValueError("lean_angle_deg must be between 0 and 90")

    now_iso = datetime.now(timezone.utc).isoformat()
    (
        failure_likelihood,
        impact_severity,
        target_rating,
        v1_composite,
        v1_tier,
        v1_action,
        v1_breakdown,
    ) = calculate_bengaluru_tree_risk(
        trunk_condition=trunk_condition,
        root_zone_condition=root_zone_condition,
        canopy_dieback_pct=canopy_dieback_pct,
        lean_angle_deg=lean_angle_deg,
        pest_or_disease_signs=pest_or_disease_signs,
        target_occupancy=target_occupancy,
    )

    if methodology_version == METHODOLOGY_V2_TABLE:
        if any(
            v is None
            for v in (
                height_factor,
                parts_likely_to_fail_rating,
                probability_of_failure_rating,
                target_hazard_factor,
            )
        ):
            raise ValueError(
                "All four manual table ratings (height_factor, parts_likely_to_fail_rating, "
                "probability_of_failure_rating, target_hazard_factor) are required for v2-Table mode"
            )
        for name, val, lo, hi in [
            ("height_factor", height_factor, 1.0, 5.0),
            ("parts_likely_to_fail_rating", parts_likely_to_fail_rating, 1.0, 5.0),
            ("probability_of_failure_rating", probability_of_failure_rating, 1.0, 5.0),
            ("target_hazard_factor", target_hazard_factor, 1.0, 5.0),
        ]:
            assert val is not None
            if val < lo or val > hi:
                raise ValueError(f"{name} must be between {lo} and {hi}")

        d_h = Decimal(str(height_factor))
        d_p = Decimal(str(parts_likely_to_fail_rating))
        d_prob = Decimal(str(probability_of_failure_rating))
        d_target = Decimal(str(target_hazard_factor))

        risk_score = (d_h * d_p * d_prob).quantize(Decimal("0.01"))
        total_hazard = (risk_score * d_target).quantize(Decimal("0.01"))
        total_int = int(round(float(total_hazard)))

        # Explicit documented handling for unclassified score boundary == 30
        if total_hazard == Decimal("30") or total_hazard == Decimal("30.00"):
            tier = "manual_classification_review"
            classification_rule = "Boundary score 30 is unassigned in table ranges; requires manual arborist review"
            action = "Manual arborist classification review & specialist field escalation"
            needs_manual_review = True
        elif total_hazard > Decimal("50"):
            tier = "very_high"
            classification_rule = "Total Hazard Score > 50 -> Very High Classification"
            action = "Immediate specialist arborist review, traffic cordon evaluation & mitigation order review"
            needs_manual_review = False
        elif total_hazard > Decimal("30"):
            tier = "high"
            classification_rule = "30 < Total Hazard Score <= 50 -> High Classification"
            action = "Priority specialist inspection & structured mitigation planning within 7 days"
            needs_manual_review = False
        elif total_hazard >= Decimal("12"):
            tier = "medium"
            classification_rule = "12 <= Total Hazard Score <= 30 (excluding unassigned 30) -> Medium Classification"
            action = "Scheduled pruning / soil remediation review and follow-up reassessment"
            needs_manual_review = False
        else:
            tier = "low"
            classification_rule = "Total Hazard Score < 12 -> Low Classification"
            action = "Routine monitoring during annual ward inspection cycle"
            needs_manual_review = False

        formula_str = (
            f"Risk Score = ({d_h} × {d_p} × {d_prob}) = {risk_score}; "
            f"Total Hazard Score = ({risk_score} × {d_target}) = {total_hazard}"
        )
        explanation = (
            f"Calculated under {METHODOLOGY_V2_TABLE}. Height factor ({d_h}), parts likely to fail ({d_p}), "
            f"and failure probability ({d_prob}) yield Risk Score {risk_score}. Multiplying by surrounding "
            f"target hazard factor ({d_target}) yields Total Hazard Score {total_hazard} ({tier.replace('_', ' ')}). "
            "Field inspection inputs remain separate from biological health metrics and require human sign-off."
        )
        return {
            "methodology_version": METHODOLOGY_V2_TABLE,
            "formula": formula_str,
            "input_snapshot": {
                "trunk_condition": trunk_condition,
                "root_zone_condition": root_zone_condition,
                "canopy_dieback_pct": canopy_dieback_pct,
                "lean_angle_deg": lean_angle_deg,
                "pest_or_disease_signs": pest_or_disease_signs,
                "target_occupancy": target_occupancy,
                "height_factor": float(d_h),
                "parts_likely_to_fail_rating": float(d_p),
                "probability_of_failure_rating": float(d_prob),
                "target_hazard_factor": float(d_target),
            },
            "components": {
                "height_factor": float(d_h),
                "parts_likely_to_fail_rating": float(d_p),
                "probability_of_failure_rating": float(d_prob),
                "risk_score": float(risk_score),
                "target_hazard_factor": float(d_target),
                "total_hazard_score": float(total_hazard),
                **v1_breakdown,
            },
            "failure_likelihood_score": failure_likelihood,
            "impact_severity_score": impact_severity,
            "target_rating_score": target_rating,
            "composite_risk_score": total_int,
            "risk_tier": tier,
            "classification_rule": classification_rule,
            "requires_manual_review": needs_manual_review,
            "recommended_action": action,
            "explanation": explanation,
            "calculated_at": now_iso,
        }

    # Default v1 methodology preserved verbatim from calculate_bengaluru_tree_risk
    if methodology_version != METHODOLOGY_V1:
        raise ValueError(f"Unsupported methodology_version '{methodology_version}'")

    if v1_composite >= 20:
        classification_rule = "Composite Score >= 20 -> Critical classification"
    elif v1_composite >= 12:
        classification_rule = "12 <= Composite Score < 20 -> High classification"
    elif v1_composite >= 6:
        classification_rule = "6 <= Composite Score < 12 -> Moderate classification"
    else:
        classification_rule = "Composite Score < 6 -> Low classification"

    formula_str = (
        f"Composite = (Failure Likelihood {failure_likelihood} × Impact Severity {impact_severity}) "
        f"+ Target Rating {target_rating} = {v1_composite}"
    )
    explanation = (
        f"The calculated score ({v1_composite}) is associated with recorded trunk condition ({trunk_condition.replace('_', ' ')}), "
        f"root zone ({root_zone_condition.replace('_', ' ')}), {lean_angle_deg}° lean, {canopy_dieback_pct}% crown dieback, "
        f"and {target_occupancy.replace('_', ' ')} surrounding target occupancy. "
        "Biological foliage health alone never determines structural hazard; professional review is required before intervention."
    )

    return {
        "methodology_version": METHODOLOGY_V1,
        "formula": formula_str,
        "input_snapshot": {
            "trunk_condition": trunk_condition,
            "root_zone_condition": root_zone_condition,
            "canopy_dieback_pct": canopy_dieback_pct,
            "lean_angle_deg": lean_angle_deg,
            "pest_or_disease_signs": pest_or_disease_signs,
            "target_occupancy": target_occupancy,
        },
        "components": {
            "failure_likelihood_score": failure_likelihood,
            "impact_severity_score": impact_severity,
            "target_rating_score": target_rating,
            "composite_risk_score": v1_composite,
            **v1_breakdown,
        },
        "failure_likelihood_score": failure_likelihood,
        "impact_severity_score": impact_severity,
        "target_rating_score": target_rating,
        "composite_risk_score": v1_composite,
        "risk_tier": v1_tier,
        "classification_rule": classification_rule,
        "requires_manual_review": False,
        "recommended_action": v1_action,
        "explanation": explanation,
        "calculated_at": now_iso,
    }
