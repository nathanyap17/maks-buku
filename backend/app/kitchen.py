"""Kitchens (one per phone, no sign-up), friends, editing, copying and sharing recipes."""

import hashlib
import re
import secrets
from datetime import datetime, timezone
from typing import Annotated, Optional

from fastapi import APIRouter, Depends, File, Header, HTTPException, Request, UploadFile
from fastapi.responses import HTMLResponse, Response

from . import share_page
from .images import read_image, send_image
from .limits import check_write
from .models import (
    CopyBody, FriendCode, Ingredient, Kitchen, KitchenEdit, KitchenName, Provenance, Recipe, RecipeEdit, ShareBody, Step, VersionSave,
)
from .store import get_store, new_id

router = APIRouter()

MAX_FRIENDS = 20
CODE_LETTERS = "ABCDEFGHJKMNPQRSTUVWXYZ23456789"  # no 0/O, 1/I/L
PUBLIC_FIELDS = {"title", "tags", "ingredients", "steps", "photo"}


# --- who is asking ---

def current_kitchen(x_kitchen_key: Annotated[Optional[str], Header()] = None) -> Optional[Kitchen]:
    """None for callers without a key (the first version of the app)."""
    if not x_kitchen_key:
        return None
    kitchen = get_store().get_kitchen(hashlib.sha256(x_kitchen_key.encode()).hexdigest()[:32])
    if kitchen is None:
        raise HTTPException(401, "This phone's kitchen was not found.")
    return kitchen


def required_kitchen(kitchen: Annotated[Optional[Kitchen], Depends(current_kitchen)]) -> Kitchen:
    if kitchen is None:
        raise HTTPException(401, "Please update the app first.")
    return kitchen


Maybe = Annotated[Optional[Kitchen], Depends(current_kitchen)]
Me = Annotated[Kitchen, Depends(required_kitchen)]


def visible_ids(kitchen: Optional[Kitchen]) -> list[str]:
    return ["", kitchen.id, *kitchen.friends] if kitchen else [""]


def visible_recipe(recipe_id: str, kitchen: Optional[Kitchen]) -> Recipe:
    recipe = get_store().get_recipe(recipe_id)
    if recipe is None or recipe.kitchen_id not in visible_ids(kitchen):
        raise HTTPException(404, "Recipe not found. 找不到食谱。")
    return recipe


def own_recipe(recipe_id: str, kitchen: Kitchen) -> Recipe:
    recipe = visible_recipe(recipe_id, kitchen)
    if recipe.kitchen_id != kitchen.id:
        raise HTTPException(403, "Save this recipe to your own book first. 请先存进自己的食谱。")
    return recipe


# --- showing recipes ---

DISH_WORDS = [
    ("noodles", r"面|麵|粉|noodle|mee\b|mi\b|laksa|bihun"),
    ("fish", r"鱼|魚|fish|ikan|prawn|虾|udang"),
    ("satay", r"satay|sate|沙爹"),
    ("curry", r"curry|kari|咖喱|rendang|仁当|dhal|masak|sambal"),
    ("thosai", r"thosai|dosa"),
    ("roti", r"roti|chapati|naan|bread|饼"),
    ("kuih", r"kuih|糕|cake|粿|bun|包"),
    ("tehtarik", r"\bteh\b|tea|茶|drink|milo|kopi|咖啡"),
    ("nasilemak", r"nasi|rice|饭"),
    ("chickenrice", r"鸡|雞|chicken|ayam"),
    ("greens", r"菜|veg|sayur|kangkung|salad"),
    ("claypot", r"汤|湯|煲|soup|sup\b|stew|蛋|egg|豆腐|tofu|肉|pork|beef"),
]
CUISINE_DISH = {"Chinese": "dimsum", "Malay": "ketupat", "Indian": "curry", "Nyonya": "kuih"}


def dish_for(recipe: Recipe) -> str:
    if recipe.dish in share_page.DISHES:
        return recipe.dish
    for dish, words in DISH_WORDS:
        if re.search(words, recipe.title, re.I):
            return dish
    return CUISINE_DISH.get(recipe.tags[0] if recipe.tags else "", "claypot")


def view(recipe: Recipe, kitchen: Optional[Kitchen], names: Optional[dict[str, str]] = None) -> dict:
    """A recipe as one kitchen sees it. `kitchen_name` is set only for a friend's recipe."""
    mine = kitchen is not None and recipe.kitchen_id == kitchen.id
    name = ""
    if recipe.kitchen_id and not mine:
        if names is None:
            names = friend_names(kitchen)
        name = names.get(recipe.kitchen_id, "")
    out = recipe.model_dump(exclude=None if mine else {"share_id", "share_message"})
    return {"share_id": "", "share_message": "", **out, "dish": dish_for(recipe), "mine": mine, "kitchen_name": name}


