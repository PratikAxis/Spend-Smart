import requests

# 1. Login as guest or register
reg = requests.post("http://127.0.0.1:8000/api/register", json={"name": "Test", "email": "test@test.com", "password": "password"})
login = requests.post("http://127.0.0.1:8000/api/login", data={"username": "test@test.com", "password": "password"})
token = login.json().get("access_token")

# 2. Call chat
headers = {"Authorization": f"Bearer {token}"}
resp = requests.post("http://127.0.0.1:8000/api/chat", json={"message": "hello", "history": []}, headers=headers)
print(resp.status_code)
print(resp.text)
