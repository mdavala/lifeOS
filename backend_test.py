import requests
import sys
import json
from datetime import datetime, timedelta

class MeetingsAPITester:
    def __init__(self, base_url="https://life-os-20.preview.emergentagent.com"):
        self.base_url = base_url
        self.tests_run = 0
        self.tests_passed = 0
        self.test_results = []
        self.created_meeting_id = None

    def run_test(self, name, method, endpoint, expected_status, data=None, timeout=10):
        """Run a single API test"""
        url = f"{self.base_url}/api/{endpoint}"
        headers = {'Content-Type': 'application/json'}

        self.tests_run += 1
        print(f"\n🔍 Testing {name}...")
        print(f"   URL: {url}")
        
        try:
            if method == 'GET':
                response = requests.get(url, headers=headers, timeout=timeout)
            elif method == 'POST':
                response = requests.post(url, json=data, headers=headers, timeout=timeout)
            elif method == 'PUT':
                response = requests.put(url, json=data, headers=headers, timeout=timeout)
            elif method == 'DELETE':
                response = requests.delete(url, headers=headers, timeout=timeout)

            success = response.status_code == expected_status
            response_data = {}
            
            try:
                response_data = response.json() if response.content else {}
            except:
                response_data = {"raw_text": response.text[:200]}

            if success:
                self.tests_passed += 1
                print(f"✅ Passed - Status: {response.status_code}")
                if response_data and isinstance(response_data, dict):
                    if 'title' in response_data:
                        print(f"   Response: Meeting '{response_data.get('title', 'Unknown')}' - Status: {response_data.get('status', 'N/A')}")
                    elif isinstance(response_data, list) and len(response_data) > 0:
                        print(f"   Response: List with {len(response_data)} items")
                        if response_data[0].get('title'):
                            print(f"   First item: {response_data[0].get('title', 'Unknown')}")
                    elif '_id' in response_data:
                        print(f"   Created/Updated ID: {response_data.get('_id', 'Unknown')}")
            else:
                print(f"❌ Failed - Expected {expected_status}, got {response.status_code}")
                if response.content:
                    print(f"   Error response: {response.text[:300]}")

            self.test_results.append({
                "name": name,
                "method": method,
                "endpoint": endpoint,
                "expected_status": expected_status,
                "actual_status": response.status_code,
                "success": success,
                "response_data": response_data
            })

            return success, response_data

        except Exception as e:
            print(f"❌ Failed - Error: {str(e)}")
            self.test_results.append({
                "name": name,
                "method": method,
                "endpoint": endpoint,
                "expected_status": expected_status,
                "actual_status": None,
                "success": False,
                "error": str(e)
            })
            return False, {}

    def test_meetings_endpoints(self):
        """Test all meetings-related endpoints"""
        
        # 1. Get all meetings
        print("\n🏠 Testing Basic Meeting Endpoints")
        success, meetings = self.run_test("Get All Meetings", "GET", "meetings", 200)
        
        # 2. Get upcoming meetings
        success, upcoming = self.run_test("Get Upcoming Meetings", "GET", "meetings/upcoming", 200)
        
        # 3. Get today's meetings
        success, today_meetings = self.run_test("Get Today's Meetings", "GET", "meetings/today", 200)
        
        # 4. Get meeting reminders
        success, reminders = self.run_test("Get Meeting Reminders", "GET", "meetings/reminders?window_minutes=30", 200)

        # 5. Get meetings in date range
        today = datetime.now().strftime('%Y-%m-%d')
        next_week = (datetime.now() + timedelta(days=7)).strftime('%Y-%m-%d')
        success, range_meetings = self.run_test("Get Meetings Range", "GET", f"meetings/range?start={today}&end={next_week}", 200)

        print("\n📝 Testing Meeting CRUD Operations")
        
        # 6. Create a new meeting
        new_meeting = {
            "title": "Test Meeting - Calendar Testing",
            "date": "2025-03-20",
            "start_time": "14:00",
            "duration_minutes": 60,
            "location": "Conference Room B",
            "attendees": ["Alice", "Bob", "Charlie"],
            "description": "Testing meeting creation for calendar feature",
            "agenda": "1. Test agenda item\n2. Verify functionality\n3. Check AI features",
            "meeting_type": "general"
        }
        
        success, created = self.run_test("Create New Meeting", "POST", "meetings", 201, new_meeting)
        
        if success and created.get('_id'):
            self.created_meeting_id = created['_id']
            print(f"   📊 Created meeting with ID: {self.created_meeting_id}")
            
            # 7. Get specific meeting details
            success, details = self.run_test("Get Meeting Details", "GET", f"meetings/{self.created_meeting_id}", 200)
            
            # 8. Update meeting
            update_data = {
                "title": "Updated Test Meeting - Calendar Testing",
                "status": "in_progress"
            }
            success, updated = self.run_test("Update Meeting", "PUT", f"meetings/{self.created_meeting_id}", 200, update_data)
            
            print("\n💬 Testing Meeting Minutes and AI Features")
            
            # 9. Save meeting minutes
            meeting_notes = {
                "raw_notes": "Meeting started at 2:00 PM.\n\nDiscussion points:\n- Reviewed calendar functionality\n- Alice will implement the frontend changes by Friday\n- Bob will test the API endpoints\n- Charlie will review the documentation\n\nDecisions made:\n- Approve the new calendar design\n- Schedule weekly testing sessions\n\nAction items:\n- Alice: Complete frontend implementation (Due: Friday)\n- Bob: Test all API endpoints (Due: Thursday)\n- Charlie: Update user documentation (Due: Monday)\n\nRisks identified:\n- Potential delay if API changes are needed\n- Integration testing may take longer than expected\n\nNext steps:\n- Follow up meeting scheduled for next Tuesday\n- Daily standup to track progress"
            }
            
            success, minutes_saved = self.run_test("Save Meeting Minutes", "POST", f"meetings/{self.created_meeting_id}/minutes", 200, meeting_notes)
            
            if success:
                # 10. AI Summarize meeting minutes (this may take 5-10 seconds)
                print("   ⏳ AI Summarization may take 5-10 seconds...")
                success, summary = self.run_test("AI Summarize Meeting", "POST", f"meetings/{self.created_meeting_id}/minutes/summarize", 200, timeout=15)
                
                if success and summary.get('action_items_created'):
                    print(f"   🤖 AI created {summary['action_items_created']} action items")
            
            print("\n✅ Testing Action Items Management")
            
            # 11. Get action items for meeting
            success, action_items = self.run_test("Get Action Items", "GET", f"meetings/{self.created_meeting_id}/action-items", 200)
            
            # 12. Create manual action item
            manual_action = {
                "title": "Manual test action item",
                "assignee": "Test User",
                "due_date": "2025-03-25",
                "priority": "high"
            }
            success, created_action = self.run_test("Create Action Item", "POST", f"meetings/{self.created_meeting_id}/action-items", 201, manual_action)
            
            if success and created_action.get('_id'):
                action_id = created_action['_id']
                
                # 13. Update action item status
                action_update = {"status": "done"}
                success, updated_action = self.run_test("Update Action Item Status", "PUT", f"meetings/{self.created_meeting_id}/action-items/{action_id}", 200, action_update)
                
                # 14. Delete action item
                success, deleted_action = self.run_test("Delete Action Item", "DELETE", f"meetings/{self.created_meeting_id}/action-items/{action_id}", 200)
            
            # 15. Final update meeting to completed status
            completion_update = {"status": "completed"}
            success, completed = self.run_test("Mark Meeting Complete", "PUT", f"meetings/{self.created_meeting_id}", 200, completion_update)
            
            # 16. Clean up - delete test meeting
            success, deleted = self.run_test("Delete Test Meeting", "DELETE", f"meetings/{self.created_meeting_id}", 200)
        
        print("\n🎯 Additional Meeting Features")
        
        # 17. Check if Team Standup meeting exists (mentioned in context)
        all_meetings_check = self.run_test("Check for Team Standup Meeting", "GET", "meetings", 200)
        if all_meetings_check[0] and all_meetings_check[1]:
            team_standups = [m for m in all_meetings_check[1] if 'standup' in m.get('title', '').lower() or 'team standup' in m.get('title', '').lower()]
            if team_standups:
                print(f"   📅 Found {len(team_standups)} existing Team Standup meeting(s)")
                standup = team_standups[0]
                print(f"   Details: {standup.get('title')} on {standup.get('date')} at {standup.get('start_time')}")
            else:
                print("   📅 No existing Team Standup meetings found")

    def print_summary(self):
        print(f"\n📊 Backend API Test Summary")
        print(f"Tests run: {self.tests_run}")
        print(f"Tests passed: {self.tests_passed}")
        print(f"Success rate: {(self.tests_passed/self.tests_run)*100:.1f}%")
        
        if self.tests_passed < self.tests_run:
            print(f"\n❌ Failed Tests:")
            for result in self.test_results:
                if not result['success']:
                    print(f"   - {result['name']}: {result.get('error', 'Status code mismatch')}")
        
        return self.tests_passed == self.tests_run

def main():
    print("🧪 LIFE.OS Meetings Calendar - Backend API Testing")
    print("=" * 60)
    
    tester = MeetingsAPITester()
    
    try:
        tester.test_meetings_endpoints()
        success = tester.print_summary()
        
        return 0 if success else 1
        
    except Exception as e:
        print(f"\n💥 Critical error during testing: {str(e)}")
        return 1

if __name__ == "__main__":
    sys.exit(main())