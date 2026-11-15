
import uuid

from pydantic import BaseModel, ConfigDict


class ImageResponse(BaseModel):
    id: uuid.UUID
    file_name: str
    image_url: str
    alt_text: str | None

    model_config = ConfigDict(from_attributes=True)
