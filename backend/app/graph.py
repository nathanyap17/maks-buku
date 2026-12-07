"""LangGraph ingest pipeline: vision transcription -> structure -> ambiguity audit (<=3 questions)."""

import json
from typing import TypedDict

from langgraph.graph import StateGraph, END

from . import ilmu
from .models import Ingredient, Question, Recipe, Step

MAX_QUESTIONS = 3

STRUCTURE_PROMPT = """You turn a raw transcription of a handwritten Malaysian home-recipe notebook into JSON.
The page may be in Chinese, English, Malay, or a mix of them.
Return ONLY a JSON object with keys:
- "title": dish name (string)
- "tags": 1-4 short tags (array of strings). The first is the cuisine, exactly one of: Chinese, Malay, Indian, Nyonya, Sabah, Sarawak, Other. The rest are main ingredients, in the page's language.
- "ingredients": array of {"name": string, "quantity": string or null, "note": string or null}
- "steps": array of {"text": string, "note": string or null}
Rules:
- Keep the original language, script and wording, including mixed sentences such as "加 2 tbsp soy sauce". Never translate, and never swap Simplified and Traditional Chinese.
- Keep vague quantities exactly as written, e.g. "少许", "适量", "agak-agak", "a bit" — do not invent numbers.
- Use the ids "i1","i2",... for ingredients and "s1","s2",... for steps in order."""

AUDIT_SYSTEM_PROMPT = """You audit a recipe JSON for gaps that the mother who wrote it must confirm by voice.
Return ONLY a JSON object: {"questions": [{"target": "<ingredient or step id, or empty string>", "text": "<question>"}]}
Rules:
- Flag vague quantities ("少许", "适量", "agak-agak", "a bit", missing amounts) and missing timings or heat levels ("蒸到熟", "sampai masak", "until cooked").
- Maximum 3 questions, most important first. Ask the way her child would at home, in the same language as the recipe:
  - Chinese or mixed Chinese-English recipe: casual Malaysian Mandarin, calling her 妈, keeping the English words the page uses. Example: "妈，soy sauce 要放几汤匙？"
  - Malay recipe: casual Malaysian Malay, calling her Mak. Example: "Mak, santan tu berapa cawan?"
  - English recipe: simple English, calling her Mum.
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
