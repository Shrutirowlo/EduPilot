import uuid
from typing import List, Optional, Dict, Any
from pydantic import BaseModel, Field


class RecommendedQuestion(BaseModel):
    id: str = Field(default_factory=lambda: f"rec_{uuid.uuid4().hex[:8]}")
    question: str
    doc_id: str
    doc_name: str
    page: Optional[int] = 1
    section: Optional[str] = None
    topic: str
    relevance_score: float = 0.0
    popularity_score: float = 0.0
    final_score: float = 0.0
    source_excerpt: Optional[str] = None
    confidence: float = 0.85
    clicks: int = 0


class RecommendationResponse(BaseModel):
    query: str
    normalized_query: str
    document_scope: List[str]
    total_candidates: int
    recommendations: List[RecommendedQuestion]
    topics: List[str] = Field(default_factory=list)
    cached: bool = False
    cost: Dict[str, Any] = Field(default_factory=lambda: {
        "llm_tokens": 0,
        "source": "precomputed_local_index",
        "retrieval_method": "hybrid_bm25_lexical"
    })


class RecommendationClickRequest(BaseModel):
    question_id: str
    doc_id: str
    query: Optional[str] = ""
    user_role: Optional[str] = "Student"


class ReindexRequest(BaseModel):
    doc_ids: Optional[List[str]] = None
    force_llm: Optional[bool] = False
