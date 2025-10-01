import { Injectable, UnauthorizedException } from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import * as bcrypt from 'bcrypt';
import { PrismaService } from 'src/prisma/prisma.service';

@Injectable()
export class AuthService {
  constructor(
    private prisma: PrismaService,
    private jwtService: JwtService,
  ) {}

  async register(data: { name: string; email: string; password: string }) {
    const hashedPassword = await bcrypt.hash(data.password, 10);
    const user = await this.prisma.user.create({
      data: { name: data.name, email: data.email, password: hashedPassword },
    });
    return { message: 'User registered successfully', user };
  }

  async login(data: { email: string; password: string }) {
    const user = await this.prisma.user.findUnique({
      where: { email: data.email },
    });
    if (!user) throw new UnauthorizedException('Invalid email or password');

    // Kiểm tra xem password đã hash chưa (ví dụ: length > 20 thì coi như đã hash)
    const isHashed = user.password.length > 20;

    // Nếu chưa hash, hash luôn và update DB
    if (!isHashed) {
      const hashed = await bcrypt.hash(user.password, 10);
      await this.prisma.user.update({
        where: { id: user.id },
        data: { password: hashed },
      });
      user.password = hashed; // cập nhật luôn trong object trả về
    }

    // So sánh password
    const isPasswordValid = await bcrypt.compare(data.password, user.password);
    if (!isPasswordValid)
      throw new UnauthorizedException('Invalid email or password');

    const payload = { sub: user.id, email: user.email, role: user.role };
    const access_token = await this.jwtService.signAsync(payload);

    return {
      message: 'Login successful',
      user: {
        id: user.id,
        name: user.name,
        email: user.email,
        role: user.role,
      },
      access_token,
    };
  }
}
