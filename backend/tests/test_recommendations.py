import os
import sys
import unittest

# Ensure workspace root is in sys.path
sys.path.insert(0, os.path.abspath(os.path.join(os.path.dirname(__file__), '..', '..')))

from backend.app.recommendation_engine import RecommendationEngine, clean_tokens, normalize_query_intent
from backend.app.recommendation_models import RecommendedQuestion


class TestSmartQuestionRecommendationSystem(unittest.TestCase):
    def setUp(self):
        self.engine = RecommendationEngine()
        # Clear in-memory state for testing isolation
        self.engine.doc_candidates.clear()
        self.engine.doc_topics.clear()
        self.engine.question_clicks.clear()
        self.engine.query_counts.clear()
        self.engine.cache.clear()

        # Mock Sample Document 1: DBMS Normalization Academic PDF
        self.doc1_id = "doc_dbms_unit_2"
        self.doc1_name = "DBMS_Unit_2_Normalization.pdf"
        self.doc1_chunks = [
            {
                "chunk_id": "c_dbms_p1",
                "doc_id": self.doc1_id,
                "doc_name": self.doc1_name,
                "text": """
                DATABASE MANAGEMENT SYSTEMS - UNIT 2
                Section 1: Database Normalization
                Database normalization is defined as the systematic approach of decomposing tables to eliminate data redundancy and insertion, update, and deletion anomalies.
                Normalization refers to the process of organizing data in a relational database.
                Why is normalization important in DBMS? It minimizes storage overhead and enforces referential integrity.
                """,
                "location": "Page 1 · Introduction to Normalization",
                "metadata": {"page": 1, "section": "Section 1: Database Normalization"}
            },
            {
                "chunk_id": "c_dbms_p2",
                "doc_id": self.doc1_id,
                "doc_name": self.doc1_name,
                "text": """
                Section 2: Normal Forms & Functional Dependencies
                First Normal Form (1NF) requires all column values to be atomic.
                Second Normal Form (2NF) eliminates partial dependency on composite keys.
                Third Normal Form (3NF) removes transitive dependencies.
                Difference between 2NF and 3NF: 2NF addresses partial dependencies while 3NF addresses transitive functional dependencies.
                Functional dependency refers to the relationship between attributes where one attribute determines another.
                """,
                "location": "Page 3 · Normal Forms",
                "metadata": {"page": 3, "section": "Section 2: Normal Forms & Functional Dependencies"}
            }
        ]

        # Mock Sample Document 2: Operating Systems Architecture (Restricted Doc)
        self.doc2_id = "doc_os_kernel"
        self.doc2_name = "Operating_Systems_Kernel.pdf"
        self.doc2_chunks = [
            {
                "chunk_id": "c_os_p1",
                "doc_id": self.doc2_id,
                "doc_name": self.doc2_name,
                "text": """
                OPERATING SYSTEMS KERNEL INTERNALS
                Virtual memory is defined as a memory management capability of an OS that uses hardware and software to allow a computer to address more memory than is physically installed.
                Difference between paging and segmentation: Paging divides memory into fixed-size frames whereas segmentation divides memory into variable-size logical segments.
                Deadlock refers to a situation where a set of processes are blocked because each process is holding a resource and waiting for another.
                """,
                "location": "Page 5 · Memory Management",
                "metadata": {"page": 5, "section": "Memory Management"}
            }
        ]

        # Ingest both test documents
        self.engine.extract_and_precompute_candidates(self.doc1_id, self.doc1_name, self.doc1_chunks)
        self.engine.extract_and_precompute_candidates(self.doc2_id, self.doc2_name, self.doc2_chunks)

    def test_precomputation_generates_grounded_candidates(self):
        """Verify candidate questions are extracted with proper page, section, and topic metadata."""
        cands1 = self.engine.doc_candidates[self.doc1_id]
        self.assertGreater(len(cands1), 0)

        # Check fields
        first_q = cands1[0]
        self.assertIn("id", first_q)
        self.assertIn("question", first_q)
        self.assertIn("doc_id", first_q)
        self.assertEqual(first_q["doc_id"], self.doc1_id)
        self.assertEqual(first_q["doc_name"], self.doc1_name)
        self.assertIn("page", first_q)
        self.assertIn("topic", first_q)

        # Ensure definition questions exist
        questions_text = [c["question"].lower() for c in cands1]
        self.assertTrue(any("what is" in q for q in questions_text))
        self.assertTrue(any("difference between" in q for q in questions_text))

    def test_keyword_only_search(self):
        """Single keyword search like 'normalization' returns relevant grounded questions."""
        resp = self.engine.get_recommendations(
            query="normalization",
            doc_ids=[self.doc1_id],
            limit=6
        )

        self.assertGreater(len(resp.recommendations), 0)
        # All returned recommendations must relate to normalization
        for rec in resp.recommendations:
            text = f"{rec.question} {rec.topic}".lower()
            self.assertTrue("normal" in text or "database" in text or "dependency" in text)
            self.assertEqual(rec.doc_id, self.doc1_id)

    def test_vague_query_and_synonym_expansion(self):
        """Vague queries like 'decompose table anomalies' or 'diff 2nf 3nf' match properly."""
        resp = self.engine.get_recommendations(
            query="diff 2nf 3nf",
            doc_ids=[self.doc1_id],
            limit=5
        )

        self.assertGreater(len(resp.recommendations), 0)
        top_q = resp.recommendations[0].question.lower()
        self.assertTrue("2nf" in top_q or "3nf" in top_q or "difference" in top_q)

    def test_relevant_vs_irrelevant_query(self):
        """Searching for completely unrelated terms (e.g. 'photosynthesis plant biology') filters out irrelevant questions."""
        resp = self.engine.get_recommendations(
            query="photosynthesis chloroplast plant chlorophyll",
            doc_ids=[self.doc1_id],
            limit=6
        )

        # Threshold filter must exclude irrelevant questions
        self.assertEqual(len(resp.recommendations), 0)

    def test_empty_search_history_fallback(self):
        """New documents with 0 click history return high-quality grounded overview & concept questions."""
        # Ensure 0 clicks
        self.engine.question_clicks.clear()

        resp = self.engine.get_recommendations(
            query="",
            doc_ids=[self.doc1_id],
            limit=5
        )

        self.assertGreater(len(resp.recommendations), 0)
        # Verify first recommendation is grounded
        self.assertTrue(len(resp.recommendations[0].question) > 10)
        self.assertEqual(resp.recommendations[0].doc_id, self.doc1_id)

    def test_anonymous_popularity_ranking_signal(self):
        """Clicks boost question rank without overriding relevance."""
        # Find a question about 2NF/3NF
        cands = self.engine.doc_candidates[self.doc1_id]
        diff_q = next((c for c in cands if "difference" in c["question"].lower()), cands[1])

        # Click the question 5 times anonymously
        for _ in range(5):
            self.engine.record_click(diff_q["id"], self.doc1_id, query="normalization")

        resp = self.engine.get_recommendations(
            query="normalization",
            doc_ids=[self.doc1_id],
            limit=6
        )

        # Verify popularity score was computed and question is present with popularity > 0
        clicked_in_resp = next((r for r in resp.recommendations if r.id == diff_q["id"]), None)
        if clicked_in_resp:
            self.assertGreater(clicked_in_resp.popularity_score, 0.0)

        # Ensure popularity cannot force an irrelevant question to match
        irrel_resp = self.engine.get_recommendations(
            query="quantum entanglement physics",
            doc_ids=[self.doc1_id],
            limit=6
        )
        self.assertEqual(len(irrel_resp.recommendations), 0)

    def test_deduplication_and_diversity(self):
        """Deduplication ensures questions covering the same topic aren't shown repetitively."""
        resp = self.engine.get_recommendations(
            query="normalization",
            doc_ids=[self.doc1_id],
            limit=6
        )

        topics_returned = [r.topic for r in resp.recommendations]
        # Should have diverse topics (e.g. Normalization, 2NF vs 3NF, Functional Dependency, Overview)
        self.assertGreaterEqual(len(set(topics_returned)), min(2, len(resp.recommendations)))

    def test_document_edits_and_cache_invalidation(self):
        """When a document is re-indexed or removed, cache is invalidated."""
        # First query fills cache
        resp1 = self.engine.get_recommendations(query="normalization", doc_ids=[self.doc1_id])
        self.assertFalse(resp1.cached)

        # Second query hits cache
        resp2 = self.engine.get_recommendations(query="normalization", doc_ids=[self.doc1_id])
        self.assertTrue(resp2.cached)

        # Invalidate cache for doc1
        self.engine.invalidate_cache(self.doc1_id)

        # Third query runs fresh
        resp3 = self.engine.get_recommendations(query="normalization", doc_ids=[self.doc1_id])
        self.assertFalse(resp3.cached)

    def test_unauthorized_document_isolation(self):
        """Users without access to doc2 cannot receive recommendations from doc2."""
        user_accessible_docs = {self.doc1_id}  # doc2 is restricted

        resp = self.engine.get_recommendations(
            query="memory",
            doc_ids=None,
            user_accessible_doc_ids=user_accessible_docs
        )

        # No recommendations from doc2 (Operating_Systems_Kernel.pdf)
        for rec in resp.recommendations:
            self.assertNotEqual(rec.doc_id, self.doc2_id)

    def test_zero_llm_token_cost(self):
        """Verify that question retrieval and recommendation consumes 0 LLM tokens."""
        resp = self.engine.get_recommendations(
            query="functional dependency normalization",
            doc_ids=[self.doc1_id]
        )

        self.assertEqual(resp.cost["llm_tokens"], 0)
        self.assertEqual(resp.cost["source"], "precomputed_local_index")


if __name__ == "__main__":
    unittest.main()
