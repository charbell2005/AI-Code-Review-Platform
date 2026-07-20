import pytest


@pytest.mark.asyncio
async def test_register(client):
    resp = await client.post("/api/auth/register", json={
        "email": "new@example.com",
        "username": "newuser",
        "password": "NewPass1",
    })
    assert resp.status_code == 201
    data = resp.json()
    assert data["email"] == "new@example.com"
    assert data["username"] == "newuser"
    assert "id" in data


@pytest.mark.asyncio
async def test_register_duplicate_email(client):
    resp1 = await client.post("/api/auth/register", json={
        "email": "dup@example.com",
        "username": "user1",
        "password": "TestPass1",
    })
    assert resp1.status_code == 201
    resp2 = await client.post("/api/auth/register", json={
        "email": "dup@example.com",
        "username": "user2",
        "password": "TestPass1",
    })
    assert resp2.status_code == 400


@pytest.mark.asyncio
async def test_register_duplicate_username(client):
    await client.post("/api/auth/register", json={
        "email": "a@b.com",
        "username": "sameuser",
        "password": "TestPass1",
    })
    resp = await client.post("/api/auth/register", json={
        "email": "c@d.com",
        "username": "sameuser",
        "password": "TestPass1",
    })
    assert resp.status_code == 400


@pytest.mark.asyncio
async def test_register_invalid_username(client):
    resp = await client.post("/api/auth/register", json={
        "email": "a@b.com",
        "username": "ab",
        "password": "TestPass1",
    })
    assert resp.status_code == 422


@pytest.mark.asyncio
async def test_register_weak_password(client):
    resp = await client.post("/api/auth/register", json={
        "email": "a@b.com",
        "username": "validuser",
        "password": "weak",
    })
    assert resp.status_code == 422


@pytest.mark.asyncio
async def test_login(client):
    await client.post("/api/auth/register", json={
        "email": "login@example.com",
        "username": "loginuser",
        "password": "LoginPass1",
    })
    resp = await client.post("/api/auth/login", json={
        "email": "login@example.com",
        "password": "LoginPass1",
    })
    assert resp.status_code == 200
    data = resp.json()
    assert "access_token" in data
    assert "refresh_token" in data
    assert data["token_type"] == "bearer"


@pytest.mark.asyncio
async def test_login_wrong_password(client):
    await client.post("/api/auth/register", json={
        "email": "wrong@example.com",
        "username": "wronguser",
        "password": "RightPass1",
    })
    resp = await client.post("/api/auth/login", json={
        "email": "wrong@example.com",
        "password": "WrongPass1",
    })
    assert resp.status_code == 401


@pytest.mark.asyncio
async def test_login_nonexistent_user(client):
    resp = await client.post("/api/auth/login", json={
        "email": "ghost@example.com",
        "password": "GhostPass1",
    })
    assert resp.status_code == 401


@pytest.mark.asyncio
async def test_forgot_password(client):
    await client.post("/api/auth/register", json={
        "email": "forgot@example.com",
        "username": "forgotuser",
        "password": "ForgotPass1",
    })
    resp = await client.post("/api/auth/forgot-password", json={
        "email": "forgot@example.com",
    })
    assert resp.status_code == 200
    data = resp.json()
    assert "dev_token" in data
    assert data["dev_token"] is not None


@pytest.mark.asyncio
async def test_forgot_password_nonexistent(client):
    resp = await client.post("/api/auth/forgot-password", json={
        "email": "nonexistent@example.com",
    })
    assert resp.status_code == 200


@pytest.mark.asyncio
async def test_reset_password(client):
    await client.post("/api/auth/register", json={
        "email": "reset@example.com",
        "username": "resetuser",
        "password": "OldPass1",
    })
    forgot = await client.post("/api/auth/forgot-password", json={
        "email": "reset@example.com",
    })
    token = forgot.json()["dev_token"]
    resp = await client.post("/api/auth/reset-password", json={
        "token": token,
        "new_password": "NewPass1",
    })
    assert resp.status_code == 200
    login_resp = await client.post("/api/auth/login", json={
        "email": "reset@example.com",
        "password": "NewPass1",
    })
    assert login_resp.status_code == 200


@pytest.mark.asyncio
async def test_refresh_token(client):
    await client.post("/api/auth/register", json={
        "email": "refresh@example.com",
        "username": "refreshuser",
        "password": "RefreshPass1",
    })
    login = await client.post("/api/auth/login", json={
        "email": "refresh@example.com",
        "password": "RefreshPass1",
    })
    resp = await client.post("/api/auth/refresh", json={
        "refresh_token": login.json()["refresh_token"],
    })
    assert resp.status_code == 200
    assert "access_token" in resp.json()


@pytest.mark.asyncio
async def test_health(client):
    resp = await client.get("/api/health")
    assert resp.status_code == 200
    data = resp.json()
    assert data["status"] == "healthy"
