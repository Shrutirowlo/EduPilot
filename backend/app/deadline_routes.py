import os
import json
import uuid
from typing import List, Optional, Dict, Any
from datetime import datetime
from fastapi import APIRouter, HTTPException, Query, Response, Request, status
from fastapi.responses import Response, RedirectResponse

try:
    from slowapi import Limiter
    from slowapi.util import get_remote_address
    limiter = Limiter(key_func=get_remote_address)
except ImportError:
    limiter = None

from backend.app.storage import store
from backend.app.deadline_models import (
    Deadline,
    DeadlineExtractRequest,
    DeadlineExtractResponse,
    ConfirmedDeadline,
    ManualDeadlineCreate,
    DeadlineStatusUpdateRequest,
    SMTPSettings,
    BatchICSExportRequest,
    CalendarLinksResponse,
    GoogleAuthUrlResponse,
    CalendarStatusResponse,
    GoogleCalendarSyncRequest,
    EmailReminderRequest
)
from backend.app.deadline_service import deadline_service
from backend.app.calendar_service import google_calendar_service

router = APIRouter(tags=["Deadline & Calendar System"])

CONFIRMED_DB_PATH = os.path.join(os.path.dirname(__file__), "..", "data", "confirmed_deadlines.json")


def _load_confirmed_deadlines() -> Dict[str, ConfirmedDeadline]:
    if not os.path.exists(CONFIRMED_DB_PATH):
        return {}
    try:
        with open(CONFIRMED_DB_PATH, "r", encoding="utf-8") as f:
            data = json.load(f)
            return {k: ConfirmedDeadline(**v) for k, v in data.items()}
    except Exception:
        return {}


def _save_confirmed_deadlines(deadlines: Dict[str, ConfirmedDeadline]):
    storage_dir = os.path.dirname(CONFIRMED_DB_PATH)
    if not os.path.exists(storage_dir):
        os.makedirs(storage_dir, exist_ok=True)
    with open(CONFIRMED_DB_PATH, "w", encoding="utf-8") as f:
        json.dump({k: v.dict() for k, v in deadlines.items()}, f, indent=2)


# In-memory candidate cache for fast ID lookups
_candidate_cache: Dict[str, Deadline] = {}


# =============================================================================
# 1. DEADLINE EXTRACTION ROUTE
# =============================================================================

@router.post("/deadlines/extract", response_model=DeadlineExtractResponse)
async def extract_deadlines_endpoint(body: DeadlineExtractRequest):
    """
    Extracts deadlines from document text or document ID using LLM + regex fallback.
    Untrusted text is sanitized to neutralize prompt injections.
    Relative dates ('within 7 days') are resolved if notice_date is given;
    otherwise marked confidence='low' with an explanatory warning.
    """
    text_content = ""
    source_doc = "Uploaded Document"
    source_page = 1

    if body.doc_id:
        if body.doc_id not in store.documents:
            raise HTTPException(status_code=404, detail="Document not found.")
        doc = store.documents[body.doc_id]
        source_doc = doc.get("name", "Document")
        
        # Collect text from chunks
        doc_chunks = [c for c in store.chunks if c.get("doc_id") == body.doc_id]
        if doc_chunks:
            # Sort by page
            doc_chunks.sort(key=lambda c: c.get("metadata", {}).get("page", 1))
            chunks_text = []
            for c in doc_chunks:
                p = c.get("metadata", {}).get("page", 1)
                chunks_text.append(f"[Page {p}]\n{c.get('text', '')}")
            text_content = "\n\n".join(chunks_text)
            source_page = doc_chunks[0].get("metadata", {}).get("page", 1)
        else:
            # Try raw file if small text
            file_path = doc.get("file_path", "")
            if os.path.exists(file_path):
                try:
                    with open(file_path, "r", encoding="utf-8", errors="ignore") as f:
                        text_content = f.read()
                except Exception:
                    pass

    elif body.text:
        text_content = body.text
        source_doc = "Notice Text"

    if not text_content.strip():
        return DeadlineExtractResponse(
            deadlines=[],
            extracted_count=0,
            source_doc=source_doc,
            message="No text available to extract deadlines."
        )

    # Perform dual-engine extraction
    deadlines = deadline_service.extract_deadlines(
        text=text_content,
        source_doc=source_doc,
        source_page=source_page,
        notice_date=body.notice_date,
        api_key=body.api_key
    )

    # Cache candidates for instant ICS download
    for dl in deadlines:
        _candidate_cache[dl.id] = dl

    return DeadlineExtractResponse(
        deadlines=deadlines,
        extracted_count=len(deadlines),
        source_doc=source_doc,
        message=f"Extracted {len(deadlines)} candidate deadline(s)."
    )


# =============================================================================
# 2. .ICS CALENDAR EXPORT (OPTION 1)
# =============================================================================

