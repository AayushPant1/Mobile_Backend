import jwt from 'jsonwebtoken';
import { config } from '../config';
import { IUserPayload, ITokenPair } from '../types';
import { UnauthorizedError } from '../errors/http-error';

export const generateTokens = (payload: IUserPayload): ITokenPair => {
  const accessToken = jwt.sign(payload, config.jwt.secret, {
    expiresIn: config.jwt.expiresIn as jwt.SignOptions['expiresIn'],
  });
  const refreshToken = jwt.sign(payload, config.jwt.refreshSecret, {
    expiresIn: config.jwt.refreshExpiresIn as jwt.SignOptions['expiresIn'],
  });
  return { accessToken, refreshToken };
};

export const verifyAccessToken = (token: string): IUserPayload => {
  try {
    return jwt.verify(token, config.jwt.secret) as IUserPayload;
  } catch {
    throw new UnauthorizedError('Invalid or expired access token');
  }
};

export const verifyRefreshToken = (token: string): IUserPayload => {
  try {
    return jwt.verify(token, config.jwt.refreshSecret) as IUserPayload;
  } catch {
    throw new UnauthorizedError('Invalid or expired refresh token');
  }
};