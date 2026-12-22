import sys
import os
from prometheus_fastapi_instrumentator import Instrumentator
from fastapi import HTTPException
import asyncio


_workspace_root = os.path.abspath(os.path.join(os.path.dirname(__file__), "..", ".."))
if _workspace_root not in sys.path:
    sys.path.insert(0, _workspace_root)
_backend_dir = os.path.abspath(os.path.join(os.path.dirname(__file__), ".."))
if _backend_dir not in sys.path:
    sys.path.insert(0, _backend_dir)

import shutil
import tempfile
from typing import List, Optional, Dict, Any
from dotenv import load_dotenv

# Load environment variables from local .env files
load_dotenv()
app_env_path = os.path.join(os.path.dirname(__file__), ".env")
if os.path.exists(app_env_path):
    load_dotenv(dotenv_path=app_env_path)
if "GEMINI API KEY" in os.environ and "GEMINI_API_KEY" not in os.environ:
    os.environ["GEMINI_API_KEY"] = os.environ["GEMINI API KEY"]

from fastapi import FastAPI, UploadFile, File, Form, HTTPException, Query, Header
from fastapi.responses import FileResponse
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel

try:
    from backend.app.storage import store
    from backend.app.rag_engine import rag_engine
    from backend.app.quiz_engine import quiz_engine
    from backend.app.deadline_routes import router as deadline_router
    from backend.app.gamification_routes import router as gamification_router
    from backend.app.recommendation_routes import router as recommendation_router
except ImportError:
    from app.storage import store
    from app.rag_engine import rag_engine
    from app.quiz_engine import quiz_engine
    from app.deadline_routes import router as deadline_router
    from app.gamification_routes import router as gamification_router
    from app.recommendation_routes import router as recommendation_router

app = FastAPI(
    title="EduMind AI - Smart Document Intelligence API",
    description="Multi-document RAG, automated conflict detection, dynamic data visualization, and deadline intelligence.",
    version="1.0.0"
)
Instrumentator(
    excluded_handlers=["/metrics"]
).instrument(app).expose(app)

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# ----------------- Models -----------------

class ChatMessage(BaseModel):
    role: str
    content: str

class ChatRequest(BaseModel):
    query: str
    target_doc_ids: Optional[List[str]] = None
    conversation_history: Optional[List[ChatMessage]] = None
    user_role: Optional[str] = "Admin"
    api_key: Optional[str] = None
    response_language: Optional[str] = None

class ProposalCreate(BaseModel):
    doc_id: str
    title: str
    reason: str
    original_content: str
    proposed_content: str
    user_role: str = "Admin"

class ProposalReview(BaseModel):
    approve: bool
    reviewer: str = "Admin"
    rejection_reason: Optional[str] = None

class RollbackRequest(BaseModel):
    target_version: str
    reviewer: str = "Admin"

class PermissionUpdate(BaseModel):
    permission: str
    user_role: Optional[str] = "Admin"

class ManualEditRequest(BaseModel):
    content: str
    change_summary: Optional[str] = "Manual content edit"
    user_role: Optional[str] = "Admin"

class AIProposalRequest(BaseModel):
    instruction: str
    modification_instruction: Optional[str] = None
    working_content: Optional[str] = None

class ApproveEditRequest(BaseModel):
    proposed_content: str
    instruction: str
    edit_type: Optional[str] = "AI"
    reviewer: Optional[str] = "Admin"

class RestoreVersionRequest(BaseModel):
    target_version: str
    user_role: Optional[str] = "Admin"

class DeadlineCreate(BaseModel):
    deadline_date: str
    title: str
    priority: Optional[str] = "medium"
    notes: Optional[str] = ""
    user_role: Optional[str] = "Admin"

class DeadlineStatusUpdate(BaseModel):
    completed: bool
    user_role: Optional[str] = "Admin"

class SecurityRemediateRequest(BaseModel):
    finding_id: str
    action: str
    doc_id: str
    user_role: Optional[str] = "Admin"

class QuizGenerateRequest(BaseModel):
    doc_ids: List[str]
    num_questions: Optional[int] = 5
    difficulty: Optional[str] = "medium"
    quiz_type: Optional[str] = "multiple_choice"
    api_key: Optional[str] = None

class QuizSubmitRequest(BaseModel):
    quiz_id: str
    answers: Dict[str, int]
    time_taken_seconds: Optional[int] = 0

