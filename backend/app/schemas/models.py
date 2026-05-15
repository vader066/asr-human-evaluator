from datetime import datetime
from typing import Literal
from pydantic import BaseModel

ModelID = Literal["khaya_api", "qwen3_base", "qwen3_finetuned"]
MODEL_NAMES: tuple[ModelID, ...] = ("khaya_api", "qwen3_base", "qwen3_finetuned")

class Model(BaseModel):
    id: str
    name: str
    version: str
    provider: str
    description: str
    created_at: datetime
