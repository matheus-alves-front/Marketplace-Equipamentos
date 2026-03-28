import { Injectable } from '@nestjs/common';
import { randomUUID } from 'crypto';
import { extname } from 'path';
import { mkdirSync, readFileSync, writeFileSync } from 'fs';

@Injectable()
export class StorageService {
  saveMulterFile(file: Express.Multer.File) {
    mkdirSync('uploads', { recursive: true });
    const key = `${randomUUID()}${extname(file.originalname || '')}`;
    const fullPath = `uploads/${key}`;
    const buffer = (file as any).buffer
      ? (file as any).buffer
      : (file as any).path
        ? readFileSync((file as any).path)
        : null;
    if (!buffer) throw new Error('Arquivo inválido (sem buffer/path).');
    writeFileSync(fullPath, buffer);
    return { storageKey: key, urlPath: `/uploads/${key}` };
  }
}
