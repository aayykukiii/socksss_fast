
import uuid
from decimal import Decimal

from pydantic import BaseModel, ConfigDict, Field


class VariantCreate(BaseModel):
    size: str = Field(min_length=1, max_length=30)
    color: str = Field(min_length=1, max_length=50)
    price: Decimal = Field(gt=0, max_digits=10, decimal_places=2)
    stock: int = Field(default=0, ge=0)
    sku: str = Field(min_length=3, max_length=80)


class VariantResponse(BaseModel):
    id: uuid.UUID
    size: str
    color: str
    price: Decimal
    stock: int
    sku: str

    model_config = ConfigDict(from_attributes=True)
