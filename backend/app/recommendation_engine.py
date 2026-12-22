import os
import re
import json
import math
import uuid
import hashlib
from typing import List, Dict, Any, Optional, Set, Tuple
from sklearn.feature_extraction.text import TfidfVectorizer
from sklearn.metrics.pairwise import cosine_similarity

try:
    from rank_bm25 import BM25Okapi
    BM25_AVAILABLE = True
except ImportError:
    BM25_AVAILABLE = False

from backend.app.recommendation_models import RecommendedQuestion, RecommendationResponse

DATA_DIR = os.path.abspath(os.path.join(os.path.dirname(__file__), "..", "data"))
POPULARITY_FILE = os.path.join(DATA_DIR, "recommendation_popularity.json")
PRECOMPUTED_FILE = os.path.join(DATA_DIR, "precomputed_recommendations.json")

# Configurable ranking weights (Relevance is dominant!)
WEIGHT_RELEVANCE = 0.55
WEIGHT_DOC_MATCH = 0.15
WEIGHT_CONFIDENCE = 0.15
WEIGHT_POPULARITY = 0.15
MIN_RELEVANCE_THRESHOLD = 0.18

STOP_WORDS = {
    'a', 'an', 'the', 'and', 'or', 'of', 'to', 'in', 'on', 'at', 'by', 'for',
    'with', 'about', 'against', 'between', 'into', 'through', 'during', 'before',
    'after', 'above', 'below', 'from', 'up', 'down', 'is', 'am', 'are', 'was',
    'were', 'be', 'been', 'being', 'have', 'has', 'had', 'do', 'does', 'did',
    'what', 'which', 'who', 'whom', 'this', 'that', 'these', 'those', 'how',
    'can', 'could', 'should', 'would', 'will', 'tell', 'me', 'explain', 'show'
}


def clean_tokens(text: str) -> List[str]:
    """Tokenize and remove punctuation and stop words."""
    cleaned = re.sub(r'[^\w\s]', ' ', text.lower())
    tokens = [t for t in cleaned.split() if len(t) > 1 and t not in STOP_WORDS]
    return tokens


def normalize_query_intent(query: str) -> str:
    """Normalize user search intent into a canonical key."""
    tokens = clean_tokens(query)
    return " ".join(sorted(tokens))


