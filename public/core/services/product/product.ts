import { Injectable, inject } from '@angular/core';

import {
  Firestore,
  collection,
  collectionData,
  doc,
  docData,
  setDoc,
  updateDoc,
  deleteDoc
} from '@angular/fire/firestore';

import { Observable, defer, from } from 'rxjs';
import { map } from 'rxjs/operators';

import { Shoe } from '../../models/shoe.model';

@Injectable({
  providedIn: 'root',
})
export class Product {
  private readonly firestore = inject(Firestore);

  private readonly productsCollection = collection(
    this.firestore,
    'products',
  );

  // GET ALL PRODUCTS
  getProducts(): Observable<Shoe[]> {
    return collectionData(
      this.productsCollection,
      { idField: 'id' },
    ) as Observable<Shoe[]>;
  }

  // GET PRODUCT BY ID
  getProductById(id: string): Observable<Shoe | undefined> {
    const productRef = doc(
      this.firestore,
      'products',
      id,
    );

    return docData(
      productRef,
      { idField: 'id' },
    ) as Observable<Shoe | undefined>;
  }

  // ADD PRODUCT
  addProduct(product: Omit<Shoe, 'id'>): Observable<Shoe> {
    return defer(() => {
      const productRef = doc(this.productsCollection);

      const newProduct: Shoe = {
        ...product,
        id: productRef.id,
      };

      return from(
        setDoc(productRef, newProduct),
      ).pipe(
        map(() => newProduct),
      );
    });
  }

  // UPDATE PRODUCT
  updateProduct(
    id: string,
    product: Omit<Shoe, 'id'>,
  ): Observable<void> {
    return defer(() => {
      const productRef = doc(
        this.firestore,
        'products',
        id,
      );

      return from(
        updateDoc(productRef, { ...product }),
      );
    });
  }

  deleteProduct(id: string): Observable<void> {
    const productRef = doc(this.firestore, 'products', id);

    return defer(() => from(deleteDoc(productRef)));
  }
}