def friends_of(kitchen: Optional[Kitchen]) -> list[Kitchen]:
    found = (get_store().get_kitchen(f) for f in (kitchen.friends if kitchen else []))
    return [k for k in found if k]


def friend_names(kitchen: Optional[Kitchen]) -> dict[str, str]:
    return {k.id: k.name for k in friends_of(kitchen)}


# --- kitchens and friends ---

def kitchen_view(kitchen: Kitchen) -> dict:
    shown = {"id", "name", "avatar", "photo"}
    return {**kitchen.model_dump(include=shown), "code": kitchen.code, "friends": [f.model_dump(include=shown) for f in friends_of(kitchen)]}


def new_code() -> str:
    while True:
        code = "".join(secrets.choice(CODE_LETTERS) for _ in range(6))
        if get_store().find_kitchen(code) is None:
            return code


@router.post("/api/kitchens")
def create_kitchen(request: Request, body: KitchenName) -> dict:
    check_write(request)
    key = secrets.token_urlsafe(32)
    kitchen = Kitchen(id=hashlib.sha256(key.encode()).hexdigest()[:32], name=body.name, code=new_code())
    get_store().save_kitchen(kitchen)
    return {"key": key, "kitchen": kitchen_view(kitchen)}


@router.get("/api/kitchens/me")
def get_kitchen(me: Me) -> dict:
    return kitchen_view(me)


@router.put("/api/kitchens/me")
def edit_kitchen(request: Request, me: Me, body: KitchenEdit) -> dict:
    """Rename, and optionally pick a drawing as profile picture (which replaces a photo)."""
    check_write(request)
    me.name = body.name
    if body.avatar is not None:
        me.avatar = body.avatar if body.avatar in share_page.DISHES else ""
        if me.photo:
            me.photo = ""
            get_store().delete_image(profile_file(me.id))
    get_store().save_kitchen(me)
    return kitchen_view(me)


def profile_file(kitchen_id: str) -> str:
    return f"kitchen-{kitchen_id}"


@router.put("/api/kitchens/me/photo")
def set_profile_photo(request: Request, me: Me, image: UploadFile = File(...)) -> dict:
    check_write(request)
    data, _ = read_image(image, 512, square=True)
    get_store().save_image(profile_file(me.id), data, "jpg")
    me.photo = secrets.token_hex(4)
    get_store().save_kitchen(me)
    return kitchen_view(me)


@router.get("/api/kitchens/{kitchen_id}/photo")
def profile_photo(me: Me, kitchen_id: str) -> Response:
    """Only for the kitchen itself and its friends."""
    kitchen = me if kitchen_id in ("me", me.id) else get_store().get_kitchen(kitchen_id) if kitchen_id in me.friends else None
    if kitchen is None or not kitchen.photo:
        raise HTTPException(404, "No picture here.")
    return send_image(profile_file(kitchen.id))


@router.post("/api/kitchens/me/friends")
def add_friend(request: Request, me: Me, body: FriendCode) -> dict:
    """Joining works both ways: each kitchen then sees the other's recipes."""
    check_write(request)
    store = get_store()
    friend = store.find_kitchen(re.sub(r"[\s-]", "", body.code).upper())
    if friend is None:
        raise HTTPException(404, "That code doesn't match a kitchen. 找不到这个邀请码。")
    if friend.id == me.id:
        raise HTTPException(400, "That's your own code. Send it to a friend. 这是你自己的邀请码。")
    for a, b in ((me, friend), (friend, me)):
        if b.id not in a.friends and len(a.friends) >= MAX_FRIENDS:
            raise HTTPException(400, f"A kitchen can have up to {MAX_FRIENDS} friends. 最多{MAX_FRIENDS}位亲友。")
    for a, b in ((me, friend), (friend, me)):
        if b.id not in a.friends:
            a.friends.append(b.id)
            store.save_kitchen(a)
    return kitchen_view(me)


@router.delete("/api/kitchens/me/friends/{friend_id}")
def remove_friend(request: Request, me: Me, friend_id: str) -> dict:
    """Also changes my code, so the removed friend can't rejoin with the old one."""
    check_write(request)
    store = get_store()
    if friend_id not in me.friends:
        raise HTTPException(404, "That friend is not in your kitchen.")
    friend = store.get_kitchen(friend_id)
    if friend and me.id in friend.friends:
        friend.friends.remove(me.id)
        store.save_kitchen(friend)
    me.friends.remove(friend_id)
    me.code = new_code()
    store.save_kitchen(me)
    return kitchen_view(me)