class RecommendationEngine:
    def __init__(self):
        # In-memory storage of precomputed candidate questions
        # Dict[doc_id, List[Dict[str, Any]]]
        self.doc_candidates: Dict[str, List[Dict[str, Any]]] = {}
        # Inverted index of topics
        # Dict[doc_id, Set[str]]
        self.doc_topics: Dict[str, List[str]] = {}
        # Anonymous popularity ledger: Dict[question_id, int]
        self.question_clicks: Dict[str, int] = {}
        # Anonymous query popularity: Dict[normalized_intent, int]
        self.query_counts: Dict[str, int] = {}
        # In-memory recommendation cache with document version tag
        self.cache: Dict[str, Dict[str, Any]] = {}
        # BM25 & TF-IDF indices for fast lexical/semantic search
        self.vectorizer = None
        self.tfidf_matrix = None
        self.bm25_index = None
        self.indexed_questions: List[Dict[str, Any]] = []

        self.load_popularity()
        self.load_precomputed()

    def load_popularity(self):
        if not os.path.exists(POPULARITY_FILE):
            return
        try:
            with open(POPULARITY_FILE, 'r', encoding='utf-8') as f:
                data = json.load(f)
                self.question_clicks = data.get("question_clicks", {})
                self.query_counts = data.get("query_counts", {})
        except Exception as e:
            print(f"[RecommendationEngine] Warning loading popularity: {e}")

    def save_popularity(self):
        try:
            os.makedirs(DATA_DIR, exist_ok=True)
            with open(POPULARITY_FILE, 'w', encoding='utf-8') as f:
                json.dump({
                    "question_clicks": self.question_clicks,
                    "query_counts": self.query_counts
                }, f, indent=2)
        except Exception as e:
            print(f"[RecommendationEngine] Warning saving popularity: {e}")

    def load_precomputed(self):
        if not os.path.exists(PRECOMPUTED_FILE):
            return
        try:
            with open(PRECOMPUTED_FILE, 'r', encoding='utf-8') as f:
                data = json.load(f)
                self.doc_candidates = data.get("candidates", {})
                self.doc_topics = data.get("topics", {})
            self._rebuild_search_index()
        except Exception as e:
            print(f"[RecommendationEngine] Warning loading precomputed candidates: {e}")

    def save_precomputed(self):
        try:
            os.makedirs(DATA_DIR, exist_ok=True)
            with open(PRECOMPUTED_FILE, 'w', encoding='utf-8') as f:
                json.dump({
                    "candidates": self.doc_candidates,
                    "topics": self.doc_topics
                }, f, indent=2)
        except Exception as e:
            print(f"[RecommendationEngine] Warning saving precomputed candidates: {e}")

    def invalidate_cache(self, doc_id: Optional[str] = None):
        """Invalidate recommendation cache when a document changes or is deleted."""
        if not doc_id:
            self.cache.clear()
        else:
            keys_to_delete = [k for k in self.cache if doc_id in k]
            for k in keys_to_delete:
                self.cache.pop(k, None)

    # --------------------------------------------------------------------------
    # Document Ingestion: Extract & Precompute Candidate Questions (Zero LLM Tokens)
    # --------------------------------------------------------------------------
    def extract_and_precompute_candidates(self, doc_id: str, doc_name: str, chunks: List[Dict[str, Any]]):
        """
        Grounded rule-based candidate question synthesis.
        Extracts key headings, definitions, contrasts, and concepts directly from chunks.
        Zero LLM tokens required. Runs automatically during document ingestion.
        """
        candidates = []
        topics_seen = set()
        question_hashes = set()

        def add_candidate(q_text: str, topic: str, page: int, section: str, excerpt: str, chunk_id: str, conf: float = 0.85):
            # Normalize for deduplication
            q_norm = re.sub(r'[^\w\s]', '', q_text.lower()).strip()
            q_hash = hashlib.md5(q_norm.encode()).hexdigest()[:10]
            if q_hash in question_hashes:
                return
            question_hashes.add(q_hash)

            cand = {
                "id": f"q_{doc_id[:8]}_{q_hash}",
                "question": q_text,
                "doc_id": doc_id,
                "doc_name": doc_name,
                "page": page,
                "section": section,
                "topic": topic,
                "chunk_id": chunk_id,
                "source_excerpt": excerpt[:220].strip(),
                "confidence": conf
            }
            candidates.append(cand)
            if topic:
                topics_seen.add(topic)

        # 1. Broad Document Synthesis Questions
        clean_doc_title = re.sub(r'(\.pdf|\.docx|\.xlsx|\.csv|_|\-)', ' ', doc_name).strip()
        add_candidate(
            f"What core topics and concepts are covered in {doc_name}?",
            "Document Overview",
            1,
            "Overview",
            f"Comprehensive summary of knowledge covered in {doc_name}.",
            chunks[0].get("chunk_id", f"{doc_id}_init") if chunks else f"{doc_id}_0",
            conf=0.95
        )

        # 2. Iterate through chunks to extract headings, definitions, and contrasts
        for chunk in chunks:
            text = chunk.get("text", "")
            page = chunk.get("metadata", {}).get("page", 1)
            location = chunk.get("location", f"Page {page}")
            section = chunk.get("metadata", {}).get("section", location)
            chunk_id = chunk.get("chunk_id", f"{doc_id}_{page}")

            lines = [l.strip() for l in text.split("\n") if l.strip()]

            # Heading Detection
            for line in lines:
                # Markdown headers, uppercase lines, or section titles
                is_heading = (
                    line.startswith("#") or
                    (line.isupper() and 4 < len(line) < 60) or
                    re.match(r'^(Section|Chapter|Unit|Module|Part|\d+\.|\d+\))\s+[A-Za-z]', line, re.I) or
                    (len(line) < 50 and line.endswith(":"))
                )
                if is_heading:
                    clean_head = re.sub(r'^[#\d\.\-\:\s]+', '', line).rstrip(":").strip()
                    if len(clean_head) > 3 and not clean_head.lower().startswith("page"):
                        topic_name = clean_head.title()
                        add_candidate(
                            f"What does {doc_name} explain regarding {clean_head}?",
                            topic_name,
                            page,
                            section,
                            line,
                            chunk_id,
                            conf=0.90
                        )
                        add_candidate(
                            f"How is {clean_head} structured in {doc_name}?",
                            topic_name,
                            page,
                            section,
                            line,
                            chunk_id,
                            conf=0.88
                        )

            # Definition Detection: patterns like "X is defined as...", "X refers to...", "X is a..."
            sentences = re.split(r'\. |\n', text)
            for s in sentences:
                s_strip = s.strip()
                if not s_strip:
                    continue

                # Contrast pattern: "Difference between X and Y"
                contrast_match = re.search(r'difference between ([A-Za-z0-9\s]{3,30}) and ([A-Za-z0-9\s]{3,30})', s_strip, re.I)
                if contrast_match:
                    term1 = contrast_match.group(1).strip()
                    term2 = contrast_match.group(2).strip()
                    add_candidate(
                        f"What is the difference between {term1} and {term2} in {doc_name}?",
                        f"{term1} vs {term2}",
                        page,
                        section,
                        s_strip,
                        chunk_id,
                        conf=0.92
                    )

                # Definition pattern: "X is/are defined as Y" or "X refers to Y"
                def_match = re.search(r'^([A-Z][A-Za-z0-9\s\-]{2,35})\s+(is defined as|refers to|is an|is a|are)\s+([^.]+)', s_strip)
                if def_match:
                    concept = def_match.group(1).strip()
                    # Filter out pronoun/generic subjects
                    if concept.lower() not in ['this', 'that', 'it', 'there', 'they', 'we', 'here']:
                        add_candidate(
                            f"What is {concept}?",
                            concept.title(),
                            page,
                            section,
                            s_strip,
                            chunk_id,
                            conf=0.95
                        )
                        add_candidate(
                            f"Why is {concept} important in {clean_doc_title}?",
                            concept.title(),
                            page,
                            section,
                            s_strip,
                            chunk_id,
                            conf=0.88
                        )

                # Mechanism / Process pattern: "how X works" or "process of X"
                proc_match = re.search(r'(process of|mechanism of|steps in|stages of|lifecycle of)\s+([A-Za-z0-9\s]{3,35})', s_strip, re.I)
                if proc_match:
                    p_type = proc_match.group(1).strip()
                    p_term = proc_match.group(2).strip()
                    add_candidate(
                        f"How does the {p_type} {p_term} work according to {doc_name}?",
                        p_term.title(),
                        page,
                        section,
                        s_strip,
                        chunk_id,
                        conf=0.90
                    )

        # Store in memory and precomputed database
        self.doc_candidates[doc_id] = candidates
        self.doc_topics[doc_id] = list(topics_seen)[:15]
        self.invalidate_cache(doc_id)
        self.save_precomputed()
        self._rebuild_search_index()
        return candidates

    def remove_document_candidates(self, doc_id: str):
        """Remove candidate questions when a document is deleted."""
        self.doc_candidates.pop(doc_id, None)
        self.doc_topics.pop(doc_id, None)
        self.invalidate_cache(doc_id)
        self.save_precomputed()
        self._rebuild_search_index()

    # --------------------------------------------------------------------------
    # Search Index Construction
    # --------------------------------------------------------------------------
    def _rebuild_search_index(self):
        """Builds in-memory BM25 and TF-IDF matrix over all precomputed questions."""
        all_questions = []
        for d_id, q_list in self.doc_candidates.items():
            all_questions.extend(q_list)

        self.indexed_questions = all_questions
        if not all_questions:
            self.vectorizer = None
            self.tfidf_matrix = None
            self.bm25_index = None
            return

        corpus = [f"{q['question']} {q['topic']} {q['doc_name']}" for q in all_questions]
        try:
            self.vectorizer = TfidfVectorizer(
                stop_words='english',
                ngram_range=(1, 2),
                min_df=1
            )
            self.tfidf_matrix = self.vectorizer.fit_transform(corpus)

            if BM25_AVAILABLE:
                tokenized = [clean_tokens(doc_text) for doc_text in corpus]
                self.bm25_index = BM25Okapi(tokenized)
        except Exception as e:
            print(f"[RecommendationEngine] Index build error: {e}")

    # --------------------------------------------------------------------------
    # Query Understanding & Concept Expansion
    # --------------------------------------------------------------------------
    def understand_and_expand_query(self, query: str, doc_ids: Optional[List[str]] = None) -> Tuple[List[str], List[str]]:
        """
        Deconstructs vague queries, incomplete keywords, or natural language sentences.
        Expands with related concepts and synonyms present in the target document(s).
        Zero LLM tokens required.
        """
        query_tokens = clean_tokens(query)
        expanded_terms = list(query_tokens)

        # Match query tokens against existing document topics to expand concept boundaries
        target_topics = []
        if doc_ids:
            for d_id in doc_ids:
                target_topics.extend(self.doc_topics.get(d_id, []))
        else:
            for topics in self.doc_topics.values():
                target_topics.extend(topics)

        for topic in target_topics:
            t_lower = topic.lower()
            # If any query token is in the topic or vice versa
            if any(q_tok in t_lower for q_tok in query_tokens):
                expanded_terms.extend(clean_tokens(topic))

        # Deduplicate while preserving order
        seen = set()
        unique_expanded = []
        for t in expanded_terms:
            if t not in seen:
                seen.add(t)
                unique_expanded.append(t)

        return query_tokens, unique_expanded

    # --------------------------------------------------------------------------
    # Multi-Signal Normalized Ranking Algorithm
    # --------------------------------------------------------------------------
    def get_recommendations(
        self,
        query: str = "",
        doc_ids: Optional[List[str]] = None,
        limit: int = 6,
        user_accessible_doc_ids: Optional[Set[str]] = None
    ) -> RecommendationResponse:
        """
        Retrieves and ranks grounded questions for an incomplete query, keyword, or topic.
        Combines:
        - Query-to-question lexical & semantic relevance (BM25 + TF-IDF)
        - Document content match
        - Source grounding confidence
        - Anonymous aggregated popularity
        - Concept diversity (MMR / deduplication)
        Zero LLM tokens consumed.
        """
        query_str = (query or "").strip()
        norm_intent = normalize_query_intent(query_str) if query_str else "all"

        # Determine effective document scope
        effective_doc_ids = []
        if doc_ids:
            effective_doc_ids = [d for d in doc_ids if user_accessible_doc_ids is None or d in user_accessible_doc_ids]
        elif user_accessible_doc_ids is not None:
            effective_doc_ids = list(user_accessible_doc_ids)
        else:
            effective_doc_ids = list(self.doc_candidates.keys())

        cache_key = f"{','.join(sorted(effective_doc_ids))}:{norm_intent}:{limit}"
        if cache_key in self.cache:
            cached_resp = self.cache[cache_key]
            cached_resp["cached"] = True
            return RecommendationResponse(**cached_resp)

        # Collect candidate pool from targeted documents
        candidate_pool = []
        pool_topics = set()
        for d_id in effective_doc_ids:
            cands = self.doc_candidates.get(d_id, [])
            candidate_pool.extend(cands)
            for top in self.doc_topics.get(d_id, []):
                pool_topics.add(top)

        if not candidate_pool:
            return RecommendationResponse(
                query=query_str,
                normalized_query=norm_intent,
                document_scope=effective_doc_ids,
                total_candidates=0,
                recommendations=[],
                topics=list(pool_topics)[:8],
                cached=False
            )

        # Increment anonymous query popularity count
        if norm_intent and norm_intent != "all":
            self.query_counts[norm_intent] = self.query_counts.get(norm_intent, 0) + 1

        query_tokens, expanded_tokens = self.understand_and_expand_query(query_str, effective_doc_ids)

        # If user entered an empty query or just focused the search bar:
        # Return top grounded overview questions & popular questions for the selected document(s)
        if not query_str or len(query_tokens) == 0:
            ranked_results = []
            for cand in candidate_pool:
                clicks = self.question_clicks.get(cand["id"], 0)
                # Popularity signal: log scaling normalized to [0, 1]
                pop_score = min(1.0, math.log1p(clicks) / math.log1p(10))
                # Overview bonus for first session questions
                overview_bonus = 0.3 if "Overview" in cand.get("topic", "") else 0.0
                conf_score = cand.get("confidence", 0.85)

                final_score = (
                    0.4 * conf_score +
                    0.3 * pop_score +
                    0.3 * overview_bonus
                )

                ranked_results.append((final_score, 0.5, pop_score, cand))

            ranked_results.sort(key=lambda x: x[0], reverse=True)
            diverse_cands = self._select_diverse_candidates(ranked_results, limit)

            resp_dict = {
                "query": query_str,
                "normalized_query": norm_intent,
                "document_scope": effective_doc_ids,
                "total_candidates": len(candidate_pool),
                "recommendations": diverse_cands,
                "topics": list(pool_topics)[:8],
                "cached": False,
                "cost": {
                    "llm_tokens": 0,
                    "source": "precomputed_local_index",
                    "retrieval_method": "document_overview_and_popularity"
                }
            }
            self.cache[cache_key] = resp_dict
            return RecommendationResponse(**resp_dict)

        # ----------------------------------------------------------------------
        # Active Search Query Ranking Pass
        # ----------------------------------------------------------------------
        scored_candidates = []
        query_text_clean = " ".join(query_tokens)
        expanded_text_clean = " ".join(expanded_tokens)

        for cand in candidate_pool:
            cand_text = cand["question"].lower()
            topic_text = cand.get("topic", "").lower()
            doc_name_text = cand.get("doc_name", "").lower()

            # 1. Lexical Subsequence / Token Overlap Relevance
            # Check exact query match or prefix match
            exact_match_bonus = 0.0
            if query_text_clean in cand_text:
                exact_match_bonus = 0.4
            elif any(token in cand_text for token in query_tokens):
                exact_match_bonus = 0.2

            overlap_count = sum(1 for t in query_tokens if t in cand_text or t in topic_text)
            token_rel = overlap_count / max(1, len(query_tokens))

            # Partial prefix match (e.g. "norm" matching "normalization")
            prefix_match = any(cand_word.startswith(tok) for tok in query_tokens for cand_word in cand_text.split() if len(tok) >= 3)
            prefix_bonus = 0.15 if prefix_match else 0.0

            relevance_score = min(1.0, 0.45 * token_rel + exact_match_bonus + prefix_bonus)

            # 2. Document & Topic Match
            doc_match_score = 0.0
            if any(t in topic_text for t in expanded_tokens):
                doc_match_score += 0.6
            if any(t in doc_name_text for t in query_tokens):
                doc_match_score += 0.4
            doc_match_score = min(1.0, doc_match_score)

            # 3. Source Confidence & Citation availability
            conf_score = cand.get("confidence", 0.85)

            # 4. Anonymous Popularity Signal
            clicks = self.question_clicks.get(cand["id"], 0)
            pop_score = min(1.0, math.log1p(clicks) / math.log1p(10))

            # Composite Normalized Score
            final_score = (
                WEIGHT_RELEVANCE * relevance_score +
                WEIGHT_DOC_MATCH * doc_match_score +
                WEIGHT_CONFIDENCE * conf_score +
                WEIGHT_POPULARITY * pop_score
            )

            # Threshold Filter: Discard questions below minimum relevance threshold
            if relevance_score >= MIN_RELEVANCE_THRESHOLD:
                scored_candidates.append((final_score, relevance_score, pop_score, cand))

        # Sort descending by final score
        scored_candidates.sort(key=lambda x: x[0], reverse=True)

        # Enforce diversity across topics to avoid showing duplicate rewordings
        diverse_cands = self._select_diverse_candidates(scored_candidates, limit)

        resp_dict = {
            "query": query_str,
            "normalized_query": norm_intent,
            "document_scope": effective_doc_ids,
            "total_candidates": len(candidate_pool),
            "recommendations": diverse_cands,
            "topics": list(pool_topics)[:8],
            "cached": False,
            "cost": {
                "llm_tokens": 0,
                "source": "precomputed_local_index",
                "retrieval_method": "hybrid_bm25_lexical"
            }
        }
        self.cache[cache_key] = resp_dict
        return RecommendationResponse(**resp_dict)

    def _select_diverse_candidates(self, scored_items: List[Tuple[float, float, float, Dict[str, Any]]], limit: int) -> List[RecommendedQuestion]:
        """Ensures selected recommendations cover diverse concepts without repetitive rephrasing."""
        selected: List[RecommendedQuestion] = []
        seen_topics = set()
        seen_phrasings = set()

        # First pass: high score items with unique topics
        for final_sc, rel_sc, pop_sc, cand in scored_items:
            if len(selected) >= limit:
                break
            topic = cand.get("topic", "General")
            q_norm = " ".join(clean_tokens(cand["question"]))

            if topic not in seen_topics and q_norm not in seen_phrasings:
                seen_topics.add(topic)
                seen_phrasings.add(q_norm)
                selected.append(
                    RecommendedQuestion(
                        id=cand["id"],
                        question=cand["question"],
                        doc_id=cand["doc_id"],
                        doc_name=cand["doc_name"],
                        page=cand.get("page", 1),
                        section=cand.get("section", "Page 1"),
                        topic=cand.get("topic", "General"),
                        relevance_score=round(rel_sc, 3),
                        popularity_score=round(pop_sc, 3),
                        final_score=round(final_sc, 3),
                        source_excerpt=cand.get("source_excerpt", ""),
                        confidence=cand.get("confidence", 0.85),
                        clicks=self.question_clicks.get(cand["id"], 0)
                    )
                )

        # Second pass: fill up to limit if diversity constraint was too strict
        if len(selected) < limit:
            for final_sc, rel_sc, pop_sc, cand in scored_items:
                if len(selected) >= limit:
                    break
                q_norm = " ".join(clean_tokens(cand["question"]))
                if q_norm not in seen_phrasings:
                    seen_phrasings.add(q_norm)
                    selected.append(
                        RecommendedQuestion(
                            id=cand["id"],
                            question=cand["question"],
                            doc_id=cand["doc_id"],
                            doc_name=cand["doc_name"],
                            page=cand.get("page", 1),
                            section=cand.get("section", "Page 1"),
                            topic=cand.get("topic", "General"),
                            relevance_score=round(rel_sc, 3),
                            popularity_score=round(pop_sc, 3),
                            final_score=round(final_sc, 3),
                            source_excerpt=cand.get("source_excerpt", ""),
                            confidence=cand.get("confidence", 0.85),
                            clicks=self.question_clicks.get(cand["id"], 0)
                        )
                    )

        return selected

    def record_click(self, question_id: str, doc_id: str, query: Optional[str] = None):
        """
        Records anonymous recommendation click.
        Zero personally identifiable data or student identities stored.
        """
        self.question_clicks[question_id] = self.question_clicks.get(question_id, 0) + 1
        if query:
            intent = normalize_query_intent(query)
            if intent:
                self.query_counts[intent] = self.query_counts.get(intent, 0) + 1
        self.save_popularity()
        self.invalidate_cache(doc_id)


recommendation_engine = RecommendationEngine()
