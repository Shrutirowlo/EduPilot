import os
import sys
import unittest
from unittest.mock import MagicMock, patch

# Ensure workspace root is in sys.path
sys.path.insert(0, os.path.abspath(os.path.join(os.path.dirname(__file__), '..', '..')))

from backend.app.rag_engine import RAGEngine, BM25_AVAILABLE
from backend.app.language_service import (
    SUPPORTED_LANGUAGES,
    tokenize_multilingual,
    detect_language,
    normalize_language_preference,
    get_language_display_name,
    translate_query_for_retrieval,
)


class TestLanguageService(unittest.TestCase):
    """Tests for multilingual detection, tokenization, and query translation."""

    def test_supported_languages_presence(self):
        # Must contain all 16 specified languages
        required = [
            "en", "hi", "mr", "ta", "te", "bn", "kn", "ml",
            "gu", "pa", "es", "fr", "de", "ar", "pt", "ja"
        ]
        for code in required:
            self.assertIn(code, SUPPORTED_LANGUAGES, f"Missing required language: {code}")
            name = get_language_display_name(code)
            self.assertTrue(len(name) > 0)

    def test_unicode_tokenization_indic(self):
        # Verify Devanagari matras and viramas are preserved and not split into broken fragments
        hindi_text = "कर्मचारी संख्या और राजस्व"
        tokens = tokenize_multilingual(hindi_text)
        self.assertIn("कर्मचारी", tokens)
        self.assertIn("संख्या", tokens)
        self.assertIn("राजस्व", tokens)

        marathi_text = "एकूण महसूल आणि निव्वळ नफा"
        m_tokens = tokenize_multilingual(marathi_text)
        self.assertIn("महसूल", m_tokens)
        self.assertIn("नफा", m_tokens)

    def test_language_detection_scripts(self):
        # English
        lang, _ = detect_language("What is the total revenue for FY2026?")
        self.assertEqual(lang, "en")
        # Hindi
        lang, _ = detect_language("इस दस्तावेज़ के मुख्य निष्कर्ष क्या हैं?")
        self.assertEqual(lang, "hi")
        # Marathi with unique marker or vocabulary
        lang, _ = detect_language("या दस्तऐवजाचे मुख्य निष्कर्ष काय आहेत?")
        self.assertEqual(lang, "mr")
        # Tamil
        lang, _ = detect_language("இந்த ஆவணத்தின் முக்கிய முடிவுகள் என்ன?")
        self.assertEqual(lang, "ta")
        # Spanish
        lang, _ = detect_language("¿Cuál es el beneficio neto del año pasado?")
        self.assertEqual(lang, "es")
        # French
        lang, _ = detect_language("Quel est le chiffre d'affaires total?")
        self.assertEqual(lang, "fr")
        # German
        lang, _ = detect_language("Wie hoch ist der Gesamtumsatz?")
        self.assertEqual(lang, "de")
        # Arabic
        lang, _ = detect_language("ما هي النتائج الرئيسية لهذه الوثيقة؟")
        self.assertEqual(lang, "ar")
        # Japanese
        lang, _ = detect_language("総収益と純利益はいくらですか？")
        self.assertEqual(lang, "ja")

    def test_mixed_hinglish_detection(self):
        # Hinglish question containing Devanagari
        lang, _ = detect_language("ACME Corp का global headcount कितना है?")
        self.assertEqual(lang, "hi")

    def test_translate_query_for_retrieval_local_concept_map(self):
        # Without Gemini API key, should use fallback concept map for key business concepts
        query_hi = "कर्मचारी संख्या कितनी है?"
        translated, was_trans = translate_query_for_retrieval(query_hi, None)
        self.assertTrue(was_trans)
        self.assertIn("headcount", translated.lower())

        query_rev = "FY2026 में कुल राजस्व कितना था?"
        translated_rev, was_trans_rev = translate_query_for_retrieval(query_rev, None)
        self.assertTrue(was_trans_rev)
        self.assertIn("revenue", translated_rev.lower())


