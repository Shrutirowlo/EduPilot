import re
import os
import requests
from typing import Tuple, Optional, Dict, Any, List

# Supported languages metadata
SUPPORTED_LANGUAGES = {
    "en": {"code": "en", "name": "English", "native": "English", "speech_lang": "en-US"},
    "hi": {"code": "hi", "name": "Hindi", "native": "हिंदी", "speech_lang": "hi-IN"},
    "mr": {"code": "mr", "name": "Marathi", "native": "मराठी", "speech_lang": "mr-IN"},
    "ta": {"code": "ta", "name": "Tamil", "native": "தமிழ்", "speech_lang": "ta-IN"},
    "te": {"code": "te", "name": "Telugu", "native": "తెలుగు", "speech_lang": "te-IN"},
    "bn": {"code": "bn", "name": "Bengali", "native": "বাংলা", "speech_lang": "bn-IN"},
    "kn": {"code": "kn", "name": "Kannada", "native": "ಕನ್ನಡ", "speech_lang": "kn-IN"},
    "ml": {"code": "ml", "name": "Malayalam", "native": "മലയാളം", "speech_lang": "ml-IN"},
    "gu": {"code": "gu", "name": "Gujarati", "native": "ગુજરાતી", "speech_lang": "gu-IN"},
    "pa": {"code": "pa", "name": "Punjabi", "native": "ਪੰਜਾਬੀ", "speech_lang": "pa-IN"},
    "es": {"code": "es", "name": "Spanish", "native": "Español", "speech_lang": "es-ES"},
    "fr": {"code": "fr", "name": "French", "native": "Français", "speech_lang": "fr-FR"},
    "de": {"code": "de", "name": "German", "native": "Deutsch", "speech_lang": "de-DE"},
    "ar": {"code": "ar", "name": "Arabic", "native": "العربية", "speech_lang": "ar-SA"},
    "pt": {"code": "pt", "name": "Portuguese", "native": "Português", "speech_lang": "pt-PT"},
    "ja": {"code": "ja", "name": "Japanese", "native": "日本語", "speech_lang": "ja-JP"},
}

LANGUAGE_ALIASES = {
    "english": "en", "en": "en",
    "hindi": "hi", "hi": "hi", "hindustani": "hi",
    "marathi": "mr", "mr": "mr",
    "tamil": "ta", "ta": "ta",
    "telugu": "te", "te": "te",
    "bengali": "bn", "bn": "bn", "bangla": "bn",
    "kannada": "kn", "kn": "kn",
    "malayalam": "ml", "ml": "ml",
    "gujarati": "gu", "gu": "gu",
    "punjabi": "pa", "pa": "pa",
    "spanish": "es", "es": "es", "castilian": "es", "castellano": "es",
    "french": "fr", "fr": "fr", "francais": "fr",
    "german": "de", "de": "de", "deutsch": "de",
    "arabic": "ar", "ar": "ar",
    "portuguese": "pt", "pt": "pt", "portugues": "pt",
    "japanese": "ja", "ja": "ja", "nihongo": "ja",
}

# Distinguishing markers for Devanagari script: Marathi vs Hindi
MARATHI_MARKERS = {
    "आहे", "नाही", "आहेत", "करणे", "झाले", "काय", "कधी", "किती", "ओळी", "कवि", "कवी",
    "कवितेत", "दस्तऐवज", "सांगा", "द्या", "आम्हास", "बोलतो", "ऐकतो", "मराठी", "म्हटले",
    "मधील", "कोण", "कशात", "पाहिजे", "वारसा", "आणि", "हे", "ती", "ते", "त्यांचे",
    "यांचे", "होते", "होती", "केले", "केली", "करा", "बघू", "लिहिले", "वाक्ये", "संख्या",
    "लाभले", "भाग्य", "रुजवू", "फुलवू", "गोडवा", "फार", "मऊ", "शब्दांना", "धार", "कळते"
}

HINDI_MARKERS = {
    "है", "हैं", "था", "थी", "थे", "क्या", "क्यों", "कैसे", "किस", "कहाँ", "कहा",
    "किए", "करने", "में", "का", "के", "की", "को", "से", "पर", "और", "यह", "वह",
    "होगा", "सकता", "सकते", "सकती", "बताइए", "दीजिए", "दस्तावेज़", "निष्कर्ष", "बारे",
    "बताओ", "दस्तावेज", "मुख्य", "कितना", "कितने", "कितनी", "जानकारी", "प्राप्त", "हस्ताक्षर",
    "विवरण", "दीजिये", "करें", "सकें"
}