# --- editing ---

def _next_id(prefix: str, used: set[str]) -> str:
    n = 1
    while f"{prefix}{n}" in used:
        n += 1
    used.add(f"{prefix}{n}")
    return f"{prefix}{n}"


def apply_edit(recipe: Recipe, edit: RecipeEdit, changed_as: Provenance) -> Recipe:
    """A copy of `recipe` with the edit applied. Untouched lines keep their badge;
    changed and new lines get `changed_as`. The page photo and raw text never change."""
    out = recipe.model_copy(deep=True)
    out.title, out.tags = edit.title, [t for t in edit.tags if t]
    out.dish = edit.dish if edit.dish in share_page.DISHES else ""
    changed: set[str] = set()

    old_i = {i.id: i for i in recipe.ingredients}
    used = set(old_i)
    out.ingredients = []
    for line in edit.ingredients:
        old = old_i.pop(line.id, None)  # pop: a repeated id counts as a new line
        same = old and (old.name, old.quantity or None) == (line.name, line.quantity or None)
        item_id = old.id if old else _next_id("i", used)
        if old and not same:
            changed.add(item_id)
        out.ingredients.append(Ingredient(
            id=item_id, name=line.name, quantity=line.quantity or None, note=line.note or None,
            provenance=old.provenance if same else changed_as,
        ))
    old_s = {s.id: s for s in recipe.steps}
    used = set(old_s)
    out.steps = []
    for line in edit.steps:
        old = old_s.pop(line.id, None)
        same = old and old.text == line.text
        item_id = old.id if old else _next_id("s", used)
        if old and not same:
            changed.add(item_id)
        out.steps.append(Step(
            id=item_id, text=line.text, note=line.note or None, provenance=old.provenance if same else changed_as,
        ))

    # A question about a removed line goes; one about a line the family just fixed is answered.
    gone = set(old_i) | set(old_s)
    out.questions = [q for q in out.questions if q.target not in gone]
    for q in out.questions:
        if q.target in changed:
            q.status = "answered"
    out.status = "needs_check" if out.open_questions() else "verified"
    return out


@router.put("/api/recipes/{recipe_id}")
def edit_recipe(request: Request, recipe_id: str, me: Me, body: RecipeEdit) -> dict:
    check_write(request)
    recipe = apply_edit(own_recipe(recipe_id, me), body, "edited")
    get_store().save_recipe(recipe)
    return view(recipe, me)


@router.delete("/api/recipes/{recipe_id}")
def delete_recipe(request: Request, recipe_id: str, me: Me) -> dict:
    check_write(request)
    get_store().delete_recipe(own_recipe(recipe_id, me).id)
    return {"deleted": True}


# --- the family's own picture of a dish ---

def dish_photo_file(recipe_id: str) -> str:
    """Starts with "<id>.", so deleting the recipe deletes it too."""
    return f"{recipe_id}.photo"


@router.put("/api/recipes/{recipe_id}/photo")
def set_photo(request: Request, recipe_id: str, me: Me, image: UploadFile = File(...)) -> dict:
    check_write(request)
    recipe = own_recipe(recipe_id, me)
    data, _ = read_image(image, 1200)
    get_store().save_image(dish_photo_file(recipe.id), data, "jpg")
    recipe.photo = secrets.token_hex(4)
    get_store().save_recipe(recipe)
    return view(recipe, me)


@router.delete("/api/recipes/{recipe_id}/photo")
def remove_photo(request: Request, recipe_id: str, me: Me) -> dict:
    check_write(request)
    recipe = own_recipe(recipe_id, me)
    recipe.photo = ""
    get_store().save_recipe(recipe)
    get_store().delete_image(dish_photo_file(recipe.id))
    return view(recipe, me)


@router.get("/api/recipes/{recipe_id}/photo")
def get_photo(recipe_id: str, kitchen: Maybe) -> Response:
    recipe = visible_recipe(recipe_id, kitchen)
    if not recipe.photo:
        raise HTTPException(404, "No picture here.")
    return send_image(dish_photo_file(recipe.id))


def save_new(recipe: Recipe, me: Kitchen, **changes) -> dict:
    """Save as a separate recipe in my book, with its own copy of the dish picture.
    The page photo stays with the original."""
    copy_id, photo = new_id(), ""
    if recipe.photo and (picture := get_store().get_image(dish_photo_file(recipe.id))):
        get_store().save_image(dish_photo_file(copy_id), picture[0], "jpg")
        photo = secrets.token_hex(4)
    recipe = recipe.model_copy(deep=True, update={
        "id": copy_id, "photo": photo, "kitchen_id": me.id, "has_image": False, "raw_text": "",
        "share_id": "", "share_message": "", "created_at": datetime.now(timezone.utc).isoformat(), **changes,
    })
    get_store().save_recipe(recipe)
    return view(recipe, me)


