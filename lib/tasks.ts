export type StepId =
  | "overview"
  | "upload"
  | "processing"
  | "ai"
  | "engineering"
  | "excel"
  | "review"
  | "accuracy"
  | "handoff";

export type Task = {
  id: string;
  phase: string;
  step: StepId;
  title: string;
  work: string;
  tech: string;
  bluebeam: string;
  output: string;
  owner: "UI" | "UI + Backend" | "Backend" | "Backend + Review" | "Analysis";
};

export const STEPS: { id: StepId; title: string; blurb: string }[] = [
  { id: "upload", title: "PDF Upload", blurb: "Upload the drawing, capture project details and validate the file." },
  { id: "processing", title: "PDF Processing", blurb: "Inspect pages, PDF type, layers, scale and the station band." },
  { id: "ai", title: "AI Extraction & Interpretation", blurb: "Read text, map ownership and features to stations, produce JSON." },
  { id: "engineering", title: "Engineering Rules", blurb: "Apply rules to calculate quantities with an audit trail." },
  { id: "excel", title: "Excel Generation", blurb: "Map fields and build the affiliate workbook." },
  { id: "review", title: "Estimator Review", blurb: "Check flagged entries against the drawing and decide." },
  { id: "accuracy", title: "Accuracy Testing", blurb: "Compare results with a completed historical takeoff." },
  { id: "handoff", title: "Report & Handoff", blurb: "Summarise performance and hand off to Bluebeam." },
];

type Row = [string, string, string, string, string, Task["owner"]];

