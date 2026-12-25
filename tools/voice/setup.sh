set -e
sudo apt-get update -qq && sudo apt-get install -y -qq ffmpeg espeak-ng >/dev/null
pip install -q kokoro-onnx soundfile numpy
mkdir -p model
R=https://github.com/thewh1teagle/kokoro-onnx/releases/download
if [ "$1" = zh ]; then
  pip install -q "misaki[zh]"
  curl -sfL -o model/kokoro.onnx $R/model-files-v1.1/kokoro-v1.1-zh.onnx
  curl -sfL -o model/voices.bin $R/model-files-v1.1/voices-v1.1-zh.bin
  curl -sfL -o model/config.json https://huggingface.co/hexgrad/Kokoro-82M-v1.1-zh/raw/main/config.json
else
  curl -sfL -o model/kokoro.onnx $R/model-files-v1.0/kokoro-v1.0.onnx
  curl -sfL -o model/voices.bin $R/model-files-v1.0/voices-v1.0.bin
fi
ls -la model
