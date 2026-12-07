"""Kitchens, friends, editing, sharing and the recipe scout. ILMU calls are mocked."""

import json

import pytest

from app import ilmu
from tests.test_api import client, fake_ilmu, jpeg_bytes, scan  # noqa: F401 (client is a fixture)

QUESTION = [{"target": "i1", "text": "Mak, berapa santan?"}]


def join(client, name="Kitchen A"):
    body = client.post("/api/kitchens", json={"name": name}).json()
    return {"X-Kitchen-Key": body["key"]}, body["kitchen"]


def edit_of(recipe, **changes):
    keep = ("title", "tags", "dish", "ingredients", "steps")
    return {**{k: recipe[k] for k in keep}, **changes}


@pytest.fixture()
def book(client, monkeypatch):  # noqa: F811
    fake_ilmu(monkeypatch, audit_questions=QUESTION)
    headers, kitchen = join(client)
    return client, headers, kitchen, scan(client, headers=headers).json()


def test_recipes_are_private_to_the_kitchen(book):
    client, a, _, recipe = book
    b, _ = join(client, "Kitchen B")
    assert recipe["mine"] is True
    for stranger in (b, {}):
        assert client.get("/api/recipes", headers=stranger).json()["recipes"] == []
        assert client.get(f"/api/recipes/{recipe['id']}", headers=stranger).status_code == 404
        assert client.get(f"/api/recipes/{recipe['id']}/image", headers=stranger).status_code == 404
    assert client.get(f"/api/recipes/{recipe['id']}/image", headers=a).status_code == 200
    assert client.get("/api/recipes", headers={"X-Kitchen-Key": "wrong"}).status_code == 401


def test_edit_marks_only_changed_lines_and_closes_its_question(book):
    client, a, _, recipe = book
    body = edit_of(recipe, title="Kari Mak", dish="curry")
    body["ingredients"] = [{**recipe["ingredients"][0], "quantity": "2 cawan"}, {"name": "garam", "quantity": "1 tsp"}]
    out = client.put(f"/api/recipes/{recipe['id']}", headers=a, json=body).json()
    assert (out["title"], out["dish"], out["status"]) == ("Kari Mak", "curry", "verified")
    assert [(i["id"], i["provenance"]) for i in out["ingredients"]] == [("i1", "edited"), ("i2", "edited")]
    assert out["steps"][0]["provenance"] == "handwritten"
    assert out["raw_text"] == recipe["raw_text"] and out["has_image"]


def test_edit_after_answering_keeps_mums_badge_on_untouched_lines(book):
    client, a, _, recipe = book
    url = f"/api/recipes/{recipe['id']}"
    answered = client.post(f"{url}/clarify", headers=a, data={"question_id": "q1", "text": "dua cawan"}).json()["recipe"]
    out = client.put(url, headers=a, json=edit_of(answered, steps=[{"id": "s1", "text": "tumis 5 minit"}])).json()
    assert out["ingredients"][0]["provenance"] == "voice_confirmed"
    assert out["steps"][0]["provenance"] == "edited"


def test_removed_line_takes_its_question_with_it(book):
    client, a, _, recipe = book
    out = client.put(f"/api/recipes/{recipe['id']}", headers=a, json=edit_of(recipe, ingredients=[])).json()
    assert out["questions"] == [] and out["status"] == "verified"


def test_bad_edit_gives_a_readable_message(book):
    client, a, _, recipe = book
    res = client.put(f"/api/recipes/{recipe['id']}", headers=a, json=edit_of(recipe, title=" "))
    assert res.status_code == 422 and isinstance(res.json()["detail"], str)


def test_friends_see_each_other_but_cannot_change(book):
    client, a, kitchen, recipe = book
    b, _ = join(client, "Kitchen B")
    code = kitchen["code"].lower()
    joined = client.post("/api/kitchens/me/friends", headers=b, json={"code": f"{code[:3]}-{code[3:]}"}).json()
    assert [f["name"] for f in joined["friends"]] == ["Kitchen A"]
    seen = client.get("/api/recipes", headers=b).json()["recipes"][0]
    assert seen["mine"] is False and seen["kitchen_name"] == "Kitchen A"
    url = f"/api/recipes/{recipe['id']}"
    assert client.put(url, headers=b, json=edit_of(recipe)).status_code == 403
    assert client.delete(url, headers=b).status_code == 403
    assert client.post(f"{url}/share", headers=b, json={}).status_code == 403
    assert client.post(f"{url}/clarify", headers=b, data={"question_id": "q1", "text": "x"}).status_code == 403

    copy = client.post("/api/recipes/copy", headers=b, json={"recipe_id": recipe["id"]}).json()
    assert copy["mine"] and copy["from_name"] == "Kitchen A" and copy["id"] != recipe["id"] and not copy["has_image"]

    left = client.delete(f"/api/kitchens/me/friends/{joined['friends'][0]['id']}", headers=b).json()
    assert left["friends"] == []
    assert client.get("/api/kitchens/me", headers=a).json()["friends"] == []
    assert client.get(url, headers=b).status_code == 404


