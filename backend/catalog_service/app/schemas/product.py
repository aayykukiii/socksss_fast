import uuid
from datetime import datetime
from decimal import Decimal

from pydantic import BaseModel, ConfigDict, Field, model_validator

from app.schemas.category import CategoryResponse
from app.schemas.image import ImageResponse
from app.schemas.variant import VariantCreate, VariantResponse


class ProductCreate(BaseModel):
    category_id: uuid.UUID
    name: str = Field(min_length=2, max_length=200)
    slug: str = Field(min_length=2, max_length=220)
    description: str | None = None
    material: str | None = Field(default=None, max_length=200)
    price: Decimal = Field(gt=0, max_digits=10, decimal_places=2)
    variants: list[VariantCreate] = Field(min_length=1)


class ProductUpdate(BaseModel):
    category_id: uuid.UUID | None = None
    name: str | None = Field(default=None, min_length=2, max_length=200)
    description: str | None = None
    material: str | None = None
    price: Decimal | None = Field(
        default=None,
        gt=0,
        max_digits=10,
        decimal_places=2
    )
    is_active: bool | None = None

    @model_validator(mode='before')
    @classmethod
    def validate_non_nullable_fields(cls, values):
        if isinstance(values, dict):
            for field in ('category_id', 'name', 'price', 'is_active'):
                if field in values and values[field] is None:
                    raise ValueError(f'{field} cannot be null')
        return values


class ProductResponse(BaseModel):
    id: uuid.UUID
    category_id: uuid.UUID
    name: str
    slug: str
    description: str | None
    material: str | None
    price: Decimal
    is_active: bool
    created_at: datetime
    updated_at: datetime
    category: CategoryResponse
    images: list[ImageResponse] = Field(default_factory=list)
    variants: list[VariantResponse] = Field(default_factory=list)

    model_config = ConfigDict(from_attributes=True)
