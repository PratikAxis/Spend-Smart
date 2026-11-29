import requests
reg = requests.post("http://127.0.0.1:8000/api/register", json={"name": "Test4", "email": "test4@test.com", "password": "password"})
login = requests.post("http://127.0.0.1:8000/api/login", data={"username": "test4@test.com", "password": "password"})
token = login.json().get("access_token")
headers = {"Authorization": f"Bearer {token}"}
requests.post("http://127.0.0.1:8000/api/transactions", json={"amount": 100, "type": "expense", "category": "Food", "date": "2026-05-23"}, headers=headers)
resp = requests.post("http://127.0.0.1:8000/api/chat", json={"message": "hello", "history": []}, headers=headers)
print("STATUS:", resp.status_code)
print("BODY:", resp.text)
