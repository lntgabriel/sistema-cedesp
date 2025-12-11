import { initializeApp } from "firebase/app";
import { getFirestore } from "firebase/firestore";
import { getAuth } from "firebase/auth";
import { getStorage } from "firebase/storage";

// ⚠️ COLAR AQUI AS CHAVES QUE PEGAMOS NO CONSOLE DO FIREBASE
const firebaseConfig = {
  apiKey: "AIzaSyB...", // <--- ELES VÃO PRECISAR DISSO AQUI
  authDomain: "sistema-cedesp.firebaseapp.com",
  projectId: "sistema-cedesp",
  storageBucket: "sistema-cedesp.appspot.com",
  messagingSenderId: "...",
  appId: "..."
};

// Inicializa o Firebase
const app = initializeApp(firebaseConfig);

// Exporta as ferramentas para o site usar
const db = getFirestore(app);
const auth = getAuth(app);
const storage = getStorage(app);

export { db, auth, storage };