import pytest


@pytest.mark.asyncio
async def test_rate_limit_headers_present(client, auth_headers):
    resp = await client.get("/api/users/me", headers=auth_headers)
    assert resp.status_code == 200
    assert "X-RateLimit-Limit" in resp.headers
    assert "X-RateLimit-Remaining" in resp.headers
    assert int(resp.headers["X-RateLimit-Limit"]) == 120


@pytest.mark.asyncio
async def test_rate_limit_allows_normal_requests(client, auth_headers):
    for _ in range(3):
        resp = await client.get("/api/reviews/", headers=auth_headers)
        assert resp.status_code == 200
    assert "X-RateLimit-Limit" in resp.headers
    assert int(resp.headers["X-RateLimit-Remaining"]) > 0


@pytest.mark.asyncio
async def test_rate_limit_health_excluded(client):
    for _ in range(5):
        resp = await client.get("/api/health")
        assert resp.status_code == 200
