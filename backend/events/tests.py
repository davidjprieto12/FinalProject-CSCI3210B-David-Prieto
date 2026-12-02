from django.test import TestCase
from django.db import connection
from django.test.utils import CaptureQueriesContext
from django.core.cache import cache

from rest_framework.exceptions import ValidationError, NotFound
from rest_framework.test import APITestCase

from accounts.models import User
from boards.models import Board, Membership
from .models import ActivityLog, Event, RSVP, Comment
from .services import change_status, remove_rsvp, set_rsvp

from io import StringIO
from django.core.management import call_command

def make_board(owner, name="Test board"):
    board = Board.objects.create(name=name, owner=owner)
    Membership.objects.create(board=board, user=owner, role=Membership.Role.OWNER)
    return board


def make_event(**fields):
    # Create an event, putting it on a board owned by its creator if no board is given
    if "board" not in fields:
        owner = fields.get("created_by") or User.objects.get_or_create(username="board_owner")[0]
        fields["board"] = Board.objects.filter(owner=owner).first() or make_board(owner)
    return Event.objects.create(**fields)

class ChangeStatusTests(TestCase):
    def setUp(self):
        self.user = User.objects.create_user(username="alex", password="testpass123")

    def test_legal_move_saves_status_and_logs(self):
        event = make_event(title="Pizza", status="idea")
        change_status(event, "planning", self.user)
        event.refresh_from_db()
        self.assertEqual(event.status, "planning")
        self.assertEqual(ActivityLog.objects.filter(event=event).count(), 1)

    def test_illegal_move_is_rejected_and_not_logged(self):
        event = make_event(title="Pizza", status="idea")
        with self.assertRaises(ValidationError):
            change_status(event, "done", self.user)
        event.refresh_from_db()
        self.assertEqual(event.status, "idea")
        self.assertEqual(ActivityLog.objects.count(), 0)

    def test_confirming_requires_date_and_location(self):
        event = make_event(title="Pizza", status="open")
        with self.assertRaises(ValidationError):
            change_status(event, "confirmed", self.user)

class RsvpTests(TestCase):
    def setUp(self):
        self.alex = User.objects.create_user(username="alex", password="testpass123")
        self.sam = User.objects.create_user(username="sam", password="testpass123")

    def make_event(self, **kwargs):
        fields = {"title": "Pizza", "status": "open", "max_attendees": 1}
        fields.update(kwargs)
        return make_event(**fields)

    def test_going_saves_rsvp(self):
        event = self.make_event()
        set_rsvp(event, self.alex, "going")
        self.assertEqual(RSVP.objects.filter(event=event, response="going").count(), 1)

    def test_full_event_rejects_another_going(self):
        event = self.make_event(max_attendees=1)
        set_rsvp(event, self.alex, "going")
        with self.assertRaises(ValidationError):
            set_rsvp(event, self.sam, "going")
        self.assertEqual(RSVP.objects.filter(event=event).count(), 1)

    def test_full_event_still_allows_maybe(self):
        event = self.make_event(max_attendees=1)
        set_rsvp(event, self.alex, "going")
        set_rsvp(event, self.sam, "maybe")
        self.assertEqual(RSVP.objects.filter(event=event).count(), 2)

    def test_already_going_user_can_resubmit_when_full(self):
        event = self.make_event(max_attendees=1)
        set_rsvp(event, self.alex, "going")
        set_rsvp(event, self.alex, "going")  # must not raise
        self.assertEqual(RSVP.objects.filter(event=event).count(), 1)

    def test_rsvp_rejected_when_event_not_open(self):
        event = self.make_event(status="idea")
        with self.assertRaises(ValidationError):
            set_rsvp(event, self.alex, "going")

    def test_remove_deletes_rsvp(self):
        event = self.make_event()
        set_rsvp(event, self.alex, "going")
        remove_rsvp(event, self.alex)
        self.assertEqual(RSVP.objects.filter(event=event).count(), 0)

