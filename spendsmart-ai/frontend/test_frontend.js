const axios = require('axios');

async function run() {
  try {
    const reg = await axios.post("http://127.0.0.1:8000/api/register", {name: "Test5", email: "test5@test.com", password: "password"});
    const login = await axios.post("http://127.0.0.1:8000/api/login", "username=test5@test.com&password=password", { headers: {'Content-Type': 'application/x-www-form-urlencoded'} });
    const token = login.data.access_token;
    
    const api = axios.create({ baseURL: 'http://127.0.0.1:8000/api' });
    const resp = await api.post('/chat', { message: 'hello', history: [] }, { headers: { Authorization: `Bearer ${token}` } });
    console.log("SUCCESS:", resp.data);
  } catch (err) {
    console.log("ERROR:", err.response ? err.response.status : err.message);
  }
}
run();
