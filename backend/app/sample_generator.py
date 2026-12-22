import os
import openpyxl
from openpyxl.styles import Font, PatternFill, Alignment, Border, Side
import docx
from docx.shared import Inches, Pt, RGBColor
from docx.enum.text import WD_ALIGN_PARAGRAPH
from PIL import Image, ImageDraw


def create_annual_report_2026(filepath: str):
    """Generates the official Annual Report 2026 text/document."""
    content = """================================================================================
ACME GLOBAL ENTERPRISE — ANNUAL REPORT 2026
CONSOLIDATED FINANCIAL STATEMENTS & STRATEGIC HIGHLIGHTS
================================================================================

[PAGE 1: CORPORATE OVERVIEW]
Acme Global Enterprise achieved significant milestone expansions across its core cloud intelligence platform and enterprise customer cohorts in fiscal year 2026. The consolidated business footprint spans North America, EMEA, and Asia-Pacific regions.

[PAGE 12: STRATEGIC EXPANSION & WORKFORCE]
Workforce and talent investments continued throughout 2026. Total company headcount stands at 450 full-time employees globally across corporate headquarters and satellite innovation centers. The Engineering department maintains 120 senior software and data engineers.

[PAGE 42: REVENUE PERFORMANCE & OPERATIONAL HIGHLIGHTS]
Total consolidated statutory revenue for fiscal year 2026 achieved ₹82 Cr across enterprise software subscriptions, cloud platforms, and expansion accounts, representing a 28% year-over-year expansion. 

Gross profit margins expanded to 74.2%, driven by infrastructure efficiencies in our AI inference cluster. Total operational expenditure was managed within target baselines at ₹54 Cr.

Total full-time headcount across corporate hubs is reported at 450 employees. Net operating income reached ₹28 Cr prior to statutory audit tax provisioning. The Board of Directors has approved a reinvestment allocation of ₹12 Cr for FY2027 high-density computing clusters.

[PAGE 48: RISK FACTORS & COMPLIANCE]
All forward-looking projections remain contingent upon annual audit certifications and regulatory compliance standards across international operating entities.
"""
    with open(filepath, 'w', encoding='utf-8') as f:
        f.write(content)


def create_audit_report_2026(filepath: str):
    """Generates the independent Audit Report 2026 docx."""
    doc = docx.Document()
    
    title = doc.add_heading("INDEPENDENT STATUTORY AUDIT & RECONCILIATION REPORT — FY2026", level=0)
    title.alignment = WD_ALIGN_PARAGRAPH.CENTER
    
    p = doc.add_paragraph("Report Ref: AUD-STAT-2026-FINAL | Audit Partner: Global Assurance LLP | Date: September 2026")
    p.alignment = WD_ALIGN_PARAGRAPH.CENTER
    
    doc.add_heading("Executive Audit Opinion & Scope", level=1)
    doc.add_paragraph(
        "We have audited the consolidated financial statements and workforce disclosures of Acme Global Enterprise "
        "for the financial year ended March 31, 2026. Our audit included rigorous cross-verification of multi-year recurring "
        "software contracts, deferred revenue schedules, and post-merger workforce consolidation."
    )
    
    doc.add_heading("Section 4: Statutory Financial Reconciliations (Page 17)", level=1)
    doc.add_paragraph(
        "Following an independent statutory audit of deferred subscription contracts and revenue realization adjustments, "
        "net verified revenue for fiscal year 2026 is reconciled to ₹76 Cr (an adjustment of ₹6 Cr deferred to FY2027 in "
        "accordance with IFRS-15 revenue recognition principles). While the preliminary Annual Report cited ₹82 Cr in "
        "provisional contract bookings, recognized statutory earnings must be recorded at ₹76 Cr."
    )
    
    doc.add_heading("Section 5: Workforce Census Verification", level=1)
    doc.add_paragraph(
        "Furthermore, verified post-merger employee headcount officially stands at 520 full-time employees, which accounts "
        "for the 70 personnel absorbed from the Zenith Labs consolidation. Internal planning documents referencing 450 "
        "employees are outdated and must be updated across all executive reporting pipelines."
    )
    
    doc.save(filepath)


