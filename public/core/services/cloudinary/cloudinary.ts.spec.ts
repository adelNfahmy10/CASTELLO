import { TestBed } from '@angular/core/testing';

import { CloudinaryTs } from './cloudinary.ts';

describe('CloudinaryTs', () => {
  let service: CloudinaryTs;

  beforeEach(() => {
    TestBed.configureTestingModule({});
    service = TestBed.inject(CloudinaryTs);
  });

  it('should be created', () => {
    expect(service).toBeTruthy();
  });
});
