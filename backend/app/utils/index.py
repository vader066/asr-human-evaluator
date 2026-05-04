from typing import TypeVar, Type
import asyncpg

T = TypeVar("T")

def mapRecord(record: asyncpg.Record, model: Type[T]) -> T:
    return model(**dict(record))