# ----------------- Endpoints -----------------

@app.get("/api/health")
def health_check():
    return {"status": "ok", "service": "EduMind AI", "documents_count": len(store.documents)}

@app.patch("/api/documents/{doc_id}/permissions")
def update_document_permission(doc_id: str, body: PermissionUpdate):
    try:
        updated = store.set_permission(doc_id, body.permission, user_role=body.user_role or "Admin")
        return updated
    except ValueError as e:
        raise HTTPException(status_code=400, detail=str(e))

@app.get("/api/stats")
def get_dashboard_stats():
    conflicts = rag_engine.detect_cross_document_conflicts(store.chunks)
    pending_props = [p for p in store.proposals if p["status"] == "pending"]
    total_chunks = len(store.chunks)
    
    file_types = {}
    for doc in store.documents.values():
        t = doc.get("file_type", "other")
        file_types[t] = file_types.get(t, 0) + 1

    return {
        "total_documents": len(store.documents),
        "total_chunks": total_chunks,
        "active_conflicts": len(conflicts),
        "pending_proposals": len(pending_props),
        "file_types_breakdown": file_types,
        "recent_audit_count": len(store.audit_logs)
    }

@app.get("/api/documents")
def list_documents():
    return list(store.documents.values())

MAX_FILE_SIZE_BYTES = 20 * 1024 * 1024  # 20 MB limit

@app.post("/api/documents/upload")
def upload_document(
    file: UploadFile = File(...),
    user_role: str = Form("Admin")
):
    valid_exts = [".pdf", ".docx", ".doc", ".xlsx", ".xls", ".csv", ".txt", ".md", ".png", ".jpg", ".jpeg", ".webp"]
    ext = os.path.splitext(file.filename)[1].lower()
    if ext not in valid_exts:
        raise HTTPException(
            status_code=400,
            detail=f"Unsupported file format '{ext}'. Supported formats: PDF, Word (.docx), Excel (.xlsx, .csv), Images (.png, .jpg, .jpeg, .webp), and Text (.txt, .md)"
        )

    # Save to temp file
    with tempfile.NamedTemporaryFile(delete=False, suffix=ext) as tmp:
        shutil.copyfileobj(file.file, tmp)
        tmp_path = tmp.name

    try:
        file_size = os.path.getsize(tmp_path)
        if file_size > MAX_FILE_SIZE_BYTES:
            raise HTTPException(
                status_code=400,
                detail=f"File '{file.filename}' exceeds the 20MB limit ({file_size / (1024*1024):.1f} MB). Please upload an image or document smaller than 20MB."
            )

        doc_meta = store.add_uploaded_document(file.filename, tmp_path, user_role=user_role)
        return doc_meta
    except HTTPException:
        raise
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Failed to extract and index '{file.filename}': {str(e)}")
    finally:
        if os.path.exists(tmp_path):
            os.remove(tmp_path)

@app.get("/api/documents/{doc_id}/file")
def get_document_raw_file(doc_id: str):
    """Serves the raw underlying document or image file for preview."""
    if doc_id not in store.documents:
        raise HTTPException(status_code=404, detail="Document not found")
    doc = store.documents[doc_id]
    file_path = doc.get("file_path", "")
    if not os.path.exists(file_path):
        raise HTTPException(status_code=404, detail="Document file not found on disk")
    return FileResponse(file_path, filename=doc["name"])

@app.get("/api/documents/{doc_id}/content")
def get_document_content(doc_id: str):
    if doc_id not in store.documents:
        raise HTTPException(status_code=404, detail="Document not found")
    
    # Retrieve all chunks belonging to this document
    doc = store.documents[doc_id]
    doc_chunks = [c for c in store.chunks if c.get("doc_id") == doc_id]
    is_image = doc.get("file_type", "").lower() in [".png", ".jpg", ".jpeg", ".webp"]
    
    # Read raw text if text file
    raw_text = None
    if os.path.exists(doc.get("file_path", "")):
        try:
            with open(doc["file_path"], 'r', encoding='utf-8', errors='ignore') as f:
                raw_text = f.read()
        except Exception:
            pass

    return {
        "document": doc,
        "chunks": doc_chunks,
        "is_image": is_image,
        "file_url": f"/api/documents/{doc_id}/file",
        "raw_text": raw_text or "\n\n--- [Chunk Separation] ---\n\n".join([c["text"] for c in doc_chunks])
    }

