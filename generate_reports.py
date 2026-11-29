# generate_reports.py
import os
from reportlab.lib.pagesizes import letter
from reportlab.lib import colors
from reportlab.lib.styles import getSampleStyleSheet, ParagraphStyle
from reportlab.platypus import SimpleDocTemplate, Paragraph, Spacer, Table, TableStyle, HRFlowable, KeepTogether

BASE_DIR = r"C:\Users\Sahil\Music\Office\SB"
PDF_MISMATCH = os.path.join(BASE_DIR, "SB_Website_vs_Admin_Mismatch_Report.pdf")
PDF_BACKEND = os.path.join(BASE_DIR, "SB_Backend_Architecture_and_Requirements.pdf")

styles = getSampleStyleSheet()

# Custom styles
primary_color = colors.HexColor("#6366f1")
dark_bg = colors.HexColor("#0f172a")
text_dark = colors.HexColor("#1e293b")
accent_purple = colors.HexColor("#8b5cf6")
border_color = colors.HexColor("#cbd5e1")

title_style = ParagraphStyle(
    'DocTitle',
    parent=styles['Heading1'],
    fontSize=22,
    leading=26,
    textColor=colors.HexColor("#1e1b4b"),
    spaceAfter=8,
    fontName="Helvetica-Bold"
)

subtitle_style = ParagraphStyle(
    'DocSubTitle',
    parent=styles['Normal'],
    fontSize=11,
    leading=15,
    textColor=colors.HexColor("#475569"),
    spaceAfter=15,
    fontName="Helvetica"
)

heading2_style = ParagraphStyle(
    'DocH2',
    parent=styles['Heading2'],
    fontSize=14,
    leading=18,
    textColor=colors.HexColor("#4338ca"),
    spaceBefore=14,
    spaceAfter=6,
    fontName="Helvetica-Bold"
)

body_style = ParagraphStyle(
    'DocBody',
    parent=styles['Normal'],
    fontSize=9.5,
    leading=14,
    textColor=text_dark,
    spaceAfter=6,
    fontName="Helvetica"
)

body_bold = ParagraphStyle(
    'DocBodyBold',
    parent=body_style,
    fontName="Helvetica-Bold"
)

table_header_style = ParagraphStyle(
    'TableHeader',
    parent=styles['Normal'],
    fontSize=9,
    leading=12,
    textColor=colors.white,
    fontName="Helvetica-Bold",
    alignment=1
)

table_cell_style = ParagraphStyle(
    'TableCell',
    parent=styles['Normal'],
    fontSize=8.5,
    leading=11.5,
    textColor=text_dark,
    fontName="Helvetica"
)

table_cell_bold = ParagraphStyle(
    'TableCellBold',
    parent=table_cell_style,
    fontName="Helvetica-Bold",
    textColor=colors.HexColor("#4338ca")
)

