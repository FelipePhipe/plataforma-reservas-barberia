import { Injectable } from '@angular/core';
import {
  collection, doc, getDocs, query, where, writeBatch, updateDoc,
  serverTimestamp, Timestamp, DocumentData,
} from 'firebase/firestore';
import { collectionData } from 'rxfire/firestore';
import { Observable, map } from 'rxjs';
import { db } from '../firebase.config';
import { Reserva } from '../models/reserva.model';
import { Servicio } from '../models/servicio.model';
import { Barbero } from '../models/barbero.model';
import { Usuario } from '../models/usuario.model';
import {
  Intervalo, calcularFin, claveDia, fechaGye, puedeCancelar, puedeMarcarAtendida, validarReserva,
} from '../utils/disponibilidad.util';

@Injectable({ providedIn: 'root' })
export class ReservasService {
  private reservasRef = collection(db, 'reservas');
  private ocupacionesRef = collection(db, 'ocupaciones');
  private bloqueosRef = collection(db, 'bloqueos');

  async ocupacionesDelDia(barberoId: string, clave: string): Promise<Intervalo[]> {
    const q = query(
      this.ocupacionesRef,
      where('inicio', '>=', Timestamp.fromDate(fechaGye(clave))),
      where('inicio', '<', Timestamp.fromDate(fechaGye(clave, 24 * 60))),
    );
    const snapshot = await getDocs(q);
    return snapshot.docs
      .map((d) => d.data())
      .filter((o) => o['barberoId'] === barberoId)
      .map((o) => ({ inicio: o['inicio'].toDate(), fin: o['fin'].toDate() }));
  }

  async bloqueosDelDia(barberoId: string, clave: string): Promise<Intervalo[]> {
    const finDelDia = fechaGye(clave, 24 * 60);
    const q = query(this.bloqueosRef, where('fin', '>', Timestamp.fromDate(fechaGye(clave))));
    const snapshot = await getDocs(q);
    return snapshot.docs
      .map((d) => d.data())
      .filter((b) => b['barberoId'] === barberoId || b['barberoId'] === 'todos')
      .map((b) => ({ inicio: b['inicio'].toDate(), fin: b['fin'].toDate() }))
      .filter((b) => b.inicio < finDelDia);
  }

  async crearReserva(servicio: Servicio, barbero: Barbero, inicio: Date, cliente: Usuario): Promise<string> {
    const clave = claveDia(inicio);
    const [ocupadas, bloqueos] = await Promise.all([
      this.ocupacionesDelDia(barbero.id!, clave),
      this.bloqueosDelDia(barbero.id!, clave),
    ]);
    const error = validarReserva({
      inicio, duracionMin: servicio.duracionMin, franjas: barbero.franjas, ocupadas, bloqueos,
      servicioActivo: servicio.activo, barberoActivo: barbero.activo,
      barberoHaceServicio: barbero.serviciosIds.includes(servicio.id!),
    });
    if (error) throw new Error(error);

    const fin = calcularFin(inicio, servicio.duracionMin);
    const reservaRef = doc(this.reservasRef); // id generado por Firestore
    const ocupacionRef = doc(db, 'ocupaciones', reservaRef.id); // mismo id que la reserva

    const lote = writeBatch(db);
    lote.set(reservaRef, {
      clienteId: cliente.uid,
      clienteNombre: cliente.nombre,
      clienteTelefono: cliente.telefono,
      servicioId: servicio.id,
      servicioNombre: servicio.nombre,
      duracionMin: servicio.duracionMin,
      precio: servicio.precio,
      barberoId: barbero.id,
      barberoNombre: barbero.nombre,
      inicio: Timestamp.fromDate(inicio),
      fin: Timestamp.fromDate(fin),
      estado: 'CONFIRMADA',
      creadoEn: serverTimestamp(),
      actualizadoEn: serverTimestamp(),
    });
    lote.set(ocupacionRef, {
      barberoId: barbero.id,
      inicio: Timestamp.fromDate(inicio),
      fin: Timestamp.fromDate(fin),
    });
    await lote.commit();
    return reservaRef.id;
  }

  misReservas(clienteId: string): Observable<Reserva[]> {
    const q = query(this.reservasRef, where('clienteId', '==', clienteId));
    return collectionData(q, { idField: 'id' }).pipe(
      map((docs) => docs.map((d) => this.aReserva(d)).sort((a, b) => b.inicio.getTime() - a.inicio.getTime())),
    );
  }

  reservasDelDia(clave: string): Observable<Reserva[]> {
    const q = query(
      this.reservasRef,
      where('inicio', '>=', Timestamp.fromDate(fechaGye(clave))),
      where('inicio', '<', Timestamp.fromDate(fechaGye(clave, 24 * 60))),
    );
    return collectionData(q, { idField: 'id' }).pipe(
      map((docs) => docs.map((d) => this.aReserva(d)).sort((a, b) => a.inicio.getTime() - b.inicio.getTime())),
    );
  }
  
  
    atendidasEntre(desde: Date, hasta: Date): Observable<Reserva[]> {
    const q = query(
      this.reservasRef,
      where('inicio', '>=', Timestamp.fromDate(desde)),
      where('inicio', '<', Timestamp.fromDate(hasta)),
    );
    return collectionData(q, { idField: 'id' }).pipe(
      map((docs) => docs.map((d) => this.aReserva(d)).filter((r) => r.estado === 'ATENDIDA')),
    );
  }
  async confirmadasFuturas(barberoId: string): Promise<Reserva[]> {
    const q = query(this.reservasRef, where('inicio', '>=', Timestamp.fromDate(new Date())));
    const snapshot = await getDocs(q);
    return snapshot.docs
      .map((d) => this.aReserva({ ...d.data(), id: d.id }))
      .filter((r) => r.estado === 'CONFIRMADA' && r.barberoId === barberoId);
  }

  async marcarAtendida(reserva: Reserva): Promise<void> {
    if (!puedeMarcarAtendida(reserva.estado, reserva.fin)) {
      throw new Error('Solo se puede marcar atendido un turno confirmado que ya terminó.');
    }
    await updateDoc(doc(db, 'reservas', reserva.id!), { estado: 'ATENDIDA', actualizadoEn: serverTimestamp() });
  }

  async cancelarReserva(reserva: Reserva, esAdmin = false): Promise<void> {
    if (!puedeCancelar(reserva.estado, reserva.inicio, esAdmin)) {
      throw new Error('Solo puedes cancelar un turno confirmado hasta 1 hora antes.');
    }
    const lote = writeBatch(db);
    lote.update(doc(db, 'reservas', reserva.id!), { estado: 'CANCELADA', actualizadoEn: serverTimestamp() });
    lote.delete(doc(db, 'ocupaciones', reserva.id!));
    await lote.commit();
  }

  private aReserva(d: DocumentData): Reserva {
    return {
      ...(d as Reserva),
      inicio: d['inicio'].toDate(),
      fin: d['fin'].toDate(),
      creadoEn: d['creadoEn']?.toDate?.(),
      actualizadoEn: d['actualizadoEn']?.toDate?.(),
    };
  }
}