class AppError(Exception):
    """Base app error"""
    pass

class DBError(AppError):
    pass

class ValidationError(AppError):
    pass

class AuthenticationError(AppError):
    pass

class AuthorizationError(AppError):
    pass

class BadRequestError(AppError):
    pass

class NotFoundError(AppError):
    pass

class ConflictError(AppError):
    pass

# use like this

# try:
#     repo.add_user(user)
# except ValueError as e:
#     raise DBError("failed to create user") from e