class EventEditTests(APITestCase):
    def setUp(self):
        self.alex = User.objects.create_user(username="alex", password="testpass123")
        self.sam = User.objects.create_user(username="sam", password="testpass123")
        self.event = make_event(
            title="Pizza", status="open", max_attendees=5, created_by=self.alex
        )
        Membership.objects.create(board=self.event.board, user=self.sam)
        self.url = f"/api/events/{self.event.pk}/"

    def test_creator_can_edit(self):
        self.client.force_authenticate(self.alex)
        response = self.client.patch(self.url, {"title": "Pizza night"}, format="json")
        self.assertEqual(response.status_code, 200)
        self.assertEqual(response.data["title"], "Pizza night")

    def test_other_member_cannot_edit(self):
        self.client.force_authenticate(self.sam)
        response = self.client.patch(self.url, {"title": "Hijacked"}, format="json")
        self.assertEqual(response.status_code, 403)

    def test_cannot_lower_capacity_below_going_count(self):
        RSVP.objects.create(event=self.event, user=self.alex, response="going")
        RSVP.objects.create(event=self.event, user=self.sam, response="going")
        self.client.force_authenticate(self.alex)
        response = self.client.patch(self.url, {"max_attendees": 1}, format="json")
        self.assertEqual(response.status_code, 400)

class CommentApiTests(APITestCase):
    def setUp(self):
        self.user = User.objects.create_user(username="alex", password="testpass123")
        self.event = make_event(title="Pizza", status="open")
        Membership.objects.create(board=self.event.board, user=self.user)
        self.url = f"/api/events/{self.event.pk}/comments/"

    def test_requires_login(self):
        self.assertEqual(self.client.get(self.url).status_code, 401)

    def test_post_sets_author_from_logged_in_user(self):
        self.client.force_authenticate(self.user)
        response = self.client.post(self.url, {"body": "I'll bring snacks"}, format="json")
        self.assertEqual(response.status_code, 201)
        self.assertEqual(response.data["author"]["username"], "alex")

    def test_blank_body_is_rejected(self):
        self.client.force_authenticate(self.user)
        response = self.client.post(self.url, {"body": "   "}, format="json")
        self.assertEqual(response.status_code, 400)

class EventListQueryTests(APITestCase):
    def setUp(self):
        self.user = User.objects.create_user(username="alex", password="testpass123")
        self.client.force_authenticate(self.user)

    def count_list_queries(self):
        with CaptureQueriesContext(connection) as ctx:
            response = self.client.get("/api/events/")
        self.assertEqual(response.status_code, 200)
        return len(ctx)

    def test_query_count_does_not_grow_with_events(self):
        for i in range(3):
            make_event(title=f"Event {i}", created_by=self.user)
        few = self.count_list_queries()
        for i in range(10):
            make_event(title=f"More {i}", created_by=self.user)
        many = self.count_list_queries()
        self.assertEqual(few, many)

    def test_list_includes_creator_name(self):
        make_event(title="Pizza", created_by=self.user)
        response = self.client.get("/api/events/")
        self.assertEqual(response.data[0]["creator"]["username"], "alex")

class ActivityApiTests(APITestCase):
    def setUp(self):
        self.user = User.objects.create_user(username="alex", password="testpass123")
        self.client.force_authenticate(self.user)

    def test_create_and_status_change_are_both_logged(self):
        board = make_board(self.user)
        created = self.client.post("/api/events/", {"title": "Pizza", "board": board.pk}, format="json")
        self.assertEqual(created.status_code, 201)
        self.assertEqual(created.data["creator"]["username"], "alex")

        event_id = created.data["id"]
        self.client.post(
            f"/api/events/{event_id}/transition/", {"status": "planning"}, format="json"
        )
        response = self.client.get(f"/api/events/{event_id}/activity/")
        self.assertEqual(response.status_code, 200)
        actions = sorted(entry["action"] for entry in response.data)
        self.assertEqual(actions, ["created", "status_changed"])

class StaleEventTests(TestCase):
    def setUp(self):
        self.user = User.objects.create_user(username="alex", password="testpass123")

    def test_status_change_on_deleted_event_raises_not_found(self):
        stale = make_event(title="Pizza", status="idea")
        Event.objects.filter(pk=stale.pk).delete()  # deleted after the view loaded it
        with self.assertRaises(NotFound):
            change_status(stale, "planning", self.user)

    def test_rsvp_on_deleted_event_raises_not_found(self):
        stale = make_event(title="Pizza", status="open")
        Event.objects.filter(pk=stale.pk).delete()
        with self.assertRaises(NotFound):
            set_rsvp(stale, self.user, "going")