@app.delete("/api/documents/{doc_id}")
def delete_document(doc_id: str, user_role: str = Query("Admin")):
    if user_role.lower() != "admin":
        raise HTTPException(status_code=403, detail="Permission Denied: Only Admins can delete documents.")
    
    success = store.delete_document(doc_id, user_role=user_role)
    if not success:
        raise HTTPException(status_code=404, detail="Document not found")
    return {"message": "Document successfully deleted", "doc_id": doc_id}

@app.get("/api/documents/{doc_id}/working-text")
def get_document_working_text(doc_id: str):
    if doc_id not in store.documents:
        raise HTTPException(status_code=404, detail="Document not found")
    doc = store.documents[doc_id]
    text = store.get_document_working_text(doc_id)
    return {
        "doc_id": doc_id,
        "name": doc.get("name"),
        "current_version": doc.get("current_version", "v1.0"),
        "text": text
    }

@app.get("/api/documents/{doc_id}/versions")
def get_document_versions(doc_id: str):
    if doc_id not in store.documents:
        raise HTTPException(status_code=404, detail="Document not found")
    doc = store.documents[doc_id]
    return {
        "doc_id": doc_id,
        "name": doc.get("name"),
        "current_version": doc.get("current_version", "v1.0"),
        "versions": doc.get("versions", [])
    }

@app.post("/api/documents/{doc_id}/save-manual")
def save_document_manual_edit(doc_id: str, body: ManualEditRequest):
    try:
        result = store.save_manual_edit(
            doc_id=doc_id,
            new_content=body.content,
            change_summary=body.change_summary,
            user_role=body.user_role or "Admin"
        )
        return result
    except Exception as e:
        raise HTTPException(status_code=400, detail=str(e))

@app.post("/api/documents/{doc_id}/propose-edit")
def propose_ai_edit(doc_id: str, body: AIProposalRequest):
    try:
        proposal = store.generate_ai_edit_proposal(
            doc_id=doc_id,
            instruction=body.instruction,
            modification_instruction=body.modification_instruction,
            working_content=body.working_content
        )
        return proposal
    except Exception as e:
        raise HTTPException(status_code=400, detail=str(e))

@app.post("/api/documents/{doc_id}/approve-edit")
def approve_ai_edit(doc_id: str, body: ApproveEditRequest):
    try:
        result = store.apply_approved_edit(
            doc_id=doc_id,
            proposed_content=body.proposed_content,
            instruction=body.instruction,
            edit_type=body.edit_type or "AI",
            reviewer=body.reviewer or "Admin"
        )
        return result
    except Exception as e:
        raise HTTPException(status_code=400, detail=str(e))

@app.post("/api/documents/{doc_id}/restore-version")
def restore_document_version(doc_id: str, body: RestoreVersionRequest):
    try:
        result = store.restore_version(
            doc_id=doc_id,
            target_version_str=body.target_version,
            user_role=body.user_role or "Admin"
        )
        return result
    except Exception as e:
        raise HTTPException(status_code=400, detail=str(e))

@app.post("/api/chat")
def chat_with_documents(request: ChatRequest):
    if not store.chunks:
        return {
            "answer": "No documents are currently uploaded. Please upload a PDF, Word document, or spreadsheet first.",
            "citations": [],
            "chart_data": None,
            "conflicts": [],
            "suggested_followups": ["Upload a sample document to start"]
        }

    history_dicts = [{"role": m.role, "content": m.content} for m in request.conversation_history] if request.conversation_history else []

    response = rag_engine.query(
        user_query=request.query,
        all_chunks=store.chunks,
        target_doc_ids=request.target_doc_ids,
        conversation_history=history_dicts,
        api_key=request.api_key,
        response_language=request.response_language
    )

    # Automatic deadline detection for notice Q&A
    detected_deadlines = []
    try:
        from backend.app.deadline_service import deadline_service
        q_lower = request.query.lower()
        ans_lower = response.get("answer", "").lower()
        deadline_keywords = ["deadline", "due date", "submission", "schedule", "when is", "remind", "last date", "calendar", "exam date", "notice"]
        if any(kw in q_lower for kw in deadline_keywords) or any(kw in ans_lower for kw in ["deadline", "due", "submission", "last date"]):
            combined_text = response.get("answer", "")
            for cit in response.get("citations", [])[:3]:
                combined_text += "\n" + cit.get("full_text", "")
            
            src_doc = response["citations"][0]["doc_name"] if response.get("citations") else "Notice Document"
            src_page = response["citations"][0].get("page", 1) if response.get("citations") else 1

            found = deadline_service.extract_deadlines(
                text=combined_text,
                source_doc=src_doc,
                source_page=src_page,
                api_key=request.api_key
            )
            detected_deadlines = [d.dict() for d in found[:2]]
    except Exception as e:
        print(f"Chat deadline detection notice: {e}")

    response["detected_deadlines"] = detected_deadlines
    return response

