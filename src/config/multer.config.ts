import multer, { FileFilterCallback } from 'multer';
import path from 'path';
import fs from 'fs';
import { Request } from 'express';
import { config } from './index';
import { BadRequestError } from '../errors/http-error';

const ensureDir = (dir: string) => {
  if (!fs.existsSync(dir)) fs.mkdirSync(dir, { recursive: true });
};

const createStorage = (subDir: string) =>
  multer.diskStorage({
    destination: (_req, _file, cb) => {
      const p = path.join(process.cwd(), config.upload.dir, subDir);
      ensureDir(p);
      cb(null, p);
    },
    filename: (_req, file, cb) => {
      const ext = path.extname(file.originalname).toLowerCase();
      cb(null, `${Date.now()}-${Math.round(Math.random() * 1e9)}${ext}`);
    },
  });

const imageFilter = (_req: Request, file: Express.Multer.File, cb: FileFilterCallback) => {
  if (/^image\/(jpeg|jpg|png|gif|webp)$/.test(file.mimetype)) {
    cb(null, true);
  } else {
    cb(new BadRequestError('Only image files are allowed'));
  }
};

const mediaFilter = (_req: Request, file: Express.Multer.File, cb: FileFilterCallback) => {
  if (/^(image|video)\/(jpeg|jpg|png|gif|webp|mp4|mov|avi|mkv)$/.test(file.mimetype)) {
    cb(null, true);
  } else {
    cb(new BadRequestError('Only image or video files are allowed'));
  }
};

export const uploadAvatar = multer({
  storage: createStorage('avatars'),
  fileFilter: imageFilter,
  limits: { fileSize: config.upload.maxFileSize },
}).single('avatar');

export const uploadPostMedia = multer({
  storage: createStorage('posts'),
  fileFilter: imageFilter,
  limits: { fileSize: config.upload.maxFileSize },
}).array('images', 10);

export const uploadStoryMedia = multer({
  storage: createStorage('stories'),
  fileFilter: mediaFilter,
  limits: { fileSize: config.upload.maxFileSize },
}).single('media');

export const uploadMessageMedia = multer({
  storage: createStorage('messages'),
  fileFilter: imageFilter,
  limits: { fileSize: config.upload.maxFileSize },
}).single('media');

export const uploadGroupAvatar = multer({
  storage: createStorage('groups'),
  fileFilter: imageFilter,
  limits: { fileSize: config.upload.maxFileSize },
}).single('avatar');

export const uploadCoverPhoto = multer({
  storage: createStorage('covers'),
  fileFilter: imageFilter,
  limits: { fileSize: config.upload.maxFileSize },
}).single('cover');