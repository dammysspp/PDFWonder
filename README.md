# PDFWonder (By Samsco Communications) 📑✨

A high-performance, private, client-side PDF studio built with React, TypeScript, Tailwind CSS, pdf-lib, PDF.js, docx, and Tesseract.js.

Merge multiple PDFs, mix with images (PNG, JPG, WebP), crop, rotate, annotate, draw, and convert directly to Microsoft Word (.docx)—100% inside your browser. No files are ever sent to an external server.

---

## 🚀 Key Features

- **PDF to Word (.docx) Conversion with OCR:**
  - Converts PDF documents and images directly to editable Microsoft Word files (.docx).
  - **OCR Mode (Optical Character Recognition):** Reads scanned documents, receipts, and photos directly in-browser using Tesseract.js.
  - **Standard Extraction Mode (No OCR):** Fast vector-text extraction preserving typography, headings, font sizes, and bold/italic styles.
  - Option to embed high-fidelity layout snapshot references.
- **Multi-File PDF & Image Merging:** Combine multiple PDF documents with JPG, PNG, or WebP images into one unified document.
- **Grid Mode vs. Compact List Mode:**
  - Visual card grid for visual editing.
  - Compact row list for managing 50-100+ page documents with ease.
- **1-Click "Move To..." Position Jump:**
  - Instantly move page 96 to page 22 without scrolling through 100 pages!
  - Includes shortcuts to jump to Top (Page 1), Middle, or End.
- **Auto-Scale & Margin Alignment:** Automatically center and normalize arbitrary image resolutions onto standard A4 canvases or match your document's first page.
- **Interactive Crop Tool:** Select and crop regions directly inside the page editor.
- **Page Annotation & Drawing Studio:**
  - Freehand sketch/pencil with custom colors and line width
  - Semi-transparent text highlighter
  - Box / Rectangular outlines & redaction fills
  - Click-to-add custom text stamps
  - Undo and clear controls
- **Individual & Bulk Rotation:** Rotate pages 90° clockwise or counter-clockwise individually or in bulk.
- **Drag-and-Drop Reordering:** Move pages seamlessly into any desired order with live drag-and-drop feedback.
- **Neobrutalist Styling (Blue, White, Black):** Clean, punchy aesthetic with high-contrast tactile elements.
- **Light & Dark Mode:** Auto-detects system preferences with manual toggle switch and persistent settings.
- **100% Private & Serverless:** Zero server uploads, zero bandwidth costs, and zero data leakage.

---

## 🛠️ Getting Started

### Prerequisites

- Node.js (v18 or higher)
- npm

### Installation

```bash
git clone https://github.com/dammysspp/PDFWonder.git
cd PDFWonder
npm install
```

### Run Locally

```bash
npm run dev
```

Open [http://localhost:5173](http://localhost:5173) in your browser.

### Build for Production

```bash
npm run build
```
