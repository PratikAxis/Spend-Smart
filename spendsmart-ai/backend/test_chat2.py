import requests

reg = requests.post("http://127.0.0.1:8001/api/register", json={"name": "Test2", "email": "test2@test.com", "password": "password"})
login = requests.post("http://127.0.0.1:8001/api/login", data={"username": "test2@test.com", "password": "password"})
token = login.json().get("access_token")
headers = {"Authorization": f"Bearer {token}"}
resp = requests.post("http://127.0.0.1:8001/api/chat", json={"message": "hello", "history": []}, headers=headers)
print("STATUS:", resp.status_code)
print("BODY:", resp.text)
