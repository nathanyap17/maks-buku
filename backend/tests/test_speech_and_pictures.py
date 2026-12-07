"""Mixed-language speech, dish pictures, profile pictures and Malay messages."""

import io
import json
import re
from pathlib import Path

import pytest
from PIL import Image

from app import ilmu, speech
from app.malay import MALAY, in_malay
from tests.test_api import client, fake_ilmu, jpeg_bytes, scan  # noqa: F401 (client is a fixture)
from tests.test_kitchen import book, edit_of, join  # noqa: F401 (book is a fixture)


def picture(size=(1600, 900), color="red"):
    out = io.BytesIO()
    Image.new("RGB", size, color).save(out, "JPEG")
    return {"image": ("p.jpg", out.getvalue(), "image/jpeg")}


# --- speech ---

def hears(monkeypatch, first, second="", odd=(), fixes=()):
    """Fake ILMU for speech.listen. Returns the models that were asked."""
    asked = []
    monkeypatch.setattr(ilmu, "transcribe_audio", lambda a, f, language="": second if language else first)

    def chat(system, user, json_mode=False, model="chat", **kw):
        asked.append(model)
        if isinstance(fixes, Exception) and model == "repair":
            raise fixes
        return json.dumps({"fixes": [{"heard": a, "said": b} for a, b in fixes]} if model == "repair" else {"odd": list(odd)})

    monkeypatch.setattr(ilmu, "chat", chat)
    return asked


def test_clear_speech_is_kept_and_skips_the_slow_model(monkeypatch):
    for said in ("蒸水蛋要蒸多久", "ayam tu kena masak berapa lama", "how long do I boil the dhal", "这个ayam要masak多久啊"):
        asked = hears(monkeypatch, said, said)
        assert speech.listen(b"x", "q.m4a") == said
        assert asked == ["chat"]


def test_misheard_words_are_put_back(monkeypatch):
    hears(monkeypatch, "garam letak lian township enough already", odd=["lian township"], fixes=[("lian township", "两汤匙")])
    assert speech.listen(b"x", "q.m4a") == "garam letak 两汤匙 enough already"


def test_repair_cannot_touch_unheard_words_or_add_numbers(monkeypatch):
    hears(monkeypatch, "letak township santan", odd=["township"], fixes=[("gula", "garam"), ("township", "3 汤匙"), ("", "x")])
    assert speech.listen(b"x", "q.m4a") == "letak township santan"


def test_slow_or_failed_repair_keeps_what_was_heard(monkeypatch):
    hears(monkeypatch, "wamoyo santan", odd=["wamoyo"], fixes=ilmu.IlmuError("timeout"))
    assert speech.listen(b"x", "q.m4a") == "wamoyo santan"


def test_one_failed_listen_is_enough(monkeypatch):
    hears(monkeypatch, "ayam")

    def asr(a, f, language=""):
        if language:
            raise ilmu.IlmuError("busy")
        return "ayam"

    monkeypatch.setattr(ilmu, "transcribe_audio", asr)
    assert speech.listen(b"x", "q.m4a") == "ayam"


# --- dish pictures ---

@pytest.fixture()
def dish(book):  # noqa: F811
    """(client, my headers, a recipe with a picture)"""
    c, me = book[0], book[1]
    recipe = book[3]
    return c, me, c.put(f"/api/recipes/{recipe['id']}/photo", headers=me, files=picture()).json()


def test_add_change_and_remove_a_dish_picture(dish):
    c, me, recipe = dish
    url = f"/api/recipes/{recipe['id']}/photo"
    first = recipe["photo"]
    assert first
    assert Image.open(io.BytesIO(c.get(url, headers=me).content)).size == (1200, 675)
    assert c.put(url, headers=me, files=picture(color="blue")).json()["photo"] != first
    assert c.get(url).status_code == 404  # private without the key
    edited = c.put(f"/api/recipes/{recipe['id']}", headers=me, json=edit_of(recipe, title="New")).json()
    assert edited["photo"]  # editing keeps it
    assert c.get(f"/api/recipes/{recipe['id']}/image", headers=me).status_code == 200
    assert c.delete(url, headers=me).json()["photo"] == ""
    assert c.get(url, headers=me).status_code == 404
    assert c.get(f"/api/recipes/{recipe['id']}/image", headers=me).status_code == 200  # the page photo stays


