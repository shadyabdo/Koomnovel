import { initializeApp, getApps, getApp } from "firebase/app";
import { getAuth, GoogleAuthProvider, signInWithPopup, signInWithCredential, GoogleAuthProvider as GoogleAuthProviderClass, User } from "firebase/auth";
import { initializeFirestore, getFirestore, persistentLocalCache, persistentMultipleTabManager, CACHE_SIZE_UNLIMITED, doc, getDoc, getDocFromServer, setDoc } from "firebase/firestore";

// Provided configuration from the user
const firebaseConfig = {
  apiKey: "AIzaSyDqHnd0oq4tdCdgVDzrNeygmCO7Ur4ClWo",
  authDomain: "koom-anime.firebaseapp.com",
  databaseURL: "https://koom-anime-default-rtdb.firebaseio.com",
  projectId: "koom-anime",
  storageBucket: "koom-anime.firebasestorage.app",
  messagingSenderId: "147748254360",
  appId: "1:147748254360:web:cb5f3ae98504524d0996ed",
  measurementId: "G-ELKDZM4KG3"
};

// Initialize Firebase
const app = getApps().length ? getApp() : initializeApp(firebaseConfig);
export const auth = getAuth(app);

const firestoreOptions = {
  localCache: persistentLocalCache({
    cacheSizeBytes: CACHE_SIZE_UNLIMITED,
    tabManager: persistentMultipleTabManager(),
  }),
};

let dbInstance;
try {
  dbInstance = initializeFirestore(app, firestoreOptions);
} catch (error: any) {
  if (typeof error?.message === 'string' && error.message.includes('already been called')) {
    dbInstance = getFirestore(app);
  } else {
    throw error;
  }
}

export const db = dbInstance;

export const googleProvider = new GoogleAuthProvider();
googleProvider.setCustomParameters({ prompt: 'select_account' });

export async function createUserProfileIfMissing(user: User) {
  if (!user?.uid) return;
  const userRef = doc(db, 'users', user.uid);
  const snapshot = await getDoc(userRef);
  if (!snapshot.exists()) {
    await setDoc(userRef, {
      uid: user.uid,
      email: user.email || null,
      displayName: user.displayName || user.email?.split('@')[0] || 'مستخدم جديد',
      photoURL: user.photoURL || null,
      bannerURL: 'https://images.unsplash.com/photo-1579546929518-9e396f3cc809?q=80&w=2070&auto=format&fit=crop',
      bio: 'مرحباً بك في ملفي الشخصي الجديد!',
      createdAt: new Date().toISOString(),
    }, { merge: true });
  }
}

// Sign in with Google using @react-oauth/google
export async function signInWithGoogleToken(googleIdToken: string) {
  try {
    const credential = GoogleAuthProviderClass.credential(googleIdToken);
    const result = await signInWithCredential(auth, credential);
    await createUserProfileIfMissing(result.user);
    return result;
  } catch (error) {
    console.error('Firebase Google Sign-In Error:', error);
    throw error;
  }
}

// Legacy method for direct popup sign-in (fallback)
export async function signInWithGoogle() {
  const result = await signInWithPopup(auth, googleProvider);
  await createUserProfileIfMissing(result.user);
  return result;
}

// Enable offline persistence
// The local cache is enabled via initializeFirestore above.
// No additional persistence call is needed for the modular Firestore SDK.

// Connectivity check
export async function testConnection() {
  try {
    // Attempting to fetch from server specifically to check reachability
    await getDocFromServer(doc(db, '_connection_test_', 'check'));
    console.log("Firebase connection successful");
  } catch (error: any) {
    console.warn("Firebase Backend unreachable (Code: " + (error.code || 'unknown') + "). App will operate in offline mode if cached data exists.");
  }
}

testConnection();
