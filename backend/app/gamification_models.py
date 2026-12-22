import uuid
from typing import Optional, List, Dict, Any
from pydantic import BaseModel, Field
from datetime import datetime, date


class FocusSessionRecord(BaseModel):
    id: str = Field(default_factory=lambda: f"fs_{uuid.uuid4().hex[:10]}")
    duration_minutes: int
    session_type: str = "focus"  # "focus" | "short_break" | "long_break"
    task_name: Optional[str] = "Deep Work"
    started_at: str
    completed_at: str
    status: str = "completed"  # "completed" | "abandoned" | "cancelled"
    xp_earned: int = 10
    user_email: Optional[str] = "student@EduMind AI.app"


class GameSessionRecord(BaseModel):
    id: str = Field(default_factory=lambda: f"gs_{uuid.uuid4().hex[:10]}")
    game_id: str  # "snake" | "2048" | "memory" | "breakout" | "maze"
    score: int
    duration_seconds: int
    is_personal_best: bool = False
    xp_earned: int = 20
    played_at: str = Field(default_factory=lambda: datetime.now().isoformat())
    user_email: Optional[str] = "student@EduMind AI.app"


class GamificationPreferences(BaseModel):
    focus_duration_minutes: int = 25
    short_break_minutes: int = 5
    long_break_minutes: int = 15
    daily_goal_sessions: int = 4
    long_break_interval: int = 4
    daily_game_budget_minutes: int = 20
    sound_enabled: bool = True
    notifications_enabled: bool = True


class XPTransaction(BaseModel):
    id: str = Field(default_factory=lambda: f"xp_{uuid.uuid4().hex[:10]}")
    event_id: str  # Idempotent unique key (e.g. "focus_fs_123" or "mission_m1_2026-10-17")
    amount: int
    reason: str
    timestamp: str = Field(default_factory=lambda: datetime.now().isoformat())


class GamificationProfile(BaseModel):
    user_email: str = "student@EduMind AI.app"
    display_name: str = "Smita Pandey"
    total_xp: int = 0
    level: int = 1
    current_streak_days: int = 1
    best_streak_days: int = 1
    last_active_date: str = Field(default_factory=lambda: date.today().isoformat())
    
    # Today's local state
    today_date: str = Field(default_factory=lambda: date.today().isoformat())
    completed_focus_sessions_today: int = 0
    focused_minutes_today: int = 0
    game_time_used_today_seconds: int = 0
    daily_goal_achieved_today: bool = False

    # Preferences
    preferences: GamificationPreferences = Field(default_factory=GamificationPreferences)

    # Records & Personal Bests
    personal_bests: Dict[str, int] = Field(default_factory=lambda: {
        "snake": 0,
        "2048": 0,
        "memory": 0,
        "breakout": 0,
        "maze": 0
    })
    earned_achievements: List[str] = Field(default_factory=list)
    claimed_missions_today: List[str] = Field(default_factory=list)


class GameBudgetTickRequest(BaseModel):
    game_id: str
    seconds_played: int = 10
    user_email: Optional[str] = "student@EduMind AI.app"


class ClaimMissionRequest(BaseModel):
    mission_id: str
    user_email: Optional[str] = "student@EduMind AI.app"
