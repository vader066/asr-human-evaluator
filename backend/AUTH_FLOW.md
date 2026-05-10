# AUTH FLOW V2

### Create User:

request: email, password, ... userdata

- Add user to users table
- hash password
- add id and hash to user_auth table
- return user object

### Login:

request: email, password

- get user data from db by email
- get user password hash from user_auth table using user id
- hash request password and compare to db hashed password for verification
- generate access token with user data
- generate refresh token with user data
- hash refresh token
- store refresh session in db
- respond with access token in body, refresh token as httpOnly cookie, and user object

### Refresh (Dedicated Endpoint):

- request: no body (refresh token in httpOnly cookie)
- get refresh token from httpOnly cookie
- decode refresh token for user data
- get refresh session from db by session's id and verify (for expiry, revocation and matching hash)
- generate new access token with user data
- generate new refresh token with user data
- hash new refresh token
- revoke old session
- add new refresh session
- respond with new access token in response body and new refresh token as new httpOnly cookie

### Auth Middleware:

- Require access token in header as bearer token
- If missing or invalid, return 401 Unauthorized
- If valid, extract user data from token payload and provide to services
- Note: Middleware does NOT automatically refresh - client must call `/refresh` endpoint

### Logout:

- request: no body (refresh token in httpOnly cookie)
- Get refresh token from cookie
- decode refreshToken for user data
- verify refreshToken
- update user's refresh session revoked_at
- delete refresh_token cookie
- respond with success message

### Client Responsibilities:

- Store access token and refresh token (refresh in httpOnly cookie)
- Include access token in Authorization header for requests: `Bearer <access_token>`
- When receiving 401 Unauthorized:
  - Call `/refresh` endpoint to get new access token
  - Retry original request with new access token
- On logout, clear local access token and call `/logout` endpoint

### Libraries:

- pyjwt / fastapi-jwt-auth
- asyncpg
- bcrypt
