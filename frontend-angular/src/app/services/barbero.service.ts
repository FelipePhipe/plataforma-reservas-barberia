import { Injectable } from '@angular/core';
import { collection, doc, getDocs, updateDoc } from 'firebase/firestore';
import { db } from '../firebase.config';
import { Barbero, FranjaAtencion } from '../models/barbero.model';

@Injectable({ providedIn: 'root' })
export class BarberoService {
  private barberosRef = collection(db, 'barberos');

  async obtenerBarberos(): Promise<Barbero[]> {
    const snapshot = await getDocs(this.barberosRef);
    return snapshot.docs.map((d) => ({ ...(d.data() as Omit<Barbero, 'id'>), id: d.id }));
  }

  async obtenerBarberosActivos(): Promise<Barbero[]> {
    return (await this.obtenerBarberos()).filter((b) => b.activo);
  }

  async actualizarFranjas(barberoId: string, franjas: FranjaAtencion[]): Promise<void> {
    await updateDoc(doc(db, 'barberos', barberoId), { franjas });
  }
}