import requests
import sys
import asyncio
import json
from datetime import datetime

class LifeOSAPITester:
    def __init__(self, base_url="https://life-os-20.preview.emergentagent.com"):
        self.base_url = base_url
        self.tests_run = 0
        self.tests_passed = 0
        self.errors = []

    def run_test(self, name, method, endpoint, expected_status, data=None, description=""):
        """Run a single API test"""
        url = f"{self.base_url}/{endpoint}"
        headers = {'Content-Type': 'application/json'}

        self.tests_run += 1
        print(f"\n🔍 Testing {name}...")
        if description:
            print(f"   {description}")
        
        try:
            if method == 'GET':
                response = requests.get(url, headers=headers, timeout=30)
            elif method == 'POST':
                response = requests.post(url, json=data, headers=headers, timeout=30)
            elif method == 'PUT':
                response = requests.put(url, json=data, headers=headers, timeout=30)
            elif method == 'DELETE':
                response = requests.delete(url, headers=headers, timeout=30)

            success = response.status_code == expected_status
            if success:
                self.tests_passed += 1
                print(f"✅ Passed - Status: {response.status_code}")
                try:
                    response_data = response.json()
                    if isinstance(response_data, dict) and len(str(response_data)) < 200:
                        print(f"   Response: {response_data}")
                except:
                    pass
            else:
                error_msg = f"Expected {expected_status}, got {response.status_code}"
                print(f"❌ Failed - {error_msg}")
                try:
                    error_detail = response.text[:200]
                    print(f"   Error: {error_detail}")
                    self.errors.append(f"{name}: {error_msg} - {error_detail}")
                except:
                    self.errors.append(f"{name}: {error_msg}")

            return success, response.json() if success else {}

        except Exception as e:
            error_msg = f"Error: {str(e)}"
            print(f"❌ Failed - {error_msg}")
            self.errors.append(f"{name}: {error_msg}")
            return False, {}

    def test_dashboard_endpoint(self):
        """Test main dashboard endpoint"""
        return self.run_test(
            "Dashboard Data",
            "GET",
            "api/dashboard",
            200,
            description="Should return scores, health, productivity, habits, finance data"
        )

    def test_health_endpoints(self):
        """Test health-related endpoints"""
        print("\n=== HEALTH ENDPOINTS ===")
        
        # Test get health log for today
        success1, _ = self.run_test(
            "Get Health Log",
            "GET", 
            "api/health/log",
            200,
            description="Get today's health log"
        )

        # Test log water
        success2, water_result = self.run_test(
            "Log Water",
            "POST",
            "api/health/water",
            200,
            data={"glasses": 2},
            description="Quick water logging"
        )

        # Test create health log
        success3, _ = self.run_test(
            "Create Health Log",
            "POST",
            "api/health/log",
            200,
            data={
                "sleep_hours": 7.5,
                "sleep_quality": 8,
                "water_glasses": 6,
                "exercise_minutes": 30,
                "exercise_type": "gym",
                "meals_logged": 3,
                "meal_notes": "Healthy breakfast and lunch"
            },
            description="Complete health log entry"
        )

        # Test get health logs (multiple days)
        success4, _ = self.run_test(
            "Get Health Logs",
            "GET",
            "api/health/logs?days=7",
            200,
            description="Get 7 days of health logs"
        )

        return all([success1, success2, success3, success4])

    def test_productivity_endpoints(self):
        """Test productivity endpoints"""
        print("\n=== PRODUCTIVITY ENDPOINTS ===")
        
        # Test create task
        success1, task_result = self.run_test(
            "Create Task",
            "POST",
            "api/tasks",
            200,
            data={
                "title": "Test API integration",
                "priority": "high",
                "category": "development"
            },
            description="Create a new task"
        )
        
        # Get task ID for further tests
        task_id = task_result.get("_id") if task_result else None

        # Test get tasks
        success2, _ = self.run_test(
            "Get Tasks",
            "GET",
            "api/tasks",
            200,
            description="Get all tasks"
        )

        # Test update task if we have task_id
        success3 = True
        if task_id:
            success3, _ = self.run_test(
                "Update Task",
                "PUT",
                f"api/tasks/{task_id}",
                200,
                data={"status": "completed"},
                description="Mark task as completed"
            )

        # Test create focus session
        success4, _ = self.run_test(
            "Create Focus Session",
            "POST",
            "api/focus-sessions",
            200,
            data={
                "duration_minutes": 45,
                "tag": "deep_work",
                "notes": "Productive session"
            },
            description="Log a focus session"
        )

        # Test get focus sessions
        success5, _ = self.run_test(
            "Get Focus Sessions",
            "GET",
            "api/focus-sessions",
            200,
            description="Get focus sessions"
        )

        # Clean up - delete test task if created
        if task_id:
            self.run_test(
                "Delete Test Task",
                "DELETE",
                f"api/tasks/{task_id}",
                200,
                description="Clean up test task"
            )

        return all([success1, success2, success3, success4, success5])

    def test_habits_endpoints(self):
        """Test habits endpoints"""
        print("\n=== HABITS ENDPOINTS ===")
        
        # Test create habit
        success1, habit_result = self.run_test(
            "Create Habit",
            "POST",
            "api/habits",
            200,
            data={
                "name": "Test Habit - Drink Water",
                "category": "health",
                "target_frequency": "daily"
            },
            description="Create a new habit"
        )
        
        habit_id = habit_result.get("_id") if habit_result else None

        # Test get habits
        success2, _ = self.run_test(
            "Get Habits",
            "GET",
            "api/habits",
            200,
            description="Get all habits"
        )

        # Test toggle habit if we have habit_id
        success3 = True
        if habit_id:
            success3, _ = self.run_test(
                "Toggle Habit",
                "POST",
                f"api/habits/{habit_id}/toggle",
                200,
                description="Mark habit as complete for today"
            )

        # Test get habit logs
        success4, _ = self.run_test(
            "Get Habit Logs",
            "GET",
            "api/habits/logs?days=7",
            200,
            description="Get 7 days of habit logs"
        )

        # Clean up - delete test habit
        if habit_id:
            self.run_test(
                "Delete Test Habit",
                "DELETE",
                f"api/habits/{habit_id}",
                200,
                description="Clean up test habit"
            )

        return all([success1, success2, success3, success4])

    def test_expenses_endpoints(self):
        """Test expenses endpoints"""
        print("\n=== EXPENSES ENDPOINTS ===")
        
        # Test SMS parsing (AI endpoint - may be slow)
        print("⏰ Testing AI SMS parsing (may take 5-10 seconds)...")
        sample_sms = "Your A/C ending 4532 debited by Rs.1,250.00 at Amazon.in on 15-Jan-2025 for online purchase"
        success1, parse_result = self.run_test(
            "Parse Expense SMS",
            "POST",
            "api/expenses/parse",
            200,
            data={"sms_text": sample_sms},
            description="AI parsing of SMS text"
        )

        # Test save expense
        success2, _ = self.run_test(
            "Save Expense",
            "POST",
            "api/expenses/save",
            200,
            data={
                "amount": 500.0,
                "currency": "INR",
                "merchant": "Test Store",
                "category": "food",
                "description": "Test expense"
            },
            description="Save expense manually"
        )

        # Test get expenses
        success3, _ = self.run_test(
            "Get Expenses",
            "GET",
            "api/expenses?days=30",
            200,
            description="Get recent expenses"
        )

        # Test expense summary
        success4, _ = self.run_test(
            "Get Expense Summary",
            "GET",
            "api/expenses/summary?days=30",
            200,
            description="Get expense summary statistics"
        )

        return all([success1, success2, success3, success4])

    def test_scores_endpoints(self):
        """Test scoring system endpoints"""
        print("\n=== SCORING ENDPOINTS ===")
        
        # Test compute scores
        success1, _ = self.run_test(
            "Compute Scores",
            "POST",
            "api/scores/compute",
            200,
            description="Compute today's scores"
        )

        # Test get scores
        success2, _ = self.run_test(
            "Get Scores",
            "GET",
            "api/scores",
            200,
            description="Get today's scores"
        )

        # Test score history
        success3, _ = self.run_test(
            "Get Score History",
            "GET",
            "api/scores/history?days=7",
            200,
            description="Get 7 days score history"
        )

        return all([success1, success2, success3])

    def test_memories_endpoints(self):
        """Test behavioral memory endpoints"""
        print("\n=== MEMORY/INSIGHTS ENDPOINTS ===")
        
        # Test get memories
        success1, _ = self.run_test(
            "Get Memories",
            "GET",
            "api/memories",
            200,
            description="Get behavioral patterns"
        )

        # Test create memory
        success2, _ = self.run_test(
            "Create Memory",
            "POST",
            "api/memories",
            200,
            data={
                "pattern": "Test pattern - User drinks more water on workout days",
                "domain": "health",
                "tags": ["hydration", "exercise"]
            },
            description="Create a behavioral memory"
        )

        # Test AI pattern analysis (may be slow)
        print("⏰ Testing AI pattern analysis (may take 5-10 seconds)...")
        success3, _ = self.run_test(
            "Analyze Patterns",
            "POST",
            "api/memories/analyze",
            200,
            description="AI analysis of behavioral patterns"
        )

        return all([success1, success2, success3])

    def test_coach_endpoints(self):
        """Test AI coach endpoints"""
        print("\n=== AI COACH ENDPOINTS ===")
        
        # Test generate brief (AI endpoint - slow)
        print("⏰ Testing AI brief generation (may take 5-10 seconds)...")
        success1, _ = self.run_test(
            "Generate Morning Brief",
            "POST",
            "api/coach/brief",
            200,
            data={"brief_type": "morning"},
            description="Generate AI morning brief"
        )

        # Test get briefs
        success2, _ = self.run_test(
            "Get Briefs",
            "GET",
            "api/coach/briefs?days=7",
            200,
            description="Get recent AI briefs"
        )

        return all([success1, success2])

    def test_simulate_endpoint(self):
        """Test data simulation endpoint"""
        print("\n=== DATA SIMULATION ===")
        
        success, result = self.run_test(
            "Simulate Week Data",
            "POST",
            "api/simulate/week",
            200,
            description="Generate sample data for testing"
        )
        
        if success and result:
            print(f"   Generated data for {result.get('days_simulated', 0)} days")
        
        return success

