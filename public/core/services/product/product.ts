import { Injectable, inject } from '@angular/core';

import { Firestore, collection, collectionData, doc, setDoc } from '@angular/fire/firestore';

import { Observable, defer, from } from 'rxjs';
import { map } from 'rxjs/operators';

import { Shoe } from '../../models/shoe.model';

@Injectable({
  providedIn: 'root',
})
export class Product {
  private readonly firestore = inject(Firestore);

  private readonly productsCollection = collection(this.firestore, 'products');

  // ==========================================
  // GET PRODUCTS
  // ==========================================

  getProducts(): Observable<Shoe[]> {
    return collectionData(this.productsCollection, {
      idField: 'id',
    }) as Observable<Shoe[]>;
  }

  // ==========================================
  // ADD PRODUCT
  // ==========================================

  addProduct(product: Omit<Shoe, 'id'>): Observable<Shoe> {
    return defer(() => {
      const productRef = doc(this.productsCollection);

      const newProduct: Shoe = {
        ...product,
        id: productRef.id,
      };

      return from(setDoc(productRef, newProduct)).pipe(map(() => newProduct));
    });
  }
}
