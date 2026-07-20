from pydantic import BaseModel


class UploadResponse(BaseModel):
    id: str
    filename: str
    file_size: int
    content: str
