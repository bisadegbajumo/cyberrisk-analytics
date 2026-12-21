"""Local, paginated A4 reports. Escape all profile and evidence text before layout."""
from html import escape
from io import BytesIO
from pathlib import Path

import reportlab
from reportlab.lib.colors import HexColor
from reportlab.lib.pagesizes import A4
from reportlab.lib.styles import ParagraphStyle
from reportlab.pdfbase import pdfmetrics
from reportlab.pdfbase.ttfonts import TTFont
from reportlab.platypus import PageBreak, Paragraph, SimpleDocTemplate, Table, TableStyle

GREEN = HexColor("#285D48")
INK = HexColor("#202922")
MUTED = HexColor("#526158")
PALE = HexColor("#EAF2E9")
LINE = HexColor("#DCE3DB")
WIDTH, HEIGHT = A4
fonts = Path(reportlab.__file__).parent / "fonts"
for face, file in (("Body", "Vera.ttf"), ("Strong", "VeraBd.ttf")):
    pdfmetrics.registerFont(TTFont(face, str(fonts / file)))


def text(value, size=9, *, bold=False, colour=INK, gap=4, heading=False):
    style = ParagraphStyle("report", fontName="Strong" if bold else "Body",
                           fontSize=size, leading=size * 1.42, textColor=colour,
                           spaceBefore=10 if heading else 0, spaceAfter=gap,
                           keepWithNext=heading, splitLongWords=True)
    return Paragraph(escape(str(value)).replace("\n", "<br/>"), style)


def heading(title):
    return text(title, 12, bold=True, colour=GREEN, heading=True, gap=6)


def grid(rows, widths):
    table = Table(rows, colWidths=widths, repeatRows=1, hAlign="LEFT")
    table.setStyle(TableStyle([
        ("BACKGROUND", (0, 0), (-1, 0), PALE),
        ("ROWBACKGROUNDS", (0, 1), (-1, -1), [HexColor("#FFFFFF"), HexColor("#F7F9F6")]),
        ("VALIGN", (0, 0), (-1, -1), "MIDDLE"),
        ("TOPPADDING", (0, 0), (-1, -1), 5),
        ("BOTTOMPADDING", (0, 0), (-1, -1), 5),
        ("LEFTPADDING", (0, 0), (-1, -1), 8),
    ]))
    return table