# Common stop words / function words for Latin-based languages
SPANISH_WORDS = {
    "que", "qué", "cómo", "cuál", "cuáles", "de", "el", "la", "los", "las", "en", "es",
    "son", "resumen", "documento", "por", "para", "cuántas", "cuántos", "cuánto", "sobre",
    "este", "esta", "estos", "estas", "con", "del", "al", "hay", "tiene", "tienen"
}

FRENCH_WORDS = {
    "que", "quel", "quelle", "quels", "quelles", "est", "sont", "le", "la", "les", "dans",
    "du", "des", "pour", "résumé", "document", "combien", "pourquoi", "comment", "sur",
    "avec", "ce", "cette", "ces", "dans", "un", "une", "qui", "qu'est-ce"
}

GERMAN_WORDS = {
    "was", "wie", "wer", "warum", "ist", "sind", "der", "die", "das", "und", "im", "in",
    "für", "zusammenfassung", "dokument", "wieviele", "wieviel", "über", "dieses", "dieser",
    "diese", "mit", "von", "den", "dem", "nicht", "welche", "welcher", "welches", "gibt"
}

PORTUGUESE_WORDS = {
    "que", "qual", "quais", "como", "o", "a", "os", "as", "em", "de", "para", "resumo",
    "documento", "quantos", "quantas", "quanto", "está", "estão", "são", "com", "do", "da",
    "dos", "das", "este", "esta", "estes", "estas", "sobre", "tem", "têm"
}

# Local bilingual query translations for key enterprise & document concepts
LOCAL_TRANSLATION_MAP = {
    # Marathi concepts -> English search terms
    "निष्कर्ष": "conclusions findings summary",
    "मुख्य": "key main primary",
    "दस्तावेज़": "document report",
    "दस्तऐवज": "document report",
    "ओळी": "lines line count",
    "ओळींची संख्या": "line count total lines",
    "किती ओळी": "how many lines count",
    "कविता": "poem verse poetry",
    "कवी": "poet author scribe",
    "लेखक": "author scribe written by",
    "कर्मचारी": "headcount workforce employees fte",
    "कर्मचाऱ्यांची संख्या": "employee headcount workforce",
    "महसूल": "revenue financial profit margins",
    "राजस्व": "revenue financial profit earnings",
    "समस्या": "problem statement track objective",
    "उद्देश": "objective goal purpose",
    "आवश्यकता": "requirements specifications criteria",
    "तारीख": "date celebrated anniversary",
    "दिवस": "day celebrated pride day",
    "तफावत": "discrepancy conflict difference variance",
    "फरक": "difference discrepancy conflict",
    "संक्षिप्त": "summary concise overview",
    "सारांश": "summary gist overview",
    "गोषवारा": "summary synopsis brief overview",
    # Hindi concepts
    "संख्या": "count number total",
    "कितने": "how many count total",
    "कर्मचारियों": "employees workforce headcount",
    "विवाद": "conflict discrepancy contradiction",
    "अंतर": "difference variance discrepancy",
}


def tokenize_multilingual(text: str) -> List[str]:
    """
    Multilingual tokenizer that cleanly handles Latin, Devanagari, Dravidian,
    Arabic, and CJK characters by preserving Unicode combining characters, matras,
    and viramas within words.
    """
    if not text:
        return []
    # Replace punctuation characters with spaces while preserving word constituent characters
    cleaned = re.sub(r'[\s\.,\/#!$%\^&\*;:{}=\-_`~()\[\]\'\"?<>।॥|\\+]+', ' ', text)
    return [w.lower() for w in cleaned.split() if w]


