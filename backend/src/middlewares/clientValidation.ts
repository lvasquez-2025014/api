import { Request, Response, NextFunction } from 'express';
import { applications } from '../utils/mockDb';
import { App } from '../models/App';
import { generateUniqueId } from '../utils/utils';

export const clientValidation = async (req: Request, res: Response, next: NextFunction) => {
  const { appName, ownerId, appVersion } = req.body;

  if (!appName || !ownerId || !appVersion) {
    return res.status(400).json({ message: 'Validation failed: Missing appName, ownerId, or appVersion.' });
  }

  let app = applications.find(a => a.name === appName && a.ownerId === ownerId);
  if (!app) {
    const mongoApp = await App.findOne({ name: appName, ownerId });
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
    return res.status(404).json({ message: 'Application not found or invalid credentials.' });
  }

  if (app.status === 'Paused') {
    return res.status(403).json({ message: 'Application is paused.' });
  }

  if (app.version !== appVersion) {
    return res.status(403).json({ message: 'Application version is outdated.' });
  }

  req.authApp = app;
  next();
};
