"""Builds Laveeza_Fatima_CV.pdf (one US-letter page).

Edit the text below, then run:   pip install reportlab   and   python cv-source/build_cv.py
Markup: <b>bold</b>, <i>italic</i>, <code>monospace</code>.
"""
from pathlib import Path

from reportlab.lib.colors import HexColor
from reportlab.lib.enums import TA_CENTER
from reportlab.lib.pagesizes import letter
from reportlab.lib.styles import ParagraphStyle
from reportlab.platypus import BaseDocTemplate, Frame, HRFlowable, PageTemplate, Paragraph, Spacer, Table, TableStyle

OUT = Path(__file__).resolve().parent.parent / "Laveeza_Fatima_CV.pdf"
LINK = "#0b3d91"
SIZE, LEAD = 8.7, 10.0

NAME = "Laveeza Fatima"
CONTACT = [
    [("+92 326 7747746", None), ("laveezafatima73@gmail.com", "mailto:laveezafatima73@gmail.com"),
     ("laveeza-fatima.github.io", "https://laveeza-fatima.github.io/")],
    [("linkedin.com/in/laveeza-fatima-320a2031b", "https://www.linkedin.com/in/laveeza-fatima-320a2031b/"),
     ("github.com/Laveeza-Fatima", "https://github.com/Laveeza-Fatima")],
]
SUMMARY = ("Electrical engineering undergraduate building LLM agents, retrieval-augmented systems and ML risk models, "
           "with hands-on work in agent-robot integration (ROS 2), camera-LiDAR perception and digital verification.")

EDUCATION = [
    ("National University of Sciences and Technology (NUST), SEECS", "Islamabad, Pakistan",
     "Bachelor of Engineering in Electrical Engineering (Third Year)", "Sep. 2024 – Sep. 2028 (Expected)", []),
]

EXPERIENCE = [
    ("Verafo", "Aug. 2026 – Present", "Co-Founder, Technical Lead", "Islamabad, Pakistan", [
        "Lead the tech side of Pakistan’s first e-commerce prediction engine, scoring each COD buyer’s refusal "
        "(return-to-origin) risk in real time from Shopify <code>orders/create</code> webhooks.",
        "Built the Shopify app (<b>Remix, Shopify Functions, Polaris, Supabase PostgreSQL, Prisma</b>, deployed on Vercel) "
        "with one-click install, merchant-configurable checkout rules and a returns dashboard.",
        "Designed a 3-signal risk engine: <b>gradient-boosted trees</b> on order-history features for RTO intent "
        "(logistic-regression baseline, time-based split, <b>PR-AUC</b>/precision/recall); <b>hybrid address matching</b> "
        "for Roman Urdu (Jaro-Winkler/Levenshtein + multilingual sentence embeddings in <b>pgvector with HNSW</b>, plus exact "
        "house/street/area checks); phone validation with <b>libphonenumber</b>; merged into one low/medium/high score with "
        "<b>SHAP</b> reason codes and stored delivery outcomes for retraining.",
        "Pilot results: 18% fewer returns for one brand in 30 days and 16% sales growth for another; "
        "5+ e-commerce brands on the network.",
    ]),
    ("NUST Chip Design Centre", "Jun. 2026 – Aug. 2026", "Digital Verification Intern", "Islamabad, Pakistan", [
        "Developed <b>SystemVerilog/UVM</b> testbenches to verify digital designs in <b>Cadence Xcelium</b>.",
        "Performed functional verification, debugging and coverage analysis using industry-standard methodology.",
    ]),
    ("Freelance", "2026 – Present", "AI Automation Engineer", "Remote", [
        "Designed and deployed a 24/7 <b>LLM booking agent</b> for an international salon in Belgium; its calendar went "
        "from empty to fully booked, with bookings filling within 2 days of launch.",
        "Built on <b>n8n</b> with LLM <b>tool-calling</b>, live calendar availability checks, in-chat payment-proof uploads "
        "and automatic booking records via Google Workspace APIs.",
    ]),
]

