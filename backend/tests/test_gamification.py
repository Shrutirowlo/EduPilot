import os
import sys
import unittest
from datetime import date

# Ensure workspace root is in sys.path
sys.path.insert(0, os.path.abspath(os.path.join(os.path.dirname(__file__), '..', '..')))

from backend.app.gamification_models import (
    FocusSessionRecord,
    GameSessionRecord,
    GamificationPreferences,
    GameBudgetTickRequest,
    ClaimMissionRequest
)
from backend.app.gamification_service import GamificationService, calculate_level_from_xp

class TestGamificationService(unittest.TestCase):
    def setUp(self):
        self.service = GamificationService()
        self.test_user = "test_student@EduMind AI.app"
        # Reset state for isolation during tests
        self.service._profiles.clear()
        self.service._xp_ledger.clear()
        self.service._focus_sessions.clear()
        self.service._game_sessions.clear()
        self.service.save_data = lambda: None

    def test_level_calculation(self):
        self.assertEqual(calculate_level_from_xp(0), 1)
        self.assertEqual(calculate_level_from_xp(99), 1)
        self.assertEqual(calculate_level_from_xp(100), 2)
        self.assertEqual(calculate_level_from_xp(249), 2)
        self.assertEqual(calculate_level_from_xp(250), 3)
        self.assertEqual(calculate_level_from_xp(450), 4)
        self.assertEqual(calculate_level_from_xp(1000), 6)

    def test_idempotent_xp_awards(self):
        event_id = "test_event_unique_001"
        awarded_first = self.service.award_xp_idempotent(self.test_user, event_id, 20, "Test Reward")
        self.assertTrue(awarded_first)

        profile = self.service.get_or_create_profile(self.test_user)
        xp_after_first = profile.total_xp

        # Attempt to claim with the exact same event_id
        awarded_second = self.service.award_xp_idempotent(self.test_user, event_id, 20, "Duplicate Claim")
        self.assertFalse(awarded_second)

        profile_again = self.service.get_or_create_profile(self.test_user)
        self.assertEqual(profile_again.total_xp, xp_after_first)

    def test_focus_session_and_daily_goal_unlock(self):
        prefs = GamificationPreferences(daily_goal_sessions=2, daily_game_budget_minutes=20)
        self.service.update_preferences(self.test_user, prefs)

        # First session
        rec1 = FocusSessionRecord(
            duration_minutes=25,
            session_type="focus",
            task_name="Quantum Computing Reading",
            started_at="2026-10-17T10:00:00",
            completed_at="2026-10-17T10:25:00",
            status="completed",
            xp_earned=10,
            user_email=self.test_user
        )
        res1 = self.service.record_focus_session(rec1)
        self.assertEqual(res1["profile"]["completed_focus_sessions_today"], 1)
        self.assertFalse(res1["daily_goal_unlocked"])

        # Second session reaches daily goal of 2
        rec2 = FocusSessionRecord(
            duration_minutes=25,
            session_type="focus",
            task_name="Algorithms Lab Work",
            started_at="2026-10-17T11:00:00",
            completed_at="2026-10-17T11:25:00",
            status="completed",
            xp_earned=10,
            user_email=self.test_user
        )
        res2 = self.service.record_focus_session(rec2)
        self.assertEqual(res2["profile"]["completed_focus_sessions_today"], 2)
        self.assertTrue(res2["daily_goal_unlocked"])
        self.assertTrue(res2["profile"]["daily_goal_achieved_today"])

    def test_game_session_and_personal_best(self):
        rec1 = GameSessionRecord(
            game_id="snake",
            score=150,
            duration_seconds=90,
            xp_earned=20,
            user_email=self.test_user
        )
        res1 = self.service.record_game_session(rec1)
        self.assertTrue(res1["is_personal_best"])
        self.assertEqual(res1["profile"]["personal_bests"]["snake"], 150)

        # Lower score should not be personal best
        rec2 = GameSessionRecord(
            game_id="snake",
            score=90,
            duration_seconds=50,
            xp_earned=20,
            user_email=self.test_user
        )
        res2 = self.service.record_game_session(rec2)
        self.assertFalse(res2["is_personal_best"])
        self.assertEqual(res2["profile"]["personal_bests"]["snake"], 150)

    def test_game_budget_ticking_and_exhaustion(self):
        prefs = GamificationPreferences(daily_game_budget_minutes=1)  # 60 seconds
        self.service.update_preferences(self.test_user, prefs)

        tick1 = self.service.tick_game_budget(self.test_user, 30)
        self.assertEqual(tick1["used_seconds"], 30)
        self.assertEqual(tick1["remaining_seconds"], 30)
        self.assertFalse(tick1["is_exhausted"])

        tick2 = self.service.tick_game_budget(self.test_user, 40)
        self.assertEqual(tick2["used_seconds"], 60)
        self.assertEqual(tick2["remaining_seconds"], 0)
        self.assertTrue(tick2["is_exhausted"])

    def test_daily_mission_claim(self):
        res1 = self.service.claim_daily_mission(self.test_user, "two_games")
        self.assertEqual(res1["status"], "success")
        self.assertEqual(res1["xp_awarded"], 25)

        # Repeat claim today should be rejected
        res2 = self.service.claim_daily_mission(self.test_user, "two_games")
        self.assertEqual(res2["status"], "already_claimed")

if __name__ == "__main__":
    unittest.main()
