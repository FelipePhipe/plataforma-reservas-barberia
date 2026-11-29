import { Injectable, signal } from '@angular/core';
import {
  createUserWithEmailAndPassword,
  signInWithEmailAndPassword,
  signOut,
  onAuthStateChanged
} from 'firebase/auth';
import { doc, getDoc, setDoc } from 'firebase/firestore';
import { auth, db } from '../firebase.config';
import { Usuario } from '../models/usuario.model';

@Injectable({ providedIn: 'root' })
export class AuthService {
  usuarioActual = signal<Usuario | null>(null);
  cargandoAuth = signal<boolean>(true);
  
  
  private avisarSesionLista!: () => void;
  readonly sesionLista = new Promise<void>((resolver) => (this.avisarSesionLista = resolver));

  constructor() {
    onAuthStateChanged(auth, async (user) => {
      try {
        if (user) {
          await this.cargarPerfilUsuario(user.uid, user.email || '');
        } else {
          this.usuarioActual.set(null);
        }
      } catch {
        
        this.usuarioActual.set(null);
      } finally {
        this.cargandoAuth.set(false);
        this.avisarSesionLista();
      }
    });
  }

  private async cargarPerfilUsuario(uid: string, email: string): Promise<void> {
    const docRef = doc(db, 'usuarios', uid);
    const snap = await getDoc(docRef);
    if (snap.exists()) {
      this.usuarioActual.set(snap.data() as Usuario);
    } else {
      this.usuarioActual.set({
        uid,
        nombre: email.split('@')[0],
        telefono: '',
        email,
        rol: 'cliente'
      });
    }
  }

  
  async registrarCliente(nombre: string, telefono: string, email: string, pass: string): Promise<void> {
    const cred = await createUserWithEmailAndPassword(auth, email.trim(), pass);
    const nuevoUsuario: Usuario = {
      uid: cred.user.uid,
      nombre: nombre.trim(),
      telefono: telefono.trim(),
      email: email.trim().toLowerCase(),
      rol: 'cliente'
    };
    await setDoc(doc(db, 'usuarios', cred.user.uid), nuevoUsuario);
    this.usuarioActual.set(nuevoUsuario);
  }

  async iniciarSesion(email: string, pass: string): Promise<Usuario | null> {
    const cred = await signInWithEmailAndPassword(auth, email.trim(), pass);
    await this.cargarPerfilUsuario(cred.user.uid, cred.user.email || '');
    return this.usuarioActual();
  }

  async cerrarSesion(): Promise<void> {
    await signOut(auth);
    this.usuarioActual.set(null);
  }
}