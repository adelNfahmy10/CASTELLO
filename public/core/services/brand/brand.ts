
import { Injectable, inject } from '@angular/core';

import {
  Firestore,
  collection,
  collectionData,
  doc,
  docData,
  addDoc,
  updateDoc,
  deleteDoc,
  serverTimestamp,
  query,
  orderBy,
  where,
} from '@angular/fire/firestore';

import { Observable } from 'rxjs';

export interface BrandData {
  id?: string;
  name: string;
  slug: string;
  logo: string;
  coverImage?: string;
  description?: string;
  isActive: boolean;
  createdAt?: any;
  updatedAt?: any;
}

@Injectable({
  providedIn: 'root',
})
export class Brand {
  private firestore = inject(Firestore);

  private readonly collectionName = 'brands';

  private get brandsCollection() {
    return collection(this.firestore, this.collectionName);
  }

  // Get all brands
  getBrands(): Observable<BrandData[]> {
    const brandsQuery = query(
      this.brandsCollection,
      orderBy('createdAt', 'desc')
    );

    return collectionData(brandsQuery, {
      idField: 'id',
    }) as Observable<BrandData[]>;
  }

  // Get active brands
  getActiveBrands(): Observable<BrandData[]> {
    const brandsQuery = query(
      this.brandsCollection,
      where('isActive', '==', true)
    );

    return collectionData(brandsQuery, {
      idField: 'id',
    }) as Observable<BrandData[]>;
  }

  // Get brand by ID
  getBrandById(id: string): Observable<BrandData | undefined> {
    const brandRef = doc(
      this.firestore,
      `${this.collectionName}/${id}`
    );

    return docData(brandRef, {
      idField: 'id',
    }) as Observable<BrandData | undefined>;
  }

  // Add brand
  addBrand(data: BrandData): Promise<void> {
    const brandData = {
      name: data.name.trim(),
      slug: data.slug.trim(),
      logo: data.logo,
      coverImage: data.coverImage || '',
      description: data.description || '',
      isActive: data.isActive,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    };

    return addDoc(this.brandsCollection, brandData).then(() => {});
  }

  // Update brand
  updateBrand(
    id: string,
    data: Partial<BrandData>
  ): Promise<void> {
    const brandRef = doc(
      this.firestore,
      `${this.collectionName}/${id}`
    );

    const { id: _id, createdAt: _createdAt, ...updateData } = data;

    return updateDoc(brandRef, {
      ...updateData,
      updatedAt: serverTimestamp(),
    });
  }

  // Delete brand
  deleteBrand(id: string): Promise<void> {
    const brandRef = doc(
      this.firestore,
      `${this.collectionName}/${id}`
    );

    return deleteDoc(brandRef);
  }
}