@router.get("/deadlines/{deadline_id}/ics")
async def get_single_deadline_ics(deadline_id: str):
    """
    Returns a valid RFC 5545 .ics file for the given deadline ID.
    Includes UID, DTSTAMP, DTSTART/DTEND, SUMMARY, DESCRIPTION (source doc + page),
    and two VALARM reminders (1 day before and 1 hour before).
    """
    # Look up in confirmed deadlines or candidate cache
    confirmed = _load_confirmed_deadlines()
    deadline = confirmed.get(deadline_id) or _candidate_cache.get(deadline_id)

    if not deadline:
        # Check if doc deadline in store
        for doc in store.documents.values():
            if doc.get("id") == deadline_id and doc.get("deadline"):
                deadline = Deadline(
                    id=deadline_id,
                    title=doc.get("deadline_title", "Document Deadline"),
                    due_date=doc.get("deadline"),
                    source_doc=doc.get("name", "Document"),
                    source_page=1,
                    confidence="high"
                )
                break

    if not deadline:
        raise HTTPException(status_code=404, detail="Deadline not found.")

    ics_content = deadline_service.generate_single_ics(deadline)
    filename = f"{deadline.id}.ics"

    return Response(
        content=ics_content,
        media_type="text/calendar",
        headers={
            "Content-Type": "text/calendar; charset=utf-8",
            "Content-Disposition": f'attachment; filename="{filename}"'
        }
    )


@router.post("/deadlines/export-ics")
async def export_batch_deadlines_ics(body: BatchICSExportRequest):
    """
    Exports several confirmed deadlines in a single .ics calendar file.
    Accepts explicit deadline list or list of IDs.
    """
    deadlines_to_export: List[Deadline] = []
    confirmed = _load_confirmed_deadlines()

    if body.deadlines:
        deadlines_to_export.extend(body.deadlines)
    elif body.deadline_ids:
        for d_id in body.deadline_ids:
            dl = confirmed.get(d_id) or _candidate_cache.get(d_id)
            if dl:
                deadlines_to_export.append(dl)
    else:
        # Default: export all confirmed deadlines
        deadlines_to_export.extend(confirmed.values())

    if not deadlines_to_export:
        raise HTTPException(status_code=400, detail="No deadlines provided to export.")

    ics_content = deadline_service.generate_batch_ics(deadlines_to_export)
    filename = f"College_Deadlines_{datetime.now().strftime('%Y%m%d')}.ics"

    return Response(
        content=ics_content,
        media_type="text/calendar",
        headers={
            "Content-Type": "text/calendar; charset=utf-8",
            "Content-Disposition": f'attachment; filename="{filename}"'
        }
    )


# =============================================================================
# 3. ADD TO CALENDAR PREFILLED WEB LINKS (GOOGLE & OUTLOOK)
# =============================================================================

@router.get("/deadlines/{deadline_id}/calendar-links", response_model=CalendarLinksResponse)
async def get_deadline_calendar_links(deadline_id: str):
    """
    Builds RFC 3986 prefilled web template links for Google Calendar and Outlook Web.
    Zero OAuth or stored tokens required.
    """
    confirmed = _load_confirmed_deadlines()
    deadline = confirmed.get(deadline_id) or _candidate_cache.get(deadline_id)
    if not deadline:
        raise HTTPException(status_code=404, detail="Deadline not found.")

    links = deadline_service.generate_calendar_links(deadline)
    return CalendarLinksResponse(
        id=deadline.id,
        title=deadline.title,
        google_url=links["google_url"],
        outlook_url=links["outlook_url"],
        ics_download_url=links["ics_download_url"]
    )


# =============================================================================
# 4. CONFIRMED DEADLINES PERSISTENCE
# =============================================================================

@router.get("/deadlines/confirmed", response_model=List[ConfirmedDeadline])
async def list_confirmed_deadlines():
    """Returns all confirmed deadlines."""
    confirmed = _load_confirmed_deadlines()
    # Sort by due_date
    res = list(confirmed.values())
    res.sort(key=lambda x: x.due_date)
    return res


@router.post("/deadlines/confirm", response_model=ConfirmedDeadline)
async def confirm_deadline_endpoint(deadline: Deadline):
    """
    Human-in-the-loop confirmation:
    Saves a reviewed/edited deadline into confirmed deadlines.
    Nothing is stored until user explicitly confirms.
    """
    confirmed = _load_confirmed_deadlines()
    existing = confirmed.get(deadline.id)
    existing_workflow = getattr(existing, "workflow_status", "todo") if existing else "todo"

    deadline_dict = deadline.dict()
    if not deadline_dict.get("workflow_status"):
        deadline_dict["workflow_status"] = existing_workflow

    conf_obj = ConfirmedDeadline(
        **deadline_dict,
        confirmed_at=datetime.now().isoformat(),
        status="confirmed"
    )
    confirmed[deadline.id] = conf_obj
    _save_confirmed_deadlines(confirmed)
    return conf_obj