const groups: { phase: string; step: StepId; prefix: string; start: number; rows: Row[] }[] = [
  { phase: "PDF Upload", step: "upload", prefix: "UP", start: 1, rows: [
    ["Create upload screen", "Build interface to upload pipeline PDFs", "React / Next.js", "—", "Upload interface", "UI"],
    ["Capture project details", "Capture project name, affiliate, drawing number and file details", "React + FastAPI", "—", "Project metadata", "UI + Backend"],
    ["Receive PDF", "Develop backend API to receive PDF files", "Python FastAPI", "—", "Uploaded PDF", "Backend"],
    ["Store original PDF", "Store original drawings securely", "Azure Blob Storage / approved storage", "—", "Original PDF stored", "Backend"],
    ["Generate document ID", "Generate unique ID for every uploaded file", "Python UUID", "—", "Document ID", "Backend"],
    ["Validate PDF", "Check file format, corruption, password protection and page count", "PyMuPDF", "Open and inspect PDF", "File validation report", "Backend"],
    ["Register processing job", "Create processing record and track job status", "FastAPI + PostgreSQL + Celery", "—", "Processing record", "Backend"],
  ]},
  { phase: "PDF Processing", step: "processing", prefix: "PDF", start: 1, rows: [
    ["Read PDF structure", "Read PDF metadata, page dimensions and document properties", "PyMuPDF", "Open and inspect PDF", "PDF information", "Backend"],
    ["Split PDF into pages", "Process each drawing page separately", "PyMuPDF", "Page navigation", "Individual page files", "Backend"],
    ["Identify PDF type", "Check selectable text versus scanned/image-based pages", "PyMuPDF", "Text selection and copying", "PDF classification", "Backend"],
    ["Inspect drawing layers", "Identify layers and visibility information", "PyMuPDF layer metadata where available", "Layers panel", "Layer information", "Backend"],
    ["Check drawing scale", "Determine scale and calibrate for measurements", "Python / PDF metadata", "Calibration tool and measurement tools", "Scale information", "UI + Backend"],
    ["Locate station band", "Identify ribbon and relevant drawing regions", "OpenCV + layout detection", "Visual inspection and crop tools", "Ribbon coordinates", "Backend"],
    ["Prepare drawing images", "Crop relevant regions and convert pages into images", "PyMuPDF + OpenCV", "Snapshot / crop tools", "Images ready for AI", "Backend"],
  ]},
  { phase: "AI Extraction", step: "ai", prefix: "AI", start: 1, rows: [
    ["Extract selectable text", "Extract text and its X/Y coordinates", "PyMuPDF", "Text selection and search", "Native text records", "Backend"],
    ["Extract scanned text", "Recognise text from image-based PDFs", "PaddleOCR", "OCR functionality where supported", "OCR text and coordinates", "Backend"],
    ["Detect station numbers", "Identify and standardise station values such as 774+70", "Python + Regex", "Visual verification", "Station records", "Backend"],
    ["Extract ownership details", "Identify owner names, ROW and tract numbers", "PaddleOCR + VLM", "Text inspection and markups", "Ownership records", "Backend"],
    ["Extract special considerations", "Read construction notes, restrictions and descriptions", "PyMuPDF + PaddleOCR + VLM", "Text inspection", "Special consideration records", "Backend"],
    ["Extract drawing references", "Identify sheet numbers, page numbers and drawing references", "PyMuPDF + OCR", "Page navigation", "Drawing reference records", "Backend"],
  ]},
  { phase: "AI Interpretation", step: "ai", prefix: "AI", start: 7, rows: [
    ["Understand ribbon structure", "Identify rows, columns, cells and their relationships", "VLM + OpenCV", "Visual reference and verification", "Ribbon structure", "Backend"],
    ["Map owner to tract", "Associate correct owner, ROW and tract details", "VLM + Python mapping logic", "Visual verification", "Associated ownership records", "Backend"],
    ["Map features to stations", "Associate drawing features with station intervals", "VLM + spatial mapping logic", "Drawing inspection and markups", "Feature-to-station mapping", "Backend"],
    ["Identify construction features", "Recognise roads, wetlands, water bodies, HDDs and agreed features", "VLM + computer vision", "Visual identification and markups", "Feature records", "Backend"],
    ["Identify feature relationships", "Understand relationships between nearby drawing elements", "VLM + OpenCV", "Visual inspection", "Feature relationship records", "Backend"],
    ["Create structured data", "Convert interpreted information into standard JSON/data fields", "Python + Pydantic", "Markup data export where applicable", "Structured dataset", "Backend"],
  ]},
  { phase: "Engineering Rules", step: "engineering", prefix: "ENG", start: 1, rows: [
    ["Create engineering rule library", "Document and configure Clint-approved engineering rules", "Python + PostgreSQL", "Supply measurement and markup references", "Rule library", "UI + Backend"],
    ["Calculate station distances", "Calculate differences between station values", "Python", "Read and verify station references", "Distance calculations", "Backend"],
    ["Calculate feature footage", "Calculate pipeline and feature lengths using approved geometry", "Python geometry / PyMuPDF", "Length / PolyLength tools", "Length quantities", "Backend"],
    ["Calculate tie-in weld quantities", "Apply approved road-crossing and tie-in weld rules", "Python rules engine", "Mark and verify crossings", "Tie-in quantities", "Backend"],
    ["Apply pipeline proximity rules", "Identify closely spaced pipelines and apply grouping logic", "Python geometry / spatial calculations", "Visual inspection and verification", "Grouped crossing results", "Backend"],
    ["Calculate crossing quantities", "Apply approved road and water crossing calculations", "Python rules engine", "Count, Length and Area tools", "Crossing quantities", "Backend"],
    ["Calculate wetland quantities", "Calculate affected footage or area using available geometry", "Python geometry", "Area and Length tools", "Wetland quantities", "Backend"],
    ["Identify missing engineering information", "Check missing inputs needed for calculations", "Python validation", "Visual drawing review", "Engineering exceptions", "Backend"],
    ["Record calculation explanations", "Store the rule, input and calculation behind each quantity", "Python + PostgreSQL", "Markup comments and properties as supporting references", "Calculation audit trail", "Backend"],
  ]},
  { phase: "Excel Generation", step: "excel", prefix: "XLS", start: 1, rows: [
    ["Study Excel templates", "Identify existing sheets, columns, formulas and formatting", "OpenPyXL + Pandas", "—", "Template mapping", "Analysis"],
    ["Create field mapping", "Map extracted data fields to required Excel columns", "Python + Pandas", "—", "Field mapping", "Backend"],
    ["Populate Station Band sheet", "Insert owner, ROW, tract and station information", "OpenPyXL", "CSV / markup export for supporting data", "Station Band Excel", "Backend"],
    ["Populate takeoff sheets", "Insert agreed construction features and calculated quantities", "OpenPyXL + Pandas", "Markup Summary CSV / XML export", "Takeoff workbook", "Backend"],
    ["Apply formulas and totals", "Populate calculations and totals in Excel", "OpenPyXL + Excel formulas", "Measurement totals as source data", "Calculated workbook", "Backend"],
    ["Apply exception formatting", "Highlight Auto-use, Review and Failed entries", "OpenPyXL", "Markup statuses and custom columns", "Exception-formatted workbook", "Backend"],
    ["Generate affiliate formats", "Create separate MPG and US Pipeline workbooks", "Python + OpenPyXL", "—", "Affiliate-specific workbooks", "Backend"],
    ["Validate Excel output", "Check formulas, missing values and required columns", "Python + OpenPyXL", "—", "Excel quality report", "Backend"],
    ["Save final workbook", "Store workbook and link it to original PDF", "FastAPI + approved storage", "—", "Final Excel file", "Backend"],
  ]},
  { phase: "Estimator Review", step: "review", prefix: "REV", start: 1, rows: [
    ["Create review dashboard", "Build interface for reviewing extracted information", "React / Next.js", "—", "Review interface", "UI"],
    ["Display flagged entries", "Show low-confidence, missing and failed records", "Python + React", "Markup status and custom columns as supporting review", "Exception list", "UI + Backend"],
    ["Link to original drawing", "Open corresponding PDF page and source location", "PDF.js + PyMuPDF", "Open original drawing and inspect markups", "Source verification", "UI + Backend"],
    ["Allow corrections", "Allow estimator to correct extracted values", "React + FastAPI", "Manual markup and comment editing", "Corrected records", "UI + Backend"],
    ["Save approval status", "Record approved, corrected and rejected entries", "PostgreSQL + FastAPI", "Markup comments/status as supporting evidence", "Review history", "UI + Backend"],
  ]},
  { phase: "Accuracy Testing", step: "accuracy", prefix: "REV", start: 6, rows: [
    ["Compare with historical takeoffs", "Compare extracted information against Clint's completed Excel", "Python + Pandas", "Export markup data where applicable", "Accuracy comparison", "Analysis"],
    ["Calculate accuracy", "Calculate correct, incorrect and missing field percentages", "Python + Pandas", "—", "Field-wise accuracy report", "Analysis"],
    ["Compare technology approaches", "Benchmark Bluebeam alone against OCR, VLM and combined workflows", "Python + Pandas + PaddleOCR + VLM", "Revu-based baseline and markup exports", "Technology benchmark", "Analysis"],
  ]},
  { phase: "Final Reporting", step: "handoff", prefix: "REV", start: 9, rows: [
    ["Generate performance report", "Summarise accuracy, exceptions, failures and limitations", "OpenPyXL / Power BI", "Export markup summary where relevant", "Performance report", "Analysis"],
  ]},
  { phase: "Final Handoff", step: "handoff", prefix: "REV", start: 10, rows: [
    ["Demonstrate Bluebeam integration", "Test agreed Excel/CSV-to-Bluebeam or downstream handoff", "Python CSV/XML preparation if applicable", "Import/markup workflow and verification", "Bluebeam handoff demonstration", "Backend + Review"],
  ]},
];

export const TASKS: Task[] = groups.flatMap((g) =>
  g.rows.map(([title, work, tech, bluebeam, output, owner], i) => ({
    id: `${g.prefix}-${String(g.start + i).padStart(2, "0")}`,
    phase: g.phase,
    step: g.step,
    title, work, tech, bluebeam, output, owner,
  })),
);
