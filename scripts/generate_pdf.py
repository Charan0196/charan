#!/usr/bin/env python3
"""Generate a Manufacturing Shift Production Log PDF for BiztelAI demo."""

import sys, os
from fpdf import FPDF
from fpdf.enums import XPos, YPos

OUTPUT_PATH = os.path.join(os.path.dirname(os.path.dirname(os.path.abspath(__file__))),
                           'public', 'BiztelAI_Sample_Manufacturing_Log.pdf')

def draw_field(pdf, x, y, w, h, label, value, font_size=12):
    """Draw a labeled field box with border."""
    pdf.set_draw_color(180, 185, 200)
    pdf.rect(x, y, w, h)

    pdf.set_xy(x + 2, y + 2)
    pdf.set_font('Helvetica', '', 6.5)
    pdf.set_text_color(110, 115, 130)
    pdf.cell(w - 4, 4, label.upper(), new_x=XPos.LEFT, new_y=YPos.TOP)

    pdf.set_xy(x + 2, y + 8)
    pdf.set_font('Helvetica', 'B', font_size)
    pdf.set_text_color(15, 20, 35)
    pdf.cell(w - 4, 8, str(value), new_x=XPos.LEFT, new_y=YPos.TOP)


def section_header(pdf, x, y, w, title):
    pdf.set_fill_color(28, 40, 85)
    pdf.set_draw_color(28, 40, 85)
    pdf.rect(x, y, w, 7, style='F')
    pdf.set_xy(x + 3, y + 1.2)
    pdf.set_font('Helvetica', 'B', 7.5)
    pdf.set_text_color(185, 205, 255)
    pdf.cell(w, 5, '  ' + title, new_x=XPos.LEFT, new_y=YPos.TOP)
    return y + 7


pdf = FPDF(orientation='P', unit='mm', format='A4')
pdf.add_page()
pdf.set_auto_page_break(auto=True, margin=20)

M  = 15          # left margin
PW = 180         # page content width
FH = 18          # standard field height

# ── Dark Header ──────────────────────────────────────────────────
pdf.set_fill_color(10, 18, 45)
pdf.rect(M, 10, PW, 24, style='F')

pdf.set_xy(M, 13)
pdf.set_font('Helvetica', 'B', 14)
pdf.set_text_color(255, 255, 255)
pdf.cell(PW, 8, 'BiztelAI Technologies Pvt. Ltd.', align='C',
         new_x=XPos.LEFT, new_y=YPos.TOP)

pdf.set_xy(M, 21)
pdf.set_font('Helvetica', '', 8)
pdf.set_text_color(160, 185, 230)
pdf.cell(PW, 6, 'MANUFACTURING SHIFT PRODUCTION LOG', align='C',
         new_x=XPos.LEFT, new_y=YPos.TOP)

# Sub-strip
pdf.set_fill_color(22, 35, 78)
pdf.rect(M, 34, PW, 7, style='F')
pdf.set_xy(M + 2, 35.5)
pdf.set_font('Helvetica', '', 6.5)
pdf.set_text_color(150, 175, 225)
pdf.cell(PW / 2, 4, 'Form No: MFG-SPL-2026  |  Rev: 03  |  Plant: Unit-2, Pune',
         new_x=XPos.LEFT, new_y=YPos.TOP)
pdf.set_xy(M + PW / 2, 35.5)
pdf.cell(PW / 2, 4, 'Dept: Assembly Line 3  |  ISO 9001:2015',
         align='R', new_x=XPos.LEFT, new_y=YPos.TOP)

Y = 45

# ── Section: Shift Information ───────────────────────────────────
Y = section_header(pdf, M, Y, PW, 'SHIFT INFORMATION')

draw_field(pdf, M,          Y, PW/2,   FH, 'Date',            '05 / 06 / 2026', font_size=13)
draw_field(pdf, M+PW/2,     Y, PW/2,   FH, 'Shift',           'B  (Evening)',    font_size=13)
Y += FH
draw_field(pdf, M,          Y, PW/2,   FH, 'Employee Number', 'EMP-1024',        font_size=12)
draw_field(pdf, M+PW/2,     Y, PW/2,   FH, 'Supervisor Name', 'R. Kumar',        font_size=12)
Y += FH + 4

# ── Section: Machine & Operation ─────────────────────────────────
Y = section_header(pdf, M, Y, PW, 'MACHINE & OPERATION DETAILS')

C3 = PW / 3
draw_field(pdf, M,      Y, C3, FH, 'Machine Number',    'MCH-003',         font_size=12)
draw_field(pdf, M+C3,   Y, C3, FH, 'Operation Code',    'OP-221',          font_size=12)
draw_field(pdf, M+C3*2, Y, C3, FH, 'Work Order Number', 'WO-78451',        font_size=12)
Y += FH
draw_field(pdf, M,      Y, C3, FH, 'Department',        'Assembly Line 3', font_size=11)
draw_field(pdf, M+C3,   Y, C3, FH, 'Product Code',      'PRD-4471-A',      font_size=11)
draw_field(pdf, M+C3*2, Y, C3, FH, 'Batch Number',      'BAT-2026-0605',   font_size=11)
Y += FH + 4

# ── Section: Production Output ───────────────────────────────────
Y = section_header(pdf, M, Y, PW, 'PRODUCTION OUTPUT')

draw_field(pdf, M,          Y, PW/2, 24, 'Quantity Produced (units)', '520',   font_size=20)
draw_field(pdf, M+PW/2,     Y, PW/4, 24, 'Time Taken (HH:MM)',        '07:30', font_size=16)
draw_field(pdf, M+PW*3/4,   Y, PW/4, 24, 'Target Quantity',           '500',   font_size=16)
Y += 24

