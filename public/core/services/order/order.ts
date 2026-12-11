import { Injectable, inject } from '@angular/core';

import {
  Firestore,
  collection,
  collectionData,
  doc,
  setDoc,
  serverTimestamp,
  query,
  orderBy,
  updateDoc,
} from '@angular/fire/firestore';

import { Observable, defer, from, map } from 'rxjs';

import { Order, OrderStatus } from '../../models/shoe.model';

@Injectable({
  providedIn: 'root',
})
export class OrderService {
  private readonly firestore = inject(Firestore);

  private readonly ordersCollection = collection(this.firestore, 'orders');

  getOrders(): Observable<Order[]> {
    const ordersQuery = query(this.ordersCollection, orderBy('createdAt', 'desc'));

    return collectionData(ordersQuery, {
      idField: 'id',
    }) as Observable<Order[]>;
  }

  createOrder(
    order: Omit<Order, 'id' | 'orderNumber' | 'createdAt'>,
  ): Observable<{ id: string; orderNumber: string }> {
    return defer(() => {
      const orderRef = doc(this.ordersCollection);

      const orderNumber = `CST-${orderRef.id.slice(0, 8).toUpperCase()}`;

      const newOrder = {
        ...order,
        id: orderRef.id,
        orderNumber,
        createdAt: serverTimestamp(),
      };

      return from(setDoc(orderRef, newOrder)).pipe(
        map(() => ({
          id: orderRef.id,
          orderNumber,
        })),
      );
    });
  }

  updateOrderStatus(orderId: string, status: OrderStatus): Observable<void> {
    const orderRef = doc(this.firestore, 'orders', orderId);

    return from(
      updateDoc(orderRef, {
        status,
        updatedAt: serverTimestamp(),
      }),
    );
  }
}
