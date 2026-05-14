from app.repositories.user import UserRepository 
from app.schemas.auth import UserCreate, User
from app.utils.errors import DBError
import random

class TranscriptionService:
    def __init__(self, repo: UserRepository,):
        self.repo = repo 

    async def qwen3StandardTrc(self, userReq: UserCreate) -> User:
        try:
            return await self.repo.addUser(userReq)
        except Exception as e:
            raise DBError("failed to create user") from e
    
    async def qwen3FineTunedTrc(self, user_id: str) -> User | None:
        try:
            return await self.repo.getUserByID(user_id)
        except Exception as e:
            raise DBError("failed to get user") from e
        
    async def KayhaTrc(self, email: str) -> User | None:
        try:
            return await self.repo.getUserByEmail(email)
        except Exception as e:
            raise DBError("failed to get user") from e
    
    def pick_model(self) -> str:
      return random.choices(
          ["khaya", "gemma_original", "gemma_finetuned"],
          weights=[33, 33, 34],  # roughly equal
      )[0]
    
    # Get transcription of a random model
    def GetRandModelTrc(self, audio: file) -> str:
        #choose random model
        model = self.pick_model()

        #make transcription from chosen model
        transcription: str
        if model == "khaya":
            transcription = self.KayhaTrc
        if model == "gemma_original":
            transcription = self.qwen3StandardTrc
        if model == "gemma_finetuned":
            transcription = self.qwen3FTTrc

        #Add transcription row to DB

        return transcription            


    # Records a transcription evaluation submitted by an evaluator
    def AddTrcEval(self, trcEval) -> None:
        # get evaluator info from auth context
        # construct evalution object to add to db
        # call repo methond add to transcription_evaluations
        pass
        
#create functions to make inference for:
#1. gemma standard 
#2. gemma fine-tuned
#3. Khaya AI via api
#All three functions take audio and return text


# create function to recieve audio 
# choose random model
# call random model function to infer
# attach model metadata to response 


# Create function to recieve an evaluation of a transcribed text and model metadata 
# Store evaluation data and model in db