def test_removing_a_friend_changes_my_code(book):
    client, a, kitchen, _ = book
    b, other = join(client, "Kitchen B")
    client.post("/api/kitchens/me/friends", headers=b, json={"code": kitchen["code"]})
    client.delete(f"/api/kitchens/me/friends/{other['id']}", headers=a)
    assert client.post("/api/kitchens/me/friends", headers=b, json={"code": kitchen["code"]}).status_code == 404


def test_own_or_unknown_code(book):
    client, a, kitchen, _ = book
    assert client.post("/api/kitchens/me/friends", headers=a, json={"code": kitchen["code"]}).status_code == 400
    assert client.post("/api/kitchens/me/friends", headers=a, json={"code": "nope"}).status_code == 404


def test_old_app_recipe_can_be_kept_once(client, monkeypatch):  # noqa: F811
    fake_ilmu(monkeypatch)
    old = scan(client).json()  # no key: the first app version
    a, _ = join(client)
    assert client.put(f"/api/recipes/{old['id']}", headers=a, json=edit_of(old)).status_code == 403
    kept = client.post("/api/recipes/copy", headers=a, json={"recipe_id": old["id"]}).json()
    assert kept["id"] == old["id"] and kept["mine"] and kept["has_image"]
    b, _ = join(client, "B")
    assert client.get("/api/recipes", headers=b).json()["recipes"] == []


def test_share_page_escapes_hides_notes_and_can_be_stopped(book):
    client, a, _, recipe = book
    url = f"/api/recipes/{recipe['id']}"
    body = edit_of(recipe, title="<script>alert(1)</script>")
    body["ingredients"][0]["note"] = "family secret"
    client.put(url, headers=a, json=body)
    shared = client.post(f"{url}/share", headers=a, json={"style": "night", "message": "Try <b>this</b>"}).json()
    share_id = shared["recipe"]["share_id"]
    assert shared["url"].endswith(f"/r/{share_id}")
    page = client.get(f"/r/{share_id}")
    assert page.status_code == 200 and "script" not in page.headers["content-security-policy"]
    assert "<script>" not in page.text and "<b>this" not in page.text and 'class="night"' in page.text
    assert "family secret" not in page.text
    public = client.get(f"/api/shared/{share_id}").json()
    assert "family secret" not in json.dumps(public) and "raw_text" not in public and "id" not in public

    b, _ = join(client, "B")
    copy = client.post("/api/recipes/copy", headers=b, json={"share_id": share_id}).json()
    assert copy["mine"] and copy["ingredients"][0]["note"] is None and copy["share_id"] == ""

    client.delete(f"{url}/share", headers=a)
    assert client.get(f"/r/{share_id}").status_code == 404
    assert client.post("/api/recipes/copy", headers=b, json={"share_id": share_id}).status_code == 404


def test_join_page_never_reveals_a_kitchen(book):
    client, _, kitchen, _ = book
    real, fake = client.get(f"/join/{kitchen['code']}"), client.get('/join/"><img')
    assert real.status_code == fake.status_code == 200
    assert kitchen["name"] not in real.text and "<img" not in fake.text


def test_delete(book):
    client, a, _, recipe = book
    assert client.delete(f"/api/recipes/{recipe['id']}", headers=a).status_code == 200
    assert client.get(f"/api/recipes/{recipe['id']}", headers=a).status_code == 404


# --- scout ---

def fake_search(monkeypatch, versions, pages):
    asked = []

    def search(system, user):
        asked.append(json.loads(user))
        return json.dumps({"versions": versions}), pages, ["kari ayam recipe"]

    monkeypatch.setattr(ilmu, "web_search", search)
    return asked