def create_mismatch_pdf():
    doc = SimpleDocTemplate(
        PDF_MISMATCH,
        pagesize=letter,
        leftMargin=36,
        rightMargin=36,
        topMargin=36,
        bottomMargin=36
    )
    elements = []

    # Header
    elements.append(Paragraph("SB Store — Website vs Admin Mismatch & Synchronization Audit", title_style))
    elements.append(Paragraph("Comprehensive gap analysis between customer storefront (SB-Website) and management console (SB-Admin) prior to backend integration.", subtitle_style))
    elements.append(HRFlowable(width="100%", thickness=1.5, color=accent_purple, spaceAfter=14))

    # Executive Summary
    elements.append(Paragraph("1. Executive Summary", heading2_style))
    summary_text = (
        "Both <b>SB-Website</b> (Port 5174) and <b>SB-Admin</b> (Port 5173) have complete, polished frontend user interfaces. "
        "However, because both applications were initially developed with separate mock datasets in localStorage/state, "
        "several critical schema disparities, missing fields, and lifecycle inconsistencies must be addressed so that real "
        "customer actions seamlessly reflect on the admin dashboard and vice versa."
    )
    elements.append(Paragraph(summary_text, body_style))
    elements.append(Spacer(1, 10))

    # Detailed Mismatch Table
    elements.append(Paragraph("2. Module-by-Module Discrepancy Breakdown", heading2_style))
    
    table_data = [
        [
            Paragraph("Module / Feature", table_header_style),
            Paragraph("SB-Website (Customer)", table_header_style),
            Paragraph("SB-Admin (Merchant)", table_header_style),
            Paragraph("Gap & Action Needed for Live Backend", table_header_style)
        ],
        [
            Paragraph("<b>Products & Catalog</b>", table_cell_bold),
            Paragraph("20 products with fields:<br/>• originalPrice & discount %<br/>• highlights & specifications<br/>• multiple variant options (Size, Color)<br/>• multiple image gallery", table_cell_style),
            Paragraph("8 products with fields:<br/>• price & sellPrice<br/>• SKU code & stock count<br/>• single category string<br/>• single emoji/image thumbnail", table_cell_style),
            Paragraph("<b>Schema Unification</b>:<br/>Admin product create/edit form must support originalPrice, highlights array, variants array, and multi-image uploads so storefront displays full details.", table_cell_style)
        ],
        [
            Paragraph("<b>Categories & Sub-Categories</b>", table_cell_bold),
            Paragraph("Hierarchy in storeData.js:<br/>• Electric (4 sub-categories)<br/>• Shoes (3 sub-categories)<br/>• Apparel (3 sub-categories)<br/>• Accessories (3 sub-categories)", table_cell_style),
            Paragraph("Categories table with sub-categories tags, add/edit form, and category overview grid.", table_cell_style),
            Paragraph("<b>Dynamic Tree Sync</b>:<br/>Storefront must fetch dynamic categories from API instead of hardcoded storeData.js so admin additions appear immediately on Navbar & filters.", table_cell_style)
        ],
        [
            Paragraph("<b>Orders & Delivery Tracking</b>", table_cell_bold),
            Paragraph("Places order at checkout:<br/>• orderNumber (e.g. SB-ORD-9821)<br/>• Selected address & phone<br/>• Payment mode (UPI, Card, COD)<br/>• Step tracking (1-4)", table_cell_style),
            Paragraph("Order management table:<br/>• Payment status (Paid/COD)<br/>• Payment mode (UPI, PhonePe, Card)<br/>• Courier assignment (BlueDart, Delhivery)<br/>• Tracking number & date", table_cell_style),
            Paragraph("<b>Lifecycle Synchronization</b>:<br/>Customer order must instantly increment Admin 'Orders' badge (count=3). When Admin sets Tracking # and Courier, Customer tracking page updates live.", table_cell_style)
        ],
        [
            Paragraph("<b>Customer Queries & Helpdesk</b>", table_cell_bold),
            Paragraph("Contact form (/contact):<br/>• Query subject, order ID, phone<br/>• Full user message history<br/>• Follow-up message thread", table_cell_style),
            Paragraph("Queries portal (/queries):<br/>• Ticket status (new, in_progress, resolved)<br/>• Admin response composer<br/>• Customer contact lookup", table_cell_style),
            Paragraph("<b>Bi-Directional Messaging</b>:<br/>Customer query creation must alert Admin with badge count. Admin reply must immediately appear in Customer's thread.", table_cell_style)
        ],
        [
            Paragraph("<b>Coupons & Promotions</b>", table_cell_bold),
            Paragraph("Hardcoded coupon validation:<br/>• CYBER25 (25% off)<br/>• FESTIVE15 (15% off)<br/>• FREESHIP (Free delivery)", table_cell_style),
            Paragraph("Full Discount Engine (/discounts):<br/>• Create coupon code<br/>• Percent vs Fixed amount<br/>• Expiry date & min cart value<br/>• Usage limit per user", table_cell_style),
            Paragraph("<b>Central Validation API</b>:<br/>Checkout must call backend endpoint /api/coupons/validate with cart total instead of client-side array lookup.", table_cell_style)
        ],
        [
            Paragraph("<b>CMS & Legal Pages</b>", table_cell_bold),
            Paragraph("Unified TermsPage (/terms, /privacy, /about) with interactive tabs and company disclosures.", table_cell_style),
            Paragraph("ContentCMSPage (/content) with editor for Terms, Privacy Policy, and About Us.", table_cell_style),
            Paragraph("<b>Live Content Binding</b>:<br/>Website legal pages must fetch current HTML/Markdown from CMS API instead of static component text.", table_cell_style)
        ],
        [
            Paragraph("<b>Authentication & Roles</b>", table_cell_bold),
            Paragraph("Mobile OTP login simulation (stores mock customer session in localStorage).", table_cell_style),
            Paragraph("Email/password login with role checking (Super Admin session in localStorage).", table_cell_style),
            Paragraph("<b>Security & Token Architecture</b>:<br/>Replace mock sessions with JWT tokens and bcrypt password hashing. Admin routes guarded by verifyAdmin middleware.", table_cell_style)
        ]
    ]

    col_widths = [100, 140, 140, 160]
    t = Table(table_data, colWidths=col_widths, repeatRows=1)
    t.setStyle(TableStyle([
        ('BACKGROUND', (0, 0), (-1, 0), colors.HexColor("#312e81")),
        ('ALIGN', (0, 0), (-1, -1), 'LEFT'),
        ('VALIGN', (0, 0), (-1, -1), 'TOP'),
        ('TEXTCOLOR', (0, 0), (-1, 0), colors.white),
        ('GRID', (0, 0), (-1, -1), 0.5, border_color),
        ('ROWBACKGROUNDS', (0, 1), (-1, -1), [colors.HexColor("#f8fafc"), colors.white]),
        ('TOPPADDING', (0, 0), (-1, -1), 5),
        ('BOTTOMPADDING', (0, 0), (-1, -1), 5),
        ('LEFTPADDING', (0, 0), (-1, -1), 6),
        ('RIGHTPADDING', (0, 0), (-1, -1), 6),
    ]))
    elements.append(t)
    elements.append(Spacer(1, 14))

    # Implementation Strategy
    elements.append(Paragraph("3. Immediate Action Plan", heading2_style))
    plan_text = (
        "1. <b>Standardize Product Schema</b>: Enhance Admin product form with multi-image URLs, bulleted highlights, and size/color variants.<br/>"
        "2. <b>Dynamic Storefront Fetching</b>: Convert Website storeData.js consumers to standard React Query / context API hooks hitting backend endpoints.<br/>"
        "3. <b>Shared Enum Definitions</b>: Unify order statuses (Placed, Packed, Shipped, Out of Delivery, Delivered, Cancelled) across both repositories."
    )
    elements.append(Paragraph(plan_text, body_style))

    doc.build(elements)
    print("Mismatch PDF created successfully at:", PDF_MISMATCH)

