# ASR Application Testing Suite

This directory contains Jupyter notebooks for testing the ASR application on Google Colab without requiring a local GPU.

## 📁 Files

| File                         | Purpose                                                  | Scope                                                          |
| ---------------------------- | -------------------------------------------------------- | -------------------------------------------------------------- |
| `colab_inference_test.ipynb` | **START HERE** - Basic model loading & inference testing | Model initialization, single audio transcription, memory usage |
| `colab_batch_testing.ipynb`  | Advanced - Batch processing & comparison                 | Multiple files, model comparison, report generation            |
| `COLAB_SETUP.md`             | Setup guide for Google Colab                             | Quick start, troubleshooting, optimization tips                |
| `README.md`                  | This file                                                | Overview & testing strategy                                    |

## 🚀 Getting Started (5 minutes)

### Step 1: Run Basic Tests

1. Open [Google Colab](https://colab.research.google.com/)
2. Upload `colab_inference_test.ipynb`
3. Enable GPU: `Runtime > Change runtime type > GPU`
4. Run all cells: `Runtime > Run all`

### Step 2: Run Advanced Tests (Optional)

1. After basic tests complete, upload `colab_batch_testing.ipynb`
2. Upload your own audio files when prompted
3. Get detailed comparison reports

## 📊 Testing Strategy

```
Your Implementation (backend/)
│
├─→ Models (Qwen3 ASR)
│  ├─→ qwen3_base (Qwen3-ASR-1.7B)
│  └─→ qwen3_finetuned (Ghana languages)
│
├─→ TranscriptionService Logic
│  ├─→ Audio loading & temp file handling
│  ├─→ Model inference
│  └─→ Duration extraction
│
└─→ Results Testing (Colab)
   ├─→ ✅ Model loading
   ├─→ ✅ Inference on CPU/GPU
   ├─→ ✅ Audio processing
   ├─→ ❌ Database (skip on Colab)
   ├─→ ❌ API endpoints (skip on Colab)
   └─→ ❌ Frontend (skip on Colab)
```

## 🧪 Test Coverage

### Basic Notebook (`colab_inference_test.ipynb`)

- ✅ GPU availability check
- ✅ Dependency installation
- ✅ Model loading (base + fine-tuned)
- ✅ Single audio transcription
- ✅ Audio duration extraction
- ✅ Model selection logic
- ✅ Memory monitoring
- ⏱️ ~20-30 minutes total (10-15 min for model download on first run)

### Advanced Notebook (`colab_batch_testing.ipynb`)

- ✅ Batch file processing
- ✅ Custom audio upload
- ✅ Model output comparison
- ✅ Performance metrics
- ✅ CSV/JSON export
- ✅ Report generation
- ⏱️ Variable (depends on audio files)

## 🔍 What Gets Tested

### In These Notebooks ✅

```python
# Your backend code being tested:

# 1. Model Loading (from main.py lifespan)
model_base = Qwen3ASRModel.from_pretrained(
    "Qwen/Qwen3-ASR-1.7B",
    dtype=torch.bfloat16,
    device_map="cuda:0",
)

# 2. Transcription Service (from transcription_service/index.py)
async def qwen3BaseTrc(self, audio: bytes) -> str:
    model = self.qwen3_base
    results = model.transcribe(audio=tmp_path, language=None)
    return results[0].text

# 3. Audio Utilities
def _getAudioDuration(self, audio: bytes) -> float:
    audio_stream = io.BytesIO(audio)
    y, sr = librosa.load(audio_stream, sr=None)
    return float(librosa.get_duration(y=y, sr=sr))

# 4. Model Selection
def pick_model(self) -> ModelID:
    return random.choice(MODEL_NAMES)
```

### NOT Tested (Requires Setup) ❌

```python
# Database operations
await app.state.pool.close()
transcription_record = await self.repo.addTranscription(...)

# API layer
@router.post("/transcribe")
async def transcribe(file: UploadFile = File(...), ...)

# Frontend
app.mount("/", StaticFiles(directory=FRONTEND_DIST))

# Authentication
user: UserContext = Depends(getCurrentUser)
```

## 💡 Usage Tips

### Testing Your Own Audio

1. In `colab_batch_testing.ipynb`, cell 2 will prompt for file upload
2. Supports: `.wav`, `.mp3`, `.ogg`, `.flac`
3. Max file size: ~100MB per file (Colab limit)

### Performance Benchmarking

- First inference: 10-20s (includes JIT compilation)
- Subsequent inference: 2-5s per audio
- Full batch with 10 files: ~30-50s total

### Interpreting Results

- `inference_time_sec`: Time for model to transcribe (excludes I/O)
- `duration_sec`: Length of audio clip
- `success`: True if transcription completed
- `error`: Error message if failed

## 🛠️ Troubleshooting

### "No GPU available"

- Solution: Enable GPU in `Runtime > Change runtime type > GPU`

### "CUDA out of memory"

- Solution 1: Restart runtime and clear memory
- Solution 2: Use Colab Pro for higher GPU tier
- Solution 3: Reduce `max_inference_batch_size` to 8 or 16

### Models won't load

- Common cause: Network timeout downloading model
- Solution: Use Colab Pro for better network, or retry

### Inference produces empty results

- Check if audio file is valid (can be played locally)
- Try different audio format (WAV recommended)
- Check audio is actually speech (not silence)

## 📈 Next Steps After Testing

1. **Validate Results**
   - Do transcriptions make sense?
   - Compare base vs fine-tuned quality
   - Check inference times meet requirements

2. **Integrate Back to Backend**
   - Copy validated code patterns
   - Test with your database setup
   - Deploy with GPU support

3. **Production Deployment**
   - Run on machine with GPU (RTX 3060 or better)
   - Use same model configuration
   - Monitor memory & performance

## 📚 Reference Links

- [Qwen3-ASR Documentation](https://github.com/QwenLM/Qwen3-asr)
- [Google Colab GPU Runtime](https://colab.research.google.com/notebooks/gpu.ipynb)
- [Librosa Documentation](https://librosa.org/doc/latest/index.html)
- Your backend code: [TranscriptionService](../backend/app/services/transcription_service/index.py)

## 📝 Notes

- These notebooks use synchronous code (no async) for Colab compatibility
- Your actual backend uses async/await - adjust as needed when integrating
- Models are loaded once per runtime; restart to reload
- Temporary audio files are automatically cleaned up

## ❓ Questions?

Refer to:

1. `COLAB_SETUP.md` for setup issues
2. Your backend implementation in `backend/app/`
3. Qwen3-ASR documentation for model-specific questions
