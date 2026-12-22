import os
import json
import base64
import hashlib
import secrets
import time
import requests
from datetime import datetime, date, timedelta
from typing import Dict, Any, Optional, Tuple, List

from cryptography.fernet import Fernet
from backend.app.deadline_models import Deadline, ConfirmedDeadline


# Dedicated narrow scope: Strictly manages app-created secondary calendars only
GOOGLE_CALENDAR_APP_CREATED_SCOPE = "https://www.googleapis.com/auth/calendar.app.created"
GOOGLE_AUTH_ENDPOINT = "https://accounts.google.com/o/oauth2/v2/auth"
GOOGLE_TOKEN_ENDPOINT = "https://oauth2.googleapis.com/token"
GOOGLE_REVOKE_ENDPOINT = "https://oauth2.googleapis.com/revoke"
GOOGLE_CALENDAR_API_BASE = "https://www.googleapis.com/calendar/v3"

TOKEN_STORAGE_PATH = os.path.join(os.path.dirname(__file__), "..", "data", "calendar_tokens.json")


class GoogleCalendarService:
    def __init__(self):
        self._ensure_storage_dir()
        self._fernet = self._init_encryption_engine()
        self.pending_states: Dict[str, Dict[str, Any]] = {}

    def _ensure_storage_dir(self):
        storage_dir = os.path.dirname(TOKEN_STORAGE_PATH)
        if not os.path.exists(storage_dir):
            os.makedirs(storage_dir, exist_ok=True)

    def _init_encryption_engine(self) -> Fernet:
        """Initializes cryptography Fernet using environment variable or a secure persisted key."""
        env_key = os.environ.get("CALENDAR_ENCRYPTION_KEY")
        if env_key:
            try:
                return Fernet(env_key.encode('utf-8') if isinstance(env_key, str) else env_key)
            except Exception:
                pass
        # Derive or generate a stable key if not set in env
        key_file = os.path.join(os.path.dirname(TOKEN_STORAGE_PATH), ".cal_cipher.key")
        if os.path.exists(key_file):
            with open(key_file, "rb") as f:
                k = f.read().strip()
                return Fernet(k)
        new_k = Fernet.generate_key()
        try:
            with open(key_file, "wb") as f:
                f.write(new_k)
        except Exception:
            pass
        return Fernet(new_k)

    def _encrypt(self, text: str) -> str:
        if not text:
            return ""
        return self._fernet.encrypt(text.encode('utf-8')).decode('utf-8')

    def _decrypt(self, token_str: str) -> str:
        if not token_str:
            return ""
        return self._fernet.decrypt(token_str.encode('utf-8')).decode('utf-8')

    # -------------------------------------------------------------------------
    # Token Persistence (Encrypted at rest)
    # -------------------------------------------------------------------------
    def _save_tokens(self, data: Dict[str, Any]):
        """Saves encrypted tokens and calendar details to disk."""
        payload = {
            "calendar_id": data.get("calendar_id"),
            "calendar_name": data.get("calendar_name", "College Deadlines"),
            "user_email": data.get("user_email"),
            "access_token": self._encrypt(data.get("access_token", "")),
            "refresh_token": self._encrypt(data.get("refresh_token", "")),
            "token_expiry": data.get("token_expiry", 0),
            "updated_at": datetime.now().isoformat()
        }
        with open(TOKEN_STORAGE_PATH, "w", encoding="utf-8") as f:
            json.dump(payload, f, indent=2)

    def _load_tokens(self) -> Optional[Dict[str, Any]]:
        """Loads and decrypts stored tokens."""
        if not os.path.exists(TOKEN_STORAGE_PATH):
            return None
        try:
            with open(TOKEN_STORAGE_PATH, "r", encoding="utf-8") as f:
                payload = json.load(f)
            return {
                "calendar_id": payload.get("calendar_id"),
                "calendar_name": payload.get("calendar_name", "College Deadlines"),
                "user_email": payload.get("user_email"),
                "access_token": self._decrypt(payload.get("access_token", "")),
                "refresh_token": self._decrypt(payload.get("refresh_token", "")),
                "token_expiry": payload.get("token_expiry", 0)
            }
        except Exception:
            return None

    def is_connected(self) -> bool:
        tokens = self._load_tokens()
        return bool(tokens and (tokens.get("access_token") or tokens.get("refresh_token")))

    def get_status(self) -> Dict[str, Any]:
        tokens = self._load_tokens()
        if not tokens or not (tokens.get("access_token") or tokens.get("refresh_token")):
            return {
                "connected": False,
                "calendar_id": None,
                "calendar_name": None,
                "email": None,
                "scope": GOOGLE_CALENDAR_APP_CREATED_SCOPE
            }
        return {
            "connected": True,
            "calendar_id": tokens.get("calendar_id"),
            "calendar_name": tokens.get("calendar_name", "College Deadlines"),
            "email": tokens.get("user_email"),
            "scope": GOOGLE_CALENDAR_APP_CREATED_SCOPE
        }

    # -------------------------------------------------------------------------
    # OAuth 2.0 PKCE Flow
    # -------------------------------------------------------------------------
    def create_authorization_url(self, redirect_uri: Optional[str] = None) -> Tuple[str, str]:
        """
        Builds the Google OAuth 2.0 authorization URL with PKCE and CSRF state parameter.
        Uses ONLY the narrow scope https://www.googleapis.com/auth/calendar.app.created.
        """
        client_id = os.environ.get("GOOGLE_CLIENT_ID", "")
        effective_redirect = (
            redirect_uri or
            os.environ.get("GOOGLE_REDIRECT_URI") or
            "http://127.0.0.1:8005/api/auth/google/callback"
        )

        state = secrets.token_urlsafe(24)
        # PKCE code verifier and code challenge (S256)
        code_verifier = secrets.token_urlsafe(48)
        hashed = hashlib.sha256(code_verifier.encode('ascii')).digest()
        code_challenge = base64.urlsafe_b64encode(hashed).decode('ascii').replace('=', '')

        self.pending_states[state] = {
            "code_verifier": code_verifier,
            "redirect_uri": effective_redirect,
            "created_at": time.time()
        }

        # Clean old states (> 15 minutes)
        now = time.time()
        self.pending_states = {k: v for k, v in self.pending_states.items() if now - v["created_at"] < 900}

        params = {
            "client_id": client_id,
            "redirect_uri": effective_redirect,
            "response_type": "code",
            "scope": GOOGLE_CALENDAR_APP_CREATED_SCOPE,
            "access_type": "offline",
            "prompt": "consent",
            "state": state,
            "code_challenge": code_challenge,
            "code_challenge_method": "S256"
        }

        auth_url = f"{GOOGLE_AUTH_ENDPOINT}?{urllib.parse.urlencode(params)}"
        return auth_url, state

    def handle_auth_callback(self, code: str, state: str) -> Dict[str, Any]:
        """
        Exchanges authorization code for tokens, verifies state, and initializes 'College Deadlines' calendar.
        """
        state_data = self.pending_states.pop(state, None)
        if not state_data:
            raise ValueError("Invalid or expired OAuth state parameter (potential CSRF).")

        code_verifier = state_data["code_verifier"]
        redirect_uri = state_data["redirect_uri"]
        client_id = os.environ.get("GOOGLE_CLIENT_ID", "")
        client_secret = os.environ.get("GOOGLE_CLIENT_SECRET", "")

        token_payload = {
            "client_id": client_id,
            "client_secret": client_secret,
            "code": code,
            "grant_type": "authorization_code",
            "redirect_uri": redirect_uri,
            "code_verifier": code_verifier
        }

        res = self._request_with_backoff("POST", GOOGLE_TOKEN_ENDPOINT, data=token_payload)
        if res.status_code != 200:
            raise RuntimeError(f"Google OAuth token exchange failed ({res.status_code}): {res.text}")

        token_res = res.json()
        access_token = token_res.get("access_token")
        refresh_token = token_res.get("refresh_token")
        expires_in = token_res.get("expires_in", 3600)
        token_expiry = time.time() + expires_in

        # Retrieve user email or basic profile if available without extra scope
        user_email = None

        stored_data = {
            "access_token": access_token,
            "refresh_token": refresh_token,
            "token_expiry": token_expiry,
            "user_email": user_email,
            "calendar_name": "College Deadlines"
        }
        self._save_tokens(stored_data)

        # Initialize or retrieve secondary "College Deadlines" calendar
        cal_id = self._get_or_create_college_calendar(access_token)
        stored_data["calendar_id"] = cal_id
        self._save_tokens(stored_data)

        return {
            "status": "connected",
            "calendar_id": cal_id,
            "calendar_name": "College Deadlines",
            "message": "Connected to Google Calendar successfully."
        }

    # -------------------------------------------------------------------------
    # Token Refresh with Exponential Backoff
    # -------------------------------------------------------------------------
    def _refresh_access_token(self) -> str:
        """Refreshes the OAuth access token using encrypted refresh token."""
        tokens = self._load_tokens()
        if not tokens or not tokens.get("refresh_token"):
            raise ValueError("No refresh token available. User must reconnect Google Calendar.")

        client_id = os.environ.get("GOOGLE_CLIENT_ID", "")
        client_secret = os.environ.get("GOOGLE_CLIENT_SECRET", "")

        refresh_payload = {
            "client_id": client_id,
            "client_secret": client_secret,
            "refresh_token": tokens["refresh_token"],
            "grant_type": "refresh_token"
        }

        res = self._request_with_backoff("POST", GOOGLE_TOKEN_ENDPOINT, data=refresh_payload)
        if res.status_code != 200:
            raise RuntimeError(f"Failed to refresh Google token ({res.status_code}). Access may be revoked.")

        token_res = res.json()
        new_access_token = token_res.get("access_token")
        expires_in = token_res.get("expires_in", 3600)

        tokens["access_token"] = new_access_token
        tokens["token_expiry"] = time.time() + expires_in
        self._save_tokens(tokens)
        return new_access_token

    def _get_valid_access_token(self) -> str:
        """Returns active access token, refreshing if within 2 minutes of expiration."""
        tokens = self._load_tokens()
        if not tokens:
            raise ValueError("Google Calendar is not connected.")
        
        if time.time() >= tokens.get("token_expiry", 0) - 120:
            return self._refresh_access_token()
        return tokens["access_token"]

    def _request_with_backoff(self, method: str, url: str, **kwargs) -> requests.Response:
        """Executes HTTP request with exponential backoff for transient/rate errors."""
        max_retries = 3
        backoff = 1.0
        for attempt in range(max_retries):
            try:
                res = requests.request(method, url, timeout=12, **kwargs)
                if res.status_code in [429, 500, 502, 503, 504] and attempt < max_retries - 1:
                    time.sleep(backoff)
                    backoff *= 2
                    continue
                return res
            except (requests.ConnectionError, requests.Timeout) as e:
                if attempt < max_retries - 1:
                    time.sleep(backoff)
                    backoff *= 2
                    continue
                raise e
        return res

    # -------------------------------------------------------------------------
    # Secondary Calendar Management ("College Deadlines")
    # -------------------------------------------------------------------------
    def _get_or_create_college_calendar(self, access_token: str) -> str:
        """
        Idempotent calendar creation:
        Checks if 'College Deadlines' calendar exists among application-created calendars;
        if not, creates it and returns its ID. Reuses it afterwards to avoid duplicates.
        """
        headers = {"Authorization": f"Bearer {access_token}", "Content-Type": "application/json"}
        
        # 1. Search calendarList
        list_res = self._request_with_backoff(
            "GET",
            f"{GOOGLE_CALENDAR_API_BASE}/users/me/calendarList",
            headers=headers
        )
        if list_res.status_code == 200:
            items = list_res.json().get("items", [])
            for c in items:
                if c.get("summary") == "College Deadlines":
                    return c["id"]

        # 2. Create secondary calendar
        create_payload = {
            "summary": "College Deadlines",
            "description": "Dedicated academic & compliance deadlines calendar created by DocuIntel AI. App has write-only access to this secondary calendar.",
            "timeZone": "Asia/Kolkata"
        }
        create_res = self._request_with_backoff(
            "POST",
            f"{GOOGLE_CALENDAR_API_BASE}/calendars",
            headers=headers,
            json=create_payload
        )
        if create_res.status_code in [200, 201]:
            return create_res.json()["id"]

        raise RuntimeError(f"Could not initialize 'College Deadlines' calendar: {create_res.text}")

    # -------------------------------------------------------------------------
    # Event Insertion & Duplicate Prevention
    # -------------------------------------------------------------------------
    def sync_deadline_event(self, deadline: Deadline) -> Dict[str, Any]:
        """
        Inserts or updates deadline event in 'College Deadlines' calendar.
        Prevents duplicates using extendedProperties with deterministic deadline ID.
        Includes dual reminders: 1 day before (1440 min) and 1 hour before (60 min).
        """
        access_token = self._get_valid_access_token()
        tokens = self._load_tokens()
        cal_id = tokens.get("calendar_id")
        if not cal_id:
            cal_id = self._get_or_create_college_calendar(access_token)
            tokens["calendar_id"] = cal_id
            self._save_tokens(tokens)

        headers = {"Authorization": f"Bearer {access_token}", "Content-Type": "application/json"}

        # Description with Source Doc and Page
        clean_doc = deadline.source_doc
        page_str = str(deadline.source_page) if deadline.source_page is not None else "1"
        desc = (
            f"{deadline.title}\n\n"
            f"Source Document: {clean_doc}\n"
            f"Page: {page_str}\n"
            f"Confidence: {deadline.confidence.upper()}\n"
        )
        if deadline.description:
            desc += f"\nDetails: {deadline.description}"
        if deadline.raw_snippet:
            desc += f"\nExcerpt: \"{deadline.raw_snippet}\""
        desc += "\n\nManaged securely by DocuIntel AI."

        # Date / Time
        if deadline.due_time:
            try:
                st_str = f"{deadline.due_date}T{deadline.due_time}:00"
                # Parse to add 1 hour
                st_dt = datetime.strptime(st_str, "%Y-%m-%dT%H:%M:%S")
                end_dt = st_dt + timedelta(hours=1)
                start_obj = {"dateTime": st_str, "timeZone": deadline.timezone or "Asia/Kolkata"}
                end_obj = {"dateTime": end_dt.strftime("%Y-%m-%dT%H:%M:%S"), "timeZone": deadline.timezone or "Asia/Kolkata"}
            except Exception:
                start_obj = {"date": deadline.due_date}
                end_obj = {"date": deadline.due_date}
        else:
            start_obj = {"date": deadline.due_date}
            end_obj = {"date": deadline.due_date}

        event_payload = {
            "summary": deadline.title,
            "description": desc,
            "location": f"{clean_doc} (Page {page_str})",
            "start": start_obj,
            "end": end_obj,
            "reminders": {
                "useDefault": False,
                "overrides": [
                    {"method": "popup", "minutes": 1440},  # 1 day before
                    {"method": "popup", "minutes": 60}     # 1 hour before
                ]
            },
            "extendedProperties": {
                "private": {
                    "docuintel_deadline_id": deadline.id,
                    "docuintel_source_doc": clean_doc,
                    "docuintel_page": page_str
                }
            }
        }

        # 1. Check if event with this docuintel_deadline_id already exists to prevent duplicates
        search_res = self._request_with_backoff(
            "GET",
            f"{GOOGLE_CALENDAR_API_BASE}/calendars/{cal_id}/events",
            headers=headers,
            params={"privateExtendedProperty": f"docuintel_deadline_id={deadline.id}"}
        )

        existing_events = search_res.json().get("items", []) if search_res.status_code == 200 else []

        if existing_events:
            # Update existing event
            event_id = existing_events[0]["id"]
            update_res = self._request_with_backoff(
                "PUT",
                f"{GOOGLE_CALENDAR_API_BASE}/calendars/{cal_id}/events/{event_id}",
                headers=headers,
                json=event_payload
            )
            if update_res.status_code == 200:
                ev_data = update_res.json()
                return {
                    "action": "updated",
                    "event_id": ev_data["id"],
                    "html_link": ev_data.get("htmlLink"),
                    "calendar_name": "College Deadlines",
                    "status": "success"
                }
        else:
            # Insert new event
            insert_res = self._request_with_backoff(
                "POST",
                f"{GOOGLE_CALENDAR_API_BASE}/calendars/{cal_id}/events",
                headers=headers,
                json=event_payload
            )
            if insert_res.status_code in [200, 201]:
                ev_data = insert_res.json()
                return {
                    "action": "created",
                    "event_id": ev_data["id"],
                    "html_link": ev_data.get("htmlLink"),
                    "calendar_name": "College Deadlines",
                    "status": "success"
                }

        raise RuntimeError("Failed to sync event with Google Calendar.")

    def delete_deadline_event(self, deadline_id: str) -> bool:
        """Deletes synced event from 'College Deadlines' calendar by deadline_id."""
        tokens = self._load_tokens()
        if not tokens or not tokens.get("calendar_id"):
            return False

        access_token = self._get_valid_access_token()
        cal_id = tokens["calendar_id"]
        headers = {"Authorization": f"Bearer {access_token}"}

        search_res = self._request_with_backoff(
            "GET",
            f"{GOOGLE_CALENDAR_API_BASE}/calendars/{cal_id}/events",
            headers=headers,
            params={"privateExtendedProperty": f"docuintel_deadline_id={deadline_id}"}
        )
        if search_res.status_code == 200:
            items = search_res.json().get("items", [])
            for ev in items:
                del_res = self._request_with_backoff(
                    "DELETE",
                    f"{GOOGLE_CALENDAR_API_BASE}/calendars/{cal_id}/events/{ev['id']}",
                    headers=headers
                )
                if del_res.status_code in [200, 204]:
                    return True
        return False

    # -------------------------------------------------------------------------
    # Disconnect & Revoke Flow
    # -------------------------------------------------------------------------
    def disconnect(self, delete_all_data: bool = True) -> Dict[str, Any]:
        """
        Revokes token with Google, securely removes stored credentials, and resets state.
        Optionally deletes secondary 'College Deadlines' calendar if requested.
        """
        tokens = self._load_tokens()
        if tokens:
            token_to_revoke = tokens.get("refresh_token") or tokens.get("access_token")
            if token_to_revoke:
                try:
                    self._request_with_backoff(
                        "POST",
                        GOOGLE_REVOKE_ENDPOINT,
                        params={"token": token_to_revoke},
                        headers={"Content-Type": "application/x-www-form-urlencoded"}
                    )
                except Exception:
                    pass

            if delete_all_data and tokens.get("calendar_id") and tokens.get("access_token"):
                try:
                    # Attempt to delete secondary calendar if user chose 'Delete all my data'
                    self._request_with_backoff(
                        "DELETE",
                        f"{GOOGLE_CALENDAR_API_BASE}/calendars/{tokens['calendar_id']}",
                        headers={"Authorization": f"Bearer {tokens['access_token']}"}
                    )
                except Exception:
                    pass

        if os.path.exists(TOKEN_STORAGE_PATH):
            try:
                os.remove(TOKEN_STORAGE_PATH)
            except Exception:
                pass

        return {
            "status": "disconnected",
            "message": "Google Calendar disconnected and stored tokens revoked."
        }


# Singleton calendar service
google_calendar_service = GoogleCalendarService()
