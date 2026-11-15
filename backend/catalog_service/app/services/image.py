
import uuid
from pathlib import Path

from fastapi import HTTPException, UploadFile
from sqlalchemy.ext.asyncio import AsyncSession

from app.core.config import settings
from app.models.product_image import ProductImage
from app.repositories.product import get_product


ALLOWED_TYPES = {
    'image/jpeg': '.jpg',
    'image/png': '.png',
    'image/webp': '.webp'
}


async def upload_product_image(
    db: AsyncSession,
    product_id: uuid.UUID,
    file: UploadFile,
    alt_text: str | None
):
    product = await get_product(db, product_id)
    if product is None:
        raise HTTPException(status_code=404, detail='Product not found')

    extension = ALLOWED_TYPES.get(file.content_type or '')
    if extension is None:
        raise HTTPException(
            status_code=415,
            detail='Only JPEG, PNG and WebP images are allowed'
        )

    content = await file.read(settings.max_image_size + 1)
    if not content:
        raise HTTPException(status_code=400, detail='Empty image')
    if len(content) > settings.max_image_size:
        raise HTTPException(status_code=413, detail='Image is too large')

    if not content.startswith(
        (b'\xff\xd8\xff', b'\x89PNG\r\n\x1a\n', b'RIFF')
    ):
        raise HTTPException(status_code=415, detail='Invalid image file')

    if file.content_type == 'image/webp' and content[8:12] != b'WEBP':
        raise HTTPException(status_code=415, detail='Invalid WebP image')

    if file.content_type == 'image/jpeg' and extension != '.jpg':
        raise HTTPException(status_code=415, detail='Invalid JPEG image')

    if file.content_type == 'image/png' and not content.startswith(
        b'\x89PNG\r\n\x1a\n'
    ):
        raise HTTPException(status_code=415, detail='Invalid PNG image')

    media_dir = Path(settings.media_dir)
    media_dir.mkdir(parents=True, exist_ok=True)

    file_name = f'{uuid.uuid4().hex}{extension}'
    file_path = media_dir / file_name
    file_path.write_bytes(content)

    image = ProductImage(
        product_id=product_id,
        file_name=file_name,
        image_url=f'/media/{file_name}',
        alt_text=alt_text
    )

    try:
        db.add(image)
        await db.commit()
        await db.refresh(image)
        return image
    except Exception:
        await db.rollback()
        file_path.unlink(missing_ok=True)
        raise
