import { ExecutionContext, Injectable } from '@nestjs/common';
import { AuthGuard } from '@nestjs/passport';

@Injectable()
export class OptionalJwtAuthGuard extends AuthGuard('jwt') {
  handleRequest(err: any, user: any, info: any, context: ExecutionContext) {
    // Nếu token hợp lệ -> có user
    // Nếu token không hợp lệ hoặc không có -> trả null (guest)
    return user || null;
  }
}