def test_scout_keeps_only_links_the_search_returned(book, monkeypatch):
    client, a, _, recipe = book
    asked = fake_search(
        monkeypatch,
        [
            {"url": "https://www.one.example/kari", "title": "One", "style": "rich", "facts": ["3 cups santan"]},
            {"url": "https://invented.example/kari", "title": "Invented"},
            {"url": "https://one.example/other", "title": "Same site"},
        ],
        {"https://www.one.example/kari": "One", "https://one.example/other": "Other"},
    )
    diff = {"topic": "Santan", "mine": "agak-agak", "theirs": "3 cups", "effect": "richer", "change": "Use 3 cups santan"}
    monkeypatch.setattr(ilmu, "chat", lambda *a, **k: json.dumps(
        {"summary": "ok", "versions": [{"n": 1, "differences": [diff, diff | {"change": "Add 7 chillies"}]}, {"n": 9, "differences": [diff]}]}))
    out = client.post("/api/scout", headers=a, data={"recipe_id": recipe["id"], "text": "richer"}).json()
    assert [v["site"] for v in out["versions"]] == ["one.example"]
    assert out["versions"][0]["differences"] == [diff] and out["summary"] == "ok"
    # Her steps, amounts and notes stay out of the web search.
    assert set(asked[0]) == {"dish", "wish", "main_ingredients"} and asked[0]["main_ingredients"] == ["santan"]


def test_scout_by_voice_without_a_recipe(book, monkeypatch):
    client, a, _, _ = book
    fake_search(monkeypatch, [{"url": "https://x.example/a", "title": "A"}], {"https://x.example/a": "A"})
    out = client.post("/api/scout", headers=a, files={"audio": ("q.m4a", b"x", "audio/mp4")}).json()
    assert out["dish"] == "dua cawan santan" and out["versions"][0]["differences"] == []


def test_scout_nothing_found_or_no_dish(book, monkeypatch):
    client, a, _, _ = book
    asked = fake_search(monkeypatch, [], {})
    assert client.post("/api/scout", headers=a, data={"dish": "zzz"}).status_code == 404
    assert len(asked) == 2  # searched once more before giving up
    assert client.post("/api/scout", headers=a, data={"dish": " "}).status_code == 400


def test_scout_has_a_tighter_limit(book, monkeypatch):
    client, a, _, _ = book
    fake_search(monkeypatch, [{"url": "https://x.example/a"}], {"https://x.example/a": "A"})
    monkeypatch.setenv("RATE_LIMIT", "10")
    codes = [client.post("/api/scout", headers=a, data={"dish": "kari"}).status_code for _ in range(4)]
    assert codes == [200, 200, 200, 429]


def test_adapt_previews_then_saves_beside_the_original(book, monkeypatch):
    client, a, _, recipe = book
    url = f"/api/recipes/{recipe['id']}"
    monkeypatch.setattr(ilmu, "chat", lambda *a, **k: json.dumps({
        "title": "Kari Test, richer",
        "ingredients": [{"id": "i1", "name": "santan", "quantity": "agak-agak"}, {"id": None, "name": "cream", "quantity": "1 cup"}],
        "steps": [{"id": "s1", "text": "tumis sampai naik bau, masuk cream"}],
    }))
    draft = client.post(f"{url}/adapt", headers=a, json={"changes": ["Add cream"]}).json()
    assert [i["provenance"] for i in draft["ingredients"]] == ["handwritten", "online"]
    assert draft["ingredients"][1]["quantity"] is None  # nobody said "1 cup"
    assert client.get(url, headers=a).json()["title"] == "Kari Test"

    body = {**edit_of(draft), "sources": ["https://one.example/kari"]}
    saved = client.post(f"{url}/versions", headers=a, json=body).json()
    assert saved["id"] != recipe["id"] and saved["sources"] == ["https://one.example/kari"]
    assert [i["provenance"] for i in saved["ingredients"]] == ["handwritten", "online"]
    assert saved["steps"][0]["provenance"] == "online"
    assert len(client.get("/api/recipes", headers=a).json()["recipes"]) == 2
    bad = client.post(f"{url}/versions", headers=a, json={**body, "sources": ["javascript:alert(1)"]})
    assert bad.status_code == 422


def test_web_search_reads_sources(monkeypatch):
    class Reply:
        status_code = 200

        def json(self):
            return {"content": [
                {"type": "server_tool_use", "input": {"query": "蒸鸡"}},
                {"type": "web_search_tool_result", "content": [{"type": "web_search_result", "url": "https://a.example", "title": "A"}]},
                {"type": "web_search_tool_result", "content": {"type": "web_search_tool_result_error"}},
                {"type": "text", "text": "```json\n{}\n```"},
            ]}

    monkeypatch.setenv("ILMU_API_KEY", "test")
    monkeypatch.setattr(ilmu.httpx, "post", lambda url, **kw: Reply())
    assert ilmu.web_search("s", "u") == ("{}", {"https://a.example": "A"}, ["蒸鸡"])
