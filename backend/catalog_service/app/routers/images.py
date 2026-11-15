
import uuid

from fastapi import APIRouter, Depends, File, Form, UploadFile, status
from sqlalchemy.ext.asyncio import AsyncSession

from app.core.security import get_current_admin
from app.db.database import get_db
from app.schemas.image import ImageResponse
from app.services.image import upload_product_image


router = APIRouter(prefix='/products', tags=['Product Images'])


@router.post(
    '/{product_id}/images',
    response_model=ImageResponse,
    status_code=status.HTTP_201_CREATED
)
async def add_product_image(
    product_id: uuid.UUID,
    file: UploadFile = File(...),
    alt_text: str | None = Form(default=None),
    db: AsyncSession = Depends(get_db),
    admin: dict = Depends(get_current_admin)
):
    return await upload_product_image(
        db,
        product_id,
        file,
        alt_text
    )