class SeedDataTests(TestCase):
    def run_seed(self):
        call_command("seed_data", stdout=StringIO())

    def test_creates_users_and_events_in_every_status(self):
        self.run_seed()
        self.assertEqual(User.objects.filter(username__startswith="demo_").count(), 4)
        statuses = set(Event.objects.values_list("status", flat=True))
        self.assertEqual(statuses, {value for value, _ in Event.Status.choices})

    def test_is_safe_to_run_twice(self):
        self.run_seed()
        first = Event.objects.count()
        self.run_seed()
        self.assertEqual(Event.objects.count(), first)
        self.assertEqual(User.objects.filter(username__startswith="demo_").count(), 4)

    def test_demo_login_works(self):
        self.run_seed()
        admin = User.objects.get(username="demo_admin")
        self.assertTrue(admin.check_password("demo1234"))
        self.assertEqual(admin.role, "admin")

class EventFilterTests(APITestCase):
    def setUp(self):
        self.user = User.objects.create_user(username="alex", password="testpass123")
        self.client.force_authenticate(self.user)
        self.board = make_board(self.user)
        make_event(title="Pizza night", status="idea", location="Alex's place", board=self.board)
        make_event(title="Beach day", status="open", description="Bring sunscreen", board=self.board)
        make_event(title="Board games", status="open", location="Downtown", board=self.board)

    def titles(self, **params):
        response = self.client.get("/api/events/", params)
        self.assertEqual(response.status_code, 200)
        return sorted(event["title"] for event in response.data)

    def test_no_params_returns_everything(self):
        self.assertEqual(len(self.titles()), 3)

    def test_filter_by_status(self):
        self.assertEqual(self.titles(status="open"), ["Beach day", "Board games"])

    def test_search_is_case_insensitive(self):
        self.assertEqual(self.titles(search="PIZZA"), ["Pizza night"])

    def test_search_covers_description_and_location(self):
        self.assertEqual(self.titles(search="sunscreen"), ["Beach day"])
        self.assertEqual(self.titles(search="downtown"), ["Board games"])

    def test_status_and_search_combine(self):
        self.assertEqual(self.titles(status="open", search="beach"), ["Beach day"])
        self.assertEqual(self.titles(status="idea", search="beach"), [])

    def test_invalid_status_returns_400(self):
        response = self.client.get("/api/events/", {"status": "nonsense"})
        self.assertEqual(response.status_code, 400)

class BoardIsolationTests(APITestCase):
    def setUp(self):
        cache.clear()
        self.alex = User.objects.create_user(username="alex", password="testpass123")
        self.sam = User.objects.create_user(username="sam", password="testpass123")
        self.alex_board = make_board(self.alex)
        self.sam_board = make_board(self.sam)
        self.alex_event = make_event(
            title="Alex's event", board=self.alex_board, created_by=self.alex, status="open"
        )
        self.client.force_authenticate(self.sam)  # Sam is NOT on Alex's board

    def test_list_excludes_other_boards_events(self):
        response = self.client.get("/api/events/")
        self.assertEqual(response.status_code, 200)
        self.assertEqual(response.data, [])

    def test_cannot_read_other_boards_event(self):
        response = self.client.get(f"/api/events/{self.alex_event.pk}/")
        self.assertEqual(response.status_code, 404)

    def test_cannot_use_sub_resources_of_other_boards_events(self):
        base = f"/api/events/{self.alex_event.pk}"
        self.assertEqual(self.client.get(f"{base}/comments/").status_code, 404)
        self.assertEqual(
            self.client.post(f"{base}/comments/", {"body": "hi"}, format="json").status_code, 404
        )
        self.assertEqual(self.client.get(f"{base}/activity/").status_code, 404)
        self.assertEqual(
            self.client.put(f"{base}/rsvp/", {"response": "going"}, format="json").status_code, 404
        )
        self.assertEqual(
            self.client.post(f"{base}/transition/", {"status": "confirmed"}, format="json").status_code,
            404,
        )

    def test_cannot_edit_or_delete_other_boards_event(self):
        url = f"/api/events/{self.alex_event.pk}/"
        self.assertEqual(self.client.patch(url, {"title": "x"}, format="json").status_code, 404)
        self.assertEqual(self.client.delete(url).status_code, 404)

    def test_cannot_create_event_on_other_board(self):
        response = self.client.post(
            "/api/events/", {"title": "Sneaky", "board": self.alex_board.pk}, format="json"
        )
        self.assertEqual(response.status_code, 400)
        self.assertIn("board", response.data)

    def test_foreign_and_missing_boards_give_the_same_error(self):
        foreign = self.client.post(
            "/api/events/", {"title": "x", "board": self.alex_board.pk}, format="json"
        )
        missing = self.client.post("/api/events/", {"title": "x", "board": 99999}, format="json")
        self.assertEqual(foreign.data, missing.data)

    def test_board_list_and_detail_are_private(self):
        listing = self.client.get("/api/boards/")
        self.assertEqual([b["id"] for b in listing.data], [self.sam_board.pk])
        self.assertEqual(self.client.get(f"/api/boards/{self.alex_board.pk}/").status_code, 404)

    def test_joining_grants_access(self):
        join = self.client.post(
            "/api/boards/join/", {"invite_code": self.alex_board.invite_code}, format="json"
        )
        self.assertEqual(join.status_code, 201)
        self.assertEqual(self.client.get(f"/api/events/{self.alex_event.pk}/").status_code, 200)

    def test_non_creator_member_cannot_delete_but_owner_can(self):
        Membership.objects.create(board=self.alex_board, user=self.sam)  # Sam joins as member
        url = f"/api/events/{self.alex_event.pk}/"
        self.assertEqual(self.client.delete(url).status_code, 403)
        self.client.force_authenticate(self.alex)  # Alex is the creator and the owner
        self.assertEqual(self.client.delete(url).status_code, 204)

