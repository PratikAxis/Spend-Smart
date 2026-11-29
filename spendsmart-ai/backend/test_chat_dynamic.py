import requests

requests.post("http://127.0.0.1:8000/api/register", json={"name": "DynamicTest", "email": "dynamic@test.com", "password": "password"})
login = requests.post("http://127.0.0.1:8000/api/login", data={"username": "dynamic@test.com", "password": "password"})
token = login.json().get("access_token")

headers = {"Authorization": f"Bearer {token}"}
resp = requests.post("http://127.0.0.1:8000/api/chat", json={"message": "hello, what should I eat today?", "history": []}, headers=headers)
print("STATUS:", resp.status_code)
print("BODY:", resp.text)
