import { Request, Response, NextFunction } from 'express';
import { applications } from '../utils/mockDb';
import { App } from '../models/App';
import { generateUniqueId } from '../utils/utils';

export const sellerAuth = async (req: Request, res: Response, next: NextFunction) => {
  const ownerId = req.headers['x-owner-id'] as string;
  const secret = req.headers['x-secret'] as string;

  if (!ownerId || !secret) {
    return res.status(401).json({ message: 'Authentication failed: Missing owner ID or secret.' });
  }

  let app = applications.find(a => a.ownerId === ownerId && a.secret === secret);
  if (!app) {
    const mongoApp = await App.findOne({ ownerId, secret });
    if (mongoApp) {
      app = {
        id: generateUniqueId(),
        name: mongoApp.name,
        version: mongoApp.version,
        status: (mongoApp.status as 'Active' | 'Paused') || 'Active',
        ownerId: mongoApp.ownerId,
        secret: mongoApp.secret,
      };
      applications.push(app);
    }
  }

  if (!app) {
    return res.status(401).json({ message: 'Authentication failed: Invalid owner ID or secret.' });
  }

  req.authApp = app;
  next();
};
