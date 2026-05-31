from app.repositories.user import UserRepository 
from app.schemas.auth import UserCreate, User
from app.utils.errors import DBError

class UserService:
    def __init__(self, repo: UserRepository,):
        self.repo = repo 

    async def createUser(self, userReq: UserCreate) -> User:

        try:
            return await self.repo.addUser(userReq)
        except Exception as e:
            raise DBError("failed to create user") from e
    
    async def getUserByID(self, user_id: str) -> User | None:
        try:
            return await self.repo.getUserByID(user_id)
        except Exception as e:
            raise DBError("failed to get user") from e
        
    async def getUserByEmail(self, email: str) -> User | None:
        try:
            return await self.repo.getUserByEmail(email)
        except Exception as e:
            raise DBError("failed to get user") from e

    async def updateUserLanguage(self, user_id: str, language: str) -> User:
        try:
            return await self.repo.updateUserLanguage(user_id, language)
        except Exception as e:
            raise DBError("failed to update user language") from e