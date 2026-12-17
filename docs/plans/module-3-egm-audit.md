# Module 3 EGM Goldfish Audit & Bottleneck Report

**Date:** 2026-12-15  
**Target Scope:** `backend/app/math_engine.py`, `backend/tests/test_math_engine.py`, `backend/app/schemas.py`, `backend/app/presets_data.json`  
**Reviewers:** `egm-design` (Hostile Design Critic), `egm-codebase-details` (Codebase Auditor)  

---

## Prioritized Bottlenecks & Resolutions

| # | Severity | Bottleneck | Files | Resolution |
| :--- | :---: | :--- | :--- | :--- |
| **B1** | Blocker | Zero-conversion & sub-0.005% CVR crash in `simulate_roi_change` when `target_conversion_rate` is omitted | `math_engine.py` | Allow `0.0 <= cvr <= 100.0` (with `projected_cpa = None` when `projected_conversions == 0`) and derive exact default CVR from `(conversions / visitors) * 100.0`. |
| **B2** | Blocker | Sub-cent `ad_spend` (`0.004`) rounds to `0.0` and crashes `FinancialMetrics(gt=0)` | `schemas.py`, `math_engine.py` | Enforce `ad_spend >= 0.01` in `AuditRequest`, `FinancialMetrics`, and `math_engine.py`. |
| **B3** | Blocker | Unsafe LLM tool-call inputs (`bool`, float/`nan`/`inf` `new_visitors`, overflow `projected_cpa`, missing `1e9` upper cap) | `math_engine.py` | Explicitly reject `bool`, coerce integral floats (`3200.0 -> 3200`), reject fractional/non-finite `new_visitors`, enforce `<= 1_000_000_000`, and guard `projected_cpa` finiteness. |
| **M1** | Major | Identity `simulate_roi_change(m)` drifts from `current_metrics` due to rounded `conversion_rate` | `math_engine.py` | Solved by deriving exact default CVR from `conversions / visitors * 100.0`. |
| **M2** | Major | Implicit CPC change hidden in `assumptions_summary` + 1-cent rounding drift between `projected_monthly_leak` and `monthly_savings_vs_current` | `math_engine.py` | Include `Implied CPC` in `assumptions_summary` and compute `monthly_savings = round(current_leak - round(projected_leak, 2), 2)`. |
| **M3** | Major | `presets_data.json` diagnosis string (`>50%`) drifts from `math_engine.py` (`>=50%`) and spec (`Outperforming Benchmark — Upside Optimization`) | `presets_data.json`, `math_engine.py`, `test_math_engine.py` | Align strings across all 3 files and assert `bottleneck_diagnosis` in preset consistency test. |