def detect_language(text: str, fallback: str = "en") -> Tuple[str, float]:
    """
    Accurately and deterministically detects the language of a user message.
    Preserves Unicode text and handles code-switching, short questions,
    and Indic script nuances (such as distinguishing Hindi from Marathi).
    Returns (lang_code, confidence).
    """
    if not text or not text.strip():
        return (fallback, 0.0)

    clean_text = text.strip()
    words = tokenize_multilingual(clean_text)
    chars = list(clean_text)

    # 1. Check Unicode Scripts
    script_counts = {
        "devanagari": 0,
        "tamil": 0,
        "telugu": 0,
        "kannada": 0,
        "malayalam": 0,
        "bengali": 0,
        "gujarati": 0,
        "gurmukhi": 0,
        "arabic": 0,
        "japanese": 0,
        "latin": 0
    }

    for ch in chars:
        cp = ord(ch)
        if 0x0900 <= cp <= 0x097F:
            script_counts["devanagari"] += 1
        elif 0x0B80 <= cp <= 0x0BFF:
            script_counts["tamil"] += 1
        elif 0x0C00 <= cp <= 0x0C7F:
            script_counts["telugu"] += 1
        elif 0x0C80 <= cp <= 0x0CFF:
            script_counts["kannada"] += 1
        elif 0x0D00 <= cp <= 0x0D7F:
            script_counts["malayalam"] += 1
        elif 0x0980 <= cp <= 0x09FF:
            script_counts["bengali"] += 1
        elif 0x0A80 <= cp <= 0x0AFF:
            script_counts["gujarati"] += 1
        elif 0x0A00 <= cp <= 0x0A7F:
            script_counts["gurmukhi"] += 1
        elif 0x0600 <= cp <= 0x06FF:
            script_counts["arabic"] += 1
        elif (0x3040 <= cp <= 0x30FF) or (0x4E00 <= cp <= 0x9FFF):
            script_counts["japanese"] += 1
        elif ('a' <= ch <= 'z') or ('A' <= ch <= 'Z') or (0x00C0 <= cp <= 0x024F):
            script_counts["latin"] += 1

    total_alpha = sum(script_counts.values())
    if total_alpha == 0:
        return (fallback, 0.5)

    # Direct script-to-language mappings for single-language scripts
    if script_counts["tamil"] / total_alpha > 0.2:
        return ("ta", 0.98)
    if script_counts["telugu"] / total_alpha > 0.2:
        return ("te", 0.98)
    if script_counts["kannada"] / total_alpha > 0.2:
        return ("kn", 0.98)
    if script_counts["malayalam"] / total_alpha > 0.2:
        return ("ml", 0.98)
    if script_counts["bengali"] / total_alpha > 0.2:
        return ("bn", 0.98)
    if script_counts["gujarati"] / total_alpha > 0.2:
        return ("gu", 0.98)
    if script_counts["gurmukhi"] / total_alpha > 0.2:
        return ("pa", 0.98)
    if script_counts["arabic"] / total_alpha > 0.2:
        return ("ar", 0.98)
    if script_counts["japanese"] / total_alpha > 0.2:
        return ("ja", 0.98)

    # Devanagari discriminator: Hindi vs Marathi
    if script_counts["devanagari"] / total_alpha > 0.25:
        # Check for Marathi unique character ळ (U+0933)
        if '\u0933' in clean_text:
            return ("mr", 0.99)

        marathi_hits = sum(1 for w in words if w in MARATHI_MARKERS)
        hindi_hits = sum(1 for w in words if w in HINDI_MARKERS)

        if marathi_hits > hindi_hits:
            return ("mr", 0.95)
        elif hindi_hits > marathi_hits:
            return ("hi", 0.95)
        else:
            # Check substrings/character patterns
            if any(term in clean_text for term in ["आहे", "नाही", "किती", "ओळी", "कशा", "सांगा", "कविते", "मराठी", "बोलतो", "ऐकतो"]):
                return ("mr", 0.90)
            if any(term in clean_text for term in ["है", "क्या", "बताओ", "दीजिए", "निष्कर्ष", "दस्तावेज़", "बारे"]):
                return ("hi", 0.90)
            # Default Devanagari to Hindi
            return ("hi", 0.80)

    # Latin Script analysis: Spanish, French, German, Portuguese vs English
    if script_counts["latin"] / total_alpha > 0.3:
        word_set = set(words)
        
        # Check specific diacritics
        has_spanish_diacritics = any(c in clean_text for c in ['ñ', '¿', '¡'])
        has_french_diacritics = any(c in clean_text for c in ['ç', 'œ', 'ù']) or ('est-ce' in clean_text.lower())
        has_german_diacritics = any(c in clean_text for c in ['ä', 'ö', 'ü', 'ß'])
        has_portuguese_diacritics = any(c in clean_text for c in ['ã', 'õ'])

        es_score = len(word_set & SPANISH_WORDS) + (3 if has_spanish_diacritics else 0)
        fr_score = len(word_set & FRENCH_WORDS) + (3 if has_french_diacritics else 0)
        de_score = len(word_set & GERMAN_WORDS) + (3 if has_german_diacritics else 0)
        pt_score = len(word_set & PORTUGUESE_WORDS) + (3 if has_portuguese_diacritics else 0)

        scores = [("es", es_score), ("fr", fr_score), ("de", de_score), ("pt", pt_score)]
        best_lang, best_score = max(scores, key=lambda x: x[1])

        if best_score >= 1:
            return (best_lang, 0.90)

        # Default Latin to English
        return ("en", 0.95)

    return (fallback, 0.5)