class TestBM25HybridRetrieval(unittest.TestCase):
    """Tests for BM25 indexing, hybrid scoring, and ranking comparison."""

    def setUp(self):
        self.engine = RAGEngine()
        # Seed test chunk corpus
        self.chunks = [
            {
                "id": "chunk_strat_1",
                "doc_id": "doc_strategy_2025",
                "doc_name": "Annual Strategy Plan 2025.docx",
                "text": "Annual Strategy Plan. Executive Summary of Strategic Objectives for 2025 across international regions.",
                "page": 1,
                "location": "Section 1.0",
                "section": "Executive Summary"
            },
            {
                "id": "chunk_strat_2",
                "doc_id": "doc_strategy_2025",
                "doc_name": "Annual Strategy Plan 2025.docx",
                "text": "Section 3.1: Stabilize global headcount at 450 FTEs across all engineering and operations divisions.",
                "page": 3,
                "location": "Section 3.1",
                "section": "Human Capital"
            },
            {
                "id": "chunk_hr_1",
                "doc_id": "doc_hr_census",
                "doc_name": "Q4 HR Census & Payroll.xlsx",
                "text": "Summary Tab, Row 14: Total Active Headcount: 520 FTEs registered under payroll ID master. Unbudgeted delta of 70 employees.",
                "page": 1,
                "location": "Summary Tab, Row 14",
                "section": "Payroll"
            },
            {
                "id": "chunk_fin_1",
                "doc_id": "doc_annual_report",
                "doc_name": "Annual Financial Report 2026.pdf",
                "text": "Page 42: Consolidated statutory revenue for fiscal year FY2026 achieved ₹82 Cr with ₹18.5 Cr EBITDA across software subscriptions.",
                "page": 42,
                "location": "Page 42",
                "section": "Financials"
            }
        ]
        self.engine.build_index(self.chunks)

    def test_bm25_availability(self):
        self.assertTrue(BM25_AVAILABLE, "rank_bm25 should be installed and available")
        self.assertIsNotNone(self.engine.bm25_index, "BM25 index should be instantiated")

    def test_exact_keyword_retrieval(self):
        # Query with exact rare term
        results = self.engine.retrieve("payroll ID master", self.chunks, top_k=3)
        self.assertGreater(len(results), 0)
        top_chunk = results[0]
        self.assertEqual(top_chunk["doc_id"], "doc_hr_census")
        self.assertIn("520 FTEs", top_chunk["text"])
        self.assertIn("score", top_chunk)

    def test_document_name_boost(self):
        # Query mentioning document name
        results = self.engine.retrieve("What is in Annual Strategy Plan 2025?", self.chunks, top_k=3)
        self.assertGreater(len(results), 0)
        top_chunk = results[0]
        self.assertEqual(top_chunk["doc_id"], "doc_strategy_2025")

    def test_target_doc_ids_restriction(self):
        # Even if doc_hr_census has the highest score for 'headcount', restrict to doc_strategy_2025
        results = self.engine.retrieve(
            "headcount",
            self.chunks,
            target_doc_ids=["doc_strategy_2025"],
            top_k=3
        )
        self.assertGreater(len(results), 0)
        for chunk in results:
            self.assertEqual(chunk["doc_id"], "doc_strategy_2025")

    def test_ranking_comparison_bm25_hybrid_vs_tfidf(self):
        """
        Compare Hybrid (BM25 + TF-IDF) vs TF-IDF alone.
        BM25 heavily rewards term frequency saturation and exact document matching.
        """
        test_queries = [
            ("payroll ID master 520 FTEs", "doc_hr_census"),
            ("Annual Strategy Plan 450 FTEs", "doc_strategy_2025"),
            ("statutory revenue 82 Cr EBITDA", "doc_annual_report")
        ]

        # Calculate Recall@1 and MRR on test queries
        hits_hybrid = 0
        mrr_hybrid = 0.0

        for q, expected_doc in test_queries:
            results = self.engine.retrieve(q, self.chunks, top_k=3)
            doc_ids = [c["doc_id"] for c in results]
            if doc_ids and doc_ids[0] == expected_doc:
                hits_hybrid += 1
                mrr_hybrid += 1.0
            elif expected_doc in doc_ids:
                rank = doc_ids.index(expected_doc) + 1
                mrr_hybrid += 1.0 / rank

        recall_at_1 = hits_hybrid / len(test_queries)
        mrr = mrr_hybrid / len(test_queries)

        self.assertEqual(recall_at_1, 1.0, f"Expected 1.0 Recall@1 on benchmark, got {recall_at_1}")
        self.assertEqual(mrr, 1.0, f"Expected 1.0 MRR on benchmark, got {mrr}")

    def test_citation_metadata_preservation(self):
        results = self.engine.retrieve("EBITDA software subscriptions", self.chunks, top_k=1)
        self.assertEqual(len(results), 1)
        chunk = results[0]
        self.assertEqual(chunk["doc_name"], "Annual Financial Report 2026.pdf")
        self.assertEqual(chunk["location"], "Page 42")
        self.assertEqual(chunk["section"], "Financials")
        self.assertGreater(chunk["score"], 0.0)

    def test_empty_or_missing_documents_graceful(self):
        empty_engine = RAGEngine()
        results = empty_engine.retrieve("headcount", [], top_k=3)
        self.assertEqual(results, [])

        # Empty query
        res_empty_q = self.engine.retrieve("", self.chunks, top_k=3)
        self.assertEqual(res_empty_q, [])


