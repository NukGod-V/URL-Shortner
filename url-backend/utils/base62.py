# utils/base62.py

ALPHABET = "0123456789abcdefghijklmnopqrstuvwxyzABCDEFGHIJKLMNOPQRSTUVWXYZ"
BASE = len(ALPHABET)


def encode(num: int) -> str:
    """Converts a Base10 integer into a Base62 string."""
    if num == 0:
        return ALPHABET[0]

    base62 = []
    while num > 0:
        rem = num % BASE
        base62.append(ALPHABET[rem])
        num = num // BASE

    # Reverse the list and join to form the final string
    return ''.join(reversed(base62))


def decode(short_string: str) -> int:
    """Converts a Base62 string back into a Base10 integer."""
    num = 0
    for char in short_string:
        num = num * BASE + ALPHABET.index(char)
    return num