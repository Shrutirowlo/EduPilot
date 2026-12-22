from typing import Optional, Dict, Any
from fastapi import APIRouter, HTTPException, Query
from backend.app.gamification_models import (
    FocusSessionRecord,
    GameSessionRecord,
    GamificationPreferences,
    GameBudgetTickRequest,
    ClaimMissionRequest,
    GamificationProfile
)
from backend.app.gamification_service import gamification_service

router = APIRouter(prefix="/gamification", tags=["Gamification & FocusQuest"])

@router.get("/profile")
def get_gamification_profile(user_email: Optional[str] = Query("student@EduMind AI.app")):
    """Retrieve user gamification profile, XP, streak, and daily goal progress."""
    profile = gamification_service.get_or_create_profile(user_email or "student@EduMind AI.app")
    return profile

@router.patch("/preferences")
def update_gamification_preferences(
    prefs: GamificationPreferences,
    user_email: Optional[str] = Query("student@EduMind AI.app")
):
    """Update focus duration, break times, daily goals, and game budget settings."""
    updated = gamification_service.update_preferences(user_email or "student@EduMind AI.app", prefs)
    return updated

@router.post("/focus/session")
def record_focus_session(record: FocusSessionRecord):
    """Log a completed focus or break session, validate duration, and award XP idempotently."""
    if record.duration_minutes <= 0:
        raise HTTPException(status_code=400, detail="Session duration must be greater than 0.")
    result = gamification_service.record_focus_session(record)
    return result

@router.post("/game/session")
def record_game_session(record: GameSessionRecord):
    """Log a game completion, check personal bests, and award XP."""
    result = gamification_service.record_game_session(record)
    return result

@router.post("/game/budget-tick")
def tick_game_budget(body: GameBudgetTickRequest):
    """Track active gameplay seconds consumed against the shared daily budget."""
    result = gamification_service.tick_game_budget(
        user_email=body.user_email or "student@EduMind AI.app",
        seconds_played=body.seconds_played
    )
    return result

@router.post("/missions/claim")
def claim_mission(body: ClaimMissionRequest):
    """Claim daily mission XP reward idempotently."""
    result = gamification_service.claim_daily_mission(
        user_email=body.user_email or "student@EduMind AI.app",
        mission_id=body.mission_id
    )
    return result

@router.get("/journey")
def get_journey_dashboard(user_email: Optional[str] = Query("student@EduMind AI.app")):
    """Get comprehensive statistics for Your Journey dashboard."""
    return gamification_service.get_journey_dashboard(user_email or "student@EduMind AI.app")