class CommentEditTests(APITestCase):
    def setUp(self):
        cache.clear()
        self.owner = User.objects.create_user(username="owner", password="testpass123")
        self.author = User.objects.create_user(username="author", password="testpass123")
        self.other = User.objects.create_user(username="other", password="testpass123")
        board = make_board(self.owner)
        for user in (self.author, self.other):
            Membership.objects.create(board=board, user=user)
        event = make_event(title="Pizza", board=board, created_by=self.owner)
        self.comment = Comment.objects.create(event=event, author=self.author, body="Original")
        self.url = f"/api/comments/{self.comment.pk}/"

    def test_author_can_edit_and_it_is_marked_edited(self):
        self.client.force_authenticate(self.author)
        response = self.client.patch(self.url, {"body": "Changed"}, format="json")
        self.assertEqual(response.status_code, 200)
        self.assertEqual(response.data["body"], "Changed")
        self.assertIsNotNone(response.data["edited_at"])

    def test_nobody_else_can_edit_not_even_the_owner(self):
        for user in (self.other, self.owner):
            self.client.force_authenticate(user)
            self.assertEqual(
                self.client.patch(self.url, {"body": "Hijack"}, format="json").status_code, 403
            )

    def test_delete_allowed_for_author_and_owner_only(self):
        self.client.force_authenticate(self.other)
        self.assertEqual(self.client.delete(self.url).status_code, 403)
        self.client.force_authenticate(self.owner)
        self.assertEqual(self.client.delete(self.url).status_code, 204)

    def test_non_member_gets_404(self):
        outsider = User.objects.create_user(username="outsider", password="testpass123")
        self.client.force_authenticate(outsider)
        self.assertEqual(self.client.patch(self.url, {"body": "x"}, format="json").status_code, 404)

    def test_blank_edit_is_rejected(self):
        self.client.force_authenticate(self.author)
        self.assertEqual(self.client.patch(self.url, {"body": "  "}, format="json").status_code, 400)

class InputSafetyTests(APITestCase):
    def setUp(self):
        cache.clear()
        self.user = User.objects.create_user(username="alex", password="testpass123")
        self.board = make_board(self.user)
        self.client.force_authenticate(self.user)

    def post_event(self, **fields):
        return self.client.post("/api/events/", {"board": self.board.pk, **fields}, format="json")

    def test_html_is_stripped_from_event_text(self):
        response = self.post_event(title="<script>alert(1)</script>Pizza <b>night</b>")
        self.assertEqual(response.status_code, 201)
        self.assertNotIn("<", response.data["title"])

    def test_tag_only_title_is_rejected(self):
        self.assertEqual(self.post_event(title="<b></b>").status_code, 400)

    def test_sql_injection_strings_are_inert(self):
        self.post_event(title="Pizza")
        found = self.client.get("/api/events/", {"search": "' OR 1=1 --"})
        self.assertEqual((found.status_code, found.data), (200, []))
        self.assertEqual(self.post_event(title="'; DROP TABLE events_event; --").status_code, 201)
        self.assertEqual(Event.objects.count(), 2)  # table still exists, string stored as text

    def test_api_responses_are_not_cacheable(self):
        self.assertIn("no-store", self.client.get("/api/boards/")["Cache-Control"])