@app.get("/api/conflicts")
def get_conflicts():
    conflicts = rag_engine.detect_cross_document_conflicts(store.chunks)
    return {
        "total_conflicts": len(conflicts),
        "conflicts": conflicts
    }

# ----------------- Admin & Workflow Endpoints -----------------

@app.get("/api/admin/proposals")
def list_proposals(status: Optional[str] = None):
    props = store.proposals
    if status:
        props = [p for p in props if p["status"] == status]
    return props

@app.post("/api/admin/proposals")
def create_proposal(proposal: ProposalCreate):
    if proposal.user_role.lower() != "admin":
        raise HTTPException(status_code=403, detail="Permission Denied: Only Admins can submit document modification proposals.")

    try:
        new_prop = store.create_modification_proposal(
            doc_id=proposal.doc_id,
            title=proposal.title,
            reason=proposal.reason,
            original_content=proposal.original_content,
            proposed_content=proposal.proposed_content,
            creator_role=proposal.user_role
        )
        return new_prop
    except Exception as e:
        raise HTTPException(status_code=400, detail=str(e))

@app.post("/api/admin/proposals/{proposal_id}/review")
def review_proposal(proposal_id: str, review: ProposalReview):
    # RBAC check: only admins can approve or reject modifications!
    if review.reviewer.lower() != "admin":
        raise HTTPException(status_code=403, detail="Permission Denied: Normal users cannot approve document modifications. Please switch to Admin role.")

    try:
        updated_prop = store.review_proposal(
            proposal_id=proposal_id,
            approve=review.approve,
            reviewer=review.reviewer,
            rejection_reason=review.rejection_reason
        )
        return updated_prop
    except Exception as e:
        raise HTTPException(status_code=400, detail=str(e))

@app.post("/api/admin/documents/{doc_id}/rollback")
def rollback_document(doc_id: str, req: RollbackRequest):
    if req.reviewer.lower() != "admin":
        raise HTTPException(status_code=403, detail="Permission Denied: Only Admins can rollback document versions.")

    try:
        updated_doc = store.rollback_document(doc_id, req.target_version, reviewer=req.reviewer)
        return updated_doc
    except Exception as e:
        raise HTTPException(status_code=400, detail=str(e))

@app.get("/api/admin/audit-logs")
def get_audit_logs():
    return store.audit_logs

@app.post("/api/reset-samples")
def reset_samples(user_role: str = Query("Admin")):
    store.documents.clear()
    store.chunks.clear()
    store.proposals.clear()
    store.audit_logs.clear()
    store.ensure_samples()
    return {"message": "Sample documents re-initialized successfully."}

# ----------------- Deadline Tracking Endpoints -----------------

@app.get("/api/deadlines")
def get_deadlines():
    return store.get_all_deadlines()

@app.post("/api/documents/{doc_id}/deadline")
def set_document_deadline(doc_id: str, body: DeadlineCreate):
    try:
        updated = store.set_document_deadline(
            doc_id=doc_id,
            deadline_date=body.deadline_date,
            title=body.title,
            priority=body.priority or "medium",
            notes=body.notes or "",
            user_role=body.user_role or "Admin"
        )
        return updated
    except ValueError as e:
        raise HTTPException(status_code=404, detail=str(e))
    except Exception as e:
        raise HTTPException(status_code=400, detail=str(e))

@app.patch("/api/documents/{doc_id}/deadline/status")
def update_deadline_status(doc_id: str, body: DeadlineStatusUpdate):
    try:
        updated = store.toggle_deadline_status(
            doc_id=doc_id,
            completed=body.completed,
            user_role=body.user_role or "Admin"
        )
        return updated
    except ValueError as e:
        raise HTTPException(status_code=404, detail=str(e))

@app.delete("/api/documents/{doc_id}/deadline")
def delete_document_deadline(doc_id: str, user_role: str = Query("Admin")):
    try:
        updated = store.delete_document_deadline(doc_id=doc_id, user_role=user_role)
        return updated
    except ValueError as e:
        raise HTTPException(status_code=404, detail=str(e))

