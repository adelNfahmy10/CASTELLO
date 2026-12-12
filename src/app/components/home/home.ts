
import {
  Component,
} from '@angular/core';

import { ProductSilder } from './product-silder/product-silder';

@Component({
  selector: 'app-home',
  standalone: true,
  imports: [ProductSilder],
  templateUrl: './home.html',
  styleUrl: './home.scss',
})
export class Home {
}
