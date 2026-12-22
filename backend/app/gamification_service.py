import os
import json
import uuid
from datetime import datetime, date
from typing import Dict, Any, List, Optional
from backend.app.gamification_models import (
    GamificationProfile,
    GamificationPreferences,
    FocusSessionRecord,
    GameSessionRecord,
    XPTransaction,
)

DATA_DIR = os.path.abspath(os.path.join(os.path.dirname(__file__), "..", "data"))
GAMIFICATION_DB_PATH = os.path.join(DATA_DIR, "gamification.json")

# Level XP thresholds
# Level 1: 0, Level 2: 100, Level 3: 250, Level 4: 450, Level 5: 700, Level 6: 1000, etc.
def calculate_level_from_xp(xp: int) -> int:
    thresholds = [0, 100, 250, 450, 700, 1000, 1400, 1900, 2500, 3200, 4000]
    lvl = 1
    for i, thresh in enumerate(thresholds):
        if xp >= thresh:
            lvl = i + 1
        else:
            break
    return lvl

class GamificationService:
    def __init__(self):
        self._profiles: Dict[str, Dict[str, Any]] = {}
        self._focus_sessions: List[Dict[str, Any]] = []
        self._game_sessions: List[Dict[str, Any]] = []
        self._xp_ledger: Dict[str, Dict[str, Any]] = {}  # keyed by event_id for idempotency
        self.load_data()

    def load_data(self):
        if not os.path.exists(GAMIFICATION_DB_PATH):
            return
        try:
            with open(GAMIFICATION_DB_PATH, "r", encoding="utf-8") as f:
                data = json.load(f)
                self._profiles = data.get("profiles", {})
                self._focus_sessions = data.get("focus_sessions", [])
                self._game_sessions = data.get("game_sessions", [])
                self._xp_ledger = data.get("xp_ledger", {})
        except Exception as e:
            print(f"[GamificationService] Error loading DB: {e}")

    def save_data(self):
        try:
            os.makedirs(DATA_DIR, exist_ok=True)
            with open(GAMIFICATION_DB_PATH, "w", encoding="utf-8") as f:
                json.dump({
                    "profiles": self._profiles,
                    "focus_sessions": self._focus_sessions,
                    "game_sessions": self._game_sessions,
                    "xp_ledger": self._xp_ledger,
                }, f, indent=2, default=str)
        except Exception as e:
            print(f"[GamificationService] Error saving DB: {e}")

    def get_or_create_profile(self, user_email: str = "student@EduMind AI.app") -> GamificationProfile:
        today_str = date.today().isoformat()
        if user_email not in self._profiles:
            profile = GamificationProfile(
                user_email=user_email,
                display_name="Smita Pandey",
                total_xp=45,
                level=1,
                current_streak_days=1,
                best_streak_days=1,
                last_active_date=today_str,
                today_date=today_str,
                completed_focus_sessions_today=0,
                focused_minutes_today=0,
                game_time_used_today_seconds=0,
                daily_goal_achieved_today=False,
                personal_bests={
                    "snake": 120,
                    "2048": 512,
                    "memory": 16,
                    "breakout": 340,
                    "maze": 14
                },
                earned_achievements=["first_step", "focus_curious"]
            )
            self._profiles[user_email] = profile.model_dump()
            self.save_data()
            return profile

        data = self._profiles[user_email]
        # Check if local day has changed
        if data.get("today_date") != today_str:
            last_date_str = data.get("last_active_date", today_str)
            try:
                last_date = date.fromisoformat(last_date_str)
                delta_days = (date.today() - last_date).days
                if delta_days == 1:
                    # Consecutive active day maintained
                    pass
                elif delta_days > 1:
                    # Streak broken
                    data["current_streak_days"] = 1
            except Exception:
                pass
            
            data["today_date"] = today_str
            data["completed_focus_sessions_today"] = 0
            data["focused_minutes_today"] = 0
            data["game_time_used_today_seconds"] = 0
            data["daily_goal_achieved_today"] = False
            data["claimed_missions_today"] = []
            self.save_data()

        profile = GamificationProfile(**data)
        # Ensure level matches XP
        calc_lvl = calculate_level_from_xp(profile.total_xp)
        if calc_lvl != profile.level:
            profile.level = calc_lvl
            self._profiles[user_email]["level"] = calc_lvl
            self.save_data()
        return profile

    def update_preferences(self, user_email: str, prefs: GamificationPreferences) -> GamificationProfile:
        profile = self.get_or_create_profile(user_email)
        self._profiles[user_email]["preferences"] = prefs.model_dump()
        self.save_data()
        return GamificationProfile(**self._profiles[user_email])

    def award_xp_idempotent(self, user_email: str, event_id: str, amount: int, reason: str) -> bool:
        """Awards XP idempotently. Returns True if awarded, False if already claimed."""
        if event_id in self._xp_ledger:
            return False  # Already awarded
        
        tx = XPTransaction(
            event_id=event_id,
            amount=amount,
            reason=reason,
            timestamp=datetime.now().isoformat()
        )
        self._xp_ledger[event_id] = tx.model_dump()
        
        profile = self.get_or_create_profile(user_email)
        profile_data = self._profiles[user_email]
        profile_data["total_xp"] = profile_data.get("total_xp", 0) + amount
        profile_data["level"] = calculate_level_from_xp(profile_data["total_xp"])
        self.save_data()
        return True

    def record_focus_session(self, record: FocusSessionRecord) -> Dict[str, Any]:
        session_dict = record.model_dump()
        self._focus_sessions.insert(0, session_dict)

        user_email = record.user_email or "student@EduMind AI.app"
        profile = self.get_or_create_profile(user_email)
        profile_data = self._profiles[user_email]

        today_str = date.today().isoformat()
        profile_data["last_active_date"] = today_str

        # If completed focus session (not break, not abandoned)
        if record.status == "completed" and record.session_type == "focus":
            event_id = f"focus_{record.id}"
            xp_to_award = record.xp_earned or 10
            awarded = self.award_xp_idempotent(user_email, event_id, xp_to_award, f"Focus Session: {record.task_name or 'Deep Work'}")
            
            profile_data["completed_focus_sessions_today"] = profile_data.get("completed_focus_sessions_today", 0) + 1
            profile_data["focused_minutes_today"] = profile_data.get("focused_minutes_today", 0) + record.duration_minutes
            
            # Check First Focus Achievement
            if "first_focus" not in profile_data.get("earned_achievements", []):
                profile_data.setdefault("earned_achievements", []).append("first_focus")
                self.award_xp_idempotent(user_email, f"ach_first_focus_{user_email}", 25, "Achievement: First Focus Quest")

            # Check Daily Goal completion
            target_goal = profile_data.get("preferences", {}).get("daily_goal_sessions", 4)
            if profile_data["completed_focus_sessions_today"] >= target_goal and not profile_data.get("daily_goal_achieved_today", False):
                profile_data["daily_goal_achieved_today"] = True
                goal_event_id = f"daily_goal_{today_str}_{user_email}"
                self.award_xp_idempotent(user_email, goal_event_id, 20, "Daily Focus Goal Completed! Game Access Unlocked.")
                if "goal_master" not in profile_data.get("earned_achievements", []):
                    profile_data.setdefault("earned_achievements", []).append("goal_master")
                    self.award_xp_idempotent(user_email, f"ach_goal_master_{user_email}", 30, "Achievement: Daily Goal Master")

        self.save_data()
        return {
            "session": session_dict,
            "profile": self._profiles[user_email],
            "daily_goal_unlocked": self._profiles[user_email].get("daily_goal_achieved_today", False)
        }

    def record_game_session(self, record: GameSessionRecord) -> Dict[str, Any]:
        session_dict = record.model_dump()
        self._game_sessions.insert(0, session_dict)

        user_email = record.user_email or "student@EduMind AI.app"
        profile = self.get_or_create_profile(user_email)
        profile_data = self._profiles[user_email]

        # Check personal best
        pbs = profile_data.setdefault("personal_bests", {})
        prev_best = pbs.get(record.game_id, 0)
        is_new_pb = record.score > prev_best

        if is_new_pb:
            pbs[record.game_id] = record.score
            session_dict["is_personal_best"] = True
            pb_event = f"pb_{record.game_id}_{record.score}_{record.id}"
            self.award_xp_idempotent(user_email, pb_event, 10, f"Personal Best in {record.game_id.capitalize()}!")
            if "personal_best" not in profile_data.get("earned_achievements", []):
                profile_data.setdefault("earned_achievements", []).append("personal_best")
                self.award_xp_idempotent(user_email, f"ach_pb_{user_email}", 20, "Achievement: Personal Best Shattered")

        # Standard game completion reward (20 XP)
        if record.score > 0:
            game_event = f"game_{record.id}"
            self.award_xp_idempotent(user_email, game_event, record.xp_earned or 20, f"Completed game: {record.game_id.capitalize()}")
            if "first_game" not in profile_data.get("earned_achievements", []):
                profile_data.setdefault("earned_achievements", []).append("first_game")
                self.award_xp_idempotent(user_email, f"ach_first_game_{user_email}", 15, "Achievement: First Game Played")

        self.save_data()
        return {
            "session": session_dict,
            "is_personal_best": is_new_pb,
            "profile": self._profiles[user_email]
        }

    def tick_game_budget(self, user_email: str, seconds_played: int) -> Dict[str, Any]:
        profile = self.get_or_create_profile(user_email)
        profile_data = self._profiles[user_email]

        budget_mins = profile_data.get("preferences", {}).get("daily_game_budget_minutes", 20)
        budget_secs = budget_mins * 60

        current_used = profile_data.get("game_time_used_today_seconds", 0)
        new_used = min(budget_secs, current_used + seconds_played)
        profile_data["game_time_used_today_seconds"] = new_used
        self.save_data()

        remaining_secs = max(0, budget_secs - new_used)
        is_exhausted = remaining_secs <= 0

        return {
            "used_seconds": new_used,
            "remaining_seconds": remaining_secs,
            "budget_seconds": budget_secs,
            "is_exhausted": is_exhausted
        }

    def claim_daily_mission(self, user_email: str, mission_id: str) -> Dict[str, Any]:
        profile = self.get_or_create_profile(user_email)
        profile_data = self._profiles[user_email]
        today_str = profile_data.get("today_date", date.today().isoformat())

        claimed = profile_data.setdefault("claimed_missions_today", [])
        if mission_id in claimed:
            return {"status": "already_claimed", "profile": profile_data}

        # Validate mission criteria
        mission_xp = 25
        event_id = f"mission_{mission_id}_{today_str}_{user_email}"
        awarded = self.award_xp_idempotent(user_email, event_id, mission_xp, f"Daily Mission: {mission_id}")
        if awarded:
            claimed.append(mission_id)
            self.save_data()
        
        return {"status": "success", "mission_id": mission_id, "xp_awarded": mission_xp, "profile": profile_data}

    def get_journey_dashboard(self, user_email: str = "student@EduMind AI.app") -> Dict[str, Any]:
        profile = self.get_or_create_profile(user_email)
        profile_dict = profile.model_dump()

        user_focus = [s for s in self._focus_sessions if s.get("user_email") == user_email]
        user_games = [s for s in self._game_sessions if s.get("user_email") == user_email]

        total_focus_time_minutes = sum(s.get("duration_minutes", 0) for s in user_focus if s.get("status") == "completed")
        total_focus_sessions = len([s for s in user_focus if s.get("status") == "completed"])
        total_games_played = len(user_games)

        # Weekly Activity (Past 7 days)
        # Aggregated daily focus minutes and game minutes
        from datetime import timedelta
        today = date.today()
        weekly_activity = []
        for i in range(6, -1, -1):
            day_d = today - timedelta(days=i)
            day_str = day_d.isoformat()
            day_name = day_d.strftime("%a")

            focus_mins = sum(
                s.get("duration_minutes", 0)
                for s in user_focus
                if s.get("completed_at", "").startswith(day_str) and s.get("status") == "completed"
            )
            # Add today's live minutes if today
            if day_str == profile_dict.get("today_date"):
                focus_mins = max(focus_mins, profile_dict.get("focused_minutes_today", 0))

            game_mins = round(sum(
                s.get("duration_seconds", 0)
                for s in user_games
                if s.get("played_at", "").startswith(day_str)
            ) / 60)
            if day_str == profile_dict.get("today_date"):
                game_mins = max(game_mins, round(profile_dict.get("game_time_used_today_seconds", 0) / 60))

            weekly_activity.append({
                "date": day_str,
                "day": day_name,
                "focusMinutes": focus_mins,
                "gameMinutes": game_mins
            })

        return {
            "profile": profile_dict,
            "total_focus_time_minutes": total_focus_time_minutes,
            "total_focus_sessions": total_focus_sessions,
            "total_games_played": total_games_played,
            "weekly_activity": weekly_activity,
            "recent_focus_sessions": user_focus[:10],
            "recent_game_sessions": user_games[:10],
            "daily_budget": {
                "total_minutes": profile_dict.get("preferences", {}).get("daily_game_budget_minutes", 20),
                "used_seconds": profile_dict.get("game_time_used_today_seconds", 0),
                "is_unlocked": profile_dict.get("daily_goal_achieved_today", False)
            }
        }

gamification_service = GamificationService()
