"""Data model matching planning/API_CONTRACT.md."""

from typing import Annotated, Literal, Optional

from pydantic import BaseModel, Field, StringConstraints

# edited: typed by the family in the app. online: taken from a website's version.
Provenance = Literal["handwritten", "voice_confirmed", "edited", "online"]
QuestionStatus = Literal["open", "answered"]
RecipeStatus = Literal["needs_check", "verified"]
CardStyle = Literal["market", "picnic", "night"]


class Ingredient(BaseModel):
    id: str
    name: str
    quantity: Optional[str] = None
    note: Optional[str] = None
    provenance: Provenance = "handwritten"


class Step(BaseModel):
    id: str
    text: str
    note: Optional[str] = None
    provenance: Provenance = "handwritten"


class Question(BaseModel):
    id: str
    target: str  # ingredient or step id, or "" if general
    text: str
    status: QuestionStatus = "open"


class Recipe(BaseModel):
    id: str
    title: str = "Untitled"
    tags: list[str] = Field(default_factory=list)
    ingredients: list[Ingredient] = Field(default_factory=list)
    steps: list[Step] = Field(default_factory=list)
    questions: list[Question] = Field(default_factory=list)
    status: RecipeStatus = "needs_check"
    raw_text: str = ""
    has_image: bool = False
    created_at: str = ""
    kitchen_id: str = ""  # "" = saved before kitchens existed; visible to everyone
    dish: str = ""  # drawing chosen by the family; "" = picked from the title
    photo: str = ""  # "" = no picture of the dish; otherwise changes with every new picture
    from_name: str = ""  # whose kitchen this was copied from
    sources: list[str] = Field(default_factory=list)  # web pages an adapted version borrowed from
    share_id: str = ""  # "" = not shared
    share_style: CardStyle = "market"
    share_message: str = ""

    def open_questions(self) -> list[Question]:
        return [q for q in self.questions if q.status == "open"]


class Kitchen(BaseModel):
    id: str  # sha256 of the phone's secret key; the key itself is never stored
    name: str
    code: str
    avatar: str = ""  # drawing used as profile picture; "" = the mum from the logo
    photo: str = ""  # own profile picture, used instead of the drawing; changes with every new one
    friends: list[str] = Field(default_factory=list)


# --- request bodies ---

Short = Annotated[str, StringConstraints(strip_whitespace=True, max_length=120)]
Filled = Annotated[str, StringConstraints(strip_whitespace=True, min_length=1, max_length=120)]
Long = Annotated[str, StringConstraints(strip_whitespace=True, max_length=600)]
FilledLong = Annotated[str, StringConstraints(strip_whitespace=True, min_length=1, max_length=600)]
Id = Annotated[str, StringConstraints(pattern=r"^[0-9a-f]{0,32}$")]
Url = Annotated[str, StringConstraints(strip_whitespace=True, max_length=500, pattern=r"^https?://[^\s\"<>]+$")]


class IngredientEdit(BaseModel):
    id: str = ""  # "" = a new line
    name: Filled
    quantity: Optional[Short] = None
    note: Optional[Long] = None


class StepEdit(BaseModel):
    id: str = ""
    text: FilledLong
    note: Optional[Long] = None


class RecipeEdit(BaseModel):
    title: Filled
    tags: list[Short] = Field(default_factory=list, max_length=8)
    dish: Short = ""
    ingredients: list[IngredientEdit] = Field(max_length=80)
    steps: list[StepEdit] = Field(max_length=80)


class VersionSave(RecipeEdit):
    sources: list[Url] = Field(default_factory=list, max_length=3)


class AdaptBody(BaseModel):
    changes: list[FilledLong] = Field(min_length=1, max_length=8)


class CopyBody(BaseModel):
    recipe_id: Id = ""
    share_id: Id = ""


class ShareBody(BaseModel):
    style: CardStyle = "market"
    message: Short = ""


class KitchenName(BaseModel):
    name: Annotated[str, StringConstraints(strip_whitespace=True, min_length=1, max_length=40)]


class KitchenEdit(KitchenName):
    avatar: Optional[Short] = None  # None = keep the profile picture as it is


class FriendCode(BaseModel):
    code: Short
