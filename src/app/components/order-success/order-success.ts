import { Component, inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import { ActivatedRoute, RouterLink } from '@angular/router';

@Component({
  selector: 'app-order-success',
  standalone: true,
  imports: [CommonModule, RouterLink],
  templateUrl: './order-success.html',
  styleUrl: './order-success.scss',
})
export class OrderSuccess {
  private readonly route = inject(ActivatedRoute);

  readonly orderNumber = this.route.snapshot.queryParamMap.get('orderNumber') || '';

  readonly currentYear = new Date().getFullYear();
}