@router.post("/deadlines/manual", response_model=ConfirmedDeadline)
async def create_manual_deadline(body: ManualDeadlineCreate):
    """
    Enables users to add deadlines manually.
    Saved directly into confirmed deadlines repository with workflow status.
    """
    confirmed = _load_confirmed_deadlines()
    dl_id = f"dl_manual_{uuid.uuid4().hex[:8]}"
    conf_obj = ConfirmedDeadline(
        id=dl_id,
        title=body.title.strip(),
        due_date=body.due_date.strip(),
        due_time=body.due_time.strip() if body.due_time else None,
        timezone=body.timezone or "Asia/Kolkata",
        description=body.description or "",
        source_doc=body.source_doc or "Manual Entry",
        source_page=1,
        confidence=body.confidence or "high",
        workflow_status=body.workflow_status or "todo",
        confirmed_at=datetime.now().isoformat(),
        status="confirmed"
    )
    confirmed[dl_id] = conf_obj
    _save_confirmed_deadlines(confirmed)
    return conf_obj


@router.patch("/deadlines/{deadline_id}/status", response_model=ConfirmedDeadline)
async def update_deadline_status(deadline_id: str, body: DeadlineStatusUpdateRequest):
    """
    Updates the workflow state of a confirmed deadline: 'todo' | 'inprogress' | 'done'.
    """
    valid_statuses = {"todo", "inprogress", "done"}
    if body.workflow_status not in valid_statuses:
        raise HTTPException(
            status_code=400,
            detail=f"Invalid workflow_status '{body.workflow_status}'. Must be one of {valid_statuses}."
        )
    confirmed = _load_confirmed_deadlines()
    if deadline_id not in confirmed:
        raise HTTPException(status_code=404, detail="Confirmed deadline not found.")

    conf = confirmed[deadline_id]
    conf.workflow_status = body.workflow_status
    confirmed[deadline_id] = conf
    _save_confirmed_deadlines(confirmed)
    return conf


@router.delete("/deadlines/confirmed/{deadline_id}")
async def delete_confirmed_deadline(deadline_id: str):
    """Removes a confirmed deadline and deletes any synced Google Calendar event."""
    confirmed = _load_confirmed_deadlines()
    if deadline_id in confirmed:
        # Also delete from Google Calendar if connected
        try:
            google_calendar_service.delete_deadline_event(deadline_id)
        except Exception:
            pass
        del confirmed[deadline_id]
        _save_confirmed_deadlines(confirmed)
        return {"status": "deleted", "id": deadline_id}
    raise HTTPException(status_code=404, detail="Confirmed deadline not found.")


# =============================================================================
# 5. GOOGLE CALENDAR OAUTH (OPTION 2 - NARROW SCOPE)
# =============================================================================

@router.get("/auth/google/start", response_model=GoogleAuthUrlResponse)
async def google_auth_start(redirect_uri: Optional[str] = Query(None)):
    """
    Starts Google OAuth 2.0 authorization code flow with PKCE and CSRF state parameter.
    Requests strictly https://www.googleapis.com/auth/calendar.app.created.
    """
    auth_url, state = google_calendar_service.create_authorization_url(redirect_uri)
    return GoogleAuthUrlResponse(auth_url=auth_url, state=state)


@router.get("/auth/google/callback")
async def google_auth_callback(code: Optional[str] = Query(None), state: Optional[str] = Query(None), error: Optional[str] = Query(None)):
    """
    OAuth callback: validates state, exchanges code for encrypted tokens,
    and initializes dedicated 'College Deadlines' calendar.
    """
    if error:
        raise HTTPException(status_code=400, detail=f"Google OAuth authorization error: {error}")
    if not code or not state:
        raise HTTPException(status_code=400, detail="Missing code or state parameter.")

    try:
        result = google_calendar_service.handle_auth_callback(code=code, state=state)
        # Redirect back to frontend settings tab with success status
        return RedirectResponse(url="http://127.0.0.1:5175/?tab=deadlines&oauth=success")
    except Exception as e:
        return RedirectResponse(url=f"http://127.0.0.1:5175/?tab=deadlines&oauth=error&msg={urllib.parse.quote(str(e))}")


@router.get("/calendar/status", response_model=CalendarStatusResponse)
async def get_calendar_status():
    """Returns Google Calendar connection state, calendar ID, and narrow scope."""
    status_info = google_calendar_service.get_status()
    return CalendarStatusResponse(**status_info)


