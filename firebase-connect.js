// Firebase JS SDK (ES modules). No service-account key or teacher password in this file.
import {initializeApp} from "https://www.gstatic.com/firebasejs/13.5.1/firebase-app.js";
import * as A from "https://www.gstatic.com/firebasejs/13.5.1/firebase-auth.js";
import * as F from "https://www.gstatic.com/firebasejs/13.5.1/firebase-firestore.js";
const config={
  apiKey:"AIzaSyCAujTWVeicyVQDbBdhFw3FetqIQpuEgEY",
  authDomain:"diali12-b2422.firebaseapp.com",
  projectId:"diali12-b2422",
  storageBucket:"diali12-b2422.firebasestorage.app",
  messagingSenderId:"770270473873",
  appId:"1:770270473873:web:dacb3d086525f4aaf85930"
};
export const TEACHER_UID="zYXEBuZZR6RmH7RC7JdMgugcLsn2";
export const SITE="https://onluyendiali12.vercel.app/";
export const C={roster:"dia12V8Roster", grants:"dia12V8Grants", bindings:"dia12V8Bindings", codes:"dia12V9CodeAccess", challenges:"dia12V10Challenges", qCatalog:"dia12V10QuestionCatalog",qRevisions:"dia12V10QuestionRevisions",qDrafts:"dia12V10QuestionDrafts", theory:"dia12V13Theory", theoryDrafts:"dia12V13TheoryDrafts", meta:"dia12V8Meta", assignments:"dia12V8Assignments", progress:"dia12V8Progress", sessions:"dia12V8Sessions"};
export function connect(role){
  const app=initializeApp(config,"dia12-v8-"+role);
  const auth=A.getAuth(app), firestore=F.getFirestore(app);
  return {auth, firestore, A,F,doc:(c,id)=>F.doc(firestore,c,id),col:c=>F.collection(firestore,c),query:(c,...constraints)=>F.query(F.collection(firestore,c),...constraints)};
}
export function activationKey(){
  const alphabet="ABCDEFGHJKLMNPQRSTUVWXYZ23456789"; // 32 characters, 80 random bits
  return Array.from(crypto.getRandomValues(new Uint8Array(16)),v=>alphabet[v&31]).join("");
}
export async function grantHash(code,key){
  const bytes=new TextEncoder().encode("dia12-v8:"+String(code).trim().toUpperCase()+":"+String(key).replace(/[\s-]/g,"").toUpperCase());
  return Array.from(new Uint8Array(await crypto.subtle.digest("SHA-256",bytes)),b=>b.toString(16).padStart(2,"0")).join("");
}
export function activationLink(code,key){
  return SITE+"#"+new URLSearchParams({ma:code,k:key});
}
export function cloudMessage(e){
  const code=String(e?.code||"");
  if(code.includes("permission-denied"))return "Không được phép truy cập. Kiểm tra quy tắc Firestore đã Publish và quyền tài khoản.";
  if(code.includes("invalid-credential")||code.includes("wrong-password")||code.includes("user-not-found"))return "Email hoặc mật khẩu không đúng.";
  if(code.includes("operation-not-allowed"))return "Phương thức xác thực chưa được bật trên Firebase.";
  if(code.includes("unavailable")||code.includes("network")||code.includes("deadline"))return "Không kết nối được Firebase. Hãy kiểm tra mạng và thử lại.";
  return e?.message||"Có lỗi khi kết nối Firebase.";
}
