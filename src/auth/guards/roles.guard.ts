import {
  CanActivate,
  ExecutionContext,
  ForbiddenException,
  Injectable,
} from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import { JwtAuthGuard } from '../jwt.guard';

@Injectable()
export class RolesGuard extends JwtAuthGuard implements CanActivate {
  constructor(private reflector: Reflector) {
    super(); // kế thừa JwtAuthGuard để validate token trước
  }

  async canActivate(context: ExecutionContext): Promise<boolean> {
    const can = await super.canActivate(context); // kiểm tra JWT
    if (!can) return false;

    const request = context.switchToHttp().getRequest();
    const user = request.user;

    if (!user || user.role !== 'admin') {
      throw new ForbiddenException('Admin only');
    }

    return true;
  }
}
