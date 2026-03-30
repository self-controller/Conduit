/**
 * Converts raw PCM audio (48kHz, stereo, 16-bit signed LE) to WAV format
 * (16kHz, mono, 16-bit signed LE) suitable for the Whisper API.
 */
export function pcmToWav(pcmBuffer: Buffer): Buffer {
  // Downsample from 48kHz stereo to 16kHz mono
  const inputSampleRate = 48000;
  const outputSampleRate = 16000;
  const inputChannels = 2;
  const bytesPerSample = 2;

  const inputSamplesPerChannel =
    pcmBuffer.length / (inputChannels * bytesPerSample);
  const ratio = inputSampleRate / outputSampleRate; // 3
  const outputSamples = Math.floor(inputSamplesPerChannel / ratio);

  const monoBuffer = Buffer.alloc(outputSamples * bytesPerSample);

  for (let i = 0; i < outputSamples; i++) {
    const srcIndex = Math.floor(i * ratio);
    const offset = srcIndex * inputChannels * bytesPerSample;

    // Average left and right channels
    const left = pcmBuffer.readInt16LE(offset);
    const right = pcmBuffer.readInt16LE(offset + bytesPerSample);
    const mono = Math.round((left + right) / 2);

    monoBuffer.writeInt16LE(
      Math.max(-32768, Math.min(32767, mono)),
      i * bytesPerSample
    );
  }

  // Build WAV header (44 bytes)
  const dataSize = monoBuffer.length;
  const header = Buffer.alloc(44);

  // RIFF chunk descriptor
  header.write("RIFF", 0);
  header.writeUInt32LE(36 + dataSize, 4);
  header.write("WAVE", 8);

  // fmt sub-chunk
  header.write("fmt ", 12);
  header.writeUInt32LE(16, 16); // sub-chunk size
  header.writeUInt16LE(1, 20); // PCM format
  header.writeUInt16LE(1, 22); // mono
  header.writeUInt32LE(outputSampleRate, 24);
  header.writeUInt32LE(outputSampleRate * bytesPerSample, 28); // byte rate
  header.writeUInt16LE(bytesPerSample, 32); // block align
  header.writeUInt16LE(16, 34); // bits per sample

  // data sub-chunk
  header.write("data", 36);
  header.writeUInt32LE(dataSize, 40);

  return Buffer.concat([header, monoBuffer]);
}
