import { cert, getApps, initializeApp, type App } from 'firebase-admin/app';
import { getAuth, type Auth } from 'firebase-admin/auth';
import { getFirestore, type Firestore } from 'firebase-admin/firestore';
import type { ServerConfig } from './env';

let app: App | null = null;

function adminApp(config: ServerConfig): App {
  if (app) return app;
  app =
    getApps()[0] ??
    initializeApp({
      credential: cert({
        projectId: config.projectId,
        clientEmail: config.clientEmail,
        privateKey: config.privateKey,
      }),
      projectId: config.projectId,
    });
  return app;
}

export function firestore(config: ServerConfig): Firestore {
  return getFirestore(adminApp(config));
}

export function adminAuth(config: ServerConfig): Auth {
  return getAuth(adminApp(config));
}
