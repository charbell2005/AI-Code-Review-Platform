import pytest


@pytest.mark.asyncio
async def test_create_review(client, auth_headers):
    resp = await client.post("/api/reviews/", json={
        "title": "Test Review",
        "code": "def hello():\n    print('hi')",
        "language": "Python",
        "ai_model": "mock",
        "ai_provider": "mock",
    }, headers=auth_headers)
    assert resp.status_code == 201
    data = resp.json()
    assert data["title"] == "Test Review"
    assert data["language"] == "Python"
    assert data["status"] == "completed"
    assert data["result"] is not None
    assert data["result"]["overall_score"] > 0


@pytest.mark.asyncio
async def test_create_review_unauthorized(client):
    resp = await client.post("/api/reviews/", json={
        "code": "test",
        "language": "Python",
    })
    assert resp.status_code in (401, 403)


@pytest.mark.asyncio
async def test_create_review_invalid_language(client, auth_headers):
    resp = await client.post("/api/reviews/", json={
        "code": "test",
        "language": "Fortran",
    }, headers=auth_headers)
    assert resp.status_code == 422


@pytest.mark.asyncio
async def test_create_review_empty_code(client, auth_headers):
    resp = await client.post("/api/reviews/", json={
        "code": "",
        "language": "Python",
    }, headers=auth_headers)
    assert resp.status_code == 422


@pytest.mark.asyncio
async def test_list_reviews(client, auth_headers):
    await client.post("/api/reviews/", json={
        "title": "Review 1",
        "code": "x = 1",
        "language": "Python",
        "ai_model": "mock",
        "ai_provider": "mock",
    }, headers=auth_headers)
    await client.post("/api/reviews/", json={
        "title": "Review 2",
        "code": "y = 2",
        "language": "Python",
        "ai_model": "mock",
        "ai_provider": "mock",
    }, headers=auth_headers)
    resp = await client.get("/api/reviews/", headers=auth_headers)
    assert resp.status_code == 200
    data = resp.json()
    assert data["total"] >= 2
    assert len(data["reviews"]) >= 2


@pytest.mark.asyncio
async def test_list_reviews_with_search(client, auth_headers):
    await client.post("/api/reviews/", json={
        "title": "Special Unique Title",
        "code": "x = 1",
        "language": "Python",
        "ai_model": "mock",
        "ai_provider": "mock",
    }, headers=auth_headers)
    resp = await client.get("/api/reviews/?search=Special", headers=auth_headers)
    assert resp.status_code == 200
    assert resp.json()["total"] >= 1


@pytest.mark.asyncio
async def test_get_review_detail(client, auth_headers):
    create_resp = await client.post("/api/reviews/", json={
        "title": "Detail Test",
        "code": "x = 42",
        "language": "Python",
        "ai_model": "mock",
        "ai_provider": "mock",
    }, headers=auth_headers)
    review_id = create_resp.json()["id"]
    resp = await client.get(f"/api/reviews/{review_id}", headers=auth_headers)
    assert resp.status_code == 200
    data = resp.json()
    assert data["id"] == review_id
    assert data["result"] is not None


@pytest.mark.asyncio
async def test_delete_review(client, auth_headers):
    create_resp = await client.post("/api/reviews/", json={
        "title": "Delete Me",
        "code": "x = 1",
        "language": "Python",
        "ai_model": "mock",
        "ai_provider": "mock",
    }, headers=auth_headers)
    review_id = create_resp.json()["id"]
    resp = await client.delete(f"/api/reviews/{review_id}", headers=auth_headers)
    assert resp.status_code == 204
    get_resp = await client.get(f"/api/reviews/{review_id}", headers=auth_headers)
    assert get_resp.status_code == 404


@pytest.mark.asyncio
async def test_export_json(client, auth_headers):
    create_resp = await client.post("/api/reviews/", json={
        "title": "Export Test",
        "code": "x = 1",
        "language": "Python",
        "ai_model": "mock",
        "ai_provider": "mock",
    }, headers=auth_headers)
    review_id = create_resp.json()["id"]
    resp = await client.get(f"/api/reviews/{review_id}/export/json", headers=auth_headers)
    assert resp.status_code == 200
    assert "overall_score" in resp.json()


@pytest.mark.asyncio
async def test_export_markdown(client, auth_headers):
    create_resp = await client.post("/api/reviews/", json={
        "title": "MD Export",
        "code": "x = 1",
        "language": "Python",
        "ai_model": "mock",
        "ai_provider": "mock",
    }, headers=auth_headers)
    review_id = create_resp.json()["id"]
    resp = await client.get(f"/api/reviews/{review_id}/export/markdown", headers=auth_headers)
    assert resp.status_code == 200
    assert "markdown" in resp.json()


@pytest.mark.asyncio
async def test_export_pdf(client, auth_headers):
    create_resp = await client.post("/api/reviews/", json={
        "title": "PDF Export",
        "code": "x = 1",
        "language": "Python",
        "ai_model": "mock",
        "ai_provider": "mock",
    }, headers=auth_headers)
    review_id = create_resp.json()["id"]
    resp = await client.get(f"/api/reviews/{review_id}/export/pdf", headers=auth_headers)
    assert resp.status_code == 200
    assert resp.headers["content-type"] == "application/pdf"


@pytest.mark.asyncio
async def test_export_invalid_format(client, auth_headers):
    create_resp = await client.post("/api/reviews/", json={
        "code": "x = 1",
        "language": "Python",
        "ai_model": "mock",
        "ai_provider": "mock",
    }, headers=auth_headers)
    review_id = create_resp.json()["id"]
    resp = await client.get(f"/api/reviews/{review_id}/export/csv", headers=auth_headers)
    assert resp.status_code == 400
