import { Injectable, inject } from '@angular/core';
import { HttpClient, HttpEvent, HttpRequest } from '@angular/common/http';

import { Observable } from 'rxjs';

export interface CloudinaryUploadResponse {
  secure_url: string;
  public_id: string;
  original_filename?: string;
  format?: string;
  resource_type?: string;
}

@Injectable({
  providedIn: 'root',
})
export class Cloudinary {
  private readonly http = inject(HttpClient);

  private readonly cloudName = 'anfahmy';
  private readonly uploadPreset = 'anfahmy_products';

  private readonly uploadUrl = `https://api.cloudinary.com/v1_1/${this.cloudName}/image/upload`;

  uploadImage(file: File): Observable<HttpEvent<CloudinaryUploadResponse>> {
    const formData = new FormData();

    formData.append('file', file);
    formData.append('upload_preset', this.uploadPreset);

    const request = new HttpRequest<FormData>('POST', this.uploadUrl, formData, {
      reportProgress: true,
      responseType: 'json',
    });

    return this.http.request<CloudinaryUploadResponse>(request);
  }
}