@router.post("/api/recipes/{recipe_id}/versions")
def save_version(request: Request, recipe_id: str, me: Me, body: VersionSave) -> dict:
    """Keep an adapted version beside the original, which is left alone."""
    check_write(request)
    base = visible_recipe(recipe_id, me)
    return save_new(apply_edit(base, body, "online" if body.sources else "edited"), me, sources=body.sources)


@router.post("/api/recipes/copy")
def copy_recipe(request: Request, me: Me, body: CopyBody) -> dict:
    """Save a friend's or a shared recipe into my book."""
    check_write(request)
    store = get_store()
    recipe = store.find_shared(body.share_id) if body.share_id else visible_recipe(body.recipe_id, me)
    if recipe is None:
        raise HTTPException(404, "This recipe is no longer shared. 这份食谱已停止分享。")
    if recipe.kitchen_id == me.id:
        return view(recipe, me)
    if not recipe.kitchen_id:
        # Saved by the first app version, before kitchens: it moves into the book that keeps it, photo included.
        recipe.kitchen_id = me.id
        store.save_recipe(recipe)
        return view(recipe, me)
    owner = store.get_kitchen(recipe.kitchen_id)
    if body.share_id:
        recipe = without_notes(recipe)
    return save_new(recipe, me, from_name=owner.name if owner else "")


# --- sharing ---

def _base_url(request: Request) -> str:
    proto = request.headers.get("x-forwarded-proto", request.url.scheme).split(",")[0].strip()
    return f"{proto}://{request.url.netloc}"


@router.post("/api/recipes/{recipe_id}/share")
def share_recipe(request: Request, recipe_id: str, me: Me, body: ShareBody) -> dict:
    """Anyone with the link can read the recipe and see the dish picture. The page photo is never shared."""
    check_write(request)
    recipe = own_recipe(recipe_id, me)
    recipe.share_id = recipe.share_id or secrets.token_hex(8)
    recipe.share_style, recipe.share_message = body.style, body.message
    get_store().save_recipe(recipe)
    return {"url": f"{_base_url(request)}/r/{recipe.share_id}", "recipe": view(recipe, me)}


@router.delete("/api/recipes/{recipe_id}/share")
def stop_sharing(request: Request, recipe_id: str, me: Me) -> dict:
    check_write(request)
    recipe = own_recipe(recipe_id, me)
    recipe.share_id = recipe.share_message = ""
    get_store().save_recipe(recipe)
    return view(recipe, me)


def without_notes(recipe: Recipe) -> Recipe:
    """Notes hold what was said word for word at home, so a public link leaves them out."""
    recipe = recipe.model_copy(deep=True)
    for line in [*recipe.ingredients, *recipe.steps]:
        line.note = None
    return recipe


def _shared(share_id: str) -> tuple[Optional[Recipe], str]:
    recipe = get_store().find_shared(share_id)
    owner = get_store().get_kitchen(recipe.kitchen_id) if recipe else None
    return recipe, owner.name if owner else ""


@router.get("/api/shared/{share_id}")
def shared_recipe(share_id: str) -> dict:
    recipe, name = _shared(share_id)
    if recipe is None:
        raise HTTPException(404, "This recipe is no longer shared. 这份食谱已停止分享。")
    return {**without_notes(recipe).model_dump(include=PUBLIC_FIELDS), "dish": dish_for(recipe), "kitchen_name": name, "message": recipe.share_message}


@router.get("/r/{share_id}", response_class=HTMLResponse)
def shared_recipe_page(request: Request, share_id: str) -> HTMLResponse:
    recipe, name = _shared(share_id)
    if recipe is None:
        return share_page.respond(share_page.gone(), 404)
    return share_page.respond(share_page.recipe(recipe, dish_for(recipe), name, _base_url(request)))


@router.get("/r/{share_id}/photo")
def shared_photo(share_id: str) -> Response:
    recipe, _ = _shared(share_id)
    if recipe is None or not recipe.photo:
        raise HTTPException(404, "No picture here.")
    return send_image(dish_photo_file(recipe.id))


@router.get("/join/{code}", response_class=HTMLResponse)
def join_page(request: Request, code: str) -> HTMLResponse:
    """Says nothing about the kitchen, so codes can't be checked here."""
    code = re.sub(r"[^A-Z0-9]", "", code.upper())[:6]
    return share_page.respond(share_page.join(code, _base_url(request)))
