import { Injectable } from '@angular/core';
import {
  collection, addDoc, deleteDoc, doc, getDocs, query, where, Timestamp, DocumentData,
} from 'firebase/firestore';
import { collectionData } from 'rxfire/firestore';
import { Observable, map } from 'rxjs';
import { db } from '../firebase.config';
import { Bloqueo } from '../models/bloqueo.model';

const DURACION_MAXIMA_MIN = 240;

@Injectable({ providedIn: 'root' })
export class BloqueoService {
  private bloqueosRef = collection(db, 'bloqueos');
  private ocupacionesRef = collection(db, 'ocupaciones');

  bloqueosVigentes(): Observable<Bloqueo[]> {
    const q = query(this.bloqueosRef, where('fin', '>', Timestamp.fromDate(new Date())));
    return collectionData(q, { idField: 'id' }).pipe(
      map((docs) => docs.map((d) => this.aBloqueo(d)).sort((a, b) => a.inicio.getTime() - b.inicio.getTime())),
    );
  }

  async crearBloqueo(bloqueo: Omit<Bloqueo, 'id'>): Promise<void> {
    if (bloqueo.fin <= bloqueo.inicio) {
      throw new Error('La hora "hasta" debe ser posterior a la hora "desde".');
    }
    const choques = await this.turnosQueChocan(bloqueo);
    if (choques > 0) {
      throw new Error(
        `Hay ${choques} turno(s) confirmado(s) en ese horario. Cancélalos primero desde la Agenda y vuelve a intentarlo.`,
      );
    }
    await addDoc(this.bloqueosRef, {
      barberoId: bloqueo.barberoId,
      inicio: Timestamp.fromDate(bloqueo.inicio),
      fin: Timestamp.fromDate(bloqueo.fin),
      motivo: bloqueo.motivo.trim(),
    });
  }

  async eliminarBloqueo(id: string): Promise<void> {
    await deleteDoc(doc(db, 'bloqueos', id));
  }

  // Cuenta las ocupaciones (turnos confirmados) que se cruzan con el bloqueo
  private async turnosQueChocan(bloqueo: Omit<Bloqueo, 'id'>): Promise<number> {
    const desde = new Date(bloqueo.inicio.getTime() - DURACION_MAXIMA_MIN * 60_000);
    const q = query(
      this.ocupacionesRef,
      where('inicio', '>', Timestamp.fromDate(desde)),
      where('inicio', '<', Timestamp.fromDate(bloqueo.fin)),
    );
    const snapshot = await getDocs(q);
    return snapshot.docs
      .map((d) => d.data())
      .filter((o) => bloqueo.barberoId === 'todos' || o['barberoId'] === bloqueo.barberoId)
      .filter((o) => o['fin'].toDate() > bloqueo.inicio).length;
  }

  private aBloqueo(d: DocumentData): Bloqueo {
    return {
      id: d['id'],
      barberoId: d['barberoId'],
      motivo: d['motivo'],
      inicio: d['inicio'].toDate(),
      fin: d['fin'].toDate(),
    };
  }
}