def create_backend_req_pdf():
    doc = SimpleDocTemplate(
        PDF_BACKEND,
        pagesize=letter,
        leftMargin=36,
        rightMargin=36,
        topMargin=36,
        bottomMargin=36
    )
    elements = []

    # Header
    elements.append(Paragraph("SB Store — Backend Architecture & External Requirements Specification", title_style))
    elements.append(Paragraph("Blueprint for centralizing SB-Website and SB-Admin on a production-ready Node.js REST API with live shared database.", subtitle_style))
    elements.append(HRFlowable(width="100%", thickness=1.5, color=colors.HexColor("#10b981"), spaceAfter=14))

    # Section 1: Architecture Overview
    elements.append(Paragraph("1. System Architecture Overview", heading2_style))
    arch_text = (
        "The proposed backend will be structured as an enterprise-grade <b>Node.js + Express REST API</b> (`SB-Backend`). "
        "It acts as the single source of truth for both client applications: the customer-facing <b>SB-Website</b> and the management <b>SB-Admin</b>. "
        "All database operations, authentication, stock management, transaction verification, and activity logging will be handled through authenticated endpoints."
    )
    elements.append(Paragraph(arch_text, body_style))
    elements.append(Spacer(1, 8))

    # Section 2: External Credentials Checklist
    elements.append(Paragraph("2. External Services & Credentials Required", heading2_style))
    elements.append(Paragraph("The table below details every external dependency needed to take the ecosystem from local mock data to 100% live operations:", body_style))
    elements.append(Spacer(1, 6))

    req_table_data = [
        [
            Paragraph("Service / Component", table_header_style),
            Paragraph("Recommended Provider", table_header_style),
            Paragraph("What Is Needed (Credentials / Config)", table_header_style),
            Paragraph("Fallback / Development Alternative", table_header_style)
        ],
        [
            Paragraph("<b>Database</b>", table_cell_bold),
            Paragraph("MongoDB Atlas (Cloud)<br/>or Local MongoDB", table_cell_style),
            Paragraph("• MongoDB Connection URI string:<br/><code>mongodb+srv://user:pass@cluster.mongodb.net/sb_store</code>", table_cell_style),
            Paragraph("<b>SQLite3 / Local JSON DB</b><br/>Zero setup required, runs completely offline on your PC.", table_cell_style)
        ],
        [
            Paragraph("<b>Image & File Storage</b>", table_cell_bold),
            Paragraph("Cloudinary CDN<br/>or AWS S3", table_cell_style),
            Paragraph("• CLOUDINARY_CLOUD_NAME<br/>• CLOUDINARY_API_KEY<br/>• CLOUDINARY_API_SECRET", table_cell_style),
            Paragraph("<b>Local Server Disk Storage</b><br/>Stores uploaded files in <code>/uploads</code> served via Express static.", table_cell_style)
        ],
        [
            Paragraph("<b>Online Payment Gateway</b>", table_cell_bold),
            Paragraph("Razorpay (India)<br/>UPI / Card / NetBanking", table_cell_style),
            Paragraph("• RAZORPAY_KEY_ID<br/>• RAZORPAY_KEY_SECRET<br/>(Obtained free from Razorpay Dashboard in Test Mode)", table_cell_style),
            Paragraph("<b>COD & Simulated Prepaid</b><br/>Cash on Delivery and mock instant success gateway without any keys.", table_cell_style)
        ],
        [
            Paragraph("<b>SMS OTP & Alerts</b>", table_cell_bold),
            Paragraph("Fast2SMS / Twilio<br/>or Msg91", table_cell_style),
            Paragraph("• SMS_API_KEY<br/>• SENDER_ID (DLT approved in India for commercial launch)", table_cell_style),
            Paragraph("<b>Dev Terminal Logger</b><br/>Prints OTP to server console and auto-fills 1234 on test numbers.", table_cell_style)
        ],
        [
            Paragraph("<b>Transactional Email</b>", table_cell_bold),
            Paragraph("SendGrid / Resend<br/>or Nodemailer (Gmail App Pass)", table_cell_style),
            Paragraph("• SMTP_HOST, SMTP_PORT<br/>• SMTP_USER, SMTP_PASS<br/>(Used for invoice emails & support replies)", table_cell_style),
            Paragraph("<b>Ethereal / Terminal Logger</b><br/>Simulates email delivery with preview links without sending real emails.", table_cell_style)
        ]
    ]

    col_widths2 = [110, 110, 180, 140]
    t2 = Table(req_table_data, colWidths=col_widths2, repeatRows=1)
    t2.setStyle(TableStyle([
        ('BACKGROUND', (0, 0), (-1, 0), colors.HexColor("#065f46")),
        ('ALIGN', (0, 0), (-1, -1), 'LEFT'),
        ('VALIGN', (0, 0), (-1, -1), 'TOP'),
        ('TEXTCOLOR', (0, 0), (-1, 0), colors.white),
        ('GRID', (0, 0), (-1, -1), 0.5, border_color),
        ('ROWBACKGROUNDS', (0, 1), (-1, -1), [colors.HexColor("#f0fdf4"), colors.white]),
        ('TOPPADDING', (0, 0), (-1, -1), 5),
        ('BOTTOMPADDING', (0, 0), (-1, -1), 5),
        ('LEFTPADDING', (0, 0), (-1, -1), 6),
        ('RIGHTPADDING', (0, 0), (-1, -1), 6),
    ]))
    elements.append(t2)
    elements.append(Spacer(1, 14))

    # Section 3: REST API Specifications
    elements.append(Paragraph("3. Core Backend REST API Routes", heading2_style))
    api_text = (
        "• <code>/api/auth</code> — Customer OTP login, Admin login, Token verification, Profile management.<br/>"
        "• <code>/api/products</code> — Storefront product feed, search/filter engine, Admin product CRUD, Stock decrement.<br/>"
        "• <code>/api/categories</code> — Category and sub-category tree retrieval, Admin category & sub-category management.<br/>"
        "• <code>/api/orders</code> — Order placement, status tracking timeline, Admin courier tracking number assignment.<br/>"
        "• <code>/api/queries</code> — Customer support inquiry thread, Admin reply dispatch, ticket resolution.<br/>"
        "• <code>/api/coupons</code> — Cart coupon verification endpoint, Admin discount campaign creation.<br/>"
        "• <code>/api/content</code> — Dynamic CMS for Terms & Conditions, Privacy Policy, and About Us.<br/>"
        "• <code>/api/activity-logs</code> — Automated audit trail of all merchant operations with timestamps and user IDs."
    )
    elements.append(Paragraph(api_text, body_style))
    elements.append(Spacer(1, 10))

    # Section 4: Phase-by-Phase Roadmap
    elements.append(Paragraph("4. Recommended Execution Roadmap", heading2_style))
    roadmap_text = (
        "<b>Phase 1 (Scaffolding & Database)</b>: Initialize SB-Backend with Express, establish DB models (User, Product, Category, Order, Query, Coupon, ActivityLog), and seed standard products.<br/>"
        "<b>Phase 2 (Admin Integration)</b>: Connect SB-Admin to real REST endpoints for Products, Categories, Sub-categories, Orders, and Queries.<br/>"
        "<b>Phase 3 (Storefront Integration)</b>: Connect SB-Website cart, checkout, tracking, and helpdesk to the live API.<br/>"
        "<b>Phase 4 (Live Testing & Hardening)</b>: Test placing an order on Website, witnessing it appear in Admin with live badge, assigning tracking in Admin, and verifying the customer sees live progress."
    )
    elements.append(Paragraph(roadmap_text, body_style))

    doc.build(elements)
    print("Backend Requirements PDF created successfully at:", PDF_BACKEND)

if __name__ == "__main__":
    create_mismatch_pdf()
    create_backend_req_pdf()
