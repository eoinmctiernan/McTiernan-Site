// Firebase web config. These are public identifiers; access is enforced by firestore.rules.
export const firebaseConfig = {
  apiKey: import.meta.env.PUBLIC_FIREBASE_API_KEY as string | undefined,
  authDomain: import.meta.env.PUBLIC_FIREBASE_AUTH_DOMAIN as string | undefined,
  projectId: import.meta.env.PUBLIC_FIREBASE_PROJECT_ID as string | undefined,
  appId: import.meta.env.PUBLIC_FIREBASE_APP_ID as string | undefined,
};


export const firebaseReady = Boolean(firebaseConfig.apiKey && firebaseConfig.projectId);

export type PublishedProject = {
  id: string;
  title: string;
  vision: string;
  stage: string;
  category: string;
  cover?: string;
  publishedAt: number;
};
