import unicodedata


_PLATE_CHARACTERS = str.maketrans("٠١٢٣٤٥٦٧٨٩أإآةىؤئ", "0123456789اااهيوي")


def normalize_egyptian_plate(plate_text: str) -> str:
    """Return the comparison key while leaving the displayed plate unchanged."""
    text = unicodedata.normalize("NFC", plate_text).translate(_PLATE_CHARACTERS)
    return "".join(character for character in text if character.isalnum())