C4 = PW / 4
draw_field(pdf, M,       Y, C4, FH, 'Rejection Count', '03',    font_size=12)
draw_field(pdf, M+C4,    Y, C4, FH, 'Scrap (kg)',      '0.8',   font_size=12)
draw_field(pdf, M+C4*2,  Y, C4, FH, 'Efficiency %',   '104.0%',font_size=12)
draw_field(pdf, M+C4*3,  Y, C4, FH, 'Downtime (min)', '12',     font_size=12)
Y += FH + 4

# ── Section: Remarks ─────────────────────────────────────────────
Y = section_header(pdf, M, Y, PW, 'REMARKS / OBSERVATIONS')

RH = 30
pdf.set_draw_color(180, 185, 200)
pdf.rect(M, Y, PW, RH)
pdf.set_xy(M + 3, Y + 3)
pdf.set_font('Helvetica', '', 9)
pdf.set_text_color(20, 25, 40)
pdf.multi_cell(PW - 6, 5.5,
    'Minor vibration observed during startup. Machine checked by maintenance at 08:15 hrs. '
    'Resolved by tightening spindle mount. No further issues recorded during rest of shift. '
    'All safety checks completed. Next scheduled PM: 10/06/2026.')
Y += RH + 4

# ── Section: Quality Check ───────────────────────────────────────
Y = section_header(pdf, M, Y, PW, 'QUALITY CHECK SUMMARY')

checks = [('First Article Insp.','PASS'), ('In-Process Check','PASS'),
          ('Final QC Inspection','PASS'), ('Dimensional Check','PASS')]
CW = PW / 4
for i, (lbl, val) in enumerate(checks):
    cx = M + i * CW
    pdf.set_draw_color(180, 185, 200)
    pdf.rect(cx, Y, CW, 16)
    pdf.set_xy(cx + 2, Y + 2)
    pdf.set_font('Helvetica', '', 6.5)
    pdf.set_text_color(110, 115, 130)
    pdf.cell(CW - 4, 4, lbl, new_x=XPos.LEFT, new_y=YPos.TOP)
    pdf.set_xy(cx + 2, Y + 8)
    pdf.set_font('Helvetica', 'B', 9)
    pdf.set_text_color(5, 140, 85)
    pdf.cell(CW - 4, 5, '[OK] ' + val, new_x=XPos.LEFT, new_y=YPos.TOP)
Y += 16 + 5

# ── Signature Block ──────────────────────────────────────────────
SH = 30
SW = PW / 3
sig_blocks = [
    ('Operator Signature', 'EMP-1024'),
    ('Supervisor Verification', 'R. Kumar'),
    ('QA Manager Approval', ''),
]
for i, (lbl, name) in enumerate(sig_blocks):
    sx = M + i * SW
    pdf.set_draw_color(160, 170, 190)
    pdf.rect(sx, Y, SW, SH)
    pdf.set_xy(sx + 2, Y + 2)
    pdf.set_font('Helvetica', 'B', 6.5)
    pdf.set_text_color(90, 100, 120)
    pdf.cell(SW - 4, 4, lbl.upper(), new_x=XPos.LEFT, new_y=YPos.TOP)
    # signature line
    pdf.set_draw_color(60, 70, 100)
    pdf.line(sx + 4, Y + 21, sx + SW - 4, Y + 21)
    if name:
        pdf.set_xy(sx + 4, Y + 11)
        pdf.set_font('Helvetica', 'I', 10)
        pdf.set_text_color(25, 30, 50)
        pdf.cell(SW - 8, 6, name, new_x=XPos.LEFT, new_y=YPos.TOP)
    pdf.set_xy(sx + 4, Y + 23)
    pdf.set_font('Helvetica', '', 6.5)
    pdf.set_text_color(130, 135, 150)
    pdf.cell(SW - 8, 4, 'Date: 05 / 06 / 2026', new_x=XPos.LEFT, new_y=YPos.TOP)
Y += SH + 4

# ── Office Use ───────────────────────────────────────────────────
pdf.set_fill_color(245, 246, 252)
pdf.set_draw_color(200, 205, 220)
pdf.rect(M, Y, PW, 13, style='FD')
pdf.set_xy(M + 3, Y + 2)
pdf.set_font('Helvetica', 'B', 6.5)
pdf.set_text_color(100, 110, 130)
pdf.cell(40, 4, 'FOR OFFICE USE ONLY:', new_x=XPos.LEFT, new_y=YPos.TOP)
pdf.set_xy(M + 3, Y + 7)
pdf.set_font('Helvetica', '', 6.5)
pdf.cell(PW - 6, 4,
    'Record No: ________________    ERP Entry: ________________    Filed by: ________________    Date: ________')

# ── Footer (per page) ────────────────────────────────────────────
pdf.set_y(-18)
pdf.set_draw_color(180, 185, 200)
pdf.line(M, pdf.get_y(), M + PW, pdf.get_y())
pdf.set_xy(M, pdf.get_y() + 2)
pdf.set_font('Helvetica', '', 6.5)
pdf.set_text_color(140, 145, 160)
pdf.cell(PW / 2, 4,
    'Doc Ref: MFG-SPL-2026-WO78451-ShiftB  |  05-Jun-2026  |  CONFIDENTIAL',
    new_x=XPos.LEFT, new_y=YPos.TOP)
pdf.set_xy(M + PW / 2, pdf.get_y())
pdf.cell(PW / 2, 4,
    'BiztelAI Technologies  |  Pune Plant  |  ISO 9001:2015',
    align='R', new_x=XPos.LEFT, new_y=YPos.TOP)

os.makedirs(os.path.dirname(OUTPUT_PATH), exist_ok=True)
pdf.output(OUTPUT_PATH)
print(f"PDF created: {OUTPUT_PATH}")
