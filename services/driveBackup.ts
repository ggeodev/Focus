import { initializeApp } from 'firebase/app';
import { getAuth, signInWithPopup, GoogleAuthProvider, onAuthStateChanged, User } from 'firebase/auth';
import firebaseConfig from '../firebase-applet-config.json';

const app = initializeApp(firebaseConfig);
const auth = getAuth(app);
const provider = new GoogleAuthProvider();
provider.addScope('https://www.googleapis.com/auth/drive.appdata');

let isSigningIn = false;
let cachedAccessToken: string | null = null;
let syncTimeout: number | null = null;
const BACKUP_FILENAME = 'focus_app_backup.json';

export const initAuth = (
  onAuthSuccess?: (user: User, token: string) => void,
  onAuthFailure?: () => void
) => {
  return onAuthStateChanged(auth, async (user: User | null) => {
    if (user) {
      if (cachedAccessToken) {
        if (onAuthSuccess) onAuthSuccess(user, cachedAccessToken);
      } else if (!isSigningIn) {
        cachedAccessToken = null;
        if (onAuthFailure) onAuthFailure();
      }
    } else {
      cachedAccessToken = null;
      if (onAuthFailure) onAuthFailure();
    }
  });
};

export const googleSignIn = async (): Promise<{ user: User; accessToken: string } | null> => {
  try {
    isSigningIn = true;
    const result = await signInWithPopup(auth, provider);
    const credential = GoogleAuthProvider.credentialFromResult(result);
    if (!credential?.accessToken) {
      throw new Error('Failed to get access token from Firebase Auth');
    }
    cachedAccessToken = credential.accessToken;
    return { user: result.user, accessToken: cachedAccessToken };
  } catch (error: any) {
    console.error('Sign in error:', error);
    throw error;
  } finally {
    isSigningIn = false;
  }
};

export const getAccessToken = async (): Promise<string | null> => {
  return cachedAccessToken;
};

export const logout = async () => {
  await auth.signOut();
  cachedAccessToken = null;
};

const getFileId = async (accessToken: string): Promise<string | null> => {
  const q = encodeURIComponent(`name='${BACKUP_FILENAME}'`);
  const res = await fetch(`https://www.googleapis.com/drive/v3/files?spaces=appDataFolder&q=${q}&fields=files(id)`, {
    headers: { Authorization: `Bearer ${accessToken}` },
  });
  const data = await res.json();
  if (data.files && data.files.length > 0) {
    return data.files[0].id;
  }
  return null;
};

export const backupToDrive = async (state: any) => {
  const accessToken = await getAccessToken();
  if (!accessToken) return false;

  try {
    const fileId = await getFileId(accessToken);
    const metadata = {
      name: BACKUP_FILENAME,
      parents: ['appDataFolder']
    };
    const fileContent = JSON.stringify(state);
    
    const form = new FormData();
    form.append('metadata', new Blob([JSON.stringify(metadata)], { type: 'application/json' }));
    form.append('file', new Blob([fileContent], { type: 'application/json' }));

    const url = fileId 
      ? `https://www.googleapis.com/upload/drive/v3/files/${fileId}?uploadType=multipart`
      : 'https://www.googleapis.com/upload/drive/v3/files?uploadType=multipart';
      
    const method = fileId ? 'PATCH' : 'POST';

    const res = await fetch(url, {
      method,
      headers: { Authorization: `Bearer ${accessToken}` },
      body: form
    });
    
    return res.ok;
  } catch (e) {
    console.error('Backup failed', e);
    return false;
  }
};

export const restoreFromDrive = async (): Promise<any | null> => {
  const accessToken = await getAccessToken();
  if (!accessToken) return null;

  try {
    const fileId = await getFileId(accessToken);
    if (!fileId) return null;

    const res = await fetch(`https://www.googleapis.com/drive/v3/files/${fileId}?alt=media`, {
      headers: { Authorization: `Bearer ${accessToken}` },
    });
    if (!res.ok) return null;
    return await res.json();
  } catch (e) {
    console.error('Restore failed', e);
    return null;
  }
};

// Auto backup trigger with debounce
export const triggerAutoBackup = (state: any) => {
    if (!cachedAccessToken) return; // Only backup if logged in
    
    if (syncTimeout) {
        window.clearTimeout(syncTimeout);
    }
    
    // Backup 10 seconds after the last change
    syncTimeout = window.setTimeout(async () => {
        console.log("Auto backing up to Drive...");
        await backupToDrive(state);
    }, 10000);
};