def main():
    print("🚀 Starting Life OS API Test Suite")
    print("=" * 50)
    
    tester = LifeOSAPITester()
    
    # Track results for each test category
    results = {}
    
    try:
        # Test main dashboard
        results['dashboard'] = tester.test_dashboard_endpoint()
        
        # Test all endpoints systematically
        results['health'] = tester.test_health_endpoints()
        results['productivity'] = tester.test_productivity_endpoints()
        results['habits'] = tester.test_habits_endpoints()
        results['expenses'] = tester.test_expenses_endpoints()
        results['scores'] = tester.test_scores_endpoints()
        results['memories'] = tester.test_memories_endpoints()
        results['coach'] = tester.test_coach_endpoints()
        results['simulation'] = tester.test_simulate_endpoint()
        
    except KeyboardInterrupt:
        print("\n❌ Tests interrupted by user")
        return 1
    except Exception as e:
        print(f"\n❌ Critical error during testing: {str(e)}")
        return 1
    
    # Print comprehensive results
    print("\n" + "=" * 50)
    print("📊 TEST RESULTS SUMMARY")
    print("=" * 50)
    print(f"✅ Total tests passed: {tester.tests_passed}")
    print(f"❌ Total tests failed: {tester.tests_run - tester.tests_passed}")
    print(f"🔢 Total tests run: {tester.tests_run}")
    print(f"📈 Success rate: {(tester.tests_passed/tester.tests_run)*100:.1f}%" if tester.tests_run > 0 else "No tests run")
    
    # Category breakdown
    print("\n📋 Results by Category:")
    for category, success in results.items():
        status = "✅ PASS" if success else "❌ FAIL"
        print(f"   {category.capitalize()}: {status}")
    
    # Show errors if any
    if tester.errors:
        print("\n❌ ERRORS ENCOUNTERED:")
        for error in tester.errors:
            print(f"   • {error}")
    
    # Final verdict
    overall_success = tester.tests_passed == tester.tests_run
    if overall_success:
        print(f"\n🎉 ALL TESTS PASSED! API is working correctly.")
    else:
        print(f"\n⚠️  {tester.tests_run - tester.tests_passed} test(s) failed. See details above.")
    
    return 0 if overall_success else 1

if __name__ == "__main__":
    sys.exit(main())