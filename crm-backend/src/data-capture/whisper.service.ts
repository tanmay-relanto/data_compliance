import { Injectable, InternalServerErrorException, Logger } from '@nestjs/common';
import { exec } from 'node:child_process';
import { promisify } from 'node:util';
import * as fs from 'fs/promises';
import * as path from 'path';
import * as crypto from 'crypto';

const execAsync = promisify(exec);

@Injectable()
export class WhisperService {
  private readonly logger = new Logger(WhisperService.name);

  async processAudio(fileBuffer: Buffer): Promise<string> {
    const uuid = crypto.randomUUID();
    const uploadsDir = path.join(process.cwd(), 'uploads');
    const mp3Path = path.join(uploadsDir, `${uuid}.mp3`);
    const wavPath = path.join(uploadsDir, `${uuid}.wav`);
    const jsonPath = path.join(uploadsDir, `${uuid}.wav.json`);

    try {
      await fs.mkdir(uploadsDir, { recursive: true });
      await fs.writeFile(mp3Path, fileBuffer);

      try {
        const ffmpegCmd = `ffmpeg -y -i "${mp3Path}" -ar 16000 -ac 1 -c:a pcm_s16le "${wavPath}"`;
        this.logger.log(`[STAGE 2: LOCAL TRANSCRIPTION] [FFMPEG_START] Executing: ${ffmpegCmd}`);
        await execAsync(ffmpegCmd);
      } catch (error) {
        throw new InternalServerErrorException('FFmpeg processing failed');
      }

      try {
        this.logger.log('[STAGE 2: LOCAL TRANSCRIPTION] [WHISPER_START]');
        await execAsync(`./whisper-blas-bin-x64/main.exe -m ./whisper-blas-bin-x64/ggml-base.en.bin -f "${wavPath}" -oj`);
      } catch (error) {
        throw new InternalServerErrorException('Whisper processing failed');
      }

      const jsonContent = await fs.readFile(jsonPath, 'utf-8');
      const parsed = JSON.parse(jsonContent);

      if (!parsed.transcription || !Array.isArray(parsed.transcription)) {
        return '';
      }

      const transcript = parsed.transcription.map((t: any) => t.text).join(' ');
      this.logger.log(`[STAGE 2: LOCAL TRANSCRIPTION] [WHISPER_COMPLETE] Full Transcript: \n${transcript}`);
      return transcript;
    } catch (error) {
      if (error instanceof InternalServerErrorException) {
        throw error;
      }
      throw new InternalServerErrorException('Audio processing failed');
    } finally {
      try {
        await fs.unlink(mp3Path).catch(() => {});
        await fs.unlink(wavPath).catch(() => {});
        await fs.unlink(jsonPath).catch(() => {});
      } catch (e) {}
    }
  }
}
