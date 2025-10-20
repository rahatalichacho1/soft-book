// src/lib/firebase.js - FINAL & COMPLETE

import { initializeApp, getApps, getApp } from 'firebase/app';
import {
  getAuth,
  signInWithPopup,
  GoogleAuthProvider,
  createUserWithEmailAndPassword,
  signInWithEmailAndPassword,
  signOut,
  setPersistence,
  browserLocalPersistence,
  sendPasswordResetEmail,
} from 'firebase/auth';
import { getFirestore, doc, getDoc, setDoc } from 'firebase/firestore';
import { browser } from '$app/environment';

const firebaseConfig = {
  apiKey: "AIzaSyCGQtucAnJqWYcunkLwUGWBmT6rmqmxhBo",
  authDomain: "soft-book-62018.firebaseapp.com",
  projectId: "soft-book-62018",
  storageBucket: "soft-book-62018.firebasestorage.app",
  messagingSenderId: "917856565375",
  appId: "1:917856565375:web:05c8d370ecbbe5e606a74a",
  measurementId: "G-7PV28QCQYR",
};

// Create a container object for our Firebase instances
const firebase = {
  app: null,
  auth: null,
  db: null,
  provider: null,
};

// Initialize Firebase ONLY in the browser
if (browser) {
  const app = getApps().length === 0 ? initializeApp(firebaseConfig) : getApp();
  const auth = getAuth(app);
  const db = getFirestore(app);
  const provider = new GoogleAuthProvider();

  // Populate our container object
  firebase.app = app;
  firebase.auth = auth;
  firebase.db = db;
  firebase.provider = provider;

  setPersistence(auth, browserLocalPersistence).catch((error) => {
    console.error('❌ [Browser] Persistence error:', error);
  });
}

// Export the container object. This is needed for the auth store.
export { firebase };

// --- ALL FUNCTIONS MUST USE the 'firebase' object ---

export async function signInWithGoogle() {
  if (!firebase.auth || !firebase.provider) return { success: false, error: "Firebase not initialized." };
  try {
    const result = await signInWithPopup(firebase.auth, firebase.provider);
    const user = result.user;
    await setDoc(
      doc(firebase.db, 'users', user.uid),
      {
        displayName: user.displayName,
        email: user.email,
        photoURL: user.photoURL,
        subscriptionType: 'free',
        lastLogin: new Date().toISOString(),
      },
      { merge: true }
    );
    return { success: true, user };
  } catch (error) {
    return { success: false, error: error.message };
  }
}

export async function signUpWithEmail(email, password, displayName) {
  if (!firebase.auth) return { success: false, error: "Firebase not initialized." };
  try {
    const result = await createUserWithEmailAndPassword(firebase.auth, email, password);
    const user = result.user;
    await setDoc(doc(firebase.db, 'users', user.uid), {
      displayName,
      email,
      subscriptionType: 'free',
      createdAt: new Date().toISOString(),
    });
    return { success: true, user };
  } catch (error) {
    return { success: false, error: error.message };
  }
}

export async function signInWithEmail(email, password) {
  if (!firebase.auth) return { success: false, error: "Firebase not initialized." };
  try {
    const result = await signInWithEmailAndPassword(firebase.auth, email, password);
    await setDoc(
      doc(firebase.db, 'users', result.user.uid),
      { lastLogin: new Date().toISOString() },
      { merge: true }
    );
    return { success: true, user: result.user };
  } catch (error) {
    return { success: false, error: error.message };
  }
}

export async function getUserData(uid) {
  if (!firebase.db) return null;
  try {
    const userDoc = await getDoc(doc(firebase.db, 'users', uid));
    return userDoc.exists() ? userDoc.data() : null;
  } catch (error) {
    console.error('❌ Get User Data Error:', error);
    return null;
  }
}

export async function signOutUser() {
  if (!firebase.auth) return { success: false, error: "Firebase not initialized." };
  try {
    await signOut(firebase.auth);
    return { success: true };
  } catch (error) {
    return { success: false, error: error.message };
  }
}

export async function sendPasswordReset(email) {
  if (!firebase.auth) return { success: false, error: "Firebase not initialized." };
  try {
    await sendPasswordResetEmail(firebase.auth, email);
    return { success: true };
  } catch (error) {
    return { success: false, error: error.message };
  }
}