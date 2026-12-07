"""LangGraph ingest pipeline: vision transcription -> structure -> ambiguity audit (<=3 questions)."""

import json
from typing import TypedDict

from langgraph.graph import StateGraph, END

from . import ilmu
from .models import Ingredient, Question, Recipe, Step

MAX_QUESTIONS = 3

STRUCTURE_PROMPT = """You turn a raw transcription of a handwritten Malay home-recipe notebook into JSON.
Return ONLY a JSON object with keys:
- "title": dish name (string)
- "tags": 0-4 short tags like ["Malay", "Sarawak", "ayam"] (array of strings)
- "ingredients": array of {"name": string, "quantity": string or null, "note": string or null}
- "steps": array of {"text": string, "note": string or null}
Rules:
- Keep the original language and wording (Malay/English mix is normal). Never translate.
- Keep vague quantities exactly as written, e.g. "agak-agak", "secukup rasa" — do not invent numbers.
- Use the ids "i1","i2",... for ingredients and "s1","s2",... for steps in order."""

AUDIT_SYSTEM_PROMPT = """You audit a recipe JSON for gaps Mak (an elderly Malaysian home cook) must confirm by voice.
Return ONLY a JSON object: {"questions": [{"target": "<ingredient or step id, or empty string>", "text": "<question>"}]}
Rules:
- Flag vague quantities ("agak-agak", "secukup rasa", missing amounts) and missing timings/heat levels ("api sederhana", "sampai masak").
- Maximum 3 questions, most important first. Ask in natural casual Malaysian Malay, addressed to Mak.
- Each question must be one short sentence. If nothing important is vague, return an empty array."""


class IngestState(TypedDict):
    recipe_id: str
    image_bytes: bytes
    mime: str
    recipe: Recipe


def vision_node(state: IngestState) -> dict:
    raw = ilmu.vision_transcribe(state["image_bytes"], state["mime"])
    return {"recipe": Recipe(id=state["recipe_id"], raw_text=raw, has_image=True)}


def structure_node(state: IngestState) -> dict:
    recipe = state["recipe"]
    structured = json.loads(ilmu.chat(STRUCTURE_PROMPT, recipe.raw_text, json_mode=True))
    ingredients = [
        Ingredient(id=f"i{n}", name=i["name"], quantity=i.get("quantity"), note=i.get("note"))
        for n, i in enumerate(structured.get("ingredients", []), start=1)
    ]
    steps = [
        Step(id=f"s{n}", text=s["text"], note=s.get("note"))
        for n, s in enumerate(structured.get("steps", []), start=1)
    ]
    recipe.title = structured.get("title") or recipe.title
    recipe.tags = structured.get("tags", [])[:4]
    recipe.ingredients = ingredients
    recipe.steps = steps
    return {"recipe": recipe}


def audit_node(state: IngestState) -> dict:
    recipe = state["recipe"]
    payload = json.dumps(
        {
            "ingredients": [i.model_dump() for i in recipe.ingredients],
            "steps": [s.model_dump() for s in recipe.steps],
        },
        ensure_ascii=False,
    )
    audit = json.loads(
        ilmu.chat(AUDIT_SYSTEM_PROMPT, f"Recipe to audit:\n{payload}", json_mode=True)
    )
    questions = [
        Question(id=f"q{n}", target=q.get("target", ""), text=q["text"])
        for n, q in enumerate(audit.get("questions", [])[:MAX_QUESTIONS], start=1)
    ]
    recipe.questions = questions
    recipe.status = "needs_check" if questions else "verified"
    return {"recipe": recipe}


def build_ingest_graph():
    graph = StateGraph(IngestState)
    graph.add_node("vision", vision_node)
    graph.add_node("structure", structure_node)
    graph.add_node("audit", audit_node)
    graph.set_entry_point("vision")
    graph.add_edge("vision", "structure")
    graph.add_edge("structure", "audit")
    graph.add_edge("audit", END)
    return graph.compile()


ingest_graph = build_ingest_graph()


def run_ingest(recipe_id: str, image_bytes: bytes, mime: str) -> Recipe:
    result = ingest_graph.invoke({"recipe_id": recipe_id, "image_bytes": image_bytes, "mime": mime})
    return result["recipe"]
