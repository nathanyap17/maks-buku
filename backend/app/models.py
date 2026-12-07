"""Data model matching planning/API_CONTRACT.md."""

from typing import Literal, Optional

from pydantic import BaseModel, Field

Provenance = Literal["handwritten", "voice_confirmed"]
QuestionStatus = Literal["open", "answered"]
RecipeStatus = Literal["needs_check", "verified"]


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

    def open_questions(self) -> list[Question]:
        return [q for q in self.questions if q.status == "open"]

    @property
    def effective_status(self) -> RecipeStatus:
        # A recipe with unanswered questions is never "verified".
        return "needs_check" if self.questions and self.open_questions() else self.status
