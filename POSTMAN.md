Importing and using the Postman collection

1. Open Postman.
2. Import the collection file: `backend/postman_collection.json`.
3. Create an environment (or use Postman's default) and set variable `baseUrl` to `http://localhost:5000`.
4. Run the `Auth - Login` request with the admin credentials (`admin@ssms.local` / `Admin123!`).
   - The collection test will store the returned token into environment variable `token`.
5. Use the other requests (`GET Students`, `GET Teachers`, `GET Subjects`, `GET Analytics - Dashboard Stats`) which include the `Authorization: Bearer {{token}}` header.

Notes
- If your server is on a different host/port, update the `baseUrl` variable accordingly.
- You can export this environment and share with teammates (remove sensitive tokens before sharing).