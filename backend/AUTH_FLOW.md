# AUTH FLOW

### Create User:

request: email, password, ... userdata

- Add user to users table

- hash password
- add id and hash to user_auth table

### Login:

request: email, password

- get user data from db by email
- get user password hash from user_auth table using user id
- hash request password and compare to db hashed password for verification
- generate access token with user data
- generate refresh token with user data
- hash refresh token
- store refresh session in db
- respond with access token in body and refresh token as httpOnly cookie

### Refresh(not and endpoint):

- get refresh token from httpOnly cookie
- decode refresh token for user data
- get refresh session from db by session's id and verify (for expiry, revokation and matching hash)
- generate new access token with user data
- generate new refresh token with user data
- hash new refresh token
- revoke old session
- add new refresh session
- respond with new access token in authorization header and new refresh token as new httpOnly cookie

(`Remember to let client intercept response headers and update access tokens when header is present `)

### Auth middleware:

- Require access token in header as bearer
- If present validate access token
- Unauthorize only if token invalid
- If missing or expired check if has refresh cookie
- If no cookie respond unauthorized
- If has refresh cookie attempt refresh
- if refresh fails respond unauthorized
- after auth provide user data for all services

### Logout:

- Request (no body)
- Get refresh token from cookie
- decode refreshToken for user data
- verify refreshToken
- update user's refresh session revoked_at

### Libraries:

- pyjwt / fastapi-jwt-auth
- asyncpg
- bcrypt
