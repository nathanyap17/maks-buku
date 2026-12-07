"""Checking and cleaning uploaded pictures."""

import io

from fastapi import HTTPException, UploadFile
from fastapi.responses import Response
from PIL import Image, ImageOps

from .store import get_store

IMAGE_TYPES = {"image/jpeg": "jpg", "image/png": "png", "image/webp": "webp"}
IMAGE_MAX = 8 * 1024 * 1024
LONG_SIDE = 2000


def downscale(image_bytes: bytes, long_side: int = LONG_SIDE, square: bool = False) -> tuple[bytes, str]:
    """Re-encode to JPEG at <=long_side px, applying EXIF rotation. `square` also crops to the middle.
    Re-encoding also strips EXIF metadata (including GPS), so only clean pixels are stored and served."""
    try:
        img = Image.open(io.BytesIO(image_bytes))
        img = ImageOps.exif_transpose(img)
        img = img.convert("RGB")
        if square:
            side = min(*img.size, long_side)
            img = ImageOps.fit(img, (side, side))
        elif max(img.size) > long_side:
            img.thumbnail((long_side, long_side))
        out = io.BytesIO()
        img.save(out, "JPEG", quality=85)
        return out.getvalue(), "image/jpeg"
    except Exception:
        raise HTTPException(400, "That file is not a readable image (jpeg/png/webp only).")


def read_image(image: UploadFile, long_side: int = LONG_SIDE, square: bool = False) -> tuple[bytes, str]:
    if image.content_type not in IMAGE_TYPES:
        raise HTTPException(400, "Please upload a jpeg, png or webp image.")
    raw = image.file.read(IMAGE_MAX + 1)
    if len(raw) > IMAGE_MAX:
        raise HTTPException(413, f"That image is too big (max {IMAGE_MAX // (1024 * 1024)} MB).")
    if not raw:
        raise HTTPException(400, "No image was uploaded.")
    return downscale(raw, long_side, square)


def send_image(name: str) -> Response:
    image = get_store().get_image(name)
    if image is None:
        raise HTTPException(404, "No picture here.")
    data, media = image
    return Response(content=data, media_type=media, headers={"Cache-Control": "private, max-age=86400", "X-Content-Type-Options": "nosniff"})