def create_monthly_revenue_ledger_2026(filepath: str):
    """Generates the FY2026 Monthly Revenue spreadsheet."""
    wb = openpyxl.Workbook()
    ws = wb.active
    ws.title = "Monthly Revenue 2026"
    
    ws.append(["ACME GLOBAL ENTERPRISE — FY2026 MONTHLY REVENUE LEDGER (₹ Cr)"])
    ws.append([])
    ws.append(["Month", "Total Revenue (₹ Cr)", "Cloud Subscriptions (₹ Cr)", "Professional Services (₹ Cr)", "Operating Margin (%)"])
    
    monthly_data = [
        ["Jan 2026", 6.1, 4.8, 1.3, 32.4],
        ["Feb 2026", 6.3, 5.0, 1.3, 33.1],
        ["Mar 2026", 6.8, 5.4, 1.4, 34.5],
        ["Apr 2026", 7.2, 5.8, 1.4, 35.8],
        ["May 2026", 7.5, 6.0, 1.5, 36.2],
        ["Jun 2026", 7.9, 6.4, 1.5, 37.0],
        ["Jul 2026", 8.2, 6.6, 1.6, 38.1],
        ["Aug 2026", 8.4, 6.8, 1.6, 38.5],
        ["Sep 2026", 8.8, 7.1, 1.7, 39.2],
        ["Oct 2026", 9.1, 7.4, 1.7, 40.0],
        ["Nov 2026", 9.4, 7.6, 1.8, 40.5],
        ["Dec 2026", 9.8, 8.0, 1.8, 41.2]
    ]
    
    for row in monthly_data:
        ws.append(row)
        
    ws.append([])
    ws.append(["Total Full Year Run-rate", 95.5, 77.9, 17.6, 37.2])
    
    wb.save(filepath)


def create_executive_summary_2026(filepath: str):
    """Generates the Executive Summary docx used for the AI Document Editor workflow."""
    doc = docx.Document()
    title = doc.add_heading("ACME GLOBAL ENTERPRISE — EXECUTIVE SUMMARY 2026", level=0)
    title.alignment = WD_ALIGN_PARAGRAPH.CENTER
    
    doc.add_heading("1. Strategic Overview", level=1)
    doc.add_paragraph(
        "The enterprise accelerated its multi-cloud transition during fiscal 2026. "
        "Strategic roadmap targets were achieved across several operational verticals. "
        "However, legacy forecasts in early drafts recorded provisional figures without "
        "independent statutory reconciliation. Workforce optimization has stabilized "
        "operational expenditure across our primary engineering hubs."
    )
    
    doc.add_heading("2. Operational Initiatives", level=1)
    doc.add_paragraph(
        "Core engineering teams have focused on latency reduction and automated document indexing. "
        "Integration of absorbed research personnel is proceeding under the revised organizational matrix."
    )
    
    doc.save(filepath)


def create_sample_image(filepath: str):
    """Generates a high-contrast corporate scan document."""
    img = Image.new('RGB', (800, 600), color=(255, 255, 255))
    d = ImageDraw.Draw(img)

    d.rectangle([(20, 20), (780, 580)], outline=(30, 41, 59), width=2)
    d.rectangle([(20, 20), (780, 80)], fill=(241, 245, 249))

    d.text((40, 40), "ZENITH LABS / ACME ENTERPRISE MERGER - CENSUS MEMO", fill=(15, 23, 42))
    d.text((40, 100), "Classification: Verified HR Audit Evidence Scan", fill=(71, 85, 105))
    d.text((40, 125), "Document Ref: ZEN-HR-AUDIT-SCAN-2026-Q3", fill=(71, 85, 105))

    d.line([(40, 150), (760, 150)], fill=(203, 213, 225), width=1)

    d.text((40, 170), "EXECUTIVE CENSUS FINDINGS & VERIFIED HEADCOUNT:", fill=(15, 23, 42))
    d.text((40, 205), "- Total Company Headcount verified post-merger: 520 full-time employees.", fill=(15, 23, 42))
    d.text((40, 235), "- Engineering & Technical Team: 165 engineers across SF and Bangalore hubs.", fill=(15, 23, 42))
    d.text((40, 265), "- Zenith Labs Personnel Absorbed: 70 FTE (omitted in prior 450 estimates).", fill=(15, 23, 42))

    d.line([(40, 310), (760, 310)], fill=(203, 213, 225), width=1)

    d.text((40, 330), "DEPARTMENT BREAKDOWN SUMMARY:", fill=(15, 23, 42))
    d.text((40, 360), "1. Engineering: 165 | 2. Commercial: 110 | 3. Customer Success: 82", fill=(51, 65, 85))
    d.text((40, 390), "4. Finance & Legal: 70 | 5. Product: 48 | 6. People Ops: 45", fill=(51, 65, 85))

    d.text((40, 450), "STATUS: AUDIT COMPLETE - BASELINE RECONCILED TO 520 FTE", fill=(15, 23, 42))
    d.text((40, 520), "Certified by: Global Workforce Compliance Bureau - September 2026", fill=(100, 116, 139))

    img.save(filepath, 'PNG')