# ----------------- Security & Notification Endpoints -----------------

@app.get("/api/security/audit")
def get_security_audit(target_doc_ids: Optional[str] = Query(None)):
    doc_id_list = [d.strip() for d in target_doc_ids.split(",") if d.strip()] if target_doc_ids else None
    return store.scan_document_security(target_doc_ids=doc_id_list)

@app.post("/api/security/remediate")
def remediate_security(body: SecurityRemediateRequest):
    return store.remediate_security_finding(
        finding_id=body.finding_id,
        action=body.action,
        doc_id=body.doc_id,
        user_role=body.user_role or "Admin"
    )

@app.get("/api/notifications")
def get_notifications():
    return store.get_notifications()

# ----------------- Quiz & Test Module Endpoints -----------------

@app.post("/api/quiz/generate")
def generate_quiz(body: QuizGenerateRequest):
    if not body.doc_ids:
        raise HTTPException(status_code=400, detail="Please select at least one document to generate a quiz.")
    
    target_docs = [store.documents[d_id] for d_id in body.doc_ids if d_id in store.documents]
    if not target_docs:
        raise HTTPException(status_code=404, detail="Selected documents not found in workspace.")
    
    target_chunks = [c for c in store.chunks if c.get("doc_id") in body.doc_ids]
    if not target_chunks:
        raise HTTPException(status_code=400, detail="No readable content chunks found in selected documents.")

    quiz = quiz_engine.generate_quiz(
        target_documents=target_docs,
        chunks=target_chunks,
        num_questions=body.num_questions or 5,
        difficulty=body.difficulty or "medium",
        quiz_type=body.quiz_type or "multiple_choice",
        api_key=body.api_key
    )
    return quiz

@app.post("/api/quiz/submit")
def submit_quiz(body: QuizSubmitRequest):
    try:
        result = quiz_engine.grade_quiz(
            quiz_id=body.quiz_id,
            user_answers=body.answers,
            time_taken_seconds=body.time_taken_seconds or 0
        )
        return result
    except ValueError as e:
        raise HTTPException(status_code=404, detail=str(e))
    except Exception as e:
        raise HTTPException(status_code=400, detail=str(e))

@app.get("/api/quiz/history")
def get_quiz_history():
    return quiz_engine.quiz_history

# ----------------- Deadline & Calendar System Router -----------------
app.include_router(deadline_router, prefix="/api")
app.include_router(deadline_router, prefix="")

# ----------------- Gamification & FocusQuest Router -----------------
app.include_router(gamification_router, prefix="/api")
app.include_router(gamification_router, prefix="")

# ----------------- Smart Question Recommendation Router -----------------
app.include_router(recommendation_router, prefix="/api")
app.include_router(recommendation_router, prefix="")

@app.on_event("startup")
def init_recommendation_index():
    try:
        from backend.app.recommendation_engine import recommendation_engine
        for d_id, doc in store.documents.items():
            if d_id not in recommendation_engine.doc_candidates:
                chunks = [c for c in store.chunks if c.get("doc_id") == d_id]
                recommendation_engine.extract_and_precompute_candidates(
                    doc_id=d_id,
                    doc_name=doc.get("name", "Document"),
                    chunks=chunks
                )
    except Exception as e:
        print(f"[Main] Recommendation index init error: {e}")

import json
import time
import urllib.request

def send_log_to_loki(message, level="error"):
    payload = {
        "streams": [
            {
                "stream": {
                    "app": "edumind-ai",
                    "level": level
                },
                "values": [
                    [str(time.time_ns()), message]
                ]
            }
        ]
    }

    try:
        request = urllib.request.Request(
            "http://localhost:3100/loki/api/v1/push",
            data=json.dumps(payload).encode(),
            headers={"Content-Type": "application/json"},
            method="POST"
        )

        with urllib.request.urlopen(request, timeout=2):
            pass

    except Exception as e:
        print(f"Loki logging failed: {e}")

@app.get("/test-error")
async def test_error():
    message = "Simulated server failure"

    await asyncio.to_thread(send_log_to_loki, message, "error")

    raise HTTPException(
        status_code=500,
        detail=message
    )


@app.get("/test-slow")
async def test_slow():
    await asyncio.sleep(2)
    return {"message": "Slow response"}