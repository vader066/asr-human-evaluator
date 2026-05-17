## Optimizations:

- [] Consider a supervisor for startup management (with restart strategy and better logging) Tini or supervisord.
- [] Preload model at startup
- [] Make sure HF is caching
- [] Optimize model settings
- [] Lazy load models. Instead of all at once

RUN pip install -U flash-attn --no-build-isolation
for efficient gpu inference when building docker image

RUN mkdir -p /data && chmod 777 /data
for persistent storage permission issues when building docker image
