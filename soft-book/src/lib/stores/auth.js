// src/lib/stores/auth.js - FIXED VERSION
import { writable } from 'svelte/store';
import { browser } from '$app/environment';
import { firebase, getUserData } from '$lib/firebase';
import { onAuthStateChanged } from 'firebase/auth';

// Create a writable store that persists to localStorage
function createPersistedAuthStore() {
  // Initialize with null (loading state)
  const { subscribe, set, update } = writable(null);

  return {
    subscribe,
    set: (value) => {
      if (browser) {
        // Save to localStorage when user changes
        if (value && value !== null && value !== false) {
          localStorage.setItem('auth_user', JSON.stringify(value));
        } else if (value === false) {
          // User logged out
          localStorage.removeItem('auth_user');
        }
      }
      set(value);
    },
    initialize() {
      if (!browser) return;

      const { auth } = firebase;
      if (!auth) {
        console.error('❌ Firebase Auth not available');
        return;
      }

      // Try to restore user from localStorage first
      try {
        const savedUser = localStorage.getItem('auth_user');
        if (savedUser) {
          const parsedUser = JSON.parse(savedUser);
          set(parsedUser);
          console.log('✅ Restored user from localStorage:', parsedUser.email);
        }
      } catch (e) {
        console.error('❌ Error restoring user:', e);
        localStorage.removeItem('auth_user');
      }

      // Listen to Firebase auth state changes
      onAuthStateChanged(auth, async (userAuth) => {
        if (userAuth) {
          console.log('🔵 Firebase auth state changed: User logged in');
          
          try {
            // Fetch custom user data from Firestore
            const userData = await getUserData(userAuth.uid);

            // Combine Firebase user data with Firestore data
            const currentUser = {
              uid: userAuth.uid,
              email: userAuth.email,
              displayName: userAuth.displayName || userData?.displayName || 'User',
              photoURL: userAuth.photoURL || null,
              subscriptionType: userData?.subscriptionType || 'free',
            };

            // Save to store and localStorage
            this.set(currentUser);
            console.log('✅ User authenticated:', currentUser.email);
          } catch (error) {
            console.error('❌ Error fetching user data:', error);
            // Still set basic user info even if Firestore fails
            const basicUser = {
              uid: userAuth.uid,
              email: userAuth.email,
              displayName: userAuth.displayName || 'User',
              photoURL: userAuth.photoURL || null,
              subscriptionType: 'free',
            };
            this.set(basicUser);
          }
        } else {
          console.log('🔵 Firebase auth state changed: User logged out');
          this.set(false); // Definitively logged out
        }
      });
    }
  };
}

export const userStore = createPersistedAuthStore();