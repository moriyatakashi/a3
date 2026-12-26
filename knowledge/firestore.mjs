import {initializeApp} from "https://www.gstatic.com/firebasejs/13.4.0/firebase-app.js";
import {initializeAuth,browserPopupRedirectResolver,browserLocalPersistence,GoogleAuthProvider,signInWithPopup,signOut,onAuthStateChanged} from "https://www.gstatic.com/firebasejs/13.4.0/firebase-auth.js";
import {getFirestore,collection,doc,query,orderBy,limit,getDocsFromServer,runTransaction,serverTimestamp} from "https://www.gstatic.com/firebasejs/13.4.0/firebase-firestore.js";
const app=initializeApp({
  apiKey: "AIzaSyDC02m-6rtywp6qmXQ8LGQ-VSfXBIRvxO8",
  authDomain: "sawa-roreki.firebaseapp.com",
  projectId: "sawa-roreki",
  appId: "1:745419768759:web:cc63690386424c42cd1e32"
},"a3-se-click");
const auth=initializeAuth(app,{persistence:browserLocalPersistence,popupRedirectResolver:browserPopupRedirectResolver});
const tenant="se-light-17q0f";auth.tenantId=tenant;
const db=getFirestore(app,"se-light"), coll=collection(db,"a3Knowledge");
function current(){const u=auth.currentUser;if(!u||u.tenantId!==tenant)throw Error("auth required");return u}
export function watch(cb){return onAuthStateChanged(auth,u=>cb(!!u&&u.tenantId===tenant))}
export async function login(){const p=new GoogleAuthProvider();p.setCustomParameters({prompt:"select_account"});await signInWithPopup(auth,p)}
export async function logout(){await signOut(auth)}
export async function list(){const u=current();const snap=await getDocsFromServer(query(coll,orderBy("createdAt","desc"),limit(100)));if(current()!==u)throw Error("signed-out");return snap.docs.map(d=>({id:d.id,record:d.data()}))}
export async function create({id,record}){const u=current();const ref=doc(coll,id);await runTransaction(db,async tx=>{if(current()!==u)throw Error("signed-out");const existing=await tx.get(ref);if(existing.exists())throw Error("duplicate");if(current()!==u)throw Error("signed-out");tx.set(ref,{...record,createdAt:serverTimestamp()})});}
