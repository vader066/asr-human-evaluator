from fastapi import Request
from typing import AsyncGenerator
import asyncpg


def get_pool(request: Request):
    return request.app.state.pool


async def get_connection(request: Request) -> AsyncGenerator[asyncpg.Connection, None]:
    pool = request.app.state.pool

    async with pool.acquire() as conn:
        yield conn