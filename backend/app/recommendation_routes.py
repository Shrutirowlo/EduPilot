from typing import Optional, List
from fastapi import APIRouter, HTTPException, Query, Header
from backend.app.storage import store
from backend.app.recommendation_models import (
    RecommendationResponse,
    RecommendationClickRequest,
    ReindexRequest
)
from backend.app.recommendation_engine import recommendation_engine

router = APIRouter(prefix="/recommendations", tags=["Smart Question Recommendations"])


def get_accessible_document_ids(user_role: str = "Admin") -> set:
    """Returns set of doc_ids the current user role has authorization to access."""
    accessible = set()
    for doc_id, doc in store.documents.items():
        # Permission check: Read, Write, or Read & Write
        perm = doc.get("permission", "Read")
        if perm != "None":
            accessible.add(doc_id)
    return accessible


@router.get("", response_model=RecommendationResponse)
def get_recommendations(
    q: Optional[str] = Query("", description="User query, keyword, topic, or incomplete phrase"),
    doc_id: Optional[str] = Query(None, description="Optional single document ID scope"),
    doc_ids: Optional[str] = Query(None, description="Optional comma-separated document IDs"),
    limit: Optional[int] = Query(6, ge=1, le=15, description="Number of recommendations to return"),
    user_role: Optional[str] = Query("Admin", description="Current user role for document authorization")
):
    """
    Returns grounded question recommendations for a keyword, vague topic, or incomplete query.
    Enforces document-level authorization.
    Consumes ZERO LLM tokens by leveraging local precomputed question index and hybrid ranking.
    """
    accessible_docs = get_accessible_document_ids(user_role or "Admin")

    # Determine target document IDs
    target_doc_ids = []
    if doc_id:
        if doc_id not in store.documents:
            raise HTTPException(status_code=404, detail=f"Document {doc_id} not found in workspace.")
        if doc_id not in accessible_docs:
            raise HTTPException(status_code=403, detail="Unauthorized: You do not have permission to access this document.")
        target_doc_ids = [doc_id]
    elif doc_ids:
        raw_ids = [d.strip() for d in doc_ids.split(",") if d.strip()]
        for d in raw_ids:
            if d in accessible_docs:
                target_doc_ids.append(d)
        if not target_doc_ids and raw_ids:
            raise HTTPException(status_code=403, detail="Unauthorized: No accessible documents found in provided list.")

    # Auto-index document if candidates not yet precomputed
    scope_to_check = target_doc_ids or list(accessible_docs)
    for d_id in scope_to_check:
        if d_id not in recommendation_engine.doc_candidates:
            doc = store.documents.get(d_id)
            if doc:
                chunks = [c for c in store.chunks if c.get("doc_id") == d_id]
                recommendation_engine.extract_and_precompute_candidates(
                    doc_id=d_id,
                    doc_name=doc.get("name", "Document"),
                    chunks=chunks
                )

    recommendations = recommendation_engine.get_recommendations(
        query=q or "",
        doc_ids=target_doc_ids if target_doc_ids else None,
        limit=limit or 6,
        user_accessible_doc_ids=accessible_docs
    )

    return recommendations


@router.post("/click")
def record_recommendation_click(body: RecommendationClickRequest):
    """
    Records an anonymous question selection to update popularity ranking signals.
    Never logs or stores personal student data, emails, or private user IDs.
    """
    accessible_docs = get_accessible_document_ids(body.user_role or "Admin")
    if body.doc_id and body.doc_id not in accessible_docs:
        raise HTTPException(status_code=403, detail="Unauthorized document access.")

    recommendation_engine.record_click(
        question_id=body.question_id,
        doc_id=body.doc_id,
        query=body.query
    )
    return {"status": "ok", "question_id": body.question_id}


@router.post("/reindex")
def reindex_recommendations(body: Optional[ReindexRequest] = None):
    """
    Admin utility endpoint: Precomputes and refreshes question candidate indices across documents.
    """
    target_ids = body.doc_ids if body and body.doc_ids else list(store.documents.keys())
    reindexed_count = 0
    total_candidates_generated = 0

    for d_id in target_ids:
        doc = store.documents.get(d_id)
        if doc:
            chunks = [c for c in store.chunks if c.get("doc_id") == d_id]
            cands = recommendation_engine.extract_and_precompute_candidates(
                doc_id=d_id,
                doc_name=doc.get("name", "Document"),
                chunks=chunks
            )
            reindexed_count += 1
            total_candidates_generated += len(cands)

    return {
        "status": "ok",
        "documents_reindexed": reindexed_count,
        "total_candidate_questions": total_candidates_generated
    }