def test_friends_see_the_picture_but_cannot_change_it_and_copies_are_separate(dish):
    c, me, recipe = dish
    friend, _ = join(c, "B")
    url = f"/api/recipes/{recipe['id']}/photo"
    assert c.get(url, headers=friend).status_code == 404
    c.post("/api/kitchens/me/friends", headers=friend, json={"code": c.get("/api/kitchens/me", headers=me).json()["code"]})
    assert c.get(url, headers=friend).status_code == 200
    assert c.put(url, headers=friend, files=picture()).status_code == 403
    assert c.delete(url, headers=friend).status_code == 403
    copy = c.post("/api/recipes/copy", headers=friend, json={"recipe_id": recipe["id"]}).json()
    c.delete(f"/api/recipes/{recipe['id']}", headers=me)
    assert c.get(f"/api/recipes/{copy['id']}/photo", headers=friend).status_code == 200


def test_shared_page_shows_the_picture_until_sharing_stops(dish):
    c, me, recipe = dish
    share = c.post(f"/api/recipes/{recipe['id']}/share", headers=me, json={}).json()["recipe"]["share_id"]
    assert f"/r/{share}/photo" in c.get(f"/r/{share}").text
    assert c.get(f"/api/shared/{share}").json()["photo"]
    assert c.get(f"/r/{share}/photo").status_code == 200
    c.delete(f"/api/recipes/{recipe['id']}/share", headers=me)
    assert c.get(f"/r/{share}/photo").status_code == 404


def test_deleting_a_recipe_deletes_its_picture(dish, tmp_path):
    c, me, recipe = dish
    from app.store import get_store

    c.delete(f"/api/recipes/{recipe['id']}", headers=me)
    assert get_store().get_image(f"{recipe['id']}.photo") is None


def test_bad_picture_is_refused(dish):
    c, me, recipe = dish
    url = f"/api/recipes/{recipe['id']}/photo"
    assert c.put(url, headers=me, files={"image": ("p.jpg", b"not a picture", "image/jpeg")}).status_code == 400
    assert c.put(url, headers=me, files={"image": ("p.svg", b"<svg/>", "image/svg+xml")}).status_code == 400


# --- profile pictures ---

def test_profile_picture_for_me_and_friends_only(client):  # noqa: F811
    me, mine = join(client, "A")
    other, theirs = join(client, "B")
    url = f"/api/kitchens/{mine['id']}/photo"
    assert client.put("/api/kitchens/me/photo", headers=me, files=picture()).json()["photo"]
    assert Image.open(io.BytesIO(client.get(url, headers=me).content)).size == (512, 512)
    assert client.get(url, headers=other).status_code == 404
    assert client.get(url).status_code == 401
    friends = client.post("/api/kitchens/me/friends", headers=other, json={"code": mine["code"]}).json()["friends"]
    assert friends[0]["photo"] and "code" not in friends[0]
    assert client.get(url, headers=other).status_code == 200
    # Renaming (all that version 1.1 sends) keeps the photo; picking a drawing replaces it.
    assert client.put("/api/kitchens/me", headers=me, json={"name": "A2"}).json()["photo"]
    drawn = client.put("/api/kitchens/me", headers=me, json={"name": "A2", "avatar": "satay"}).json()
    assert (drawn["avatar"], drawn["photo"]) == ("satay", "")
    assert client.get(url, headers=me).status_code == 404


# --- Malay ---

def test_every_message_has_a_malay_version(client):  # noqa: F811
    source = "".join(p.read_text(encoding="utf-8") for p in (Path(speech.__file__).parent).glob("*.py"))
    messages = re.findall(r'(?:HTTPException\(\d+, |IlmuError\(|message\(request, )f?"([^"]+)"', source)
    assert len(messages) > 30
    for text in messages:
        assert in_malay(re.sub(r"\{[^}]+\}", "8", text)) != text, text
    assert client.get("/api/recipes/abc", headers={"X-Lang": "ms"}).json()["detail"] == MALAY["Recipe not found."]
    assert "Recipe not found" in client.get("/api/recipes/abc").json()["detail"]


def test_scout_accepts_malay(book, monkeypatch):  # noqa: F811
    c, me = book[0], book[1]
    seen = []
    monkeypatch.setattr(ilmu, "web_search", lambda system, user: seen.append(system) or ("{}", {}, []))
    c.post("/api/scout", headers=me, data={"dish": "Kari Ayam", "lang": "ms"})
    assert "everyday Malay" in seen[0]