PROJECTS = [
    ("Multimodal Road Scene Reporter, Camera + LiDAR Safety Agent",
     "Python, YOLOv8, LiDAR, Gemini, Argoverse 2", [
        "<b>YOLOv8</b> (camera) and <b>LiDAR</b> write one event log; a <b>Gemini function-calling</b> agent queries it "
        "through facts-only tools to decide a pedestrian/cyclist alert, scored against human 3D labels (dev/test split).",
        "Matched LiDAR to camera boxes with <b>depth clustering and camera gating</b>; on held-out test drives LiDAR cut "
        "median position error from 1.69 m to <b>0.14 m</b> and missed alert moments by 30% versus vision only.",
    ]),
    ("MultiDx Reimplementation, Multi-Agent LLM Diagnostic Reasoning", "Python, Groq, BM25, RAG, ddgs", [
        "Reimplemented a 2026 ACL Findings paper: five LLM agents (baseline, <b>SOAP</b>-structured, case-retrieval "
        "<b>RAG</b>, reasoning-retrieval RAG, web-assisted) each produce a top-10 differential diagnosis on "
        "<b>MedCaseReasoning</b>.",
        "Built a <b>BM25</b> retriever over 13,092 solved cases (top-5) and a <b>token-set Jaccard</b> retriever over ~68.7K "
        "reasoning fragments (top-8); added a DuckDuckGo evidence agent and <b>Borda rank aggregation</b> to fuse the "
        "ranked lists.",
        "Engineered a shared LLM wrapper with response caching, per-module token logging, a robust diagnosis parser and "
        "resumable runs under API rate limits; built a leakage-checked 50-case evaluation set (fixed seed, zero PMCID overlap).",
    ]),
    ("LLM Robot Agent, Natural-Language Control of ROS 2", "ROS 2, rosbridge, n8n, Gemini 2.5 Flash, Python", [
        "Built a closed-loop <b>perceive-decide-act</b> agent that turns goals such as “draw a square” into TurtleSim motion "
        "via LLM <b>tool-calling</b>, reading pose, issuing moves and re-reading pose to verify each step.",
        "Wrote a Python <b>HTTP-to-WebSocket relay</b> (<code>/pose, /move, /reset</code>) bridging n8n to ROS 2 topics "
        "through rosbridge, a <b>safety validator</b> that rejects unsafe commands, and a Cloudflare Tunnel to expose the "
        "local stack.",
    ]),
    ("Echo, Self-Learning AI Support Agent", "n8n, Gemini, RAG, Supabase pgvector, WhatsApp API", [
        "Built a <b>RAG</b> support agent that answers only from a business’s own documents and escalates uncertain "
        "questions to the owner on WhatsApp instead of guessing; owner replies are embedded into the vector store "
        "automatically, so the agent learns from every answered question.",
    ]),
    ("Ledger, AI Invoice Auditor", "n8n, Gemini Document AI, Supabase, Node.js", [
        "Extracts supplier invoice PDFs with Document AI and holds duplicates, overcharges, wrong totals and changed bank "
        "details before payment; flagged PKR 101K in the demo inbox. One <b>deterministic rules engine</b> with 11 automated "
        "tests is shared by the n8n workflow and web demo, so every verdict is explainable.",
    ]),
    ("Nova, AI Receptionist", "n8n, AI Agent, Google Sheets", [
        "Open-source template that answers FAQs from a Google Sheet, qualifies booking requests and logs every lead.",
    ]),
    ("Hardware: Voice-Controlled Home Automation and PWM Buck Converter", None, [
        "<b>Arduino Mega</b> + HC-05 Bluetooth (Embedded C): voice control of lights, a fan and a servo door lock via relay "
        "modules. <b>555-timer PWM buck converter</b> (IRFZ44N MOSFET, Schottky diode, LC filter): 9–25 V in, 1–24 V out "
        "at 1.5 A max, 62.7% efficiency.",
    ]),
]