def render_pdf(payload: dict, identifier: str | None = None) -> bytes:
    profile, result = payload["profile"], payload["result"]
    stamp = payload["created_at"][:19].replace("T", " ") + " UTC"
    label = "SAVED  /  " + identifier[:10].upper() if identifier else "DRAFT"
    buffer = BytesIO()
    doc = SimpleDocTemplate(buffer, pagesize=A4, leftMargin=42, rightMargin=42,
                            topMargin=67, bottomMargin=58, title="Cyber risk assessment",
                            author="CyberRisk Analytics")

    def decorate(canvas, document):
        canvas.saveState()
        canvas.setFillColor(GREEN)
        canvas.setFont("Strong", 11)
        canvas.drawString(48, HEIGHT-40, "CyberRisk Analytics")
        canvas.setFont("Body", 8)
        canvas.drawRightString(WIDTH-48, HEIGHT-40, f"{label}     /     {stamp}")
        canvas.setStrokeColor(LINE)
        canvas.line(48, HEIGHT-53, WIDTH-48, HEIGHT-53)
        canvas.line(48, 46, WIDTH-48, 46)
        canvas.setFillColor(MUTED)
        canvas.drawString(48, 30, f"Synthetic data   /   Model {result['version']}   /   No offer of insurance")
        canvas.drawRightString(WIDTH-48, 30, f"Page {document.page}")
        canvas.restoreState()

    def titles(*labels):
        return [text(item, 8, bold=True, colour=GREEN, gap=0) for item in labels]

    def items(title, lines):
        story.append(heading(title))
        for line in lines or ["None flagged."]:
            story.append(text("•  " + line))

    story = [
        text("CYBER RISK ASSESSMENT   /   " + profile["reference"], 8, colour=GREEN, bold=True),
        text(profile["name"], 21, bold=True),
        text(f"{profile['industry']}   /   {profile['country']}   /   £{profile['revenue']:,} revenue   /   "
             f"{profile['employees']:,} employees", colour=MUTED, gap=15),
        grid([titles("Risk score", "Classification", "Recommendation"),
              [text(value, 16, bold=True, gap=0) for value in
               (f"{result['score']}/100", result["level"], result["decision"])]], [140, 155, 202]),
        heading("Relative indicators"),
        text(f"Frequency {result['frequency']}/100     ·     Severity {result['severity']}/100     ·     "
             f"Without safeguards {result['inherent']}/100"),
        text("Higher scores indicate greater modelled risk. These illustrative indicators have no "
             "commercial claims calibration and do not predict claim probabilities or loss amounts.",
             8, colour=MUTED),
        heading("Risk breakdown"),
        grid([titles("Category", "Risk score", "Weighted points")] + [
            [text(f["name"], gap=0), text(f"{f['score']}/100", gap=0),
             text(f"{f['value']} / {f['maximum']}", gap=0)] for f in result["factors"]],
             [242, 105, 150]),
    ]
    items("Decision rationale", result["reasons"])
    items("Top risk drivers", [f"{d['explanation']}  ·  {d['points']} pts"
                               for d in result["drivers"] if d["points"]][:3])
    complete = sum(row["answer"] == "Implemented" for row in result["rows"])
    story.extend([PageBreak(), text("Security controls", 18, bold=True),
                  text(f"{complete} of {len(result['rows'])} fully implemented. "
                       "Statuses are self-reported.", colour=MUTED, gap=10),
                  grid([titles("Control", "Status")] + [
                      [text(r["name"], gap=0), text(r["answer"], gap=0)]
                      for r in result["rows"]], [340, 157])])
    items("Information to verify", result["missing"])
    items("Recommended improvements", result["actions"])

    story.extend([PageBreak(), text("Business exposure", 18, bold=True),
                  heading("Incidents and claims"),
                  text(f"Last three years   /   {profile['incidents']} incidents   /   {profile['claims']} claims")])
    if profile["incidents"]:
        story.append(text("Unresolved incidents · " + payload["answers"]["unresolved"]))
    for key, name in [("incident_notes", "Incident notes"), ("claim_notes", "Claim notes")]:
        if profile[key]:
            story.append(text(name + " · " + profile[key]))
    cover = profile["coverage"]
    story.extend([heading("Existing cover"),
                  text(f"Limit £{cover['limit']:,}   /   Excess £{cover['excess']:,}" if cover else "No active cover recorded.")])
    items("Sensitive data", [f"{d['kind']} · {d['records']:,} records" for d in profile["sensitive_data"]]
          or ["No record volumes supplied."])
    exposure = profile["exposure"] or {}
    services = []
    for service in exposure.get("services", []):
        role = "Primary cloud" if service["primary"] else service["role"]
        name = " · ".join(filter(None, [role, service["name"], service["region"]]))
        services.append(f"{name} · Criticality {service['criticality']} · Alternative {service['alternative']} "
                        f"· Failover {service['failover']}")
    items("Technology dependencies", services or profile["cloud_providers"] + profile["dependencies"]
          or ["No dependencies recorded."])
    story.append(heading("Recovery and financial exposure"))
    for key, title, unit in [
        ("rto_hours", "Recovery time objective", " h"), ("rpo_hours", "Recovery point objective", " h"),
        ("downtime_hours", "Maximum tolerable downtime", " h"),
        ("dependent_revenue_pct", "Revenue dependent on critical services", "%"),
        ("daily_extra_cost", "Extra operating costs per day", "£"),
        ("requested_limit", "Requested cover limit", "£"),
    ]:
        value = exposure.get(key)
        shown = "Unknown" if value is None else f"£{value:,}" if unit == "£" else f"{value}{unit}"
        story.append(text(f"{title} · {shown}"))
    notes = [(row["name"], payload["evidence"].get(row["key"])) for row in result["rows"]]
    if any(note for _, note in notes):
        story.append(heading("Evidence notes"))
        for name, note in notes:
            if note:
                story.extend([text(name, bold=True, heading=True), text(note)])
    doc.build(story, onFirstPage=decorate, onLaterPages=decorate)
    return buffer.getvalue()
