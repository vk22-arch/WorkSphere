import csv
import io
import os
from collections import Counter
from fastapi import FastAPI, UploadFile, File, Header, HTTPException
from pydantic import BaseModel

app = FastAPI(title="WorkSphere Analytics", version="1.0.0")
API_KEY = os.getenv("INTERNAL_API_KEY", "local-demo-internal-key")

class TaskEvent(BaseModel):
    status: str
    due_date: str | None = None
    completed_at: str | None = None

@app.get("/health")
def health():
    return {"status": "ok", "service": "analytics"}

@app.get("/ready")
def ready():
    return {"ready": True}

@app.post("/analytics/summary")
def summary(events: list[TaskEvent], x_internal_api_key: str | None = Header(default=None)):
    if x_internal_api_key != API_KEY:
        raise HTTPException(status_code=401, detail="Invalid service API key")
    counts = Counter(event.status for event in events)
    return {"total": len(events), "by_status": dict(counts), "completed": counts.get("DONE", 0)}

@app.post("/analytics/csv")
async def csv_report(file: UploadFile = File(...), x_internal_api_key: str | None = Header(default=None)):
    if x_internal_api_key != API_KEY:
        raise HTTPException(status_code=401, detail="Invalid service API key")
    if not file.filename or not file.filename.lower().endswith(".csv"):
        raise HTTPException(status_code=400, detail="Upload a CSV file")
    # Read and process line-by-line from the upload stream to avoid building a list of all rows.
    text_stream = io.TextIOWrapper(file.file, encoding="utf-8-sig")
    reader = csv.DictReader(text_stream)
    required = {"status"}
    if not reader.fieldnames or not required.issubset(set(reader.fieldnames)):
        raise HTTPException(status_code=400, detail="CSV must contain a status column")
    counts = Counter()
    total = overdue = 0
    for row in reader:
        total += 1
        status = (row.get("status") or "").strip().upper()
        counts[status or "UNKNOWN"] += 1
        due = (row.get("due_date") or "").strip()
        if due and status != "DONE":
            overdue += 1
    return {"total": total, "by_status": dict(counts), "overdue_candidates": overdue}
