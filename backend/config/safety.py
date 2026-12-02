import re

from django.db import models
from django.utils.html import strip_tags
from rest_framework import serializers

_CONTROL_CHARS = re.compile(r"[\x00-\x08\x0b\x0c\x0e-\x1f\x7f]")


def clean_text(value: str) -> str:
    # Strip HTML tags and control characters. React escapes output; this is defense in depth
    return _CONTROL_CHARS.sub("", strip_tags(value)).strip()


class CleanCharField(serializers.CharField):
    def to_internal_value(self, data):
        cleaned = clean_text(super().to_internal_value(data))
        if not cleaned and not self.allow_blank:
            self.fail("blank")  # e.g. a title that was only tags
        return cleaned


class SafeModelSerializer(serializers.ModelSerializer):
    # Auto-generated text fields are cleaned. Explicitly declared fields (like passwords) are not touched

    serializer_field_mapping = {
        **serializers.ModelSerializer.serializer_field_mapping,
        models.CharField: CleanCharField,
        models.TextField: CleanCharField,
    }