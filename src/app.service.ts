import { Injectable } from '@nestjs/common';

@Injectable()
export class AppService {
  getHello(): string {
    return 'Projeto rodando!!';
  }

  getHello2(): string {
    return 'Testando Controller!';
  }
}
