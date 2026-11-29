import { Injectable } from '@angular/core';
import { collection, getDocs, addDoc, updateDoc, doc, setDoc, arrayUnion } from 'firebase/firestore';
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
      ...(d.data() as Omit<Servicio, 'id'>),
    }));
  }

  async crearServicio(servicio: Omit<Servicio, 'id'>): Promise<string> {
    const docRef = await addDoc(this.serviciosRef, {
      ...servicio,
      nombre: servicio.nombre.trim(),
      descripcion: servicio.descripcion.trim(),
      duracionMin: Number(servicio.duracionMin),
      precio: Number(servicio.precio),
    });
    const barberos = await getDocs(collection(db, 'barberos'));
    await Promise.all(barberos.docs.map((b) => updateDoc(b.ref, { serviciosIds: arrayUnion(docRef.id) })));
    return docRef.id;
  }

  async actualizarServicio(id: string, datos: Partial<Servicio>): Promise<void> {
    const docRef = doc(db, 'servicios', id);
    await updateDoc(docRef, datos);
  }

  
  async poblarCatalogoInicial(): Promise<void> {
    const existentes = await this.obtenerServicios();
    if (existentes.length > 0) return;

    const catalogoF16: Omit<Servicio, 'id'>[] = [
      { nombre: 'Corte normal', categoria: 'Cortes', descripcion: 'Máquina y tijera.', duracionMin: 30, precio: 5, cuentaFidelidad: true, activo: true },
      { nombre: 'Corte degradado', categoria: 'Cortes', descripcion: 'Desvanecido a máquina y navaja.', duracionMin: 45, precio: 5, cuentaFidelidad: true, activo: true },
      { nombre: 'Corte de niño', categoria: 'Cortes', descripcion: 'Para los más pequeños.', duracionMin: 40, precio: 5, cuentaFidelidad: true, activo: true },
      { nombre: 'Corte + barba', categoria: 'Cortes', descripcion: 'Corte a elección y barba perfilada.', duracionMin: 60, precio: 7, cuentaFidelidad: true, activo: true },
      { nombre: 'Diseño', categoria: 'Cortes', descripcion: 'Líneas o figura a navaja.', duracionMin: 20, precio: 5, cuentaFidelidad: false, activo: true },
      { nombre: 'Barba', categoria: 'Barba y cejas', descripcion: 'Perfilado y contorno.', duracionMin: 10, precio: 3, cuentaFidelidad: false, activo: true },
      { nombre: 'Cejas', categoria: 'Barba y cejas', descripcion: 'Perfilado con navaja.', duracionMin: 5, precio: 1, cuentaFidelidad: false, activo: true },
      { nombre: 'Mascarilla', categoria: 'Facial', descripcion: 'Mascarilla negra para puntos negros.', duracionMin: 20, precio: 5, cuentaFidelidad: false, activo: true },
      { nombre: 'Limpieza facial', categoria: 'Facial', descripcion: 'Limpieza completa del rostro.', duracionMin: 30, precio: 5, cuentaFidelidad: false, activo: true },
      { nombre: 'Corte + limpieza facial', categoria: 'Facial', descripcion: 'Corte a elección y limpieza facial completa.', duracionMin: 90, precio: 10, cuentaFidelidad: true, activo: true },
      { nombre: 'Paquete color', categoria: 'Color', descripcion: 'Corte, diseño, tinte de cabello y mascarilla. El precio depende del tinte (hasta $60).', duracionMin: 180, precio: 45, precioDesde: true, cuentaFidelidad: true, activo: true },
    ];

    const idsCreados: string[] = [];
    for (const item of catalogoF16) {
      idsCreados.push(await this.crearServicio(item));
    }

    
    const franjasJonathan = [1, 2, 3, 4, 5, 6].map((dia) => ({ dia, inicio: '09:00', fin: '21:00' }));
    franjasJonathan.push({ dia: 0, inicio: '09:00', fin: '17:00' });

    const barberoJonathan: Barbero = {
      nombre: 'Jonathan',
      rol: 'Dueño y barbero',
      activo: true,
      serviciosIds: idsCreados,
      franjas: franjasJonathan,
    };

    await setDoc(doc(db, 'barberos', 'jonathan'), barberoJonathan);
  }
}