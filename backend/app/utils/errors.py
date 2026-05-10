class AppError(Exception):
    def __init__(self, message: str, status: int):
        super().__init__(message)
        self.message = message
        self.status = status

class DBError(AppError):
    def __init__(self, message: str = "database error"):
        super().__init__(message, 500)


class ValidationError(AppError):
    def __init__(self, message: str = "validation error"):
        super().__init__(message, 422)


class AuthenticationError(AppError):
    def __init__(self, message: str = "authentication failed"):
        super().__init__(message, 401)


class AuthorizationError(AppError):
    def __init__(self, message: str = "not authorized"):
        super().__init__(message, 403)


class BadRequestError(AppError):
    def __init__(self, message: str = "bad request"):
        super().__init__(message, 400)


class NotFoundError(AppError):
    def __init__(self, message: str = "resource not found"):
        super().__init__(message, 404)


class ConflictError(AppError):
    def __init__(self, message: str = "conflict"):
        super().__init__(message, 409)

# use like this

# try:
#     repo.add_user(user)
# except ValueError as e:
#     raise DBError("failed to create user") from e