import uuid
import zipfile
from io import BytesIO

from fastapi import APIRouter, Depends, File, HTTPException, UploadFile, status

from app.api.deps import get_current_user
from app.models.user import User
from app.schemas.upload import UploadResponse

router = APIRouter(prefix="/upload", tags=["Uploads"])

MAX_FILE_SIZE = 1_048_576  # 1MB per file
MAX_FILES = 20
MAX_TOTAL_SIZE = 5_242_880  # 5MB total
ALLOWED_EXTENSIONS = {
    ".py", ".java", ".js", ".ts", ".jsx", ".tsx", ".cpp", ".c", ".h",
    ".cs", ".go", ".rs", ".php", ".rb", ".swift", ".kt", ".scala",
    ".html", ".css", ".scss", ".sql", ".sh", ".yml", ".yaml", ".json",
    ".toml", ".xml", ".md", ".txt", ".r", ".lua", ".dart", ".ex", ".exs",
}


@router.post("/", response_model=list[UploadResponse])
async def upload_files(
    files: list[UploadFile] = File(...),
    user: User = Depends(get_current_user),
):
    if len(files) > MAX_FILES:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail=f"Too many files. Maximum is {MAX_FILES}.",
        )

    results = []
    total_size = 0

    for file in files:
        content = await file.read()
        total_size += len(content)

        if total_size > MAX_TOTAL_SIZE:
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail=f"Total upload size exceeds {MAX_TOTAL_SIZE // 1024 // 1024}MB limit.",
            )

        if len(content) > MAX_FILE_SIZE:
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail=f"File '{file.filename}' exceeds {MAX_FILE_SIZE // 1024}KB limit.",
            )

        filename = file.filename or "unknown"
        ext = "." + filename.rsplit(".", 1)[-1].lower() if "." in filename else ""

        if file.filename and file.filename.endswith(".zip"):
            try:
                with zipfile.ZipFile(BytesIO(content)) as zf:
                    for name in zf.namelist():
                        if not name.endswith("/") and _is_code_file(name):
                            file_content = zf.read(name).decode("utf-8", errors="ignore")
                            results.append(
                                UploadResponse(
                                    id=str(uuid.uuid4()),
                                    filename=name,
                                    file_size=len(file_content),
                                    content=file_content,
                                )
                            )
            except zipfile.BadZipFile:
                raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail="Invalid zip file")
        else:
            if ext and ext not in ALLOWED_EXTENSIONS:
                raise HTTPException(
                    status_code=status.HTTP_400_BAD_REQUEST,
                    detail=f"Unsupported file type '{ext}'. Allowed: {', '.join(sorted(ALLOWED_EXTENSIONS)[:10])}...",
                )
            text_content = content.decode("utf-8", errors="ignore")
            results.append(
                UploadResponse(
                    id=str(uuid.uuid4()),
                    filename=filename,
                    file_size=len(content),
                    content=text_content,
                )
            )

    return results


def _is_code_file(filename: str) -> bool:
    for ext in ALLOWED_EXTENSIONS:
        if filename.endswith(ext):
            return True
    return False
