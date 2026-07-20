import io
import pytest


@pytest.mark.asyncio
async def test_upload_single_file(client, auth_headers):
    file_content = b"def hello():\n    print('hi')"
    resp = await client.post(
        "/api/upload/",
        files=[("files", ("test.py", io.BytesIO(file_content), "text/plain"))],
        headers=auth_headers,
    )
    assert resp.status_code == 200
    data = resp.json()
    assert len(data) == 1
    assert data[0]["filename"] == "test.py"


@pytest.mark.asyncio
async def test_upload_unauthorized(client):
    file_content = b"test content"
    resp = await client.post(
        "/api/upload/",
        files=[("files", ("test.py", io.BytesIO(file_content), "text/plain"))],
    )
    assert resp.status_code in (401, 403)


@pytest.mark.asyncio
async def test_upload_unsupported_extension(client, auth_headers):
    file_content = b"binary content"
    resp = await client.post(
        "/api/upload/",
        files=[("files", ("test.exe", io.BytesIO(file_content), "application/octet-stream"))],
        headers=auth_headers,
    )
    assert resp.status_code == 400


@pytest.mark.asyncio
async def test_upload_too_large(client, auth_headers):
    large_content = b"x" * (1_048_576 + 1)
    resp = await client.post(
        "/api/upload/",
        files=[("files", ("big.py", io.BytesIO(large_content), "text/plain"))],
        headers=auth_headers,
    )
    assert resp.status_code == 400


@pytest.mark.asyncio
async def test_upload_too_many_files(client, auth_headers):
    files = [("files", (f"file{i}.py", io.BytesIO(b"x = 1"), "text/plain")) for i in range(21)]
    resp = await client.post("/api/upload/", files=files, headers=auth_headers)
    assert resp.status_code == 400
