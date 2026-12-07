"""Recipe storage. STORE=local -> JSON files in backend/.data/, STORE=gcp -> Firestore + GCS."""

import json
import os
import time
import uuid
from abc import ABC, abstractmethod
from pathlib import Path
from typing import Optional

from .models import Recipe

DATA_DIR = Path(__file__).resolve().parents[1] / ".data"
RECIPES_DIR = DATA_DIR / "recipes"
IMAGES_DIR = DATA_DIR / "images"


def new_id() -> str:
    return uuid.uuid4().hex[:12]


class Store(ABC):
    @abstractmethod
    def save_recipe(self, recipe: Recipe) -> None: ...
    @abstractmethod
    def get_recipe(self, recipe_id: str) -> Optional[Recipe]: ...
    @abstractmethod
    def list_recipes(self) -> list[Recipe]: ...  # newest first
    @abstractmethod
    def save_image(self, recipe_id: str, image_bytes: bytes, ext: str) -> None: ...
    @abstractmethod
    def get_image(self, recipe_id: str) -> Optional[tuple[bytes, str]]: ...  # (bytes, media_type)


class LocalStore(Store):
    def __init__(self) -> None:
        data = Path(os.getenv("DATA_DIR", DATA_DIR))
        self.recipes_dir = data / "recipes"
        self.images_dir = data / "images"
        self.recipes_dir.mkdir(parents=True, exist_ok=True)
        self.images_dir.mkdir(parents=True, exist_ok=True)

    def _path(self, recipe_id: str) -> Path:
        return self.recipes_dir / f"{recipe_id}.json"

    def save_recipe(self, recipe: Recipe) -> None:
        tmp = self._path(recipe.id).with_suffix(".tmp")
        tmp.write_text(recipe.model_dump_json(), encoding="utf-8")
        tmp.replace(self._path(recipe.id))

    def get_recipe(self, recipe_id: str) -> Optional[Recipe]:
        path = self._path(recipe_id)
        if not path.exists():
            return None
        return Recipe.model_validate_json(path.read_text(encoding="utf-8"))

    def list_recipes(self) -> list[Recipe]:
        recipes = [Recipe.model_validate_json(p.read_text(encoding="utf-8")) for p in self.recipes_dir.glob("*.json")]
        recipes.sort(key=lambda r: r.created_at, reverse=True)
        return recipes

    def save_image(self, recipe_id: str, image_bytes: bytes, ext: str) -> None:
        (self.images_dir / f"{recipe_id}.{ext}").write_bytes(image_bytes)

    def get_image(self, recipe_id: str) -> Optional[tuple[bytes, str]]:
        for ext, media in (("jpg", "image/jpeg"), ("png", "image/png"), ("webp", "image/webp")):
            path = self.images_dir / f"{recipe_id}.{ext}"
            if path.exists():
                return path.read_bytes(), media
        return None


class GcpStore(Store):
    """Firestore for recipes, GCS for page images. Requires app-default credentials."""

    def __init__(self) -> None:
        from google.cloud import firestore, storage

        project = os.getenv("GCP_PROJECT", "sfws-jbh-ilmu-workspace-26")
        self.bucket_name = os.getenv("GCS_BUCKET", "sfws-jbh-ilmu-workspace-26-scans")
        self.db = firestore.Client(project=project)
        self.bucket = storage.Client(project=project).bucket(self.bucket_name)
        self.collection = self.db.collection("recipes")

    def save_recipe(self, recipe: Recipe) -> None:
        self.collection.document(recipe.id).set(recipe.model_dump())

    def get_recipe(self, recipe_id: str) -> Optional[Recipe]:
        doc = self.collection.document(recipe_id).get()
        if not doc.exists:
            return None
        return Recipe.model_validate(doc.to_dict())

    def list_recipes(self) -> list[Recipe]:
        docs = self.collection.order_by("created_at", direction="DESCENDING").limit(100).stream()
        return [Recipe.model_validate(d.to_dict()) for d in docs]

    def save_image(self, recipe_id: str, image_bytes: bytes, ext: str) -> None:
        self.bucket.blob(f"scans/{recipe_id}.{ext}").upload_from_string(
            image_bytes, content_type=f"image/{'jpeg' if ext == 'jpg' else ext}"
        )

    def get_image(self, recipe_id: str) -> Optional[tuple[bytes, str]]:
        for ext, media in (("jpg", "image/jpeg"), ("png", "image/png"), ("webp", "image/webp")):
            blob = self.bucket.blob(f"scans/{recipe_id}.{ext}")
            if blob.exists():
                return blob.download_as_bytes(), media
        return None


_store: Optional[Store] = None


def get_store() -> Store:
    global _store
    if _store is None:
        backend = os.getenv("STORE", "local")
        _store = GcpStore() if backend == "gcp" else LocalStore()
    return _store
