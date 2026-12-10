import { initializeApp } from "firebase/app";
import {
  getAuth,
  createUserWithEmailAndPassword,
  signInWithEmailAndPassword,
  updateProfile,
  signOut,
  onAuthStateChanged
} from "firebase/auth";
import {
  getFirestore,
  doc,
  getDoc,
  setDoc,
  updateDoc,
  serverTimestamp
} from "firebase/firestore";

const firebaseConfig = {
  apiKey: "AIzaSyDsSZu-b9FBLIyB21Zqgn7AQo8tXaWRDh0",
  authDomain: "realo-4c5aa.firebaseapp.com",
  projectId: "realo-4c5aa",
  storageBucket: "realo-4c5aa.firebasestorage.app",
  messagingSenderId: "553584699665",
  appId: "1:553584699665:web:95fdc81bf08d711f75c4b0"
};

const app = initializeApp(firebaseConfig);
export const auth = getAuth(app);
export const db = getFirestore(app);

export {
  createUserWithEmailAndPassword,
  signInWithEmailAndPassword,
  updateProfile,
  signOut,
  onAuthStateChanged,
  doc,
  getDoc,
  setDoc,
  updateDoc,
  serverTimestamp
};