def normalize_language_preference(pref: Optional[str]) -> str:
    """
    Normalizes a language preference (e.g. 'auto', 'Hindi', 'hi', 'Marathi', etc.)
    Returns canonical code or 'auto' or original title-cased custom language.
    """
    if not pref or pref.strip().lower() in ["auto", "auto-detect", "detect", "default"]:
        return "auto"

    p = pref.strip().lower()
    if p in LANGUAGE_ALIASES:
        return LANGUAGE_ALIASES[p]

    if p in SUPPORTED_LANGUAGES:
        return p

    # If user entered an arbitrary custom language name (e.g. "Italian", "Russian")
    return pref.strip().title()


def get_language_display_name(lang_code_or_name: str) -> str:
    """
    Returns the user-friendly human readable language name.
    """
    if not lang_code_or_name or lang_code_or_name.lower() == "auto":
        return "Auto-detect"

    code = lang_code_or_name.lower()
    if code in SUPPORTED_LANGUAGES:
        return SUPPORTED_LANGUAGES[code]["name"]

    if code in LANGUAGE_ALIASES:
        c = LANGUAGE_ALIASES[code]
        return SUPPORTED_LANGUAGES[c]["name"]

    return lang_code_or_name.title()


def get_speech_recognition_language(lang_code: str) -> str:
    """
    Returns the BCP-47 speech recognition tag (e.g. 'hi-IN', 'mr-IN', 'en-US').
    """
    code = normalize_language_preference(lang_code)
    if code in SUPPORTED_LANGUAGES:
        return SUPPORTED_LANGUAGES[code]["speech_lang"]
    return "en-US"


def translate_query_for_retrieval(
    query: str,
    source_lang: str,
    target_lang: str = "en",
    api_key: Optional[str] = None
) -> Tuple[str, bool]:
    """
    Translates or normalizes the query into the document target language (typically English)
    solely for search and retrieval.
    Returns (retrieval_query, was_translated).
    Does NOT replace the original query in conversation history or citations.
    """
    if not query or not query.strip():
        return (query, False)

    # If source and target are the same, no translation is needed
    if source_lang == target_lang or (source_lang == "en" and target_lang == "en"):
        return (query, False)

    # If Gemini API key is configured, use Gemini for high-accuracy translation
    effective_api_key = (api_key and api_key.strip()) or os.environ.get("GEMINI_API_KEY") or os.environ.get("GOOGLE_API_KEY")
    if effective_api_key and effective_api_key.strip():
        models_to_try = [
            "gemini-1.5-flash",
            "gemini-2.5-flash",
            "gemini-flash-latest"
        ]
        prompt = (
            f"Translate the following user question from {get_language_display_name(source_lang)} into concise English "
            "search keywords for document information retrieval. Preserve proper names, company names, numbers, and technical terms. "
            "Return ONLY the English translated text without quotes or explanations.\n\n"
            f"Question: {query}"
        )
        payload = {
            "contents": [{"parts": [{"text": prompt}]}],
            "generationConfig": {"temperature": 0.1, "maxOutputTokens": 100}
        }
        for model in models_to_try:
            url = f"https://generativelanguage.googleapis.com/v1beta/models/{model}:generateContent?key={effective_api_key.strip()}"
            try:
                resp = requests.post(url, json=payload, headers={"Content-Type": "application/json"}, timeout=3.0)
                if resp.status_code == 200:
                    data = resp.json()
                    candidates = data.get("candidates", [])
                    if candidates:
                        parts = candidates[0].get("content", {}).get("parts", [])
                        if parts and parts[0].get("text"):
                            translated = parts[0]["text"].strip()
                            if translated:
                                return (translated, True)
            except Exception as e:
                print(f"Gemini translation attempt with {model} failed: {e}")

    # Fallback to local bilingual concept expansion
    tokens = tokenize_multilingual(query)
    translated_tokens = []
    has_local_hit = False
    for token in tokens:
        if token in LOCAL_TRANSLATION_MAP:
            translated_tokens.append(LOCAL_TRANSLATION_MAP[token])
            has_local_hit = True
        else:
            translated_tokens.append(token)

    if has_local_hit:
        return (" ".join(translated_tokens), True)

    # Return original query if no translation available
    return (query, False)
