// Generate manufacturing shift production log as PDF
// Uses Node.js built-in capabilities to write raw PDF
const fs = require('fs');
const path = require('path');

// We'll generate a proper looking PDF using raw PDF syntax
// This is a simplified but valid PDF

const outputPath = path.join(__dirname, 'public', 'BiztelAI_Sample_Manufacturing_Log.pdf');

// PDF content as valid PDF 1.4 format
const pdf = `%PDF-1.4
1 0 obj
<< /Type /Catalog /Pages 2 0 R >>
endobj

2 0 obj
<< /Type /Pages /Kids [3 0 R] /Count 1 >>
endobj

3 0 obj
<< /Type /Page /Parent 2 0 R /MediaBox [0 0 612 792]
   /Contents 4 0 R /Resources << /Font << /F1 5 0 R /F2 6 0 R >> >> >>
endobj

5 0 obj
<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica >>
endobj

6 0 obj
<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica-Bold >>
endobj

4 0 obj
<< /Length 3200 >>
stream
BT
% ── Header ──
/F2 16 Tf
180 750 Td
(BiztelAI Technologies Pvt. Ltd.) Tj
ET

BT
/F1 11 Tf
170 732 Td
(MANUFACTURING SHIFT PRODUCTION LOG) Tj
ET

BT
/F1 8 Tf
195 718 Td
(Form No: MFG-SPL-2026  |  Rev: 03  |  Plant: Unit-2, Pune) Tj
ET

% Header box
0.1 w
50 710 512 2 re S
50 762 512 0.5 re S
50 708 512 58 re S

% ── Section: Shift Information ──
0 g
50 696 512 16 re f
1 g

BT
/F2 8 Tf
55 700 Td
(SHIFT INFORMATION) Tj
ET

0 g

BT
/F1 7 Tf
55 686 Td
(DATE) Tj
ET
BT
/F2 11 Tf
55 673 Td
(05/06/2026) Tj
ET

BT
/F1 7 Tf
200 686 Td
(SHIFT) Tj
ET
BT
/F2 11 Tf
200 673 Td
(B) Tj
ET

BT
/F1 7 Tf
55 658 Td
(EMPLOYEE NUMBER) Tj
ET
BT
/F2 11 Tf
55 645 Td
(EMP-1024) Tj
ET

BT
/F1 7 Tf
200 658 Td
(SUPERVISOR NAME) Tj
ET
BT
/F2 11 Tf
200 645 Td
(R. Kumar) Tj
ET

50 660 512 0.5 re S
50 640 512 0.5 re S
50 636 512 68 re S

% ── Section: Machine & Operation Details ──
0 g
50 624 512 16 re f
1 g

BT
/F2 8 Tf
55 628 Td
(MACHINE AND OPERATION DETAILS) Tj
ET

0 g

BT
/F1 7 Tf
55 614 Td
(MACHINE NUMBER) Tj
ET
BT
/F2 11 Tf
55 601 Td
(MCH-003) Tj
ET

BT
/F1 7 Tf
200 614 Td
(OPERATION CODE) Tj
ET
BT
/F2 11 Tf
200 601 Td
(OP-221) Tj
ET

BT
/F1 7 Tf
55 586 Td
(WORK ORDER NUMBER) Tj
ET
BT
/F2 11 Tf
55 573 Td
(WO-78451) Tj
ET

BT
/F1 7 Tf
200 586 Td
(DEPARTMENT / LINE) Tj
ET
BT
/F2 11 Tf
200 573 Td
(Assembly Line 3) Tj
ET

50 590 512 0.5 re S
50 568 512 0.5 re S
50 564 512 68 re S

% ── Section: Production Output ──
0 g
50 552 512 16 re f
1 g

BT
/F2 8 Tf
55 556 Td
(PRODUCTION OUTPUT) Tj
ET

0 g

BT
/F1 7 Tf
55 542 Td
(QUANTITY PRODUCED (UNITS)) Tj
ET
BT
/F2 14 Tf
55 527 Td
(520) Tj
ET

BT
/F1 7 Tf
200 542 Td
(TIME TAKEN (HH:MM)) Tj
ET
BT
/F2 14 Tf
200 527 Td
(07:30) Tj
ET

BT
/F1 7 Tf
380 542 Td
(TARGET QUANTITY) Tj
ET
BT
/F2 14 Tf
380 527 Td
(500) Tj
ET

50 545 512 0.5 re S
50 520 512 0.5 re S

BT
/F1 7 Tf
55 508 Td
(REJECTION / SCRAP COUNT) Tj
ET
BT
/F2 11 Tf
55 496 Td
(03) Tj
ET

BT
/F1 7 Tf
200 508 Td
(EFFICIENCY %) Tj
ET
BT
/F2 11 Tf
200 496 Td
(104.0%) Tj
ET

50 500 512 0.5 re S
50 478 512 0.5 re S

% ── Remarks ──
BT
/F1 7 Tf
55 466 Td
(REMARKS / OBSERVATIONS) Tj
ET
BT
/F1 10 Tf
55 452 Td
(Minor vibration observed during startup. Machine checked by maintenance at) Tj
ET
BT
/F1 10 Tf
55 439 Td
(08:15 hrs. Resolved by tightening spindle mount. No further issues during) Tj
ET
BT
/F1 10 Tf
55 426 Td
(rest of shift. All safety checks completed.) Tj
ET

50 470 512 0.5 re S
50 415 512 63 re S

% ── Signature Block ──
50 395 512 0.5 re S

BT
/F1 7 Tf
55 402 Td
(OPERATOR SIGNATURE) Tj
ET

BT
/F1 7 Tf
300 402 Td
(SUPERVISOR VERIFICATION) Tj
ET

50 370 250 0.5 re S
300 370 262 0.5 re S

BT
/F1 9 Tf
55 362 Td
(EMP-1024) Tj
ET

BT
/F1 9 Tf
300 362 Td
(R. Kumar  |  Supervisor, Unit-2) Tj
ET

BT
/F2 8 Tf
55 385 Td
(____________________________) Tj
ET

BT
/F2 8 Tf
300 385 Td
(R. Kumar) Tj
ET

% ── Footer ──
50 340 512 0.5 re S

BT
/F1 7 Tf
55 328 Td
(Document Ref: MFG-SPL-2026-WO78451-ShiftB  |  Date: 05-Jun-2026  |  Confidential - Internal Use Only) Tj
ET

BT
/F1 7 Tf
55 316 Td
(BiztelAI Technologies Pvt. Ltd.  |  Pune Manufacturing Plant  |  ISO 9001:2015 Certified) Tj
ET

endstream
endobj

xref
0 7
0000000000 65535 f 
0000000009 00000 n 
0000000058 00000 n 
0000000115 00000 n 
0000000296 00000 n 
0000000266 00000 n 
0000000331 00000 n 

trailer
<< /Size 7 /Root 1 0 R >>
startxref
3550
%%EOF
`;

fs.writeFileSync(outputPath, pdf);
console.log('PDF created at:', outputPath);
