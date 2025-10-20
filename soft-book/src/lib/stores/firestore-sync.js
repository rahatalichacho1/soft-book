// src/lib/stores/firestore-sync.js
import { firebase } from '$lib/firebase';
import { doc, getDoc, setDoc } from 'firebase/firestore';

const { db } = firebase;

// --- Notebooks ---

export async function saveNotebooksToFirestore(userId, notebooks) {
    if (!db || !userId) return { success: false, error: "DB not available" };
    try {
        await setDoc(doc(db, 'user_data', userId), {
            notebooks: notebooks,
            lastSynced: new Date().toISOString(),
        }, { merge: true });
        return { success: true };
    } catch (error) {
        console.error("Firestore Save Error (Notebooks):", error);
        return { success: false, error: error.message };
    }
}

export async function loadNotebooksFromFirestore(userId) {
    if (!db || !userId) return { success: false, notebooks: [] };
    try {
        const docSnap = await getDoc(doc(db, 'user_data', userId));
        if (docSnap.exists()) {
            return { success: true, notebooks: docSnap.data().notebooks || [] };
        }
        return { success: true, notebooks: [] };
    } catch (error) {
        console.error("Firestore Load Error (Notebooks):", error);
        return { success: false, notebooks: [] };
    }
}

// --- Note Positions ---

export async function saveNotePositionsToFirestore(userId, positions) {
    if (!db || !userId) return;
    try {
        await setDoc(doc(db, 'user_data', userId), {
            notePositions: positions,
        }, { merge: true });
    } catch (error) {
        console.error("Firestore Save Error (Positions):", error);
    }
}

export async function loadNotePositionsFromFirestore(userId) {
    if (!db || !userId) return { success: false, positions: {} };
    try {
        const docSnap = await getDoc(doc(db, 'user_data', userId));
        if (docSnap.exists()) {
            return { success: true, positions: docSnap.data().notePositions || {} };
        }
        return { success: true, positions: {} };
    } catch (error) {
        console.error("Firestore Load Error (Positions):", error);
        return { success: false, positions: {} };
    }
}

// --- Theme ---

export async function saveThemeToFirestore(userId, isDark) {
    if (!db || !userId) return;
    try {
        await setDoc(doc(db, 'user_data', userId), {
            theme: isDark ? 'dark' : 'light',
        }, { merge: true });
    } catch (error) {
        console.error("Firestore Save Error (Theme):", error);
    }
}

export async function loadThemeFromFirestore(userId) {
    if (!db || !userId) return null;
    try {
        const docSnap = await getDoc(doc(db, 'user_data', userId));
        if (docSnap.exists() && docSnap.data().theme) {
            return docSnap.data().theme;
        }
        return null; // Defaults to the CSS default theme (dark)
    } catch (error) {
        console.error("Firestore Load Error (Theme):", error);
        return null;
    }
}