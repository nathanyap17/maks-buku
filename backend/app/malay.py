"""Malay versions of the messages the app shows. Keys are the English part; a number is written as #."""

import re

MALAY = {
    "Could not hear a question. Please try again.": "Tak dengar soalan tadi. Cuba sekali lagi.",
    "Could not hear an answer. Please try again.": "Tak dengar jawapan tadi. Cuba sekali lagi.",
    "Could not hear that. Please try again.": "Tak dengar tadi. Cuba sekali lagi.",
    "No audio was uploaded.": "Tiada rakaman diterima.",
    "No image was uploaded.": "Tiada gambar diterima.",
    "Please name a dish.": "Sebut nama masakan dahulu.",
    "Please record audio or type text.": "Rakam suara atau taip teks.",
    "Please upload a jpeg, png or webp image.": "Pilih gambar jpeg, png atau webp.",
    "That file is not a readable image (jpeg/png/webp only).": "Gambar itu tak dapat dibuka (jpeg/png/webp sahaja).",
    "That's your own code. Send it to a friend.": "Itu kod anda sendiri. Hantar kepada kawan.",
    "This question has already been answered by Mak.": "Soalan ini sudah dijawab oleh Mak.",
    "A kitchen can have up to # friends.": "Satu dapur boleh ada hingga # kawan.",
    "Please update the app first.": "Kemas kini aplikasi dahulu.",
    "This phone's kitchen was not found.": "Dapur telefon ini tidak dijumpai.",
    "Save this recipe to your own book first.": "Simpan resipi ini ke dalam buku anda dahulu.",
    "No good recipe pages found. Try another name.": "Tiada resipi yang sesuai dijumpai. Cuba nama lain.",
    "No picture here.": "Tiada gambar di sini.",
    "Question not found for this recipe.": "Soalan itu tiada dalam resipi ini.",
    "Recipe not found.": "Resipi tidak dijumpai.",
    "That code doesn't match a kitchen.": "Kod itu tidak sepadan dengan mana-mana dapur.",
    "That friend is not in your kitchen.": "Kawan itu tiada dalam dapur anda.",
    "This recipe is no longer shared.": "Resipi ini tidak lagi dikongsi.",
    "That audio recording is too big (max # MB).": "Rakaman itu terlalu besar (maksimum # MB).",
    "That image is too big (max # MB).": "Gambar itu terlalu besar (maksimum # MB).",
    "Too many requests. Please wait a minute.": "Terlalu banyak permintaan. Tunggu seminit.",
    "Could not adapt the recipe. Please try again.": "Resipi tak dapat diubah suai. Cuba sekali lagi.",
    "Could not answer that. Please try again.": "Tak dapat menjawab tadi. Cuba sekali lagi.",
    "Could not look that up. Please try again.": "Carian tak berjaya. Cuba sekali lagi.",
    "Could not read that page. Please try a clearer photo.": "Halaman itu tak dapat dibaca. Cuba gambar yang lebih jelas.",
    "Could not save that answer. Please try again.": "Jawapan tak dapat disimpan. Cuba sekali lagi.",
    "Could not reach the ILMU service.": "Perkhidmatan ILMU tak dapat dihubungi.",
    "Could not understand that audio. Please try again.": "Rakaman itu tak dapat difahami. Cuba sekali lagi.",
    "ILMU is busy or out of credit. Please try again later.": "ILMU sedang sibuk atau kehabisan kredit. Cuba sebentar lagi.",
    "ILMU request failed. Please try again.": "Permintaan ILMU gagal. Cuba sekali lagi.",
    "ILMU_API_KEY is not configured.": "ILMU_API_KEY belum ditetapkan.",
    "Something is empty or too long. Please check it.": "Ada yang kosong atau terlalu panjang. Sila semak.",
}


def in_malay(message: str) -> str:
    """The Malay version, or the message unchanged if there is none."""
    english = re.split(r"\s*[\u4e00-\u9fff]", message)[0]
    number = re.search(r"\d+", english)
    found = MALAY.get(re.sub(r"\d+", "#", english))
    return found.replace("#", number.group() if number else "") if found else message
