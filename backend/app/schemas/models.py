from datetime import datetime
from uuid import UUID
from pydantic import BaseModel

class Model(BaseModel):
    id: UUID
    name: str
    version: str
    provider: str
    description: str
    created_at: datetime
