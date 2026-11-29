import { Request } from 'express';
import { ApiError } from './ApiError';

export const getRouteParam = (req: Request, name: string): string => {
  const value = req.params[name];
  if (typeof value !== 'string' || value.length === 0) {
    throw new ApiError(400, `Invalid ${name} parameter`);
  }
  return value;
};
