import { Injectable } from '@angular/core';
import { collection, getDocs } from 'firebase/firestore';
import { db } from '../firebase.config';
import { Barbero } from '../models/barbero.model';

@Injectable({ providedIn: 'root' })
export class BarberoService {
  private barberosRef = collection(db, 'barberos');

  async obtenerBarberosActivos(): Promise<Barbero[]> {
    const snapshot = await getDocs(this.barberosRef);
    return snapshot.docs
      .map((d) => ({ ...(d.data() as Omit<Barbero, 'id'>), id: d.id }))
      .filter((b) => b.activo);
  }
}