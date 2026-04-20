import { initializeApp } from "https://www.gstatic.com/firebasejs/10.12.2/firebase-app.js";
import { getFirestore } from "https://www.gstatic.com/firebasejs/10.12.2/firebase-firestore.js";

const firebaseConfig = {
  apiKey: "AIzaSyDuOs_Ap56bCeEwWTcfF84aObHJKDSzb98",
  authDomain: "admin-de5cc.firebaseapp.com",
  projectId: "admin-de5cc",
  storageBucket: "admin-de5cc.firebasestorage.app",
  messagingSenderId: "152180568615",
  appId: "1:152180568615:web:8af8cd616b60478fed1402",
  measurementId: "G-BRJQ5SC7WX"
};

const app = initializeApp(firebaseConfig);
const db = getFirestore(app);

window.firebaseApp = app;
window.db = db;

console.log("Firebase iniciado correctamente");