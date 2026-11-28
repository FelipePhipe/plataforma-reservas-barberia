import { Injectable } from '@angular/core';
import {
  collection,
  getDocs,
  addDoc,
  updateDoc,
  doc,
  setDoc
} from 'firebase/firestore';
import { db } from '../firebase.config';
import { Servicio } from '../models/servicio.model';
import { Barbero } from '../models/barbero.model';

@Injectable({ providedIn: 'root' })
export class ServicioService {
  private serviciosRef = collection(db, 'servicios');

  async obtenerServicios(): Promise<Servicio[]> {
    const snapshot = await getDocs(this.serviciosRef);
    return snapshot.docs.map((d) => ({
      id: d.id,
      ...(d.data() as Omit<Servicio, 'id'>)
    }));
  }

  async crearServicio(servicio: Omit<Servicio, 'id'>): Promise<string> {
    const docRef = await addDoc(this.serviciosRef, {
      ...servicio,
      nombre: servicio.nombre.trim(),
      descripcion: servicio.descripcion.trim(),
      duracionMin: Number(servicio.duracionMin),
      precio: Number(servicio.precio)
    });
    return docRef.id;
  }

  async actualizarServicio(id: string, datos: Partial<Servicio>): Promise<void> {
    const docRef = doc(db, 'servicios', id);
    await updateDoc(docRef, datos);
  }

  // Semilla inicial con datos reales de F16 HOUSE BARBER (Macas)
  async poblarCatalogoInicial(): Promise<void> {
    const existentes = await this.obtenerServicios();
    if (existentes.length > 0) return;

    const catalogoF16: Omit<Servicio, 'id'>[] = [
      { nombre: 'Corte normal', categoria: 'Cortes', descripcion: 'Corte clásico con máquina y tijera.', duracionMin: 30, precio: 5, activo: true },
      { nombre: 'Corte degradado (fade)', categoria: 'Cortes', descripcion: 'Desvanecido con máquina y navaja.', duracionMin: 45, precio: 5, activo: true },
      { nombre: 'Corte de niño', categoria: 'Cortes', descripcion: 'Corte infantil con detalle y paciencia.', duracionMin: 40, precio: 5, activo: true },
      { nombre: 'Corte + barba', categoria: 'Barba', descripcion: 'Corte a elección y perfilado de barba.', duracionMin: 60, precio: 7, activo: true },
      { nombre: 'Barba sola', categoria: 'Barba', descripcion: 'Recorte y contorno con navaja.', duracionMin: 10, precio: 3, activo: true },
      { nombre: 'Cejas', categoria: 'Barba', descripcion: 'Perfilado limpio con navaja.', duracionMin: 5, precio: 1, activo: true },
      { nombre: 'Diseños, tintes o mascarilla', categoria: 'Extras', descripcion: 'Servicio personalizado según estilo.', duracionMin: 20, precio: 5, activo: true }
    ];

    const idsCreados: string[] = [];
    for (const item of catalogoF16) {
      const id = await this.crearServicio(item);
      idsCreados.push(id);
    }

    // Crea el recurso reservable único: Jonathan (Lunes a Sábado 9:00-21:00, Domingo 9:00-17:00)
    const franjasJonathan = [1, 2, 3, 4, 5, 6].map((dia) => ({
      dia,
      inicio: '09:00',
      fin: '21:00'
    }));
    franjasJonathan.push({ dia: 0, inicio: '09:00', fin: '17:00' });

    const barberoJonathan: Barbero = {
      id: 'jonathan',
      nombre: 'Jonathan',
      rol: 'Dueño y barbero principal',
      activo: true,
      serviciosIds: idsCreados,
      franjas: franjasJonathan
    };

    await setDoc(doc(db, 'barberos', 'jonathan'), barberoJonathan);
  }
}