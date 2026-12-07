"""Recipe storage. STORE=local -> JSON files in backend/.data/, STORE=gcp -> Firestore + GCS."""

import json
import os
import time
import uuid
from abc import ABC, abstractmethod
from pathlib import Path
from typing import Optional

from .models import Kitchen, Recipe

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
    def list_recipes(self, kitchen_ids: list[str]) -> list[Recipe]: ...  # newest first
    @abstractmethod
    def delete_recipe(self, recipe_id: str) -> None: ...  # and its pictures
    @abstractmethod
    def find_shared(self, share_id: str) -> Optional[Recipe]: ...
    @abstractmethod
    def save_kitchen(self, kitchen: Kitchen) -> None: ...
    @abstractmethod
    def get_kitchen(self, kitchen_id: str) -> Optional[Kitchen]: ...
    @abstractmethod
    def find_kitchen(self, code: str) -> Optional[Kitchen]: ...
    @abstractmethod
    def save_image(self, recipe_id: str, image_bytes: bytes, ext: str) -> None: ...
    @abstractmethod
    def delete_image(self, recipe_id: str) -> None: ...
    @abstractmethod
    def get_image(self, recipe_id: str) -> Optional[tuple[bytes, str]]: ...  # (bytes, media_type)


class LocalStore(Store):
    def __init__(self) -> None:
        data = Path(os.getenv("DATA_DIR", DATA_DIR))
        self.recipes_dir = data / "recipes"
        self.images_dir = data / "images"
        self.recipes_dir.mkdir(parents=True, exist_ok=True)
        self.images_dir.mkdir(parents=True, exist_ok=True)
        self.kitchens_dir = data / "kitchens"
        self.kitchens_dir.mkdir(parents=True, exist_ok=True)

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

    def _all(self) -> list[Recipe]:
        return [Recipe.model_validate_json(p.read_text(encoding="utf-8")) for p in self.recipes_dir.glob("*.json")]

    def list_recipes(self, kitchen_ids: list[str]) -> list[Recipe]:
        return sorted((r for r in self._all() if r.kitchen_id in kitchen_ids), key=lambda r: r.created_at, reverse=True)

    def delete_recipe(self, recipe_id: str) -> None:
        self._path(recipe_id).unlink(missing_ok=True)
        for path in self.images_dir.glob(f"{recipe_id}.*"):
            path.unlink()

    def find_shared(self, share_id: str) -> Optional[Recipe]:
        return next((r for r in self._all() if share_id and r.share_id == share_id), None)

    def save_kitchen(self, kitchen: Kitchen) -> None:
        (self.kitchens_dir / f"{kitchen.id}.json").write_text(kitchen.model_dump_json(), encoding="utf-8")

    def get_kitchen(self, kitchen_id: str) -> Optional[Kitchen]:
        path = self.kitchens_dir / f"{kitchen_id}.json"
        return Kitchen.model_validate_json(path.read_text(encoding="utf-8")) if path.exists() else None

    def find_kitchen(self, code: str) -> Optional[Kitchen]:
        kitchens = (Kitchen.model_validate_json(p.read_text(encoding="utf-8")) for p in self.kitchens_dir.glob("*.json"))
        return next((k for k in kitchens if k.code == code), None)

    def save_image(self, recipe_id: str, image_bytes: bytes, ext: str) -> None:
        (self.images_dir / f"{recipe_id}.{ext}").write_bytes(image_bytes)

    def delete_image(self, recipe_id: str) -> None:
        (self.images_dir / f"{recipe_id}.jpg").unlink(missing_ok=True)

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
        self.kitchens = self.db.collection("kitchens")

    def save_recipe(self, recipe: Recipe) -> None:
        self.collection.document(recipe.id).set(recipe.model_dump())

    def get_recipe(self, recipe_id: str) -> Optional[Recipe]:
        doc = self.collection.document(recipe_id).get()
        if not doc.exists:
            return None
        return Recipe.model_validate(doc.to_dict())

    def list_recipes(self, kitchen_ids: list[str]) -> list[Recipe]:
        # "in" takes at most 30 values (see MAX_FRIENDS). Sorted here, so no composite index is needed.
        query = self.collection.where(filter=self._filter("kitchen_id", "in", kitchen_ids))
        recipes = [Recipe.model_validate(d.to_dict()) for d in query.limit(500).stream()]
        return sorted(recipes, key=lambda r: r.created_at, reverse=True)

    @staticmethod
    def _filter(field: str, op: str, value):
        from google.cloud.firestore_v1.base_query import FieldFilter

        return FieldFilter(field, op, value)

    def delete_recipe(self, recipe_id: str) -> None:
        for blob in self.bucket.list_blobs(prefix=f"scans/{recipe_id}."):
            blob.delete()
        self.collection.document(recipe_id).delete()

    def find_shared(self, share_id: str) -> Optional[Recipe]:
        if not share_id:
            return None
        docs = self.collection.where(filter=self._filter("share_id", "==", share_id)).limit(1).stream()
        return next((Recipe.model_validate(d.to_dict()) for d in docs), None)

    def save_kitchen(self, kitchen: Kitchen) -> None:
        self.kitchens.document(kitchen.id).set(kitchen.model_dump())

    def get_kitchen(self, kitchen_id: str) -> Optional[Kitchen]:
        doc = self.kitchens.document(kitchen_id).get()
        return Kitchen.model_validate(doc.to_dict()) if doc.exists else None

    def find_kitchen(self, code: str) -> Optional[Kitchen]:
        docs = self.kitchens.where(filter=self._filter("code", "==", code)).limit(1).stream()
        return next((Kitchen.model_validate(d.to_dict()) for d in docs), None)

    def save_image(self, recipe_id: str, image_bytes: bytes, ext: str) -> None:
        self.bucket.blob(f"scans/{recipe_id}.{ext}").upload_from_string(
            image_bytes, content_type=f"image/{'jpeg' if ext == 'jpg' else ext}"
        )

    def delete_image(self, recipe_id: str) -> None:
        blob = self.bucket.blob(f"scans/{recipe_id}.jpg")
        if blob.exists():
            blob.delete()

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
