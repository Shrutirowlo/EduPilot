import uuid
from typing import Optional, List, Dict, Any
from pydantic import BaseModel, Field


class Deadline(BaseModel):
    """
    Structured Deadline model extracted from documents.
    """
    id: str = Field(default_factory=lambda: f"dl_{uuid.uuid4().hex[:12]}")
    title: str = Field(..., description="Short descriptive title of the deadline or event")
    due_date: str = Field(..., description="ISO 8601 formatted date string (YYYY-MM-DD)")
    due_time: Optional[str] = Field(None, description="Optional time string (HH:MM or HH:MM:SS in 24hr format)")
    timezone: str = Field("Asia/Kolkata", description="IANA timezone name, default Asia/Kolkata")
    description: Optional[str] = Field("", description="Detailed description or context of the deadline")
    source_doc: str = Field(..., description="Name of the source document")
    source_page: Optional[int] = Field(None, description="Source page number where deadline was located")
    confidence: str = Field("medium", description="Confidence level: high, medium, or low")
    warning: Optional[str] = Field(None, description="Warning explanation if confidence is low (e.g. relative date)")
    raw_snippet: Optional[str] = Field(None, description="Original excerpt from text for verification")
    workflow_status: str = Field("todo", description="Workflow status: todo, inprogress, done")


class DeadlineExtractRequest(BaseModel):
    doc_id: Optional[str] = None
    text: Optional[str] = None
    notice_date: Optional[str] = None  # Reference date for relative date resolution (YYYY-MM-DD)
    api_key: Optional[str] = None


class DeadlineExtractResponse(BaseModel):
    deadlines: List[Deadline]
    extracted_count: int
    source_doc: Optional[str] = None
    message: str = "Extraction complete"


class ConfirmedDeadline(Deadline):
    confirmed_at: Optional[str] = None
    status: str = "confirmed"  # "candidate" | "confirmed" | "ignored"
    workflow_status: str = "todo"  # "todo" | "inprogress" | "done"
    google_event_id: Optional[str] = None
    google_html_link: Optional[str] = None
    synced_to_google: bool = False


class ManualDeadlineCreate(BaseModel):
    title: str = Field(..., description="Deadline title")
    due_date: str = Field(..., description="Due date (YYYY-MM-DD)")
    due_time: Optional[str] = Field(None, description="Due time (HH:MM)")
    timezone: Optional[str] = Field("Asia/Kolkata", description="Timezone")
    description: Optional[str] = Field("", description="Notes or description")
    source_doc: Optional[str] = Field("Manual Entry", description="Source document or course")
    workflow_status: Optional[str] = Field("todo", description="Workflow state: todo, inprogress, done")
    confidence: Optional[str] = Field("high", description="Confidence level")


class DeadlineStatusUpdateRequest(BaseModel):
    workflow_status: str = Field(..., description="Workflow state: todo, inprogress, done")


class SMTPSettings(BaseModel):
    smtp_host: str = "smtp.gmail.com"
    smtp_port: int = 587
    smtp_user: str = ""
    smtp_password: Optional[str] = None
    from_email: Optional[str] = None
    enabled: bool = True


class BatchICSExportRequest(BaseModel):
    deadline_ids: Optional[List[str]] = None
    deadlines: Optional[List[Deadline]] = None


class CalendarLinksResponse(BaseModel):
    id: str
    title: str
    google_url: str
    outlook_url: str
    ics_download_url: str


class GoogleAuthUrlResponse(BaseModel):
    auth_url: str
    state: str


class CalendarStatusResponse(BaseModel):
    connected: bool
    calendar_id: Optional[str] = None
    calendar_name: Optional[str] = None
    email: Optional[str] = None
    scope: str = "https://www.googleapis.com/auth/calendar.app.created"


class GoogleCalendarSyncRequest(BaseModel):
    deadline: Deadline


class EmailReminderRequest(BaseModel):
    deadline: Deadline
    recipient_email: str