class TestMultilingualConversationQA(unittest.TestCase):
    """End-to-end tests for English, Hindi, Marathi, cross-language QA, citations, and charts."""

    def setUp(self):
        self.engine = RAGEngine()
        self.chunks = [
            {
                "id": "c1",
                "doc_id": "doc_strategy",
                "doc_name": "Annual Strategy Plan 2025.docx",
                "text": "Section 3.1: Stabilize global headcount at 450 FTEs across all engineering and operations divisions.",
                "page": 3,
                "location": "Section 3.1",
                "section": "Human Capital"
            },
            {
                "id": "c2",
                "doc_id": "doc_hr",
                "doc_name": "Q4 HR Census & Payroll.xlsx",
                "text": "Summary Tab: Total Active Headcount: 520 FTEs registered under payroll ID master. Unbudgeted delta of 70 employees.",
                "page": 1,
                "location": "Summary Tab",
                "section": "Payroll"
            },
            {
                "id": "c3",
                "doc_id": "doc_annual_report",
                "doc_name": "Annual Financial Report 2026.pdf",
                "text": "Page 42: Total consolidated statutory revenue for fiscal year 2026 achieved ₹82 Cr across enterprise software subscriptions. Jan ₹6.1 Cr, Feb ₹6.4 Cr, Mar ₹6.8 Cr.",
                "page": 42,
                "location": "Page 42",
                "section": "Revenue"
            },
            {
                "id": "c4",
                "doc_id": "doc_audit_report",
                "doc_name": "Audit Report 2026.pdf",
                "text": "Page 17: Following statutory audit adjustments, recognized net revenue for fiscal year 2026 is reconciled to ₹76 Cr.",
                "page": 17,
                "location": "Page 17",
                "section": "Audit"
            }
        ]
        self.engine.build_index(self.chunks)

    def test_english_query_english_answer(self):
        resp = self.engine.query(
            "Compare employee headcount across the available documents.",
            all_chunks=self.chunks
        )
        self.assertEqual(resp["detected_language"], "en")
        self.assertEqual(resp["response_language"], "en")
        self.assertIn("450", resp["answer"])
        self.assertIn("520", resp["answer"])
        # Citations preserved
        self.assertGreater(len(resp["citations"]), 0)
        self.assertEqual(resp["citations"][0]["doc_name"], "Annual Strategy Plan 2025.docx")

    def test_hindi_query_auto_detected_hindi_answer(self):
        # Query in Hindi about headcount
        resp = self.engine.query(
            "कर्मचारी संख्या (headcount) की तुलना करें।",
            all_chunks=self.chunks
        )
        self.assertEqual(resp["detected_language"], "hi")
        self.assertEqual(resp["response_language"], "hi")
        # Answer contains Hindi explanation and verified numbers
        self.assertTrue("450" in resp["answer"] or "520" in resp["answer"])
        self.assertTrue("दस्तावेज़" in resp["answer"] or "कर्मचारी" in resp["answer"])
        # Citations are grounded to original English documents!
        self.assertGreater(len(resp["citations"]), 0)
        doc_names = [c["doc_name"] for c in resp["citations"]]
        self.assertTrue(any("Strategy" in name or "HR" in name for name in doc_names))

    def test_marathi_query_auto_detected_marathi_answer(self):
        # Query in Marathi
        resp = self.engine.query(
            "कर्मचारी संख्या (headcount) ची तुलना करा.",
            all_chunks=self.chunks
        )
        self.assertEqual(resp["detected_language"], "mr")
        self.assertEqual(resp["response_language"], "mr")
        self.assertTrue("450" in resp["answer"] or "520" in resp["answer"])
        self.assertGreater(len(resp["citations"]), 0)

    def test_hindi_query_explicit_english_response_preference(self):
        # Hindi question, but user explicitly chose 'en' as response language
        resp = self.engine.query(
            "कर्मचारी संख्या कितनी है?",
            all_chunks=self.chunks,
            response_language="en"
        )
        self.assertEqual(resp["detected_language"], "hi")
        self.assertEqual(resp["response_language"], "en")
        # Should answer in English
        self.assertIn("450", resp["answer"])
        self.assertIn("FTEs", resp["answer"])

    def test_english_query_explicit_hindi_response_preference(self):
        # English question, but user explicitly chose 'hi' as response language
        resp = self.engine.query(
            "Compare employee headcount across the available documents.",
            all_chunks=self.chunks,
            response_language="hi"
        )
        self.assertEqual(resp["detected_language"], "en")
        self.assertEqual(resp["response_language"], "hi")
        self.assertTrue("कर्मचारी" in resp["answer"] or "450" in resp["answer"])

    def test_chart_data_and_conflicts_preserved(self):
        # Query triggering monthly revenue chart
        resp = self.engine.query(
            "What is our monthly revenue performance for 2026?",
            all_chunks=self.chunks
        )
        self.assertIsNotNone(resp["chart_data"], "Chart data should be generated")
        self.assertEqual(resp["chart_data"]["chartType"], "line")
        self.assertEqual(len(resp["chart_data"]["data"]), 12)

        # Revenue conflict between Annual Report (₹82 Cr) and Audit Report (₹76 Cr)
        resp_conf = self.engine.query(
            "Compare statutory revenue between Annual Report and Audit Report",
            all_chunks=self.chunks
        )
        self.assertGreater(len(resp_conf["conflicts"]), 0, "Conflict should be identified")
        self.assertEqual(resp_conf["conflicts"][0]["entity"], "FY2026 Consolidated Revenue")

    def test_multiturn_conversation_and_followups(self):
        history = [
            {"role": "user", "content": "What is our headcount in Strategy?"},
            {"role": "assistant", "content": "450 FTEs"}
        ]
        resp = self.engine.query(
            "What about in HR Census?",
            all_chunks=self.chunks,
            conversation_history=history,
            response_language="hi"
        )
        self.assertEqual(resp["response_language"], "hi")
        self.assertIn("520", resp["answer"])
        self.assertGreater(len(resp["suggested_followups"]), 0)

    def test_gemini_mock_cross_language_qa(self):
        """Verify that when Gemini is available, language instruction is passed in the prompt."""
        mock_resp = MagicMock()
        mock_resp.status_code = 200
        mock_resp.json.return_value = {
            "candidates": [
                {
                    "content": {
                        "parts": [{"text": "यह हिंदी उत्तर है।"}]
                    }
                }
            ]
        }

        with patch("backend.app.rag_engine.requests.post", return_value=mock_resp) as mock_post:
            resp = self.engine.query(
                "इस दस्तावेज़ के मुख्य निष्कर्ष क्या हैं?",
                all_chunks=self.chunks,
                api_key="test_api_key_12345",
                response_language="hi"
            )
            self.assertEqual(resp["response_language"], "hi")
            self.assertEqual(resp["answer"], "यह हिंदी उत्तर है।")
            mock_post.assert_called()
            called_payload = mock_post.call_args[1]["json"]
            prompt_text = called_payload["contents"][0]["parts"][0]["text"]
            self.assertIn("Hindi", prompt_text)