@router.post("/calendar/sync")
async def sync_event_to_google(body: GoogleCalendarSyncRequest):
    """
    Inserts or updates deadline in 'College Deadlines' calendar.
    Prevents duplicates using extendedProperties.
    Adds dual reminders: 1 day before (1440 min) & 1 hour before (60 min).
    """
    if not google_calendar_service.is_connected():
        raise HTTPException(status_code=400, detail="Google Calendar is not connected. Use Option 1 or connect via Settings.")

    try:
        sync_res = google_calendar_service.sync_deadline_event(body.deadline)
        
        # Update confirmed deadline state
        confirmed = _load_confirmed_deadlines()
        if body.deadline.id in confirmed:
            confirmed[body.deadline.id].google_event_id = sync_res.get("event_id")
            confirmed[body.deadline.id].google_html_link = sync_res.get("html_link")
            confirmed[body.deadline.id].synced_to_google = True
            _save_confirmed_deadlines(confirmed)

        return sync_res
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Calendar sync failed: {str(e)}")


@router.delete("/calendar/events/{deadline_id}")
async def delete_google_event(deadline_id: str):
    """Deletes event from 'College Deadlines' calendar."""
    if not google_calendar_service.is_connected():
        raise HTTPException(status_code=400, detail="Google Calendar is not connected.")
    success = google_calendar_service.delete_deadline_event(deadline_id)
    return {"status": "deleted" if success else "not_found", "deadline_id": deadline_id}


@router.post("/calendar/disconnect")
async def disconnect_google_calendar(delete_all_data: bool = Query(False)):
    """
    Revokes token with Google, deletes stored credentials,
    and optionally deletes secondary calendar.
    """
    result = google_calendar_service.disconnect(delete_all_data=delete_all_data)
    return result


# =============================================================================
# 6. EMAIL REMINDER DISPATCHER
# =============================================================================

@router.post("/deadlines/send-email")
async def send_deadline_email(body: EmailReminderRequest):
    """
    Dispatches an email reminder with event details and calendar invite.
    """
    if not body.recipient_email or "@" not in body.recipient_email:
        raise HTTPException(status_code=400, detail="Invalid recipient email address.")

    result = deadline_service.dispatch_email_reminder(body.deadline, body.recipient_email)
    return result


# =============================================================================
# 7. SMTP CONFIGURATION SETTINGS
# =============================================================================

SMTP_CONFIG_PATH = os.path.join(os.path.dirname(__file__), "..", "data", "smtp_config.json")


def _load_smtp_config_dict() -> Dict[str, Any]:
    if not os.path.exists(SMTP_CONFIG_PATH):
        return {
            "smtp_host": os.environ.get("SMTP_HOST", "smtp.gmail.com"),
            "smtp_port": int(os.environ.get("SMTP_PORT", 587)),
            "smtp_user": os.environ.get("SMTP_USER", ""),
            "has_password": bool(os.environ.get("SMTP_PASSWORD")),
            "from_email": os.environ.get("SMTP_FROM_EMAIL", ""),
            "enabled": True
        }
    try:
        with open(SMTP_CONFIG_PATH, "r", encoding="utf-8") as f:
            data = json.load(f)
            has_pwd = bool(data.get("smtp_password") or os.environ.get("SMTP_PASSWORD"))
            safe = {k: v for k, v in data.items() if k != "smtp_password"}
            safe["has_password"] = has_pwd
            if "smtp_host" not in safe:
                safe["smtp_host"] = "smtp.gmail.com"
            if "smtp_port" not in safe:
                safe["smtp_port"] = 587
            return safe
    except Exception:
        return {"smtp_host": "smtp.gmail.com", "smtp_port": 587, "smtp_user": "", "has_password": False, "enabled": True}


@router.get("/settings/smtp")
async def get_smtp_settings():
    """Returns saved SMTP configuration with password masked."""
    return _load_smtp_config_dict()


@router.post("/settings/smtp")
async def save_smtp_settings(body: SMTPSettings):
    """Saves SMTP credentials for email delivery."""
    storage_dir = os.path.dirname(SMTP_CONFIG_PATH)
    os.makedirs(storage_dir, exist_ok=True)
    existing = {}
    if os.path.exists(SMTP_CONFIG_PATH):
        try:
            with open(SMTP_CONFIG_PATH, "r", encoding="utf-8") as f:
                existing = json.load(f)
        except Exception:
            existing = {}

    pwd = body.smtp_password if body.smtp_password else existing.get("smtp_password", "")
    config_data = {
        "smtp_host": body.smtp_host,
        "smtp_port": body.smtp_port,
        "smtp_user": body.smtp_user,
        "smtp_password": pwd,
        "from_email": body.from_email or body.smtp_user,
        "enabled": body.enabled
    }
    with open(SMTP_CONFIG_PATH, "w", encoding="utf-8") as f:
        json.dump(config_data, f, indent=2)
    return {"status": "saved", "message": "SMTP settings saved successfully."}
