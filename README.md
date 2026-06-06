# WorkflowAI — BiztelAI AI-Powered Workflow Automation System

> AI-native document digitization for manufacturing environments.

[![Deploy with Vercel](https://vercel.com/button)](https://vercel.com/new/clone?repository-url=https%3A%2F%2Fgithub.com%2FCharan0196%2FAI-Powered-Workflow-Automation-System)

## Overview

WorkflowAI transforms handwritten and semi-structured operational documents into structured, reviewable digital records. Built for manufacturing/B2B environments, it combines Google Gemini Vision AI with a clean review workflow and analytics dashboard.

## Features

- **Document Upload** — Drag-and-drop images/PDFs (JPG, PNG, WEBP, TIFF, PDF)
- **AI Extraction** — Google Gemini 1.5 Flash Vision API extracts 10 structured fields with per-field confidence scores
- **Review Workflow** — Side-by-side document viewer with editable, color-coded confidence fields
- **Validation Engine** — 9 business rules (required fields, shift validation, machine code format, quantity range, date sanity, duplicate work orders, low confidence flags)
- **Analytics Dashboard** — Custom SVG charts: document status, AI confidence distribution, daily production trends, shift-wise and machine-wise summaries
- **Records & Search** — Filterable/paginated records table with status badges

## Tech Stack

| Layer | Technology |
|---|---|
| Framework | Next.js 14 (App Router) |
| Language | TypeScript |
| Styling | Vanilla CSS (custom design system) |
| AI/OCR | Google Gemini 1.5 Flash Vision API |
| Storage | JSON file-based (data/records.json) |
| Deployment | Vercel (recommended) |

## Setup Instructions

### 1. Clone & Install

```bash
git clone <your-repo-url>
cd assignment
npm install
```

### 2. Configure Environment

```bash
cp .env.example .env.local
```

Edit `.env.local` and add your Gemini API key:
```
GEMINI_API_KEY=your_gemini_api_key_here
```

> **Get a free Gemini API key**: [Google AI Studio](https://aistudio.google.com/app/apikey)
> 
> Without a key, the app runs in **Demo Mode** with placeholder extraction — all other features (review, validation, dashboard) work normally.

### 3. Run Development Server

```bash
npm run dev
```

Open [http://localhost:3000](http://localhost:3000)

## Usage Flow

1. **Upload** a manufacturing document (image or PDF) on the Upload page
2. **AI extracts** structured fields (date, shift, employee, machine, work order, quantity, etc.)
3. **Review** the extracted data — see confidence scores, fix errors, validate
4. **Approve** the record to include it in analytics
5. **Dashboard** shows real-time operational insights

## API Routes

| Method | Endpoint | Description |
|---|---|---|
| POST | `/api/upload` | Upload document file |
| POST | `/api/extract/[id]` | Trigger AI extraction |
| GET | `/api/records` | List records (with search/filter/pagination) |
| GET/PUT/DELETE | `/api/records/[id]` | Single record CRUD |
| GET | `/api/analytics` | Dashboard aggregations |
| GET | `/api/status` | API key status check |

## Extraction Schema

```json
{
  "date": { "value": "2024-01-15", "confidence": 0.92 },
  "shift": { "value": "A", "confidence": 0.88 },
  "employeeNumber": { "value": "EMP-1234", "confidence": 0.85 },
  "operationCode": { "value": "OPS-042", "confidence": 0.79 },
  "machineNumber": { "value": "MC-201", "confidence": 0.91 },
  "workOrderNumber": { "value": "WO-88234", "confidence": 0.87 },
  "quantityProduced": { "value": 245, "confidence": 0.82 },
  "timeTaken": { "value": "08:30", "confidence": 0.75 },
  "supervisorName": { "value": "R. Kumar", "confidence": 0.68 },
  "remarks": { "value": "Machine maintained at shift start", "confidence": 0.62 }
}
```

## Validation Rules

| Rule | Severity |
|---|---|
| Missing required fields (date, shift, employee#, WO#, qty) | Error |
| Invalid shift value (not in: A, B, C, Night, Morning, Evening, Day) | Error |
| Machine code format mismatch | Warning |
| Quantity ≤ 0 or > 100,000 | Error/Warning |
| Date in future | Error |
| Date older than 1 year | Warning |
| Duplicate work order (same date + shift) | Error |
| Low AI confidence < 60% on non-empty field | Warning |

## Deployment (Vercel)

```bash
npm install -g vercel
vercel --prod
```

Add `GEMINI_API_KEY` as an environment variable in Vercel project settings.

## Project Structure

```
src/
├── app/
│   ├── page.tsx              # Dashboard
│   ├── upload/page.tsx       # Upload page
│   ├── review/[id]/page.tsx  # Review workflow
│   ├── records/page.tsx      # Records & search
│   ├── globals.css           # Design system
│   ├── layout.tsx            # Root layout
│   └── api/
│       ├── upload/           # File upload handler
│       ├── extract/[id]/     # AI extraction
│       ├── records/          # Record CRUD
│       ├── analytics/        # Dashboard data
│       └── status/           # API health
├── components/
│   └── Sidebar.tsx           # Navigation
└── lib/
    ├── extraction.ts          # Gemini Vision AI
    ├── validation.ts          # Business rules engine
    └── storage.ts             # JSON persistence
```

## Assumptions & Tradeoffs

- **Storage**: JSON file storage instead of a database — zero setup, appropriate for prototype
- **PDF handling**: PDFs are passed to Gemini directly; for multi-page PDFs only the first page is extracted
- **Confidence scores**: Computed by Gemini with weighted averaging for overall score
- **No auth**: Single-user prototype; production would add authentication
- **Image size**: Limited to 20MB; larger files should be compressed before upload