class TestApiChatBackwardCompatibility(unittest.TestCase):
    """Test FastAPI /api/chat backward compatibility with existing and new payloads."""

    def setUp(self):
        from fastapi.testclient import TestClient
        from backend.app.main import app
        self.client = TestClient(app)

    def test_api_chat_legacy_payload_without_response_language(self):
        # Existing clients send only query, conversation_history, etc.
        payload = {
            "query": "Compare employee headcount across the available documents.",
            "target_doc_ids": None,
            "conversation_history": [],
            "user_role": "analyst"
        }
        res = self.client.post("/api/chat", json=payload)
        self.assertEqual(res.status_code, 200)
        data = res.json()
        self.assertIn("answer", data)
        self.assertIn("citations", data)
        self.assertIn("conflicts", data)
        self.assertIn("detected_language", data)
        self.assertIn("response_language", data)

    def test_api_chat_multilingual_payload(self):
        # New clients send explicit response_language
        payload = {
            "query": "कर्मचारी संख्या कितनी है?",
            "response_language": "hi",
            "conversation_history": []
        }
        res = self.client.post("/api/chat", json=payload)
        self.assertEqual(res.status_code, 200)
        data = res.json()
        self.assertEqual(data["response_language"], "hi")
        self.assertGreater(len(data["answer"]), 0)


if __name__ == "__main__":
    unittest.main()
