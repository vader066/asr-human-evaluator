# Google Colab Testing Guide

This guide explains how to test your ASR application on Google Colab.

## Quick Start

### 1. Upload Notebook to Colab
- Go to [Google Colab](https://colab.research.google.com/)
- Click `File > Upload notebook`
- Select `colab_inference_test.ipynb`

### 2. Enable GPU
- Go to `Runtime > Change runtime type`
- Select `GPU` from the dropdown
- Click `Save`

### 3. Run All Cells
- Click `Runtime > Run all`
- Wait for models to download (~5-10 minutes for first run)

## What Gets Tested

| Component | What's Tested | Status |
|-----------|---------------|--------|
| **Model Loading** | Both Qwen3 base and fine-tuned models | ✅ Direct test |
| **Model Inference** | Transcription with sample audio | ✅ Direct test |
| **Audio Processing** | Duration extraction using librosa | ✅ Direct test |
| **Service Logic** | Model selection & audio handling | ✅ Mock service |
| **Memory Usage** | GPU memory allocation | ✅ Monitor |

## What's NOT Tested on Colab

- ❌ Database operations (would need cloud PostgreSQL)
- ❌ FastAPI endpoints (API layer)
- ❌ Frontend integration
- ❌ Authentication flow
- ❌ Docker compose setup

## Testing Flow

```
Colab GPU Environment
       ↓
Install Dependencies (qwen-asr, librosa, torch)
       ↓
Load Models (Qwen3 Base + Fine-tuned)
       ↓
Download Sample Audio
       ↓
Test Model 1: Base Model Transcription
       ↓
Test Model 2: Fine-tuned Model Transcription
       ↓
Test Utilities: Duration extraction, Model selection
       ↓
Report: Memory usage, timing, results
```

## Colab GPU Specs

- **Free Tier GPU**: NVIDIA T4 (15GB VRAM)
- **Recommended**: Enable "High-RAM" runtime (available with Colab Pro)
- **Session Timeout**: 30 minutes inactivity, max 12 hours runtime

## Troubleshooting

### Model Download Fails
- Issue: CUDA out of memory during model loading
- Solution: Use Colab Pro for higher GPU, or reduce batch size in cell 4

### Audio Sample Download Fails
- Issue: Network timeout
- Solution: Upload your own audio file or use alternative URL

### Models Load but Inference Fails
- Issue: "CUDA out of memory" during inference
- Solution: Clear cache with `torch.cuda.empty_cache()` or reduce `max_inference_batch_size`

## Tips for Optimization

1. **First Run**: First inference is slower due to JIT compilation (~10-20s). Subsequent runs are faster (~2-5s).

2. **Batch Processing**: Add this to test multiple audio files:
   ```python
   audio_files = [file1_bytes, file2_bytes, file3_bytes]
   for idx, audio in enumerate(audio_files):
       results = model_base.transcribe(audio=audio_path, language=None)
       print(f"File {idx+1}: {results[0].text}")
   ```

3. **Clear Memory Between Tests**:
   ```python
   torch.cuda.empty_cache()
   ```

4. **Save Results to CSV**:
   ```python
   import pandas as pd
   results_df = pd.DataFrame({
       'audio_file': ['file1.wav', 'file2.wav'],
       'model': ['base', 'finetuned'],
       'transcription': ['text1', 'text2'],
       'duration_sec': [5.2, 3.1]
   })
   results_df.to_csv('inference_results.csv', index=False)
   ```

## Next Steps

After validating on Colab:

1. ✅ Test with your own audio files
2. ✅ Measure performance metrics (inference time, memory)
3. ✅ Compare base vs fine-tuned model outputs
4. ✅ Integrate validated code back to your backend
5. ✅ Deploy to production with GPU support

## File Structure

```
tests/
├── colab_inference_test.ipynb    # Main testing notebook
└── COLAB_SETUP.md               # This file
```

## Notes

- This notebook replicates your `TranscriptionService` class logic
- Uses the same model loading parameters as your production code
- Tests up to inference; database integration would require separate setup
- All code is synchronous (not async) for Colab compatibility

## Questions?

See your backend implementation:
- Model loading: `backend/app/main.py` (lifespan function)
- Service logic: `backend/app/services/transcription_service/index.py`
- Model schema: `backend/app/schemas/models.py`
