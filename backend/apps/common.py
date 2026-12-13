"""Small helpers shared by several apps."""
import re

from rest_framework.exceptions import ValidationError


def parse_positive_int(value, field="tickets", maximum=None):
    """Return `value` as a whole number >= 1, or raise a 400 error.

    Strict on purpose: 2.5, 2.0, True, None, "abc" and [1] are all rejected.
    Only real integers (or digit-only strings such as "2") are accepted.
    """
    if isinstance(value, bool):
        number = None
    elif isinstance(value, int):
        number = value
    elif isinstance(value, str) and re.fullmatch(r"-?[0-9]+", value.strip()):
        number = int(value.strip())
    else:
        number = None

    if number is None:
        raise ValidationError({field: ["Enter a whole number, for example 2."]})
    if number < 1:
        raise ValidationError({field: ["Must be at least 1."]})
    if maximum is not None and number > maximum:
        raise ValidationError({field: [f"Must be {maximum} or less."]})
    return number