SKILLS = [
    ("Languages", "Python, C/C++, Embedded C, SystemVerilog, JavaScript, TypeScript, SQL, HTML/CSS"),
    ("ML, Vision &amp; Retrieval", "LLM agents, tool-calling, RAG, BM25, sentence embeddings, pgvector (HNSW), gradient-boosted "
     "trees, Jaro-Winkler/Levenshtein, Jaccard similarity, Borda rank aggregation, SHAP, PR-AUC/Hit@k evaluation, YOLOv8, camera-LiDAR fusion"),
    ("AI &amp; Robotics", "n8n, Gemini/OpenAI/Groq APIs, prompt engineering, ROS 2, rosbridge, REST/WebSocket, "
     "Cloudflare Tunnel"),
    ("Web &amp; Cloud", "Node.js, Remix, React, Shopify Functions, Polaris, Supabase (PostgreSQL), Prisma, Vercel, Git/GitHub"),
    ("Hardware &amp; EDA", "UVM, Cadence Xcelium, Proteus, Arduino, AutoCAD, 3D Printing"),
]

# ---- layout ---------------------------------------------------------------
base = ParagraphStyle("base", fontName="Times-Roman", fontSize=SIZE, leading=LEAD)
name_st = ParagraphStyle("name", base, fontName="Times-Bold", fontSize=19, leading=23, alignment=TA_CENTER)
center = ParagraphStyle("center", base, alignment=TA_CENTER)
summary_st = ParagraphStyle("summary", center, fontName="Times-Italic")
section_st = ParagraphStyle("section", base, fontName="Times-Bold", fontSize=10.5, leading=12, spaceBefore=2)
bullet_st = ParagraphStyle("bullet", base, leftIndent=11, bulletIndent=2, bulletFontName="Helvetica", bulletFontSize=10)
right_st = ParagraphStyle("right", base, alignment=2)


def mark(s: str) -> str:
    return s.replace("<code>", '<font face="Courier" size="8">').replace("</code>", "</font>")


def contact_line(items):
    return " | ".join(f'<a href="{u}" color="{LINK}">{t}</a>' if u else t for t, u in items)


def two_col(left, right):
    t = Table([[Paragraph(left, base), Paragraph(right, right_st)]], colWidths=[380, 152])
    t.setStyle(TableStyle([("LEFTPADDING", (0, 0), (-1, -1), 0), ("RIGHTPADDING", (0, 0), (-1, -1), 0),
                           ("TOPPADDING", (0, 0), (-1, -1), 0), ("BOTTOMPADDING", (0, 0), (-1, -1), 0)]))
    return t


def section(title):
    return [Paragraph(title, section_st), HRFlowable(width="100%", thickness=0.6, color=HexColor("#000000"),
                                                     spaceBefore=0.5, spaceAfter=2.5)]


def bullets(items):
    return [Paragraph(mark(b), bullet_st, bulletText="•") for b in items]


def entries(rows):
    out = []
    for title, right1, sub, right2, items in rows:
        out += [two_col(f"<b>{title}</b>", right1), two_col(f"<i>{sub}</i>", f"<i>{right2}</i>")]
        out += bullets(items) + [Spacer(0, 2)]
    return out


story = [Paragraph(NAME, name_st), Spacer(0, 2)]
story += [Paragraph(contact_line(line), center) for line in CONTACT]
story += [Spacer(0, 1), Paragraph(SUMMARY, summary_st)]
story += section("EDUCATION") + entries(EDUCATION)
story += section("EXPERIENCE") + entries(EXPERIENCE)
story += section("PROJECTS")
for title, stack, items in PROJECTS:
    head = f"<b>{title}</b>" + (f' <font size="8.3">| {stack}</font>' if stack else "")
    story += [Paragraph(head, base)] + bullets(items) + [Spacer(0, 2)]
story += section("TECHNICAL SKILLS")
story += [Paragraph(f"<b>{k}:</b> {v}", base) for k, v in SKILLS]

W, H = letter
doc = BaseDocTemplate(str(OUT), pagesize=letter, title="Laveeza Fatima - CV", author="Laveeza Fatima")
doc.addPageTemplates([PageTemplate(frames=[Frame(40, 22, W - 80, H - 22 - 24, leftPadding=0, rightPadding=0,
                                                 topPadding=0, bottomPadding=0)])])
doc.build(story)
print(f"wrote {OUT}")
